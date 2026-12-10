import { IsString, IsNotEmpty, MaxLength, IsOptional } from "class-validator";

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  roleName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
