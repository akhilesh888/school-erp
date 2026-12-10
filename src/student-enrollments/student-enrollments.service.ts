import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateEnrollmentDto } from "./dto/create-enrollment.dto.js";
import { ListEnrollmentsDto } from "./dto/list-enrollments.dto.js";
import { UpdateEnrollmentDto } from "./dto/update-enrollment.dto.js";
import { AvailableRollNumbersDto } from "./dto/available-roll-numbers.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

@Injectable()
export class StudentEnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailableRollNumbers(dto: AvailableRollNumbersDto) {
    const section = await this.prisma.sections.findUnique({
      where: { id: dto.section_id },
      include: {
        academic_session: true,
        school_class: true,
        student_enrollments: {
          select: {
            roll_number: true,
          },
        },
      },
    });

    if (!section) {
      throw new NotFoundException("Section not found.");
    }

    if (
      section.academic_session_id !== dto.academic_session_id ||
      section.class_id !== dto.class_id
    ) {
      throw new BadRequestException(
        "The selected section does not belong to the selected academic session and class.",
      );
    }

    if (section.academic_session.status === "Completed") {
      throw new BadRequestException(
        "Roll numbers cannot be assigned in a Completed academic session.",
      );
    }

    if (!section.is_active) {
      throw new BadRequestException(
        "Roll numbers cannot be assigned in an inactive section.",
      );
    }

    if (!section.school_class.is_active) {
      throw new BadRequestException(
        "Roll numbers cannot be assigned to an inactive class.",
      );
    }

    const occupiedRollNumbers = new Set(
      section.student_enrollments.map((enrollment) => enrollment.roll_number),
    );

    const availableRollNumbers = Array.from(
      { length: section.capacity },
      (_, index) => index + 1,
    ).filter((rollNumber) => !occupiedRollNumbers.has(rollNumber));

