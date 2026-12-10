import { IsIn } from "class-validator";

export class ChangeClassStatusDto {
  @IsIn(["Active", "Inactive"])
  status!: "Active" | "Inactive";
}
