import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.constants';

/** Guard server-side yang mewajibkan request memiliki sesi terverifikasi (`req.user`). */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user?.id) {
      throw new UnauthorizedException(
        'Sesi login tidak valid atau telah berakhir.',
      );
    }
    return true;
  }
}
