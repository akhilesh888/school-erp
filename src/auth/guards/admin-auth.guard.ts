import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService } from '../auth.service.js';
import { ADMIN_SESSION_COOKIE } from '../config/cookie.config.js';
import { ALLOW_PASSWORD_CHANGE_KEY } from '../decorators/allow-password-change.decorator.js';

export interface AuthenticatedRequest extends Request {
  admin: {
    id: string;
    full_name: string;
    email: string;
    mustChangePassword: boolean;
    roles: {
      id: string;
      name: string;
      code: string;
      isSystem: boolean;
    }[];
    permissions: string[];
    isSuperAdmin: boolean;
  };
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const token = request.cookies?.[ADMIN_SESSION_COOKIE];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required.');
    }

    request.admin = await this.authService.validateSession(token);

    const passwordChangeAllowed = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PASSWORD_CHANGE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (request.admin.mustChangePassword && !passwordChangeAllowed) {
      throw new ForbiddenException(
        'You must change your temporary password before accessing ERP features.',
      );
    }

    return true;
  }
}