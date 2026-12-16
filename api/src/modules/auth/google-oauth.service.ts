import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq, or } from 'drizzle-orm';
import { hashSessionToken, SESSION_DURATION_MS } from '../../common/auth';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  sessionsTable,
  studentProfilesTable,
  type User,
  usersTable,
} from '../../database/schema';
import type { SessionClientMeta } from './auth.service';

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/**
 * Layanan Google OAuth 2.0 Authorization Code flow (FR-02, FR-03, FR-04).
 * Login Google langsung menerbitkan sesi HttpOnly tanpa kode 2FA email tambahan.
 */
@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    private readonly configService: ConfigService,
  ) {}

  getFrontendUrl(): string {
    return (
      this.configService.get<string>('FRONTEND_URL')?.replace(/\/+$/, '') ||
      'http://localhost:3000'
    );
  }

  private getOAuthConfig() {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim();
    const clientSecret = this.configService
      .get<string>('GOOGLE_CLIENT_SECRET')
      ?.trim();
    const port = Number(this.configService.get<string>('PORT') || 4000);
    const callbackUrl =
      this.configService.get<string>('GOOGLE_CALLBACK_URL')?.trim() ||
      `http://localhost:${port}/api/auth/google/callback`;

    return { clientId, clientSecret, callbackUrl };
  }

  /** Membangun URL otorisasi Google dan token state acak untuk proteksi CSRF. */
  buildAuthorizationUrl(): { url: string; state: string } | null {
    const { clientId, clientSecret, callbackUrl } = this.getOAuthConfig();
    if (!clientId || !clientSecret) return null;

    const state = randomBytes(24).toString('hex');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });

    return {
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      state,
    };
  }

  /** Memverifikasi state OAuth secara aman dari serangan timing. */
  verifyState(queryState: string | undefined, cookieState: string | null) {
    if (!queryState || !cookieState) return false;
    const a = Buffer.from(queryState, 'utf8');
    const b = Buffer.from(cookieState, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  /** Menukar authorization code menjadi profil akun Google yang terverifikasi. */
  async exchangeCodeForProfile(code: string): Promise<GoogleProfile> {
    const { clientId, clientSecret, callbackUrl } = this.getOAuthConfig();
    if (!clientId || !clientSecret) {
      throw new UnauthorizedException(
        'Integrasi Google OAuth belum dikonfigurasi di server.',
      );
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      this.logger.warn(
        `Gagal menukar kode OAuth Google (status ${tokenResponse.status}).`,
      );
      throw new UnauthorizedException(
        'Gagal memverifikasi otorisasi Google. Silakan coba lagi.',
      );
    }

    const tokenPayload = (await tokenResponse.json()) as {
      access_token?: string;
    };
    if (!tokenPayload.access_token) {
      throw new UnauthorizedException('Token akses Google tidak tersedia.');
    }

    const userInfoResponse = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
      },
    );

    if (!userInfoResponse.ok) {
      throw new UnauthorizedException(
        'Gagal membaca profil akun Google Anda.',
      );
    }

    const info = (await userInfoResponse.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!info.sub || !info.email || info.email_verified !== true) {
      throw new UnauthorizedException(
        'Akun Google harus memiliki alamat email yang terverifikasi.',
      );
    }

    return {
      sub: info.sub,
      email: info.email.trim().toLowerCase(),
      emailVerified: true,
      name: (info.name || info.email.split('@')[0] || 'Peserta').trim(),
    };
  }

  /**
   * Menyelesaikan login/daftar akun Google: menautkan email terverifikasi jika sudah ada,
   * atau membuat akun baru, lalu langsung menerbitkan sesi HttpOnly tanpa 2FA email tambahan.
   */
  async completeGoogleLogin(
    profile: GoogleProfile,
    meta?: SessionClientMeta,
  ): Promise<{ sessionToken: string; redirectPath: string; userId: string }> {
    const email = profile.email.trim().toLowerCase();
    const now = new Date();
    const sessionToken = randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

    const { user, hasStudentProfile } = await this.db.transaction(
      async (tx) => {
        const [existing] = await tx
          .select()
          .from(usersTable)
          .where(
            or(eq(usersTable.googleId, profile.sub), eq(usersTable.email, email)),
          )
          .limit(1);

        let activeUser: User;
        if (existing) {
          if (!existing.googleId) {
            const [linked] = await tx
              .update(usersTable)
              .set({ googleId: profile.sub, updatedAt: now })
              .where(eq(usersTable.id, existing.id))
              .returning();
            activeUser = linked;
          } else {
            activeUser = existing;
          }
        } else {
          const [created] = await tx
            .insert(usersTable)
            .values({
              fullname: profile.name,
              email,
              passwordHash: null,
              whatsapp: null,
              role: 'student',
              authProvider: 'google',
              googleId: profile.sub,
              onboardingCompleted: false,
            })
            .returning();
          activeUser = created;
        }

        await tx.insert(sessionsTable).values({
          userId: activeUser.id,
          tokenHash,
          userAgent: meta?.userAgent ?? null,
          ipAddress: meta?.ipAddress ?? null,
          expiresAt,
        });

        let hasProfile = false;
        if (activeUser.role === 'student') {
          const [existingProfile] = await tx
            .select({ id: studentProfilesTable.id })
            .from(studentProfilesTable)
            .where(eq(studentProfilesTable.userId, activeUser.id))
            .limit(1);
          hasProfile = Boolean(existingProfile);
        }

        return { user: activeUser, hasStudentProfile: hasProfile };
      },
    );

    const needsOnboarding =
      user.role === 'student' &&
      (!user.onboardingCompleted || !user.whatsapp || !hasStudentProfile);

    const redirectPath = needsOnboarding
      ? '/student/onboarding?source=google'
      : `/${user.role}/dashboard`;

    return { sessionToken, redirectPath, userId: user.id };
  }
}
