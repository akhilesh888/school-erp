import { IsUUID } from "class-validator";

export class CreateStudentSubjectDto {
  @IsUUID()
  student_enrollment_id!: string;

  @IsUUID()
  class_subject_id!: string;
}
