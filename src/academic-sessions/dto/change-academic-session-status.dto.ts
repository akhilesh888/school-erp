import { IsIn } from "class-validator";

export class ChangeAcademicSessionStatusDto {
  @IsIn(["Active", "Completed"])
  status!: "Active" | "Completed";
}
