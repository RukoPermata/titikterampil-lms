
import {
  BadRequestException,
  Injectable,
  Inject,
  NotFoundException,
} from '@nestjs/common';

import { eq, asc, inArray, and } from 'drizzle-orm';

import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

import {
  questionsTable,
  questionSubtestsTable,
} from '../../database/schema/questions.schema';

import { tryoutSubtestsTable } from '../../database/schema/tryout-subtests.schema';

import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

@Injectable()
export class QuestionsService {
  constructor(
    @Inject(DRIZZLE_DB)
    private readonly db: DrizzleDB,
  ) { }

  // Menampilkan seluruh soal
  async findAll() {
    return this.db
      .select()
      .from(questionsTable)
      .orderBy(asc(questionsTable.id));
  }

  // Menampilkan detail soal berdasarkan ID
  async findOne(id: number) {
    const [question] = await this.db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.id, id))
      .limit(1);

    if (!question) {
      throw new NotFoundException(
        `Soal dengan ID ${id} tidak ditemukan`,
      );
    }

    return question;
  }

  // Validasi data berdasarkan tipe soal
  private validateQuestion(dto: CreateQuestionDto) {
    if (
      dto.type === 'multiple_choice' ||
      dto.type === 'multiple_select'
    ) {
      if (!dto.options || dto.options.length < 2) {
        throw new BadRequestException(
          'Soal harus memiliki minimal 2 pilihan jawaban',
        );
      }
    }

    if (dto.type === 'multiple_choice') {
      if (
        dto.correctIndex === undefined ||
        dto.correctIndex < 0 ||
        dto.correctIndex >= (dto.options?.length ?? 0)
      ) {
        throw new BadRequestException(
          'Kunci jawaban pilihan ganda tidak valid',
        );
      }
    }

    if (dto.type === 'multiple_select') {
      if (
        !dto.correctIndices ||
        dto.correctIndices.length === 0 ||
        dto.correctIndices.some(
          (index) =>
            index < 0 ||
            index >= (dto.options?.length ?? 0),
        )
      ) {
        throw new BadRequestException(
          'Kunci jawaban pilihan ganda kompleks tidak valid',
        );
      }
    }

    if (
      dto.type === 'true_false' &&
      dto.correctIndex !== 0 &&
      dto.correctIndex !== 1
    ) {
      throw new BadRequestException(
        'Kunci jawaban Benar/Salah harus 0 atau 1',
      );
    }
  }

  // Menambahkan soal baru
  async create(dto: CreateQuestionDto) {
    this.validateQuestion(dto);

    const options =
      dto.type === 'true_false'
        ? ['Benar', 'Salah']
        : dto.type === 'essay'
          ? null
          : (dto.options ?? null);

    const correctIndex =
      dto.type === 'multiple_choice' ||
        dto.type === 'true_false'
        ? (dto.correctIndex ?? null)
        : null;

    const correctIndices =
      dto.type === 'multiple_select'
        ? (dto.correctIndices ?? null)
        : null;

    const [question] = await this.db
      .insert(questionsTable)
      .values({
        type: dto.type,
        prompt: dto.prompt,
        options,
        correctIndex,
        correctIndices,
        weight: dto.weight ?? 1,
        explanation: dto.explanation ?? null,
      })
      .returning();

    return {
      message: 'Soal berhasil ditambahkan',
      data: question,
    };
  }

  // Mengubah soal
  async update(id: number, dto: UpdateQuestionDto) {
    const existingQuestion = await this.findOne(id);

    const updatedData: CreateQuestionDto = {
      ...existingQuestion,
      ...dto,
      type: dto.type ?? existingQuestion.type,
      prompt: dto.prompt ?? existingQuestion.prompt,
      options: dto.options ?? existingQuestion.options ?? undefined,
      correctIndex:
        dto.correctIndex ?? existingQuestion.correctIndex ?? undefined,
      correctIndices:
        dto.correctIndices ??
        existingQuestion.correctIndices ??
        undefined,
      weight: dto.weight ?? existingQuestion.weight,
      explanation:
        dto.explanation ?? existingQuestion.explanation ?? undefined,
    };

    this.validateQuestion(updatedData);

    const [question] = await this.db
      .update(questionsTable)
      .set({
        type: updatedData.type,
        prompt: updatedData.prompt,
        options:
          updatedData.type === 'true_false'
            ? ['Benar', 'Salah']
            : updatedData.type === 'essay'
              ? null
              : (updatedData.options ?? null),
        correctIndex:
          updatedData.type === 'multiple_choice' ||
            updatedData.type === 'true_false'
            ? (updatedData.correctIndex ?? null)
            : null,
        correctIndices:
          updatedData.type === 'multiple_select'
            ? (updatedData.correctIndices ?? null)
            : null,
        weight: updatedData.weight ?? 1,
        explanation: updatedData.explanation ?? null,
        updatedAt: new Date(),
      })
      .where(eq(questionsTable.id, id))
      .returning();

    return {
      message: 'Soal berhasil diperbarui',
      data: question,
    };
  }

  // Menghapus soal
  async remove(id: number) {
    await this.findOne(id);

    const [deletedQuestion] = await this.db
      .delete(questionsTable)
      .where(eq(questionsTable.id, id))
      .returning();

    return {
      message: 'Soal berhasil dihapus',
      data: deletedQuestion,
    };
  }

  // Mengambil seluruh soal yang terhubung ke subtes
  async findBySubtest(subtestId: number) {
    const [subtest] = await this.db
      .select()
      .from(tryoutSubtestsTable)
      .where(eq(tryoutSubtestsTable.id, subtestId))
      .limit(1);

    if (!subtest) {
      throw new NotFoundException(
        `Subtes dengan ID ${subtestId} tidak ditemukan`,
      );
    }

    return this.db
      .select({
        id: questionsTable.id,
        type: questionsTable.type,
        prompt: questionsTable.prompt,
        options: questionsTable.options,
        correctIndex: questionsTable.correctIndex,
        correctIndices: questionsTable.correctIndices,
        weight: questionsTable.weight,
        explanation: questionsTable.explanation,
      })
      .from(questionSubtestsTable)
      .innerJoin(
        questionsTable,
        eq(questionSubtestsTable.questionId, questionsTable.id),
      )
      .where(eq(questionSubtestsTable.subtestId, subtestId))
      .orderBy(asc(questionSubtestsTable.id));
  }

  // Menambahkan beberapa soal ke subtes
  async addToSubtest(
    subtestId: number,
    questionIds: number[],
  ) {
    const [subtest] = await this.db
      .select()
      .from(tryoutSubtestsTable)
      .where(eq(tryoutSubtestsTable.id, subtestId))
      .limit(1);

    if (!subtest) {
      throw new NotFoundException(
        `Subtes dengan ID ${subtestId} tidak ditemukan`,
      );
    }

    if (
      !Array.isArray(questionIds) ||
      questionIds.length === 0 ||
      questionIds.some(
        (id) => !Number.isInteger(id) || id <= 0,
      )
    ) {
      throw new BadRequestException(
        'questionIds harus berupa array ID soal yang valid',
      );
    }

    const uniqueQuestionIds = [...new Set(questionIds)];

    const existingQuestions = await this.db
      .select({ id: questionsTable.id })
      .from(questionsTable)
      .where(inArray(questionsTable.id, uniqueQuestionIds));

    if (existingQuestions.length !== uniqueQuestionIds.length) {
      throw new NotFoundException(
        'Satu atau lebih soal tidak ditemukan',
      );
    }

    const insertedRelations = await this.db
      .insert(questionSubtestsTable)
      .values(
        uniqueQuestionIds.map((questionId) => ({
          questionId,
          subtestId,
        })),
      )
      .onConflictDoNothing()
      .returning();

    return {
      message: 'Soal berhasil ditambahkan ke subtes',
      addedCount: insertedRelations.length,
      data: insertedRelations,
    };
  }

  // Melepas soal dari subtes tanpa menghapus soal utama
  async removeFromSubtest(
    subtestId: number,
    questionId: number,
  ) {
    const [relation] = await this.db
      .delete(questionSubtestsTable)
      .where(
        and(
          eq(questionSubtestsTable.subtestId, subtestId),
          eq(questionSubtestsTable.questionId, questionId),
        ),
      )
      .returning();

    // Pemeriksaan relasi dilakukan berdasarkan kedua ID.
    if (!relation || relation.questionId !== questionId) {
      // Tidak menghapus data soal utama.
      throw new NotFoundException(
        'Relasi soal dengan subtes tidak ditemukan',
      );
    }

    return {
      message: 'Soal berhasil dilepas dari subtes',
      data: relation,
    };
  }

  // Informasi kesiapan modul
  getModuleInfo() {
    return {
      module: 'questions',
      databaseConnected: Boolean(this.db),
    };
  }
}
