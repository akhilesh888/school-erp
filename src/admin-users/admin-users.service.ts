import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateAdminUserDto } from "./dto/create-admin-user.dto.js";
import { ListAdminUsersDto } from "./dto/list-admin-users.dto.js";
import { UpdateAdminUserDto } from "./dto/update-admin-user.dto.js";
import { AssignAdminRolesDto } from "./dto/assign-admin-roles.dto.js";
import { ResetAdminPasswordDto } from "./dto/reset-admin-password.dto.js";

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createAdminUser(
    actorAdminId: string,
    isSuperAdmin: boolean,
    dto: CreateAdminUserDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const roleIds = [...new Set(dto.roleIds)];

    const existingUser = await this.prisma.admin_users.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException(
        "An administrator with this email already exists.",
      );
    }

    const roles = await this.prisma.admin_roles.findMany({
      where: {
        id: { in: roleIds },
        is_active: true,
      },
      select: {
        id: true,
        role_code: true,
        is_system: true,
        role_permissions: {
          where: {
            permission: { is_active: true },
          },
          select: {
            permission: {
              select: {
                permission_code: true,
                is_assignable_by_school_admin: true,
              },
            },
          },
        },
      },
    });

    if (roles.length !== roleIds.length) {
      throw new NotFoundException(
        "One or more selected roles are unavailable.",
      );
    }

    if (roles.some((role) => role.role_code === "SUPER_ADMIN")) {
      throw new ForbiddenException(
        "Super Admin cannot be assigned through administrator creation.",
      );
    }

    if (!isSuperAdmin) {
      if (roles.some((role) => role.is_system)) {
        throw new ForbiddenException(
          "Only Super Admin can assign system roles.",
        );
      }

      const actorPermissions = await this.prisma.admin_user_roles.findMany({
        where: {
          admin_user_id: actorAdminId,
          user: { is_active: true },
          role: { is_active: true },
        },
        select: {
          role: {
            select: {
              role_permissions: {
                where: {
                  permission: { is_active: true },
                },
                select: {
                  permission: {
                    select: {
                      permission_code: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      const heldPermissions = new Set(
        actorPermissions.flatMap((item) =>
          item.role.role_permissions.map((rp) => rp.permission.permission_code),
        ),
      );

      for (const role of roles) {
        for (const item of role.role_permissions) {
          const permission = item.permission;

          if (
            !permission.is_assignable_by_school_admin ||
            !heldPermissions.has(permission.permission_code)
          ) {
            throw new ForbiddenException(
              "You cannot assign one or more permissions in the selected roles.",
            );
          }
        }
      }
    }

    const passwordHash = await argon2.hash(dto.temporaryPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.admin_users.create({
        data: {
          full_name: fullName,
          email,
          password_hash: passwordHash,
          must_change_password: true,
          is_active: true,
        },
        select: {
          id: true,
          full_name: true,
          email: true,
          is_active: true,
          must_change_password: true,
          created_at: true,
        },
      });

      await tx.admin_user_roles.createMany({
        data: roles.map((role) => ({
          admin_user_id: user.id,
          admin_role_id: role.id,
          assigned_by: actorAdminId,
        })),
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          target_admin_user_id: user.id,
          action: "ADMIN_USER_CREATED",
          entity_type: "ADMIN_USER",
          entity_id: user.id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            assigned_roles: roles.map((role) => role.role_code),
            must_change_password: true,
          },
        },
      });

      return {
        message: "Administrator account created successfully.",
        admin: user,
        assignedRoles: roles.map((role) => ({
          id: role.id,
          roleCode: role.role_code,
        })),
      };
    });
  }

  async listAdminUsers(dto: ListAdminUsersDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const search = dto.search?.trim();

    const where = search
      ? {
          OR: [
            { full_name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [total, admins] = await this.prisma.$transaction([
      this.prisma.admin_users.count({ where }),
      this.prisma.admin_users.findMany({
        where,
        select: {
          id: true,
          full_name: true,
          email: true,
          is_active: true,
          must_change_password: true,
          created_at: true,
          updated_at: true,
          user_roles: {
            where: {
              role: { is_active: true },
            },
            select: {
              role: {
                select: {
                  id: true,
                  role_code: true,
                  is_system: true,
                },
              },
            },
          },
        },
        orderBy: { created_at: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: admins.map((admin) => ({
        id: admin.id,
        fullName: admin.full_name,
        email: admin.email,
        isActive: admin.is_active,
        mustChangePassword: admin.must_change_password,
        createdAt: admin.created_at,
        updatedAt: admin.updated_at,
        roles: admin.user_roles.map((item) => item.role),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getAdminUserById(id: string) {
    const admin = await this.prisma.admin_users.findUnique({
      where: { id },
      select: {
        id: true,
        full_name: true,
        email: true,
        is_active: true,
        must_change_password: true,
        last_login_at: true,
        password_changed_at: true,
        created_at: true,
        updated_at: true,
        user_roles: {
          where: {
            role: { is_active: true },
          },
          select: {
            role: {
              select: {
                id: true,
                role_name: true,
                role_code: true,
                is_system: true,
              },
            },
          },
        },
      },
    });

    if (!admin) {
      throw new NotFoundException("Administrator account not found.");
    }

    return {
      id: admin.id,
      fullName: admin.full_name,
      email: admin.email,
      isActive: admin.is_active,
      mustChangePassword: admin.must_change_password,
      lastLoginAt: admin.last_login_at,
      passwordChangedAt: admin.password_changed_at,
      createdAt: admin.created_at,
      updatedAt: admin.updated_at,
      roles: admin.user_roles.map((item) => item.role),
    };
  }

  async updateAdminUser(
    actorAdminId: string,
    targetAdminId: string,
    dto: UpdateAdminUserDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.admin_users.findUnique({
      where: { id: targetAdminId },
      select: {
        id: true,
        full_name: true,
        email: true,
      },
    });

    if (!existing) {
      throw new NotFoundException("Administrator account not found.");
    }

    const data: { full_name?: string; email?: string } = {};
    const changes: Record<string, { from: string; to: string }> = {};

    if (dto.fullName !== undefined) {
      const fullName = dto.fullName.trim();

      if (fullName.length < 2) {
        throw new BadRequestException(
          "Full name must contain at least 2 characters.",
        );
      }

      if (fullName !== existing.full_name) {
        data.full_name = fullName;
        changes.full_name = {
          from: existing.full_name,
          to: fullName,
        };
      }
    }

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();

      if (email !== existing.email) {
        const duplicate = await this.prisma.admin_users.findUnique({
          where: { email },
          select: { id: true },
        });

        if (duplicate) {
          throw new ConflictException(
            "An administrator with this email already exists.",
          );
        }

        data.email = email;
        changes.email = {
          from: existing.email,
          to: email,
        };
      }
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException("No changes were provided.");
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const updated = await tx.admin_users.update({
          where: { id: targetAdminId },
          data,
          select: {
            id: true,
            full_name: true,
            email: true,
            is_active: true,
            updated_at: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            target_admin_user_id: targetAdminId,
            action: "ADMIN_USER_UPDATED",
            entity_type: "ADMIN_USER",
            entity_id: targetAdminId,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Administrator account updated successfully.",
          admin: updated,
        };
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "An administrator with this email already exists.",
        );
      }

      throw error;
    }
  }

  async deactivateAdminUser(
    actorAdminId: string,
    targetAdminId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (actorAdminId === targetAdminId) {
      throw new ForbiddenException(
        "You cannot deactivate your own administrator account.",
      );
    }

    const now = new Date();

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const target = await tx.admin_users.findUnique({
            where: { id: targetAdminId },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
              user_roles: {
                where: {
                  role: { is_active: true },
                },
                select: {
                  role: {
                    select: {
                      role_code: true,
                    },
                  },
                },
              },
            },
          });

          if (!target) {
            throw new NotFoundException("Administrator account not found.");
          }

          if (!target.is_active) {
            throw new BadRequestException(
              "This administrator account is already inactive.",
            );
          }

          const isSuperAdmin = target.user_roles.some(
            (assignment) => assignment.role.role_code === "SUPER_ADMIN",
          );

          if (isSuperAdmin) {
            const activeSuperAdminCount = await tx.admin_users.count({
              where: {
                is_active: true,
                user_roles: {
                  some: {
                    role: {
                      role_code: "SUPER_ADMIN",
                      is_active: true,
                    },
                  },
                },
              },
            });

            if (activeSuperAdminCount <= 1) {
              throw new ForbiddenException(
                "The last active Super Admin cannot be deactivated.",
              );
            }
          }

          const updated = await tx.admin_users.update({
            where: { id: targetAdminId },
            data: {
              is_active: false,
            },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
              updated_at: true,
            },
          });

          await tx.admin_sessions.updateMany({
            where: {
              admin_user_id: targetAdminId,
              revoked_at: null,
            },
            data: {
              revoked_at: now,
              revoke_reason: "ADMIN_DEACTIVATED",
            },
          });

          await tx.admin_audit_logs.create({
            data: {
              actor_admin_user_id: actorAdminId,
              target_admin_user_id: targetAdminId,
              action: "ADMIN_USER_DEACTIVATED",
              entity_type: "ADMIN_USER",
              entity_id: targetAdminId,
              ip_address: ipAddress,
              user_agent: userAgent,
              details: {
                full_name: target.full_name,
                email: target.email,
              },
            },
          });

          return {
            message: "Administrator account deactivated successfully.",
            admin: updated,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "Another administrator status change is in progress. Please retry.",
        );
      }

      throw error;
    }
  }

  async activateAdminUser(
    actorAdminId: string,
    targetAdminId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (actorAdminId === targetAdminId) {
      throw new BadRequestException(
        "Your own administrator account is already active.",
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existing = await tx.admin_users.findUnique({
            where: { id: targetAdminId },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
            },
          });

          if (!existing) {
            throw new NotFoundException("Administrator account not found.");
          }

          if (existing.is_active) {
            throw new BadRequestException(
              "This administrator account is already active.",
            );
          }

          const updated = await tx.admin_users.update({
            where: { id: targetAdminId },
            data: {
              is_active: true,
            },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
              updated_at: true,
            },
          });

          await tx.admin_audit_logs.create({
            data: {
              actor_admin_user_id: actorAdminId,
              target_admin_user_id: targetAdminId,
              action: "ADMIN_USER_ACTIVATED",
              entity_type: "ADMIN_USER",
              entity_id: targetAdminId,
              ip_address: ipAddress,
              user_agent: userAgent,
              details: {
                full_name: existing.full_name,
                email: existing.email,
              },
            },
          });

          return {
            message: "Administrator account activated successfully.",
            admin: updated,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "Another administrator status change is in progress. Please retry.",
        );
      }

      throw error;
    }
  }

  async assignRolesToAdmin(
    actorAdminId: string,
    isSuperAdmin: boolean,
    targetAdminId: string,
    dto: AssignAdminRolesDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException(
        "Only Super Admin can assign administrator roles.",
      );
    }

    const roleIds = [...new Set(dto.roleIds)];

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const target = await tx.admin_users.findUnique({
            where: { id: targetAdminId },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
            },
          });

          if (!target) {
            throw new NotFoundException("Administrator account not found.");
          }

          if (!target.is_active) {
            throw new BadRequestException(
              "Roles cannot be assigned to an inactive administrator.",
            );
          }

          const roles = await tx.admin_roles.findMany({
            where: {
              id: { in: roleIds },
              is_active: true,
            },
            select: {
              id: true,
              role_code: true,
              role_name: true,
            },
          });

          if (roles.length !== roleIds.length) {
            throw new NotFoundException(
              "One or more roles are invalid or inactive.",
            );
          }

          if (roles.some((role) => role.role_code === "SUPER_ADMIN")) {
            throw new ForbiddenException(
              "The protected Super Admin role cannot be assigned through this endpoint.",
            );
          }

          const existingAssignments = await tx.admin_user_roles.findMany({
            where: {
              admin_user_id: targetAdminId,
              admin_role_id: { in: roleIds },
            },
            select: { admin_role_id: true },
          });

          const existingIds = new Set(
            existingAssignments.map((item) => item.admin_role_id),
          );

          const newRoleIds = roleIds.filter((id) => !existingIds.has(id));

          if (newRoleIds.length > 0) {
            await tx.admin_user_roles.createMany({
              data: newRoleIds.map((roleId) => ({
                admin_user_id: targetAdminId,
                admin_role_id: roleId,
                assigned_by: actorAdminId,
              })),
            });

            await tx.admin_audit_logs.create({
              data: {
                actor_admin_user_id: actorAdminId,
                target_admin_user_id: targetAdminId,
                action: "ADMIN_ROLES_ASSIGNED",
                entity_type: "ADMIN_USER",
                entity_id: targetAdminId,
                ip_address: ipAddress,
                user_agent: userAgent,
                details: {
                  assigned_roles: roles
                    .filter((role) => newRoleIds.includes(role.id))
                    .map((role) => role.role_code),
                },
              },
            });
          }

          return {
            message:
              newRoleIds.length > 0
                ? "Administrator roles assigned successfully."
                : "Administrator already has all requested roles.",
            adminId: targetAdminId,
            assignedRoleCount: newRoleIds.length,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "Another administrator role change is in progress. Please retry.",
        );
      }

      throw error;
    }
  }

  async removeRoleFromAdmin(
    actorAdminId: string,
    targetAdminId: string,
    roleId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (actorAdminId === targetAdminId) {
      throw new ForbiddenException(
        "You cannot remove roles from your own administrator account.",
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const target = await tx.admin_users.findUnique({
            where: { id: targetAdminId },
            select: {
              id: true,
              full_name: true,
              email: true,
              is_active: true,
            },
          });

          if (!target) {
            throw new NotFoundException("Administrator account not found.");
          }

          const assignment = await tx.admin_user_roles.findUnique({
            where: {
              admin_user_id_admin_role_id: {
                admin_user_id: targetAdminId,
                admin_role_id: roleId,
              },
            },
            select: {
              role: {
                select: {
                  id: true,
                  role_code: true,
                  is_system: true,
                },
              },
            },
          });

          if (!assignment) {
            throw new NotFoundException(
              "This role is not assigned to the administrator.",
            );
          }

          if (
            assignment.role.role_code === "SUPER_ADMIN" ||
            assignment.role.is_system
          ) {
            throw new ForbiddenException(
              "System roles cannot be removed through this endpoint.",
            );
          }

          const remainingRoleCount = await tx.admin_user_roles.count({
            where: {
              admin_user_id: targetAdminId,
              admin_role_id: { not: roleId },
              role: { is_active: true },
            },
          });

          if (target.is_active && remainingRoleCount === 0) {
            throw new ConflictException(
              "An active administrator must have at least one active role.",
            );
          }

          await tx.admin_user_roles.delete({
            where: {
              admin_user_id_admin_role_id: {
                admin_user_id: targetAdminId,
                admin_role_id: roleId,
              },
            },
          });

          await tx.admin_audit_logs.create({
            data: {
              actor_admin_user_id: actorAdminId,
              target_admin_user_id: targetAdminId,
              action: "ADMIN_ROLE_REMOVED",
              entity_type: "ADMIN_USER",
              entity_id: targetAdminId,
              ip_address: ipAddress,
              user_agent: userAgent,
              details: {
                removed_role: assignment.role.role_code,
              },
            },
          });

          return {
            message: "Administrator role removed successfully.",
            adminId: targetAdminId,
            removedRole: assignment.role.role_code,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "Another administrator role change is in progress. Please retry.",
        );
      }

      throw error;
    }
  }

  async resetAdminPassword(
    actorAdminId: string,
    isSuperAdmin: boolean,
    targetAdminId: string,
    dto: ResetAdminPasswordDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (!isSuperAdmin) {
      throw new ForbiddenException(
        "Only Super Admin can reset administrator passwords.",
      );
    }

    if (actorAdminId === targetAdminId) {
      throw new BadRequestException(
        "Super Admin cannot reset their own password through this endpoint.",
      );
    }

    const newPasswordHash = await argon2.hash(dto.temporaryPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const target = await tx.admin_users.findUnique({
        where: { id: targetAdminId },
        select: { id: true, is_active: true },
      });

      if (!target) {
        throw new NotFoundException("Administrator account not found.");
      }

      if (!target.is_active) {
        throw new BadRequestException(
          "Cannot reset the password of an inactive administrator.",
        );
      }

      await tx.admin_users.update({
        where: { id: targetAdminId },
        data: {
          password_hash: newPasswordHash,
          must_change_password: true,
          password_changed_at: now,
          failed_login_attempts: 0,
          locked_until: null,
          updated_at: now,
        },
      });

      await tx.admin_sessions.updateMany({
        where: {
          admin_user_id: targetAdminId,
          revoked_at: null,
        },
        data: {
          revoked_at: now,
          revoke_reason: "PASSWORD_RESET",
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          target_admin_user_id: targetAdminId,
          action: "ADMIN_PASSWORD_RESET",
          entity_type: "ADMIN_USER",
          entity_id: targetAdminId,
          ip_address: ipAddress ?? null,
          user_agent: userAgent ?? null,
          details: {
            reset_method: "SUPER_ADMIN",
          },
        },
      });

      return {
        message: "Administrator password reset successfully.",
        mustChangePassword: true,
      };
    });
  }
}
