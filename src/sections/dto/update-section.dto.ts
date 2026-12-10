import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class UpdateSectionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Matches(/\S/, { message: "Section name cannot be blank." })
  section_name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  display_order?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;
}
