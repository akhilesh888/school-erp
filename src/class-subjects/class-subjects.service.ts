import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";
import { CreateClassSubjectDto } from "./dto/create-class-subject.dto.js";
import { UpdateClassSubjectDto } from "./dto/update-class-subject.dto.js";
import { ChangeClassSubjectStatusDto } from "./dto/change-class-subject-status.dto.js";
import { ListClassSubjectsDto } from "./dto/list-class-subjects.dto.js";

import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class ClassSubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async listClassSubjects(dto: ListClassSubjectsDto) {
    const { page, limit } = dto;
    const search = dto.search?.trim();

    const where = {
      ...(dto.academic_session_id
        ? { academic_session_id: dto.academic_session_id }
        : {}),
      ...(dto.class_id ? { class_id: dto.class_id } : {}),
      ...(dto.subject_id ? { subject_id: dto.subject_id } : {}),
      ...(dto.subject_type ? { subject_type: dto.subject_type } : {}),
      ...(dto.status ? { is_active: dto.status === "Active" } : {}),
      ...(search
        ? {
            OR: [
              {
                subject: {
                  subject_name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                subject: {
                  subject_code: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                school_class: {
                  class_name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                school_class: {
                  class_code: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                academic_session: {
                  session_name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [assignments, totalRecords] = await this.prisma.$transaction([
      this.prisma.class_subjects.findMany({
        where,
        ...getPagination(page, limit),
        include: {
          academic_session: {
            select: { id: true, session_name: true, status: true },
          },
          school_class: {
            select: { id: true, class_name: true, class_code: true },
          },
          subject: {
            select: {
              id: true,
              subject_name: true,
              subject_code: true,
            },
          },
          _count: {
            select: { student_subjects: true },
          },
        },
        orderBy: [
          { academic_session: { start_date: "desc" } },
          { school_class: { display_order: "asc" } },
          { subject: { subject_name: "asc" } },
        ],
      }),
      this.prisma.class_subjects.count({ where }),
    ]);

    return {
      data: assignments,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }
  async getClassSubjectById(id: string) {
    const assignment = await this.prisma.class_subjects.findUnique({
      where: { id },
      include: {
        academic_session: {
          select: { id: true, session_name: true, status: true },
        },
        school_class: {
          select: { id: true, class_name: true, class_code: true },
        },
        subject: {
          select: {
            id: true,
            subject_name: true,
            subject_code: true,
          },
        },
        class_subject_components: {
          orderBy: { display_order: "asc" },
        },
        _count: {
          select: { student_subjects: true },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException("Class subject assignment not found.");
    }

    return assignment;
  }
  async createClassSubject(
    actorAdminId: string,
    dto: CreateClassSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const [session, schoolClass, subject] = await Promise.all([
          tx.academic_sessions.findUnique({
            where: { id: dto.academic_session_id },
          }),
          tx.classes.findUnique({
            where: { id: dto.class_id },
          }),
          tx.subjects.findUnique({
            where: { id: dto.subject_id },
          }),
        ]);

        if (!session) {
          throw new NotFoundException("Academic session not found.");
        }

        if (session.status === "Completed") {
          throw new BadRequestException(
            "Cannot assign subjects to a completed academic session.",
          );
        }

        if (!schoolClass) {
          throw new NotFoundException("Class not found.");
        }

        if (!schoolClass.is_active) {
          throw new BadRequestException(
            "Cannot assign subjects to an inactive class.",
          );
        }

        if (!subject) {
          throw new NotFoundException("Subject not found.");
        }

        if (!subject.is_active) {
          throw new BadRequestException(
            "Cannot assign an inactive subject to a class.",
          );
        }

        const existing = await tx.class_subjects.findFirst({
          where: {
            academic_session_id: dto.academic_session_id,
            class_id: dto.class_id,
            subject_id: dto.subject_id,
          },
        });

        if (existing) {
          throw new ConflictException(
            "This subject is already assigned to the selected class and academic session.",
          );
        }

        const assignment = await tx.class_subjects.create({
          data: {
            academic_session_id: dto.academic_session_id,
            class_id: dto.class_id,
            subject_id: dto.subject_id,
            subject_type: dto.subject_type,
          },
        });

        let automaticAssignments = 0;

        if (dto.subject_type === "Compulsory") {
          const result = await tx.student_subjects.createMany({
            data: (
              await tx.student_enrollments.findMany({
                where: {
                  academic_session_id: dto.academic_session_id,
                  class_id: dto.class_id,
                },
                select: { id: true },
              })
            ).map((enrollment) => ({
              student_enrollment_id: enrollment.id,
              class_subject_id: assignment.id,
              subject_type: "Compulsory",
              assignment_source: "Automatic",
            })),
            skipDuplicates: true,
          });

          automaticAssignments = result.count;
        }

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "CLASS_SUBJECT_CREATED",
            entity_type: "CLASS_SUBJECT",
            entity_id: assignment.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              academic_session_id: dto.academic_session_id,
              class_id: dto.class_id,
              subject_id: dto.subject_id,
              subject_type: dto.subject_type,
              automatic_student_assignments: automaticAssignments,
            },
          },
        });

        return {
          ...assignment,
          automatic_student_assignments: automaticAssignments,
        };
      });
    } catch (error) {
      if (
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "This subject is already assigned to the selected class and academic session.",
        );
      }

      throw error;
    }
  }
  async updateClassSubject(
    actorAdminId: string,
    id: string,
    dto: UpdateClassSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.class_subjects.findUnique({
        where: { id },
        include: {
          academic_session: true,
        },
      });

      if (!existing) {
        throw new NotFoundException("Class subject assignment not found.");
      }

      if (existing.academic_session.status === "Completed") {
        throw new BadRequestException(
          "Cannot update a subject assignment in a completed academic session.",
        );
      }

      const assignment = await tx.class_subjects.update({
        where: { id },
        data: {
          subject_type: dto.subject_type,
        },
      });

      let automaticAssignments = 0;

      if (dto.subject_type === "Compulsory") {
        const enrollments = await tx.student_enrollments.findMany({
          where: {
            academic_session_id: existing.academic_session_id,
            class_id: existing.class_id,
          },
          select: { id: true },
        });

        const result = await tx.student_subjects.createMany({
          data: enrollments.map((enrollment) => ({
            student_enrollment_id: enrollment.id,
            class_subject_id: id,
            subject_type: "Compulsory",
            assignment_source: "Automatic",
          })),
          skipDuplicates: true,
        });

        automaticAssignments = result.count;
      }

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "CLASS_SUBJECT_UPDATED",
          entity_type: "CLASS_SUBJECT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            previous_subject_type: existing.subject_type,
            new_subject_type: dto.subject_type,
            automatic_student_assignments: automaticAssignments,
          },
        },
      });

      return {
        ...assignment,
        automatic_student_assignments: automaticAssignments,
      };
    });
  }

  async changeClassSubjectStatus(
    actorAdminId: string,
    id: string,
    dto: ChangeClassSubjectStatusDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.class_subjects.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new NotFoundException("Class subject assignment not found.");
      }

      const newStatus = dto.status === "Active";

      const assignment = await tx.class_subjects.update({
        where: { id },
        data: { is_active: newStatus },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: newStatus
            ? "CLASS_SUBJECT_ACTIVATED"
            : "CLASS_SUBJECT_DEACTIVATED",
          entity_type: "CLASS_SUBJECT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            previous_status: existing.is_active ? "Active" : "Inactive",
            new_status: dto.status,
            existing_student_assignments_preserved: true,
          },
        },
      });

      return assignment;
    });
  }
}
