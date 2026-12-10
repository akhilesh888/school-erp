import { IsIn, IsString } from "class-validator";

export class ChangeExaminationTypeStatusDto {
  @IsString()
  @IsIn(["Active", "Inactive"])
  status: string;
}
