import { IsIn } from "class-validator";

export class ChangeSubjectStatusDto {
  @IsIn(["Active", "Inactive"])
  status!: "Active" | "Inactive";
}
