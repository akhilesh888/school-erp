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

import { StudentEnrollmentsService } from "./student-enrollments.service.js";
import { CreateEnrollmentDto } from "./dto/create-enrollment.dto.js";
import { UpdateEnrollmentDto } from "./dto/update-enrollment.dto.js";
import { ListEnrollmentsDto } from "./dto/list-enrollments.dto.js";
import { AvailableRollNumbersDto } from "./dto/available-roll-numbers.dto.js";

import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("student-enrollments")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class StudentEnrollmentsController {
  constructor(
    private readonly studentEnrollmentsService: StudentEnrollmentsService,
  ) {}

  @Get()
  @RequirePermissions("student_enrollments.view")
  listEnrollments(@Query() dto: ListEnrollmentsDto) {
    return this.studentEnrollmentsService.listEnrollments(dto);
  }

  @Get("available-roll-numbers")
  @RequirePermissions("student_enrollments.view")
  getAvailableRollNumbers(@Query() dto: AvailableRollNumbersDto) {
    return this.studentEnrollmentsService.getAvailableRollNumbers(dto);
  }

  @Post()
  @RequirePermissions("student_enrollments.create")
  createEnrollment(
    @Body() dto: CreateEnrollmentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentEnrollmentsService.createEnrollment(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("student_enrollments.update")
  updateEnrollment(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateEnrollmentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentEnrollmentsService.updateEnrollment(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
