-- CreateTable
CREATE TABLE "examination_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type_name" VARCHAR(50) NOT NULL,
    "type_code" VARCHAR(30) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examinations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_session_id" UUID NOT NULL,
    "examination_type_id" UUID NOT NULL,
    "examination_name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "instructions" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_classes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "examination_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "examination_class_id" UUID NOT NULL,
    "class_subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_components" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "examination_subject_id" UUID NOT NULL,
    "class_subject_component_id" UUID NOT NULL,
    "component_name" VARCHAR(50) NOT NULL,
    "maximum_marks" DECIMAL(7,2) NOT NULL,
    "passing_marks" DECIMAL(7,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_timetable" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "examination_component_id" UUID NOT NULL,
    "exam_date" DATE NOT NULL,
    "start_time" TIME(0) NOT NULL,
    "end_time" TIME(0) NOT NULL,
    "instructions" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_timetable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_timetable_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "examination_timetable_id" UUID NOT NULL,
    "previous_exam_date" DATE NOT NULL,
    "previous_start_time" TIME(0) NOT NULL,
    "previous_end_time" TIME(0) NOT NULL,
    "new_exam_date" DATE NOT NULL,
    "new_start_time" TIME(0) NOT NULL,
    "new_end_time" TIME(0) NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "changed_by_admin_user_id" UUID NOT NULL,
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_timetable_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_types_name" ON "examination_types"("type_name");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_types_code" ON "examination_types"("type_code");

-- CreateIndex
CREATE INDEX "idx_examinations_session_status" ON "examinations"("academic_session_id", "status");

-- CreateIndex
CREATE INDEX "idx_examinations_type" ON "examinations"("examination_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examinations_session_name" ON "examinations"("academic_session_id", "examination_name");

-- CreateIndex
CREATE INDEX "idx_examination_classes_class" ON "examination_classes"("class_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_classes_exam_class" ON "examination_classes"("examination_id", "class_id");

-- CreateIndex
CREATE INDEX "idx_examination_subjects_class_subject" ON "examination_subjects"("class_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_subjects_exam_class_subject" ON "examination_subjects"("examination_class_id", "class_subject_id");

-- CreateIndex
CREATE INDEX "idx_examination_components_source" ON "examination_components"("class_subject_component_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_components_subject_component" ON "examination_components"("examination_subject_id", "class_subject_component_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_examination_timetable_component" ON "examination_timetable"("examination_component_id");

-- CreateIndex
CREATE INDEX "idx_examination_timetable_history_timetable" ON "examination_timetable_history"("examination_timetable_id", "changed_at");

-- CreateIndex
CREATE INDEX "idx_examination_timetable_history_admin" ON "examination_timetable_history"("changed_by_admin_user_id");

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_examination_type_id_fkey" FOREIGN KEY ("examination_type_id") REFERENCES "examination_types"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_classes" ADD CONSTRAINT "examination_classes_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_classes" ADD CONSTRAINT "examination_classes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_subjects" ADD CONSTRAINT "examination_subjects_examination_class_id_fkey" FOREIGN KEY ("examination_class_id") REFERENCES "examination_classes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_subjects" ADD CONSTRAINT "examination_subjects_class_subject_id_fkey" FOREIGN KEY ("class_subject_id") REFERENCES "class_subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_components" ADD CONSTRAINT "examination_components_examination_subject_id_fkey" FOREIGN KEY ("examination_subject_id") REFERENCES "examination_subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_components" ADD CONSTRAINT "examination_components_class_subject_component_id_fkey" FOREIGN KEY ("class_subject_component_id") REFERENCES "class_subject_components"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_timetable" ADD CONSTRAINT "examination_timetable_examination_component_id_fkey" FOREIGN KEY ("examination_component_id") REFERENCES "examination_components"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_timetable_history" ADD CONSTRAINT "examination_timetable_history_examination_timetable_id_fkey" FOREIGN KEY ("examination_timetable_id") REFERENCES "examination_timetable"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "examination_timetable_history" ADD CONSTRAINT "examination_timetable_history_changed_by_admin_user_id_fkey" FOREIGN KEY ("changed_by_admin_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;



-- Examination type validation
ALTER TABLE "examination_types"
ADD CONSTRAINT "chk_examination_types_name_not_empty"
CHECK (length(trim("type_name")) > 0);

ALTER TABLE "examination_types"
ADD CONSTRAINT "chk_examination_types_code_not_empty"
CHECK (length(trim("type_code")) > 0);

-- Examination validation
ALTER TABLE "examinations"
ADD CONSTRAINT "chk_examinations_status"
CHECK ("status" IN ('Draft', 'Scheduled', 'Completed', 'Cancelled'));

ALTER TABLE "examinations"
ADD CONSTRAINT "chk_examinations_date_range"
CHECK ("end_date" >= "start_date");

ALTER TABLE "examinations"
ADD CONSTRAINT "chk_examinations_name_not_empty"
CHECK (length(trim("examination_name")) > 0);

-- Examination component marks validation
ALTER TABLE "examination_components"
ADD CONSTRAINT "chk_examination_components_maximum_marks"
CHECK ("maximum_marks" > 0);

ALTER TABLE "examination_components"
ADD CONSTRAINT "chk_examination_components_passing_marks"
CHECK (
  "passing_marks" IS NULL
  OR ("passing_marks" >= 0 AND "passing_marks" <= "maximum_marks")
);

-- Timetable validation
ALTER TABLE "examination_timetable"
ADD CONSTRAINT "chk_examination_timetable_time_range"
CHECK ("end_time" > "start_time");

-- Rescheduling history validation
ALTER TABLE "examination_timetable_history"
ADD CONSTRAINT "chk_examination_timetable_history_reason"
CHECK (length(trim("reason")) > 0);
