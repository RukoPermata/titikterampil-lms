import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { AuthenticatedUser } from '../../common/auth';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  type StudentProfile,
  studentProfilesTable,
  type User,
  usersTable,
} from '../../database/schema';
import { OnboardingDto } from './dto/onboarding.dto';
import { type EducationLevel } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export const KELAS_PER_JENJANG: Record<EducationLevel, string[]> = {
  SD: ['4', '5', '6'],
  SMP: ['7', '8', '9'],
  SMA: ['10', '11', '12', 'Gap Year'],
  Umum: ['Umum'],
};

/** Memastikan pasangan jenjang pendidikan dan tingkat kelas konsisten. */
export function validasiJenjangKelas(level: EducationLevel, grade: string) {
  const daftarKelas = KELAS_PER_JENJANG[level] ?? [];
  if (!daftarKelas.includes(String(grade))) {
    throw new BadRequestException(
      `Pilihan kelas ${grade} tidak sesuai dengan jenjang ${level}.`,
    );
  }
}

/** Menghapus field passwordHash sebelum data user dikirim ke klien. */
export function hapusPasswordHash(user: User) {
  const { passwordHash: _passwordHash, ...dataAman } = user;
  return dataAman;
}

/**
 * Layanan pengelolaan personalisasi awal (onboarding) dan profil peserta (Layar 05 & 15).
 */
@Injectable()
export class ProfileService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  async saveOnboarding(authUser: AuthenticatedUser, dto: OnboardingDto) {
    const targetLevel = dto.level ?? authUser.level ?? 'SMA';
    const targetGrade = dto.grade ?? authUser.grade ?? '12';
    validasiJenjangKelas(targetLevel, targetGrade);

    const studyTargets = this.bersihkanTargetStudi(
      dto.studyTargets,
      targetLevel,
    );
    const cleanedWa = dto.whatsapp
      ? dto.whatsapp.trim().replace(/[\s-]/g, '')
      : undefined;
    const now = new Date();

    const hasil = await this.db.transaction(async (tx) => {
      const [updatedUser] = await tx
        .update(usersTable)
        .set({
          ...(cleanedWa ? { whatsapp: cleanedWa } : {}),
          onboardingCompleted: true,
          updatedAt: now,
        })
        .where(eq(usersTable.id, authUser.id))
        .returning();

      const [existingProfile] = await tx
        .select()
        .from(studentProfilesTable)
        .where(eq(studentProfilesTable.userId, authUser.id))
        .limit(1);

      let savedProfile: StudentProfile;
      if (existingProfile) {
        const [updatedProfile] = await tx
          .update(studentProfilesTable)
          .set({
            level: targetLevel,
            grade: String(targetGrade),
            stream: dto.stream ?? existingProfile.stream,
            readiness: dto.readiness ?? existingProfile.readiness,
            studyTargets:
              dto.studyTargets !== undefined
                ? studyTargets
                : existingProfile.studyTargets,
            updatedAt: now,
          })
          .where(eq(studentProfilesTable.userId, authUser.id))
          .returning();
        savedProfile = updatedProfile;
      } else {
        const [insertedProfile] = await tx
          .insert(studentProfilesTable)
          .values({
            userId: authUser.id,
            level: targetLevel,
            grade: String(targetGrade),
            stream: dto.stream ?? null,
            readiness: dto.readiness ?? null,
            studyTargets,
          })
          .returning();
        savedProfile = insertedProfile;
      }

      return { user: updatedUser, profile: savedProfile };
    });

    return {
      status: 'success',
      message: 'Personalisasi awal berhasil disimpan.',
      data: {
        user: hapusPasswordHash(hasil.user),
        profile: hasil.profile,
      },
    };
  }

  async updateProfile(authUser: AuthenticatedUser, dto: UpdateProfileDto) {
    validasiJenjangKelas(dto.level, dto.grade);

    const studyTargets = this.bersihkanTargetStudi(dto.studyTargets, dto.level);
    const cleanedWa = dto.whatsapp.trim().replace(/[\s-]/g, '');
    const now = new Date();

    const hasil = await this.db.transaction(async (tx) => {
      const [updatedUser] = await tx
        .update(usersTable)
        .set({
          fullname: dto.fullname.trim(),
          whatsapp: cleanedWa,
          updatedAt: now,
        })
        .where(eq(usersTable.id, authUser.id))
        .returning();

      let savedProfile: StudentProfile | null = null;
      if (authUser.role === 'student') {
        const [existingProfile] = await tx
          .select()
          .from(studentProfilesTable)
          .where(eq(studentProfilesTable.userId, authUser.id))
          .limit(1);

        if (existingProfile) {
          const [updatedProfile] = await tx
            .update(studentProfilesTable)
            .set({
              level: dto.level,
              grade: String(dto.grade),
              stream: dto.stream ?? existingProfile.stream,
              readiness: dto.readiness ?? existingProfile.readiness,
              studyTargets:
                dto.studyTargets !== undefined
                  ? studyTargets
                  : existingProfile.studyTargets,
              updatedAt: now,
            })
            .where(eq(studentProfilesTable.userId, authUser.id))
            .returning();
          savedProfile = updatedProfile;
        } else {
          const [insertedProfile] = await tx
            .insert(studentProfilesTable)
            .values({
              userId: authUser.id,
              level: dto.level,
              grade: String(dto.grade),
              stream: dto.stream ?? null,
              readiness: dto.readiness ?? null,
              studyTargets,
            })
            .returning();
          savedProfile = insertedProfile;
        }
      }

      return { user: updatedUser, profile: savedProfile };
    });

    return {
      status: 'success',
      message: 'Profil siswa berhasil diperbarui.',
      data: {
        user: hapusPasswordHash(hasil.user),
        profile: hasil.profile,
      },
    };
  }

  private bersihkanTargetStudi(
    targets: string[] | undefined,
    level: EducationLevel,
  ): string[] {
    if (!Array.isArray(targets)) return [];
    const cleaned = targets.map((t) => String(t ?? '').trim()).filter(Boolean);
    if (cleaned.length > 3) {
      throw new BadRequestException(
        'Maksimal 3 target program studi yang diperbolehkan.',
      );
    }
    if (level !== 'SMA' && level !== 'Umum') {
      return [];
    }
    return cleaned;
  }
}
