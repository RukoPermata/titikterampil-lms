import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  essaySubmissionsTable,
  tryoutsTable,
  usersTable,
} from '../../database/schema';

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

  /**
   * Menyusun ringkasan eksekutif Dashboard Admin (Layar 22).
   * Kontrak keluaran mengikuti pemeriksaan pada klien admin frontend.
   * @returns {Promise<Object>} Ringkasan berstatus success dengan dua belas angka.
   */
  async getAdminSummary() {
    const [userStats] = await this.db
      .select({
        totalUsers: sql<number>`count(*)::int`,
        totalStudents: sql<number>`count(*) filter (where ${usersTable.role} = 'student')::int`,
        totalTeachers: sql<number>`count(*) filter (where ${usersTable.role} = 'teacher')::int`,
        totalAdmins: sql<number>`count(*) filter (where ${usersTable.role} = 'admin')::int`,
        activeMembers: sql<number>`count(*) filter (where ${usersTable.role} = 'student' and ${usersTable.isMember} = true)::int`,
      })
      .from(usersTable);

    const [packageStats] = await this.db
      .select({
        totalPackages: sql<number>`count(*)::int`,
        publishedPackages: sql<number>`count(*) filter (where ${tryoutsTable.status} = 'Terbit')::int`,
        unclassifiedPackages: sql<number>`count(*) filter (where ${tryoutsTable.status} is null)::int`,
      })
      .from(tryoutsTable);

    const [essayStats] = await this.db
      .select({
        pendingEssays: sql<number>`count(*) filter (where ${essaySubmissionsTable.status} <> 'Selesai')::int`,
      })
      .from(essaySubmissionsTable);

    return {
      status: 'success',
      data: {
        totalUsers: userStats?.totalUsers ?? 0,
        totalStudents: userStats?.totalStudents ?? 0,
        totalTeachers: userStats?.totalTeachers ?? 0,
        totalAdmins: userStats?.totalAdmins ?? 0,
        activeMembers: userStats?.activeMembers ?? 0,
        totalPackages: packageStats?.totalPackages ?? 0,
        publishedPackages: packageStats?.publishedPackages ?? 0,
        unclassifiedPackages: packageStats?.unclassifiedPackages ?? 0,
        estimatedRevenue: 0,
        pendingTransactions: 0,
        pendingEssays: essayStats?.pendingEssays ?? 0,
      },
    };
  }
}
