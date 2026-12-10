import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";

import { ExaminationTimetableService } from "./examination-timetable.service.js";
import { CreateExaminationTimetableDto } from "./dto/create-examination-timetable.dto.js";
import { RescheduleExaminationTimetableDto } from "./dto/reschedule-examination-timetable.dto.js";

import { AdminAuthGuard } from "../../auth/guards/admin-auth.guard.js";
import type { AuthenticatedRequest } from "../../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../../auth/decorators/require-permissions.decorator.js";

@Controller("examinations/:examinationId/timetable")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationTimetableController {
  constructor(
    private readonly examinationTimetableService: ExaminationTimetableService,
  ) {}

  @Get()
  @RequirePermissions("examination_timetable.view")
  list(@Param("examinationId", ParseUUIDPipe) examinationId: string) {
    return this.examinationTimetableService.listExaminationTimetable(
      examinationId,
    );
  }

  @Get(":id/history")
  @RequirePermissions("examination_timetable.view")
  history(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.examinationTimetableService.listExaminationTimetableHistory(
      examinationId,
      id,
    );
  }

  @Get(":id")
  @RequirePermissions("examination_timetable.view")
  getById(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.examinationTimetableService.getExaminationTimetableById(
      examinationId,
      id,
    );
  }

  @Post()
  @RequirePermissions("examination_timetable.create")
  create(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Body() dto: CreateExaminationTimetableDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationTimetableService.createExaminationTimetable(
      examinationId,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/reschedule")
  @RequirePermissions("examination_timetable.reschedule")
  reschedule(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: RescheduleExaminationTimetableDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationTimetableService.rescheduleExaminationTimetable(
      examinationId,
      id,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
