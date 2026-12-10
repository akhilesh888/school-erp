import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";

import { CreateClassSubjectComponentDto } from "./dto/create-class-subject-component.dto.js";
import { UpdateClassSubjectComponentDto } from "./dto/update-class-subject-component.dto.js";
import { ChangeClassSubjectComponentStatusDto } from "./dto/change-class-subject-component-status.dto.js";
import { ListClassSubjectComponentsDto } from "./dto/list-class-subject-components.dto.js";

import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class ClassSubjectComponentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listClassSubjectComponents(dto: ListClassSubjectComponentsDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.class_subject_id && {
        class_subject_id: dto.class_subject_id,
      }),

      ...(dto.status && {
        is_active: dto.status === "Active",
      }),

      ...((dto.academic_session_id || dto.class_id || dto.subject_id) && {
        class_subject: {
          ...(dto.academic_session_id && {
            academic_session_id: dto.academic_session_id,
          }),
          ...(dto.class_id && {
            class_id: dto.class_id,
          }),
          ...(dto.subject_id && {
            subject_id: dto.subject_id,
          }),
        },
      }),

      ...(search && {
        component_name: {
          contains: search,
          mode: "insensitive" as const,
        },
      }),
    };

    const [components, totalRecords] = await this.prisma.$transaction([
      this.prisma.class_subject_components.findMany({
        where,
        skip: getPagination(page, limit).skip,
        take: getPagination(page, limit).take,
        orderBy: [{ class_subject_id: "asc" }, { display_order: "asc" }],
        include: {
          class_subject: {
            include: {
              academic_session: true,
              school_class: true,
              subject: true,
            },
          },
        },
      }),

      this.prisma.class_subject_components.count({ where }),
    ]);

    return {
      data: components,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getClassSubjectComponentById(id: string) {
    const component = await this.prisma.class_subject_components.findUnique({
      where: { id },
      include: {
        class_subject: {
          include: {
            academic_session: true,
            school_class: true,
            subject: true,
          },
        },
      },
    });

    if (!component) {
      throw new NotFoundException("Class subject component not found");
    }

    return component;
  }

  async createClassSubjectComponent(
    actorAdminId: string,
    dto: CreateClassSubjectComponentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const classSubject = await tx.class_subjects.findUnique({
          where: { id: dto.class_subject_id },
          include: {
            academic_session: true,
          },
        });

        if (!classSubject) {
          throw new NotFoundException("Class subject assignment not found.");
        }

        if (classSubject.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Cannot add components to a completed academic session.",
          );
        }

        if (!classSubject.is_active) {
          throw new BadRequestException(
            "Cannot add components to an inactive class subject.",
          );
        }

        if (
          dto.passing_marks !== undefined &&
          dto.passing_marks > dto.maximum_marks
        ) {
          throw new BadRequestException(
            "Passing marks cannot exceed maximum marks.",
          );
        }

        const existingName = await tx.class_subject_components.findFirst({
          where: {
            class_subject_id: dto.class_subject_id,
            component_name: dto.component_name,
          },
        });

        if (existingName) {
          throw new ConflictException(
            "A component with this name already exists for this class subject.",
          );
        }

        const existingOrder = await tx.class_subject_components.findFirst({
          where: {
            class_subject_id: dto.class_subject_id,
            display_order: dto.display_order ?? 1,
          },
        });

        if (existingOrder) {
          throw new ConflictException(
            "This display order is already used for this class subject.",
          );
        }

        const component = await tx.class_subject_components.create({
          data: {
            class_subject_id: dto.class_subject_id,
            component_name: dto.component_name,
            maximum_marks: dto.maximum_marks,
            passing_marks: dto.passing_marks,
            display_order: dto.display_order ?? 1,
          },
          include: {
            class_subject: {
              include: {
                academic_session: true,
                school_class: true,
                subject: true,
              },
            },
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CLASS_SUBJECT_COMPONENT_CREATED",
            entity_type: "CLASS_SUBJECT_COMPONENT",
            entity_id: component.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              class_subject_id: dto.class_subject_id,
              component_name: dto.component_name,
              maximum_marks: dto.maximum_marks,
              passing_marks: dto.passing_marks ?? null,
              display_order: dto.display_order ?? 1,
            },
          },
        });

        return component;
      });
    } catch (error) {
      if (
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "A component with this name or display order already exists.",
        );
      }

      throw error;
    }
  }

  async updateClassSubjectComponent(
    actorAdminId: string,
    id: string,
    dto: UpdateClassSubjectComponentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException(
        "At least one field must be provided for update.",
      );
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.class_subject_components.findUnique({
          where: { id },
          include: {
            class_subject: {
              include: {
                academic_session: true,
              },
            },
          },
        });

        if (!existing) {
          throw new NotFoundException("Class subject component not found.");
        }

        if (existing.class_subject.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Cannot update components in a completed academic session.",
          );
        }

        const maximumMarks =
          dto.maximum_marks ?? Number(existing.maximum_marks);

        const passingMarks =
          dto.passing_marks !== undefined
            ? dto.passing_marks
            : existing.passing_marks === null
              ? null
              : Number(existing.passing_marks);

        if (passingMarks !== null && passingMarks > maximumMarks) {
          throw new BadRequestException(
            "Passing marks cannot exceed maximum marks.",
          );
        }

        if (
          dto.component_name !== undefined &&
          dto.component_name !== existing.component_name
        ) {
          const duplicateName = await tx.class_subject_components.findFirst({
            where: {
              class_subject_id: existing.class_subject_id,
              component_name: dto.component_name,
              NOT: { id },
            },
          });

          if (duplicateName) {
            throw new ConflictException(
              "A component with this name already exists for this class subject.",
            );
          }
        }

        if (
          dto.display_order !== undefined &&
          dto.display_order !== existing.display_order
        ) {
          const duplicateOrder = await tx.class_subject_components.findFirst({
            where: {
              class_subject_id: existing.class_subject_id,
              display_order: dto.display_order,
              NOT: { id },
            },
          });

          if (duplicateOrder) {
            throw new ConflictException(
              "This display order is already used for this class subject.",
            );
          }
        }

        const updated = await tx.class_subject_components.update({
          where: { id },
          data: {
            ...(dto.component_name !== undefined && {
              component_name: dto.component_name,
            }),
            ...(dto.maximum_marks !== undefined && {
              maximum_marks: dto.maximum_marks,
            }),
            ...(dto.passing_marks !== undefined && {
              passing_marks: dto.passing_marks,
            }),
            ...(dto.display_order !== undefined && {
              display_order: dto.display_order,
            }),
          },
          include: {
            class_subject: {
              include: {
                academic_session: true,
                school_class: true,
                subject: true,
              },
            },
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CLASS_SUBJECT_COMPONENT_UPDATED",
            entity_type: "CLASS_SUBJECT_COMPONENT",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              before: {
                component_name: existing.component_name,
                maximum_marks: Number(existing.maximum_marks),
                passing_marks:
                  existing.passing_marks === null
                    ? null
                    : Number(existing.passing_marks),
                display_order: existing.display_order,
              },
              after: {
                component_name: updated.component_name,
                maximum_marks: Number(updated.maximum_marks),
                passing_marks:
                  updated.passing_marks === null
                    ? null
                    : Number(updated.passing_marks),
                display_order: updated.display_order,
              },
            },
          },
        });

        return updated;
      });
    } catch (error) {
      if (
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "A component with this name or display order already exists.",
        );
      }

      throw error;
    }
  }

  async changeClassSubjectComponentStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeClassSubjectComponentStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return await this.prisma.$transaction(async (tx) => {
      const existing = await tx.class_subject_components.findUnique({
        where: { id },
        include: {
          class_subject: {
            include: {
              academic_session: true,
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException("Class subject component not found.");
      }
      if (existing.class_subject.academic_session.status === "Completed") {
        throw new BadRequestException(
          "Cannot change component status because the academic session is completed.",
        );
      }
      const newStatus = dto.status === "Active";

      if (existing.is_active === newStatus) {
        throw new BadRequestException(
          `Class subject component is already ${dto.status.toLowerCase()}.`,
        );
      }

      const updated = await tx.class_subject_components.update({
        where: { id },
        data: { is_active: newStatus },
        include: {
          class_subject: {
            include: {
              academic_session: true,
              school_class: true,
              subject: true,
            },
          },
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus
            ? "CLASS_SUBJECT_COMPONENT_ACTIVATED"
            : "CLASS_SUBJECT_COMPONENT_DEACTIVATED",
          entity_type: "CLASS_SUBJECT_COMPONENT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            component_name: existing.component_name,
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
          },
        },
      });

      return updated;
    });
  }
}
