import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateAcademicSessionDto } from "./dto/create-academic-session.dto.js";
import { UpdateAcademicSessionDto } from "./dto/update-academic-session.dto.js";
import { ChangeAcademicSessionStatusDto } from "./dto/change-academic-session-status.dto.js";
import { ListAcademicSessionsDto } from "./dto/list-academic-sessions.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class AcademicSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAcademicSessions(dto: ListAcademicSessionsDto) {
    const { page, limit, status } = dto;
    const where = status ? { status } : {};

    const [sessions, totalRecords] = await this.prisma.$transaction([
      this.prisma.academic_sessions.findMany({
        where,
        ...getPagination(page, limit),
        orderBy: { start_date: "desc" },
      }),
      this.prisma.academic_sessions.count({ where }),
    ]);

    return {
      sessions,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getAcademicSessionById(id: string) {
    const session = await this.prisma.academic_sessions.findUnique({
      where: { id },
    });

    if (!session) {
      throw new NotFoundException("Academic session not found.");
    }

    return session;
  }

  async createAcademicSession(
    actorAdminId: string,
    dto: CreateAcademicSessionDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const sessionName = dto.session_name.trim();

    const startDate = new Date(`${dto.start_date}T00:00:00.000Z`);
    const endDate = new Date(`${dto.end_date}T00:00:00.000Z`);

    if (endDate <= startDate) {
      throw new BadRequestException("End date must be later than start date.");
    }

    const existing = await this.prisma.academic_sessions.findUnique({
      where: { session_name: sessionName },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "An academic session with this name already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const session = await tx.academic_sessions.create({
          data: {
            session_name: sessionName,
            start_date: startDate,
            end_date: endDate,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "ACADEMIC_SESSION_CREATED",
            entity_type: "ACADEMIC_SESSION",
            entity_id: session.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              session_name: session.session_name,
              start_date: dto.start_date,
              end_date: dto.end_date,
              status: session.status,
            },
          },
        });

        return {
          message: "Academic session created successfully.",
          session,
        };
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "An academic session with this name already exists.",
        );
      }

      throw error;
    }
  }

  async updateAcademicSession(
    actorAdminId: string,
    id: string,
    dto: UpdateAcademicSessionDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.academic_sessions.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("Academic session not found.");
    }

    if (existing.status !== "Draft") {
      throw new BadRequestException(
        "Only Draft academic sessions can be edited.",
      );
    }

    const data: {
      session_name?: string;
      start_date?: Date;
      end_date?: Date;
    } = {};

    const changes: Record<string, { from: string; to: string }> = {};

    if (dto.session_name !== undefined) {
      const sessionName = dto.session_name.trim();

      if (sessionName !== existing.session_name) {
        data.session_name = sessionName;
        changes.session_name = {
          from: existing.session_name,
          to: sessionName,
        };
      }
    }

    if (dto.start_date !== undefined) {
      const startDate = new Date(`${dto.start_date}T00:00:00.000Z`);

      if (startDate.getTime() !== existing.start_date.getTime()) {
        data.start_date = startDate;
        changes.start_date = {
          from: existing.start_date.toISOString().slice(0, 10),
          to: dto.start_date,
        };
      }
    }

    if (dto.end_date !== undefined) {
      const endDate = new Date(`${dto.end_date}T00:00:00.000Z`);

      if (endDate.getTime() !== existing.end_date.getTime()) {
        data.end_date = endDate;
        changes.end_date = {
          from: existing.end_date.toISOString().slice(0, 10),
          to: dto.end_date,
        };
      }
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException("No changes were provided.");
    }

    const finalStartDate = data.start_date ?? existing.start_date;
    const finalEndDate = data.end_date ?? existing.end_date;

    if (finalEndDate <= finalStartDate) {
      throw new BadRequestException("End date must be later than start date.");
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const session = await tx.academic_sessions.update({
          where: { id },
          data,
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "ACADEMIC_SESSION_UPDATED",
            entity_type: "ACADEMIC_SESSION",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Academic session updated successfully.",
          session,
        };
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "An academic session with this name already exists.",
        );
      }

      throw error;
    }
  }

  async changeAcademicSessionStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeAcademicSessionStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.academic_sessions.findUnique({
          where: { id },
        });

        if (!existing) {
          throw new NotFoundException("Academic session not found.");
        }

        if (existing.status === "Draft" && dto.status !== "Active") {
          throw new BadRequestException(
            "A Draft academic session can only be activated.",
          );
        }

        if (existing.status === "Active" && dto.status !== "Completed") {
          throw new BadRequestException(
            "An Active academic session can only be completed.",
          );
        }

        if (existing.status === "Completed") {
          throw new BadRequestException(
            "A Completed academic session cannot be reactivated or changed.",
          );
        }

        const updated = await tx.academic_sessions.update({
          where: { id },
          data: { status: dto.status },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action:
              dto.status === "Active"
                ? "ACADEMIC_SESSION_ACTIVATED"
                : "ACADEMIC_SESSION_COMPLETED",
            entity_type: "ACADEMIC_SESSION",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              session_name: existing.session_name,
              previous_status: existing.status,
              new_status: updated.status,
            },
          },
        });

        return {
          message:
            dto.status === "Active"
              ? "Academic session activated successfully."
              : "Academic session completed successfully.",
          session: updated,
        };
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "Another academic session is already Active.",
        );
      }

      throw error;
    }
  }
}
