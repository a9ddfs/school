-- CreateEnum
CREATE TYPE "MinisterialModelStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MinisterialExamRound" AS ENUM ('FIRST', 'SECOND', 'THIRD', 'SPECIAL');

-- CreateEnum
CREATE TYPE "MinisterialModelAttemptStatus" AS ENUM ('STARTED', 'FINISHED', 'CANCELLED');

-- AlterTable
ALTER TABLE "exam_attempts" ADD COLUMN     "ministerial_model_id" TEXT;

-- CreateTable
CREATE TABLE "ministerial_models" (
    "id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "track_id" TEXT,
    "subject_id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "year" INTEGER,
    "round" "MinisterialExamRound",
    "duration_seconds" INTEGER,
    "description" VARCHAR(1000),
    "status" "MinisterialModelStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministerial_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ministerial_model_questions" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "order" INTEGER NOT NULL,
    "score" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministerial_model_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ministerial_models_grade_id_idx" ON "ministerial_models"("grade_id");

-- CreateIndex
CREATE INDEX "ministerial_models_track_id_idx" ON "ministerial_models"("track_id");

-- CreateIndex
CREATE INDEX "ministerial_models_subject_id_idx" ON "ministerial_models"("subject_id");

-- CreateIndex
CREATE INDEX "ministerial_models_status_idx" ON "ministerial_models"("status");

-- CreateIndex
CREATE INDEX "ministerial_models_year_idx" ON "ministerial_models"("year");

-- CreateIndex
CREATE INDEX "ministerial_model_questions_question_id_idx" ON "ministerial_model_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "ministerial_model_questions_model_id_question_id_key" ON "ministerial_model_questions"("model_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "ministerial_model_questions_model_id_order_key" ON "ministerial_model_questions"("model_id", "order");

-- CreateIndex
CREATE INDEX "exam_attempts_ministerial_model_id_idx" ON "exam_attempts"("ministerial_model_id");

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_ministerial_model_id_fkey" FOREIGN KEY ("ministerial_model_id") REFERENCES "ministerial_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ministerial_models" ADD CONSTRAINT "ministerial_models_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ministerial_models" ADD CONSTRAINT "ministerial_models_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "educational_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ministerial_models" ADD CONSTRAINT "ministerial_models_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ministerial_model_questions" ADD CONSTRAINT "ministerial_model_questions_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "ministerial_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ministerial_model_questions" ADD CONSTRAINT "ministerial_model_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
