import {
  Body,
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AdminUsersService } from "./admin-users.service.js";
import { CreateAdminUserDto } from "./dto/create-admin-user.dto.js";
import { ListAdminUsersDto } from "./dto/list-admin-users.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import { Param, ParseUUIDPipe } from "@nestjs/common";
import { UpdateAdminUserDto } from "./dto/update-admin-user.dto.js";
import { AssignAdminRolesDto } from "./dto/assign-admin-roles.dto.js";
import { ResetAdminPasswordDto } from "./dto/reset-admin-password.dto.js";

@Controller("admin-users")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @RequirePermissions("admin_users.view")
  listAdminUsers(@Query() dto: ListAdminUsersDto) {
    return this.adminUsersService.listAdminUsers(dto);
  }
  @Get(":id")
  @RequirePermissions("admin_users.view")
  getAdminUserById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.adminUsersService.getAdminUserById(id);
  }
  @Patch(":id")
  @RequirePermissions("admin_users.update")
  updateAdminUser(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAdminUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.updateAdminUser(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/deactivate")
  @RequirePermissions("admin_users.deactivate")
  deactivateAdminUser(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.deactivateAdminUser(
      request.admin.id,
      id,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/activate")
  @RequirePermissions("admin_users.activate")
  activateAdminUser(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.activateAdminUser(
      request.admin.id,
      id,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Post()
  @RequirePermissions("admin_users.create")
  createAdminUser(
    @Body() dto: CreateAdminUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.createAdminUser(
      request.admin.id,
      request.admin.isSuperAdmin,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
  @Post(":id/roles")
  @RequirePermissions("admin_users.assign_roles")
  assignRolesToAdmin(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: AssignAdminRolesDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.assignRolesToAdmin(
      request.admin.id,
      request.admin.isSuperAdmin,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Delete(":id/roles/:roleId")
  @RequirePermissions("admin_users.remove_roles")
  removeRoleFromAdmin(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("roleId", new ParseUUIDPipe()) roleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.removeRoleFromAdmin(
      request.admin.id,
      id,
      roleId,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/reset-password")
  @RequirePermissions("admin_users.reset_password")
  resetAdminPassword(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ResetAdminPasswordDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminUsersService.resetAdminPassword(
      request.admin.id,
      request.admin.isSuperAdmin,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
