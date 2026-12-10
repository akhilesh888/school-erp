import {
  IsDateString,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateAcademicSessionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Matches(/\S/, { message: "Session name cannot be blank." })
  session_name!: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "Start date must use YYYY-MM-DD format.",
  })
  start_date!: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "End date must use YYYY-MM-DD format.",
  })
  end_date!: string;
}
