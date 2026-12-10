import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ClassSubjectComponentsController } from "./class-subject-components.controller.js";
import { ClassSubjectComponentsService } from "./class-subject-components.service.js";

@Module({
  imports: [AuthModule],
  controllers: [ClassSubjectComponentsController],
  providers: [ClassSubjectComponentsService],
})
export class ClassSubjectComponentsModule {}
