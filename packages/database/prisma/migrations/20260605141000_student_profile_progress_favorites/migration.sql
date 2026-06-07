-- CreateEnum
CREATE TYPE "ProfileVisibility" AS ENUM ('PRIVATE', 'FRIENDS', 'PUBLIC');

-- CreateEnum
CREATE TYPE "FavoriteQuestionStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProgressMasteryLevel" AS ENUM ('NEW', 'LEARNING', 'PRACTICING', 'MASTERED');

-- CreateTable
CREATE TABLE "student_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "grade_id" TEXT,
    "track_id" TEXT,
    "school_name" VARCHAR(160),
    "governorate" VARCHAR(120),
    "city" VARCHAR(120),
    "bio" VARCHAR(500),
    "avatar_url" VARCHAR(500),
    "visibility" "ProfileVisibility" NOT NULL DEFAULT 'PRIVATE',
    "daily_goal_questions" INTEGER NOT NULL DEFAULT 10,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_questions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "status" "FavoriteQuestionStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_subject_progress" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "answered_questions" INTEGER NOT NULL DEFAULT 0,
    "correct_answers" INTEGER NOT NULL DEFAULT 0,
    "incorrect_answers" INTEGER NOT NULL DEFAULT 0,
    "score_percentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "mastery_level" "ProgressMasteryLevel" NOT NULL DEFAULT 'NEW',
    "last_activity_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_subject_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_daily_activities" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "activity_date" DATE NOT NULL,
    "answered_questions" INTEGER NOT NULL DEFAULT 0,
    "correct_answers" INTEGER NOT NULL DEFAULT 0,
    "completed_attempts" INTEGER NOT NULL DEFAULT 0,
    "earned_points" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_daily_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_streaks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "current_days" INTEGER NOT NULL DEFAULT 0,
    "longest_days" INTEGER NOT NULL DEFAULT 0,
    "last_activity_date" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_streaks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles"("user_id");

-- CreateIndex
CREATE INDEX "student_profiles_grade_id_idx" ON "student_profiles"("grade_id");

-- CreateIndex
CREATE INDEX "student_profiles_track_id_idx" ON "student_profiles"("track_id");

-- CreateIndex
CREATE INDEX "favorite_questions_user_id_status_idx" ON "favorite_questions"("user_id", "status");

-- CreateIndex
CREATE INDEX "favorite_questions_question_id_idx" ON "favorite_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_questions_user_id_question_id_key" ON "favorite_questions"("user_id", "question_id");

-- CreateIndex
CREATE INDEX "student_subject_progress_user_id_idx" ON "student_subject_progress"("user_id");

-- CreateIndex
CREATE INDEX "student_subject_progress_subject_id_idx" ON "student_subject_progress"("subject_id");

-- CreateIndex
CREATE INDEX "student_subject_progress_mastery_level_idx" ON "student_subject_progress"("mastery_level");

-- CreateIndex
CREATE UNIQUE INDEX "student_subject_progress_user_id_subject_id_key" ON "student_subject_progress"("user_id", "subject_id");

-- CreateIndex
CREATE INDEX "student_daily_activities_user_id_idx" ON "student_daily_activities"("user_id");

-- CreateIndex
CREATE INDEX "student_daily_activities_activity_date_idx" ON "student_daily_activities"("activity_date");

-- CreateIndex
CREATE UNIQUE INDEX "student_daily_activities_user_id_activity_date_key" ON "student_daily_activities"("user_id", "activity_date");

-- CreateIndex
CREATE UNIQUE INDEX "student_streaks_user_id_key" ON "student_streaks"("user_id");

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "educational_tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_questions" ADD CONSTRAINT "favorite_questions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_questions" ADD CONSTRAINT "favorite_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_subject_progress" ADD CONSTRAINT "student_subject_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_subject_progress" ADD CONSTRAINT "student_subject_progress_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_daily_activities" ADD CONSTRAINT "student_daily_activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_streaks" ADD CONSTRAINT "student_streaks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
