import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateClassDto } from "./dto/create-class.dto.js";
import { UpdateClassDto } from "./dto/update-class.dto.js";
import { ChangeClassStatusDto } from "./dto/change-class-status.dto.js";
import { ListClassesDto } from "./dto/list-classes.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async listClasses(dto: ListClassesDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.status ? { is_active: dto.status === "Active" } : {}),
      ...(search
        ? {
            OR: [
              {
                class_name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                class_code: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [classes, totalRecords] = await this.prisma.$transaction([
      this.prisma.classes.findMany({
        where,
        ...getPagination(page, limit),
        orderBy: [{ display_order: "asc" }, { class_name: "asc" }],
      }),
      this.prisma.classes.count({ where }),
    ]);

    return {
      classes,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getClassById(id: string) {
    const schoolClass = await this.prisma.classes.findUnique({
      where: { id },
    });

    if (!schoolClass) {
      throw new NotFoundException("Class not found.");
    }

    return schoolClass;
  }

  async createClass(
    actorAdminId: string,
    dto: CreateClassDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const className = dto.class_name.trim();
    const classCode = dto.class_code.trim();

    const existing = await this.prisma.classes.findFirst({
      where: {
        OR: [
          { class_name: { equals: className, mode: "insensitive" } },
          { class_code: classCode },
          { display_order: dto.display_order },
        ],
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "A class with this name, code, or display order already exists.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const schoolClass = await tx.classes.create({
          data: {
            class_name: className,
            class_code: classCode,
            display_order: dto.display_order,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CLASS_CREATED",
            entity_type: "CLASS",
            entity_id: schoolClass.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              class_name: schoolClass.class_name,
              class_code: schoolClass.class_code,
              display_order: schoolClass.display_order,
              is_active: schoolClass.is_active,
            },
          },
        });

        return {
          message: "Class created successfully.",
          schoolClass,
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
          "A class with this name, code, or display order already exists.",
        );
      }

      throw error;
    }
  }

  async updateClass(
    actorAdminId: string,
    id: string,
    dto: UpdateClassDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const existing = await this.prisma.classes.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            students_admitted: true,
            session_class_admission_settings: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException("Class not found.");
    }

    const data: {
      class_name?: string;
      class_code?: string;
      display_order?: number;
    } = {};

    const changes: Record<
      string,
      { from: string | number; to: string | number }
    > = {};

    if (dto.class_name !== undefined) {
      const className = dto.class_name.trim();

      if (className !== existing.class_name) {
        data.class_name = className;
        changes.class_name = {
          from: existing.class_name,
          to: className,
        };
      }
    }

    if (dto.class_code !== undefined) {
      const classCode = dto.class_code.trim();

      if (classCode !== existing.class_code) {
        data.class_code = classCode;
        changes.class_code = {
          from: existing.class_code,
          to: classCode,
        };
      }
    }

    if (dto.display_order !== undefined) {
      if (dto.display_order !== existing.display_order) {
        data.display_order = dto.display_order;
        changes.display_order = {
          from: existing.display_order,
          to: dto.display_order,
        };
      }
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException("No changes were provided.");
    }

    const hasReferences =
      existing._count.students_admitted > 0 ||
      existing._count.session_class_admission_settings > 0;

    if (hasReferences) {
      throw new BadRequestException(
        "This class is already referenced by students or admission settings. Its name, code, and display order cannot be changed.",
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const schoolClass = await tx.classes.update({
          where: { id },
          data,
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CLASS_UPDATED",
            entity_type: "CLASS",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Class updated successfully.",
          schoolClass,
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
          "A class with this name, code, or display order already exists.",
        );
      }

      throw error;
    }
  }

  async changeClassStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeClassStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.classes.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new NotFoundException("Class not found.");
      }

      const newStatus = dto.status === "Active";

      if (existing.is_active === newStatus) {
        throw new BadRequestException(`Class is already ${dto.status}.`);
      }

      const schoolClass = await tx.classes.update({
        where: { id },
        data: { is_active: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus ? "CLASS_ACTIVATED" : "CLASS_DEACTIVATED",
          entity_type: "CLASS",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            class_name: existing.class_name,
            class_code: existing.class_code,
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
          },
        },
      });

      return {
        message: `Class ${newStatus ? "activated" : "deactivated"} successfully.`,
        schoolClass,
      };
    });
  }
}
