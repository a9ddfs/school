-- CreateEnum
CREATE TYPE "ExamAttemptMode" AS ENUM ('TRAINING', 'EXAM');

-- CreateEnum
CREATE TYPE "ExamScopeType" AS ENUM ('SUBJECT', 'UNIT', 'LESSON', 'RANDOM', 'WRONG_ANSWERS');

-- CreateEnum
CREATE TYPE "ExamAttemptStatus" AS ENUM ('IN_PROGRESS', 'FINISHED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ExamAnswerStatus" AS ENUM ('CORRECT', 'INCORRECT', 'SKIPPED');

-- CreateEnum
CREATE TYPE "WrongAnswerStatus" AS ENUM ('ACTIVE', 'MASTERED');

-- CreateTable
CREATE TABLE "exam_attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "mode" "ExamAttemptMode" NOT NULL,
    "scope_type" "ExamScopeType" NOT NULL,
    "grade_id" TEXT,
    "track_id" TEXT,
    "subject_id" TEXT,
    "unit_id" TEXT,
    "lesson_id" TEXT,
    "status" "ExamAttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "question_count" INTEGER NOT NULL,
    "answered_count" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "incorrect_count" INTEGER NOT NULL DEFAULT 0,
    "score_percentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "duration_seconds" INTEGER,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_attempt_questions" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "order" INTEGER NOT NULL,
    "option_order" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_attempt_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_answers" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "attempt_question_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "selected_option_id" BIGINT,
    "answer_text" TEXT,
    "status" "ExamAnswerStatus" NOT NULL,
    "answered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response_time_ms" INTEGER,

    CONSTRAINT "student_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_wrong_answers" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "status" "WrongAnswerStatus" NOT NULL DEFAULT 'ACTIVE',
    "wrong_count" INTEGER NOT NULL DEFAULT 0,
    "correct_streak" INTEGER NOT NULL DEFAULT 0,
    "last_answered_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_wrong_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_attempt_audit_logs" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "event" VARCHAR(120) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_attempt_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exam_attempts_user_id_idx" ON "exam_attempts"("user_id");

-- CreateIndex
CREATE INDEX "exam_attempts_status_idx" ON "exam_attempts"("status");

-- CreateIndex
CREATE INDEX "exam_attempts_mode_idx" ON "exam_attempts"("mode");

-- CreateIndex
CREATE INDEX "exam_attempts_scope_type_idx" ON "exam_attempts"("scope_type");

-- CreateIndex
CREATE INDEX "exam_attempts_grade_id_idx" ON "exam_attempts"("grade_id");

-- CreateIndex
CREATE INDEX "exam_attempts_subject_id_idx" ON "exam_attempts"("subject_id");

-- CreateIndex
CREATE INDEX "exam_attempts_created_at_idx" ON "exam_attempts"("created_at");

-- CreateIndex
CREATE INDEX "exam_attempt_questions_question_id_idx" ON "exam_attempt_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempt_questions_attempt_id_question_id_key" ON "exam_attempt_questions"("attempt_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempt_questions_attempt_id_order_key" ON "exam_attempt_questions"("attempt_id", "order");

-- CreateIndex
CREATE UNIQUE INDEX "student_answers_attempt_question_id_key" ON "student_answers"("attempt_question_id");

-- CreateIndex
CREATE INDEX "student_answers_attempt_id_idx" ON "student_answers"("attempt_id");

-- CreateIndex
CREATE INDEX "student_answers_user_id_idx" ON "student_answers"("user_id");

-- CreateIndex
CREATE INDEX "student_answers_question_id_idx" ON "student_answers"("question_id");

-- CreateIndex
CREATE INDEX "student_answers_status_idx" ON "student_answers"("status");

-- CreateIndex
CREATE INDEX "student_wrong_answers_user_id_status_idx" ON "student_wrong_answers"("user_id", "status");

-- CreateIndex
CREATE INDEX "student_wrong_answers_question_id_idx" ON "student_wrong_answers"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_wrong_answers_user_id_question_id_key" ON "student_wrong_answers"("user_id", "question_id");

-- CreateIndex
CREATE INDEX "exam_attempt_audit_logs_attempt_id_idx" ON "exam_attempt_audit_logs"("attempt_id");

-- CreateIndex
CREATE INDEX "exam_attempt_audit_logs_user_id_idx" ON "exam_attempt_audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "exam_attempt_audit_logs_event_idx" ON "exam_attempt_audit_logs"("event");

-- CreateIndex
CREATE INDEX "exam_attempt_audit_logs_created_at_idx" ON "exam_attempt_audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "educational_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "educational_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "educational_lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempt_questions" ADD CONSTRAINT "exam_attempt_questions_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempt_questions" ADD CONSTRAINT "exam_attempt_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_attempt_question_id_fkey" FOREIGN KEY ("attempt_question_id") REFERENCES "exam_attempt_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "question_options"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_wrong_answers" ADD CONSTRAINT "student_wrong_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_wrong_answers" ADD CONSTRAINT "student_wrong_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempt_audit_logs" ADD CONSTRAINT "exam_attempt_audit_logs_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempt_audit_logs" ADD CONSTRAINT "exam_attempt_audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
