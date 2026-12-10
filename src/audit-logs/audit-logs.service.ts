import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ListAuditLogsDto } from "./dto/list-audit-logs.dto.js";

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAuditLogs(dto: ListAuditLogsDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;

    const from = dto.from ? new Date(dto.from) : undefined;
    const to = dto.to ? new Date(dto.to) : undefined;

    if (from && to && from > to) {
      throw new BadRequestException(
        "The from date must be earlier than or equal to the to date.",
      );
    }

    const search = dto.search?.trim();

    const where: Prisma.admin_audit_logsWhereInput = {
      ...(dto.action && { action: dto.action.trim() }),
      ...(dto.entityType && { entity_type: dto.entityType.trim() }),
      ...(dto.actorAdminUserId && {
        actor_admin_user_id: dto.actorAdminUserId,
      }),
      ...(dto.targetAdminUserId && {
        target_admin_user_id: dto.targetAdminUserId,
      }),
      ...(from || to
        ? {
            created_at: {
              ...(from && { gte: from }),
              ...(to && { lte: to }),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: "insensitive" } },
              { entity_type: { contains: search, mode: "insensitive" } },
              {
                actor: {
                  is: { full_name: { contains: search, mode: "insensitive" } },
                },
              },
              {
                actor: {
                  is: { email: { contains: search, mode: "insensitive" } },
                },
              },
              {
                target: {
                  is: { full_name: { contains: search, mode: "insensitive" } },
                },
              },
              {
                target: {
                  is: { email: { contains: search, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    };

    const [total, logs] = await this.prisma.$transaction([
      this.prisma.admin_audit_logs.count({ where }),
      this.prisma.admin_audit_logs.findMany({
        where,
        select: {
          id: true,
          action: true,
          entity_type: true,
          entity_id: true,
          details: true,
          created_at: true,
          actor: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          target: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
        },
        orderBy: { created_at: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: logs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entity_type,
        entityId: log.entity_id,
        details:
          log.action === "ADMIN_PASSWORD_RESET" ||
          log.action === "ADMIN_PASSWORD_CHANGED"
            ? null
            : log.details,
        createdAt: log.created_at,
        actor: log.actor
          ? {
              id: log.actor.id,
              fullName: log.actor.full_name,
              email: log.actor.email,
            }
          : null,
        target: log.target
          ? {
              id: log.target.id,
              fullName: log.target.full_name,
              email: log.target.email,
            }
          : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
