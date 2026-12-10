import { IsIn, IsUUID } from "class-validator";

export class CreateClassSubjectDto {
  @IsUUID()
  academic_session_id!: string;

  @IsUUID()
  class_id!: string;

  @IsUUID()
  subject_id!: string;

  @IsIn(["Compulsory", "Optional", "Extra"])
  subject_type!: "Compulsory" | "Optional" | "Extra";
}
