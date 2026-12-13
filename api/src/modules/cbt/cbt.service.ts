import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan engine ujian CBT & evaluasi (PIC: Fauzan Zulfa Muhammad).
 * Cakupan UAS: sesi attempt, validasi timer server, simpan jawaban, penilaian objektif, riwayat, dan leaderboard.
 */
@Injectable()
export class CbtService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul cbt. */
  getModuleInfo() {
    return {
      module: 'cbt',
      owner: 'Fauzan Zulfa Muhammad (103022400032)',
      databaseConnected: Boolean(this.db),
    };
  }
}
