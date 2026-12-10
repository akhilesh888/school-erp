import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { SchoolProfileController } from "./school-profile.controller.js";
import { SchoolProfileService } from "./school-profile.service.js";

@Module({
  imports: [AuthModule],
  controllers: [SchoolProfileController],
  providers: [SchoolProfileService],
})
export class SchoolProfileModule {}
