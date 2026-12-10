import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class UpdateSubjectDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/, { message: "Subject name cannot be blank." })
  subject_name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[A-Z0-9_-]+$/, {
    message:
      "Subject code must contain only uppercase letters, numbers, underscores, or hyphens.",
  })
  subject_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
