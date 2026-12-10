import { IsIn } from "class-validator";

export class ChangeClassSubjectStatusDto {
  @IsIn(["Active", "Inactive"])
  status!: "Active" | "Inactive";
}
