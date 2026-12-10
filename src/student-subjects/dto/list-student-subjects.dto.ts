import { Type } from "class-transformer";
import { IsIn, IsOptional, IsUUID, Max, Min } from "class-validator";

export class ListStudentSubjectsDto {
  @IsUUID()
  student_enrollment_id!: string;

  @IsOptional()
  @IsIn(["Compulsory", "Optional", "Extra"])
  subject_type?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
