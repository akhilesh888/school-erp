import { IsUUID } from "class-validator";
import { CreateStudentDto } from "./create-student.dto.js";

export class CreateExistingStudentDto extends CreateStudentDto {
  @IsUUID()
  admission_session_id!: string;

  @IsUUID()
  admission_class_id!: string;
}
