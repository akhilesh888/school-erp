import {
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateStudentDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/\S/, { message: "Admission number cannot be blank." })
  admission_number?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/, { message: "First name cannot be blank." })
  first_name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  middle_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  last_name?: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date_of_birth!: string;

  @IsIn(["Male", "Female"])
  gender!: "Male" | "Female";

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  admission_date!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  blood_group?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[6-9][0-9]{9}$/, {
    message: "Mobile number must be a valid 10-digit Indian mobile number.",
  })
  mobile_number?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  nationality?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  religion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  mother_tongue?: string;
}
