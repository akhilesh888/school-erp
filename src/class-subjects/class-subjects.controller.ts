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

import { ClassSubjectsService } from "./class-subjects.service.js";
import { CreateClassSubjectDto } from "./dto/create-class-subject.dto.js";
import { UpdateClassSubjectDto } from "./dto/update-class-subject.dto.js";
import { ChangeClassSubjectStatusDto } from "./dto/change-class-subject-status.dto.js";
import { ListClassSubjectsDto } from "./dto/list-class-subjects.dto.js";

import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("class-subjects")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ClassSubjectsController {
  constructor(private readonly classSubjectsService: ClassSubjectsService) {}

  @Get()
  @RequirePermissions("class_subjects.view")
  listClassSubjects(@Query() dto: ListClassSubjectsDto) {
    return this.classSubjectsService.listClassSubjects(dto);
  }

  @Get(":id")
  @RequirePermissions("class_subjects.view")
  getClassSubjectById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.classSubjectsService.getClassSubjectById(id);
  }

  @Post()
  @RequirePermissions("class_subjects.create")
  createClassSubject(
    @Body() dto: CreateClassSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectsService.createClassSubject(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("class_subjects.update")
  updateClassSubject(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateClassSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectsService.updateClassSubject(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("class_subjects.change_status")
  changeClassSubjectStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeClassSubjectStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classSubjectsService.changeClassSubjectStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
