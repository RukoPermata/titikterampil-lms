import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import type { DrizzleDB } from '../../database/database.module';

// Helper sederhana untuk meniru query select().from().where().limit()
function mockSelect(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(hasil),
      }),
    }),
  };
}

describe('AuthService', () => {
  it('menolak registrasi jika kelas tidak cocok dengan jenjang', async () => {
    const service = new AuthService({} as unknown as DrizzleDB);

    await expect(
      service.register({
        fullname: 'Budi Santoso',
        email: 'budi@example.com',
        password: 'Password!123',
        whatsapp: '081234567890',
        level: 'SD',
        grade: '12',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('menolak registrasi jika email sudah terdaftar', async () => {
    const db = {
      select: jest.fn().mockReturnValue(mockSelect([{ id: 'user-1' }])),
    } as unknown as DrizzleDB;
    const service = new AuthService(db);

    await expect(
      service.register({
        fullname: 'Budi Santoso',
        email: 'budi@example.com',
        password: 'Password!123',
        whatsapp: '081234567890',
        level: 'SMA',
        grade: '12',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('berhasil mendaftarkan siswa baru tanpa mengembalikan passwordHash', async () => {
    let hashTersimpan = '';
    const userBaru = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash: 'hash-rahasia',
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const profilBaru = {
      id: 'uuid-profile-1',
      userId: userBaru.id,
      level: 'SMA',
      grade: '12',
      readiness: null,
      studyTargets: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const tx = {
      insert: jest
        .fn()
        .mockReturnValueOnce({
          values: jest.fn().mockImplementation((vals: { passwordHash: string }) => {
            hashTersimpan = vals.passwordHash;
            return { returning: jest.fn().mockResolvedValue([userBaru]) };
          }),
        })
        .mockReturnValueOnce({
          values: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([profilBaru]),
          }),
        }),
    };

    const db = {
      select: jest.fn().mockReturnValue(mockSelect([])),
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new AuthService(db);
    const result = await service.register({
      fullname: 'Budi Santoso',
      email: 'BUDI@Example.com',
      password: 'Password!123',
      whatsapp: '081234567890',
      level: 'SMA',
      grade: '12',
    });

    expect(result.status).toBe('success');
    expect(result.data.user.email).toBe('budi@example.com');
    expect('passwordHash' in result.data.user).toBe(false);
    expect(await bcrypt.compare('Password!123', hashTersimpan)).toBe(true);
  });

  it('menolak login jika kata sandi salah', async () => {
    const hash = await bcrypt.hash('Password!123', 4);
    const db = {
      select: jest.fn().mockReturnValue(
        mockSelect([
          {
            id: 'uuid-user-1',
            email: 'budi@example.com',
            passwordHash: hash,
            role: 'student',
          },
        ]),
      ),
    } as unknown as DrizzleDB;

    const service = new AuthService(db);

    await expect(
      service.login({
        email: 'budi@example.com',
        password: 'SalahPassword!1',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('berhasil login dan mengembalikan data user beserta profilnya', async () => {
    const hash = await bcrypt.hash('Password!123', 4);
    const user = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash: hash,
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const profil = {
      id: 'uuid-profile-1',
      userId: user.id,
      level: 'SMA',
      grade: '12',
      readiness: null,
      studyTargets: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const db = {
      select: jest
        .fn()
        .mockReturnValueOnce(mockSelect([user]))
        .mockReturnValueOnce(mockSelect([profil])),
    } as unknown as DrizzleDB;

    const service = new AuthService(db);
    const result = await service.login({
      email: 'budi@example.com',
      password: 'Password!123',
    });

    expect(result.status).toBe('success');
    expect('passwordHash' in result.data.user).toBe(false);
    expect(result.data.profile?.level).toBe('SMA');
  });
});
