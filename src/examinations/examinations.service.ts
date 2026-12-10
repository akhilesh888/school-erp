import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateExaminationDto } from "./dto/create-examination.dto.js";
import { UpdateExaminationDto } from "./dto/update-examination.dto.js";
import { ChangeExaminationStatusDto } from "./dto/change-examination-status.dto.js";
import { ListExaminationsDto } from "./dto/list-examinations.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class ExaminationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listExaminations(dto: ListExaminationsDto) {
    const {
      page,
      limit,
      academic_session_id,
      examination_type_id,
      status,
      search,
    } = dto;

    const where = {
      ...(academic_session_id ? { academic_session_id } : {}),
      ...(examination_type_id ? { examination_type_id } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            examination_name: {
              contains: search,
              mode: "insensitive" as const,
            },
          }
        : {}),
    };

    const [examinations, totalRecords] = await this.prisma.$transaction([
      this.prisma.examinations.findMany({
        where,
        include: {
          academic_session: true,
          examination_type: true,
        },
        ...getPagination(page, limit),
        orderBy: { start_date: "desc" },
      }),
      this.prisma.examinations.count({ where }),
    ]);

    return {
      examinations,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getExaminationById(id: string) {
    const examination = await this.prisma.examinations.findUnique({
      where: { id },
      include: {
        academic_session: true,
        examination_type: true,
        examination_classes: {
          include: {
            school_class: true,
          },
        },
      },
    });

    if (!examination) {
      throw new NotFoundException("Examination not found.");
    }

    return examination;
  }

  async createExamination(
    actorAdminId: string,
    dto: CreateExaminationDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const examinationName = dto.examination_name.trim();
    const startDate = new Date(`${dto.start_date}T00:00:00.000Z`);
    const endDate = new Date(`${dto.end_date}T00:00:00.000Z`);

    if (endDate < startDate) {
      throw new BadRequestException(
        "End date cannot be earlier than start date.",
      );
    }

    const session = await this.prisma.academic_sessions.findUnique({
      where: { id: dto.academic_session_id },
    });

    if (!session) {
      throw new NotFoundException("Academic session not found.");
    }

    if (session.status === "Completed") {
      throw new BadRequestException(
        "Cannot create an examination in a completed academic session.",
      );
    }

    if (startDate < session.start_date || endDate > session.end_date) {
      throw new BadRequestException(
        "Examination dates must fall within the academic session date range.",
      );
    }

    const examinationType = await this.prisma.examination_types.findUnique({
      where: { id: dto.examination_type_id },
    });

    if (!examinationType) {
      throw new NotFoundException("Examination type not found.");
    }

    if (!examinationType.is_active) {
      throw new BadRequestException(
        "Inactive examination types cannot be selected.",
      );
    }

    const existing = await this.prisma.examinations.findFirst({
      where: {
        academic_session_id: dto.academic_session_id,
        examination_name: {
          equals: examinationName,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "An examination with this name already exists in this academic session.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const examination = await tx.examinations.create({
          data: {
            academic_session_id: dto.academic_session_id,
            examination_type_id: dto.examination_type_id,
            examination_name: examinationName,
            start_date: startDate,
            end_date: endDate,
            instructions: dto.instructions?.trim() || null,
            status: "Draft",
          },
          include: {
            academic_session: true,
            examination_type: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_CREATED",
            entity_type: "EXAMINATION",
            entity_id: examination.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              examination_name: examination.examination_name,
              academic_session_id: examination.academic_session_id,
              examination_type_id: examination.examination_type_id,
              start_date: dto.start_date,
              end_date: dto.end_date,
              status: examination.status,
            },
          },
        });

        return {
          message: "Examination created successfully.",
          examination,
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
          "An examination with this name already exists in this academic session.",
        );
      }

      throw error;
    }
  }

  async updateExamination(
    id: string,
    actorAdminId: string,
    dto: UpdateExaminationDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.examinations.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("Examination not found.");
    }

    if (["Completed", "Cancelled"].includes(existing.status)) {
      throw new BadRequestException(
        "Completed or cancelled examinations cannot be edited.",
      );
    }

    const examinationName =
      dto.examination_name?.trim() ?? existing.examination_name;

    const startDate = dto.start_date
      ? new Date(`${dto.start_date}T00:00:00.000Z`)
      : existing.start_date;

    const endDate = dto.end_date
      ? new Date(`${dto.end_date}T00:00:00.000Z`)
      : existing.end_date;

    if (endDate < startDate) {
      throw new BadRequestException(
        "End date cannot be earlier than start date.",
      );
    }

    const session = await this.prisma.academic_sessions.findUnique({
      where: { id: existing.academic_session_id },
    });

    if (!session) {
      throw new NotFoundException("Academic session not found.");
    }

    if (startDate < session.start_date || endDate > session.end_date) {
      throw new BadRequestException(
        "Examination dates must fall within the academic session date range.",
      );
    }

    const duplicate = await this.prisma.examinations.findFirst({
      where: {
        id: { not: id },
        academic_session_id: existing.academic_session_id,
        examination_name: {
          equals: examinationName,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        "An examination with this name already exists in this academic session.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const examination = await tx.examinations.update({
          where: { id },
          data: {
            examination_name: examinationName,
            start_date: startDate,
            end_date: endDate,
            ...(dto.instructions !== undefined && {
              instructions: dto.instructions?.trim() || null,
            }),
          },
          include: {
            academic_session: true,
            examination_type: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_UPDATED",
            entity_type: "EXAMINATION",
            entity_id: examination.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              previous: {
                examination_name: existing.examination_name,
                start_date: existing.start_date.toISOString().slice(0, 10),
                end_date: existing.end_date.toISOString().slice(0, 10),
              },
              updated: {
                examination_name: examination.examination_name,
                start_date:
                  dto.start_date ??
                  existing.start_date.toISOString().slice(0, 10),
                end_date:
                  dto.end_date ?? existing.end_date.toISOString().slice(0, 10),
              },
            },
          },
        });

        return {
          message: "Examination updated successfully.",
          examination,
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
          "An examination with this name already exists in this academic session.",
        );
      }

      throw error;
    }
  }

  async changeExaminationStatus(
    id: string,
    actorAdminId: string,
    isSuperAdmin: boolean,
    dto: ChangeExaminationStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.examinations.findUnique({
      where: { id },
      include: {
        examination_classes: {
          include: {
            examination_subjects: {
              include: {
                examination_components: {
                  include: {
                    examination_timetable: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException("Examination not found.");
    }

    const currentStatus = existing.status;
    const newStatus = dto.status;
    const reason = dto.reason?.trim();

    if (currentStatus === newStatus) {
      throw new BadRequestException("Examination already has this status.");
    }

    if (currentStatus === "Completed") {
      throw new BadRequestException(
        "A completed examination cannot be changed.",
      );
    }

    const requiresReason =
      newStatus === "Cancelled" ||
      (currentStatus === "Scheduled" && newStatus === "Draft") ||
      (currentStatus === "Cancelled" && newStatus === "Draft");

    if (requiresReason && !reason) {
      throw new BadRequestException(
        "A reason is required for this status change.",
      );
    }

    if (
      (currentStatus === "Scheduled" || currentStatus === "Cancelled") &&
      newStatus === "Draft" &&
      !isSuperAdmin
    ) {
      throw new BadRequestException(
        "Only Super Admin can return this examination to Draft.",
      );
    }

    const allowedTransitions: Record<string, string[]> = {
      Draft: ["Scheduled", "Cancelled"],
      Scheduled: ["Draft", "Completed", "Cancelled"],
      Cancelled: ["Draft"],
    };

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot change examination status from ${currentStatus} to ${newStatus}.`,
      );
    }

    if (newStatus === "Scheduled") {
      const classes = existing.examination_classes;

      const isConfigurationComplete =
        classes.length > 0 &&
        classes.every(
          (examClass) =>
            examClass.examination_subjects.length > 0 &&
            examClass.examination_subjects.every(
              (examSubject) =>
                examSubject.examination_components.length > 0 &&
                examSubject.examination_components.every(
                  (component) => component.examination_timetable !== null,
                ),
            ),
        );

      if (!isConfigurationComplete) {
        throw new BadRequestException(
          "Cannot schedule this examination until at least one class, subject, component, and timetable entry are configured for every participating class and subject.",
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const examination = await tx.examinations.update({
        where: { id },
        data: { status: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_STATUS_CHANGED",
          entity_type: "EXAMINATION",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            previous_status: currentStatus,
            new_status: newStatus,
            reason: reason ?? null,
          },
        },
      });

      return {
        message: "Examination status changed successfully.",
        examination,
      };
    });
  }
}
