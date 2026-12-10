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
import { ExaminationClassesService } from "./examination-classes.service.js";
import { AddExaminationClassDto } from "./dto/add-examination-class.dto.js";
import type { AuthenticatedRequest } from "../../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../../auth/decorators/require-permissions.decorator.js";
import { AdminAuthGuard } from "../../auth/guards/admin-auth.guard.js";

@Controller("examinations/:examinationId/classes")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ExaminationClassesController {
  constructor(
    private readonly examinationClassesService: ExaminationClassesService,
  ) {}

  @Get()
  @RequirePermissions("examination_classes.view")
  list(@Param("examinationId", ParseUUIDPipe) examinationId: string) {
    return this.examinationClassesService.listExaminationClasses(examinationId);
  }

  @Get(":id")
  @RequirePermissions("examination_classes.view")
  getById(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.examinationClassesService.getExaminationClassById(
      examinationId,
      id,
    );
  }

  @Post()
  @RequirePermissions("examination_classes.create")
  add(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Body() dto: AddExaminationClassDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationClassesService.addExaminationClass(
      examinationId,
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Delete(":id")
  @RequirePermissions("examination_classes.delete")
  remove(
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.examinationClassesService.removeExaminationClass(
      examinationId,
      id,
      request.admin.id,
      request.ip,
      request.get("user-agent"),
    );
  }
}
