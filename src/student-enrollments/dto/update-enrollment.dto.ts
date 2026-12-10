import { IsInt, IsOptional, IsUUID, Min } from "class-validator";

export class UpdateEnrollmentDto {
  @IsOptional()
  @IsUUID()
  section_id?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  roll_number?: number;
}
