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
import { ExaminationsService } from "./examinations.service.js";
import { CreateExaminationDto } from "./dto/create-examination.dto.js";
import { UpdateExaminationDto } from "./dto/update-examination.dto.js";
import { ListExaminationsDto } from "./dto/list-examinations.dto.js";
import { ChangeExaminationStatusDto } from "./dto/change-examination-status.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";

@Controller("examinations")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationsController {
  constructor(private readonly examinationsService: ExaminationsService) {}

  @Get()
  @RequirePermissions("examinations.view")
  listExaminations(@Query() dto: ListExaminationsDto) {
    return this.examinationsService.listExaminations(dto);
  }

  @Get(":id")
  @RequirePermissions("examinations.view")
  getExamination(@Param("id", ParseUUIDPipe) id: string) {
    return this.examinationsService.getExaminationById(id);
  }

  @Post()
  @RequirePermissions("examinations.create")
  createExamination(
    @Body() dto: CreateExaminationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationsService.createExamination(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("examinations.update")
  updateExamination(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateExaminationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationsService.updateExamination(
      id,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("examinations.change_status")
  changeExaminationStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ChangeExaminationStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationsService.changeExaminationStatus(
      id,
      request.admin.id,
      request.admin.isSuperAdmin,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
