import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { BadRequestException, ConflictException } from "@nestjs/common";
import { CreateExaminationTimetableDto } from "./dto/create-examination-timetable.dto.js";
import { RescheduleExaminationTimetableDto } from "./dto/reschedule-examination-timetable.dto.js";

@Injectable()
export class ExaminationTimetableService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly timetableInclude = {
    examination_component: {
      include: {
        examination_subject: {
          include: {
            examination_class: {
              include: {
                school_class: true,
                examination: true,
              },
            },
            class_subject: {
              include: {
                subject: true,
              },
            },
          },
        },
      },
    },
    timetable_history: {
      orderBy: { changed_at: "desc" as const },
    },
  };

  async listExaminationTimetable(examinationId: string) {
    const examination = await this.prisma.examinations.findUnique({
      where: { id: examinationId },
    });

    if (!examination) {
      throw new NotFoundException("Examination not found.");
    }

    return this.prisma.examination_timetable.findMany({
      where: {
        examination_component: {
          examination_subject: {
            examination_class: {
              examination_id: examinationId,
            },
          },
        },
      },
      include: this.timetableInclude,
      orderBy: [{ exam_date: "asc" }, { start_time: "asc" }],
    });
  }

  async getExaminationTimetableById(examinationId: string, id: string) {
    const timetable = await this.prisma.examination_timetable.findFirst({
      where: {
        id,
        examination_component: {
          examination_subject: {
            examination_class: {
              examination_id: examinationId,
            },
          },
        },
      },
      include: this.timetableInclude,
    });

    if (!timetable) {
      throw new NotFoundException("Examination timetable entry not found.");
    }

    return timetable;
  }
  private toDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private toTime(value: string): Date {
    return new Date(`1970-01-01T${value}:00.000Z`);
  }

  async createExaminationTimetable(
    examinationId: string,
    actorAdminId: string,
    dto: CreateExaminationTimetableDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (dto.end_time <= dto.start_time) {
      throw new BadRequestException("End time must be later than start time.");
    }

    const component = await this.prisma.examination_components.findFirst({
      where: {
        id: dto.examination_component_id,
        examination_subject: {
          examination_class: {
            examination_id: examinationId,
          },
        },
      },
      include: {
        examination_subject: {
          include: {
            examination_class: {
              include: {
                examination: true,
              },
            },
          },
        },
      },
    });

    if (!component) {
      throw new NotFoundException(
        "Examination component not found in this examination.",
      );
    }

    const examination =
      component.examination_subject.examination_class.examination;

    if (examination.status !== "Draft") {
      throw new BadRequestException(
        "Timetable entries can only be created while the examination is Draft.",
      );
    }

    if (
      dto.exam_date < examination.start_date.toISOString().slice(0, 10) ||
      dto.exam_date > examination.end_date.toISOString().slice(0, 10)
    ) {
      throw new BadRequestException(
        "Exam date must fall within the examination date range.",
      );
    }

    const examDate = this.toDate(dto.exam_date);
    const startTime = this.toTime(dto.start_time);
    const endTime = this.toTime(dto.end_time);

    const existing = await this.prisma.examination_timetable.findUnique({
      where: {
        examination_component_id: dto.examination_component_id,
      },
    });

    if (existing) {
      throw new ConflictException(
        "A timetable entry already exists for this component.",
      );
    }

    const classId = component.examination_subject.examination_class.class_id;

    const conflict = await this.prisma.examination_timetable.findFirst({
      where: {
        exam_date: examDate,
        start_time: { lt: endTime },
        end_time: { gt: startTime },
        examination_component: {
          examination_subject: {
            examination_class: {
              class_id: classId,
              examination: {
                id: examinationId,
              },
            },
          },
        },
      },
    });

    if (conflict) {
      throw new ConflictException(
        "This class already has an examination scheduled during this time.",
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const timetable = await tx.examination_timetable.create({
        data: {
          examination_component_id: dto.examination_component_id,
          exam_date: examDate,
          start_time: startTime,
          end_time: endTime,
          instructions: dto.instructions,
        },
        include: this.timetableInclude,
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_TIMETABLE_CREATED",
          entity_type: "EXAMINATION_TIMETABLE",
          entity_id: timetable.id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            examination_component_id: dto.examination_component_id,
            exam_date: dto.exam_date,
            start_time: dto.start_time,
            end_time: dto.end_time,
          },
        },
      });

      return timetable;
    });
  }
  async rescheduleExaminationTimetable(
    examinationId: string,
    id: string,
    actorAdminId: string,
    dto: RescheduleExaminationTimetableDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (dto.end_time <= dto.start_time) {
      throw new BadRequestException("End time must be later than start time.");
    }

    const newExamDate = this.toDate(dto.exam_date);
    const newStartTime = this.toTime(dto.start_time);
    const newEndTime = this.toTime(dto.end_time);

    const scheduledStart = new Date(
      `${dto.exam_date}T${dto.start_time}:00+05:30`,
    );

    if (scheduledStart <= new Date()) {
      throw new BadRequestException(
        "Rescheduled examination date and time must be in the future.",
      );
    }

    const current = await this.prisma.examination_timetable.findFirst({
      where: {
        id,
        examination_component: {
          examination_subject: {
            examination_class: {
              examination_id: examinationId,
            },
          },
        },
      },
      include: {
        examination_component: {
          include: {
            examination_subject: {
              include: {
                examination_class: {
                  include: {
                    examination: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!current) {
      throw new NotFoundException("Examination timetable entry not found.");
    }

    const examination =
      current.examination_component.examination_subject.examination_class
        .examination;

    if (!["Draft", "Scheduled"].includes(examination.status)) {
      throw new BadRequestException(
        "Completed or Cancelled examinations cannot be rescheduled.",
      );
    }

    if (
      dto.exam_date < examination.start_date.toISOString().slice(0, 10) ||
      dto.exam_date > examination.end_date.toISOString().slice(0, 10)
    ) {
      throw new BadRequestException(
        "Rescheduled date must fall within the examination date range.",
      );
    }

    const classId =
      current.examination_component.examination_subject.examination_class
        .class_id;

    const conflict = await this.prisma.examination_timetable.findFirst({
      where: {
        id: { not: id },
        exam_date: newExamDate,
        start_time: { lt: newEndTime },
        end_time: { gt: newStartTime },
        examination_component: {
          examination_subject: {
            examination_class: {
              class_id: classId,
              examination: {
                id: examinationId,
              },
            },
          },
        },
      },
    });

    if (conflict) {
      throw new ConflictException(
        "This class already has an examination scheduled during this time.",
      );
    }

    const previousStartTime = current.start_time.toISOString().slice(11, 19);
    const previousEndTime = current.end_time.toISOString().slice(11, 19);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.examination_timetable.update({
        where: { id },
        data: {
          exam_date: newExamDate,
          start_time: newStartTime,
          end_time: newEndTime,
        },
        include: this.timetableInclude,
      });

      await tx.examination_timetable_history.create({
        data: {
          examination_timetable_id: id,
          previous_exam_date: current.exam_date,
          previous_start_time: current.start_time,
          previous_end_time: current.end_time,
          new_exam_date: newExamDate,
          new_start_time: newStartTime,
          new_end_time: newEndTime,
          reason: dto.reason,
          changed_by_admin_user_id: actorAdminId,
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "EXAMINATION_TIMETABLE_RESCHEDULED",
          entity_type: "EXAMINATION_TIMETABLE",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            examination_id: examinationId,
            previous_exam_date: current.exam_date.toISOString().slice(0, 10),
            previous_start_time: previousStartTime,
            previous_end_time: previousEndTime,
            new_exam_date: dto.exam_date,
            new_start_time: dto.start_time,
            new_end_time: dto.end_time,
            reason: dto.reason,
          },
        },
      });

      return updated;
    });
  }
  async listExaminationTimetableHistory(
    examinationId: string,
    timetableId: string,
  ) {
    await this.getExaminationTimetableById(examinationId, timetableId);

    return this.prisma.examination_timetable_history.findMany({
      where: {
        examination_timetable_id: timetableId,
      },
      include: {
        changed_by_admin: {
          select: {
            id: true,
            full_name: true,
          },
        },
      },
      orderBy: {
        changed_at: "desc",
      },
    });
  }
}
