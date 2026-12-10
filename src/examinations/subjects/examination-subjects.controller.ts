import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ExaminationSubjectsService } from "./examination-subjects.service.js";
import { AddExaminationSubjectDto } from "./dto/add-examination-subject.dto.js";
import { AdminAuthGuard } from "../../auth/guards/admin-auth.guard.js";
import type { AuthenticatedRequest } from "../../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../../auth/decorators/require-permissions.decorator.js";

@Controller("examinations/:examinationId/classes/:examinationClassId/subjects")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationSubjectsController {
  constructor(
    private readonly examinationSubjectsService: ExaminationSubjectsService,
  ) {}

  @Get()
  @RequirePermissions("examination_subjects.view")
  list(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
  ) {
    return this.examinationSubjectsService.listExaminationSubjects(
      examinationId,
      examinationClassId,
    );
  }

  @Get(":id")
  @RequirePermissions("examination_subjects.view")
  getById(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.examinationSubjectsService.getExaminationSubjectById(
      examinationId,
      examinationClassId,
      id,
    );
  }

  @Post()
  @RequirePermissions("examination_subjects.create")
  add(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Body() dto: AddExaminationSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationSubjectsService.addExaminationSubject(
      examinationId,
      examinationClassId,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Delete(":id")
  @RequirePermissions("examination_subjects.delete")
  remove(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationSubjectsService.removeExaminationSubject(
      examinationId,
      examinationClassId,
      id,
      request.admin.id,
      request.ip,
      request.get("user-agent"),
    );
  }
}