    return {
      section_id: section.id,
      section_name: section.section_name,
      capacity: section.capacity,
      occupied_count: occupiedRollNumbers.size,
      available_count: availableRollNumbers.length,
      available_roll_numbers: availableRollNumbers,
    };
  }

  async createEnrollment(
    actorAdminId: string,
    dto: CreateEnrollmentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Lock the section to coordinate simultaneous enrollments.
        await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id
            FROM sections
            WHERE id = ${dto.section_id}::uuid
            FOR UPDATE
          `;

        const student = await tx.students.findUnique({
          where: { id: dto.student_id },
        });

        if (!student) {
          throw new NotFoundException("Student not found.");
        }

        if (
          student.registration_status !== "Registered" ||
          student.status !== "Active"
        ) {
          throw new BadRequestException(
            "Only Registered and Active students can be enrolled.",
          );
        }

        const section = await tx.sections.findUnique({
          where: { id: dto.section_id },
          include: {
            academic_session: true,
            school_class: true,
          },
        });

        if (!section) {
          throw new NotFoundException("Section not found.");
        }

        if (
          section.academic_session_id !== dto.academic_session_id ||
          section.class_id !== dto.class_id
        ) {
          throw new BadRequestException(
            "The selected section does not belong to the selected academic session and class.",
          );
        }

        if (section.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Students cannot be enrolled in a Completed academic session.",
          );
        }

        if (!section.is_active) {
          throw new BadRequestException(
            "Students cannot be enrolled in an inactive section.",
          );
        }

        if (!section.school_class.is_active) {
          throw new BadRequestException(
            "Students cannot be enrolled in an inactive class.",
          );
        }

        const existingEnrollment = await tx.student_enrollments.findFirst({
          where: {
            student_id: dto.student_id,
            academic_session_id: dto.academic_session_id,
          },
        });

        if (existingEnrollment) {
          throw new ConflictException(
            "This student is already enrolled in the selected academic session.",
          );
        }

        const occupiedEnrollments = await tx.student_enrollments.findMany({
          where: { section_id: dto.section_id },
          select: { roll_number: true },
        });

        const occupiedNumbers = new Set(
          occupiedEnrollments.map((item) => item.roll_number),
        );

        let rollNumber = dto.roll_number;

        if (rollNumber === undefined) {
          for (let number = 1; number <= section.capacity; number++) {
            if (!occupiedNumbers.has(number)) {
              rollNumber = number;
              break;
            }
          }

          if (rollNumber === undefined) {
            throw new ConflictException(
              "This section is full. No roll numbers are available.",
            );
          }
        }

        if (rollNumber > section.capacity) {
          throw new BadRequestException(
            `Roll number cannot exceed the section capacity of ${section.capacity}.`,
          );
        }

        if (occupiedNumbers.has(rollNumber)) {
          throw new ConflictException(
            "This roll number is already assigned in the selected section.",
          );
        }

        const enrollment = await tx.student_enrollments.create({
          data: {
            student_id: dto.student_id,
            academic_session_id: dto.academic_session_id,
            class_id: dto.class_id,
            section_id: dto.section_id,
            roll_number: rollNumber,
          },
          include: {
            student: true,
            academic_session: true,
            school_class: true,
            section: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "STUDENT_ENROLLED",
            entity_type: "STUDENT_ENROLLMENT",
            entity_id: enrollment.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              student_id: dto.student_id,
              academic_session_id: dto.academic_session_id,
              class_id: dto.class_id,
              section_id: dto.section_id,
              roll_number: rollNumber,
            },
          },
        });
        const compulsorySubjects = await tx.class_subjects.findMany({
          where: {
            academic_session_id: dto.academic_session_id,
            class_id: dto.class_id,
            subject_type: "Compulsory",
            is_active: true,
          },
          select: {
            id: true,
          },
        });

        if (compulsorySubjects.length > 0) {
          await tx.student_subjects.createMany({
            data: compulsorySubjects.map((subject) => ({
              student_enrollment_id: enrollment.id,
              class_subject_id: subject.id,
              subject_type: "Compulsory",
              assignment_source: "Automatic",
            })),
            skipDuplicates: true,
          });
        }
        return {
          message: "Student enrolled successfully.",
          enrollment,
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
          "This student is already enrolled or the selected roll number is already assigned.",
        );
      }

      throw error;
    }
  }

  async listEnrollments(dto: ListEnrollmentsDto) {
    const { skip, take } = getPagination(dto.page, dto.limit);

    const where = {
      ...(dto.student_id && { student_id: dto.student_id }),
      ...(dto.academic_session_id && {
        academic_session_id: dto.academic_session_id,
      }),
      ...(dto.class_id && { class_id: dto.class_id }),
      ...(dto.section_id && { section_id: dto.section_id }),
    };

    const [enrollments, totalRecords] = await this.prisma.$transaction([
      this.prisma.student_enrollments.findMany({
        where,
        skip,
        take,
        include: {
          student: true,
          academic_session: true,
          school_class: true,
          section: true,
        },
        orderBy: [
          { academic_session_id: "desc" },
          { class_id: "asc" },
          { section_id: "asc" },
          { roll_number: "asc" },
        ],
      }),
      this.prisma.student_enrollments.count({ where }),
    ]);

    return {
      enrollments,
      pagination: getPaginationMetadata(dto.page, dto.limit, totalRecords),
    };
  }

  async updateEnrollment(
    actorAdminId: string,
    id: string,
    dto: UpdateEnrollmentDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Lock the enrollment so simultaneous updates cannot overwrite each other.
        await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id
            FROM student_enrollments
            WHERE id = ${id}::uuid
            FOR UPDATE
          `;

        const existing = await tx.student_enrollments.findUnique({
          where: { id },
          include: {
            academic_session: true,
            section: true,
          },
        });

        if (!existing) {
          throw new NotFoundException("Student enrollment not found.");
        }

        if (existing.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Enrollments in a Completed academic session cannot be edited.",
          );
        }

        const destinationSectionId = dto.section_id ?? existing.section_id;

        // Lock both sections in a consistent order to avoid deadlocks.
        const sectionIds = [
          ...new Set([existing.section_id, destinationSectionId]),
        ].sort();

        for (const sectionId of sectionIds) {
          await tx.$queryRaw<Array<{ id: string }>>`
              SELECT id
              FROM sections
              WHERE id = ${sectionId}::uuid
              FOR UPDATE
            `;
        }

        const destinationSection = await tx.sections.findUnique({
          where: { id: destinationSectionId },
          include: {
            academic_session: true,
            school_class: true,
          },
        });

        if (!destinationSection) {
          throw new NotFoundException("Destination section not found.");
        }

        if (
          destinationSection.academic_session_id !==
            existing.academic_session_id ||
          destinationSection.class_id !== existing.class_id
        ) {
          throw new BadRequestException(
            "The destination section must belong to the same academic session and class as the existing enrollment.",
          );
        }

        if (destinationSection.academic_session.status === "Completed") {
          throw new BadRequestException(
            "Students cannot be moved into a Completed academic session.",
          );
        }

        if (!destinationSection.is_active) {
          throw new BadRequestException(
            "Students cannot be moved into an inactive section.",
          );
        }

        if (!destinationSection.school_class.is_active) {
          throw new BadRequestException(
            "Students cannot be enrolled in an inactive class.",
          );
        }

        const changingSection = destinationSectionId !== existing.section_id;

        const occupiedEnrollments = await tx.student_enrollments.findMany({
          where: {
            section_id: destinationSectionId,
            id: { not: id },
          },
          select: { roll_number: true },
        });

        const occupiedNumbers = new Set(
          occupiedEnrollments.map((item) => item.roll_number),
        );

        let rollNumber = dto.roll_number;

        if (rollNumber === undefined) {
          if (!changingSection) {
            rollNumber = existing.roll_number;
          } else {
            for (
              let number = 1;
              number <= destinationSection.capacity;
              number++
            ) {
              if (!occupiedNumbers.has(number)) {
                rollNumber = number;
                break;
              }
            }
          }
        }

        if (rollNumber === undefined) {
          throw new ConflictException(
            "The destination section is full. No roll numbers are available.",
          );
        }

        if (rollNumber > destinationSection.capacity) {
          throw new BadRequestException(
            `Roll number cannot exceed the section capacity of ${destinationSection.capacity}.`,
          );
        }

        if (occupiedNumbers.has(rollNumber)) {
          throw new ConflictException(
            "This roll number is already assigned in the destination section.",
          );
        }

        if (!changingSection && rollNumber === existing.roll_number) {
          throw new BadRequestException("No changes were provided.");
        }

        const changes: Record<
          string,
          { from: string | number; to: string | number }
        > = {};

        if (changingSection) {
          changes.section_id = {
            from: existing.section_id,
            to: destinationSectionId,
          };
        }

        if (rollNumber !== existing.roll_number) {
          changes.roll_number = {
            from: existing.roll_number,
            to: rollNumber,
          };
        }

        const enrollment = await tx.student_enrollments.update({
          where: { id },
          data: {
            section_id: destinationSectionId,
            roll_number: rollNumber,
          },
          include: {
            student: true,
            academic_session: true,
            school_class: true,
            section: true,
          },
        });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: "STUDENT_ENROLLMENT_UPDATED",
            entity_type: "STUDENT_ENROLLMENT",
            entity_id: id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: { changes },
          },
        });

        return {
          message: "Student enrollment updated successfully.",
          enrollment,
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
          "This roll number is already assigned in the selected section.",
        );
      }

      throw error;
    }
  }
}
