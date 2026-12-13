
import {
  Injectable,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { eq, desc } from 'drizzle-orm';

import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import { tryoutsTable } from '../../database/schema/tryouts.schema';

import { CreateTryoutDto } from './dto/create-tryout.dto';
import { UpdateTryoutDto } from './dto/update-tryout.dto';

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
        price: dto.price ?? 0,
        isFree: dto.isFree ?? true,
        status: dto.status ?? 'draft',
      })
      .returning();

    return tryout;
  }

  // PATCH /tryouts/:id
  async update(id: number, dto: UpdateTryoutDto) {
    await this.findOne(id);

    const [updatedTryout] = await this.db
      .update(tryoutsTable)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(tryoutsTable.id, id))
      .returning();

    return updatedTryout;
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
}
