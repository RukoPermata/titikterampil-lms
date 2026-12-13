import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const ALLOWED_LEVELS = ['SD', 'SMP', 'SMA', 'Umum'] as const;
export type EducationLevel = (typeof ALLOWED_LEVELS)[number];

/** Data input yang divalidasi otomatis oleh ValidationPipe saat registrasi siswa. */
export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @MaxLength(255)
  fullname: string;

  @IsEmail({}, { message: 'Format alamat email tidak valid.' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter.' })
  @Matches(/[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/, {
    message: 'Kata sandi wajib mengandung minimal satu simbol khusus.',
  })
  password: string;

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
  grade: string;
}
