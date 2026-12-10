-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "academic_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_name" VARCHAR(20) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "academic_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_application_fields" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "field_code" VARCHAR(60) NOT NULL,
    "field_name" VARCHAR(150) NOT NULL,
    "field_group" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "is_core_required" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_application_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_application_transfers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "student_id" UUID,
    "transfer_status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "transferred_by" UUID,
    "transferred_at" TIMESTAMPTZ(6),
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_application_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_account_id" UUID NOT NULL,
    "admission_setting_id" UUID NOT NULL,
    "application_number" VARCHAR(40),
    "application_status" VARCHAR(20) NOT NULL DEFAULT 'Draft',
    "submission_processing_status" VARCHAR(20) NOT NULL DEFAULT 'NotStarted',
    "student_full_name" VARCHAR(150),
    "date_of_birth" DATE,
    "gender" VARCHAR(10),
    "photo_storage_key" TEXT,
    "photo_mime_type" VARCHAR(50),
    "photo_file_size_bytes" INTEGER,
    "nationality" VARCHAR(100) DEFAULT 'Indian',
    "religion" VARCHAR(100),
    "mother_tongue" VARCHAR(100),
    "parent_guardian_name" VARCHAR(150),
    "parent_relationship" VARCHAR(20),
    "parent_mobile" VARCHAR(10),
    "parent_email" VARCHAR(254),
    "previous_school_name" VARCHAR(200),
    "last_class_studied" VARCHAR(100),
    "sibling_student_id" VARCHAR(50),
    "sibling_relationship" VARCHAR(10),
    "permanent_same_as_correspondence" BOOLEAN NOT NULL DEFAULT false,
    "application_fee_snapshot" INTEGER,
    "payment_success_at" TIMESTAMPTZ(6),
    "agreement_accepted_at" TIMESTAMPTZ(6),
    "agreement_version" VARCHAR(20),
    "submitted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID,
    "action_code" VARCHAR(60) NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" UUID NOT NULL,
    "old_values" JSONB,
    "new_values" JSONB,
    "ip_address" INET,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_bonus_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "category_code" VARCHAR(50) NOT NULL,
    "category_name" VARCHAR(100) NOT NULL,
    "bonus_marks" INTEGER NOT NULL DEFAULT 0,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_bonus_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_document_checklist" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "document_name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_document_checklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_email_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_account_id" UUID,
    "application_id" UUID,
    "recipient_email" VARCHAR(254) NOT NULL,
    "template_code" VARCHAR(60) NOT NULL,
    "provider_code" VARCHAR(30) NOT NULL,
    "provider_message_id" VARCHAR(150),
    "delivery_status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "failure_reason" TEXT,
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_exam_marks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "admission_subject_id" UUID NOT NULL,
    "marks_obtained" INTEGER NOT NULL,
    "entered_by" UUID NOT NULL,
    "entered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_exam_marks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_exam_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "admit_card_release_at" TIMESTAMPTZ(6),
    "exam_date" DATE,
    "exam_start_time" TIME(6),
    "exam_end_time" TIME(6),
    "exam_centre_name" VARCHAR(200),
    "exam_centre_address" TEXT,
    "interview_qualifying_count" INTEGER,
    "qualification_result_publish_at" TIMESTAMPTZ(6),
    "interview_schedule_release_at" TIMESTAMPTZ(6),
    "interview_date" DATE,
    "interview_start_time" TIME(6),
    "interview_end_time" TIME(6),
    "interview_centre_name" VARCHAR(200),
    "interview_centre_address" TEXT,
    "final_merit_publish_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_exam_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_interview_marks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "marks_obtained" INTEGER NOT NULL,
    "entered_by" UUID NOT NULL,
    "entered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_interview_marks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_number_sequences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "number_type" VARCHAR(20) NOT NULL,
    "prefix" VARCHAR(30) NOT NULL,
    "next_number" INTEGER NOT NULL DEFAULT 1,
    "number_padding" INTEGER NOT NULL DEFAULT 4,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_number_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_payment_attempts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "gateway_config_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "provider_code" VARCHAR(30) NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "payment_status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "idempotency_key" VARCHAR(100) NOT NULL,
    "gateway_order_id" VARCHAR(150),
    "gateway_payment_id" VARCHAR(150),
    "transaction_reference" VARCHAR(150),
    "failure_reason" TEXT,
    "initiated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_payment_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_results" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "entrance_total_marks" INTEGER,
    "entrance_maximum_marks" INTEGER,
    "entrance_percentage" DECIMAL(5,2),
    "entrance_rank" INTEGER,
    "interview_qualification_status" VARCHAR(20),
    "interview_marks" INTEGER,
    "approved_bonus_marks" INTEGER NOT NULL DEFAULT 0,
    "final_selection_score" INTEGER,
    "final_rank" INTEGER,
    "final_selection_status" VARCHAR(20),
    "final_result_finalized" BOOLEAN NOT NULL DEFAULT false,
    "finalized_by" UUID,
    "finalized_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entrance_result_finalized" BOOLEAN NOT NULL DEFAULT false,
    "entrance_finalized_by" UUID,
    "entrance_finalized_at" TIMESTAMPTZ(6),

    CONSTRAINT "admission_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "maximum_marks" INTEGER NOT NULL,
    "display_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(254) NOT NULL,
    "email_verified_at" TIMESTAMPTZ(6) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applicant_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_account_id" UUID NOT NULL,
    "application_id" UUID,
    "notification_type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "message" TEXT NOT NULL,
    "deduplication_key" VARCHAR(150),
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applicant_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_otp_verifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(254) NOT NULL,
    "applicant_account_id" UUID,
    "challenge_token_hash" TEXT NOT NULL,
    "otp_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    "resend_available_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "invalidated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applicant_otp_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_account_id" UUID NOT NULL,
    "parent_guardian_name" VARCHAR(150) NOT NULL,
    "mobile" VARCHAR(10) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applicant_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_account_id" UUID NOT NULL,
    "session_token_hash" TEXT NOT NULL,
    "device_name" VARCHAR(150),
    "ip_address" INET,
    "user_agent" TEXT,
    "last_activity_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applicant_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_addresses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "address_type" VARCHAR(20) NOT NULL,
    "house_flat_street" VARCHAR(250),
    "village_locality" VARCHAR(150),
    "post_office" VARCHAR(150),
    "district" VARCHAR(100),
    "state" VARCHAR(100),
    "pin_code" VARCHAR(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_bonus_claims" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "bonus_config_id" UUID NOT NULL,
    "verification_status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "approved_bonus_marks" INTEGER NOT NULL DEFAULT 0,
    "verified_by" UUID,
    "verified_at" TIMESTAMPTZ(6),
    "admin_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_bonus_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_duplicate_reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "matched_application_id" UUID,
    "matched_student_id" UUID,
    "review_status" VARCHAR(30) NOT NULL DEFAULT 'Pending',
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_duplicate_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_field_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_setting_id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_field_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_name" VARCHAR(50) NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "class_code" VARCHAR(20) NOT NULL,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guardians" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "middle_name" VARCHAR(100),
    "last_name" VARCHAR(100),
    "phone" VARCHAR(15) NOT NULL,
    "alternate_phone" VARCHAR(15),
    "email" VARCHAR(150),
    "occupation" VARCHAR(100),
    "address" TEXT,
    "aadhaar_encrypted" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guardians_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_gateway_configs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_code" VARCHAR(30) NOT NULL,
    "provider_name" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "merchant_account_id" VARCHAR(150),
    "public_key_reference" TEXT,
    "secret_key_reference" TEXT,
    "webhook_secret_reference" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_gateway_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_webhook_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "gateway_config_id" UUID NOT NULL,
    "provider_code" VARCHAR(30) NOT NULL,
    "provider_event_id" VARCHAR(150) NOT NULL,
    "event_type" VARCHAR(100) NOT NULL,
    "payload_hash" VARCHAR(128) NOT NULL,
    "signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "processing_status" VARCHAR(20) NOT NULL DEFAULT 'Received',
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "processing_error" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_class_admission_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "is_admission_open" BOOLEAN NOT NULL DEFAULT false,
    "application_start_date" DATE,
    "application_last_date" DATE,
    "extension_reason" TEXT,
    "application_fee" INTEGER,
    "total_seats" INTEGER,
    "maximum_waitlist" INTEGER NOT NULL DEFAULT 0,
    "interview_enabled" BOOLEAN NOT NULL DEFAULT false,
    "interview_max_marks" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "session_class_admission_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_addresses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "address_type" VARCHAR(20) NOT NULL,
    "house_flat_no" VARCHAR(100),
    "street_locality" TEXT NOT NULL,
    "post_office" VARCHAR(100),
    "police_station" VARCHAR(100),
    "block_tehsil" VARCHAR(100),
    "district" VARCHAR(100) NOT NULL,
    "state" VARCHAR(100) NOT NULL,
    "pin_code" VARCHAR(10) NOT NULL,
    "country" VARCHAR(100) NOT NULL DEFAULT 'India',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_guardians" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "guardian_id" UUID NOT NULL,
    "relationship" VARCHAR(50) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_guardians_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_previous_school" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "previous_school_name" VARCHAR(200),
    "previous_school_address" TEXT,
    "last_class_attended" VARCHAR(50),
    "previous_academic_year" VARCHAR(20),
    "tc_number" VARCHAR(50),
    "tc_issue_date" DATE,
    "tc_document_key" TEXT,
    "reason_for_leaving" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_previous_school_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admission_number" VARCHAR(30) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "middle_name" VARCHAR(100),
    "last_name" VARCHAR(100),
    "date_of_birth" DATE NOT NULL,
    "gender" VARCHAR(10) NOT NULL,
    "admission_date" DATE NOT NULL,
    "blood_group" VARCHAR(5),
    "status" VARCHAR(20) NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "registration_status" VARCHAR(20) NOT NULL DEFAULT 'Draft',
    "mobile_number" VARCHAR(15),
    "email" VARCHAR(150),
    "nationality" VARCHAR(50) NOT NULL DEFAULT 'Indian',
    "religion" VARCHAR(50),
    "mother_tongue" VARCHAR(50),

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "academic_sessions_session_name_key" ON "academic_sessions"("session_name");

-- CreateIndex
CREATE UNIQUE INDEX "one_active_academic_session" ON "academic_sessions"("status") WHERE ((status)::text = 'Active'::text);

-- CreateIndex
CREATE UNIQUE INDEX "admission_application_fields_code_unique" ON "admission_application_fields"("field_code");

-- CreateIndex
CREATE INDEX "idx_admission_fields_active" ON "admission_application_fields"("is_active");

-- CreateIndex
CREATE INDEX "idx_admission_fields_group_order" ON "admission_application_fields"("field_group", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_application_transfer" ON "admission_application_transfers"("application_id");

-- CreateIndex
CREATE INDEX "idx_application_transfers_status" ON "admission_application_transfers"("transfer_status");

-- CreateIndex
CREATE INDEX "idx_application_transfers_student" ON "admission_application_transfers"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "admission_applications_application_number_key" ON "admission_applications"("application_number");

-- CreateIndex
CREATE INDEX "idx_admission_applications_account" ON "admission_applications"("applicant_account_id");

-- CreateIndex
CREATE INDEX "idx_admission_applications_created" ON "admission_applications"("created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_admission_applications_setting_status" ON "admission_applications"("admission_setting_id", "application_status");

-- CreateIndex
CREATE INDEX "idx_admission_audit_actor" ON "admission_audit_logs"("actor_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_admission_audit_created" ON "admission_audit_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_admission_audit_entity" ON "admission_audit_logs"("entity_type", "entity_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "unique_admission_bonus_category" ON "admission_bonus_config"("admission_setting_id", "category_code");

-- CreateIndex
CREATE INDEX "idx_admission_email_logs_account" ON "admission_email_logs"("applicant_account_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_admission_email_logs_application" ON "admission_email_logs"("application_id") WHERE (application_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_admission_email_logs_status" ON "admission_email_logs"("delivery_status", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_admission_email_provider_message" ON "admission_email_logs"("provider_code", "provider_message_id") WHERE (provider_message_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_exam_marks_application" ON "admission_exam_marks"("application_id");

-- CreateIndex
CREATE INDEX "idx_exam_marks_entered_by" ON "admission_exam_marks"("entered_by");

-- CreateIndex
CREATE INDEX "idx_exam_marks_subject" ON "admission_exam_marks"("admission_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_application_exam_subject" ON "admission_exam_marks"("application_id", "admission_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_admission_exam_setting" ON "admission_exam_settings"("admission_setting_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_application_interview_marks" ON "admission_interview_marks"("application_id");

-- CreateIndex
CREATE INDEX "idx_interview_marks_entered_at" ON "admission_interview_marks"("entered_at" DESC);

-- CreateIndex
CREATE INDEX "idx_interview_marks_entered_by" ON "admission_interview_marks"("entered_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_admission_number_sequence" ON "admission_number_sequences"("admission_setting_id", "number_type");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_one_success_per_application" ON "admission_payment_attempts"("application_id") WHERE ((payment_status)::text = 'Success'::text);

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_idempotency_key" ON "admission_payment_attempts"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_payment_attempts_application" ON "admission_payment_attempts"("application_id");

-- CreateIndex
CREATE INDEX "idx_payment_attempts_gateway" ON "admission_payment_attempts"("gateway_config_id");

-- CreateIndex
CREATE INDEX "idx_payment_attempts_status" ON "admission_payment_attempts"("payment_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_attempt_number" ON "admission_payment_attempts"("application_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_provider_transaction" ON "admission_payment_attempts"("provider_code", "gateway_payment_id") WHERE (gateway_payment_id IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "uq_admission_result_application" ON "admission_results"("application_id");

-- CreateIndex
CREATE INDEX "idx_admission_results_entrance_rank" ON "admission_results"("entrance_rank") WHERE (entrance_rank IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_admission_results_final_rank" ON "admission_results"("final_rank") WHERE (final_rank IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_admission_results_selection_status" ON "admission_results"("final_selection_status") WHERE (final_selection_status IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "unique_subject_display_order" ON "admission_subjects"("admission_setting_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "applicant_accounts_email_unique" ON "applicant_accounts"("email");

-- CreateIndex
CREATE INDEX "idx_applicant_notifications_account" ON "applicant_notifications"("applicant_account_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_applicant_notifications_application" ON "applicant_notifications"("application_id") WHERE (application_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_applicant_notifications_unread" ON "applicant_notifications"("applicant_account_id", "created_at" DESC) WHERE (read_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "uq_applicant_notifications_deduplication" ON "applicant_notifications"("applicant_account_id", "deduplication_key") WHERE (deduplication_key IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "applicant_otp_challenge_unique" ON "applicant_otp_verifications"("challenge_token_hash");

-- CreateIndex
CREATE INDEX "idx_applicant_otp_account" ON "applicant_otp_verifications"("applicant_account_id");

-- CreateIndex
CREATE INDEX "idx_applicant_otp_email_created" ON "applicant_otp_verifications"("email", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "applicant_profiles_account_unique" ON "applicant_profiles"("applicant_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "applicant_sessions_token_unique" ON "applicant_sessions"("session_token_hash");

-- CreateIndex
CREATE INDEX "idx_applicant_sessions_account_expiry" ON "applicant_sessions"("applicant_account_id", "expires_at");

-- CreateIndex
CREATE INDEX "idx_applicant_sessions_active" ON "applicant_sessions"("applicant_account_id") WHERE (revoked_at IS NULL);

-- CreateIndex
CREATE INDEX "idx_application_addresses_application" ON "application_addresses"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "application_addresses_unique_type" ON "application_addresses"("application_id", "address_type");

-- CreateIndex
CREATE INDEX "idx_bonus_claims_application" ON "application_bonus_claims"("application_id");

-- CreateIndex
CREATE INDEX "idx_bonus_claims_config" ON "application_bonus_claims"("bonus_config_id");

-- CreateIndex
CREATE INDEX "idx_bonus_claims_pending" ON "application_bonus_claims"("verification_status") WHERE ((verification_status)::text = 'Pending'::text);

-- CreateIndex
CREATE UNIQUE INDEX "application_bonus_claims_unique" ON "application_bonus_claims"("application_id", "bonus_config_id");

-- CreateIndex
CREATE INDEX "idx_duplicate_reviews_application" ON "application_duplicate_reviews"("application_id");

-- CreateIndex
CREATE INDEX "idx_duplicate_reviews_matched_application" ON "application_duplicate_reviews"("matched_application_id") WHERE (matched_application_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_duplicate_reviews_matched_student" ON "application_duplicate_reviews"("matched_student_id") WHERE (matched_student_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_duplicate_reviews_pending" ON "application_duplicate_reviews"("review_status") WHERE ((review_status)::text = 'Pending'::text);

-- CreateIndex
CREATE UNIQUE INDEX "uq_duplicate_review_application_pair" ON "application_duplicate_reviews"("application_id", "matched_application_id") WHERE (matched_application_id IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "uq_duplicate_review_student_pair" ON "application_duplicate_reviews"("application_id", "matched_student_id") WHERE (matched_student_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_application_field_settings_admission" ON "application_field_settings"("admission_setting_id");

-- CreateIndex
CREATE INDEX "idx_application_field_settings_field" ON "application_field_settings"("field_id");

-- CreateIndex
CREATE UNIQUE INDEX "application_field_settings_unique" ON "application_field_settings"("admission_setting_id", "field_id");

-- CreateIndex
CREATE UNIQUE INDEX "classes_class_name_key" ON "classes"("class_name");

-- CreateIndex
CREATE UNIQUE INDEX "classes_display_order_key" ON "classes"("display_order");

-- CreateIndex
CREATE UNIQUE INDEX "classes_class_code_key" ON "classes"("class_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_gateway_provider" ON "payment_gateway_configs"("provider_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_gateway_one_active" ON "payment_gateway_configs"("is_active") WHERE (is_active = true);

-- CreateIndex
CREATE INDEX "idx_webhook_events_gateway" ON "payment_webhook_events"("gateway_config_id");

-- CreateIndex
CREATE INDEX "idx_webhook_events_received" ON "payment_webhook_events"("received_at" DESC);

-- CreateIndex
CREATE INDEX "idx_webhook_events_status" ON "payment_webhook_events"("processing_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_webhook_provider_event" ON "payment_webhook_events"("provider_code", "provider_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "unique_session_class" ON "session_class_admission_settings"("session_id", "class_id");

-- CreateIndex
CREATE UNIQUE INDEX "unique_student_address_type" ON "student_addresses"("student_id", "address_type");

-- CreateIndex
CREATE UNIQUE INDEX "unique_primary_guardian_per_student" ON "student_guardians"("student_id") WHERE (is_primary = true);

-- CreateIndex
CREATE UNIQUE INDEX "unique_student_guardian" ON "student_guardians"("student_id", "guardian_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_previous_school_student_id_key" ON "student_previous_school"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_admission_number_key" ON "students"("admission_number");

-- AddForeignKey
ALTER TABLE "admission_application_transfers" ADD CONSTRAINT "admission_application_transfers_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_application_transfers" ADD CONSTRAINT "admission_application_transfers_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_applications" ADD CONSTRAINT "admission_applications_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_applications" ADD CONSTRAINT "admission_applications_applicant_account_id_fkey" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_bonus_config" ADD CONSTRAINT "admission_bonus_config_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_document_checklist" ADD CONSTRAINT "admission_document_checklist_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_email_logs" ADD CONSTRAINT "admission_email_logs_applicant_account_id_fkey" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_email_logs" ADD CONSTRAINT "admission_email_logs_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_exam_marks" ADD CONSTRAINT "admission_exam_marks_admission_subject_id_fkey" FOREIGN KEY ("admission_subject_id") REFERENCES "admission_subjects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_exam_marks" ADD CONSTRAINT "admission_exam_marks_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_exam_settings" ADD CONSTRAINT "admission_exam_settings_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_interview_marks" ADD CONSTRAINT "admission_interview_marks_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_number_sequences" ADD CONSTRAINT "admission_number_sequences_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_payment_attempts" ADD CONSTRAINT "admission_payment_attempts_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_payment_attempts" ADD CONSTRAINT "admission_payment_attempts_gateway_config_id_fkey" FOREIGN KEY ("gateway_config_id") REFERENCES "payment_gateway_configs"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_results" ADD CONSTRAINT "admission_results_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admission_subjects" ADD CONSTRAINT "admission_subjects_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "applicant_notifications" ADD CONSTRAINT "applicant_notifications_applicant_account_id_fkey" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "applicant_notifications" ADD CONSTRAINT "applicant_notifications_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "applicant_otp_verifications" ADD CONSTRAINT "applicant_otp_verifications_applicant_account_id_fkey" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "applicant_profiles" ADD CONSTRAINT "applicant_profiles_account_fk" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "applicant_sessions" ADD CONSTRAINT "applicant_sessions_account_fk" FOREIGN KEY ("applicant_account_id") REFERENCES "applicant_accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_addresses" ADD CONSTRAINT "application_addresses_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_bonus_claims" ADD CONSTRAINT "application_bonus_claims_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_bonus_claims" ADD CONSTRAINT "application_bonus_claims_bonus_config_id_fkey" FOREIGN KEY ("bonus_config_id") REFERENCES "admission_bonus_config"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_duplicate_reviews" ADD CONSTRAINT "application_duplicate_reviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_duplicate_reviews" ADD CONSTRAINT "application_duplicate_reviews_matched_application_id_fkey" FOREIGN KEY ("matched_application_id") REFERENCES "admission_applications"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_duplicate_reviews" ADD CONSTRAINT "application_duplicate_reviews_matched_student_id_fkey" FOREIGN KEY ("matched_student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_field_settings" ADD CONSTRAINT "application_field_settings_admission_setting_id_fkey" FOREIGN KEY ("admission_setting_id") REFERENCES "session_class_admission_settings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application_field_settings" ADD CONSTRAINT "application_field_settings_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "admission_application_fields"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_gateway_config_id_fkey" FOREIGN KEY ("gateway_config_id") REFERENCES "payment_gateway_configs"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "session_class_admission_settings" ADD CONSTRAINT "session_class_admission_settings_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "session_class_admission_settings" ADD CONSTRAINT "session_class_admission_settings_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "academic_sessions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_addresses" ADD CONSTRAINT "student_addresses_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_guardians" ADD CONSTRAINT "student_guardians_guardian_id_fkey" FOREIGN KEY ("guardian_id") REFERENCES "guardians"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_guardians" ADD CONSTRAINT "student_guardians_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "student_previous_school" ADD CONSTRAINT "student_previous_school_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE public.academic_sessions ADD CONSTRAINT academic_sessions_date_check CHECK ((end_date > start_date));
ALTER TABLE public.academic_sessions ADD CONSTRAINT academic_sessions_name_check CHECK ((btrim((session_name)::text) <> ''::text));
ALTER TABLE public.academic_sessions ADD CONSTRAINT academic_sessions_status_check CHECK (((status)::text = ANY ((ARRAY['Draft'::character varying, 'Active'::character varying, 'Completed'::character varying])::text[])));
ALTER TABLE public.admission_application_fields ADD CONSTRAINT admission_application_fields_code_format CHECK (((field_code)::text ~ '^[A-Z][A-Z0-9_]{1,59}$'::text));
ALTER TABLE public.admission_application_fields ADD CONSTRAINT admission_application_fields_group_check CHECK ((((field_group)::text = btrim((field_group)::text)) AND ((field_group)::text <> ''::text)));
ALTER TABLE public.admission_application_fields ADD CONSTRAINT admission_application_fields_name_check CHECK ((((field_name)::text = btrim((field_name)::text)) AND ((field_name)::text <> ''::text)));
ALTER TABLE public.admission_application_fields ADD CONSTRAINT admission_application_fields_order_check CHECK ((display_order > 0));
ALTER TABLE public.admission_application_transfers ADD CONSTRAINT chk_application_transfer_completion CHECK (((((transfer_status)::text = 'Completed'::text) AND (student_id IS NOT NULL) AND (transferred_by IS NOT NULL) AND (transferred_at IS NOT NULL)) OR (((transfer_status)::text <> 'Completed'::text) AND (transferred_at IS NULL))));
ALTER TABLE public.admission_application_transfers ADD CONSTRAINT chk_application_transfer_status CHECK (((transfer_status)::text = ANY ((ARRAY['Pending'::character varying, 'Completed'::character varying, 'Failed'::character varying])::text[])));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_email_normalized_check CHECK (((parent_email IS NULL) OR ((parent_email)::text = lower(btrim((parent_email)::text)))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_fee_check CHECK (((application_fee_snapshot IS NULL) OR (application_fee_snapshot >= 1)));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_gender_check CHECK (((gender IS NULL) OR ((gender)::text = ANY ((ARRAY['Male'::character varying, 'Female'::character varying])::text[]))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_mobile_check CHECK (((parent_mobile IS NULL) OR ((parent_mobile)::text ~ '^[6-9][0-9]{9}$'::text)));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_number_trim_check CHECK (((application_number IS NULL) OR ((application_number)::text = btrim((application_number)::text))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_photo_fields_check CHECK ((((photo_storage_key IS NULL) AND (photo_mime_type IS NULL) AND (photo_file_size_bytes IS NULL)) OR ((photo_storage_key IS NOT NULL) AND (photo_mime_type IS NOT NULL) AND (photo_file_size_bytes IS NOT NULL))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_photo_mime_check CHECK (((photo_mime_type IS NULL) OR ((photo_mime_type)::text = ANY ((ARRAY['image/jpeg'::character varying, 'image/png'::character varying])::text[]))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_photo_size_check CHECK (((photo_file_size_bytes IS NULL) OR ((photo_file_size_bytes >= 1) AND (photo_file_size_bytes <= 102400))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_processing_check CHECK (((submission_processing_status)::text = ANY ((ARRAY['NotStarted'::character varying, 'Pending'::character varying, 'Completed'::character varying])::text[])));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_processing_completion_check CHECK ((((submission_processing_status)::text <> 'Completed'::text) OR (((application_status)::text = 'Submitted'::text) AND (application_number IS NOT NULL))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_relationship_check CHECK (((parent_relationship IS NULL) OR ((parent_relationship)::text = ANY ((ARRAY['Father'::character varying, 'Mother'::character varying, 'Guardian'::character varying])::text[]))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_sibling_check CHECK ((((sibling_student_id IS NULL) AND (sibling_relationship IS NULL)) OR ((sibling_student_id IS NOT NULL) AND (sibling_relationship IS NOT NULL) AND ((sibling_relationship)::text = ANY ((ARRAY['Brother'::character varying, 'Sister'::character varying])::text[])))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_status_check CHECK (((application_status)::text = ANY ((ARRAY['Draft'::character varying, 'Submitted'::character varying])::text[])));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_submission_check CHECK ((((application_status)::text = 'Draft'::text) OR ((application_number IS NOT NULL) AND (submitted_at IS NOT NULL) AND (application_fee_snapshot IS NOT NULL) AND (payment_success_at IS NOT NULL) AND (agreement_accepted_at IS NOT NULL) AND (agreement_version IS NOT NULL) AND (student_full_name IS NOT NULL) AND (date_of_birth IS NOT NULL) AND (gender IS NOT NULL) AND (photo_storage_key IS NOT NULL) AND (parent_guardian_name IS NOT NULL) AND (parent_relationship IS NOT NULL) AND (parent_mobile IS NOT NULL))));
ALTER TABLE public.admission_applications ADD CONSTRAINT admission_applications_submitted_processing_check CHECK ((((application_status)::text <> 'Submitted'::text) OR ((submission_processing_status)::text = 'Completed'::text)));
ALTER TABLE public.admission_audit_logs ADD CONSTRAINT chk_audit_action CHECK (((action_code)::text ~ '^[A-Z][A-Z0-9_]{1,59}$'::text));
ALTER TABLE public.admission_audit_logs ADD CONSTRAINT chk_audit_entity CHECK (((entity_type)::text ~ '^[A-Z][A-Z0-9_]{1,49}$'::text));
ALTER TABLE public.admission_audit_logs ADD CONSTRAINT chk_audit_values CHECK (((old_values IS NOT NULL) OR (new_values IS NOT NULL)));
ALTER TABLE public.admission_bonus_config ADD CONSTRAINT bonus_category_code_not_blank CHECK ((btrim((category_code)::text) <> ''::text));
ALTER TABLE public.admission_bonus_config ADD CONSTRAINT bonus_category_name_not_blank CHECK ((btrim((category_name)::text) <> ''::text));
ALTER TABLE public.admission_bonus_config ADD CONSTRAINT bonus_marks_check CHECK (((bonus_marks >= 0) AND ((is_enabled = false) OR (bonus_marks >= 1))));
ALTER TABLE public.admission_document_checklist ADD CONSTRAINT document_display_order_check CHECK ((display_order > 0));
ALTER TABLE public.admission_document_checklist ADD CONSTRAINT document_name_not_blank CHECK ((btrim((document_name)::text) <> ''::text));
ALTER TABLE public.admission_email_logs ADD CONSTRAINT chk_email_delivery_status CHECK (((delivery_status)::text = ANY ((ARRAY['Pending'::character varying, 'Sent'::character varying, 'Failed'::character varying])::text[])));
ALTER TABLE public.admission_email_logs ADD CONSTRAINT chk_email_log_recipient CHECK ((((recipient_email)::text = lower(btrim((recipient_email)::text))) AND ((recipient_email)::text ~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$'::text)));
ALTER TABLE public.admission_email_logs ADD CONSTRAINT chk_email_provider CHECK (((provider_code)::text ~ '^[A-Z][A-Z0-9_]{1,29}$'::text));
ALTER TABLE public.admission_email_logs ADD CONSTRAINT chk_email_sent_at CHECK (((((delivery_status)::text = 'Pending'::text) AND (sent_at IS NULL)) OR (((delivery_status)::text = ANY ((ARRAY['Sent'::character varying, 'Failed'::character varying])::text[])) AND (sent_at IS NOT NULL))));
ALTER TABLE public.admission_email_logs ADD CONSTRAINT chk_email_template CHECK (((template_code)::text ~ '^[A-Z][A-Z0-9_]{1,59}$'::text));
ALTER TABLE public.admission_exam_marks ADD CONSTRAINT chk_exam_marks_nonnegative CHECK ((marks_obtained >= 0));
ALTER TABLE public.admission_exam_settings ADD CONSTRAINT chk_exam_time_range CHECK ((((exam_start_time IS NULL) AND (exam_end_time IS NULL)) OR ((exam_start_time IS NOT NULL) AND (exam_end_time IS NOT NULL) AND (exam_end_time > exam_start_time))));
ALTER TABLE public.admission_exam_settings ADD CONSTRAINT chk_interview_qualifying_count CHECK (((interview_qualifying_count IS NULL) OR (interview_qualifying_count > 0)));
ALTER TABLE public.admission_exam_settings ADD CONSTRAINT chk_interview_time_range CHECK ((((interview_start_time IS NULL) AND (interview_end_time IS NULL)) OR ((interview_start_time IS NOT NULL) AND (interview_end_time IS NOT NULL) AND (interview_end_time > interview_start_time))));
ALTER TABLE public.admission_interview_marks ADD CONSTRAINT chk_interview_marks_nonnegative CHECK ((marks_obtained >= 0));
ALTER TABLE public.admission_number_sequences ADD CONSTRAINT chk_admission_next_number CHECK ((next_number > 0));
ALTER TABLE public.admission_number_sequences ADD CONSTRAINT chk_admission_number_padding CHECK (((number_padding >= 1) AND (number_padding <= 10)));
ALTER TABLE public.admission_number_sequences ADD CONSTRAINT chk_admission_number_prefix CHECK ((length(btrim((prefix)::text)) > 0));
ALTER TABLE public.admission_number_sequences ADD CONSTRAINT chk_admission_number_type CHECK (((number_type)::text = ANY ((ARRAY['APPLICATION'::character varying, 'EXAM_ROLL'::character varying])::text[])));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_amount CHECK ((amount > 0));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_attempt_number CHECK ((attempt_number > 0));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_completed_at CHECK (((((payment_status)::text = 'Pending'::text) AND (completed_at IS NULL)) OR (((payment_status)::text <> 'Pending'::text) AND (completed_at IS NOT NULL))));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_currency CHECK (((currency)::text = 'INR'::text));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_provider_code CHECK (((provider_code)::text ~ '^[A-Z][A-Z0-9_]{1,29}$'::text));
ALTER TABLE public.admission_payment_attempts ADD CONSTRAINT chk_payment_status CHECK (((payment_status)::text = ANY ((ARRAY['Pending'::character varying, 'Success'::character varying, 'Failed'::character varying, 'Cancelled'::character varying])::text[])));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_entrance_finalization CHECK ((((entrance_result_finalized = false) AND (entrance_finalized_by IS NULL) AND (entrance_finalized_at IS NULL)) OR ((entrance_result_finalized = true) AND (entrance_finalized_by IS NOT NULL) AND (entrance_finalized_at IS NOT NULL))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_entrance_finalized_data CHECK (((NOT entrance_result_finalized) OR ((entrance_total_marks IS NOT NULL) AND (entrance_maximum_marks IS NOT NULL) AND (entrance_percentage IS NOT NULL) AND (entrance_rank IS NOT NULL) AND (interview_qualification_status IS NOT NULL))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_entrance_marks CHECK ((((entrance_total_marks IS NULL) AND (entrance_maximum_marks IS NULL)) OR ((entrance_total_marks >= 0) AND (entrance_maximum_marks > 0) AND (entrance_total_marks <= entrance_maximum_marks))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_entrance_percentage CHECK (((entrance_percentage IS NULL) OR ((entrance_percentage >= (0)::numeric) AND (entrance_percentage <= (100)::numeric))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_entrance_rank CHECK (((entrance_rank IS NULL) OR (entrance_rank > 0)));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_rank CHECK (((final_rank IS NULL) OR (final_rank > 0)));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_result_finalization CHECK ((((final_result_finalized = false) AND (finalized_by IS NULL) AND (finalized_at IS NULL)) OR ((final_result_finalized = true) AND (finalized_by IS NOT NULL) AND (finalized_at IS NOT NULL))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_result_finalized_data CHECK (((NOT final_result_finalized) OR (entrance_result_finalized AND (final_selection_score IS NOT NULL) AND (final_rank IS NOT NULL) AND (final_selection_status IS NOT NULL))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_result_publication CHECK (((published_at IS NULL) OR final_result_finalized));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_selection_score CHECK (((final_selection_score IS NULL) OR (final_selection_score >= 0)));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_final_selection_status CHECK (((final_selection_status IS NULL) OR ((final_selection_status)::text = ANY ((ARRAY['Selected'::character varying, 'NotSelected'::character varying])::text[]))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_interview_qualification CHECK (((interview_qualification_status IS NULL) OR ((interview_qualification_status)::text = ANY ((ARRAY['Qualified'::character varying, 'NotQualified'::character varying, 'NotApplicable'::character varying])::text[]))));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_result_bonus_marks CHECK ((approved_bonus_marks >= 0));
ALTER TABLE public.admission_results ADD CONSTRAINT chk_result_interview_marks CHECK (((interview_marks IS NULL) OR (interview_marks >= 0)));
ALTER TABLE public.admission_subjects ADD CONSTRAINT admission_subjects_display_order_check CHECK ((display_order > 0));
ALTER TABLE public.admission_subjects ADD CONSTRAINT admission_subjects_maximum_marks_check CHECK ((maximum_marks >= 1));
ALTER TABLE public.admission_subjects ADD CONSTRAINT subject_name_not_blank CHECK ((btrim((subject_name)::text) <> ''::text));
ALTER TABLE public.applicant_accounts ADD CONSTRAINT applicant_accounts_email_format CHECK (((email)::text ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'::text));
ALTER TABLE public.applicant_accounts ADD CONSTRAINT applicant_accounts_email_normalized CHECK (((email)::text = lower(btrim((email)::text))));
ALTER TABLE public.applicant_accounts ADD CONSTRAINT applicant_accounts_status_check CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])));
ALTER TABLE public.applicant_notifications ADD CONSTRAINT chk_notification_message CHECK ((btrim(message) <> ''::text));
ALTER TABLE public.applicant_notifications ADD CONSTRAINT chk_notification_title CHECK ((btrim((title)::text) <> ''::text));
ALTER TABLE public.applicant_notifications ADD CONSTRAINT chk_notification_type CHECK (((notification_type)::text ~ '^[A-Z][A-Z0-9_]{1,49}$'::text));
ALTER TABLE public.applicant_otp_verifications ADD CONSTRAINT applicant_otp_attempts_check CHECK (((attempts >= 0) AND (attempts <= 5)));
ALTER TABLE public.applicant_otp_verifications ADD CONSTRAINT applicant_otp_consumption_check CHECK ((NOT ((consumed_at IS NOT NULL) AND (invalidated_at IS NOT NULL))));
ALTER TABLE public.applicant_otp_verifications ADD CONSTRAINT applicant_otp_email_normalized CHECK (((email)::text = lower(btrim((email)::text))));
ALTER TABLE public.applicant_otp_verifications ADD CONSTRAINT applicant_otp_expiry_check CHECK ((expires_at > created_at));
ALTER TABLE public.applicant_profiles ADD CONSTRAINT applicant_profiles_mobile_check CHECK (((mobile)::text ~ '^[6-9][0-9]{9}$'::text));
ALTER TABLE public.applicant_profiles ADD CONSTRAINT applicant_profiles_name_check CHECK ((btrim((parent_guardian_name)::text) <> ''::text));
ALTER TABLE public.applicant_sessions ADD CONSTRAINT applicant_sessions_expiry_check CHECK ((expires_at > created_at));
ALTER TABLE public.application_addresses ADD CONSTRAINT application_addresses_pin_check CHECK (((pin_code IS NULL) OR ((pin_code)::text ~ '^[0-9]{6}$'::text)));
ALTER TABLE public.application_addresses ADD CONSTRAINT application_addresses_type_check CHECK (((address_type)::text = ANY ((ARRAY['Correspondence'::character varying, 'Permanent'::character varying])::text[])));
ALTER TABLE public.application_bonus_claims ADD CONSTRAINT application_bonus_claims_marks_check CHECK (((((verification_status)::text = 'Approved'::text) AND (approved_bonus_marks >= 1)) OR (((verification_status)::text = ANY ((ARRAY['Pending'::character varying, 'Rejected'::character varying])::text[])) AND (approved_bonus_marks = 0))));
ALTER TABLE public.application_bonus_claims ADD CONSTRAINT application_bonus_claims_status_check CHECK (((verification_status)::text = ANY ((ARRAY['Pending'::character varying, 'Approved'::character varying, 'Rejected'::character varying])::text[])));
ALTER TABLE public.application_bonus_claims ADD CONSTRAINT application_bonus_claims_verification_check CHECK (((((verification_status)::text = 'Pending'::text) AND (verified_by IS NULL) AND (verified_at IS NULL)) OR (((verification_status)::text = ANY ((ARRAY['Approved'::character varying, 'Rejected'::character varying])::text[])) AND (verified_by IS NOT NULL) AND (verified_at IS NOT NULL))));
ALTER TABLE public.application_duplicate_reviews ADD CONSTRAINT duplicate_reviews_match_required CHECK (((matched_application_id IS NOT NULL) OR (matched_student_id IS NOT NULL)));
ALTER TABLE public.application_duplicate_reviews ADD CONSTRAINT duplicate_reviews_no_self_match CHECK (((matched_application_id IS NULL) OR (matched_application_id <> application_id)));
ALTER TABLE public.application_duplicate_reviews ADD CONSTRAINT duplicate_reviews_review_details_check CHECK (((((review_status)::text = 'Pending'::text) AND (reviewed_by IS NULL) AND (reviewed_at IS NULL)) OR (((review_status)::text <> 'Pending'::text) AND (reviewed_by IS NOT NULL) AND (reviewed_at IS NOT NULL))));
ALTER TABLE public.application_duplicate_reviews ADD CONSTRAINT duplicate_reviews_status_check CHECK (((review_status)::text = ANY ((ARRAY['Pending'::character varying, 'ConfirmedNotDuplicate'::character varying, 'ConfirmedDuplicate'::character varying, 'Resolved'::character varying])::text[])));
ALTER TABLE public.application_field_settings ADD CONSTRAINT application_field_settings_required_check CHECK (((NOT is_required) OR is_enabled));
ALTER TABLE public.classes ADD CONSTRAINT classes_class_code_format_check CHECK (((class_code)::text ~ '^[A-Z0-9_-]{2,20}$'::text));
ALTER TABLE public.classes ADD CONSTRAINT classes_display_order_check CHECK ((display_order > 0));
ALTER TABLE public.classes ADD CONSTRAINT classes_name_check CHECK ((btrim((class_name)::text) <> ''::text));
ALTER TABLE public.payment_gateway_configs ADD CONSTRAINT chk_payment_gateway_merchant_id CHECK (((merchant_account_id IS NULL) OR (length(btrim((merchant_account_id)::text)) > 0)));
ALTER TABLE public.payment_gateway_configs ADD CONSTRAINT chk_payment_gateway_provider_code CHECK (((provider_code)::text ~ '^[A-Z][A-Z0-9_]{1,29}$'::text));
ALTER TABLE public.payment_gateway_configs ADD CONSTRAINT chk_payment_gateway_provider_name CHECK ((length(btrim((provider_name)::text)) > 0));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_event_id CHECK ((length(btrim((provider_event_id)::text)) > 0));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_event_type CHECK ((length(btrim((event_type)::text)) > 0));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_payload_hash CHECK (((payload_hash)::text ~ '^[a-fA-F0-9]{64,128}$'::text));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_processed_at CHECK (((((processing_status)::text = ANY ((ARRAY['Received'::character varying, 'Processing'::character varying])::text[])) AND (processed_at IS NULL)) OR (((processing_status)::text = ANY ((ARRAY['Processed'::character varying, 'Failed'::character varying])::text[])) AND (processed_at IS NOT NULL))));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_processing_status CHECK (((processing_status)::text = ANY ((ARRAY['Received'::character varying, 'Processing'::character varying, 'Processed'::character varying, 'Failed'::character varying])::text[])));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_provider_code CHECK (((provider_code)::text ~ '^[A-Z][A-Z0-9_]{1,29}$'::text));
ALTER TABLE public.payment_webhook_events ADD CONSTRAINT chk_webhook_signature_before_processing CHECK ((((processing_status)::text = 'Received'::text) OR (signature_verified = true)));
ALTER TABLE public.session_class_admission_settings ADD CONSTRAINT admission_dates_check CHECK (((application_start_date IS NULL) OR (application_last_date IS NULL) OR (application_start_date < application_last_date)));
ALTER TABLE public.session_class_admission_settings ADD CONSTRAINT interview_marks_check CHECK ((((interview_enabled = false) AND (interview_max_marks = 0)) OR ((interview_enabled = true) AND (interview_max_marks > 0))));
ALTER TABLE public.session_class_admission_settings ADD CONSTRAINT session_class_admission_settings_application_fee_check CHECK (((application_fee IS NULL) OR (application_fee >= 1)));
ALTER TABLE public.session_class_admission_settings ADD CONSTRAINT session_class_admission_settings_maximum_waitlist_check CHECK ((maximum_waitlist >= 0));
ALTER TABLE public.session_class_admission_settings ADD CONSTRAINT session_class_admission_settings_total_seats_check CHECK (((total_seats IS NULL) OR (total_seats >= 1)));
ALTER TABLE public.student_addresses ADD CONSTRAINT student_addresses_address_type_check CHECK (((address_type)::text = ANY ((ARRAY['Current'::character varying, 'Permanent'::character varying])::text[])));
ALTER TABLE public.students ADD CONSTRAINT students_gender_check CHECK (((gender)::text = ANY ((ARRAY['Male'::character varying, 'Female'::character varying])::text[])));
ALTER TABLE public.students ADD CONSTRAINT students_mobile_number_check CHECK (((mobile_number IS NULL) OR ((mobile_number)::text ~ '^[6-9][0-9]{9}$'::text)));
ALTER TABLE public.students ADD CONSTRAINT students_registration_status_check CHECK (((registration_status)::text = ANY ((ARRAY['Draft'::character varying, 'Registered'::character varying])::text[])));
ALTER TABLE public.students ADD CONSTRAINT students_status_check CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])));
CREATE UNIQUE INDEX unique_subject_name_per_setting ON public.admission_subjects USING btree (admission_setting_id, lower(btrim((subject_name)::text)));
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    NEW.updated_at = NOW();    RETURN NEW; END; $function$;
CREATE OR REPLACE FUNCTION public.prevent_inactive_primary_guardian()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF NEW.is_primary = TRUE       AND NOT EXISTS (           SELECT 1           FROM guardians g           WHERE g.id = NEW.guardian_id             AND g.is_active = TRUE       )    THEN        RAISE EXCEPTION            'An inactive guardian cannot be assigned as primary guardian.';    END IF;    RETURN NEW; END; $function$;
CREATE OR REPLACE FUNCTION public.prevent_primary_guardian_deactivation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.is_active = TRUE       AND NEW.is_active = FALSE       AND EXISTS (           SELECT 1           FROM student_guardians sg           WHERE sg.guardian_id = OLD.id             AND sg.is_primary = TRUE       )    THEN        RAISE EXCEPTION            'A primary guardian cannot be deactivated. Assign another active primary guardian first.';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.check_registered_student_guardian()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    affected_student_id UUID; BEGIN    IF TG_TABLE_NAME = 'students' THEN        IF TG_OP <> 'DELETE' THEN            PERFORM validate_registered_student_guardian(NEW.id);        END IF;    ELSIF TG_TABLE_NAME = 'student_guardians' THEN        IF TG_OP = 'DELETE' THEN            PERFORM validate_registered_student_guardian(OLD.student_id);        ELSIF TG_OP = 'INSERT' THEN            PERFORM validate_registered_student_guardian(NEW.student_id);        ELSE            PERFORM validate_registered_student_guardian(OLD.student_id);            IF NEW.student_id <> OLD.student_id THEN                PERFORM validate_registered_student_guardian(NEW.student_id);            END IF;        END IF;    ELSIF TG_TABLE_NAME = 'guardians' THEN        FOR affected_student_id IN            SELECT DISTINCT student_id            FROM student_guardians            WHERE guardian_id = NEW.id        LOOP            PERFORM validate_registered_student_guardian(                affected_student_id            );        END LOOP;    END IF;    RETURN NULL; END; $function$;
CREATE OR REPLACE FUNCTION public.check_registered_student_address()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    affected_student_id UUID; BEGIN    IF TG_TABLE_NAME = 'students' THEN        PERFORM validate_registered_student_address(NEW.id);    ELSIF TG_TABLE_NAME = 'student_addresses' THEN        IF TG_OP = 'DELETE' THEN            PERFORM validate_registered_student_address(                OLD.student_id            );        ELSIF TG_OP = 'INSERT' THEN            PERFORM validate_registered_student_address(                NEW.student_id            );        ELSE            PERFORM validate_registered_student_address(                OLD.student_id            );            IF NEW.student_id <> OLD.student_id THEN                PERFORM validate_registered_student_address(                    NEW.student_id                );            END IF;        END IF;    END IF;    RETURN NULL;END;$function$;
CREATE OR REPLACE FUNCTION public.validate_application_field_setting()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_core_required BOOLEAN; BEGIN    SELECT is_core_required    INTO v_core_required    FROM admission_application_fields    WHERE id = NEW.field_id;    IF NOT FOUND THEN        RAISE EXCEPTION 'Invalid application field';    END IF;    IF v_core_required       AND (NOT NEW.is_enabled OR NOT NEW.is_required) THEN        RAISE EXCEPTION 'Core-required fields must remain enabled and required';    END IF;    RETURN NEW; END; $function$;
CREATE OR REPLACE FUNCTION public.validate_application_bonus_claim()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$DECLARE    v_app_setting UUID;    v_config_setting UUID;    v_enabled BOOLEAN;    v_max_marks INTEGER;BEGIN    SELECT admission_setting_id    INTO v_app_setting    FROM admission_applications    WHERE id = NEW.application_id;    SELECT admission_setting_id, is_enabled, bonus_marks    INTO v_config_setting, v_enabled, v_max_marks    FROM admission_bonus_config    WHERE id = NEW.bonus_config_id;    IF v_app_setting IS NULL OR v_config_setting IS NULL THEN        RAISE EXCEPTION 'Invalid application or bonus configuration';    END IF;    IF v_app_setting <> v_config_setting THEN        RAISE EXCEPTION 'Bonus configuration does not belong to this application';    END IF;    IF NOT v_enabled THEN        RAISE EXCEPTION 'Bonus category is not enabled';    END IF;    IF NEW.approved_bonus_marks > v_max_marks THEN        RAISE EXCEPTION 'Approved bonus marks exceed configured marks';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.validate_payment_gateway_provider()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_provider_code VARCHAR(30); BEGIN    SELECT provider_code    INTO v_provider_code    FROM payment_gateway_configs    WHERE id = NEW.gateway_config_id;    IF NOT FOUND OR v_provider_code <> NEW.provider_code THEN        RAISE EXCEPTION 'Payment provider does not match gateway configuration';    END IF;    RETURN NEW;END; $function$;
CREATE OR REPLACE FUNCTION public.validate_admission_exam_marks()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_app_setting UUID;    v_subject_setting UUID;    v_max_marks INTEGER; BEGIN    SELECT admission_setting_id    INTO v_app_setting    FROM admission_applications    WHERE id = NEW.application_id;    SELECT admission_setting_id, maximum_marks    INTO v_subject_setting, v_max_marks    FROM admission_subjects    WHERE id = NEW.admission_subject_id;    IF v_app_setting IS NULL OR v_subject_setting IS NULL THEN        RAISE EXCEPTION 'Invalid application or examination subject';    END IF;    IF v_app_setting <> v_subject_setting THEN        RAISE EXCEPTION 'Subject does not belong to this application';    END IF;    IF NEW.marks_obtained > v_max_marks THEN        RAISE EXCEPTION 'Marks exceed the subject maximum';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.validate_admission_interview_marks()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_setting_id UUID;    v_status VARCHAR(20);    v_enabled BOOLEAN;    v_max_marks INTEGER; BEGIN    SELECT admission_setting_id, application_status    INTO v_setting_id, v_status    FROM admission_applications    WHERE id = NEW.application_id;    IF NOT FOUND OR v_status <> 'Submitted' THEN        RAISE EXCEPTION 'Interview marks require a submitted application';    END IF;    SELECT interview_enabled, interview_max_marks    INTO v_enabled, v_max_marks    FROM session_class_admission_settings    WHERE id = v_setting_id;    IF NOT v_enabled THEN        RAISE EXCEPTION 'Interview is not enabled for this class';    END IF;    IF NEW.marks_obtained > v_max_marks THEN        RAISE EXCEPTION 'Interview marks exceed configured maximum';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.prevent_gateway_provider_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$BEGIN    IF NEW.provider_code IS DISTINCT FROM OLD.provider_code       AND (           EXISTS (SELECT 1 FROM admission_payment_attempts WHERE gateway_config_id = OLD.id)           OR EXISTS (SELECT 1 FROM payment_webhook_events WHERE gateway_config_id = OLD.id)       )    THEN        RAISE EXCEPTION 'Provider code cannot be changed after payment history exists';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.prevent_completed_payment_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.payment_status <> 'Pending' THEN        RAISE EXCEPTION 'Completed payment attempts cannot be modified';    END IF;    RETURN NEW; END; $function$;
CREATE OR REPLACE FUNCTION public.prevent_payment_attempt_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Payment attempts cannot be deleted';END;$function$;
CREATE OR REPLACE FUNCTION public.prevent_webhook_event_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Payment webhook events cannot be deleted';END;$function$;
CREATE OR REPLACE FUNCTION public.prevent_completed_webhook_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.processing_status IN ('Processed', 'Failed') THEN        RAISE EXCEPTION 'Completed webhook events cannot be modified';    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.validate_application_submission_addresses()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF NEW.application_status = 'Submitted' THEN        IF (            SELECT COUNT(*)            FROM application_addresses            WHERE application_id = NEW.id              AND address_type IN ('Correspondence', 'Permanent')              AND NULLIF(BTRIM(house_flat_street), '') IS NOT NULL              AND NULLIF(BTRIM(village_locality), '') IS NOT NULL              AND NULLIF(BTRIM(post_office), '') IS NOT NULL              AND NULLIF(BTRIM(district), '') IS NOT NULL              AND NULLIF(BTRIM(state), '') IS NOT NULL              AND pin_code ~ '^[0-9]{6}$'        ) <> 2 THEN            RAISE EXCEPTION                'Both complete Correspondence and Permanent addresses are required before submission';        END IF;    END IF;    RETURN NEW;END;$function$;
CREATE OR REPLACE FUNCTION public.prevent_admission_audit_modification()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Admission audit logs cannot be modified or deleted';END;$function$;
CREATE TRIGGER set_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_guardians_updated_at BEFORE UPDATE ON public.guardians FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_student_guardians_updated_at BEFORE UPDATE ON public.student_guardians FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER check_active_primary_guardian BEFORE INSERT OR UPDATE OF is_primary, guardian_id ON public.student_guardians FOR EACH ROW EXECUTE FUNCTION prevent_inactive_primary_guardian();
CREATE TRIGGER check_primary_guardian_deactivation BEFORE UPDATE OF is_active ON public.guardians FOR EACH ROW EXECUTE FUNCTION prevent_primary_guardian_deactivation();
CREATE CONSTRAINT TRIGGER validate_student_guardian_registration AFTER INSERT OR UPDATE OF registration_status ON public.students DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE CONSTRAINT TRIGGER validate_student_guardian_relationship AFTER INSERT OR DELETE OR UPDATE ON public.student_guardians DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE CONSTRAINT TRIGGER validate_guardian_active_status AFTER UPDATE OF is_active ON public.guardians DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE TRIGGER set_student_addresses_updated_at BEFORE UPDATE ON public.student_addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE CONSTRAINT TRIGGER validate_student_address_registration AFTER INSERT OR UPDATE OF registration_status ON public.students DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_address();
CREATE CONSTRAINT TRIGGER validate_student_address_changes AFTER INSERT OR DELETE OR UPDATE ON public.student_addresses DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_address();
CREATE TRIGGER set_student_previous_school_updated_at BEFORE UPDATE ON public.student_previous_school FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_academic_sessions_updated_at BEFORE UPDATE ON public.academic_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_session_class_admission_settings_updated_at BEFORE UPDATE ON public.session_class_admission_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_subjects_updated_at BEFORE UPDATE ON public.admission_subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_bonus_config_updated_at BEFORE UPDATE ON public.admission_bonus_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_document_checklist_updated_at BEFORE UPDATE ON public.admission_document_checklist FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_accounts_updated_at BEFORE UPDATE ON public.applicant_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_otp_updated_at BEFORE UPDATE ON public.applicant_otp_verifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_profiles_updated_at BEFORE UPDATE ON public.applicant_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_sessions_updated_at BEFORE UPDATE ON public.applicant_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_applications_updated_at BEFORE UPDATE ON public.admission_applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_addresses_updated_at BEFORE UPDATE ON public.application_addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_application_fields_updated_at BEFORE UPDATE ON public.admission_application_fields FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_field_settings_updated_at BEFORE UPDATE ON public.application_field_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_bonus_claims_updated_at BEFORE UPDATE ON public.application_bonus_claims FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_duplicate_reviews_updated_at BEFORE UPDATE ON public.application_duplicate_reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_application_field_setting BEFORE INSERT OR UPDATE OF field_id, is_enabled, is_required ON public.application_field_settings FOR EACH ROW EXECUTE FUNCTION validate_application_field_setting();
CREATE TRIGGER trg_validate_application_bonus_claim BEFORE INSERT OR UPDATE OF application_id, bonus_config_id, verification_status, approved_bonus_marks ON public.application_bonus_claims FOR EACH ROW EXECUTE FUNCTION validate_application_bonus_claim();
CREATE TRIGGER trg_payment_gateway_configs_updated_at BEFORE UPDATE ON public.payment_gateway_configs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_payment_attempts_updated_at BEFORE UPDATE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_payment_webhook_events_updated_at BEFORE UPDATE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_payment_attempt_provider BEFORE INSERT OR UPDATE OF gateway_config_id, provider_code ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION validate_payment_gateway_provider();
CREATE TRIGGER trg_validate_webhook_provider BEFORE INSERT OR UPDATE OF gateway_config_id, provider_code ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION validate_payment_gateway_provider();
CREATE TRIGGER trg_admission_exam_settings_updated_at BEFORE UPDATE ON public.admission_exam_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_number_sequences_updated_at BEFORE UPDATE ON public.admission_number_sequences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_admission_exam_marks BEFORE INSERT OR UPDATE OF application_id, admission_subject_id, marks_obtained ON public.admission_exam_marks FOR EACH ROW EXECUTE FUNCTION validate_admission_exam_marks();
CREATE TRIGGER trg_admission_exam_marks_updated_at BEFORE UPDATE ON public.admission_exam_marks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_admission_interview_marks BEFORE INSERT OR UPDATE OF application_id, marks_obtained ON public.admission_interview_marks FOR EACH ROW EXECUTE FUNCTION validate_admission_interview_marks();
CREATE TRIGGER trg_admission_interview_marks_updated_at BEFORE UPDATE ON public.admission_interview_marks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_results_updated_at BEFORE UPDATE ON public.admission_results FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_transfers_updated_at BEFORE UPDATE ON public.admission_application_transfers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_prevent_gateway_provider_change BEFORE UPDATE OF provider_code ON public.payment_gateway_configs FOR EACH ROW EXECUTE FUNCTION prevent_gateway_provider_change();
CREATE TRIGGER trg_prevent_completed_payment_change BEFORE UPDATE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION prevent_completed_payment_change();
CREATE TRIGGER trg_prevent_payment_attempt_delete BEFORE DELETE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION prevent_payment_attempt_delete();
CREATE TRIGGER trg_prevent_webhook_event_delete BEFORE DELETE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION prevent_webhook_event_delete();
CREATE TRIGGER trg_prevent_completed_webhook_change BEFORE UPDATE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION prevent_completed_webhook_change();
CREATE TRIGGER trg_validate_application_submission_addresses BEFORE INSERT OR UPDATE OF application_status ON public.admission_applications FOR EACH ROW EXECUTE FUNCTION validate_application_submission_addresses();
CREATE TRIGGER trg_prevent_admission_audit_modification BEFORE DELETE OR UPDATE ON public.admission_audit_logs FOR EACH ROW EXECUTE FUNCTION prevent_admission_audit_modification();
CREATE OR REPLACE FUNCTION public.has_one_active_primary_guardian(p_student_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$    SELECT COUNT(*) = 1    FROM student_guardians sg    JOIN guardians g        ON g.id = sg.guardian_id    WHERE sg.student_id = p_student_id      AND sg.is_primary = TRUE      AND g.is_active = TRUE; $function$;
CREATE OR REPLACE FUNCTION public.has_required_student_addresses(p_student_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$    SELECT        COUNT(*) = 2        AND COUNT(*) FILTER (            WHERE address_type = 'Current'        ) = 1        AND COUNT(*) FILTER (            WHERE address_type = 'Permanent'        ) = 1        AND BOOL_AND(            BTRIM(street_locality) <> ''            AND BTRIM(district) <> ''            AND BTRIM(state) <> ''            AND BTRIM(pin_code) <> ''        )    FROM student_addresses    WHERE student_id = p_student_id;$function$;
CREATE OR REPLACE FUNCTION public.validate_registered_student_address(p_student_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$ BEGIN    IF EXISTS (        SELECT 1        FROM students        WHERE id = p_student_id          AND registration_status = 'Registered'    )    AND NOT has_required_student_addresses(p_student_id)    THEN        RAISE EXCEPTION            'A registered student must have exactly one valid Current Address and one valid Permanent Address.';    END IF;END;$function$;
CREATE OR REPLACE FUNCTION public.validate_registered_student_guardian(p_student_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$ BEGIN    IF EXISTS (        SELECT 1        FROM students        WHERE id = p_student_id          AND registration_status = 'Registered'    )    AND NOT has_one_active_primary_guardian(p_student_id)    THEN        RAISE EXCEPTION            'A registered student must have exactly one active primary guardian.';    END IF; END; $function$;