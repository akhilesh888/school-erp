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

import { ClassSubjectComponentsService } from "./class-subject-components.service.js";
import { CreateClassSubjectComponentDto } from "./dto/create-class-subject-component.dto.js";
import { UpdateClassSubjectComponentDto } from "./dto/update-class-subject-component.dto.js";
import { ChangeClassSubjectComponentStatusDto } from "./dto/change-class-subject-component-status.dto.js";
import { ListClassSubjectComponentsDto } from "./dto/list-class-subject-components.dto.js";

import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("class-subject-components")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ClassSubjectComponentsController {
  constructor(
    private readonly classSubjectComponentsService: ClassSubjectComponentsService,
  ) {}

  @Get()
  @RequirePermissions("class_subject_components.view")
  listClassSubjectComponents(@Query() dto: ListClassSubjectComponentsDto) {
    return this.classSubjectComponentsService.listClassSubjectComponents(dto);
  }

  @Get(":id")
  @RequirePermissions("class_subject_components.view")
  getClassSubjectComponentById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.classSubjectComponentsService.getClassSubjectComponentById(id);
  }

  @Post()
  @RequirePermissions("class_subject_components.create")
  createClassSubjectComponent(
    @Body() dto: CreateClassSubjectComponentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectComponentsService.createClassSubjectComponent(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("class_subject_components.update")
  updateClassSubjectComponent(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateClassSubjectComponentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectComponentsService.updateClassSubjectComponent(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("class_subject_components.change_status")
  changeClassSubjectComponentStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeClassSubjectComponentStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectComponentsService.changeClassSubjectComponentStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
