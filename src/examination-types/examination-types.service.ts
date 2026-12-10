import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateExaminationTypeDto } from "./dto/create-examination-type.dto.js";
import { UpdateExaminationTypeDto } from "./dto/update-examination-type.dto.js";
import { ChangeExaminationTypeStatusDto } from "./dto/change-examination-type-status.dto.js";
import { ListExaminationTypesDto } from "./dto/list-examination-types.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class ExaminationTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async listExaminationTypes(dto: ListExaminationTypesDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.status ? { is_active: dto.status === "Active" } : {}),
      ...(search
        ? {
            OR: [
              {
                type_name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                type_code: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [examinationTypes, totalRecords] = await this.prisma.$transaction([
      this.prisma.examination_types.findMany({
        where,
        ...getPagination(page, limit),
        orderBy: [{ type_name: "asc" }],
      }),
      this.prisma.examination_types.count({ where }),
    ]);

    return {
      examination_types: examinationTypes,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getExaminationTypeById(id: string) {
    const examinationType = await this.prisma.examination_types.findUnique({
      where: { id },
    });

    if (!examinationType) {
      throw new NotFoundException("Examination type not found.");
    }

    return examinationType;
  }

  async createExaminationType(
    actorAdminId: string,
    dto: CreateExaminationTypeDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const typeName = dto.type_name.trim();
    const typeCode = dto.type_code.trim().toUpperCase();
    const description = dto.description?.trim() || null;

    const duplicate = await this.prisma.examination_types.findFirst({
      where: {
        OR: [
          {
            type_name: {
              equals: typeName,
              mode: "insensitive",
            },
          },
          { type_code: typeCode },
        ],
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        "An examination type with this name or code already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const examinationType = await tx.examination_types.create({
          data: {
            type_name: typeName,
            type_code: typeCode,
            description,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_TYPE_CREATED",
            entity_type: "EXAMINATION_TYPE",
            entity_id: examinationType.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              type_name: examinationType.type_name,
              type_code: examinationType.type_code,
              description: examinationType.description,
              is_active: examinationType.is_active,
            },
          },
        });

        return {
          message: "Examination type created successfully.",
          examination_type: examinationType,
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
          "An examination type with this name or code already exists.",
        );
      }

      throw error;
    }
  }

  async updateExaminationType(
    actorAdminId: string,
    id: string,
    dto: UpdateExaminationTypeDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.examination_types.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("Examination type not found.");
    }

    const data: {
      type_name?: string;
      type_code?: string;
      description?: string | null;
    } = {};

    const changes: Record<string, { from: string | null; to: string | null }> =
      {};

    if (dto.type_name !== undefined) {
      const typeName = dto.type_name.trim();

      if (typeName !== existing.type_name) {
        data.type_name = typeName;
        changes.type_name = {
          from: existing.type_name,
          to: typeName,
        };
      }
    }

    if (dto.type_code !== undefined) {
      const typeCode = dto.type_code.trim().toUpperCase();

      if (typeCode !== existing.type_code) {
        data.type_code = typeCode;
        changes.type_code = {
          from: existing.type_code,
          to: typeCode,
        };
      }
    }

    if (dto.description !== undefined) {
      const description = dto.description?.trim() || null;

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

    const duplicate = await this.prisma.examination_types.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(data.type_name
            ? [
                {
                  type_name: {
                    equals: data.type_name,
                    mode: "insensitive" as const,
                  },
                },
              ]
            : []),
          ...(data.type_code ? [{ type_code: data.type_code }] : []),
        ],
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        "An examination type with this name or code already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const examinationType = await tx.examination_types.update({
          where: { id },
          data,
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_TYPE_UPDATED",
            entity_type: "EXAMINATION_TYPE",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Examination type updated successfully.",
          examination_type: examinationType,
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
          "An examination type with this name or code already exists.",
        );
      }

      throw error;
    }
  }

  async changeExaminationTypeStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeExaminationTypeStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.examination_types.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new NotFoundException("Examination type not found.");
      }

      const newStatus = dto.status === "Active";

      if (existing.is_active === newStatus) {
        throw new BadRequestException(
          `Examination type is already ${dto.status}.`,
        );
      }

      const examinationType = await tx.examination_types.update({
        where: { id },
        data: { is_active: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus
            ? "EXAMINATION_TYPE_ACTIVATED"
            : "EXAMINATION_TYPE_DEACTIVATED",
          entity_type: "EXAMINATION_TYPE",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            type_name: existing.type_name,
            type_code: existing.type_code,
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
          },
        },
      });

      return {
        message: `Examination type ${newStatus ? "activated" : "deactivated"} successfully.`,
        examination_type: examinationType,
      };
    });
  }
}
