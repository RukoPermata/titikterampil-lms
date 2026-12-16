import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { and, eq, isNull } from 'drizzle-orm';
import {
  type AuthenticatedUser,
  hashSessionToken,
  SESSION_DURATION_MS,
} from '../../common/auth';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  authOtpChallengesTable,
  sessionsTable,
  type StudentProfile,
  studentProfilesTable,
  usersTable,
} from '../../database/schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendTwoFactorDto, VerifyTwoFactorDto } from './dto/two-factor.dto';
import { MailService } from './mail.service';
import { hapusPasswordHash, validasiJenjangKelas } from './profile.service';

const OTP_EXPIRES_MINUTES = 5;
const OTP_EXPIRES_MS = OTP_EXPIRES_MINUTES * 60 * 1000;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_RESEND_COOLDOWN_MS = OTP_RESEND_COOLDOWN_SECONDS * 1000;
const OTP_MAX_ATTEMPTS = 5;

export interface SessionClientMeta {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    private readonly mailService: MailService,
  ) {}

  getModuleInfo() {
    return {
      module: 'auth',
      owner: 'Kaisar Rayfa Al Baihaqqi (103022400110)',
      databaseConnected: Boolean(this.db),
    };
  }

  // Registrasi akun siswa baru + simpan profil jenjang + buat sesi login
  async register(dto: RegisterDto, meta?: SessionClientMeta) {
    validasiJenjangKelas(dto.level, dto.grade);

    const email = dto.email.trim().toLowerCase();
    const whatsapp = dto.whatsapp.trim().replace(/[\s-]/g, '');

    const [sudahAda] = await this.db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (sudahAda) {
      throw new ConflictException('Alamat email sudah terdaftar.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const sessionToken = randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    const hasil = await this.db.transaction(async (tx) => {
      const [userBaru] = await tx
        .insert(usersTable)
        .values({
          fullname: dto.fullname.trim(),
          email,
          passwordHash,
          whatsapp,
          role: 'student',
        })
        .returning();

      const [profilBaru] = await tx
        .insert(studentProfilesTable)
        .values({
          userId: userBaru.id,
          level: dto.level,
          grade: String(dto.grade),
        })
        .returning();

      await tx.insert(sessionsTable).values({
        userId: userBaru.id,
        tokenHash,
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt,
      });

      return { user: userBaru, profile: profilBaru };
    });

    return {
      sessionToken,
      response: {
        status: 'success',
        message: 'Pendaftaran akun berhasil.',
        data: {
          user: hapusPasswordHash(hasil.user),
          profile: hasil.profile,
        },
      },
    };
  }

  // Login email & kata sandi -> kirim kode OTP 2FA ke email (sesi belum diberikan sebelum kode valid)
  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const [user] = await this.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException(
        'Email atau kata sandi yang Anda masukkan salah.',
      );
    }

    const sandiCocok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!sandiCocok) {
      throw new UnauthorizedException(
        'Email atau kata sandi yang Anda masukkan salah.',
      );
    }

    const now = new Date();
    const code = this.buatKodeOtp();
    const codeHash = hashSessionToken(code);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRES_MS);

    const challenge = await this.db.transaction(async (tx) => {
      await tx
        .update(authOtpChallengesTable)
        .set({ usedAt: now })
        .where(
          and(
            eq(authOtpChallengesTable.userId, user.id),
            isNull(authOtpChallengesTable.usedAt),
          ),
        );

      const [created] = await tx
        .insert(authOtpChallengesTable)
        .values({
          userId: user.id,
          codeHash,
          attempts: 0,
          maxAttempts: OTP_MAX_ATTEMPTS,
          expiresAt,
          lastSentAt: now,
        })
        .returning();

      return created;
    });

    const mailResult = await this.mailService.sendOtpEmail({
      to: user.email,
      fullname: user.fullname,
      code,
      expiresMinutes: OTP_EXPIRES_MINUTES,
    });

    return {
      status: 'success',
      message: 'Kode verifikasi 6 digit telah dikirim ke email Anda.',
      data: {
        requiresTwoFactor: true,
        challengeId: challenge.id,
        email: user.email,
        expiresInSeconds: OTP_EXPIRES_MINUTES * 60,
        resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
        delivery: mailResult.delivery,
      },
    };
  }

  // Verifikasi kode OTP 6 digit -> tandai sekali pakai & terbitkan sesi cookie HttpOnly
  async verifyTwoFactor(dto: VerifyTwoFactorDto, meta?: SessionClientMeta) {
    const [row] = await this.db
      .select({
        challenge: authOtpChallengesTable,
        user: usersTable,
      })
      .from(authOtpChallengesTable)
      .innerJoin(usersTable, eq(authOtpChallengesTable.userId, usersTable.id))
      .where(eq(authOtpChallengesTable.id, dto.challengeId))
      .limit(1);

    if (!row) {
      throw new UnauthorizedException(
        'Sesi verifikasi tidak ditemukan. Silakan masuk ulang.',
      );
    }

    const { challenge, user } = row;
    const now = new Date();

    if (challenge.usedAt) {
      throw new UnauthorizedException(
        'Kode verifikasi sudah pernah digunakan. Silakan masuk ulang.',
      );
    }

    if (challenge.expiresAt <= now) {
      throw new UnauthorizedException(
        'Kode verifikasi telah kedaluwarsa. Silakan kirim ulang kode baru.',
      );
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      throw new UnauthorizedException(
        'Batas percobaan kode verifikasi tercapai. Silakan kirim ulang kode baru.',
      );
    }

    const inputHash = hashSessionToken(dto.code);
    const isCodeMatch = this.bandingkanHashAman(inputHash, challenge.codeHash);

    if (!isCodeMatch) {
      const nextAttempts = challenge.attempts + 1;
      await this.db
        .update(authOtpChallengesTable)
        .set({ attempts: nextAttempts })
        .where(eq(authOtpChallengesTable.id, challenge.id));

      const sisa = Math.max(0, challenge.maxAttempts - nextAttempts);
      throw new UnauthorizedException(
        sisa > 0
          ? `Kode verifikasi salah. Sisa percobaan: ${sisa} kali.`
          : 'Kode verifikasi salah dan batas percobaan tercapai. Silakan kirim ulang kode baru.',
      );
    }

    const sessionToken = randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

    await this.db.transaction(async (tx) => {
      await tx
        .update(authOtpChallengesTable)
        .set({ usedAt: now })
        .where(eq(authOtpChallengesTable.id, challenge.id));

      await tx.insert(sessionsTable).values({
        userId: user.id,
        tokenHash,
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt,
      });
    });

    let profile: StudentProfile | null = null;
    if (user.role === 'student') {
      const [dataProfil] = await this.db
        .select()
        .from(studentProfilesTable)
        .where(eq(studentProfilesTable.userId, user.id))
        .limit(1);
      profile = dataProfil ?? null;
    }

    return {
      sessionToken,
      response: {
        status: 'success',
        message: 'Verifikasi 2FA berhasil. Selamat datang!',
        data: {
          user: hapusPasswordHash(user),
          profile,
        },
      },
    };
  }

  // Kirim ulang kode OTP 2FA dengan proteksi jeda 60 detik (NFR-08)
  async resendTwoFactor(dto: ResendTwoFactorDto) {
    const [row] = await this.db
      .select({
        challenge: authOtpChallengesTable,
        user: usersTable,
      })
      .from(authOtpChallengesTable)
      .innerJoin(usersTable, eq(authOtpChallengesTable.userId, usersTable.id))
      .where(eq(authOtpChallengesTable.id, dto.challengeId))
      .limit(1);

    if (!row || row.challenge.usedAt) {
      throw new UnauthorizedException(
        'Sesi verifikasi tidak valid atau sudah selesai. Silakan masuk ulang.',
      );
    }

    const now = new Date();
    const elapsedMs = now.getTime() - row.challenge.lastSentAt.getTime();
    if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000,
      );
      throw new HttpException(
        {
          status: 'error',
          message: `Tunggu ${retryAfterSeconds} detik sebelum mengirim ulang kode verifikasi.`,
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = this.buatKodeOtp();
    const codeHash = hashSessionToken(code);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRES_MS);

    await this.db
      .update(authOtpChallengesTable)
      .set({
        codeHash,
        attempts: 0,
        expiresAt,
        lastSentAt: now,
      })
      .where(eq(authOtpChallengesTable.id, row.challenge.id));

    const mailResult = await this.mailService.sendOtpEmail({
      to: row.user.email,
      fullname: row.user.fullname,
      code,
      expiresMinutes: OTP_EXPIRES_MINUTES,
    });

    return {
      status: 'success',
      message: 'Kode verifikasi baru telah dikirim ke email Anda.',
      data: {
        challengeId: row.challenge.id,
        email: row.user.email,
        expiresInSeconds: OTP_EXPIRES_MINUTES * 60,
        resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
        delivery: mailResult.delivery,
      },
    };
  }

  // Membentuk respons standar untuk GET /api/auth/me dari req.user yang sudah terverifikasi
  getCurrentUser(authUser: AuthenticatedUser) {
    return {
      status: 'success',
      data: {
        user: {
          id: authUser.id,
          fullname: authUser.fullname,
          email: authUser.email,
          whatsapp: authUser.whatsapp ?? '',
          role: authUser.role,
          authProvider: authUser.authProvider,
          isMember: authUser.isMember,
          onboardingCompleted: authUser.onboardingCompleted,
        },
        profile:
          authUser.role === 'student' && authUser.level
            ? {
                level: authUser.level,
                grade: authUser.grade ?? '',
                stream: authUser.stream ?? null,
                readiness: authUser.readiness ?? null,
                studyTargets: authUser.studyTargets ?? [],
              }
            : null,
      },
    };
  }

  // Mencabut sesi aktif di tabel sessions saat logout
  async logout(sessionId?: string, rawToken?: string | null) {
    const now = new Date();
    if (sessionId) {
      await this.db
        .update(sessionsTable)
        .set({ revokedAt: now })
        .where(
          and(eq(sessionsTable.id, sessionId), isNull(sessionsTable.revokedAt)),
        );
    } else if (rawToken) {
      const tokenHash = hashSessionToken(rawToken);
      await this.db
        .update(sessionsTable)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessionsTable.tokenHash, tokenHash),
            isNull(sessionsTable.revokedAt),
          ),
        );
    }

    return {
      status: 'success',
      message: 'Berhasil keluar dari sesi.',
    };
  }

  private buatKodeOtp(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private bandingkanHashAman(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}
