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
import { AcademicSessionsService } from "./academic-sessions.service.js";
import { CreateAcademicSessionDto } from "./dto/create-academic-session.dto.js";
import { UpdateAcademicSessionDto } from "./dto/update-academic-session.dto.js";
import { ChangeAcademicSessionStatusDto } from "./dto/change-academic-session-status.dto.js";
import { ListAcademicSessionsDto } from "./dto/list-academic-sessions.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("academic-sessions")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class AcademicSessionsController {
  constructor(
    private readonly academicSessionsService: AcademicSessionsService,
  ) {}

  @Get()
  @RequirePermissions("academic_sessions.view")
  listAcademicSessions(@Query() dto: ListAcademicSessionsDto) {
    return this.academicSessionsService.listAcademicSessions(dto);
  }

  @Get(":id")
  @RequirePermissions("academic_sessions.view")
  getAcademicSessionById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.academicSessionsService.getAcademicSessionById(id);
  }

  @Post()
  @RequirePermissions("academic_sessions.create")
  createAcademicSession(
    @Body() dto: CreateAcademicSessionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicSessionsService.createAcademicSession(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("academic_sessions.update")
  updateAcademicSession(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAcademicSessionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicSessionsService.updateAcademicSession(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("academic_sessions.change_status")
  changeAcademicSessionStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeAcademicSessionStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicSessionsService.changeAcademicSessionStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
