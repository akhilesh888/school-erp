import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { StudentEnrollmentsController } from "./student-enrollments.controller.js";
import { StudentEnrollmentsService } from "./student-enrollments.service.js";

@Module({
  imports: [AuthModule],
  controllers: [StudentEnrollmentsController],
  providers: [StudentEnrollmentsService],
})
export class StudentEnrollmentsModule {}
