import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan ruang kerja pengajar & penilaian esai (PIC: Hilmy Rafi).
 * Cakupan UAS: daftar pengumpulan esai, input koreksi nilai & umpan balik, serta audit status Member oleh pengajar.
 */
@Injectable()
export class GradingService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul grading. */
  getModuleInfo() {
    return {
      module: 'grading',
      owner: 'Hilmy Rafi (103022400061)',
      databaseConnected: Boolean(this.db),
    };
  }
}
