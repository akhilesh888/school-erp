import { IsIn } from "class-validator";

export class ChangeClassSubjectComponentStatusDto {
  @IsIn(["Active", "Inactive"])
  status!: "Active" | "Inactive";
}
