import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ExaminationTypesController } from "./examination-types.controller.js";
import { ExaminationTypesService } from "./examination-types.service.js";

@Module({
  imports: [AuthModule],
  controllers: [ExaminationTypesController],
  providers: [ExaminationTypesService],
})
export class ExaminationTypesModule {}
