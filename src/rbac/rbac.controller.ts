import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from "@nestjs/common";
import { CreateRoleDto } from "./dto/create-role.dto.js";
import { UpdateRoleDto } from "./dto/update-role.dto.js";
import { RbacService } from "./rbac.service.js";
import { AssignRolePermissionsDto } from "./dto/assign-role-permissions.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("rbac")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Get("roles")
  @RequirePermissions("roles.view")
  getRoles() {
    return this.rbacService.getActiveRoles();
  }

  @Post("roles")
  createRole(@Body() dto: CreateRoleDto, @Req() request: AuthenticatedRequest) {
    return this.rbacService.createRole(
      request.admin.id,
      request.admin.isSuperAdmin,
      dto,
    );
  }

  @Patch("roles/:roleId")
  updateRole(
    @Param("roleId", ParseUUIDPipe) roleId: string,
    @Body() dto: UpdateRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rbacService.updateRole(
      request.admin.id,
      request.admin.isSuperAdmin,
      roleId,
      dto,
    );
  }

  @Patch("roles/:roleId/deactivate")
  deactivateRole(
    @Param("roleId", ParseUUIDPipe) roleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rbacService.deactivateRole(
      request.admin.id,
      request.admin.isSuperAdmin,
      roleId,
    );
  }

  @Patch("roles/:roleId/activate")
  activateRole(
    @Param("roleId", ParseUUIDPipe) roleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rbacService.activateRole(
      request.admin.id,
      request.admin.isSuperAdmin,
      roleId,
    );
  }

  @Get("permissions")
  @RequirePermissions("roles.view")
  getPermissions(@Req() request: AuthenticatedRequest) {
    return this.rbacService.getAssignablePermissions(
      request.admin.id,
      request.admin.isSuperAdmin,
    );
  }

  @Get("roles/:roleId/permissions")
  @RequirePermissions("roles.view")
  getRolePermissions(@Param("roleId", ParseUUIDPipe) roleId: string) {
    return this.rbacService.getRolePermissions(roleId);
  }

  @Put("roles/:roleId/permissions")
  @RequirePermissions("roles.assign_permissions")
  assignRolePermissions(
    @Param("roleId", ParseUUIDPipe) roleId: string,
    @Body() dto: AssignRolePermissionsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rbacService.assignRolePermissions(
      request.admin.id,
      request.admin.isSuperAdmin,
      roleId,
      dto.permissionIds,
    );
  }
}
