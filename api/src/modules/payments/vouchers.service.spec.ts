import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { DrizzleDB } from '../../database/database.module';
import { VouchersService } from './vouchers.service';

function mockSelectWhereLimit(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(rows),
      }),
    }),
  };
}

function mockSelectOrderBy(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      orderBy: jest.fn().mockResolvedValue(rows),
    }),
  };
}

describe('VouchersService', () => {
  it('berhasil membuat voucher baru dan menormalisasi kode ke huruf kapital', async () => {
    const createdRow = {
      id: '11111111-1111-4111-8111-111111111111',
      code: 'PROMO2026',
      title: 'Promo Tryout Gratis',
      quota: 50,
      usedCount: 0,
      validUntil: '2026-12-31',
      applicablePackages: ['all'],
      status: 'Aktif',
    };

    const db = {
      select: jest.fn().mockReturnValue(mockSelectWhereLimit([])),
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([createdRow]),
        }),
      }),
    } as unknown as DrizzleDB;

    const service = new VouchersService(db);
    const result = await service.create({
      code: ' promo2026 ',
      title: ' Promo Tryout Gratis ',
      quota: 50,
      validUntil: '2026-12-31',
      applicablePackages: ['all'],
    });

    expect(result.code).toBe('PROMO2026');
    expect(result.status).toBe('Aktif');
  });

  it('menolak pembuatan voucher jika kode sudah terdaftar', async () => {
    const db = {
      select: jest.fn().mockReturnValue(mockSelectWhereLimit([{ id: 'existing' }])),
    } as unknown as DrizzleDB;

    const service = new VouchersService(db);
    await expect(
      service.create({
        code: 'TRYOUTGRATIS',
        title: 'Promo Duplikat',
        quota: 10,
        validUntil: '2026-12-31',
        applicablePackages: ['all'],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('menolak tanggal kalender tidak valid dan gabungan all dengan paket spesifik', async () => {
    const service = new VouchersService({} as unknown as DrizzleDB);

    await expect(
      service.create({
        code: 'BADDATE',
        title: 'Tanggal Salah',
        quota: 10,
        validUntil: '2026-02-31',
        applicablePackages: ['all'],
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        code: 'MIXPkg',
        title: 'Paket Campur',
        quota: 10,
        validUntil: '2026-12-31',
        applicablePackages: ['all', '1'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('menolak update kuota lebih kecil dari jumlah penukaran saat ini', async () => {
    const existing = {
      id: '11111111-1111-4111-8111-111111111111',
      code: 'PROMO2026',
      title: 'Promo',
      quota: 20,
      usedCount: 15,
      validUntil: '2026-12-31',
      applicablePackages: ['all'],
      status: 'Aktif',
    };
    const db = {
      select: jest.fn().mockReturnValue(mockSelectWhereLimit([existing])),
    } as unknown as DrizzleDB;

    const service = new VouchersService(db);
    await expect(
      service.update(existing.id, { quota: 10 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('melempar NotFoundException saat findOne atau remove tidak menemukan voucher', async () => {
    const db = {
      select: jest.fn().mockReturnValue(mockSelectWhereLimit([])),
    } as unknown as DrizzleDB;

    const service = new VouchersService(db);
    await expect(
      service.findOne('11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow(NotFoundException);
    await expect(
      service.remove('11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow(NotFoundException);
  });

  it('memfilter daftar voucher berdasarkan q, status, code, dan tryoutId', async () => {
    const rows = [
      {
        id: '1',
        code: 'TRYOUTGRATIS',
        title: 'Promo Bulanan',
        quota: 100,
        usedCount: 10,
        validUntil: '2026-12-31',
        applicablePackages: ['1', '2'],
        status: 'Aktif',
      },
      {
        id: '2',
        code: 'ALLACCESS',
        title: 'Semua Paket',
        quota: 50,
        usedCount: 50,
        validUntil: '2026-11-30',
        applicablePackages: ['all'],
        status: 'Habis',
      },
    ];
    const db = {
      select: jest.fn().mockReturnValue(mockSelectOrderBy(rows)),
    } as unknown as DrizzleDB;

    const service = new VouchersService(db);
    expect(await service.findAll({ q: 'bulanan' })).toHaveLength(1);
    expect(await service.findAll({ status: 'Habis' })).toHaveLength(1);
    expect(await service.findAll({ code: 'allaccess' })).toHaveLength(1);
    expect(await service.findAll({ tryoutId: '2' })).toHaveLength(2);
    expect(await service.findAll({ tryoutId: '99' })).toHaveLength(1);
  });
});
