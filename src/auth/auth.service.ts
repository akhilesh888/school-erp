import { Injectable, UnauthorizedException } from "@nestjs/common";
import argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service.js";
import { generateSessionToken, hashSessionToken } from "./session.util.js";

@Injectable()
export class AuthService {
  private readonly maxFailedAttempts = 5;
  private readonly lockDurationMinutes = 15;

  constructor(private readonly prisma: PrismaService) {}

  async changePassword(
    adminUserId: string,
    currentPassword: string,
    newPassword: string,
    sessionToken: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const admin = await this.prisma.admin_users.findUnique({
      where: { id: adminUserId },
      select: {
        id: true,
        password_hash: true,
        is_active: true,
      },
    });

    if (
      !admin ||
      !admin.is_active ||
      !(await argon2.verify(admin.password_hash, currentPassword))
    ) {
      throw new UnauthorizedException("Current password is incorrect.");
    }

    if (currentPassword === newPassword) {
      throw new UnauthorizedException(
        "New password must be different from the current password.",
      );
    }

    const newPasswordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const now = new Date();
    const currentTokenHash = hashSessionToken(sessionToken);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.admin_users.updateMany({
        where: {
          id: adminUserId,
          is_active: true,
          password_hash: admin.password_hash,
        },
        data: {
          password_hash: newPasswordHash,
          must_change_password: false,
          password_changed_at: now,
          failed_login_attempts: 0,
          locked_until: null,
          updated_at: now,
        },
      });

      if (updated.count !== 1) {
        throw new UnauthorizedException(
          "Password could not be changed. Please try again.",
        );
      }

      await tx.admin_sessions.updateMany({
        where: {
          admin_user_id: adminUserId,
          revoked_at: null,
          token_hash: { not: currentTokenHash },
        },
        data: {
          revoked_at: now,
          revoke_reason: "PASSWORD_CHANGED",
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: adminUserId,
          target_admin_user_id: adminUserId,
          action: "ADMIN_PASSWORD_CHANGED",
          entity_type: "ADMIN_USER",
          entity_id: adminUserId,
          ip_address: ipAddress ?? null,
          user_agent: userAgent ?? null,
          details: {
            password_change_method: "SELF_SERVICE",
          },
        },
      });

      return {
        message: "Password changed successfully.",
        mustChangePassword: false,
      };
    });
  }

  async verifyCredentials(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const admin = await this.prisma.admin_users.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        id: true,
        full_name: true,
        email: true,
        must_change_password: true,
        password_hash: true,
        is_active: true,
        locked_until: true,
      },
    });

    if (!admin || !admin.is_active) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (admin.locked_until && admin.locked_until > new Date()) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const passwordMatches = await argon2.verify(admin.password_hash, password);

    if (!passwordMatches) {
      await this.prisma.$executeRaw`
        UPDATE "admin_users"
        SET
          "failed_login_attempts" = CASE
            WHEN "locked_until" IS NOT NULL
              AND "locked_until" <= NOW()
            THEN 1
            ELSE "failed_login_attempts" + 1
          END,
          "locked_until" = CASE
            WHEN (
              CASE
                WHEN "locked_until" IS NOT NULL
                  AND "locked_until" <= NOW()
                THEN 1
                ELSE "failed_login_attempts" + 1
              END
            ) >= ${this.maxFailedAttempts}
            THEN NOW() + (${this.lockDurationMinutes} * INTERVAL '1 minute')
            ELSE NULL
          END,
          "updated_at" = NOW()
        WHERE
          "id" = ${admin.id}::uuid
          AND "is_active" = TRUE
          AND ("locked_until" IS NULL OR "locked_until" <= NOW())
      `;

      throw new UnauthorizedException("Invalid email or password.");
    }

    const resetResult = await this.prisma.admin_users.updateMany({
      where: {
        id: admin.id,
        is_active: true,
        OR: [{ locked_until: null }, { locked_until: { lte: new Date() } }],
      },
      data: {
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: new Date(),
      },
    });

    if (resetResult.count !== 1) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    return {
      id: admin.id,
      full_name: admin.full_name,
      email: admin.email,
      mustChangePassword: admin.must_change_password,
    };
  }

  async createSession(
    adminUserId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      const session = await tx.admin_sessions.create({
        data: {
          admin_user_id: adminUserId,
          token_hash: tokenHash,
          ip_address: ipAddress ?? null,
          user_agent: userAgent ?? null,
          last_seen_at: now,
          expires_at: expiresAt,
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: adminUserId,
          target_admin_user_id: adminUserId,
          action: "ADMIN_LOGIN_SUCCESS",
          entity_type: "ADMIN_SESSION",
          entity_id: session.id,
          ip_address: ipAddress ?? null,
          user_agent: userAgent ?? null,
          details: {
            authentication_method: "PASSWORD",
          },
        },
      });
    });

    return {
      token,
      expiresAt,
    };
  }

  async validateSession(token: string) {
    const tokenHash = hashSessionToken(token);
    const now = new Date();

    const idleCutoff = new Date(now.getTime() - 30 * 60 * 1000);

    const session = await this.prisma.admin_sessions.findFirst({
      where: {
        token_hash: tokenHash,
        revoked_at: null,
        expires_at: { gt: now },
        last_seen_at: { gt: idleCutoff },
        user: {
          is_active: true,
        },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
            must_change_password: true,
            user_roles: {
              where: {
                role: {
                  is_active: true,
                },
              },
              select: {
                role: {
                  select: {
                    id: true,
                    role_name: true,
                    role_code: true,
                    is_system: true,
                    role_permissions: {
                      where: {
                        permission: {
                          is_active: true,
                        },
                      },
                      select: {
                        permission: {
                          select: {
                            permission_code: true,
                            module_code: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException("Authentication required.");
    }

    const updated = await this.prisma.admin_sessions.updateMany({
      where: {
        id: session.id,
        revoked_at: null,
        expires_at: { gt: now },
        last_seen_at: { gt: idleCutoff },
      },
      data: {
        last_seen_at: now,
      },
    });

    if (updated.count !== 1) {
      throw new UnauthorizedException("Authentication required.");
    }

    const roles = session.user.user_roles.map(({ role }) => ({
      id: role.id,
      name: role.role_name,
      code: role.role_code,
      isSystem: role.is_system,
    }));

    const permissions = [
      ...new Set(
        session.user.user_roles.flatMap(({ role }) =>
          role.role_permissions.map(
            ({ permission }) => permission.permission_code,
          ),
        ),
      ),
    ];

    return {
      id: session.user.id,
      full_name: session.user.full_name,
      email: session.user.email,
      mustChangePassword: session.user.must_change_password,
      roles,
      permissions,
      isSuperAdmin: roles.some(
        (role) => role.code === "SUPER_ADMIN" && role.isSystem,
      ),
    };
  }

  async logoutSession(token: string) {
    const tokenHash = hashSessionToken(token);

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.admin_sessions.findFirst({
        where: {
          token_hash: tokenHash,
          revoked_at: null,
        },
        select: {
          id: true,
          admin_user_id: true,
          ip_address: true,
          user_agent: true,
        },
      });

      if (!session) {
        return false;
      }

      await tx.admin_sessions.update({
        where: {
          id: session.id,
        },
        data: {
          revoked_at: new Date(),
          revoke_reason: "ADMIN_LOGOUT",
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: session.admin_user_id,
          target_admin_user_id: session.admin_user_id,
          action: "ADMIN_LOGOUT",
          entity_type: "ADMIN_SESSION",
          entity_id: session.id,
          ip_address: session.ip_address,
          user_agent: session.user_agent,
        },
      });

      return true;
    });
  }
}
