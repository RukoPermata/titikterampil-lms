import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan autentikasi Titik Terampil (PIC: Kaisar Rayfa Al Baihaqqi).
 * Cakupan UAS: register, login, hashing sandi, session token, OTP 2FA email, dan Google OAuth.
 */
@Injectable()
export class AuthService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul auth. */
  getModuleInfo() {
    return {
      module: 'auth',
      owner: 'Kaisar Rayfa Al Baihaqqi (103022400110)',
      databaseConnected: Boolean(this.db),
    };
  }
}
