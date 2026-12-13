import type { DrizzleDB } from '../../database/database.module';
import { UsersService } from './users.service';

/** Helper mock untuk rantai select().from() yang mengembalikan satu baris agregat. */
function mockAggregate(hasil: unknown[]) {
  return { from: jest.fn().mockResolvedValue(hasil) };
}

describe('UsersService.getAdminSummary', () => {
  it('menyusun dua belas angka ringkasan dari tiga agregasi database', async () => {
    const select = jest
      .fn()
      .mockReturnValueOnce(mockAggregate([{
        totalUsers: 12,
        totalStudents: 8,
        totalTeachers: 3,
        totalAdmins: 1,
        activeMembers: 5,
      }]))
      .mockReturnValueOnce(mockAggregate([{
        totalPackages: 7,
        publishedPackages: 4,
        unclassifiedPackages: 1,
      }]))
      .mockReturnValueOnce(mockAggregate([{ pendingEssays: 2 }]));
    const db = { select } as unknown as DrizzleDB;
    const service = new UsersService(db);

    await expect(service.getAdminSummary()).resolves.toEqual({
      status: 'success',
      data: {
        totalUsers: 12,
        totalStudents: 8,
        totalTeachers: 3,
        totalAdmins: 1,
        activeMembers: 5,
        totalPackages: 7,
        publishedPackages: 4,
        unclassifiedPackages: 1,
        estimatedRevenue: 0,
        pendingTransactions: 0,
        pendingEssays: 2,
      },
    });
    expect(select).toHaveBeenCalledTimes(3);
  });

  it('memakai angka nol saat agregasi tidak mengembalikan baris', async () => {
    const select = jest.fn().mockReturnValue(mockAggregate([]));
    const db = { select } as unknown as DrizzleDB;
    const service = new UsersService(db);

    const hasil = await service.getAdminSummary();

    expect(hasil.status).toBe('success');
    expect(Object.values(hasil.data)).toEqual(Array(11).fill(0));
    for (const nilai of Object.values(hasil.data)) {
      expect(Number.isFinite(nilai)).toBe(true);
      expect(nilai).toBeGreaterThanOrEqual(0);
    }
  });
});
