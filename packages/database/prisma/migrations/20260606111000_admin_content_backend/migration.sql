-- CreateTable
CREATE TABLE "question_overrides" (
    "id" TEXT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "text_override" TEXT,
    "explanation_override" TEXT,
    "status_override" VARCHAR(80),
    "created_by_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "question_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "question_overrides_question_id_key" ON "question_overrides"("question_id");

-- CreateIndex
CREATE INDEX "question_overrides_created_by_user_id_idx" ON "question_overrides"("created_by_user_id");

-- CreateIndex
CREATE INDEX "question_overrides_reviewed_by_user_id_idx" ON "question_overrides"("reviewed_by_user_id");

-- CreateIndex
CREATE INDEX "question_overrides_status_override_idx" ON "question_overrides"("status_override");

-- AddForeignKey
ALTER TABLE "question_overrides" ADD CONSTRAINT "question_overrides_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_overrides" ADD CONSTRAINT "question_overrides_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_overrides" ADD CONSTRAINT "question_overrides_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
