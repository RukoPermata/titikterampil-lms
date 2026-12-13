import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan manajemen paket tryout & subtes (PIC: Farrel Irham Adzkaar Susanto).
 * Cakupan UAS: CRUD paket tryout, susunan subtes, timer per subtes, dan publikasi paket.
 */
@Injectable()
export class TryoutsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul tryouts. */
  getModuleInfo() {
    return {
      module: 'tryouts',
      owner: 'Farrel Irham Adzkaar Susanto (103022400105)',
      databaseConnected: Boolean(this.db),
    };
  }
}
