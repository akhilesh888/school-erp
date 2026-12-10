import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { AcademicSessionsController } from "./academic-sessions.controller.js";
import { AcademicSessionsService } from "./academic-sessions.service.js";

@Module({
  imports: [AuthModule],
  controllers: [AcademicSessionsController],
  providers: [AcademicSessionsService],
})
export class AcademicSessionsModule {}
