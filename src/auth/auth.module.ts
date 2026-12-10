
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AdminAuthGuard } from './guards/admin-auth.guard.js';
import { PermissionsGuard } from './guards/permissions.guard.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, AdminAuthGuard, PermissionsGuard],
  exports: [AuthService, AdminAuthGuard, PermissionsGuard],
})
export class AuthModule {}
