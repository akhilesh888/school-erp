import { PartialType, OmitType } from "@nestjs/mapped-types";
import { CreateStudentDto } from "./create-student.dto.js";

export class UpdateStudentDto extends PartialType(
  OmitType(CreateStudentDto, ["admission_number", "admission_date"] as const),
) {}
