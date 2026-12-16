import type { ConfigService } from '@nestjs/config';
import type { DrizzleDB } from '../../database/database.module';
import { GoogleOAuthService } from './google-oauth.service';

function mockSelect(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(rows),
      }),
    }),
  };
}

function createConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

describe('GoogleOAuthService', () => {
  it('mengembalikan null jika kredensial Google OAuth belum diisi dan membuat URL valid saat terisi', () => {
    const unconfigured = new GoogleOAuthService(
      {} as unknown as DrizzleDB,
      createConfig({}),
    );
    expect(unconfigured.buildAuthorizationUrl()).toBeNull();

    const configured = new GoogleOAuthService(
      {} as unknown as DrizzleDB,
      createConfig({
        GOOGLE_CLIENT_ID: 'client-123.apps.googleusercontent.com',
        GOOGLE_CLIENT_SECRET: 'secret-abc',
        GOOGLE_CALLBACK_URL: 'http://localhost:4000/api/auth/google/callback',
      }),
    );
    const result = configured.buildAuthorizationUrl();
    expect(result).not.toBeNull();
    expect(result?.url).toContain('accounts.google.com/o/oauth2/v2/auth');
    expect(result?.url).toContain('client-123.apps.googleusercontent.com');
    expect(result?.state).toHaveLength(48);
  });

  it('verifyState hanya menerima pasangan state yang cocok persis', () => {
    const service = new GoogleOAuthService(
      {} as unknown as DrizzleDB,
      createConfig({}),
    );
    expect(service.verifyState('abc123', 'abc123')).toBe(true);
    expect(service.verifyState('abc123', 'xyz789')).toBe(false);
    expect(service.verifyState(undefined, 'abc123')).toBe(false);
  });

  it('membuat akun Google baru tanpa 2FA dan mengarahkan ke onboarding untuk melengkapi WhatsApp', async () => {
    const createdUser = {
      id: 'uuid-google-1',
      fullname: 'Nadia Google',
      email: 'nadia@gmail.com',
      passwordHash: null,
      whatsapp: null,
      role: 'student',
      authProvider: 'google',
      googleId: 'google-sub-1',
      isMember: false,
      onboardingCompleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertSessionValues = jest.fn().mockResolvedValue(undefined);
    const tx = {
      select: jest
        .fn()
        .mockReturnValueOnce(mockSelect([]))
        .mockReturnValueOnce(mockSelect([])),
      insert: jest
        .fn()
        .mockReturnValueOnce({
          values: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([createdUser]),
          }),
        })
        .mockReturnValueOnce({
          values: insertSessionValues,
        }),
    };

    const db = {
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new GoogleOAuthService(db, createConfig({}));
    const result = await service.completeGoogleLogin({
      sub: 'google-sub-1',
      email: 'nadia@gmail.com',
      emailVerified: true,
      name: 'Nadia Google',
    });

    expect(result.sessionToken).toHaveLength(64);
    expect(result.redirectPath).toBe('/student/onboarding?source=google');
    expect(insertSessionValues).toHaveBeenCalledTimes(1);
  });

  it('menautkan googleId pada akun email yang sudah ada dan langsung ke dashboard bila profil lengkap', async () => {
    const existingUser = {
      id: 'uuid-existing-1',
      fullname: 'Budi Santoso',
      email: 'budi@gmail.com',
      passwordHash: 'hashed',
      whatsapp: '081234567890',
      role: 'student',
      authProvider: 'local',
      googleId: null,
      isMember: true,
      onboardingCompleted: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const linkedUser = { ...existingUser, googleId: 'google-sub-99' };

    const updateSet = jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        returning: jest.fn().mockResolvedValue([linkedUser]),
      }),
    });
    const tx = {
      select: jest
        .fn()
        .mockReturnValueOnce(mockSelect([existingUser]))
        .mockReturnValueOnce(mockSelect([{ id: 'profile-1' }])),
      update: jest.fn().mockReturnValue({ set: updateSet }),
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockResolvedValue(undefined),
      }),
    };

    const db = {
      transaction: jest
        .fn()
        .mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as DrizzleDB;

    const service = new GoogleOAuthService(db, createConfig({}));
    const result = await service.completeGoogleLogin({
      sub: 'google-sub-99',
      email: 'budi@gmail.com',
      emailVerified: true,
      name: 'Budi Santoso',
    });

    expect(updateSet).toHaveBeenCalledTimes(1);
    expect(result.sessionToken).toHaveLength(64);
    expect(result.redirectPath).toBe('/student/dashboard');
  });
});
