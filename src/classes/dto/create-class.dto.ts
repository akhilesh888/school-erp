import {
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreateClassDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/\S/, { message: "Class name cannot be blank." })
  class_name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[A-Z0-9_-]+$/, {
    message:
      "Class code must contain only uppercase letters, numbers, underscores, or hyphens.",
  })
  class_code!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  display_order!: number;
}
