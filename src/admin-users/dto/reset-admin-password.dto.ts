import { IsString, MinLength, MaxLength } from "class-validator";

export class ResetAdminPasswordDto {
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  temporaryPassword!: string;
}
