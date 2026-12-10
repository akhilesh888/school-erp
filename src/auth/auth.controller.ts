import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { AllowPasswordChange } from './decorators/allow-password-change.decorator.js';
import {
  ADMIN_COOKIE_OPTIONS,
  ADMIN_SESSION_COOKIE,
} from './config/cookie.config.js';
import { AdminAuthGuard } from './guards/admin-auth.guard.js';
import type { AuthenticatedRequest } from './guards/admin-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const admin = await this.authService.verifyCredentials(
      loginDto.email,
      loginDto.password,
    );

    const session = await this.authService.createSession(
      admin.id,
      request.ip,
      request.get('user-agent') ?? undefined,
    );

    response.cookie(ADMIN_SESSION_COOKIE, session.token, {
      ...ADMIN_COOKIE_OPTIONS,
      expires: session.expiresAt,
    });

    response.setHeader('Cache-Control', 'no-store');

    return {
      message: 'Login successful.',
      admin,
    };
  }

  @Post('change-password')
  @UseGuards(AdminAuthGuard)
  @AllowPasswordChange()
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = request.cookies?.[ADMIN_SESSION_COOKIE];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required.');
    }

    const result = await this.authService.changePassword(
      request.admin.id,
      dto.currentPassword,
      dto.newPassword,
      token,
      request.ip,
      request.get('user-agent') ?? undefined,
    );

    response.setHeader('Cache-Control', 'no-store');

    return result;
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  @AllowPasswordChange()
  getProfile(@Req() request: AuthenticatedRequest) {
    return {
      admin: request.admin,
    };
  }

  @Post('logout')
  @UseGuards(AdminAuthGuard)
  @AllowPasswordChange()
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = request.cookies?.[ADMIN_SESSION_COOKIE];

    if (token) {
      await this.authService.logoutSession(token);
    }

    response.clearCookie(
      ADMIN_SESSION_COOKIE,
      ADMIN_COOKIE_OPTIONS,
    );

    response.setHeader('Cache-Control', 'no-store');

    return {
      message: 'Logout successful.',
    };
  }
}