import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ExaminationComponentsService } from "./examination-components.service.js";
import { AddExaminationComponentDto } from "./dto/add-examination-component.dto.js";
import { UpdateExaminationComponentDto } from "./dto/update-examination-component.dto.js";
import { AdminAuthGuard } from "../../auth/guards/admin-auth.guard.js";
import type { AuthenticatedRequest } from "../../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../../auth/decorators/require-permissions.decorator.js";

@Controller(
  "examinations/:examinationId/classes/:examinationClassId/subjects/:subjectId/components",
)
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationComponentsController {
  constructor(
    private readonly examinationComponentsService: ExaminationComponentsService,
  ) {}

  @Get()
  @RequirePermissions("examination_components.view")
  list(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("subjectId", ParseUUIDPipe) subjectId: string,
  ) {
    return this.examinationComponentsService.listExaminationComponents(
      examinationId,
      examinationClassId,
      subjectId,
    );
  }

  @Get(":id")
  @RequirePermissions("examination_components.view")
  getById(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("subjectId", ParseUUIDPipe) subjectId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.examinationComponentsService.getExaminationComponentById(
      examinationId,
      examinationClassId,
      subjectId,
      id,
    );
  }

  @Post()
  @RequirePermissions("examination_components.create")
  add(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("subjectId", ParseUUIDPipe) subjectId: string,
    @Body() dto: AddExaminationComponentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationComponentsService.addExaminationComponent(
      examinationId,
      examinationClassId,
      subjectId,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("examination_components.update")
  update(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("subjectId", ParseUUIDPipe) subjectId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateExaminationComponentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationComponentsService.updateExaminationComponent(
      examinationId,
      examinationClassId,
      subjectId,
      id,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Delete(":id")
  @RequirePermissions("examination_components.delete")
  remove(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("examinationClassId", ParseUUIDPipe) examinationClassId: string,
    @Param("subjectId", ParseUUIDPipe) subjectId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationComponentsService.removeExaminationComponent(
      examinationId,
      examinationClassId,
      subjectId,
      id,
      request.admin.id,
      request.ip,
      request.get("user-agent"),
    );
  }
}
