import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ClassSubjectsController } from "./class-subjects.controller.js";
import { ClassSubjectsService } from "./class-subjects.service.js";

@Module({
  imports: [AuthModule],
  controllers: [ClassSubjectsController],
  providers: [ClassSubjectsService],
})
export class ClassSubjectsModule {}
