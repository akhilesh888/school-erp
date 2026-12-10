import { IsIn } from "class-validator";

export class UpdateClassSubjectDto {
  @IsIn(["Compulsory", "Optional", "Extra"])
  subject_type!: "Compulsory" | "Optional" | "Extra";
}
