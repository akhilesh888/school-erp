import { IsUUID } from "class-validator";

export class AddExaminationClassDto {
  @IsUUID()
  class_id!: string;
}
