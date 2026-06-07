-- AlterTable
ALTER TABLE "challenges" ADD COLUMN     "invite_code" VARCHAR(40),
ADD COLUMN     "invite_expires_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "matchmaking_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "matched_user_id" TEXT,
    "grade_id" TEXT,
    "subject_id" TEXT,
    "challenge_id" TEXT,
    "status" VARCHAR(40) NOT NULL DEFAULT 'WAITING',
    "wait_ms" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "matched_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),

    CONSTRAINT "matchmaking_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_challenges" (
    "id" TEXT NOT NULL,
    "challenge_date" DATE NOT NULL,
    "grade_id" TEXT,
    "subject_id" TEXT,
    "title" VARCHAR(180) NOT NULL,
    "question_count" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_challenge_questions" (
    "id" TEXT NOT NULL,
    "daily_challenge_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_challenge_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_challenge_attempts" (
    "id" TEXT NOT NULL,
    "daily_challenge_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "challenge_id" TEXT,
    "official" BOOLEAN NOT NULL DEFAULT true,
    "score" INTEGER NOT NULL DEFAULT 0,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_challenge_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "matchmaking_history_user_id_idx" ON "matchmaking_history"("user_id");

-- CreateIndex
CREATE INDEX "matchmaking_history_matched_user_id_idx" ON "matchmaking_history"("matched_user_id");

-- CreateIndex
CREATE INDEX "matchmaking_history_grade_id_subject_id_idx" ON "matchmaking_history"("grade_id", "subject_id");

-- CreateIndex
CREATE INDEX "matchmaking_history_status_idx" ON "matchmaking_history"("status");

-- CreateIndex
CREATE INDEX "matchmaking_history_created_at_idx" ON "matchmaking_history"("created_at");

-- CreateIndex
CREATE INDEX "daily_challenges_challenge_date_idx" ON "daily_challenges"("challenge_date");

-- CreateIndex
CREATE INDEX "daily_challenges_grade_id_idx" ON "daily_challenges"("grade_id");

-- CreateIndex
CREATE INDEX "daily_challenges_subject_id_idx" ON "daily_challenges"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_challenges_challenge_date_grade_id_subject_id_key" ON "daily_challenges"("challenge_date", "grade_id", "subject_id");

-- CreateIndex
CREATE INDEX "daily_challenge_questions_question_id_idx" ON "daily_challenge_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_challenge_questions_daily_challenge_id_question_id_key" ON "daily_challenge_questions"("daily_challenge_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_challenge_questions_daily_challenge_id_order_key" ON "daily_challenge_questions"("daily_challenge_id", "order");

-- CreateIndex
CREATE INDEX "daily_challenge_attempts_user_id_idx" ON "daily_challenge_attempts"("user_id");

-- CreateIndex
CREATE INDEX "daily_challenge_attempts_challenge_id_idx" ON "daily_challenge_attempts"("challenge_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_challenge_attempts_daily_challenge_id_user_id_officia_key" ON "daily_challenge_attempts"("daily_challenge_id", "user_id", "official");

-- CreateIndex
CREATE UNIQUE INDEX "challenges_invite_code_key" ON "challenges"("invite_code");

-- CreateIndex
CREATE INDEX "challenges_invite_code_idx" ON "challenges"("invite_code");

-- AddForeignKey
ALTER TABLE "matchmaking_history" ADD CONSTRAINT "matchmaking_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matchmaking_history" ADD CONSTRAINT "matchmaking_history_matched_user_id_fkey" FOREIGN KEY ("matched_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matchmaking_history" ADD CONSTRAINT "matchmaking_history_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenges" ADD CONSTRAINT "daily_challenges_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenges" ADD CONSTRAINT "daily_challenges_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenge_questions" ADD CONSTRAINT "daily_challenge_questions_daily_challenge_id_fkey" FOREIGN KEY ("daily_challenge_id") REFERENCES "daily_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenge_questions" ADD CONSTRAINT "daily_challenge_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenge_attempts" ADD CONSTRAINT "daily_challenge_attempts_daily_challenge_id_fkey" FOREIGN KEY ("daily_challenge_id") REFERENCES "daily_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenge_attempts" ADD CONSTRAINT "daily_challenge_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_challenge_attempts" ADD CONSTRAINT "daily_challenge_attempts_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE SET NULL ON UPDATE CASCADE;
