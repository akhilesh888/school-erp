import { IsIn } from "class-validator";

export class ChangeSectionStatusDto {
  @IsIn(["Active", "Inactive"])
  status!: "Active" | "Inactive";
}
