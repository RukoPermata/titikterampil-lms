import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

/**
 * Layanan transaksi, pembayaran, & voucher (PIC: Fityah Bayoediansyah Harahap).
 * Cakupan UAS: checkout Midtrans Snap, webhook notifikasi pembayaran, dan manajemen kuota voucher atomik.
 */
@Injectable()
export class PaymentsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  /** Mengembalikan status kesiapan kerangka modul payments. */
  getModuleInfo() {
    return {
      module: 'payments',
      owner: 'Fityah Bayoediansyah Harahap (103022400085)',
      databaseConnected: Boolean(this.db),
    };
  }
}
