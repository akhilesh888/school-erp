import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class UpdateStudentAddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  house_flat_no?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  street_locality?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  post_office?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  police_station?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  block_tehsil?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[1-9][0-9]{5}$/, {
    message: "PIN code must be a valid 6-digit Indian PIN code.",
  })
  pin_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;
}
