import { IsOptional, IsString, Matches, MaxLength } from "class-validator";

export class UploadStudentDocumentDto {
  @IsString()
  @Matches(/^[A-Za-z][A-Za-z0-9 _-]*$/)
  @MaxLength(50)
  document_type!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  document_number?: string;
}
