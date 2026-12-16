import { IsString, IsUUID, Matches } from 'class-validator';

/** Data input untuk verifikasi kode OTP 6 digit pada langkah 2FA. */
export class VerifyTwoFactorDto {
  @IsUUID('4', { message: 'ID tantangan verifikasi 2FA tidak valid.' })
  challengeId: string;

  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'Kode verifikasi harus berupa 6 digit angka.',
  })
  code: string;
}

/** Data input untuk mengirim ulang kode OTP 2FA dengan jeda 60 detik. */
export class ResendTwoFactorDto {
  @IsUUID('4', { message: 'ID tantangan verifikasi 2FA tidak valid.' })
  challengeId: string;
}
