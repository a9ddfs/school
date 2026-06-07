-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "import_log" (
    "id" BIGSERIAL NOT NULL,
    "file_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "imported_rows" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,

    CONSTRAINT "import_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metadata" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "metadata_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "passages" (
    "id" BIGSERIAL NOT NULL,
    "source_set_id" BIGINT NOT NULL,
    "model_number" TEXT,
    "model_code" TEXT,
    "passage_text" TEXT NOT NULL,
    "source_question_page" TEXT,

    CONSTRAINT "passages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_options" (
    "id" BIGSERIAL NOT NULL,
    "question_id" BIGINT NOT NULL,
    "option_key" TEXT NOT NULL,
    "option_text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" BIGSERIAL NOT NULL,
    "source_set_id" BIGINT NOT NULL,
    "subject_id" BIGINT NOT NULL,
    "passage_id" BIGINT,
    "external_id" TEXT,
    "grade" TEXT,
    "unit" TEXT,
    "lesson" TEXT,
    "lesson_title" TEXT,
    "model_number" TEXT,
    "model_code" TEXT,
    "question_number" TEXT,
    "question_type" TEXT NOT NULL,
    "section" TEXT,
    "question_text" TEXT NOT NULL,
    "correct_option_number" TEXT,
    "correct_answer" TEXT NOT NULL,
    "explanation" TEXT,
    "source_reference" TEXT,
    "source_question_page" TEXT,
    "source_answer_page" TEXT,
    "extraction_status" TEXT,
    "notes" TEXT,
    "review_required" BOOLEAN NOT NULL DEFAULT false,
    "fingerprint" TEXT NOT NULL,
    "original_payload_json" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "search_vector" TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', coalesce(question_text, '') || ' ' || coalesce(explanation, '') || ' ' || coalesce(source_reference, ''))) STORED,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_sets" (
    "id" BIGSERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "subject_id" BIGINT NOT NULL,
    "title" TEXT NOT NULL,
    "academic_year" TEXT,
    "source_kind" TEXT,
    "imported_file" TEXT NOT NULL,
    "original_source_file" TEXT,
    "imported_rows" INTEGER NOT NULL DEFAULT 0,
    "review_required_rows" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,

    CONSTRAINT "source_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" BIGSERIAL NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_passages_source_model" ON "passages"("source_set_id", "model_number", "model_code");

-- CreateIndex
CREATE UNIQUE INDEX "passages_source_set_id_model_number_model_code_passage_text_key" ON "passages"("source_set_id", "model_number", "model_code", "passage_text");

-- CreateIndex
CREATE INDEX "idx_options_question" ON "question_options"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "question_options_question_id_option_key_key" ON "question_options"("question_id", "option_key");

-- CreateIndex
CREATE INDEX "idx_questions_fingerprint" ON "questions"("fingerprint");

-- CreateIndex
CREATE INDEX "idx_questions_lesson" ON "questions"("lesson");

-- CreateIndex
CREATE INDEX "idx_questions_review" ON "questions"("review_required");

-- CreateIndex
CREATE INDEX "idx_questions_search_vector" ON "questions" USING GIN ("search_vector");

-- CreateIndex
CREATE INDEX "idx_questions_source_set" ON "questions"("source_set_id");

-- CreateIndex
CREATE INDEX "idx_questions_subject" ON "questions"("subject_id");

-- CreateIndex
CREATE INDEX "idx_questions_type" ON "questions"("question_type");

-- CreateIndex
CREATE INDEX "idx_questions_unit" ON "questions"("unit");

-- CreateIndex
CREATE UNIQUE INDEX "source_sets_slug_key" ON "source_sets"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_name_ar_key" ON "subjects"("name_ar");

-- AddForeignKey
ALTER TABLE "passages" ADD CONSTRAINT "passages_source_set_id_fkey" FOREIGN KEY ("source_set_id") REFERENCES "source_sets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_passage_id_fkey" FOREIGN KEY ("passage_id") REFERENCES "passages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_source_set_id_fkey" FOREIGN KEY ("source_set_id") REFERENCES "source_sets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "source_sets" ADD CONSTRAINT "source_sets_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Manual SQL preserved from imported PostgreSQL schema
-- Required view definitions. Prisma introspection does not include these views as models.
CREATE VIEW questions_flat AS
SELECT
  q.id,
  s.name_ar AS subject,
  q.grade,
  q.unit,
  q.lesson,
  q.lesson_title,
  ss.title AS source_set,
  q.model_number,
  q.model_code,
  q.question_number,
  q.question_type,
  q.section,
  q.passage_id,
  q.question_text,
  MAX(CASE WHEN qo.option_key = 'A' THEN qo.option_text END) AS option_a,
  MAX(CASE WHEN qo.option_key = 'B' THEN qo.option_text END) AS option_b,
  MAX(CASE WHEN qo.option_key = 'C' THEN qo.option_text END) AS option_c,
  MAX(CASE WHEN qo.option_key = 'D' THEN qo.option_text END) AS option_d,
  q.correct_option_number,
  q.correct_answer,
  q.explanation,
  q.source_reference,
  q.source_question_page,
  q.source_answer_page,
  q.extraction_status,
  q.notes,
  q.review_required,
  q.fingerprint
FROM questions q
JOIN subjects s ON s.id = q.subject_id
JOIN source_sets ss ON ss.id = q.source_set_id
LEFT JOIN question_options qo ON qo.question_id = q.id
GROUP BY q.id, s.name_ar, ss.title;

CREATE VIEW ready_questions AS
SELECT *
FROM questions_flat
WHERE review_required = FALSE;

CREATE VIEW manual_review_questions AS
SELECT *
FROM questions_flat
WHERE review_required = TRUE;

CREATE VIEW subject_statistics AS
SELECT
  s.name_ar AS subject,
  COUNT(q.id) AS total_questions,
  COUNT(*) FILTER (WHERE q.question_type LIKE '%طµط­%') AS true_false_questions,
  COUNT(*) FILTER (WHERE q.question_type LIKE '%ط§ط®طھظٹط§ط±%') AS multiple_choice_questions,
  COUNT(*) FILTER (WHERE q.review_required = FALSE) AS ready_questions,
  COUNT(*) FILTER (WHERE q.review_required = TRUE) AS review_required_questions
FROM subjects s
LEFT JOIN questions q ON q.subject_id = s.id
GROUP BY s.id, s.name_ar
ORDER BY total_questions DESC;

CREATE VIEW source_statistics AS
SELECT
  ss.slug,
  ss.title,
  s.name_ar AS subject,
  ss.academic_year,
  ss.imported_rows AS total_questions,
  ss.review_required_rows AS review_required_questions,
  ss.original_source_file
FROM source_sets ss
JOIN subjects s ON s.id = ss.subject_id
ORDER BY s.name_ar, ss.id;

CREATE VIEW duplicate_question_groups AS
SELECT
  fingerprint,
  COUNT(*) AS occurrences,
  COUNT(DISTINCT source_set_id) AS source_sets_count
FROM questions
GROUP BY fingerprint
HAVING COUNT(*) > 1
ORDER BY occurrences DESC;
