import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { SectionsController } from "./sections.controller.js";
import { SectionsService } from "./sections.service.js";

@Module({
  imports: [AuthModule],
  controllers: [SectionsController],
  providers: [SectionsService],
})
export class SectionsModule {}
