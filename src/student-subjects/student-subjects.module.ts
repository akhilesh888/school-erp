import { Module } from "@nestjs/common";

import { StudentSubjectsController } from "./student-subjects.controller.js";
import { StudentSubjectsService } from "./student-subjects.service.js";

import { AuthModule } from "../auth/auth.module.js";

@Module({
  imports: [AuthModule],
  controllers: [StudentSubjectsController],
  providers: [StudentSubjectsService],
  exports: [StudentSubjectsService],
})
export class StudentSubjectsModule {}
