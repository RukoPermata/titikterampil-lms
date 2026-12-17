
import {
  Injectable,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { eq, desc, asc, and } from 'drizzle-orm';

import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';

import { tryoutsTable } from '../../database/schema/tryouts.schema';
import { CreateTryoutDto } from './dto/create-tryout.dto';
import { UpdateTryoutDto } from './dto/update-tryout.dto';

import { tryoutSubtestsTable } from '../../database/schema/tryout-subtests.schema';
import { CreateSubtestDto } from './dto/create-subtest.dto';
import { UpdateSubtestDto } from './dto/update-subtest.dto';

@Injectable()
export class TryoutsService {
  constructor(
    @Inject(DRIZZLE_DB)
    private readonly db: DrizzleDB,
  ) { }

  // GET /tryouts
  async findAll() {
    return this.db
      .select()
      .from(tryoutsTable)
      .orderBy(desc(tryoutsTable.createdAt));
  }

  // GET /tryouts/:id
  async findOne(id: number) {
    const [tryout] = await this.db
      .select()
      .from(tryoutsTable)
      .where(eq(tryoutsTable.id, id))
      .limit(1);

    if (!tryout) {
      throw new NotFoundException(
        `Paket tryout dengan ID ${id} tidak ditemukan`,
      );
    }

    return tryout;
  }

  // POST /tryouts
  async create(dto: CreateTryoutDto) {
    const isFree = dto.isFree ?? true;

    const [tryout] = await this.db
      .insert(tryoutsTable)
      .values({
        title: dto.title,
        level: dto.level,
        grade: dto.grade,
        subject: dto.subject,
        category: dto.category,
        description: dto.description,
        activePeriod: dto.activePeriod,
        durationMinutes: dto.durationMinutes,
        price: isFree ? 0 : (dto.price ?? 0),
        isFree,
        status: dto.status ?? 'draft',
      })
      .returning();

    return tryout;
  }


  // PATCH /tryouts/:id
  async update(id: number, dto: UpdateTryoutDto) {
    const existing = await this.findOne(id);

    const isFree = dto.isFree ?? existing.isFree;
    const price = isFree ? 0 : (dto.price ?? existing.price);

    const [updatedTryout] = await this.db
      .update(tryoutsTable)
      .set({
        ...dto,
        isFree,
        price,
        updatedAt: new Date(),
      })
      .where(eq(tryoutsTable.id, id))
      .returning();

    return updatedTryout;
  }


  // PATCH /tryouts/:id/publish
  async publish(id: number) {
    await this.findOne(id);

    const [updatedTryout] = await this.db
      .update(tryoutsTable)
      .set({
        status: 'published',
        updatedAt: new Date(),
      })
      .where(eq(tryoutsTable.id, id))
      .returning();

    return {
      message: 'Paket tryout berhasil dipublikasikan',
      data: updatedTryout,
    };
  }

  // PATCH /tryouts/:id/unpublish
  async unpublish(id: number) {
    await this.findOne(id);

    const [updatedTryout] = await this.db
      .update(tryoutsTable)
      .set({
        status: 'draft',
        updatedAt: new Date(),
      })
      .where(eq(tryoutsTable.id, id))
      .returning();

    return {
      message: 'Paket tryout berhasil dikembalikan ke Draft',
      data: updatedTryout,
    };
  }

  // DELETE /tryouts/:id
  async remove(id: number) {
    await this.findOne(id);

    const [deletedTryout] = await this.db
      .delete(tryoutsTable)
      .where(eq(tryoutsTable.id, id))
      .returning();

    return {
      message: 'Paket tryout berhasil dihapus',
      data: deletedTryout,
    };
  }

  getModuleInfo() {
    return {
      module: 'tryouts',
      databaseConnected: Boolean(this.db),
    };
  }


  // GET /tryouts/:id/subtests
  async findAllSubtests(tryoutId: number) {
    await this.findOne(tryoutId);

    return this.db
      .select()
      .from(tryoutSubtestsTable)
      .where(eq(tryoutSubtestsTable.tryoutId, tryoutId))
      .orderBy(asc(tryoutSubtestsTable.sortOrder));
  }

  // POST /tryouts/:id/subtests
  async createSubtest(
    tryoutId: number,
    dto: CreateSubtestDto,
  ) {
    await this.findOne(tryoutId);

    const [subtest] = await this.db
      .insert(tryoutSubtestsTable)
      .values({
        tryoutId,
        title: dto.title,
        description: dto.description,
        durationMinutes: dto.durationMinutes,
        sortOrder: dto.sortOrder ?? 1,
      })
      .returning();

    return subtest;
  }

  // PATCH /tryouts/:id/subtests/:subtestId
  async updateSubtest(
    tryoutId: number,
    subtestId: number,
    dto: UpdateSubtestDto,
  ) {
    await this.findOne(tryoutId);

    const [existing] = await this.db
      .select()
      .from(tryoutSubtestsTable)
      .where(
        and(
          eq(tryoutSubtestsTable.id, subtestId),
          eq(tryoutSubtestsTable.tryoutId, tryoutId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new NotFoundException('Subtes tidak ditemukan');
    }

    const [updated] = await this.db
      .update(tryoutSubtestsTable)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(tryoutSubtestsTable.id, subtestId))
      .returning();

    return updated;
  }

  // DELETE /tryouts/:id/subtests/:subtestId
  async removeSubtest(tryoutId: number, subtestId: number) {
    await this.findOne(tryoutId);

    const [deleted] = await this.db
      .delete(tryoutSubtestsTable)
      .where(
        and(
          eq(tryoutSubtestsTable.id, subtestId),
          eq(tryoutSubtestsTable.tryoutId, tryoutId),
        ),
      )
      .returning();

    if (!deleted) {
      throw new NotFoundException('Subtes tidak ditemukan');
    }

    return {
      message: 'Subtes berhasil dihapus',
      data: deleted,
    };
  }

}
