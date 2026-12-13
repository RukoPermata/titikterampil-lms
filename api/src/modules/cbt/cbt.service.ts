import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  and,
  count,
  desc,
  eq,
  isNotNull,
  isNull,
  lte,
  max,
  sql,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  cbtAttempts as attempts,
  type Attempt,
} from '../../database/schema/cbt-attempts.schema';
import {
  type Exam,
  normalizeAnswer,
  questions,
  result,
  validateExam,
} from './exam';

type Tx = Parameters<Parameters<DrizzleDB['transaction']>[0]>[0];
export type Student = { id: string; level: string };
// Batas integrasi: hanya penyedia server yang memeriksa publikasi, jenjang dan hak akses.
export const CBT_PACKAGE_ACCESS = Symbol('CBT_PACKAGE_ACCESS');
export type LoadAuthorizedExam = (
  student: Student,
  tryoutId: number,
  tx: Tx,
) => Promise<{
  exam: Exam;
  maxAttempts: number | null;
}>;

const afterMinutes = (at: Date, minutes: number) =>
  new Date(at.getTime() + minutes * 60000);

function finish(row: Attempt, at: Date) {
  const { score, pending } = result(row.exam, row.answers, row.essayScores);
  return {
    submittedAt: at,
    deadline: null,
    finalScore: pending ? null : score,
  };
}

function summary(row: Attempt) {
  return {
    id: row.id,
    tryoutId: row.tryoutId,
    title: row.exam.title,
    startedAt: row.startedAt,
    submittedAt: row.submittedAt,
    finalScore: row.finalScore,
    status: !row.submittedAt
      ? 'active'
      : row.finalScore === null
        ? 'pending_grading'
        : 'final',
  };
}

function view(row: Attempt) {
  const base = {
    ...summary(row),
    revision: row.revision,
    deadline: row.deadline,
    section: row.section,
  };
  if (row.submittedAt)
    return { ...base, ...result(row.exam, row.answers, row.essayScores) };
  return {
    ...base,
    timer: row.exam.timer,
    sectionTitle: row.exam.sections[row.section].title,
    questions: questions(row.exam).flatMap(({ q, section }, i) => {
      if (row.exam.timer === 'subtest' && section !== row.section) return [];
      return [
        {
          number: i + 1,
          section,
          prompt: q.prompt,
          image: q.image,
          type: q.type,
          weight: q.weight,
          options: 'options' in q ? q.options : undefined,
          answer: row.answers[i + 1] ?? null,
        },
      ];
    }),
  };
}

