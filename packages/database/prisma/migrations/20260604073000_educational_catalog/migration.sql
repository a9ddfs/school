-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ClassificationStatus" AS ENUM ('UNCLASSIFIED', 'PARTIALLY_CLASSIFIED', 'CLASSIFIED', 'NEEDS_REVIEW');

-- CreateEnum
CREATE TYPE "ClassificationSource" AS ENUM ('MANUAL', 'IMPORTED', 'LEGACY_SUBJECT_MAPPING', 'AUTOMATED_SUGGESTION');

-- CreateTable
CREATE TABLE "educational_grades" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "educational_tracks" (
    "id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "educational_subjects" (
    "id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "track_id" TEXT,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "educational_units" (
    "id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "educational_lessons" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legacy_subject_mappings" (
    "id" TEXT NOT NULL,
    "legacy_subject_id" BIGINT NOT NULL,
    "educational_subject_id" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "legacy_subject_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_classifications" (
    "id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "track_id" TEXT,
    "subject_id" TEXT NOT NULL,
    "unit_id" TEXT,
    "lesson_id" TEXT,
    "status" "ClassificationStatus" NOT NULL,
    "source" "ClassificationSource" NOT NULL,
    "confidence" DOUBLE PRECISION,
    "notes" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "reviewed_at" TIMESTAMPTZ(6),
    "reviewed_by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "question_classifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "action" VARCHAR(120) NOT NULL,
    "entity_type" VARCHAR(120) NOT NULL,
    "entity_id" VARCHAR(160) NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "educational_grades_slug_key" ON "educational_grades"("slug");

-- CreateIndex
CREATE INDEX "educational_tracks_grade_id_idx" ON "educational_tracks"("grade_id");

-- CreateIndex
CREATE INDEX "educational_tracks_status_idx" ON "educational_tracks"("status");

-- CreateIndex
CREATE UNIQUE INDEX "educational_tracks_grade_id_slug_key" ON "educational_tracks"("grade_id", "slug");

-- CreateIndex
CREATE INDEX "educational_subjects_grade_id_idx" ON "educational_subjects"("grade_id");

-- CreateIndex
CREATE INDEX "educational_subjects_track_id_idx" ON "educational_subjects"("track_id");

-- CreateIndex
CREATE INDEX "educational_subjects_status_idx" ON "educational_subjects"("status");

-- CreateIndex
CREATE UNIQUE INDEX "educational_subjects_grade_id_track_id_slug_key" ON "educational_subjects"("grade_id", "track_id", "slug");

-- CreateIndex
CREATE INDEX "educational_units_subject_id_idx" ON "educational_units"("subject_id");

-- CreateIndex
CREATE INDEX "educational_units_status_idx" ON "educational_units"("status");

-- CreateIndex
CREATE UNIQUE INDEX "educational_units_subject_id_slug_key" ON "educational_units"("subject_id", "slug");

-- CreateIndex
CREATE INDEX "educational_lessons_unit_id_idx" ON "educational_lessons"("unit_id");

-- CreateIndex
CREATE INDEX "educational_lessons_status_idx" ON "educational_lessons"("status");

-- CreateIndex
CREATE UNIQUE INDEX "educational_lessons_unit_id_slug_key" ON "educational_lessons"("unit_id", "slug");

-- CreateIndex
CREATE INDEX "legacy_subject_mappings_legacy_subject_id_idx" ON "legacy_subject_mappings"("legacy_subject_id");

-- CreateIndex
CREATE INDEX "legacy_subject_mappings_educational_subject_id_idx" ON "legacy_subject_mappings"("educational_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "legacy_subject_mappings_legacy_subject_id_educational_subje_key" ON "legacy_subject_mappings"("legacy_subject_id", "educational_subject_id");

-- CreateIndex
CREATE INDEX "question_classifications_question_id_idx" ON "question_classifications"("question_id");

-- CreateIndex
CREATE INDEX "question_classifications_grade_id_idx" ON "question_classifications"("grade_id");

-- CreateIndex
CREATE INDEX "question_classifications_track_id_idx" ON "question_classifications"("track_id");

-- CreateIndex
CREATE INDEX "question_classifications_subject_id_idx" ON "question_classifications"("subject_id");

-- CreateIndex
CREATE INDEX "question_classifications_unit_id_idx" ON "question_classifications"("unit_id");

-- CreateIndex
CREATE INDEX "question_classifications_lesson_id_idx" ON "question_classifications"("lesson_id");

-- CreateIndex
CREATE INDEX "question_classifications_status_idx" ON "question_classifications"("status");

-- CreateIndex
CREATE INDEX "question_classifications_source_idx" ON "question_classifications"("source");

-- CreateIndex
CREATE INDEX "question_classifications_question_id_is_primary_idx" ON "question_classifications"("question_id", "is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "question_classifications_question_id_subject_id_unit_id_les_key" ON "question_classifications"("question_id", "subject_id", "unit_id", "lesson_id");

-- CreateIndex
CREATE INDEX "catalog_audit_logs_actor_user_id_idx" ON "catalog_audit_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "catalog_audit_logs_entity_type_entity_id_idx" ON "catalog_audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "catalog_audit_logs_created_at_idx" ON "catalog_audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "educational_tracks" ADD CONSTRAINT "educational_tracks_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_subjects" ADD CONSTRAINT "educational_subjects_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_subjects" ADD CONSTRAINT "educational_subjects_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "educational_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_units" ADD CONSTRAINT "educational_units_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_lessons" ADD CONSTRAINT "educational_lessons_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "educational_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legacy_subject_mappings" ADD CONSTRAINT "legacy_subject_mappings_legacy_subject_id_fkey" FOREIGN KEY ("legacy_subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legacy_subject_mappings" ADD CONSTRAINT "legacy_subject_mappings_educational_subject_id_fkey" FOREIGN KEY ("educational_subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "educational_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "educational_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "educational_lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_classifications" ADD CONSTRAINT "question_classifications_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_audit_logs" ADD CONSTRAINT "catalog_audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
