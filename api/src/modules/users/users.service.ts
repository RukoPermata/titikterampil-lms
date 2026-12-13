import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan manajemen pengguna & profil (PIC: Rayazka Aris & Kaisar Rayfa).
 * Cakupan UAS: CRUD pengguna admin, profil peserta, status Member, dan ringkasan eksekutif.
 */
@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul users. */
  getModuleInfo() {
    return {
      module: 'users',
      owner: 'Rayazka Aris (103022400096) & Kaisar Rayfa (103022400110)',
      databaseConnected: Boolean(this.db),
    };
  }
}
