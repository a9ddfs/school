# Phase 09 Exam Training Engine Checkpoint

- Execution date: 2026-06-05
- Migration: `20260605134000_exam_training_engine`
- Backup: `data/backups/postgresql/20260605-133823/question-bank.sql`

## New Files

- `apps/api/src/modules/exams/dto/exam-attempt.dto.ts`
- `apps/api/src/modules/exams/exams.controller.ts`
- `apps/api/src/modules/exams/exams.module.ts`
- `apps/api/src/modules/exams/exams.service.ts`
- `docs/exams/exam-training-engine.md`
- `infrastructure/scripts/verify-exam-training-engine-migration.ps1`
- `packages/database/prisma/migrations/20260605134000_exam_training_engine/migration.sql`
- `packages/database/src/verify-exam-training-engine.ts`

## Modified Files

- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/test/support/question-bank-database.real.ts`
- `package.json`
- `packages/database/package.json`
- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`

## Migration

- Verification script: passed.
- Deploy: passed.
- New enums: `ExamAttemptMode`, `ExamScopeType`, `ExamAttemptStatus`,
  `ExamAnswerStatus`, `WrongAnswerStatus`.
- New tables: `exam_attempts`, `exam_attempt_questions`, `student_answers`,
  `student_wrong_answers`, `exam_attempt_audit_logs`.

## Permissions

- Added `exams.take`, `exams.read.self`, `wrong_answers.read.self`.
- Auth seed result: roles 4, permissions 13, users 0 after smoke cleanup.

## Verification

- PostgreSQL: accepting connections.
- Redis: PONG.
- `pnpm db:prisma:verify`: passed.
- `pnpm db:catalog:verify`: passed.
- `pnpm db:exams:verify`: passed.
- `pnpm --filter @question-bank/database typecheck`: passed.
- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- Unit tests: passed, 19 tests.
- e2e tests: passed, 21 tests, with the known Jest open-handle warning.
- Exam runtime smoke: passed.
- Final process check: port 4000 closed, no project Node/Jest/watch process
  remained.

## Legacy Data Comparison

- questions before/after: 18,291 / 18,291
- legacy subjects before/after: 5 / 5
- question options before/after: 35,921 / 35,921
- ready questions: 15,675
- manual review questions: 2,616
- question classifications: 18,291

## Issues Fixed

- Docker Desktop was not running at the start. It was started before any
  migration or backup.
- Attempt answer submission initially returned 500 when `selectedOptionId` was
  null in a smoke script. A service guard now returns a safe 400.
- Some legacy questions do not have `question_options`; attempt selection now
  only uses questions with options.
- Exam history pagination needed service-side normalization to avoid Prisma
  receiving `NaN`.

## Remaining Work

- Add deeper Jest e2e coverage for Exams after the test adapter is extended for
  all exam models.
- Continue with Phase 10 profile, progress, and favorites.
