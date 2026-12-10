import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsUUID,
} from "class-validator";

export class AssignRolePermissionsDto {
  @IsDefined()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsUUID("4", { each: true })
  permissionIds!: string[];
}
