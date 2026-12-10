import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateSectionDto } from "./dto/create-section.dto.js";
import { UpdateSectionDto } from "./dto/update-section.dto.js";
import { ChangeSectionStatusDto } from "./dto/change-section-status.dto.js";
import { ListSectionsDto } from "./dto/list-sections.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class SectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSections(dto: ListSectionsDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.academic_session_id
        ? { academic_session_id: dto.academic_session_id }
        : {}),
      ...(dto.class_id ? { class_id: dto.class_id } : {}),
      ...(dto.status ? { is_active: dto.status === "Active" } : {}),
      ...(search
        ? {
            section_name: {
              contains: search,
              mode: "insensitive" as const,
            },
          }
        : {}),
    };

    const [sections, totalRecords] = await this.prisma.$transaction([
      this.prisma.sections.findMany({
        where,
        ...getPagination(page, limit),
        include: {
          academic_session: {
            select: {
              id: true,
              session_name: true,
              status: true,
            },
          },
          school_class: {
            select: {
              id: true,
              class_name: true,
              class_code: true,
            },
          },
        },
        orderBy: [
          { academic_session_id: "asc" },
          { class_id: "asc" },
          { display_order: "asc" },
        ],
      }),
      this.prisma.sections.count({ where }),
    ]);

    return {
      sections,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async getSectionById(id: string) {
    const section = await this.prisma.sections.findUnique({
      where: { id },
      include: {
        academic_session: true,
        school_class: true,
      },
    });

    if (!section) {
      throw new NotFoundException("Section not found.");
    }

    return section;
  }

  async createSection(
    actorAdminId: string,
    dto: CreateSectionDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const sectionName = dto.section_name.trim();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const session = await tx.academic_sessions.findUnique({
          where: { id: dto.academic_session_id },
        });

        if (!session) {
          throw new NotFoundException("Academic session not found.");
        }

        if (session.status === "Completed") {
          throw new BadRequestException(
            "Sections cannot be created in a Completed academic session.",
          );
        }

        const schoolClass = await tx.classes.findUnique({
          where: { id: dto.class_id },
        });

        if (!schoolClass) {
          throw new NotFoundException("Class not found.");
        }

        if (!schoolClass.is_active) {
          throw new BadRequestException(
            "Sections cannot be created for an inactive class.",
          );
        }

        const section = await tx.sections.create({
          data: {
            academic_session_id: dto.academic_session_id,
            class_id: dto.class_id,
            section_name: sectionName,
            display_order: dto.display_order,
            capacity: dto.capacity ?? 50,
          },
          include: {
            academic_session: {
              select: { session_name: true, status: true },
            },
            school_class: {
              select: { class_name: true, class_code: true },
            },
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "SECTION_CREATED",
            entity_type: "SECTION",
            entity_id: section.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              section_name: section.section_name,
              academic_session: session.session_name,
              class_name: schoolClass.class_name,
              display_order: section.display_order,
              capacity: section.capacity,
              is_active: section.is_active,
            },
          },
        });

        return {
          message: "Section created successfully.",
          section,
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
          "A section with this name or display order already exists for this class and academic session.",
        );
      }

      throw error;
    }
  }

  async updateSection(
    actorAdminId: string,
    id: string,
    dto: UpdateSectionDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Lock this section while checking and updating its capacity.
        await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM sections
        WHERE id = ${id}::uuid
        FOR UPDATE
      `;

        const existing = await tx.sections.findUnique({
          where: { id },
          include: {
            academic_session: true,
          },
        });

        if (!existing) {
          throw new NotFoundException("Section not found.");
        }

        if (existing.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Sections in a Completed academic session cannot be edited.",
          );
        }

        const data: {
          section_name?: string;
          display_order?: number;
          capacity?: number;
        } = {};

        const changes: Record<
          string,
          { from: string | number; to: string | number }
        > = {};

        if (dto.section_name !== undefined) {
          const sectionName = dto.section_name.trim();

          if (sectionName !== existing.section_name) {
            data.section_name = sectionName;
            changes.section_name = {
              from: existing.section_name,
              to: sectionName,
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

        if (dto.capacity !== undefined) {
          if (dto.capacity !== existing.capacity) {
            const enrollmentStats = await tx.student_enrollments.aggregate({
              where: { section_id: id },
              _max: { roll_number: true },
            });

            const highestAssignedRollNumber =
              enrollmentStats._max.roll_number ?? 0;

            if (dto.capacity < highestAssignedRollNumber) {
              throw new BadRequestException(
                `Capacity cannot be lower than the highest assigned roll number (${highestAssignedRollNumber}).`,
              );
            }

            data.capacity = dto.capacity;
            changes.capacity = {
              from: existing.capacity,
              to: dto.capacity,
            };
          }
        }

        if (Object.keys(data).length === 0) {
          throw new BadRequestException("No changes were provided.");
        }

        const section = await tx.sections.update({
          where: { id },
          data,
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "SECTION_UPDATED",
            entity_type: "SECTION",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Section updated successfully.",
          section,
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
          "A section with this name or display order already exists for this class and academic session.",
        );
      }

      throw error;
    }
  }

  async changeSectionStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeSectionStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.sections.findUnique({
        where: { id },
        include: {
          academic_session: true,
        },
      });

      if (!existing) {
        throw new NotFoundException("Section not found.");
      }

      const newStatus = dto.status === "Active";

      if (existing.is_active === newStatus) {
        throw new BadRequestException(`Section is already ${dto.status}.`);
      }

      if (newStatus && existing.academic_session.status === "Completed") {
        throw new BadRequestException(
          "A section in a Completed academic session cannot be activated.",
        );
      }

      const section = await tx.sections.update({
        where: { id },
        data: { is_active: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus ? "SECTION_ACTIVATED" : "SECTION_DEACTIVATED",
          entity_type: "SECTION",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            section_name: existing.section_name,
            academic_session: existing.academic_session.session_name,
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
          },
        },
      });

      return {
        message: `Section ${newStatus ? "activated" : "deactivated"} successfully.`,
        section,
      };
    });
  }
}
