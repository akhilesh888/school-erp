-- AlterTable
ALTER TABLE "public"."student_guardians" ADD COLUMN     "is_emergency_contact" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "public"."students" ADD COLUMN     "admission_class_id" UUID NOT NULL,
ADD COLUMN     "admission_session_id" UUID NOT NULL,
ADD COLUMN     "admission_type" VARCHAR(10) NOT NULL,
ALTER COLUMN "admission_number" SET DATA TYPE VARCHAR(50);

-- CreateTable
CREATE TABLE "public"."student_admission_number_sequences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "admission_type" VARCHAR(10) NOT NULL,
    "last_serial" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_admission_number_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "student_admission_sequences_session_type_key" ON "public"."student_admission_number_sequences"("session_id" ASC, "admission_type" ASC);

-- CreateIndex
CREATE INDEX "idx_guardians_phone" ON "public"."guardians"("phone" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "unique_emergency_contact_per_student" ON "public"."student_guardians"("student_id" ASC) WHERE (is_emergency_contact = true);

-- AddForeignKey
ALTER TABLE "public"."student_admission_number_sequences" ADD CONSTRAINT "student_admission_number_sequences_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."academic_sessions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."students" ADD CONSTRAINT "students_admission_class_fkey" FOREIGN KEY ("admission_class_id") REFERENCES "public"."classes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."students" ADD CONSTRAINT "students_admission_session_fkey" FOREIGN KEY ("admission_session_id") REFERENCES "public"."academic_sessions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
