import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DrizzleDB } from '../../database/database.module';
import type { CbtService } from '../cbt/cbt.service';
import { GradingService } from './grading.service';

/** Helper mock untuk query select().from().innerJoin().where().limit(). */
function mockJoinWhereLimit(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      innerJoin: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue(hasil),
        }),
      }),
    }),
  };
}

/** Helper mock untuk query select().from().innerJoin().orderBy(). */
function mockJoinOrderBy(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      innerJoin: jest.fn().mockReturnValue({
        orderBy: jest.fn().mockResolvedValue(hasil),
        where: jest.fn().mockReturnValue({
          orderBy: jest.fn().mockResolvedValue(hasil),
        }),
      }),
    }),
  };
}

/** Helper mock untuk query select().from().where().limit(). */
function mockWhereLimit(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(hasil),
      }),
    }),
  };
}

describe('GradingService', () => {
  it('mengembalikan daftar pengumpulan esai beserta jumlahnya', async () => {
    const rows = [
      {
        id: 'sub-uuid-1',
        studentId: 'stu-uuid-1',
        studentName: 'Budi Santoso',
        packageName: 'Tryout Matematika SMA - Paket 1',
        maxScore: 20,
        score: null,
        status: 'Perlu Dinilai',
      },
    ];
    const db = {
      select: jest.fn().mockReturnValue(mockJoinOrderBy(rows)),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);
    const result = await service.findAllSubmissions();

    expect(result.status).toBe('success');
    expect(result.count).toBe(1);
    expect(result.data).toEqual(rows);
  });

  it('melempar NotFoundException jika ID pengumpulan esai tidak ditemukan', async () => {
    const db = {
      select: jest.fn().mockReturnValue(mockJoinWhereLimit([])),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);

    await expect(service.findOneSubmission('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('menolak nilai jika melebihi bobot maksimal soal (maxScore)', async () => {
    const existing = {
      id: 'sub-uuid-1',
      studentName: 'Budi Santoso',
      maxScore: 20,
      status: 'Perlu Dinilai',
    };
    const db = {
      select: jest.fn().mockReturnValue(mockJoinWhereLimit([existing])),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);

    await expect(
      service.gradeSubmission('sub-uuid-1', {
        score: 25,
        feedback: 'Bagus',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('berhasil menyimpan nilai dan mengubah status menjadi Selesai', async () => {
    const existing = {
      id: 'sub-uuid-1',
      studentName: 'Budi Santoso',
      maxScore: 20,
      status: 'Perlu Dinilai',
    };
    const updatedRow = {
      id: 'sub-uuid-1',
      score: 18,
      feedback: 'Langkah penyelesaian sudah tepat.',
      status: 'Selesai',
    };

    const db = {
      select: jest.fn().mockReturnValue(mockJoinWhereLimit([existing])),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([updatedRow]),
          }),
        }),
      }),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);
    const result = await service.gradeSubmission('sub-uuid-1', {
      score: 18,
      feedback: '  Langkah penyelesaian sudah tepat.  ',
    });

    expect(result.status).toBe('success');
    expect(result.data.score).toBe(18);
    expect(result.data.status).toBe('Selesai');
    expect(result.data.studentName).toBe('Budi Santoso');
  });

  it('melempar NotFoundException saat mengubah status member siswa yang tidak ada', async () => {
    const db = {
      select: jest.fn().mockReturnValue(mockWhereLimit([])),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);

    await expect(
      service.updateStudentMembership('stu-tidak-ada', true),
    ).rejects.toThrow(NotFoundException);
  });

  it('berhasil mengaktifkan status Member peserta', async () => {
    const student = {
      id: 'stu-uuid-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
    };
    const updatedStudent = {
      id: 'stu-uuid-1',
      name: 'Budi Santoso',
      email: 'budi@example.com',
      whatsapp: '081234567890',
      isMember: true,
    };

    const db = {
      select: jest.fn().mockReturnValue(mockWhereLimit([student])),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([updatedStudent]),
          }),
        }),
      }),
    } as unknown as DrizzleDB;

    const service = new GradingService(db);
    const result = await service.updateStudentMembership('stu-uuid-1', true);

    expect(result.status).toBe('success');
    expect(result.data.isMember).toBe(true);
  });

  it('menyinkronkan nilai esai ke cbtService saat attemptId dan questionId tersedia', async () => {
    const existing = {
      id: 'sub-uuid-2',
      studentName: 'Siti Rahmawati',
      attemptId: 'attempt-uuid-1',
      questionId: '3',
      maxScore: 20,
      status: 'Perlu Dinilai',
    };
    const updatedRow = {
      id: 'sub-uuid-2',
      score: 17,
      feedback: 'Cukup baik.',
      status: 'Selesai',
    };
    const db = {
      select: jest.fn().mockReturnValue(mockJoinWhereLimit([existing])),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([updatedRow]),
          }),
        }),
      }),
    } as unknown as DrizzleDB;
    const cbtService = {
      recordEssayScore: jest.fn().mockResolvedValue({}),
    } as unknown as CbtService;

    const service = new GradingService(db, cbtService);
    await service.gradeSubmission(
      'sub-uuid-2',
      { score: 17, feedback: 'Cukup baik.' },
      'teacher-uuid-1',
    );

    expect(cbtService.recordEssayScore).toHaveBeenCalledWith(
      'attempt-uuid-1',
      3,
      17,
    );
  });
});
