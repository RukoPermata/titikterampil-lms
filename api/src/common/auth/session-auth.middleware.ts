import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { NextFunction, Response } from 'express';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  sessionsTable,
  studentProfilesTable,
  usersTable,
} from '../../database/schema';
import {
  type AuthenticatedRequest,
  extractSessionToken,
  hashSessionToken,
} from './auth.constants';

/**
 * Middleware autentikasi global yang memverifikasi cookie sesi HttpOnly di PostgreSQL
 * dan mengisi `req.user` (id UUID, role, level profil, dll.) bagi seluruh controller.
 */
@Injectable()
export class SessionAuthMiddleware implements NestMiddleware {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  async use(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): Promise<void> {
    const rawToken = extractSessionToken(req);
    if (!rawToken) {
      next();
      return;
    }

    try {
      const tokenHash = hashSessionToken(rawToken);
      const now = new Date();

      const [row] = await this.db
        .select({
          sessionId: sessionsTable.id,
          id: usersTable.id,
          fullname: usersTable.fullname,
          email: usersTable.email,
          whatsapp: usersTable.whatsapp,
          role: usersTable.role,
          authProvider: usersTable.authProvider,
          isMember: usersTable.isMember,
          onboardingCompleted: usersTable.onboardingCompleted,
          level: studentProfilesTable.level,
          grade: studentProfilesTable.grade,
          stream: studentProfilesTable.stream,
          readiness: studentProfilesTable.readiness,
          studyTargets: studentProfilesTable.studyTargets,
        })
        .from(sessionsTable)
        .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
        .leftJoin(
          studentProfilesTable,
          eq(studentProfilesTable.userId, usersTable.id),
        )
        .where(
          and(
            eq(sessionsTable.tokenHash, tokenHash),
            isNull(sessionsTable.revokedAt),
            gt(sessionsTable.expiresAt, now),
          ),
        )
        .limit(1);

      if (row) {
        req.user = {
          id: row.id,
          fullname: row.fullname,
          email: row.email,
          whatsapp: row.whatsapp,
          role: row.role,
          authProvider: row.authProvider,
          isMember: row.isMember,
          onboardingCompleted: row.onboardingCompleted,
          level: row.level ?? undefined,
          grade: row.grade ?? undefined,
          stream: row.stream ?? null,
          readiness: row.readiness ?? null,
          studyTargets: Array.isArray(row.studyTargets) ? row.studyTargets : [],
          sessionId: row.sessionId,
        };
      }
    } catch {
      // Abaikan error DB di middleware global agar endpoint publik (/api/health) tetap berjalan;
      // endpoint terproteksi tetap menolak karena req.user tetap undefined.
    }

    next();
  }
}
