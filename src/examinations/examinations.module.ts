import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ExaminationsController } from "./examinations.controller.js";
import { ExaminationsService } from "./examinations.service.js";
import { ExaminationClassesService } from "./classes/examination-classes.service.js";
import { ExaminationClassesController } from "./classes/examination-classes.controller.js";
import { ExaminationSubjectsService } from "./subjects/examination-subjects.service.js";
import { ExaminationSubjectsController } from "./subjects/examination-subjects.controller.js";
import { ExaminationComponentsService } from "./components/examination-components.service.js";
import { ExaminationComponentsController } from "./components/examination-components.controller.js";
import { ExaminationTimetableService } from "./timetable/examination-timetable.service.js";
import { ExaminationTimetableController } from "./timetable/examination-timetable.controller.js";

@Module({
  imports: [AuthModule],
  controllers: [
    ExaminationsController,
    ExaminationClassesController,
    ExaminationSubjectsController,
    ExaminationComponentsController,
    ExaminationTimetableController,
  ],
  providers: [
    ExaminationsService,
    ExaminationClassesService,
    ExaminationSubjectsService,
    ExaminationComponentsService,
    ExaminationTimetableService,
  ],
})
export class ExaminationsModule {}
