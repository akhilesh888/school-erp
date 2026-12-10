-- CreateTable
CREATE TABLE "subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subject_code" VARCHAR(20) NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_session_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "subject_type" VARCHAR(20) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "class_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_enrollment_id" UUID NOT NULL,
    "class_subject_id" UUID NOT NULL,
    "subject_type" VARCHAR(20) NOT NULL,
    "assignment_source" VARCHAR(20) NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_subject_components" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_subject_id" UUID NOT NULL,
    "component_name" VARCHAR(50) NOT NULL,
    "maximum_marks" DECIMAL(7,2) NOT NULL,
    "passing_marks" DECIMAL(7,2),
    "display_order" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "class_subject_components_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "subjects_subject_code_key" ON "subjects"("subject_code");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_subject_name_key" ON "subjects"("subject_name");

-- CreateIndex
CREATE INDEX "idx_class_subjects_session_class" ON "class_subjects"("academic_session_id", "class_id");

-- CreateIndex
CREATE INDEX "idx_class_subjects_subject" ON "class_subjects"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_class_subjects_session_class_subject" ON "class_subjects"("academic_session_id", "class_id", "subject_id");

-- CreateIndex
CREATE INDEX "idx_student_subjects_class_subject" ON "student_subjects"("class_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_student_subjects_enrollment_class_subject" ON "student_subjects"("student_enrollment_id", "class_subject_id");

-- CreateIndex
CREATE INDEX "idx_class_subject_components_class_subject" ON "class_subject_components"("class_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_class_subject_components_subject_name" ON "class_subject_components"("class_subject_id", "component_name");

-- CreateIndex
CREATE UNIQUE INDEX "uq_class_subject_components_subject_order" ON "class_subject_components"("class_subject_id", "display_order");

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_subjects" ADD CONSTRAINT "student_subjects_student_enrollment_id_fkey" FOREIGN KEY ("student_enrollment_id") REFERENCES "student_enrollments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_subjects" ADD CONSTRAINT "student_subjects_class_subject_id_fkey" FOREIGN KEY ("class_subject_id") REFERENCES "class_subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "class_subject_components" ADD CONSTRAINT "class_subject_components_class_subject_id_fkey" FOREIGN KEY ("class_subject_id") REFERENCES "class_subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- Add database validation constraints
ALTER TABLE "class_subjects"
ADD CONSTRAINT "chk_class_subjects_subject_type"
CHECK ("subject_type" IN ('Compulsory', 'Optional', 'Extra'));

ALTER TABLE "student_subjects"
ADD CONSTRAINT "chk_student_subjects_subject_type"
CHECK ("subject_type" IN ('Compulsory', 'Optional', 'Extra'));

ALTER TABLE "student_subjects"
ADD CONSTRAINT "chk_student_subjects_assignment_source"
CHECK ("assignment_source" IN ('Automatic', 'Manual'));

ALTER TABLE "class_subject_components"
ADD CONSTRAINT "chk_class_subject_components_maximum_marks"
CHECK ("maximum_marks" > 0);

ALTER TABLE "class_subject_components"
ADD CONSTRAINT "chk_class_subject_components_passing_marks"
CHECK ("passing_marks" IS NULL OR ("passing_marks" >= 0 AND "passing_marks" <= "maximum_marks"));

ALTER TABLE "class_subject_components"
ADD CONSTRAINT "chk_class_subject_components_display_order"
CHECK ("display_order" > 0);
