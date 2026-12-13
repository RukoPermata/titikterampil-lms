import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import { vouchersTable } from '../../database/schema/vouchers.schema';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';

export interface VoucherFilters {
  q?: string;
  status?: string;
  code?: string;
  tryoutId?: string;
}

@Injectable()
export class VouchersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  private assertValidCalendarDate(dateStr: string): void {
    const parsedDate = new Date(`${dateStr}T00:00:00Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== dateStr
    ) {
      throw new BadRequestException('Tanggal masa berlaku tidak valid.');
    }
  }

  private normalizePackages(packages: string[]): string[] {
    const cleaned = Array.from(
      new Set(packages.map((item) => String(item).trim()).filter(Boolean)),
    );
    if (cleaned.length === 0) {
      throw new BadRequestException(
        'Pilih minimal satu paket atau pilih opsi Semua Paket.',
      );
    }
    if (cleaned.includes('all') && cleaned.length > 1) {
      throw new BadRequestException(
        'Opsi Semua Paket tidak boleh digabungkan dengan paket spesifik.',
      );
    }
    return cleaned;
  }

  async findAll(filters: VoucherFilters = {}) {
    const rows = await this.db
      .select()
      .from(vouchersTable)
      .orderBy(desc(vouchersTable.createdAt));

    const q = filters.q?.trim().toLowerCase();
    const status = filters.status?.trim();
    const code = filters.code?.trim().toLowerCase();
    const tryoutId = filters.tryoutId?.trim();

    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (code && row.code.toLowerCase() !== code) return false;
      if (
        q &&
        !row.code.toLowerCase().includes(q) &&
        !row.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        tryoutId &&
        !row.applicablePackages.includes('all') &&
        !row.applicablePackages.includes(String(tryoutId))
      ) {
        return false;
      }
      return true;
    });
  }

  async findOne(id: string) {
    const [voucher] = await this.db
      .select()
      .from(vouchersTable)
      .where(eq(vouchersTable.id, id))
      .limit(1);

    if (!voucher) {
      throw new NotFoundException(`Voucher dengan ID ${id} tidak ditemukan.`);
    }

    return voucher;
  }

  async create(dto: CreateVoucherDto) {
    const normalizedCode = dto.code.trim().toUpperCase();
    const normalizedTitle = dto.title.trim();
    this.assertValidCalendarDate(dto.validUntil);
    const packages = this.normalizePackages(dto.applicablePackages);

    const [existing] = await this.db
      .select({ id: vouchersTable.id })
      .from(vouchersTable)
      .where(eq(vouchersTable.code, normalizedCode))
      .limit(1);

    if (existing) {
      throw new ConflictException('Kode voucher sudah digunakan.');
    }

    const [created] = await this.db
      .insert(vouchersTable)
      .values({
        code: normalizedCode,
        title: normalizedTitle,
        quota: dto.quota,
        usedCount: 0,
        validUntil: dto.validUntil,
        applicablePackages: packages,
        status: dto.status ?? 'Aktif',
      })
      .returning();

    return created;
  }

  async update(id: string, dto: UpdateVoucherDto) {
    const existing = await this.findOne(id);

    const nextCode =
      dto.code !== undefined ? dto.code.trim().toUpperCase() : existing.code;
    if (nextCode !== existing.code) {
      const [collision] = await this.db
        .select({ id: vouchersTable.id })
        .from(vouchersTable)
        .where(eq(vouchersTable.code, nextCode))
        .limit(1);
      if (collision) {
        throw new ConflictException('Kode voucher sudah digunakan.');
      }
    }

    if (dto.validUntil !== undefined) {
      this.assertValidCalendarDate(dto.validUntil);
    }

    const nextPackages =
      dto.applicablePackages !== undefined
        ? this.normalizePackages(dto.applicablePackages)
        : existing.applicablePackages;

    const nextQuota = dto.quota !== undefined ? dto.quota : existing.quota;
    if (nextQuota < existing.usedCount) {
      throw new BadRequestException(
        'Kuota tidak boleh lebih kecil dari jumlah penukaran saat ini.',
      );
    }

    let nextStatus = dto.status ?? existing.status;
    if (nextQuota <= existing.usedCount && dto.status !== 'Nonaktif') {
      nextStatus = 'Habis';
    } else if (
      nextQuota > existing.usedCount &&
      existing.status === 'Habis' &&
      !dto.status
    ) {
      nextStatus = 'Aktif';
    }

    const [updated] = await this.db
      .update(vouchersTable)
      .set({
        code: nextCode,
        title: dto.title !== undefined ? dto.title.trim() : existing.title,
        quota: nextQuota,
        validUntil: dto.validUntil ?? existing.validUntil,
        applicablePackages: nextPackages,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(vouchersTable.id, id))
      .returning();

    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);

    const [deleted] = await this.db
      .delete(vouchersTable)
      .where(eq(vouchersTable.id, id))
      .returning();

    return {
      message: 'Voucher berhasil dihapus',
      data: deleted,
    };
  }
}
