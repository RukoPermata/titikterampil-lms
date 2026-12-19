import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { and, desc, eq, ilike, or, type SQL, sql } from 'drizzle-orm';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  essaySubmissionsTable,
  studentProfilesTable,
  usersTable,
} from '../../database/schema';
import { CbtService } from '../cbt/cbt.service';
import { GradeEssayDto } from './dto/grade-essay.dto';
import { QueryGradingDto } from './dto/query-grading.dto';

/**
 * Layanan ruang kerja pengajar & penilaian esai (PIC: Hilmy Rafi).
 * Cakupan UAS: daftar pengumpulan esai, input koreksi nilai & umpan balik, serta manajemen status Member oleh pengajar.
 */
@Injectable()
export class GradingService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    @Optional() private readonly cbtService?: CbtService,
  ) {}

  /** Mengembalikan status kesiapan kerangka modul grading. */
  getModuleInfo() {
    return {
      module: 'grading',
      owner: 'Hilmy Rafi (103022400061)',
      databaseConnected: Boolean(this.db),
    };
  }

  /** Mengambil ringkasan statistik untuk Dashboard Pengajar (Layar 16). */
  async getTeacherStats() {
    const [submissionStats] = await this.db
      .select({
        totalSubmissions: sql<number>`count(*)::int`,
        essaysWaiting: sql<number>`count(*) filter (where ${essaySubmissionsTable.status} = 'Perlu Dinilai')::int`,
        totalGraded: sql<number>`count(*) filter (where ${essaySubmissionsTable.status} = 'Selesai')::int`,
      })
      .from(essaySubmissionsTable);

    const [studentStats] = await this.db
      .select({
        totalStudents: sql<number>`count(*)::int`,
        activeMembers: sql<number>`count(*) filter (where ${usersTable.isMember} = true)::int`,
      })
      .from(usersTable)
      .where(eq(usersTable.role, 'student'));

    return {
      status: 'success',
      data: {
        essaysWaiting: submissionStats?.essaysWaiting ?? 0,
        totalGraded: submissionStats?.totalGraded ?? 0,
        totalSubmissions: submissionStats?.totalSubmissions ?? 0,
        totalStudents: studentStats?.totalStudents ?? 0,
        activeMembers: studentStats?.activeMembers ?? 0,
      },
    };
  }

  /** Mengambil daftar pengumpulan esai peserta beserta filter status & pencarian. */
  async findAllSubmissions(query: QueryGradingDto = {}) {
    const conditions: SQL[] = [];

    if (query.status) {
      conditions.push(eq(essaySubmissionsTable.status, query.status));
    }

    const keyword = query.q?.trim();
    if (keyword) {
      const pattern = `%${keyword}%`;
      const searchCondition = or(
        ilike(usersTable.fullname, pattern),
        ilike(essaySubmissionsTable.packageName, pattern),
        ilike(essaySubmissionsTable.essayPrompt, pattern),
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    const baseQuery = this.db
      .select({
        id: essaySubmissionsTable.id,
        studentId: essaySubmissionsTable.studentId,
        studentName: usersTable.fullname,
        tryoutId: essaySubmissionsTable.tryoutId,
        questionId: essaySubmissionsTable.questionId,
        attemptId: essaySubmissionsTable.attemptId,
        packageName: essaySubmissionsTable.packageName,
        essayPrompt: essaySubmissionsTable.essayPrompt,
        essayAnswer: essaySubmissionsTable.essayAnswer,
        maxScore: essaySubmissionsTable.maxScore,
        score: essaySubmissionsTable.score,
        feedback: essaySubmissionsTable.feedback,
        status: essaySubmissionsTable.status,
        gradedBy: essaySubmissionsTable.gradedBy,
        submittedAt: essaySubmissionsTable.submittedAt,
        gradedAt: essaySubmissionsTable.gradedAt,
      })
      .from(essaySubmissionsTable)
      .innerJoin(usersTable, eq(essaySubmissionsTable.studentId, usersTable.id));

    const rows =
      conditions.length > 0
        ? await baseQuery
            .where(and(...conditions))
            .orderBy(desc(essaySubmissionsTable.submittedAt))
        : await baseQuery.orderBy(desc(essaySubmissionsTable.submittedAt));

    return {
      status: 'success',
      count: rows.length,
      data: rows,
    };
  }

  /** Mengambil detail satu pengumpulan esai berdasarkan ID. */
  async findOneSubmission(id: string) {
    const [submission] = await this.db
      .select({
        id: essaySubmissionsTable.id,
        studentId: essaySubmissionsTable.studentId,
        studentName: usersTable.fullname,
        tryoutId: essaySubmissionsTable.tryoutId,
        questionId: essaySubmissionsTable.questionId,
        attemptId: essaySubmissionsTable.attemptId,
        packageName: essaySubmissionsTable.packageName,
        essayPrompt: essaySubmissionsTable.essayPrompt,
        essayAnswer: essaySubmissionsTable.essayAnswer,
        maxScore: essaySubmissionsTable.maxScore,
        score: essaySubmissionsTable.score,
        feedback: essaySubmissionsTable.feedback,
        status: essaySubmissionsTable.status,
        gradedBy: essaySubmissionsTable.gradedBy,
        submittedAt: essaySubmissionsTable.submittedAt,
        gradedAt: essaySubmissionsTable.gradedAt,
      })
      .from(essaySubmissionsTable)
      .innerJoin(usersTable, eq(essaySubmissionsTable.studentId, usersTable.id))
      .where(eq(essaySubmissionsTable.id, id))
      .limit(1);

    if (!submission) {
      throw new NotFoundException(
        `Pengumpulan esai dengan ID ${id} tidak ditemukan.`,
      );
    }

    return {
      status: 'success',
      data: submission,
    };
  }

  /** Menyimpan nilai esai dan catatan evaluasi pengajar (maksimal sesuai bobot soal). */
  async gradeSubmission(id: string, dto: GradeEssayDto, teacherId?: string) {
    const { data: existing } = await this.findOneSubmission(id);

    if (dto.score > existing.maxScore) {
      throw new BadRequestException(
        `Nilai (${dto.score}) tidak boleh melebihi bobot maksimal (${existing.maxScore}).`,
      );
    }

    const now = new Date();
    const [updated] = await this.db
      .update(essaySubmissionsTable)
      .set({
        score: dto.score,
        feedback: dto.feedback?.trim() ?? '',
        status: 'Selesai',
        gradedBy: teacherId ?? dto.gradedBy ?? null,
        gradedAt: now,
        updatedAt: now,
      })
      .where(eq(essaySubmissionsTable.id, id))
      .returning();

    const questionNumber = Number(existing.questionId);
    if (
      this.cbtService &&
      existing.attemptId &&
      Number.isInteger(questionNumber) &&
      questionNumber > 0
    ) {
      await this.cbtService.recordEssayScore(
        existing.attemptId,
        questionNumber,
        dto.score,
      );
    }

    return {
      status: 'success',
      message: 'Penilaian esai berhasil disimpan.',
      data: {
        ...updated,
        studentName: existing.studentName,
      },
    };
  }

  /** Mengambil daftar peserta untuk pengelolaan status Member oleh pengajar (Layar 21). */
  async findStudentsForMembership(q?: string) {
    const keyword = q?.trim();
    const whereCondition = keyword
      ? and(
          eq(usersTable.role, 'student'),
          or(
            ilike(usersTable.fullname, `%${keyword}%`),
            ilike(usersTable.email, `%${keyword}%`),
          ),
        )
      : eq(usersTable.role, 'student');

    const rows = await this.db
      .select({
        id: usersTable.id,
        name: usersTable.fullname,
        email: usersTable.email,
        whatsapp: usersTable.whatsapp,
        isMember: usersTable.isMember,
        level: studentProfilesTable.level,
        grade: studentProfilesTable.grade,
      })
      .from(usersTable)
      .leftJoin(
        studentProfilesTable,
        eq(studentProfilesTable.userId, usersTable.id),
      )
      .where(whereCondition)
      .orderBy(desc(usersTable.createdAt));

    return {
      status: 'success',
      count: rows.length,
      data: rows,
    };
  }

  /** Mengaktifkan atau mencabut status Member seorang peserta oleh pengajar. */
  async updateStudentMembership(studentId: string, isMember: boolean) {
    const [student] = await this.db
      .select({
        id: usersTable.id,
        fullname: usersTable.fullname,
        email: usersTable.email,
        whatsapp: usersTable.whatsapp,
        role: usersTable.role,
        isMember: usersTable.isMember,
      })
      .from(usersTable)
      .where(
        and(eq(usersTable.id, studentId), eq(usersTable.role, 'student')),
      )
      .limit(1);

    if (!student) {
      throw new NotFoundException(
        `Peserta dengan ID ${studentId} tidak ditemukan.`,
      );
    }

    const [updated] = await this.db
      .update(usersTable)
      .set({
        isMember,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, studentId))
      .returning({
        id: usersTable.id,
        name: usersTable.fullname,
        email: usersTable.email,
        whatsapp: usersTable.whatsapp,
        isMember: usersTable.isMember,
      });

    return {
      status: 'success',
      message: isMember
        ? 'Status Member peserta berhasil diaktifkan.'
        : 'Status Member peserta berhasil dicabut.',
      data: updated,
    };
  }
}
