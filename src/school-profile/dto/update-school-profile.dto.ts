import { PartialType } from "@nestjs/mapped-types";
import { SaveSchoolProfileDto } from "./save-school-profile.dto.js";

export class UpdateSchoolProfileDto extends PartialType(SaveSchoolProfileDto) {}
