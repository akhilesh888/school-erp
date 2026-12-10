import {
  IsString,
  IsNotEmpty,
  MaxLength,
  Matches,
  IsOptional,
} from "class-validator";

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  roleName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[A-Z][A-Z0-9_]*$/, {
    message:
      "roleCode must contain uppercase letters, numbers, and underscores, and start with a letter.",
  })
  roleCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
