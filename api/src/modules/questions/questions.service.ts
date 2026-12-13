import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan bank soal & impor massal (PIC: Farrel Irham Adzkaar Susanto).
 * Cakupan UAS: CRUD 5 tipe soal, unggah gambar soal, dan impor CSV/Excel.
 */
@Injectable()
export class QuestionsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul questions. */
  getModuleInfo() {
    return {
      module: 'questions',
      owner: 'Farrel Irham Adzkaar Susanto (103022400105)',
      databaseConnected: Boolean(this.db),
    };
  }
}
