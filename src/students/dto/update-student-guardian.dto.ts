import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class UpdateStudentGuardianDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  relationship?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsBoolean()
  is_emergency_contact?: boolean;
}
