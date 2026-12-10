import { Type } from "class-transformer";
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class ListStudentsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  admission_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsIn(["Male", "Female"])
  gender?: "Male" | "Female";

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date_of_birth_from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date_of_birth_to?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  admission_date_from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  admission_date_to?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  blood_group?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[6-9][0-9]{9}$/)
  mobile_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsIn(["Active", "Inactive"])
  status?: "Active" | "Inactive";

  @IsOptional()
  @IsIn(["Draft", "Registered"])
  registration_status?: "Draft" | "Registered";

  @IsOptional()
  @IsIn([
    "admission_number",
    "first_name",
    "date_of_birth",
    "admission_date",
    "gender",
    "blood_group",
    "mobile_number",
    "email",
    "status",
    "registration_status",
    "created_at",
  ])
  sort_by = "created_at";

  @IsOptional()
  @IsIn(["asc", "desc"])
  sort_order: "asc" | "desc" = "desc";
}