@Injectable()
export class CbtService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    @Optional()
    @Inject(CBT_PACKAGE_ACCESS)
    private readonly loadExam?: LoadAuthorizedExam,
  ) {}

  getModuleInfo() {
    return {
      module: 'cbt',
      owner: 'Fauzan Zulfa Muhammad (103022400032)',
      databaseConnected: Boolean(this.db),
      packageSourceReady: Boolean(this.loadExam),
    };
  }

  private async update(tx: Tx, row: Attempt, change: Partial<Attempt>) {
    const [updated] = await tx
      .update(attempts)
      .set({ ...change, revision: row.revision + 1 })
      .where(eq(attempts.id, row.id))
      .returning();
    return updated;
  }

  /** Dipanggil dengan row lock. Buka ulang tidak pernah menggeser batas waktu. */
  private async settle(tx: Tx, row: Attempt, now: Date) {
    let { deadline, section } = row;
    if (!deadline || deadline > now) return row;
    while (deadline <= now) {
      if (
        row.exam.timer === 'package' ||
        section + 1 === row.exam.sections.length
      ) {
        return this.update(tx, row, { section, ...finish(row, deadline) });
      }
      if (!row.exam.autoAdvance)
        return this.update(tx, row, { section, deadline: null });
      deadline = afterMinutes(
        deadline,
        row.exam.sections[++section].durationMinutes,
      );
    }
    return this.update(tx, row, { section, deadline });
  }

  async start(student: Student, tryoutId: number) {
    return this.db.transaction(async (tx) => {
      // Melindungi cek kuota dan INSERT, termasuk saat belum ada baris untuk dikunci.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${student.id}), ${tryoutId}::integer)`,
      );
      const scope = and(
        eq(attempts.studentId, student.id),
        eq(attempts.tryoutId, tryoutId),
      );
      const [active] = await tx
        .select()
        .from(attempts)
        .where(and(scope, isNull(attempts.submittedAt)))
        .for('update');
      if (active) {
        const current = await this.settle(tx, active, new Date());
        if (!current.submittedAt) return view(current);
      }
      if (!this.loadExam)
        throw new ServiceUnavailableException(
          'Sumber paket ujian belum tersedia.',
        );
      const { exam, maxAttempts } = await this.loadExam(student, tryoutId, tx);
      validateExam(exam);
      if (maxAttempts !== null) {
        const [used] = await tx
          .select({ n: count() })
          .from(attempts)
          .where(scope);
        if (!Number.isSafeInteger(maxAttempts) || used.n >= maxAttempts)
          throw new ConflictException('Jatah ujian habis.');
      }
      const startedAt = new Date();
      const [row] = await tx
        .insert(attempts)
        .values({
          studentId: student.id,
          level: student.level,
          tryoutId,
          exam,
          startedAt,
          deadline: afterMinutes(
            startedAt,
            exam.timer === 'package'
              ? exam.durationMinutes
              : exam.sections[0].durationMinutes,
          ),
        })
        .returning();
      return view(row);
    });
  }

  private async withAttempt(
    student: Student,
    id: string,
    action: (tx: Tx, row: Attempt, now: Date) => Promise<Attempt>,
  ) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(attempts)
        .where(and(eq(attempts.id, id), eq(attempts.studentId, student.id)))
        .for('update');
      if (!row) throw new NotFoundException('Percobaan tidak ditemukan.');
      const now = new Date();
      return view(await action(tx, await this.settle(tx, row, now), now));
    });
  }

  read(student: Student, id: string) {
    return this.withAttempt(student, id, (_tx, row) => Promise.resolve(row));
  }

  private checkRevision(row: Attempt, revision: number) {
    if (row.submittedAt || row.revision !== revision)
      throw new ConflictException('Muat ulang percobaan terbaru.');
  }

  answer(
    student: Student,
    id: string,
    number: number,
    revision: number,
    value: unknown,
  ) {
    return this.withAttempt(student, id, (tx, row) => {
      this.checkRevision(row, revision);
      const item = questions(row.exam)[number - 1];
      if (!item) throw new NotFoundException('Nomor soal tidak ditemukan.');
      if (
        !row.deadline ||
        (row.exam.timer === 'subtest' && item.section !== row.section)
      )
        throw new ConflictException('Subtes terkunci.');
      const answers = { ...row.answers };
      const answer = normalizeAnswer(item.q, value);
      if (answer === null) delete answers[number];
      else answers[number] = answer;
      return this.update(tx, row, { answers });
    });
  }

  next(student: Student, id: string, revision: number) {
    return this.withAttempt(student, id, (tx, row, now) => {
      this.checkRevision(row, revision);
      if (row.deadline)
        throw new ConflictException('Waktu subtes belum habis.');
      const section = row.section + 1;
      return this.update(tx, row, {
        section,
        deadline: afterMinutes(now, row.exam.sections[section].durationMinutes),
      });
    });
  }

  submit(student: Student, id: string, revision: number) {
    return this.withAttempt(student, id, async (tx, row, now) => {
      if (row.submittedAt) return row;
      this.checkRevision(row, revision);
      return this.update(tx, row, finish(row, now));
    });
  }

  /** Integrasi internal penilaian pengajar; otorisasi penilai tetap milik modul grading. */
  async recordEssayScore(id: string, number: number, points: number) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(attempts)
        .where(eq(attempts.id, id))
        .for('update');
      if (!row?.submittedAt)
        throw new ConflictException('Percobaan belum selesai.');
      const q = questions(row.exam)[number - 1]?.q;
      if (
        q?.type !== 'essay' ||
        !Number.isFinite(points) ||
        points < 0 ||
        points > q.weight
      )
        throw new BadRequestException('Nilai esai tidak valid.');
      const essayScores = { ...row.essayScores, [number]: points };
      const { score, pending } = result(row.exam, row.answers, essayScores);
      return summary(
        await this.update(tx, row, {
          essayScores,
          finalScore: pending ? null : score,
        }),
      );
    });
  }

  private async settleDue(tx: Tx, scope: SQL) {
    const now = new Date();
    const rows = await tx
      .select()
      .from(attempts)
      .where(and(scope, lte(attempts.deadline, now)))
      .orderBy(attempts.id)
      .for('update');
    for (const row of rows) await this.settle(tx, row, now);
  }

  history(student: Student) {
    return this.db.transaction(async (tx) => {
      const scope = eq(attempts.studentId, student.id);
      await this.settleDue(tx, scope);
      return tx
        .select({
          id: attempts.id,
          tryoutId: attempts.tryoutId,
          title: sql<string>`${attempts.exam}->>'title'`,
          startedAt: attempts.startedAt,
          submittedAt: attempts.submittedAt,
          finalScore: attempts.finalScore,
        })
        .from(attempts)
        .where(scope)
        .orderBy(desc(attempts.startedAt));
    });
  }

  leaderboard(student: Student, tryoutId: number) {
    return this.db.transaction(async (tx) => {
      const scope = and(
        eq(attempts.tryoutId, tryoutId),
        eq(attempts.level, student.level),
      )!;
      await this.settleDue(tx, scope);
      return tx
        .select({
          score: max(attempts.finalScore),
          isSelf: sql<boolean>`${attempts.studentId} = ${student.id}`,
        })
        .from(attempts)
        .where(and(scope, isNotNull(attempts.finalScore)))
        .groupBy(attempts.studentId)
        .orderBy(desc(max(attempts.finalScore)), attempts.studentId);
    });
  }
}
