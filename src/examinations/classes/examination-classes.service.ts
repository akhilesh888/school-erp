import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AddExaminationClassDto } from "./dto/add-examination-class.dto.js";

@Injectable()
export class ExaminationClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async listExaminationClasses(examinationId: string) {
    const examination = await this.prisma.examinations.findUnique({
      where: { id: examinationId },
      select: { id: true },
    });

    if (!examination) {
      throw new NotFoundException("Examination not found.");
    }

    return this.prisma.examination_classes.findMany({
      where: { examination_id: examinationId },
      include: {
        school_class: true,
      },
      orderBy: { created_at: "asc" },
    });
  }

  async getExaminationClassById(
    examinationId: string,
    examinationClassId: string,
  ) {
    const examinationClass = await this.prisma.examination_classes.findFirst({
      where: {
        id: examinationClassId,
        examination_id: examinationId,
      },
      include: {
        school_class: true,
        examination_subjects: true,
      },
    });

    if (!examinationClass) {
      throw new NotFoundException("Examination class configuration not found.");
    }

    return examinationClass;
  }

  async addExaminationClass(
    examinationId: string,
    actorAdminId: string,
    dto: AddExaminationClassDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const examination = await tx.examinations.findUnique({
          where: { id: examinationId },
        });

        if (!examination) {
          throw new NotFoundException("Examination not found.");
        }

        if (examination.status !== "Draft") {
          throw new BadRequestException(
            "Classes can only be added to a Draft examination.",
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
            "Cannot add an inactive class to an examination.",
          );
        }

        const existing = await tx.examination_classes.findFirst({
          where: {
            examination_id: examinationId,
            class_id: dto.class_id,
          },
        });

        if (existing) {
          throw new ConflictException(
            "This class is already added to the examination.",
          );
        }

        const examinationClass = await tx.examination_classes.create({
          data: {
            examination_id: examinationId,
            class_id: dto.class_id,
          },
          include: {
            school_class: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_CLASS_ADDED",
            entity_type: "EXAMINATION_CLASS",
            entity_id: examinationClass.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              examination_id: examinationId,
              class_id: dto.class_id,
            },
          },
        });

        return examinationClass;
      });
    } catch (error) {
      if (
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "This class is already added to the examination.",
        );
      }

      throw error;
    }
  }

  async removeExaminationClass(
    examinationId: string,
    examinationClassId: string,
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
          examination_subjects: true,
        },
      });

      if (!examinationClass) {
        throw new NotFoundException(
          "Examination class configuration not found.",
        );
      }

      const examination = await tx.examinations.findUnique({
        where: { id: examinationId },
      });

      if (!examination) {
        throw new NotFoundException("Examination not found.");
      }

      if (examination.status !== "Draft") {
        throw new BadRequestException(
          "Classes can only be removed from a Draft examination.",
        );
      }

      if (examinationClass.examination_subjects.length > 0) {
        throw new ConflictException(
          "Cannot remove this class because subjects are already configured for it.",
        );
      }

      await tx.examination_classes.delete({
        where: { id: examinationClassId },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_CLASS_REMOVED",
          entity_type: "EXAMINATION_CLASS",
          entity_id: examinationClassId,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            class_id: examinationClass.class_id,
          },
        },
      });

      return {
        message: "Class removed from examination successfully.",
      };
    });
  }
}
