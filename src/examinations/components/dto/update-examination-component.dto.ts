import { Type } from "class-transformer";
import { IsNumber, IsOptional, Min } from "class-validator";

export class UpdateExaminationComponentDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  maximum_marks?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  passing_marks?: number | null;
}
