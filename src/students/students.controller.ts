import {
  Body,
  Controller,
  Get,
  Req,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { UpdateStudentDto } from "./dto/update-student.dto.js";
import { StudentsService } from "./students.service.js";
import { ListStudentsDto } from "./dto/list-students.dto.js";
import { CreateExistingStudentDto } from "./dto/create-existing-student.dto.js";
import { CreateDirectStudentDto } from "./dto/create-direct-student.dto.js";
import { CreateStudentGuardianDto } from "./dto/create-student-guardian.dto.js";
import { UpdateStudentGuardianDto } from "./dto/update-student-guardian.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import { CreateStudentAddressDto } from "./dto/create-student-address.dto.js";
import { UpdateStudentAddressDto } from "./dto/update-student-address.dto.js";
import { CreateStudentPreviousSchoolDto } from "./dto/create-student-previous-school.dto.js";
import { UpdateStudentPreviousSchoolDto } from "./dto/update-student-previous-school.dto.js";

@Controller("students")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @RequirePermissions("students.view")
  listStudents(@Query() dto: ListStudentsDto) {
    return this.studentsService.listStudents(dto);
  }

  @Post(":id/guardians")
  @RequirePermissions("guardians.create")
  addStudentGuardian(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: CreateStudentGuardianDto,
  ) {
    return this.studentsService.addStudentGuardian(id, dto);
  }

  @Patch(":id/guardians/:guardianId")
  @RequirePermissions("guardians.update")
  updateStudentGuardian(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("guardianId", new ParseUUIDPipe()) guardianId: string,
    @Body() dto: UpdateStudentGuardianDto,
  ) {
    return this.studentsService.updateStudentGuardian(id, guardianId, dto);
  }

  @Post(":id/addresses")
  @RequirePermissions("students.create")
  addStudentAddress(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: CreateStudentAddressDto,
  ) {
    return this.studentsService.addStudentAddress(id, dto);
  }

  @Patch(":id/addresses/:addressId")
  @RequirePermissions("students.update")
  updateStudentAddress(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("addressId", new ParseUUIDPipe()) addressId: string,
    @Body() dto: UpdateStudentAddressDto,
  ) {
    return this.studentsService.updateStudentAddress(id, addressId, dto);
  }

  @Post(":id/previous-school")
  @RequirePermissions("students.create")
  addStudentPreviousSchool(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: CreateStudentPreviousSchoolDto,
  ) {
    return this.studentsService.addStudentPreviousSchool(id, dto);
  }

  @Patch(":id/previous-school")
  @RequirePermissions("students.update")
  updateStudentPreviousSchool(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStudentPreviousSchoolDto,
  ) {
    return this.studentsService.updateStudentPreviousSchool(id, dto);
  }

  @Get(":id/profile")
  @RequirePermissions("students.view")
  getStudentProfile(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.studentsService.getStudentProfile(id);
  }

  @Post("existing")
  @RequirePermissions("students.create")
  createExistingStudent(@Body() dto: CreateExistingStudentDto) {
    return this.studentsService.createExistingStudent(dto);
  }

  @Post("direct")
  @RequirePermissions("students.create")
  createDirectStudent(@Body() dto: CreateDirectStudentDto) {
    return this.studentsService.createDirectStudent(dto);
  }

  @Put(":id")
  @RequirePermissions("students.update")
  updateStudent(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.updateStudent(id, dto);
  }

  @Put(":id/deactivate")
  @RequirePermissions("students.deactivate")
  deactivateStudent(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.studentsService.deactivateStudent(id);
  }

  @Put(":id/restore")
  @RequirePermissions("students.restore")
  restoreStudent(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.studentsService.restoreStudent(id);
  }
  @Put(":id/register")
  @RequirePermissions("students.register")
  markStudentFullyRegistered(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentsService.markStudentFullyRegistered(
      request.admin.id,
      id,
      request.ip,
      request.get("user-agent"),
    );
  }
}
