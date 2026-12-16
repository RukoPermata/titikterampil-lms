import { BadRequestException } from '@nestjs/common';
import type { DrizzleDB } from '../../database/database.module';
import { ProfileService } from './profile.service';

function mockSelect(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(hasil),
      }),
    }),
  };
}

describe('ProfileService', () => {
  it('saveOnboarding menolak lebih dari 3 target studi dan menyimpan personalisasi valid', async () => {
    const authUser = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      whatsapp: '081234567890',
      role: 'student' as const,
      authProvider: 'local' as const,
      isMember: false,
      onboardingCompleted: false,
      level: 'SMA' as const,
      grade: '12',
      stream: null,
      readiness: null,
      studyTargets: [],
      sessionId: 'session-1',
    };

    const serviceReject = new ProfileService({} as unknown as DrizzleDB);
    await expect(
      serviceReject.saveOnboarding(authUser, {
        stream: 'Saintek',
        readiness: 'Cukup siap',
        studyTargets: ['T1', 'T2', 'T3', 'T4'],
      }),
    ).rejects.toThrow(BadRequestException);

    const updatedUser = {
      ...authUser,
      passwordHash: 'rahasia',
      googleId: null,
      onboardingCompleted: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updatedProfile = {
      id: 'uuid-profile-1',
      userId: authUser.id,
      level: 'SMA',
      grade: '12',
      stream: 'Saintek',
      readiness: 'Sangat siap',
      studyTargets: ['Informatika - UI', 'SI - ITB'],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const tx = {
      update: jest
        .fn()
        .mockReturnValueOnce({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([updatedUser]),
            }),
          }),
        })
        .mockReturnValueOnce({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([updatedProfile]),
            }),
          }),
        }),
      select: jest.fn().mockReturnValue(mockSelect([updatedProfile])),
    };

    const db = {
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new ProfileService(db);
    const result = await service.saveOnboarding(authUser, {
      stream: 'Saintek',
      readiness: 'Sangat siap',
      studyTargets: ['Informatika - UI', 'SI - ITB'],
    });

    expect(result.status).toBe('success');
    expect(result.data.user.onboardingCompleted).toBe(true);
    expect('passwordHash' in result.data.user).toBe(false);
    expect(result.data.profile.stream).toBe('Saintek');
  });

  it('updateProfile menolak jenjang-kelas tidak cocok dan mengosongkan target PTN untuk SMP', async () => {
    const authUser = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      whatsapp: '081234567890',
      role: 'student' as const,
      authProvider: 'local' as const,
      isMember: false,
      onboardingCompleted: true,
      level: 'SMA' as const,
      grade: '12',
      stream: 'Saintek',
      readiness: 'Cukup siap',
      studyTargets: ['Informatika - UI'],
      sessionId: 'session-1',
    };

    const serviceReject = new ProfileService({} as unknown as DrizzleDB);
    await expect(
      serviceReject.updateProfile(authUser, {
        fullname: 'Budi',
        whatsapp: '081234567890',
        level: 'SMP',
        grade: '12',
      }),
    ).rejects.toThrow(BadRequestException);

    let savedTargets: string[] | undefined;
    const updatedUser = {
      ...authUser,
      fullname: 'Budi Baru',
      passwordHash: 'rahasia',
      googleId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updatedProfile = {
      id: 'uuid-profile-1',
      userId: authUser.id,
      level: 'SMP',
      grade: '9',
      stream: 'Campuran',
      readiness: 'Cukup siap',
      studyTargets: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const tx = {
      update: jest
        .fn()
        .mockReturnValueOnce({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([updatedUser]),
            }),
          }),
        })
        .mockReturnValueOnce({
          set: jest
            .fn()
            .mockImplementation((vals: { studyTargets?: string[] }) => {
              savedTargets = vals.studyTargets;
              return {
                where: jest.fn().mockReturnValue({
                  returning: jest.fn().mockResolvedValue([updatedProfile]),
                }),
              };
            }),
        }),
      select: jest.fn().mockReturnValue(mockSelect([updatedProfile])),
    };

    const db = {
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new ProfileService(db);
    const result = await service.updateProfile(authUser, {
      fullname: 'Budi Baru',
      whatsapp: '081234567890',
      level: 'SMP',
      grade: '9',
      stream: 'Campuran',
      readiness: 'Cukup siap',
      studyTargets: ['Informatika - UI'],
    });

    expect(result.status).toBe('success');
    expect(result.data.user.fullname).toBe('Budi Baru');
    expect(savedTargets).toEqual([]);
  });
});
