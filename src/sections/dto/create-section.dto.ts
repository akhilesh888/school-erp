import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreateSectionDto {
  @IsUUID()
  academic_session_id!: string;

  @IsUUID()
  class_id!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Matches(/\S/, { message: "Section name cannot be blank." })
  section_name!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  display_order!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;
}
