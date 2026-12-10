import { IsUUID } from "class-validator";
import { CreateStudentDto } from "./create-student.dto.js";

export class CreateDirectStudentDto extends CreateStudentDto {
  @IsUUID()
  admission_class_id!: string;
}
