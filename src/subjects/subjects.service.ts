import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateSubjectDto } from "./dto/create-subject.dto.js";
import { UpdateSubjectDto } from "./dto/update-subject.dto.js";
import { ChangeSubjectStatusDto } from "./dto/change-subject-status.dto.js";
import { ListSubjectsDto } from "./dto/list-subjects.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSubjects(dto: ListSubjectsDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.status ? { is_active: dto.status === "Active" } : {}),
      ...(search
        ? {
            OR: [
              {
                subject_name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                subject_code: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [subjects, totalRecords] = await this.prisma.$transaction([
      this.prisma.subjects.findMany({
        where,
        ...getPagination(page, limit),
        orderBy: [{ subject_name: "asc" }],
      }),
      this.prisma.subjects.count({ where }),
    ]);

    return {
      subjects,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getSubjectById(id: string) {
    const subject = await this.prisma.subjects.findUnique({
      where: { id },
    });

    if (!subject) {
      throw new NotFoundException("Subject not found.");
    }

    return subject;
  }

  async createSubject(
    actorAdminId: string,
    dto: CreateSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const subjectName = dto.subject_name.trim();
    const subjectCode = dto.subject_code.trim();
    const description = dto.description?.trim() || null;

    const existing = await this.prisma.subjects.findFirst({
      where: {
        OR: [
          {
            subject_name: {
              equals: subjectName,
              mode: "insensitive",
            },
          },
          { subject_code: subjectCode },
        ],
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "A subject with this name or code already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const subject = await tx.subjects.create({
          data: {
            subject_name: subjectName,
            subject_code: subjectCode,
            description,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "SUBJECT_CREATED",
            entity_type: "SUBJECT",
            entity_id: subject.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              subject_name: subject.subject_name,
              subject_code: subject.subject_code,
              description: subject.description,
              is_active: subject.is_active,
            },
          },
        });

        return {
          message: "Subject created successfully.",
          subject,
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
          "A subject with this name or code already exists.",
        );
      }

      throw error;
    }
  }

  async updateSubject(
    actorAdminId: string,
    id: string,
    dto: UpdateSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.subjects.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("Subject not found.");
    }

    const data: {
      subject_name?: string;
      subject_code?: string;
      description?: string | null;
    } = {};

    const changes: Record<string, { from: string | null; to: string | null }> =
      {};

    if (dto.subject_name !== undefined) {
      const subjectName = dto.subject_name.trim();

      if (subjectName !== existing.subject_name) {
        data.subject_name = subjectName;
        changes.subject_name = {
          from: existing.subject_name,
          to: subjectName,
        };
      }
    }

    if (dto.subject_code !== undefined) {
      const subjectCode = dto.subject_code.trim();

      if (subjectCode !== existing.subject_code) {
        data.subject_code = subjectCode;
        changes.subject_code = {
          from: existing.subject_code,
          to: subjectCode,
        };
      }
    }

    if (dto.description !== undefined) {
      const description = dto.description.trim() || null;

      if (description !== existing.description) {
        data.description = description;
        changes.description = {
          from: existing.description,
          to: description,
        };
      }
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException("No changes were provided.");
    }

    const duplicate = await this.prisma.subjects.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(data.subject_name
            ? [
                {
                  subject_name: {
                    equals: data.subject_name,
                    mode: "insensitive" as const,
                  },
                },
              ]
            : []),
          ...(data.subject_code ? [{ subject_code: data.subject_code }] : []),
        ],
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        "A subject with this name or code already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const subject = await tx.subjects.update({
          where: { id },
          data,
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "SUBJECT_UPDATED",
            entity_type: "SUBJECT",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Subject updated successfully.",
          subject,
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
          "A subject with this name or code already exists.",
        );
      }

      throw error;
    }
  }

  async changeSubjectStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeSubjectStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.subjects.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new NotFoundException("Subject not found.");
      }

      const newStatus = dto.status === "Active";

      if (existing.is_active === newStatus) {
        throw new BadRequestException(`Subject is already ${dto.status}.`);
      }

      const subject = await tx.subjects.update({
        where: { id },
        data: { is_active: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus ? "SUBJECT_ACTIVATED" : "SUBJECT_DEACTIVATED",
          entity_type: "SUBJECT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            subject_name: existing.subject_name,
            subject_code: existing.subject_code,
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
          },
        },
      });

      return {
        message: `Subject ${newStatus ? "activated" : "deactivated"} successfully.`,
        subject,
      };
    });
  }
}
