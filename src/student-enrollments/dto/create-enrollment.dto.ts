import { Type } from "class-transformer";
import { IsInt, IsOptional, IsUUID, Min } from "class-validator";

export class CreateEnrollmentDto {
  @IsUUID()
  student_id!: string;

  @IsUUID()
  academic_session_id!: string;

  @IsUUID()
  class_id!: string;

  @IsUUID()
  section_id!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roll_number?: number;
}
