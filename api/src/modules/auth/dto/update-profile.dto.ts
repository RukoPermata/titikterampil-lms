import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  ALLOWED_READINESS,
  ALLOWED_STREAMS,
  type ReadinessLevel,
  type StudyStream,
} from './onboarding.dto';
import { ALLOWED_LEVELS, type EducationLevel } from './register.dto';

/** Data pembaruan profil peserta (Layar 15 / FR-07 & FR-08). */
export class UpdateProfileDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @MaxLength(255)
  fullname: string;

  @IsString()
  @Matches(/^(\+628|628|08)[0-9]{8,12}$/, {
    message: 'Nomor WhatsApp harus diawali 08 atau 628 (10-14 digit).',
  })
  whatsapp: string;

  @IsIn(ALLOWED_LEVELS, {
    message: 'Jenjang pendidikan harus salah satu dari SD, SMP, SMA, atau Umum.',
  })
  level: EducationLevel;

  @IsString()
  @IsNotEmpty({ message: 'Tingkat kelas wajib diisi.' })
  @MaxLength(20)
  grade: string;

  @IsOptional()
  @IsIn(ALLOWED_STREAMS, {
    message: 'Rumpun belajar harus salah satu dari Saintek, Soshum, atau Campuran.',
  })
  stream?: StudyStream;

  @IsOptional()
  @IsIn(ALLOWED_READINESS, {
    message:
      'Tingkat kesiapan harus Masih mencari arah, Cukup siap, atau Sangat siap.',
  })
  readiness?: ReadinessLevel;

  @IsOptional()
  @IsArray({ message: 'Target studi harus berupa daftar teks.' })
  @ArrayMaxSize(3, {
    message: 'Maksimal 3 target program studi yang diperbolehkan.',
  })
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  studyTargets?: string[];
}
