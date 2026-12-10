-- CreateTable
CREATE TABLE "school_profile" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton_key" BOOLEAN NOT NULL DEFAULT true,
    "school_name" VARCHAR(200) NOT NULL,
    "address" TEXT,
    "phone_number" VARCHAR(20),
    "email" VARCHAR(254),
    "principal_name" VARCHAR(200),
    "logo_storage_key" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "school_profile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "school_profile_singleton_key_key" ON "school_profile"("singleton_key");

-- CreateIndex
CREATE UNIQUE INDEX "school_profile_logo_storage_key_key" ON "school_profile"("logo_storage_key");
