import { Transform } from "class-transformer";
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from "class-validator";

export class CreateExaminationTimetableDto {
  @IsUUID()
  examination_component_id!: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "Exam date must use YYYY-MM-DD format.",
  })
  exam_date!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: "Start time must use HH:mm format.",
  })
  start_time!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: "End time must use HH:mm format.",
  })
  end_time!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  instructions?: string;
}
