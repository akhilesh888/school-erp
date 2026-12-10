import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AddExaminationSubjectDto } from "./dto/add-examination-subject.dto.js";

@Injectable()
export class ExaminationSubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async listExaminationSubjects(
    examinationId: string,
    examinationClassId: string,
  ) {
    await this.getExaminationClass(examinationId, examinationClassId);

    return this.prisma.examination_subjects.findMany({
      where: { examination_class_id: examinationClassId },
      include: {
        class_subject: {
          include: {
            subject: true,
          },
        },
      },
      orderBy: { created_at: "asc" },
    });
  }

  async getExaminationSubjectById(
    examinationId: string,
    examinationClassId: string,
    id: string,
  ) {
    await this.getExaminationClass(examinationId, examinationClassId);

    const subject = await this.prisma.examination_subjects.findFirst({
      where: {
        id,
        examination_class_id: examinationClassId,
      },
      include: {
        class_subject: {
          include: { subject: true },
        },
        examination_components: true,
      },
    });

    if (!subject) {
      throw new NotFoundException("Examination subject not found.");
    }

    return subject;
  }

  private async getExaminationClass(
    examinationId: string,
    examinationClassId: string,
  ) {
    const examinationClass = await this.prisma.examination_classes.findFirst({
      where: {
        id: examinationClassId,
        examination_id: examinationId,
      },
      include: {
        examination: true,
      },
    });

    if (!examinationClass) {
      throw new NotFoundException("Examination class configuration not found.");
    }

    return examinationClass;
  }

  async addExaminationSubject(
    examinationId: string,
    examinationClassId: string,
    actorAdminId: string,
    dto: AddExaminationSubjectDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const examinationClass = await tx.examination_classes.findFirst({
          where: {
            id: examinationClassId,
            examination_id: examinationId,
          },
          include: {
            examination: true,
          },
        });

        if (!examinationClass) {
          throw new NotFoundException(
            "Examination class configuration not found.",
          );
        }

        if (examinationClass.examination.status !== "Draft") {
          throw new BadRequestException(
            "Subjects can only be added to a Draft examination.",
          );
        }

        const classSubject = await tx.class_subjects.findUnique({
          where: { id: dto.class_subject_id },
          include: { subject: true },
        });

        if (!classSubject) {
          throw new NotFoundException("Class subject assignment not found.");
        }

        if (!classSubject.is_active) {
          throw new BadRequestException(
            "Cannot add an inactive class subject assignment.",
          );
        }

        if (
          classSubject.academic_session_id !==
            examinationClass.examination.academic_session_id ||
          classSubject.class_id !== examinationClass.class_id
        ) {
          throw new BadRequestException(
            "The subject assignment does not belong to this examination session and class.",
          );
        }

        const existing = await tx.examination_subjects.findFirst({
          where: {
            examination_class_id: examinationClassId,
            class_subject_id: dto.class_subject_id,
          },
        });

        if (existing) {
          throw new ConflictException(
            "This subject is already added to the examination class.",
          );
        }

        const examinationSubject = await tx.examination_subjects.create({
          data: {
            examination_class_id: examinationClassId,
            class_subject_id: dto.class_subject_id,
          },
          include: {
            class_subject: {
              include: { subject: true },
            },
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_SUBJECT_ADDED",
            entity_type: "EXAMINATION_SUBJECT",
            entity_id: examinationSubject.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              examination_id: examinationId,
              examination_class_id: examinationClassId,
              class_subject_id: dto.class_subject_id,
            },
          },
        });

        return examinationSubject;
      });
    } catch (error) {
      if (
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "This subject is already added to the examination class.",
        );
      }

      throw error;
    }
  }

  async removeExaminationSubject(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
    actorAdminId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const examinationClass = await tx.examination_classes.findFirst({
        where: {
          id: examinationClassId,
          examination_id: examinationId,
        },
        include: {
          examination: true,
        },
      });

      if (!examinationClass) {
        throw new NotFoundException(
          "Examination class configuration not found.",
        );
      }

      if (examinationClass.examination.status !== "Draft") {
        throw new BadRequestException(
          "Subjects can only be removed from a Draft examination.",
        );
      }

      const examinationSubject = await tx.examination_subjects.findFirst({
        where: {
          id: examinationSubjectId,
          examination_class_id: examinationClassId,
        },
        include: {
          examination_components: true,
        },
      });

      if (!examinationSubject) {
        throw new NotFoundException("Examination subject not found.");
      }

      if (examinationSubject.examination_components.length > 0) {
        throw new ConflictException(
          "Cannot remove this subject because examination components are already configured.",
        );
      }

      await tx.examination_subjects.delete({
        where: { id: examinationSubjectId },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_SUBJECT_REMOVED",
          entity_type: "EXAMINATION_SUBJECT",
          entity_id: examinationSubjectId,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            examination_class_id: examinationClassId,
            class_subject_id: examinationSubject.class_subject_id,
          },
        },
      });

      return {
        message: "Subject removed from examination class successfully.",
      };
    });
  }
}
