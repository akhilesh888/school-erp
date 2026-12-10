import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { SectionsService } from "./sections.service.js";
import { CreateSectionDto } from "./dto/create-section.dto.js";
import { UpdateSectionDto } from "./dto/update-section.dto.js";
import { ChangeSectionStatusDto } from "./dto/change-section-status.dto.js";
import { ListSectionsDto } from "./dto/list-sections.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("sections")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class SectionsController {
  constructor(private readonly sectionsService: SectionsService) {}

  @Get()
  @RequirePermissions("sections.view")
  listSections(@Query() dto: ListSectionsDto) {
    return this.sectionsService.listSections(dto);
  }

  @Get(":id")
  @RequirePermissions("sections.view")
  getSectionById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.sectionsService.getSectionById(id);
  }

  @Post()
  @RequirePermissions("sections.create")
  createSection(
    @Body() dto: CreateSectionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sectionsService.createSection(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("sections.update")
  updateSection(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSectionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sectionsService.updateSection(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("sections.change_status")
  changeSectionStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeSectionStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sectionsService.changeSectionStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
