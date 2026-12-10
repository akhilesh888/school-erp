import { Type, Transform } from "class-transformer";
import {
  IsInt,
  IsUUID,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreateClassSubjectComponentDto {
  @IsUUID()
  class_subject_id!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  component_name!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999.99)
  maximum_marks!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999.99)
  passing_marks?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  display_order = 1;
}
