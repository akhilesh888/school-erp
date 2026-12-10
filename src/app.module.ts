import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { RbacModule } from "./rbac/rbac.module.js";
import { AdminUsersModule } from "./admin-users/admin-users.module.js";
import { AcademicSessionsModule } from "./academic-sessions/academic-sessions.module.js";
import { StudentsModule } from "./students/students.module.js";
import { StudentDocumentsModule } from "./student-documents/student-documents.module.js";
import { ClassesModule } from "./classes/classes.module.js";
import { SectionsModule } from "./sections/sections.module.js";
import { StudentEnrollmentsModule } from "./student-enrollments/student-enrollments.module.js";
import { SubjectsModule } from "./subjects/subjects.module.js";
import { ClassSubjectsModule } from "./class-subjects/class-subjects.module.js";
import { StudentSubjectsModule } from "./student-subjects/student-subjects.module.js";
import { ClassSubjectComponentsModule } from "./class-subject-components/class-subject-components.module.js";
import { ExaminationTypesModule } from "./examination-types/examination-types.module.js";
import { ExaminationsModule } from "./examinations/examinations.module.js";
import { SchoolProfileModule } from "./school-profile/school-profile.module.js";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: (config) => {
        const databaseUrl = config.DATABASE_URL;

        if (typeof databaseUrl !== "string" || !databaseUrl) {
          throw new Error("DATABASE_URL is required.");
        }

        const parsedUrl = new URL(databaseUrl);

        if (!["postgresql:", "postgres:"].includes(parsedUrl.protocol)) {
          throw new Error("DATABASE_URL must use PostgreSQL.");
        }

        if (config.PORT !== undefined && !/^\d+$/.test(String(config.PORT))) {
          throw new Error("PORT must be a valid number.");
        }

        return config;
      },
    }),
    PrismaModule,
    AuthModule,
    RbacModule,
    AdminUsersModule,
    AcademicSessionsModule,
    ClassesModule,
    SectionsModule,
    SubjectsModule,
    StudentEnrollmentsModule,
    StudentsModule,
    ClassSubjectsModule,
    StudentDocumentsModule,
    StudentSubjectsModule,
    ClassSubjectComponentsModule,
    ExaminationTypesModule,
    ExaminationsModule,
    SchoolProfileModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
