import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { hashSessionToken } from '../../common/auth';
import type { DrizzleDB } from '../../database/database.module';
import { AuthService } from './auth.service';
import type { MailService } from './mail.service';
import { buildOtpEmailTemplate } from './templates/otp-email.template';

function mockSelect(hasil: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(hasil),
      }),
    }),
  };
}

function mockSelectJoin(hasil: unknown[]) {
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

function createMockMailService(): MailService {
  return {
    sendOtpEmail: jest.fn().mockResolvedValue({ delivery: 'smtp' }),
  } as unknown as MailService;
}

describe('AuthService', () => {
  it('menolak registrasi jika kelas tidak cocok dengan jenjang', async () => {
    const service = new AuthService(
      {} as unknown as DrizzleDB,
      createMockMailService(),
    );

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
    const service = new AuthService(db, createMockMailService());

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

  it('berhasil mendaftarkan siswa baru, membuat sesi, dan menyembunyikan passwordHash', async () => {
    let hashTersimpan = '';
    const userBaru = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash: 'hash-rahasia',
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
      onboardingCompleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const profilBaru = {
      id: 'uuid-profile-1',
      userId: userBaru.id,
      level: 'SMA',
      grade: '12',
      stream: null,
      readiness: null,
      studyTargets: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertSessionValues = jest.fn().mockResolvedValue(undefined);
    const tx = {
      insert: jest
        .fn()
        .mockReturnValueOnce({
          values: jest
            .fn()
            .mockImplementation((vals: { passwordHash: string }) => {
              hashTersimpan = vals.passwordHash;
              return { returning: jest.fn().mockResolvedValue([userBaru]) };
            }),
        })
        .mockReturnValueOnce({
          values: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([profilBaru]),
          }),
        })
        .mockReturnValueOnce({
          values: insertSessionValues,
        }),
    };

    const db = {
      select: jest.fn().mockReturnValue(mockSelect([])),
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new AuthService(db, createMockMailService());
    const result = await service.register({
      fullname: 'Budi Santoso',
      email: 'BUDI@Example.com',
      password: 'Password!123',
      whatsapp: '081234567890',
      level: 'SMA',
      grade: '12',
    });

    expect(result.sessionToken).toHaveLength(64);
    expect(result.response.status).toBe('success');
    expect(result.response.data.user.email).toBe('budi@example.com');
    expect('passwordHash' in result.response.data.user).toBe(false);
    expect(await bcrypt.compare('Password!123', hashTersimpan)).toBe(true);
    expect(insertSessionValues).toHaveBeenCalledTimes(1);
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

    const service = new AuthService(db, createMockMailService());

    await expect(
      service.login({
        email: 'budi@example.com',
        password: 'SalahPassword!1',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('login valid mengirim kode OTP 6 digit ke email dan belum menerbitkan sesi penuh', async () => {
    const hash = await bcrypt.hash('Password!123', 4);
    const user = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash: hash,
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
      onboardingCompleted: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const tx = {
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined),
        }),
      }),
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest
            .fn()
            .mockResolvedValue([{ id: '11111111-1111-4111-8111-111111111111' }]),
        }),
      }),
    };

    const db = {
      select: jest.fn().mockReturnValue(mockSelect([user])),
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const mailService = createMockMailService();
    const service = new AuthService(db, mailService);
    const result = await service.login({
      email: 'budi@example.com',
      password: 'Password!123',
    });

    expect(result.status).toBe('success');
    expect(result.data.requiresTwoFactor).toBe(true);
    expect(result.data.challengeId).toBe(
      '11111111-1111-4111-8111-111111111111',
    );
    expect(mailService.sendOtpEmail).toHaveBeenCalledTimes(1);
    const sentArgs = (mailService.sendOtpEmail as jest.Mock).mock.calls[0][0];
    expect(sentArgs.to).toBe('budi@example.com');
    expect(sentArgs.code).toMatch(/^\d{6}$/);
  });

  it('verifyTwoFactor menolak kode salah atau kedaluwarsa dan menerbitkan sesi saat kode cocok', async () => {
    const validCode = '482910';
    const baseUser = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash: 'rahasia',
      whatsapp: '081234567890',
      role: 'student',
      isMember: false,
      onboardingCompleted: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 1. Kode salah -> increment attempts dan lempar UnauthorizedException
    const updateWrongMock = jest.fn().mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue(undefined),
      }),
    });
    const dbWrong = {
      select: jest.fn().mockReturnValue(
        mockSelectJoin([
          {
            challenge: {
              id: '11111111-1111-4111-8111-111111111111',
              userId: baseUser.id,
              codeHash: hashSessionToken(validCode),
              attempts: 0,
              maxAttempts: 5,
              expiresAt: new Date(Date.now() + 60_000),
              lastSentAt: new Date(),
              usedAt: null,
            },
            user: baseUser,
          },
        ]),
      ),
      update: updateWrongMock,
    } as unknown as DrizzleDB;

    const serviceWrong = new AuthService(dbWrong, createMockMailService());
    await expect(
      serviceWrong.verifyTwoFactor({
        challengeId: '11111111-1111-4111-8111-111111111111',
        code: '000000',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(updateWrongMock).toHaveBeenCalledTimes(1);

    // 2. Kode kedaluwarsa -> ditolak
    const dbExpired = {
      select: jest.fn().mockReturnValue(
        mockSelectJoin([
          {
            challenge: {
              id: '11111111-1111-4111-8111-111111111111',
              userId: baseUser.id,
              codeHash: hashSessionToken(validCode),
              attempts: 0,
              maxAttempts: 5,
              expiresAt: new Date(Date.now() - 1000),
              lastSentAt: new Date(Date.now() - 600_000),
              usedAt: null,
            },
            user: baseUser,
          },
        ]),
      ),
    } as unknown as DrizzleDB;
    const serviceExpired = new AuthService(dbExpired, createMockMailService());
    await expect(
      serviceExpired.verifyTwoFactor({
        challengeId: '11111111-1111-4111-8111-111111111111',
        code: validCode,
      }),
    ).rejects.toThrow(UnauthorizedException);

    // 3. Kode valid -> tandai usedAt, simpan sesi, return sessionToken + user tanpa passwordHash
    const insertSessionValues = jest.fn().mockResolvedValue(undefined);
    const tx = {
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined),
        }),
      }),
      insert: jest.fn().mockReturnValue({ values: insertSessionValues }),
    };
    const dbOk = {
      select: jest
        .fn()
        .mockReturnValueOnce(
          mockSelectJoin([
            {
              challenge: {
                id: '11111111-1111-4111-8111-111111111111',
                userId: baseUser.id,
                codeHash: hashSessionToken(validCode),
                attempts: 0,
                maxAttempts: 5,
                expiresAt: new Date(Date.now() + 60_000),
                lastSentAt: new Date(),
                usedAt: null,
              },
              user: baseUser,
            },
          ]),
        )
        .mockReturnValueOnce(
          mockSelect([
            {
              id: 'uuid-profile-1',
              userId: baseUser.id,
              level: 'SMA',
              grade: '12',
              stream: 'Saintek',
              readiness: 'Cukup siap',
              studyTargets: [],
            },
          ]),
        ),
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const serviceOk = new AuthService(dbOk, createMockMailService());
    const verified = await serviceOk.verifyTwoFactor({
      challengeId: '11111111-1111-4111-8111-111111111111',
      code: validCode,
    });

    expect(verified.sessionToken).toHaveLength(64);
    expect(verified.response.status).toBe('success');
    expect('passwordHash' in verified.response.data.user).toBe(false);
    expect(insertSessionValues).toHaveBeenCalledTimes(1);
  });

  it('resendTwoFactor menerapkan jeda 60 detik (429) dan mengirim kode baru setelah jeda selesai', async () => {
    const user = {
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
    };

    // Baru dikirim 10 detik lalu -> 429 Too Many Requests
    const dbCooldown = {
      select: jest.fn().mockReturnValue(
        mockSelectJoin([
          {
            challenge: {
              id: '11111111-1111-4111-8111-111111111111',
              lastSentAt: new Date(Date.now() - 10_000),
              usedAt: null,
            },
            user,
          },
        ]),
      ),
    } as unknown as DrizzleDB;

    const serviceCooldown = new AuthService(
      dbCooldown,
      createMockMailService(),
    );
    await expect(
      serviceCooldown.resendTwoFactor({
        challengeId: '11111111-1111-4111-8111-111111111111',
      }),
    ).rejects.toThrow(HttpException);

    try {
      await serviceCooldown.resendTwoFactor({
        challengeId: '11111111-1111-4111-8111-111111111111',
      });
    } catch (err) {
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Sudah > 60 detik -> kirim ulang berhasil
    const dbReady = {
      select: jest.fn().mockReturnValue(
        mockSelectJoin([
          {
            challenge: {
              id: '11111111-1111-4111-8111-111111111111',
              lastSentAt: new Date(Date.now() - 65_000),
              usedAt: null,
            },
            user,
          },
        ]),
      ),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined),
        }),
      }),
    } as unknown as DrizzleDB;

    const mailService = createMockMailService();
    const serviceReady = new AuthService(dbReady, mailService);
    const resent = await serviceReady.resendTwoFactor({
      challengeId: '11111111-1111-4111-8111-111111111111',
    });

    expect(resent.status).toBe('success');
    expect(mailService.sendOtpEmail).toHaveBeenCalledTimes(1);
  });

  it('template email HTML melakukan escape nama dan menampilkan kode 6 digit', () => {
    const tpl = buildOtpEmailTemplate({
      fullname: '<b>Kaisar</b>',
      code: '739104',
      expiresMinutes: 5,
    });
    expect(tpl.subject).toContain('739104');
    expect(tpl.html).toContain('&lt;b&gt;Kaisar&lt;/b&gt;');
    expect(tpl.html).toContain('7 3 9 1 0 4');
    expect(tpl.text).toContain('739104');
  });

  it('mengembalikan payload /me sesuai format standar dan mencabut sesi saat logout', async () => {
    const whereMock = jest.fn().mockResolvedValue(undefined);
    const setMock = jest.fn().mockReturnValue({ where: whereMock });
    const db = {
      update: jest.fn().mockReturnValue({ set: setMock }),
    } as unknown as DrizzleDB;

    const service = new AuthService(db, createMockMailService());
    const me = service.getCurrentUser({
      id: 'uuid-user-1',
      fullname: 'Budi Santoso',
      email: 'budi@example.com',
      whatsapp: '081234567890',
      role: 'student',
      authProvider: 'local',
      isMember: true,
      onboardingCompleted: true,
      level: 'SMA',
      grade: '12',
      stream: 'Saintek',
      readiness: 'Sangat siap',
      studyTargets: ['Teknik Informatika - UI'],
      sessionId: 'session-1',
    });

    expect(me.status).toBe('success');
    expect(me.data.user.isMember).toBe(true);
    expect(me.data.user.onboardingCompleted).toBe(true);
    expect(me.data.profile?.stream).toBe('Saintek');

    const logoutRes = await service.logout('session-1', null);
    expect(logoutRes.status).toBe('success');
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(whereMock).toHaveBeenCalledTimes(1);
  });
});
