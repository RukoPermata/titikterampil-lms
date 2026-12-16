import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest, UserRole } from './auth.constants';
import { ROLES_KEY } from './roles.decorator';

/** Guard otorisasi berbasis peran untuk dipakai bersama decorator `@Roles(...)`. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user?.id) {
      throw new UnauthorizedException(
        'Sesi login tidak valid atau telah berakhir.',
      );
    }

    if (!requiredRoles.includes(req.user.role)) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk mengakses sumber daya ini.',
      );
    }

    return true;
  }
}
