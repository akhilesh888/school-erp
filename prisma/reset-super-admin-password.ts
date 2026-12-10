import "dotenv/config";
import argon2 from "argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { input, password } from "@inquirer/prompts";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main(): Promise<void> {
  const email = (
    await input({
      message: "Super Admin email:",
    })
  ).trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  const newPassword = await password({
    message: "New Super Admin password:",
    mask: "*",
  });

  const confirmation = await password({
    message: "Confirm new password:",
    mask: "*",
  });

  if (newPassword !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  if (
    newPassword.length < 12 ||
    Buffer.byteLength(newPassword, "utf8") > 1024
  ) {
    throw new Error(
      "Password must be at least 12 characters and at most 1024 bytes.",
    );
  }

  const passwordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  await prisma.$transaction(async (tx) => {
    const admin = await tx.admin_users.findUnique({
      where: { email },
      select: {
        id: true,
        is_active: true,
        user_roles: {
          select: {
            role: {
              select: {
                role_code: true,
                is_system: true,
                is_active: true,
              },
            },
          },
        },
      },
    });

    if (!admin || !admin.is_active) {
      throw new Error("Active administrator account was not found.");
    }

    const isSuperAdmin = admin.user_roles.some(
      (assignment) =>
        assignment.role.role_code === "SUPER_ADMIN" &&
        assignment.role.is_system &&
        assignment.role.is_active,
    );

    if (!isSuperAdmin) {
      throw new Error("The account does not have an active Super Admin role.");
    }

    await tx.admin_users.update({
      where: { id: admin.id },
      data: {
        password_hash: passwordHash,
        password_changed_at: new Date(),
        failed_login_attempts: 0,
        locked_until: null,
      },
    });

    await tx.admin_sessions.updateMany({
      where: {
        admin_user_id: admin.id,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
        revoke_reason: "PASSWORD_RESET",
      },
    });

    await tx.admin_audit_logs.create({
      data: {
        actor_admin_user_id: null,
        target_admin_user_id: admin.id,
        action: "ADMIN_PASSWORD_RESET",
        entity_type: "ADMIN_USER",
        entity_id: admin.id,
        details: {
          reset_method: "SECURE_CLI",
        },
      },
    });
  });

  console.log("Super Admin password reset successfully.");
}

main()
  .catch((error: unknown) => {
    console.error("Password reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });