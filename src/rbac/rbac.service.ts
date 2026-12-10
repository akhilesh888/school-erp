import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CreateRoleDto } from "./dto/create-role.dto.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { UpdateRoleDto } from "./dto/update-role.dto.js";

@Injectable()
export class RbacService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveRoles() {
    return this.prisma.admin_roles.findMany({
      where: { is_active: true },
      select: {
        id: true,
        role_name: true,
        role_code: true,
        description: true,
        is_system: true,
      },
      orderBy: { role_name: "asc" },
    });
  }

  async getAssignablePermissions(actorAdminId: string, isSuperAdmin: boolean) {
    return this.prisma.admin_permissions.findMany({
      where: {
        is_active: true,
        ...(isSuperAdmin
          ? {}
          : {
              is_assignable_by_school_admin: true,
              role_permissions: {
                some: {
                  role: {
                    is_active: true,
                    user_roles: {
                      some: {
                        admin_user_id: actorAdminId,
                        user: { is_active: true },
                      },
                    },
                  },
                },
              },
            }),
      },
      select: {
        id: true,
        permission_name: true,
        permission_code: true,
        module_code: true,
      },
      orderBy: [{ module_code: "asc" }, { permission_code: "asc" }],
    });
  }

  async getRolePermissions(roleId: string) {
    const role = await this.prisma.admin_roles.findFirst({
      where: {
        id: roleId,
        is_active: true,
      },
      select: {
        id: true,
        role_name: true,
        role_code: true,
        is_system: true,
        role_permissions: {
          where: {
            permission: { is_active: true },
          },
          select: {
            permission: {
              select: {
                id: true,
                permission_name: true,
                permission_code: true,
                module_code: true,
              },
            },
          },
          orderBy: {
            permission: { permission_code: "asc" },
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException("Role not found.");
    }

    return role;
  }
  async createRole(
    actorAdminId: string,
    isSuperAdmin: boolean,
    dto: CreateRoleDto,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException("Only Super Admin can create custom roles.");
    }

    const roleCode = dto.roleCode.trim();
    const roleName = dto.roleName.trim();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingRole = await tx.admin_roles.findUnique({
          where: { role_code: roleCode },
          select: { id: true },
        });

        if (existingRole) {
          throw new ConflictException(
            "A role with this role code already exists.",
          );
        }

        const role = await tx.admin_roles.create({
          data: {
            role_name: roleName,
            role_code: roleCode,
            description: dto.description?.trim() || null,
            is_system: false,
            is_active: true,
            created_by: actorAdminId,
            updated_by: actorAdminId,
          },
          select: {
            id: true,
            role_name: true,
            role_code: true,
            description: true,
            is_system: true,
            is_active: true,
            created_at: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CUSTOM_ROLE_CREATED",
            entity_type: "ADMIN_ROLE",
            entity_id: role.id,
            details: {
              role_name: role.role_name,
              role_code: role.role_code,
            },
          },
        });

        return {
          message: "Custom role created successfully.",
          role,
        };
      });
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "A role with this role code already exists.",
        );
      }

      throw error;
    }
  }

  async updateRole(
    actorAdminId: string,
    isSuperAdmin: boolean,
    roleId: string,
    dto: UpdateRoleDto,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException("Only Super Admin can update custom roles.");
    }

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.admin_roles.findFirst({
        where: {
          id: roleId,
          is_active: true,
        },
        select: {
          id: true,
          role_code: true,
          is_system: true,
          role_name: true,
          description: true,
        },
      });

      if (!role) {
        throw new NotFoundException("Role not found.");
      }

      if (role.is_system || role.role_code === "SUPER_ADMIN") {
        throw new ForbiddenException("System roles cannot be modified.");
      }

      const updatedRole = await tx.admin_roles.update({
        where: { id: roleId },
        data: {
          ...(dto.roleName !== undefined && {
            role_name: dto.roleName.trim(),
          }),
          ...(dto.description !== undefined && {
            description: dto.description.trim() || null,
          }),
          updated_by: actorAdminId,
        },
        select: {
          id: true,
          role_name: true,
          role_code: true,
          description: true,
          is_system: true,
          is_active: true,
          updated_at: true,
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "CUSTOM_ROLE_UPDATED",
          entity_type: "ADMIN_ROLE",
          entity_id: roleId,
          details: {
            previous_role_name: role.role_name,
            new_role_name: updatedRole.role_name,
            previous_description: role.description,
            new_description: updatedRole.description,
          },
        },
      });

      return {
        message: "Custom role updated successfully.",
        role: updatedRole,
      };
    });
  }
  async deactivateRole(
    actorAdminId: string,
    isSuperAdmin: boolean,
    roleId: string,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException(
        "Only Super Admin can deactivate custom roles.",
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const role = await tx.admin_roles.findFirst({
            where: {
              id: roleId,
              is_active: true,
            },
            select: {
              id: true,
              role_name: true,
              role_code: true,
              is_system: true,
            },
          });

          if (!role) {
            throw new NotFoundException("Active role not found.");
          }

          if (role.is_system || role.role_code === "SUPER_ADMIN") {
            throw new ForbiddenException("System roles cannot be deactivated.");
          }

          const affectedAdminCount = await tx.admin_users.count({
            where: {
              is_active: true,
              user_roles: {
                some: {
                  admin_role_id: roleId,
                },
                none: {
                  role: {
                    is_active: true,
                    id: { not: roleId },
                  },
                },
              },
            },
          });

          if (affectedAdminCount > 0) {
            throw new ConflictException(
              "This role cannot be deactivated because some active administrators depend on it. Assign another active role to them first.",
            );
          }

          await tx.admin_roles.update({
            where: { id: roleId },
            data: {
              is_active: false,
              updated_by: actorAdminId,
            },
          });

          await tx.admin_audit_logs.create({
            data: {
              actor_admin_user_id: actorAdminId,
              action: "CUSTOM_ROLE_DEACTIVATED",
              entity_type: "ADMIN_ROLE",
              entity_id: roleId,
              details: {
                role_name: role.role_name,
                role_code: role.role_code,
              },
            },
          });

          return {
            message: "Custom role deactivated successfully.",
            roleId,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "The role or administrator assignments changed during this operation. Please retry.",
        );
      }

      throw error;
    }
  }

  async activateRole(
    actorAdminId: string,
    isSuperAdmin: boolean,
    roleId: string,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException(
        "Only Super Admin can activate custom roles.",
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.admin_roles.findUnique({
        where: { id: roleId },
        select: {
          id: true,
          role_name: true,
          role_code: true,
          is_system: true,
          is_active: true,
        },
      });

      if (!role) {
        throw new NotFoundException("Role not found.");
      }

      if (role.is_system || role.role_code === "SUPER_ADMIN") {
        throw new ForbiddenException(
          "System roles cannot be activated through custom role management.",
        );
      }

      if (role.is_active) {
        throw new ConflictException("This role is already active.");
      }

      const updatedRole = await tx.admin_roles.update({
        where: { id: roleId },
        data: {
          is_active: true,
          updated_by: actorAdminId,
        },
        select: {
          id: true,
          role_name: true,
          role_code: true,
          is_active: true,
          updated_at: true,
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "CUSTOM_ROLE_ACTIVATED",
          entity_type: "ADMIN_ROLE",
          entity_id: roleId,
          details: {
            role_name: role.role_name,
            role_code: role.role_code,
          },
        },
      });

      return {
        message: "Custom role activated successfully.",
        role: updatedRole,
      };
    });
  }

  async assignRolePermissions(
    actorAdminId: string,
    isSuperAdmin: boolean,
    roleId: string,
    permissionIds: string[],
  ) {
    const uniquePermissionIds = [...new Set(permissionIds)];

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.admin_roles.findFirst({
        where: { id: roleId, is_active: true },
        select: {
          id: true,
          role_code: true,
          is_system: true,
        },
      });

      if (!role) {
        throw new NotFoundException("Role not found.");
      }

      if (role.role_code === "SUPER_ADMIN") {
        throw new ForbiddenException(
          "The protected Super Admin role cannot be modified.",
        );
      }

      if (!isSuperAdmin && role.is_system) {
        throw new ForbiddenException(
          "Only Super Admin can modify system roles.",
        );
      }

      const permissions = await tx.admin_permissions.findMany({
        where: {
          id: { in: uniquePermissionIds },
          is_active: true,
        },
        select: {
          id: true,
          permission_code: true,
          is_assignable_by_school_admin: true,
        },
      });

      if (permissions.length !== uniquePermissionIds.length) {
        throw new NotFoundException(
          "One or more permissions are invalid or inactive.",
        );
      }

      if (!isSuperAdmin) {
        const actorPermissions = await tx.admin_role_permissions.findMany({
          where: {
            role: {
              is_active: true,
              user_roles: {
                some: {
                  admin_user_id: actorAdminId,
                  user: { is_active: true },
                },
              },
            },
            permission: { is_active: true },
          },
          select: {
            permission: {
              select: { permission_code: true },
            },
          },
        });

        const heldCodes = new Set(
          actorPermissions.map((item) => item.permission.permission_code),
        );

        const canDelegate = permissions.every(
          (permission) =>
            permission.is_assignable_by_school_admin &&
            heldCodes.has(permission.permission_code),
        );

        if (!canDelegate) {
          throw new ForbiddenException(
            "You cannot assign permissions you do not hold or are not allowed to delegate.",
          );
        }
      }

      const previous = await tx.admin_role_permissions.findMany({
        where: { admin_role_id: roleId },
        select: {
          admin_permission_id: true,
          permission: {
            select: { permission_code: true },
          },
        },
      });

      const previousIds = new Set(
        previous.map((item) => item.admin_permission_id),
      );

      const requestedIds = new Set(uniquePermissionIds);

      const idsToRemove = [...previousIds].filter(
        (id) => !requestedIds.has(id),
      );

      const idsToAdd = uniquePermissionIds.filter((id) => !previousIds.has(id));

      if (idsToRemove.length > 0) {
        await tx.admin_role_permissions.deleteMany({
          where: {
            admin_role_id: roleId,
            admin_permission_id: { in: idsToRemove },
          },
        });
      }

      if (idsToAdd.length > 0) {
        await tx.admin_role_permissions.createMany({
          data: idsToAdd.map((permissionId) => ({
            admin_role_id: roleId,
            admin_permission_id: permissionId,
            assigned_by: actorAdminId,
          })),
        });
      }

      if (idsToRemove.length > 0 || idsToAdd.length > 0) {
        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "ROLE_PERMISSIONS_UPDATED",
            entity_type: "ADMIN_ROLE",
            entity_id: roleId,
            details: {
              previous_permissions: previous.map(
                (item) => item.permission.permission_code,
              ),
              new_permissions: permissions.map((item) => item.permission_code),
            },
          },
        });
      }

      return {
        message: "Role permissions updated successfully.",
        roleId,
        assignedPermissionCount: uniquePermissionIds.length,
      };
    });
  }
}
