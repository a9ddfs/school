-- CreateEnum
CREATE TYPE "ChallengeType" AS ENUM ('FRIEND_LIVE', 'FRIEND_ASYNC', 'GROUP_LIVE', 'RANDOM_MATCH', 'DAILY');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('WAITING', 'IN_PROGRESS', 'FINISHED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ChallengeParticipantStatus" AS ENUM ('INVITED', 'JOINED', 'READY', 'LEFT', 'DISCONNECTED', 'FINISHED');

-- CreateEnum
CREATE TYPE "ChallengeQuestionStatus" AS ENUM ('PENDING', 'ACTIVE', 'FINISHED');

-- CreateTable
CREATE TABLE "challenges" (
    "id" TEXT NOT NULL,
    "type" "ChallengeType" NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'WAITING',
    "created_by_user_id" TEXT NOT NULL,
    "grade_id" TEXT,
    "subject_id" TEXT,
    "title" VARCHAR(180),
    "question_count" INTEGER NOT NULL DEFAULT 5,
    "duration_seconds" INTEGER NOT NULL DEFAULT 60,
    "max_players" INTEGER NOT NULL DEFAULT 2,
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_participants" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "ChallengeParticipantStatus" NOT NULL DEFAULT 'JOINED',
    "score" INTEGER NOT NULL DEFAULT 0,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ready_at" TIMESTAMPTZ(6),
    "left_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_questions" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "order" INTEGER NOT NULL,
    "status" "ChallengeQuestionStatus" NOT NULL DEFAULT 'PENDING',
    "started_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_answers" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "challenge_question_id" TEXT NOT NULL,
    "participant_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "selected_option_id" BIGINT NOT NULL,
    "status" "ExamAnswerStatus" NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "answered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response_time_ms" INTEGER,

    CONSTRAINT "challenge_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_results" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "incorrect_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_invites" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "inviter_id" TEXT NOT NULL,
    "invitee_id" TEXT NOT NULL,
    "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMPTZ(6),

    CONSTRAINT "challenge_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenges_created_by_user_id_idx" ON "challenges"("created_by_user_id");

-- CreateIndex
CREATE INDEX "challenges_status_idx" ON "challenges"("status");

-- CreateIndex
CREATE INDEX "challenges_type_idx" ON "challenges"("type");

-- CreateIndex
CREATE INDEX "challenges_grade_id_idx" ON "challenges"("grade_id");

-- CreateIndex
CREATE INDEX "challenges_subject_id_idx" ON "challenges"("subject_id");

-- CreateIndex
CREATE INDEX "challenges_created_at_idx" ON "challenges"("created_at");

-- CreateIndex
CREATE INDEX "challenge_participants_user_id_idx" ON "challenge_participants"("user_id");

-- CreateIndex
CREATE INDEX "challenge_participants_status_idx" ON "challenge_participants"("status");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_participants_challenge_id_user_id_key" ON "challenge_participants"("challenge_id", "user_id");

-- CreateIndex
CREATE INDEX "challenge_questions_question_id_idx" ON "challenge_questions"("question_id");

-- CreateIndex
CREATE INDEX "challenge_questions_status_idx" ON "challenge_questions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_questions_challenge_id_question_id_key" ON "challenge_questions"("challenge_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_questions_challenge_id_order_key" ON "challenge_questions"("challenge_id", "order");

-- CreateIndex
CREATE INDEX "challenge_answers_challenge_id_idx" ON "challenge_answers"("challenge_id");

-- CreateIndex
CREATE INDEX "challenge_answers_participant_id_idx" ON "challenge_answers"("participant_id");

-- CreateIndex
CREATE INDEX "challenge_answers_user_id_idx" ON "challenge_answers"("user_id");

-- CreateIndex
CREATE INDEX "challenge_answers_question_id_idx" ON "challenge_answers"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_answers_challenge_question_id_user_id_key" ON "challenge_answers"("challenge_question_id", "user_id");

-- CreateIndex
CREATE INDEX "challenge_results_user_id_idx" ON "challenge_results"("user_id");

-- CreateIndex
CREATE INDEX "challenge_results_rank_idx" ON "challenge_results"("rank");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_results_challenge_id_user_id_key" ON "challenge_results"("challenge_id", "user_id");

-- CreateIndex
CREATE INDEX "challenge_invites_inviter_id_idx" ON "challenge_invites"("inviter_id");

-- CreateIndex
CREATE INDEX "challenge_invites_invitee_id_idx" ON "challenge_invites"("invitee_id");

-- CreateIndex
CREATE INDEX "challenge_invites_status_idx" ON "challenge_invites"("status");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_invites_challenge_id_invitee_id_key" ON "challenge_invites"("challenge_id", "invitee_id");

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "educational_grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "educational_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_questions" ADD CONSTRAINT "challenge_questions_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_questions" ADD CONSTRAINT "challenge_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_answers" ADD CONSTRAINT "challenge_answers_challenge_question_id_fkey" FOREIGN KEY ("challenge_question_id") REFERENCES "challenge_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_answers" ADD CONSTRAINT "challenge_answers_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_answers" ADD CONSTRAINT "challenge_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_answers" ADD CONSTRAINT "challenge_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_answers" ADD CONSTRAINT "challenge_answers_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "question_options"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_results" ADD CONSTRAINT "challenge_results_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_results" ADD CONSTRAINT "challenge_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_invites" ADD CONSTRAINT "challenge_invites_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_invites" ADD CONSTRAINT "challenge_invites_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_invites" ADD CONSTRAINT "challenge_invites_invitee_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
