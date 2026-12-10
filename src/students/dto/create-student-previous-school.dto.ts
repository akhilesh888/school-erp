import { IsDateString, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateStudentPreviousSchoolDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  previous_school_name?: string;

  @IsOptional()
  @IsString()
  previous_school_address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  last_class_attended?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  previous_academic_year?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  tc_number?: string;

  @IsOptional()
  @IsDateString()
  tc_issue_date?: string;

  @IsOptional()
  @IsString()
  tc_document_key?: string;

  @IsOptional()
  @IsString()
  reason_for_leaving?: string;
}
