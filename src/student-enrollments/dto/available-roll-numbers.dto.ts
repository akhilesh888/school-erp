import { IsUUID } from "class-validator";

export class AvailableRollNumbersDto {
  @IsUUID()
  academic_session_id!: string;

  @IsUUID()
  class_id!: string;

  @IsUUID()
  section_id!: string;
}
