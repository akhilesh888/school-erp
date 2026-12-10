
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
  const fullName = (
    await input({
      message: "Super Admin full name:",
    })
  ).trim();

  const email = (
    await input({
      message: "Super Admin email:",
    })
  ).trim().toLowerCase();

  if (!fullName || fullName.length > 150) {
    throw new Error("Name is required and must not exceed 150 characters.");
  }

  if (
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Enter a valid email address.");
  }

  const newPassword = await password({
    message: "Super Admin password:",
    mask: "*",
  });

  const confirmation = await password({
    message: "Confirm password:",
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
   await tx.$queryRaw`
  SELECT pg_advisory_xact_lock(748291, 1001) IS NULL AS locked
`;

    const previousBootstrap = await tx.admin_audit_logs.findFirst({
      where: {
        action: "SUPER_ADMIN_BOOTSTRAP_COMPLETED",
        entity_type: "SYSTEM",
      },
    });

    if (previousBootstrap) {
      throw new Error("Super Admin bootstrap has already been completed.");
    }

    const existingAdmins = await tx.admin_users.count();

    if (existingAdmins > 0) {
      throw new Error(
        "Administrator accounts already exist. Bootstrap is not permitted.",
      );
    }

    const role = await tx.admin_roles.findFirst({
      where: {
        role_code: "SUPER_ADMIN",
        is_system: true,
        is_active: true,
      },
    });

    if (!role) {
      throw new Error("Active protected SUPER_ADMIN role was not found.");
    }

    const admin = await tx.admin_users.create({
      data: {
        full_name: fullName,
        email,
        password_hash: passwordHash,
        is_active: true,
        must_change_password: false,
        failed_login_attempts: 0,
        password_changed_at: new Date(),
      },
    });

    await tx.admin_user_roles.create({
      data: {
        admin_user_id: admin.id,
        admin_role_id: role.id,
        assigned_by: null,
      },
    });

    await tx.admin_audit_logs.create({
      data: {
        actor_admin_user_id: null,
        target_admin_user_id: admin.id,
        action: "SUPER_ADMIN_BOOTSTRAP_COMPLETED",
        entity_type: "SYSTEM",
        entity_id: admin.id,
        details: {
          role_code: "SUPER_ADMIN",
          bootstrap_method: "CLI",
        },
      },
    });
  });

  console.log("Super Admin bootstrap completed successfully.");
}

main()
  .catch((error: unknown) => {
    console.error("Bootstrap failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
