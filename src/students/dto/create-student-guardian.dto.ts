import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";

export class CreateStudentGuardianDto {
  @IsOptional()
  @IsUUID()
  guardian_id?: string;

  @ValidateIf((o) => !o.guardian_id)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  first_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  middle_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  last_name?: string;

  @ValidateIf((o) => !o.guardian_id)
  @IsString()
  @Matches(/^[6-9][0-9]{9}$/, {
    message: "Guardian phone must be a valid 10-digit Indian mobile number.",
  })
  phone?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[6-9][0-9]{9}$/)
  alternate_phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  occupation?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  relationship!: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsBoolean()
  is_emergency_contact?: boolean;
}
