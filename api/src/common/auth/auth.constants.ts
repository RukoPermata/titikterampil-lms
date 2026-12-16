import { createHash } from 'node:crypto';
import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE_NAME = 'tt_session';
export const OAUTH_STATE_COOKIE_NAME = 'tt_oauth_state';
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

export type UserRole = 'student' | 'teacher' | 'admin';
export type AuthProvider = 'local' | 'google';
export type StudentLevel = 'SD' | 'SMP' | 'SMA' | 'Umum';

/** Identitas pengguna terverifikasi yang disuntikkan ke req.user oleh SessionAuthMiddleware. */
export interface AuthenticatedUser {
  id: string;
  fullname: string;
  email: string;
  whatsapp: string | null;
  role: UserRole;
  authProvider: AuthProvider;
  isMember: boolean;
  onboardingCompleted: boolean;
  level?: StudentLevel;
  grade?: string;
  stream?: string | null;
  readiness?: string | null;
  studyTargets?: string[];
  sessionId: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/** Menghasilkan hash SHA-256 hex dari token sesi mentah. */
export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

/** Membaca satu nilai cookie berdasarkan namanya dari header Cookie Express. */
export function extractCookieValue(
  req: Pick<Request, 'headers'>,
  cookieName: string,
): string | null {
  const cookieHeader = req.headers?.cookie;
  if (typeof cookieHeader !== 'string' || !cookieHeader.trim()) return null;

  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const name = pair.slice(0, idx).trim();
    if (name !== cookieName) continue;
    const rawValue = pair.slice(idx + 1).trim();
    if (!rawValue) return null;
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

/**
 * Membaca token sesi dari cookie HttpOnly (`tt_session`) atau header Authorization Bearer.
 * @param req - Objek HTTP request Express.
 */
export function extractSessionToken(
  req: Pick<Request, 'headers'>,
): string | null {
  const fromCookie = extractCookieValue(req, SESSION_COOKIE_NAME);
  if (fromCookie) return fromCookie;

  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }

  return null;
}

/** Opsi baku cookie sesi HttpOnly untuk browser lintas port lokal maupun produksi. */
export function getSessionCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: SESSION_DURATION_MS,
  };
}

/** Opsi penghapusan cookie sesi saat logout. */
export function getClearSessionCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  };
}
