import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from "@nestjs/common";
import { SchoolProfileService } from "./school-profile.service.js";
import { SaveSchoolProfileDto } from "./dto/save-school-profile.dto.js";
import { UpdateSchoolProfileDto } from "./dto/update-school-profile.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Express } from "express";
import { schoolProfileUploadOptions } from "./school-profile-upload.config.js";
import type { Response } from "express";

@Controller("school-profile")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class SchoolProfileController {
  constructor(private readonly schoolProfileService: SchoolProfileService) {}

  @Get()
  @RequirePermissions("school_profile.view")
  getSchoolProfile() {
    return this.schoolProfileService.getSchoolProfile();
  }

  @Post()
  @RequirePermissions("school_profile.create")
  createSchoolProfile(
    @Body() dto: SaveSchoolProfileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.schoolProfileService.createSchoolProfile(
      request.admin.id,
      dto,
      request.ip ?? null,
      request.get("user-agent") ?? null,
    );
  }

  @Patch()
  @RequirePermissions("school_profile.update")
  updateSchoolProfile(
    @Body() dto: UpdateSchoolProfileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.schoolProfileService.updateSchoolProfile(
      request.admin.id,
      dto,
      request.ip ?? null,
      request.get("user-agent") ?? null,
    );
  }

  @Post("logo")
  @RequirePermissions("school_profile.update")
  @UseInterceptors(FileInterceptor("file", schoolProfileUploadOptions))
  uploadSchoolLogo(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new BadRequestException("A school logo file is required.");
    }

    return this.schoolProfileService.uploadSchoolLogo(
      file,
      request.admin.id,
      request.ip ?? null,
      request.headers["user-agent"] ?? null,
    );
  }

  @Get("logo")
  @RequirePermissions("school_profile.view")
  async getSchoolLogo(@Res() response: Response) {
    const logo = await this.schoolProfileService.getSchoolLogo();

    response.set({
      "Content-Type": logo.mimeType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });

    logo.stream.on("error", () => {
      if (!response.headersSent) {
        response.status(500).end();
      } else {
        response.destroy();
      }
    });

    logo.stream.pipe(response);
  }
}
