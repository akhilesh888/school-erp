import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  InternalServerErrorException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { SaveSchoolProfileDto } from "./dto/save-school-profile.dto.js";
import { UpdateSchoolProfileDto } from "./dto/update-school-profile.dto.js";
import { ConfigService } from "@nestjs/config";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import type { Express } from "express";

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";

function validateSchoolLogoFile(file: Express.Multer.File): void {
  const buffer = file.buffer;

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  const valid =
    (file.mimetype === "image/jpeg" && isJpeg) ||
    (file.mimetype === "image/png" && isPng);

  if (!valid) {
    throw new BadRequestException(
      "The uploaded file content does not match JPEG or PNG format.",
    );
  }
}

@Injectable()
export class SchoolProfileService implements OnModuleInit {
  private storageDirectory!: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}
  async onModuleInit(): Promise<void> {
    const configuredPath = this.configService.get<string>(
      "SCHOOL_PROFILE_STORAGE_PATH",
    );

    if (!configuredPath?.trim()) {
      throw new Error("SCHOOL_PROFILE_STORAGE_PATH is not configured.");
    }

    this.storageDirectory = path.resolve(configuredPath);

    await mkdir(this.storageDirectory, {
      recursive: true,
      mode: 0o700,
    });
  }
  async getSchoolProfile() {
    const profile = await this.prisma.school_profile.findUnique({
      where: { singleton_key: true },
    });

    return { profile };
  }

  async createSchoolProfile(
    actorAdminId: string,
    dto: SaveSchoolProfileDto,
    ipAddress: string | null,
    userAgent: string | null,
  ) {
    const existing = await this.prisma.school_profile.findUnique({
      where: { singleton_key: true },
    });

    if (existing) {
      throw new ConflictException("School profile already exists.");
    }

    return this.prisma.$transaction(async (tx) => {
      const profile = await tx.school_profile.create({
        data: dto,
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "SCHOOL_PROFILE_CREATED",
          entity_type: "SCHOOL_PROFILE",
          entity_id: profile.id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            school_name: profile.school_name,
          },
        },
      });

      return {
        message: "School profile created successfully.",
        profile,
      };
    });
  }

  async updateSchoolProfile(
    actorAdminId: string,
    dto: UpdateSchoolProfileDto,
    ipAddress: string | null,
    userAgent: string | null,
  ) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        "At least one field must be provided for update.",
      );
    }

    const existing = await this.prisma.school_profile.findUnique({
      where: { singleton_key: true },
    });

    if (!existing) {
      throw new NotFoundException("School profile not found.");
    }

    return this.prisma.$transaction(async (tx) => {
      const profile = await tx.school_profile.update({
        where: { id: existing.id },
        data: dto,
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "SCHOOL_PROFILE_UPDATED",
          entity_type: "SCHOOL_PROFILE",
          entity_id: profile.id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            changed_fields: Object.keys(dto),
          },
        },
      });

      return {
        message: "School profile updated successfully.",
        profile,
      };
    });
  }
  async uploadSchoolLogo(
    file: Express.Multer.File,
    actorAdminId: string,
    ipAddress: string | null,
    userAgent: string | null,
  ) {
    validateSchoolLogoFile(file);

    const existing = await this.prisma.school_profile.findUnique({
      where: { singleton_key: true },
    });

    if (!existing) {
      throw new NotFoundException("School profile not found.");
    }

    const extension = file.mimetype === "image/jpeg" ? ".jpg" : ".png";
    const storageKey = `${randomUUID()}${extension}`;
    const filePath = path.join(this.storageDirectory, storageKey);

    await writeFile(filePath, file.buffer, {
      flag: "wx",
      mode: 0o600,
    });

    let profile;

    try {
      profile = await this.prisma.$transaction(async (tx) => {
        const updatedProfile = await tx.school_profile.update({
          where: { id: existing.id },
          data: { logo_storage_key: storageKey },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "SCHOOL_LOGO_UPLOADED",
            entity_type: "SCHOOL_PROFILE",
            entity_id: existing.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              original_file_name: file.originalname,
              mime_type: file.mimetype,
              file_size: file.size,
            },
          },
        });

        return updatedProfile;
      });
    } catch (error) {
      await unlink(filePath).catch(() => undefined);
      throw error;
    }

    if (existing.logo_storage_key) {
      await unlink(
        path.join(this.storageDirectory, existing.logo_storage_key),
      ).catch(() => undefined);
    }

    return {
      message: "School logo uploaded successfully.",
      profile,
    };
  }

  async getSchoolLogo() {
    const profile = await this.prisma.school_profile.findUnique({
      where: { singleton_key: true },
      select: { logo_storage_key: true },
    });

    if (!profile?.logo_storage_key) {
      throw new NotFoundException("School logo not found.");
    }

    const storageKey = profile.logo_storage_key;

    if (!/^[0-9a-f-]{36}\.(jpg|png)$/i.test(storageKey)) {
      throw new InternalServerErrorException(
        "Invalid school logo storage reference.",
      );
    }

    const filePath = path.join(this.storageDirectory, storageKey);

    let fileInfo;

    try {
      fileInfo = await stat(filePath);
    } catch {
      throw new NotFoundException("School logo file not found.");
    }

    if (!fileInfo.isFile()) {
      throw new NotFoundException("School logo file not found.");
    }

    return {
      stream: createReadStream(filePath),
      mimeType: storageKey.endsWith(".png") ? "image/png" : "image/jpeg",
    };
  }
}
