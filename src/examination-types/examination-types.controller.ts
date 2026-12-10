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
import { ExaminationTypesService } from "./examination-types.service.js";
import { CreateExaminationTypeDto } from "./dto/create-examination-type.dto.js";
import { UpdateExaminationTypeDto } from "./dto/update-examination-type.dto.js";
import { ChangeExaminationTypeStatusDto } from "./dto/change-examination-type-status.dto.js";
import { ListExaminationTypesDto } from "./dto/list-examination-types.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("examination-types")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationTypesController {
  constructor(
    private readonly examinationTypesService: ExaminationTypesService,
  ) {}

  @Get()
  @RequirePermissions("examination_types.view")
  listExaminationTypes(@Query() dto: ListExaminationTypesDto) {
    return this.examinationTypesService.listExaminationTypes(dto);
  }

  @Get(":id")
  @RequirePermissions("examination_types.view")
  getExaminationTypeById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.examinationTypesService.getExaminationTypeById(id);
  }

  @Post()
  @RequirePermissions("examination_types.create")
  createExaminationType(
    @Body() dto: CreateExaminationTypeDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationTypesService.createExaminationType(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("examination_types.update")
  updateExaminationType(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateExaminationTypeDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationTypesService.updateExaminationType(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("examination_types.change_status")
  changeExaminationTypeStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeExaminationTypeStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationTypesService.changeExaminationTypeStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
