import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ListStudentsDto } from "./dto/list-students.dto.js";
import { CreateStudentDto } from "./dto/create-student.dto.js";
import { CreateExistingStudentDto } from "./dto/create-existing-student.dto.js";
import { CreateDirectStudentDto } from "./dto/create-direct-student.dto.js";
import { UpdateStudentDto } from "./dto/update-student.dto.js";
import { CreateStudentGuardianDto } from "./dto/create-student-guardian.dto.js";
import { UpdateStudentGuardianDto } from "./dto/update-student-guardian.dto.js";
import { CreateStudentAddressDto } from "./dto/create-student-address.dto.js";
import { UpdateStudentAddressDto } from "./dto/update-student-address.dto.js";
import { CreateStudentPreviousSchoolDto } from "./dto/create-student-previous-school.dto.js";
import { UpdateStudentPreviousSchoolDto } from "./dto/update-student-previous-school.dto.js";
import {
  getPagination,
  getPaginationMetadata,
} from "../common/utils/pagination.util.js";

type AdmissionType = "OLDADM" | "DIR";

type StudentProfileCompletionData = {
  first_name: unknown;
  date_of_birth: unknown;
  gender: unknown;
  admission_date: unknown;
  student_guardians: Array<{
    is_primary: boolean;
    is_emergency_contact: boolean;
    guardians: {
      is_active: boolean;
      first_name: unknown;
      phone: unknown;
    };
  }>;
  student_addresses: Array<{
    address_type: string;
    street_locality: unknown;
    district: unknown;
    state: unknown;
    pin_code: unknown;
  }>;
};

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}
  private calculateProfileCompletion(student: StudentProfileCompletionData) {
    const hasText = (value: unknown): boolean =>
      typeof value === "string" && value.trim().length > 0;

    const isValidIndianMobile = (value: unknown): boolean =>
      typeof value === "string" && /^[6-9][0-9]{9}$/.test(value);

    const isValidIndianPinCode = (value: unknown): boolean =>
      typeof value === "string" && /^[1-9][0-9]{5}$/.test(value);

    const studentDetailsComplete =
      hasText(student.first_name) &&
      Boolean(student.date_of_birth) &&
      hasText(student.gender) &&
      Boolean(student.admission_date);

    const primaryGuardianComplete = student.student_guardians.some(
      (link) =>
        link.is_primary &&
        link.guardians.is_active &&
        hasText(link.guardians.first_name) &&
        isValidIndianMobile(link.guardians.phone),
    );

    const emergencyContactComplete = student.student_guardians.some(
      (link) => link.is_emergency_contact && link.guardians.is_active,
    );

    const currentAddress = student.student_addresses.find(
      (address) => address.address_type.toLowerCase() === "current",
    );

    const permanentAddress = student.student_addresses.find(
      (address) => address.address_type.toLowerCase() === "permanent",
    );

    const currentAddressComplete = Boolean(
      currentAddress &&
      hasText(currentAddress.street_locality) &&
      hasText(currentAddress.district) &&
      hasText(currentAddress.state) &&
      isValidIndianPinCode(currentAddress.pin_code),
    );

    const permanentAddressComplete = Boolean(
      permanentAddress &&
      hasText(permanentAddress.street_locality) &&
      hasText(permanentAddress.district) &&
      hasText(permanentAddress.state) &&
      isValidIndianPinCode(permanentAddress.pin_code),
    );

    const sections = {
      student_details: { weight: 40, completed: studentDetailsComplete },
      primary_guardian: { weight: 25, completed: primaryGuardianComplete },
      emergency_contact: { weight: 10, completed: emergencyContactComplete },
      current_address: { weight: 12.5, completed: currentAddressComplete },
      permanent_address: { weight: 12.5, completed: permanentAddressComplete },
    };

    const percentage = Object.values(sections).reduce(
      (total, section) => total + (section.completed ? section.weight : 0),
      0,
    );

    return {
      percentage,
      is_complete: percentage === 100,
      sections,
    };
  }

  async listStudents(dto: ListStudentsDto) {
    const {
      page,
      limit,
      search,
      admission_number,
      name,
      gender,
      date_of_birth_from,
      date_of_birth_to,
      admission_date_from,
      admission_date_to,
      blood_group,
      mobile_number,
      email,
      status,
      registration_status,
      sort_by,
      sort_order,
    } = dto;

    if (
      date_of_birth_from &&
      date_of_birth_to &&
      date_of_birth_from > date_of_birth_to
    ) {
      throw new BadRequestException(
        "Date of birth start date cannot be after end date.",
      );
    }

    if (
      admission_date_from &&
      admission_date_to &&
      admission_date_from > admission_date_to
    ) {
      throw new BadRequestException(
        "Admission start date cannot be after end date.",
      );
    }

    const conditions: Prisma.studentsWhereInput[] = [];

    if (search?.trim()) {
      const term = search.trim();

      conditions.push({
        OR: [
          { admission_number: { contains: term, mode: "insensitive" } },
          { first_name: { contains: term, mode: "insensitive" } },
          { middle_name: { contains: term, mode: "insensitive" } },
          { last_name: { contains: term, mode: "insensitive" } },
          { mobile_number: { contains: term } },
        ],
      });
    }

    if (admission_number?.trim()) {
      conditions.push({
        admission_number: {
          contains: admission_number.trim(),
          mode: "insensitive",
        },
      });
    }

    if (name?.trim()) {
      const term = name.trim();

      conditions.push({
        OR: [
          { first_name: { contains: term, mode: "insensitive" } },
          { middle_name: { contains: term, mode: "insensitive" } },
          { last_name: { contains: term, mode: "insensitive" } },
        ],
      });
    }

    if (gender) {
      conditions.push({ gender });
    }

    if (date_of_birth_from || date_of_birth_to) {
      conditions.push({
        date_of_birth: {
          ...(date_of_birth_from && {
            gte: new Date(`${date_of_birth_from}T00:00:00.000Z`),
          }),
          ...(date_of_birth_to && {
            lt: new Date(
              new Date(`${date_of_birth_to}T00:00:00.000Z`).getTime() +
                24 * 60 * 60 * 1000,
            ),
          }),
        },
      });
    }

    if (admission_date_from || admission_date_to) {
      conditions.push({
        admission_date: {
          ...(admission_date_from && {
            gte: new Date(`${admission_date_from}T00:00:00.000Z`),
          }),
          ...(admission_date_to && {
            lt: new Date(
              new Date(`${admission_date_to}T00:00:00.000Z`).getTime() +
                24 * 60 * 60 * 1000,
            ),
          }),
        },
      });
    }

    if (blood_group?.trim()) {
      conditions.push({
        blood_group: {
          contains: blood_group.trim(),
          mode: "insensitive",
        },
      });
    }

    if (mobile_number) {
      conditions.push({
        mobile_number: {
          contains: mobile_number,
        },
      });
    }

    if (email?.trim()) {
      conditions.push({
        email: {
          contains: email.trim(),
          mode: "insensitive",
        },
      });
    }

    if (status) {
      conditions.push({ status });
    }

    if (registration_status) {
      conditions.push({ registration_status });
    }

    const where: Prisma.studentsWhereInput = {
      AND: conditions,
    };

    const orderBy = {
      [sort_by]: sort_order,
    } as Prisma.studentsOrderByWithRelationInput;

    const [students, totalRecords] = await this.prisma.$transaction([
      this.prisma.students.findMany({
        where,
        ...getPagination(page, limit),
        orderBy,
      }),
      this.prisma.students.count({ where }),
    ]);

    return {
      students,
      pagination: getPaginationMetadata(page, limit, totalRecords),
    };
  }

  async createExistingStudent(dto: CreateExistingStudentDto) {
    return this.prisma.$transaction(async (tx) => {
      const session = await tx.academic_sessions.findUnique({
        where: { id: dto.admission_session_id },
      });

      if (!session) {
        throw new BadRequestException(
          "Original admission academic session was not found.",
        );
      }

      const admissionClass = await tx.classes.findUnique({
        where: { id: dto.admission_class_id },
      });

      if (!admissionClass) {
        throw new BadRequestException(
          "Original admission class was not found.",
        );
      }

      return this.createStudentRecord(
        tx,
        dto,
        "OLDADM",
        session.id,
        session.session_name,
        admissionClass.id,
        admissionClass.class_code,
      );
    });
  }

  async createDirectStudent(dto: CreateDirectStudentDto) {
    return this.prisma.$transaction(async (tx) => {
      const session = await tx.academic_sessions.findFirst({
        where: { status: "Active" },
      });

      if (!session) {
        throw new BadRequestException("There is no active academic session.");
      }

      const admissionClass = await tx.classes.findUnique({
        where: { id: dto.admission_class_id },
      });

      if (!admissionClass || !admissionClass.is_active) {
        throw new BadRequestException(
          "Please select a valid active admission class.",
        );
      }

      return this.createStudentRecord(
        tx,
        dto,
        "DIR",
        session.id,
        session.session_name,
        admissionClass.id,
        admissionClass.class_code,
      );
    });
  }

  async addStudentGuardian(studentId: string, dto: CreateStudentGuardianDto) {
    const relationship = dto.relationship.trim();

    if (!relationship) {
      throw new BadRequestException("Relationship is required.");
    }

    return this.prisma.$transaction(async (tx) => {
      const student = await tx.students.findUnique({
        where: { id: studentId },
        select: { id: true },
      });

      if (!student) {
        throw new NotFoundException("Student not found.");
      }

      let guardianId: string;

      if (dto.guardian_id) {
        const hasGuardianDetails =
          dto.first_name !== undefined ||
          dto.middle_name !== undefined ||
          dto.last_name !== undefined ||
          dto.phone !== undefined ||
          dto.alternate_phone !== undefined ||
          dto.email !== undefined ||
          dto.occupation !== undefined ||
          dto.address !== undefined;

        if (hasGuardianDetails) {
          throw new BadRequestException(
            "When selecting an existing guardian, send only guardian_id and relationship details.",
          );
        }

        const guardian = await tx.guardians.findUnique({
          where: { id: dto.guardian_id },
          select: { id: true, is_active: true },
        });

        if (!guardian) {
          throw new NotFoundException("Guardian not found.");
        }

        if (!guardian.is_active) {
          throw new BadRequestException(
            "An inactive guardian cannot be linked to a student.",
          );
        }

        guardianId = guardian.id;
      } else {
        const phone = dto.phone?.trim();
        const firstName = dto.first_name?.trim();

        if (!phone || !firstName) {
          throw new BadRequestException(
            "Guardian name and phone number are required.",
          );
        }

        const matches = await tx.guardians.findMany({
          where: { phone },
          select: {
            id: true,
            first_name: true,
            middle_name: true,
            last_name: true,
            phone: true,
            email: true,
            is_active: true,
          },
        });

        if (matches.length > 1) {
          throw new ConflictException({
            message:
              "Multiple guardians have this mobile number. Select the correct existing guardian.",
            matches,
          });
        }

        if (matches.length === 1) {
          if (!matches[0].is_active) {
            throw new BadRequestException(
              "The matching guardian is inactive. Please review the existing guardian record.",
            );
          }

          guardianId = matches[0].id;
        } else {
          const guardian = await tx.guardians.create({
            data: {
              first_name: firstName,
              middle_name: dto.middle_name?.trim() || null,
              last_name: dto.last_name?.trim() || null,
              phone,
              alternate_phone: dto.alternate_phone?.trim() || null,
              email: dto.email?.trim() || null,
              occupation: dto.occupation?.trim() || null,
              address: dto.address?.trim() || null,
            },
            select: { id: true },
          });

          guardianId = guardian.id;
        }
      }

      const existingLink = await tx.student_guardians.findUnique({
        where: {
          student_id_guardian_id: {
            student_id: studentId,
            guardian_id: guardianId,
          },
        },
        select: { id: true },
      });

      if (existingLink) {
        throw new ConflictException(
          "This guardian is already linked to the student.",
        );
      }

      if (dto.is_primary === true) {
        await tx.student_guardians.updateMany({
          where: {
            student_id: studentId,
            is_primary: true,
          },
          data: { is_primary: false },
        });
      }

      if (dto.is_emergency_contact === true) {
        await tx.student_guardians.updateMany({
          where: {
            student_id: studentId,
            is_emergency_contact: true,
          },
          data: { is_emergency_contact: false },
        });
      }

      return tx.student_guardians.create({
        data: {
          student_id: studentId,
          guardian_id: guardianId,
          relationship,
          is_primary: dto.is_primary ?? false,
          is_emergency_contact: dto.is_emergency_contact ?? false,
        },
        include: {
          guardians: {
            select: {
              id: true,
              first_name: true,
              middle_name: true,
              last_name: true,
              phone: true,
              alternate_phone: true,
              email: true,
              occupation: true,
              address: true,
              is_active: true,
            },
          },
        },
      });
    });
  }

  async updateStudentGuardian(
    studentId: string,
    guardianId: string,
    dto: UpdateStudentGuardianDto,
  ) {
    const relationship = dto.relationship?.trim();

    if (dto.relationship !== undefined && !relationship) {
      throw new BadRequestException("Relationship cannot be empty.");
    }

    if (
      dto.relationship === undefined &&
      dto.is_primary === undefined &&
      dto.is_emergency_contact === undefined
    ) {
      throw new BadRequestException("At least one field is required.");
    }

    return this.prisma.$transaction(async (tx) => {
      const student = await tx.students.findUnique({
        where: { id: studentId },
        select: { id: true },
      });

      if (!student) {
        throw new NotFoundException("Student not found.");
      }

      const link = await tx.student_guardians.findUnique({
        where: {
          student_id_guardian_id: {
            student_id: studentId,
            guardian_id: guardianId,
          },
        },
        include: {
          guardians: {
            select: {
              id: true,
              is_active: true,
            },
          },
        },
      });

      if (!link) {
        throw new NotFoundException(
          "This guardian is not linked to the student.",
        );
      }

      if (
        (dto.is_primary === true || dto.is_emergency_contact === true) &&
        !link.guardians.is_active
      ) {
        throw new BadRequestException(
          "An inactive guardian cannot be primary or an emergency contact.",
        );
      }

      if (dto.is_primary === true) {
        await tx.student_guardians.updateMany({
          where: {
            student_id: studentId,
            is_primary: true,
          },
          data: { is_primary: false },
        });
      }

      if (dto.is_emergency_contact === true) {
        await tx.student_guardians.updateMany({
          where: {
            student_id: studentId,
            is_emergency_contact: true,
          },
          data: { is_emergency_contact: false },
        });
      }

      return tx.student_guardians.update({
        where: {
          student_id_guardian_id: {
            student_id: studentId,
            guardian_id: guardianId,
          },
        },
        data: {
          ...(relationship !== undefined && { relationship }),
          ...(dto.is_primary !== undefined && {
            is_primary: dto.is_primary,
          }),
          ...(dto.is_emergency_contact !== undefined && {
            is_emergency_contact: dto.is_emergency_contact,
          }),
        },
        include: {
          guardians: {
            select: {
              id: true,
              first_name: true,
              middle_name: true,
              last_name: true,
              phone: true,
              alternate_phone: true,
              email: true,
              occupation: true,
              address: true,
              is_active: true,
            },
          },
        },
      });
    });
  }

  async addStudentAddress(studentId: string, dto: CreateStudentAddressDto) {
    const student = await this.prisma.students.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException("Student not found.");
    }

    const existingAddress = await this.prisma.student_addresses.findUnique({
      where: {
        student_id_address_type: {
          student_id: studentId,
          address_type: dto.address_type,
        },
      },
      select: { id: true },
    });

    if (existingAddress) {
      throw new ConflictException(
        `A ${dto.address_type} address already exists for this student.`,
      );
    }

    return this.prisma.student_addresses.create({
      data: {
        student_id: studentId,
        address_type: dto.address_type,
        house_flat_no: dto.house_flat_no,
        street_locality: dto.street_locality,
        post_office: dto.post_office,
        police_station: dto.police_station,
        block_tehsil: dto.block_tehsil,
        district: dto.district,
        state: dto.state,
        pin_code: dto.pin_code,
        country: dto.country ?? "India",
      },
    });
  }

  async updateStudentAddress(
    studentId: string,
    addressId: string,
    dto: UpdateStudentAddressDto,
  ) {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException(
        "At least one address field must be provided for update.",
      );
    }
    const address = await this.prisma.student_addresses.findFirst({
      where: {
        id: addressId,
        student_id: studentId,
      },
      select: { id: true },
    });

    if (!address) {
      throw new NotFoundException("Address not found for this student.");
    }

    return this.prisma.student_addresses.update({
      where: { id: addressId },
      data: {
        house_flat_no: dto.house_flat_no,
        street_locality: dto.street_locality,
        post_office: dto.post_office,
        police_station: dto.police_station,
        district: dto.district,
        state: dto.state,
        pin_code: dto.pin_code,
        country: dto.country,
      },
    });
  }

  async addStudentPreviousSchool(
    studentId: string,
    dto: CreateStudentPreviousSchoolDto,
  ) {
    const student = await this.prisma.students.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException("Student not found.");
    }

    const existing = await this.prisma.student_previous_school.findUnique({
      where: { student_id: studentId },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        "Previous school details already exist for this student.",
      );
    }

    return this.prisma.student_previous_school.create({
      data: {
        student_id: studentId,
        previous_school_name: dto.previous_school_name,
        previous_school_address: dto.previous_school_address,
        last_class_attended: dto.last_class_attended,
        previous_academic_year: dto.previous_academic_year,
        tc_number: dto.tc_number,
        tc_issue_date: dto.tc_issue_date
          ? new Date(dto.tc_issue_date)
          : undefined,
        reason_for_leaving: dto.reason_for_leaving,
      },
    });
  }

  async updateStudentPreviousSchool(
    studentId: string,
    dto: UpdateStudentPreviousSchoolDto,
  ) {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException(
        "At least one field must be provided for update.",
      );
    }

    const existing = await this.prisma.student_previous_school.findUnique({
      where: { student_id: studentId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException(
        "Previous school details not found for this student.",
      );
    }

    return this.prisma.student_previous_school.update({
      where: { student_id: studentId },
      data: {
        previous_school_name: dto.previous_school_name,
        previous_school_address: dto.previous_school_address,
        last_class_attended: dto.last_class_attended,
        previous_academic_year: dto.previous_academic_year,
        tc_number: dto.tc_number,
        tc_issue_date: dto.tc_issue_date
          ? new Date(dto.tc_issue_date)
          : undefined,
        reason_for_leaving: dto.reason_for_leaving,
      },
    });
  }

  async getStudentProfile(id: string) {
    const student = await this.prisma.students.findUnique({
      where: { id },
      include: {
        admission_session: {
          select: {
            id: true,
            session_name: true,
          },
        },
        admission_class: {
          select: {
            id: true,
            class_name: true,
            class_code: true,
          },
        },
        student_guardians: {
          include: {
            guardians: {
              select: {
                id: true,
                first_name: true,
                middle_name: true,
                last_name: true,
                phone: true,
                alternate_phone: true,
                email: true,
                occupation: true,
                address: true,
                is_active: true,
              },
            },
          },
        },
        student_addresses: true,
        student_previous_school: true,
      },
    });

    if (!student) {
      throw new NotFoundException("Student not found.");
    }

    const profileCompletion = this.calculateProfileCompletion(student);

    return {
      ...student,
      profile_completion: profileCompletion,
    };
  }

  async updateStudent(id: string, dto: UpdateStudentDto) {
    const existingStudent = await this.prisma.students.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingStudent) {
      throw new NotFoundException("Student not found.");
    }

    const data: Prisma.studentsUpdateInput = {
      ...(dto.first_name !== undefined && {
        first_name: dto.first_name.trim(),
      }),
      ...(dto.middle_name !== undefined && {
        middle_name: dto.middle_name?.trim() || null,
      }),
      ...(dto.last_name !== undefined && {
        last_name: dto.last_name?.trim() || null,
      }),
      ...(dto.date_of_birth !== undefined && {
        date_of_birth: new Date(`${dto.date_of_birth}T00:00:00.000Z`),
      }),
      ...(dto.gender !== undefined && {
        gender: dto.gender,
      }),
      ...(dto.blood_group !== undefined && {
        blood_group: dto.blood_group?.trim() || null,
      }),
      ...(dto.mobile_number !== undefined && {
        mobile_number: dto.mobile_number?.trim() || null,
      }),
      ...(dto.email !== undefined && {
        email: dto.email?.trim() || null,
      }),
      ...(dto.nationality !== undefined && {
        nationality: dto.nationality?.trim() || "Indian",
      }),
      ...(dto.religion !== undefined && {
        religion: dto.religion?.trim() || null,
      }),
      ...(dto.mother_tongue !== undefined && {
        mother_tongue: dto.mother_tongue?.trim() || null,
      }),
    };

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        "At least one student field must be provided for update.",
      );
    }

    return this.prisma.students.update({
      where: { id },
      data,
    });
  }

  async markStudentFullyRegistered(
    actorAdminId: string,
    id: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Lock the student record during approval.
      const lockedStudent = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM students
        WHERE id = ${id}::uuid
        FOR UPDATE
      `;

      if (lockedStudent.length === 0) {
        throw new NotFoundException("Student not found.");
      }

      const student = await tx.students.findUnique({
        where: { id },
        include: {
          student_guardians: {
            include: {
              guardians: {
                select: {
                  is_active: true,
                  first_name: true,
                  phone: true,
                },
              },
            },
          },
          student_addresses: true,
        },
      });

      if (!student) {
        throw new NotFoundException("Student not found.");
      }

      if (student.registration_status === "Registered") {
        throw new ConflictException("Student is already fully registered.");
      }

      const profileCompletion = this.calculateProfileCompletion(student);

      if (!profileCompletion.is_complete) {
        throw new BadRequestException({
          message: "Student profile must be 100% complete before registration.",
          profile_completion: profileCompletion,
        });
      }

      const updatedStudent = await tx.students.update({
        where: { id },
        data: {
          registration_status: "Registered",
        },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "STUDENT_MARKED_FULLY_REGISTERED",
          entity_type: "STUDENT",
          entity_id: id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            previous_registration_status: "Draft",
            new_registration_status: "Registered",
            profile_completion: 100,
          },
        },
      });

      return {
        message: "Student marked as fully registered successfully.",
        student: updatedStudent,
        profile_completion: profileCompletion,
      };
    });
  }

  async deactivateStudent(id: string) {
    const existingStudent = await this.prisma.students.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existingStudent) {
      throw new NotFoundException("Student not found.");
    }

    if (existingStudent.status === "Inactive") {
      throw new BadRequestException("Student is already inactive.");
    }

    return this.prisma.students.update({
      where: { id },
      data: {
        status: "Inactive",
      },
    });
  }

  async restoreStudent(id: string) {
    const existingStudent = await this.prisma.students.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existingStudent) {
      throw new NotFoundException("Student not found.");
    }

    if (existingStudent.status === "Active") {
      throw new BadRequestException("Student is already active.");
    }

    return this.prisma.students.update({
      where: { id },
      data: {
        status: "Active",
      },
    });
  }

  private async createStudentRecord(
    tx: Prisma.TransactionClient,
    dto: CreateStudentDto,
    admissionType: AdmissionType,
    sessionId: string,
    sessionName: string,
    classId: string,
    classCode: string,
  ) {
    const sessionMatch = sessionName.match(/^(\d{4})-(\d{4})$/);

    if (!sessionMatch) {
      throw new BadRequestException(
        "Academic session name must use the YYYY-YYYY format.",
      );
    }

    const formattedSession = `${sessionMatch[1]}-${sessionMatch[2].slice(-2)}`;
    const formattedDate = dto.admission_date.split("-").reverse().join("-");

    let admissionNumber = dto.admission_number?.trim();

    if (admissionNumber) {
      const parts = admissionNumber.split("/");

      if (
        parts.length !== 5 ||
        parts[0] !== admissionType ||
        !/^\d{3,}$/.test(parts[1]) ||
        parts[2] !== formattedSession ||
        parts[3] !== classCode ||
        parts[4] !== formattedDate
      ) {
        throw new BadRequestException(
          `Manual admission number must follow ${admissionType}/SERIAL/${formattedSession}/${classCode}/${formattedDate}.`,
        );
      }

      const existing = await tx.students.findUnique({
        where: { admission_number: admissionNumber },
      });

      if (existing) {
        throw new BadRequestException(
          "This admission number is already in use.",
        );
      }
    } else {
      admissionNumber = await this.generateAdmissionNumber(
        tx,
        sessionId,
        admissionType,
        formattedSession,
        classCode,
        formattedDate,
      );
    }

    return tx.students.create({
      data: {
        admission_number: admissionNumber,
        admission_type: admissionType,
        admission_session_id: sessionId,
        admission_class_id: classId,
        first_name: dto.first_name.trim(),
        middle_name: dto.middle_name?.trim() || null,
        last_name: dto.last_name?.trim() || null,
        date_of_birth: new Date(`${dto.date_of_birth}T00:00:00.000Z`),
        gender: dto.gender,
        admission_date: new Date(`${dto.admission_date}T00:00:00.000Z`),
        blood_group: dto.blood_group?.trim() || null,
        mobile_number: dto.mobile_number || null,
        email: dto.email?.trim() || null,
        nationality: dto.nationality?.trim() || "Indian",
        religion: dto.religion?.trim() || null,
        mother_tongue: dto.mother_tongue?.trim() || null,
      },
    });
  }

  private async generateAdmissionNumber(
    tx: Prisma.TransactionClient,
    sessionId: string,
    admissionType: AdmissionType,
    formattedSession: string,
    classCode: string,
    formattedDate: string,
  ): Promise<string> {
    while (true) {
      const rows = await tx.$queryRaw<Array<{ last_serial: number }>>`
        INSERT INTO student_admission_number_sequences (
          session_id,
          admission_type,
          last_serial
        )
        VALUES (
          ${sessionId}::uuid,
          ${admissionType},
          1
        )
        ON CONFLICT (session_id, admission_type)
        DO UPDATE SET
          last_serial = student_admission_number_sequences.last_serial + 1,
          updated_at = NOW()
        RETURNING last_serial
      `;

      const serial = rows[0]?.last_serial;

      if (!serial) {
        throw new Error("Could not allocate an admission number serial.");
      }

      const candidate = [
        admissionType,
        String(serial).padStart(3, "0"),
        formattedSession,
        classCode,
        formattedDate,
      ].join("/");

      const existing = await tx.students.findUnique({
        where: { admission_number: candidate },
        select: { id: true },
      });

      if (!existing) {
        return candidate;
      }
    }
  }
}
