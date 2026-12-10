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
import { SubjectsService } from "./subjects.service.js";
import { CreateSubjectDto } from "./dto/create-subject.dto.js";
import { UpdateSubjectDto } from "./dto/update-subject.dto.js";
import { ChangeSubjectStatusDto } from "./dto/change-subject-status.dto.js";
import { ListSubjectsDto } from "./dto/list-subjects.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("subjects")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  @RequirePermissions("subjects.view")
  listSubjects(@Query() dto: ListSubjectsDto) {
    return this.subjectsService.listSubjects(dto);
  }

  @Get(":id")
  @RequirePermissions("subjects.view")
  getSubjectById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.subjectsService.getSubjectById(id);
  }

  @Post()
  @RequirePermissions("subjects.create")
  createSubject(
    @Body() dto: CreateSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.subjectsService.createSubject(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("subjects.update")
  updateSubject(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.subjectsService.updateSubject(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("subjects.change_status")
  changeSubjectStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeSubjectStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.subjectsService.changeSubjectStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
