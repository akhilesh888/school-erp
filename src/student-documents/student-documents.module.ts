import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { StudentDocumentsController } from "./student-documents.controller.js";
import { StudentDocumentsService } from "./student-documents.service.js";

@Module({
  imports: [AuthModule],
  controllers: [StudentDocumentsController],
  providers: [StudentDocumentsService],
})
export class StudentDocumentsModule {}
