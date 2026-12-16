import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import type { DrizzleDB } from '../../database/database.module';
import {
  type AuthenticatedRequest,
  AuthGuard,
  extractSessionToken,
  RolesGuard,
  SESSION_COOKIE_NAME,
  SessionAuthMiddleware,
} from './index';

function mockContext(req: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('Common Auth Primitives', () => {
  it('membaca token dari cookie tt_session dan fallback Authorization Bearer', () => {
    expect(
      extractSessionToken({
        headers: { cookie: `other=1; ${SESSION_COOKIE_NAME}=abc123; foo=bar` },
      }),
    ).toBe('abc123');

    expect(
      extractSessionToken({
        headers: { authorization: 'Bearer token-dari-header' },
      }),
    ).toBe('token-dari-header');

    expect(extractSessionToken({ headers: {} })).toBeNull();
  });

  it('SessionAuthMiddleware mengisi req.user saat sesi aktif ditemukan di database', async () => {
    const dbRow = {
      sessionId: 'sess-uuid',
      id: '11111111-1111-4111-8111-111111111111',
      fullname: 'Siswa Aktif',
      email: 'siswa@titikterampil.id',
      whatsapp: '081234567890',
      role: 'student',
      authProvider: 'local',
      isMember: true,
      onboardingCompleted: true,
      level: 'SMA',
      grade: '12',
      stream: 'Saintek',
      readiness: 'Cukup siap',
      studyTargets: ['Informatika - ITB'],
    };

    const db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue([dbRow]),
              }),
            }),
          }),
        }),
      }),
    } as unknown as DrizzleDB;

    const middleware = new SessionAuthMiddleware(db);
    const req = {
      headers: { cookie: `${SESSION_COOKIE_NAME}=raw-session-token` },
    } as AuthenticatedRequest;
    const next = jest.fn();

    await middleware.use(req, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user?.id).toBe(dbRow.id);
    expect(req.user?.role).toBe('student');
    expect(req.user?.level).toBe('SMA');
    expect(req.user?.sessionId).toBe('sess-uuid');
  });

  it('AuthGuard menolak request tanpa req.user dan mengizinkan user terverifikasi', () => {
    const guard = new AuthGuard();
    expect(() => guard.canActivate(mockContext({}))).toThrow(
      UnauthorizedException,
    );
    expect(
      guard.canActivate(
        mockContext({
          user: {
            id: '11111111-1111-4111-8111-111111111111',
            fullname: 'Admin',
            email: 'admin@titikterampil.id',
            whatsapp: '081200000000',
            role: 'admin',
            authProvider: 'local',
            isMember: false,
            onboardingCompleted: true,
            sessionId: 'sess-1',
          },
        }),
      ),
    ).toBe(true);
  });

  it('RolesGuard menolak peran yang tidak cocok dengan 403 dan meloloskan peran yang sesuai', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin', 'teacher']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() =>
      guard.canActivate(
        mockContext({
          user: {
            id: '11111111-1111-4111-8111-111111111111',
            fullname: 'Siswa',
            email: 'siswa@titikterampil.id',
            whatsapp: '081200000000',
            role: 'student',
            authProvider: 'local',
            isMember: false,
            onboardingCompleted: false,
            sessionId: 'sess-1',
          },
        }),
      ),
    ).toThrow(ForbiddenException);

    expect(
      guard.canActivate(
        mockContext({
          user: {
            id: '22222222-2222-4222-8222-222222222222',
            fullname: 'Guru',
            email: 'guru@titikterampil.id',
            whatsapp: '081200000001',
            role: 'teacher',
            authProvider: 'local',
            isMember: false,
            onboardingCompleted: true,
            sessionId: 'sess-2',
          },
        }),
      ),
    ).toBe(true);
  });
});
