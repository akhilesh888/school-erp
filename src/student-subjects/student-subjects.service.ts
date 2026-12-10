import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";
import { ListStudentSubjectsDto } from "./dto/list-student-subjects.dto.js";
import { CreateStudentSubjectDto } from "./dto/create-student-subject.dto.js";

import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class StudentSubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async listStudentSubjects(dto: ListStudentSubjectsDto) {
    const { page = 1, limit = 20 } = dto;

    const where = {
      student_enrollment_id: dto.student_enrollment_id,
      ...(dto.subject_type ? { subject_type: dto.subject_type } : {}),
    };

    const enrollment = await this.prisma.student_enrollments.findUnique({
      where: { id: dto.student_enrollment_id },
      select: { id: true },
    });

    if (!enrollment) {
      throw new NotFoundException("Student enrollment not found");
    }

    const [records, totalRecords] = await this.prisma.$transaction([
      this.prisma.student_subjects.findMany({
        where,
        ...getPagination(page, limit),
        orderBy: { assigned_at: "asc" },
        include: {
          class_subject: {
            include: {
              subject: {
                select: {
                  id: true,
                  subject_code: true,
                  subject_name: true,
                },
              },
              school_class: {
                select: {
                  id: true,
                  class_code: true,
                  class_name: true,
                },
              },
              academic_session: true,
            },
          },
        },
      }),
      this.prisma.student_subjects.count({ where }),
    ]);

    return {
      data: records,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async assignStudentSubject(
    actorAdminId: string,
    dto: CreateStudentSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const enrollment = await tx.student_enrollments.findUnique({
          where: { id: dto.student_enrollment_id },
          select: {
            id: true,
            academic_session_id: true,
            class_id: true,
            academic_session: {
              select: { status: true },
            },
          },
        });

        if (!enrollment) {
          throw new NotFoundException("Student enrollment not found");
        }

        if (enrollment.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Subjects cannot be assigned to a completed academic session",
          );
        }

        const classSubject = await tx.class_subjects.findUnique({
          where: { id: dto.class_subject_id },
          include: {
            subject: {
              select: {
                id: true,
                subject_name: true,
                is_active: true,
              },
            },
          },
        });

        if (!classSubject) {
          throw new NotFoundException("Class subject not found");
        }

        if (!classSubject.is_active || !classSubject.subject.is_active) {
          throw new BadRequestException(
            "Only active class subjects can be assigned",
          );
        }

        if (
          classSubject.academic_session_id !== enrollment.academic_session_id ||
          classSubject.class_id !== enrollment.class_id
        ) {
          throw new BadRequestException(
            "Subject does not belong to the student's enrolled class and session",
          );
        }

        if (
          classSubject.subject_type !== "Optional" &&
          classSubject.subject_type !== "Extra"
        ) {
          throw new BadRequestException(
            "Only Optional and Extra subjects can be manually assigned",
          );
        }

        const existing = await tx.student_subjects.findUnique({
          where: {
            student_enrollment_id_class_subject_id: {
              student_enrollment_id: dto.student_enrollment_id,
              class_subject_id: dto.class_subject_id,
            },
          },
        });

        if (existing) {
          throw new ConflictException(
            "This subject is already assigned to the student",
          );
        }

        const assignment = await tx.student_subjects.create({
          data: {
            student_enrollment_id: dto.student_enrollment_id,
            class_subject_id: dto.class_subject_id,
            subject_type: classSubject.subject_type,
            assignment_source: "Manual",
          },
          include: {
            class_subject: {
              include: {
                subject: true,
              },
            },
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "STUDENT_SUBJECT_ASSIGNED",
            entity_type: "STUDENT_SUBJECT",
            entity_id: assignment.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              student_enrollment_id: dto.student_enrollment_id,
              class_subject_id: dto.class_subject_id,
              subject_type: classSubject.subject_type,
              assignment_source: "Manual",
            },
          },
        });

        return assignment;
      });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "P2002") {
        throw new ConflictException(
          "This subject is already assigned to the student",
        );
      }

      throw error;
    }
  }

  async removeStudentSubject(
    actorAdminId: string,
    id: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.student_subjects.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new NotFoundException("Student subject assignment not found");
      }

      if (
        existing.assignment_source !== "Manual" ||
        (existing.subject_type !== "Optional" &&
          existing.subject_type !== "Extra")
      ) {
        throw new BadRequestException(
          "Compulsory or automatically assigned subjects cannot be removed",
        );
      }

      await tx.student_subjects.delete({
        where: { id },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "STUDENT_SUBJECT_REMOVED",
          entity_type: "STUDENT_SUBJECT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            student_enrollment_id: existing.student_enrollment_id,
            class_subject_id: existing.class_subject_id,
            subject_type: existing.subject_type,
            assignment_source: existing.assignment_source,
          },
        },
      });

      return {
        message: "Student subject assignment removed successfully",
      };
    });
  }
}
