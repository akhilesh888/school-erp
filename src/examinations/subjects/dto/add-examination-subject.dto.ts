import { IsUUID } from "class-validator";

export class AddExaminationSubjectDto {
  @IsUUID()
  class_subject_id!: string;
}
