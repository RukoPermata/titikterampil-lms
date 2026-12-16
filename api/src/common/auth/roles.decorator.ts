import { SetMetadata } from '@nestjs/common';
import type { UserRole } from './auth.constants';

export const ROLES_KEY = 'roles';

/** Menandai peran yang diizinkan mengakses suatu controller atau handler. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
