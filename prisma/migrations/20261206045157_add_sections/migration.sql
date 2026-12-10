-- CreateTable
CREATE TABLE "sections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_session_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "section_name" VARCHAR(20) NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_sections_session_class" ON "sections"("academic_session_id", "class_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sections_session_class_name" ON "sections"("academic_session_id", "class_id", "section_name");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sections_session_class_order" ON "sections"("academic_session_id", "class_id", "display_order");

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
