# Phase 11 Ministerial Models Checkpoint

- Execution date: 2026-06-05
- Migration: `20260605143000_ministerial_models`
- Backup: `data/backups/postgresql/20260605-142753/question-bank.sql`

## New Files

- `apps/api/src/modules/ministerial-models/dto/ministerial-models.dto.ts`
- `apps/api/src/modules/ministerial-models/ministerial-models-admin.controller.ts`
- `apps/api/src/modules/ministerial-models/ministerial-models.controller.ts`
- `apps/api/src/modules/ministerial-models/ministerial-models.module.ts`
- `apps/api/src/modules/ministerial-models/ministerial-models.service.ts`
- `docs/ministerial-models/ministerial-models.md`
- `infrastructure/scripts/verify-ministerial-models-migration.ps1`
- `packages/database/prisma/migrations/20260605143000_ministerial_models/migration.sql`
- `packages/database/src/verify-ministerial-models.ts`

## Modified Files

- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/src/modules/exams/exams.module.ts`
- `apps/api/src/modules/exams/exams.service.ts`
- `apps/api/test/support/question-bank-database.real.ts`
- `package.json`
- `packages/database/package.json`
- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`

## Migration

- Verification script: passed.
- SQL review: passed; no destructive SQL and no alteration of legacy question
  tables.
- Deploy: passed with `pnpm db:migrate:deploy`.
- Prisma generate: passed.
- New enums: `MinisterialModelStatus`, `MinisterialExamRound`,
  `MinisterialModelAttemptStatus`.
- New tables: `ministerial_models`, `ministerial_model_questions`.
- Existing table extension: nullable `exam_attempts.ministerial_model_id`.

## Permissions

- Added `ministerial_models.read`, `ministerial_models.take`,
  `ministerial_models.manage`.
- Student receives read and take.
- Admin receives all permissions through the existing seed behavior.
- Content editor and content reviewer receive manage permission.
- Auth seed result: roles 4, permissions 21, users 0 after smoke cleanup.

## API

- Student:
  - `GET /api/v1/ministerial-models`
  - `GET /api/v1/ministerial-models/:modelId`
  - `POST /api/v1/ministerial-models/:modelId/attempts`
- Admin:
  - `GET /api/v1/admin/ministerial-models`
  - `GET /api/v1/admin/ministerial-models/:modelId`
  - `POST /api/v1/admin/ministerial-models`
  - `PATCH /api/v1/admin/ministerial-models/:modelId`
  - `PATCH /api/v1/admin/ministerial-models/:modelId/status`
  - `POST /api/v1/admin/ministerial-models/:modelId/questions`
  - `DELETE /api/v1/admin/ministerial-models/:modelId/questions/:questionId`

## Runtime Smoke

- Temporary user registration: passed.
- Temporary content editor role assignment for smoke only: passed.
- Admin model creation: passed.
- Add model question: passed after selecting a verified available question.
- Publish model: passed.
- Student read of published model: passed.
- Student attempt creation: passed with `mode = EXAM`.
- Attempt linked to `ministerialModelId`: passed.
- Published model payload safety: passed; no correct answer metadata exposed.
- Temporary smoke cleanup: passed.

## Verification

- Docker: PostgreSQL and Redis containers are healthy.
- PostgreSQL: accepting connections.
- Redis: PONG.
- `pnpm db:migrate:status`: passed, schema up to date.
- `pnpm db:prisma:verify`: passed.
- `pnpm db:verify`: passed.
- `pnpm db:catalog:verify`: passed.
- `pnpm db:exams:verify`: passed.
- `pnpm db:ministerial:verify`: passed.
- `pnpm --filter @question-bank/database typecheck`: passed.
- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- Unit tests: passed, 19 tests.
- e2e tests: passed, 21 tests, with the known Jest open-handle warning.
- Final process check: port 4000 closed, no project Node/Jest/watch process
  remained.

## New Table Counts After Cleanup

- roles: 4
- permissions: 21
- users: 0
- ministerial_models: 0
- ministerial_model_questions: 0
- exam_attempts linked to ministerial models: 0

## Legacy Data Comparison

- questions before/after: 18,291 / 18,291
- legacy subjects before/after: 5 / 5
- question options before/after: 35,921 / 35,921
- ready questions: 15,675
- manual review questions: 2,616
- question classifications: 18,291

## Issues Fixed

- Prisma `format`, `validate`, and `migrate deploy` needed to run outside the
  sandbox because the schema engine download/check was blocked inside it.
- `migrate diff --output` initially wrote to a nested package-relative path.
  The generated SQL was moved to the correct migration directory and the nested
  generated path was removed.
- The migration verification script initially matched `ON UPDATE CASCADE` as a
  forbidden `UPDATE`; the pattern was narrowed to standalone `UPDATE`
  statements.
- The first smoke selected a catalog question that did not satisfy the stricter
  model-question availability check. The final smoke selected a read-only
  verified question with classification, no review requirement, and options.
- A leftover `tsx watch` process from the temporary API run was stopped.

## Remaining Work

- Add dedicated Jest e2e coverage for ministerial model endpoints after the
  test database adapter is expanded for the new models.
- Continue with Phase 12.
