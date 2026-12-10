import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateStudentAddressDto {
  @IsIn(["Current", "Permanent"])
  address_type!: "Current" | "Permanent";

  @IsOptional()
  @IsString()
  @MaxLength(100)
  house_flat_no?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(255)
  street_locality!: string;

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

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  district!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  state!: string;

  @IsString()
  @Matches(/^[1-9][0-9]{5}$/, {
    message: "PIN code must be a valid 6-digit Indian PIN code.",
  })
  pin_code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;
}
