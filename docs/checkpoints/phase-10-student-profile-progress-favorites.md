# Phase 10 Student Profile, Progress, And Favorites Checkpoint

- Execution date: 2026-06-05
- Migration: `20260605141000_student_profile_progress_favorites`
- Backup: `data/backups/postgresql/20260605-140407/question-bank.sql`

## New Files

- `apps/api/src/modules/profile/dto/update-profile.dto.ts`
- `apps/api/src/modules/profile/profile.controller.ts`
- `apps/api/src/modules/profile/profile.module.ts`
- `apps/api/src/modules/profile/profile.service.ts`
- `apps/api/src/modules/favorites/dto/favorites.dto.ts`
- `apps/api/src/modules/favorites/favorites.controller.ts`
- `apps/api/src/modules/favorites/favorites.module.ts`
- `apps/api/src/modules/favorites/favorites.service.ts`
- `apps/api/src/modules/progress/progress.controller.ts`
- `apps/api/src/modules/progress/progress.module.ts`
- `apps/api/src/modules/progress/progress.service.ts`
- `docs/student/student-profile-progress-favorites.md`
- `infrastructure/scripts/verify-student-profile-progress-favorites-migration.ps1`
- `packages/database/prisma/migrations/20260605141000_student_profile_progress_favorites/migration.sql`

## Modified Files

- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/src/modules/exams/exams.module.ts`
- `apps/api/src/modules/exams/exams.service.ts`
- `apps/api/test/support/question-bank-database.real.ts`
- `package.json`
- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`

## Migration

- Verification script: passed.
- SQL review: passed; it creates new enums, tables, relations, and indexes only.
- Deploy: passed with `pnpm db:migrate:deploy`.
- Prisma generate: passed.
- New enums: `ProfileVisibility`, `FavoriteQuestionStatus`,
  `ProgressMasteryLevel`.
- New tables: `student_profiles`, `favorite_questions`,
  `student_subject_progress`, `student_daily_activities`, `student_streaks`.

## Permissions

- Added `profile.read.self`, `profile.update.self`, `favorites.read.self`,
  `favorites.manage.self`, `progress.read.self`.
- Auth seed result: roles 4, permissions 18, users 0 after smoke cleanup.

## API

- Profile:
  - `GET /api/v1/profile/me`
  - `PATCH /api/v1/profile/me`
- Favorites:
  - `GET /api/v1/favorites`
  - `POST /api/v1/favorites/:questionId`
  - `PATCH /api/v1/favorites/:questionId`
  - `DELETE /api/v1/favorites/:questionId`
- Progress:
  - `GET /api/v1/progress/overview`
  - `GET /api/v1/progress/subjects`
  - `GET /api/v1/progress/daily`
  - `GET /api/v1/progress/streak`

## Runtime Smoke

- Register temporary student: passed.
- `GET /profile/me`: passed and created the self profile.
- `PATCH /profile/me`: passed with `dailyGoalQuestions = 12`.
- Add/list/delete favorite: passed.
- Favorite response safety: passed; no correct answer metadata was exposed.
- Create, answer, and finish a training attempt: passed.
- Progress update after finish: passed with `answeredQuestions = 1`.
- Streak update after finish: passed with `currentDays = 1`.
- Temporary smoke data cleanup: passed.

## Verification

- Docker: PostgreSQL and Redis containers are healthy.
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
- Final process check: port 4000 closed, no project Node/Jest/watch process
  remained.

## New Table Counts After Cleanup

- roles: 4
- permissions: 18
- users: 0
- student_profiles: 0
- favorite_questions: 0
- student_subject_progress: 0
- student_daily_activities: 0
- student_streaks: 0

## Legacy Data Comparison

- questions before/after: 18,291 / 18,291
- legacy subjects before/after: 5 / 5
- question options before/after: 35,921 / 35,921
- ready questions: 15,675
- manual review questions: 2,616
- question classifications: 18,291

## Issues Fixed

- `FavoritesService` now rejects non-numeric question ids with a safe 400.
- Favorite update/delete now return safe 404 responses when the favorite does
  not exist.
- Favorites pagination now has service-side normalization to avoid invalid
  Prisma pagination values.
- e2e initially failed because the real database test adapter did not export
  Phase 10 enums. The adapter now exports `ProfileVisibility`,
  `FavoriteQuestionStatus`, and `ProgressMasteryLevel`.
- Two verify commands initially hit sandbox `spawn EPERM` from `tsx/esbuild`;
  rerunning the same read-only checks outside the sandbox passed.

## Remaining Work

- Add dedicated e2e coverage for Profile, Favorites, and Progress endpoints
  after the database test adapter is expanded for the new models.
- Continue with Phase 11 ministerial models.
