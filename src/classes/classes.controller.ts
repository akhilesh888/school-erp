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
import { ClassesService } from "./classes.service.js";
import { CreateClassDto } from "./dto/create-class.dto.js";
import { UpdateClassDto } from "./dto/update-class.dto.js";
import { ChangeClassStatusDto } from "./dto/change-class-status.dto.js";
import { ListClassesDto } from "./dto/list-classes.dto.js";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";

@Controller("classes")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  @RequirePermissions("classes.view")
  listClasses(@Query() dto: ListClassesDto) {
    return this.classesService.listClasses(dto);
  }

  @Get(":id")
  @RequirePermissions("classes.view")
  getClassById(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.classesService.getClassById(id);
  }

  @Post()
  @RequirePermissions("classes.create")
  createClass(
    @Body() dto: CreateClassDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classesService.createClass(
      request.admin.id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id")
  @RequirePermissions("classes.update")
  updateClass(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateClassDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classesService.updateClass(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }

  @Patch(":id/status")
  @RequirePermissions("classes.change_status")
  changeClassStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeClassStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.classesService.changeClassStatus(
      request.admin.id,
      id,
      dto,
      request.ip,
      request.get("user-agent"),
    );
  }
}
