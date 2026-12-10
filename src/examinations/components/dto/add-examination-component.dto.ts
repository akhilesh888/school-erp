import { IsUUID } from "class-validator";

export class AddExaminationComponentDto {
  @IsUUID()
  class_subject_component_id!: string;
}
