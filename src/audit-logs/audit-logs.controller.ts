import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import { AuditLogsService } from "./audit-logs.service.js";
import { ListAuditLogsDto } from "./dto/list-audit-logs.dto.js";

@Controller("audit-logs")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @RequirePermissions("audit_logs.view")
  listAuditLogs(@Query() dto: ListAuditLogsDto) {
    return this.auditLogsService.listAuditLogs(dto);
  }
}
