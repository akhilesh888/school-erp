import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AddExaminationComponentDto } from "./dto/add-examination-component.dto.js";
import { UpdateExaminationComponentDto } from "./dto/update-examination-component.dto.js";

@Injectable()
export class ExaminationComponentsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getExaminationSubject(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
  ) {
    const subject = await this.prisma.examination_subjects.findFirst({
      where: {
        id: examinationSubjectId,
        examination_class_id: examinationClassId,
        examination_class: {
          examination_id: examinationId,
        },
      },
      include: {
        examination_class: {
          include: { examination: true },
        },
      },
    });

    if (!subject) {
      throw new NotFoundException("Examination subject not found.");
    }

    return subject;
  }

  async listExaminationComponents(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
  ) {
    await this.getExaminationSubject(
      examinationId,
      examinationClassId,
      examinationSubjectId,
    );

    return this.prisma.examination_components.findMany({
      where: {
        examination_subject_id: examinationSubjectId,
      },
      orderBy: { created_at: "asc" },
    });
  }

  async getExaminationComponentById(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
    id: string,
  ) {
    await this.getExaminationSubject(
      examinationId,
      examinationClassId,
      examinationSubjectId,
    );

    const component = await this.prisma.examination_components.findFirst({
      where: {
        id,
        examination_subject_id: examinationSubjectId,
      },
    });

    if (!component) {
      throw new NotFoundException("Examination component not found.");
    }

    return component;
  }

  async addExaminationComponent(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
    actorAdminId: string,
    dto: AddExaminationComponentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const subject = await tx.examination_subjects.findFirst({
          where: {
            id: examinationSubjectId,
            examination_class_id: examinationClassId,
            examination_class: {
              examination_id: examinationId,
            },
          },
          include: {
            examination_class: {
              include: { examination: true },
            },
          },
        });

        if (!subject) {
          throw new NotFoundException("Examination subject not found.");
        }

        if (subject.examination_class.examination.status !== "Draft") {
          throw new BadRequestException(
            "Components can only be added to a Draft examination.",
          );
        }

        const source = await tx.class_subject_components.findUnique({
          where: { id: dto.class_subject_component_id },
          include: { class_subject: true },
        });

        if (!source) {
          throw new NotFoundException("Class subject component not found.");
        }

        if (!source.is_active || !source.class_subject.is_active) {
          throw new BadRequestException(
            "Only active class subject components can be selected.",
          );
        }

        if (source.class_subject_id !== subject.class_subject_id) {
          throw new BadRequestException(
            "This component does not belong to the selected examination subject.",
          );
        }

        const component = await tx.examination_components.create({
          data: {
            examination_subject_id: examinationSubjectId,
            class_subject_component_id: source.id,
            component_name: source.component_name,
            maximum_marks: source.maximum_marks,
            passing_marks: source.passing_marks,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "EXAMINATION_COMPONENT_ADDED",
            entity_type: "EXAMINATION_COMPONENT",
            entity_id: component.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              examination_id: examinationId,
              examination_class_id: examinationClassId,
              examination_subject_id: examinationSubjectId,
              class_subject_component_id: source.id,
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
          "This component is already added to the examination subject.",
        );
      }

      throw error;
    }
  }

  async updateExaminationComponent(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
    id: string,
    actorAdminId: string,
    dto: UpdateExaminationComponentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const subject = await tx.examination_subjects.findFirst({
        where: {
          id: examinationSubjectId,
          examination_class_id: examinationClassId,
          examination_class: {
            examination_id: examinationId,
          },
        },
        include: {
          examination_class: {
            include: { examination: true },
          },
        },
      });

      if (!subject) {
        throw new NotFoundException("Examination subject not found.");
      }

      if (subject.examination_class.examination.status !== "Draft") {
        throw new BadRequestException(
          "Components can only be modified in a Draft examination.",
        );
      }

      const existing = await tx.examination_components.findFirst({
        where: {
          id,
          examination_subject_id: examinationSubjectId,
        },
      });

      if (!existing) {
        throw new NotFoundException("Examination component not found.");
      }

      const maximumMarks = dto.maximum_marks ?? Number(existing.maximum_marks);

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

      const component = await tx.examination_components.update({
        where: { id },
        data: {
          ...(dto.maximum_marks !== undefined && {
            maximum_marks: dto.maximum_marks,
          }),
          ...(dto.passing_marks !== undefined && {
            passing_marks: dto.passing_marks,
          }),
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_COMPONENT_UPDATED",
          entity_type: "EXAMINATION_COMPONENT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            examination_subject_id: examinationSubjectId,
            previous_maximum_marks: Number(existing.maximum_marks),
            new_maximum_marks: maximumMarks,
            previous_passing_marks:
              existing.passing_marks === null
                ? null
                : Number(existing.passing_marks),
            new_passing_marks: passingMarks,
          },
        },
      });

      return component;
    });
  }

  async removeExaminationComponent(
    examinationId: string,
    examinationClassId: string,
    examinationSubjectId: string,
    id: string,
    actorAdminId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const subject = await tx.examination_subjects.findFirst({
        where: {
          id: examinationSubjectId,
          examination_class_id: examinationClassId,
          examination_class: {
            examination_id: examinationId,
          },
        },
        include: {
          examination_class: {
            include: { examination: true },
          },
        },
      });

      if (!subject) {
        throw new NotFoundException("Examination subject not found.");
      }

      if (subject.examination_class.examination.status !== "Draft") {
        throw new BadRequestException(
          "Components can only be removed from a Draft examination.",
        );
      }

      const component = await tx.examination_components.findFirst({
        where: {
          id,
          examination_subject_id: examinationSubjectId,
        },
        include: {
          examination_timetable: true,
        },
      });

      if (!component) {
        throw new NotFoundException("Examination component not found.");
      }

      if (component.examination_timetable) {
        throw new ConflictException(
          "Cannot remove this component because a timetable entry already exists.",
        );
      }

      await tx.examination_components.delete({
        where: { id },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_COMPONENT_REMOVED",
          entity_type: "EXAMINATION_COMPONENT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            examination_subject_id: examinationSubjectId,
            component_name: component.component_name,
          },
        },
      });

      return {
        message: "Examination component removed successfully.",
      };
    });
  }
}
