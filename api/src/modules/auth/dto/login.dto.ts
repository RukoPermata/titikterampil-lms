import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

/** Data input yang divalidasi otomatis saat login email dan kata sandi. */
export class LoginDto {
  @IsEmail({}, { message: 'Format alamat email tidak valid.' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Kata sandi wajib diisi.' })
  password: string;
}
