import { Transform } from "class-transformer";
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class ChangeExaminationStatusDto {
  @IsIn(["Draft", "Scheduled", "Completed", "Cancelled"])
  status!: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;
}
