import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import { StudentSubjectsService } from "./student-subjects.service.js";
import { ListStudentSubjectsDto } from "./dto/list-student-subjects.dto.js";
import { CreateStudentSubjectDto } from "./dto/create-student-subject.dto.js";

import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("student-subjects")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class StudentSubjectsController {
  constructor(
    private readonly studentSubjectsService: StudentSubjectsService,
  ) {}

  @Get()
  @RequirePermissions("student_subjects.view")
  listStudentSubjects(@Query() dto: ListStudentSubjectsDto) {
    return this.studentSubjectsService.listStudentSubjects(dto);
  }

  @Post()
  @RequirePermissions("student_subjects.create")
  assignStudentSubject(
    @Body() dto: CreateStudentSubjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentSubjectsService.assignStudentSubject(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Delete(":id")
  @RequirePermissions("student_subjects.delete")
  removeStudentSubject(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentSubjectsService.removeStudentSubject(
      request.admin.id,
      id,
      request.ip,
      request.get("user-agent"),
    );
  }
}
