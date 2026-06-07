# Phase 08 Educational Catalog Checkpoint

- Execution time: 2026-06-04 07:23 Asia/Riyadh
- Migration: `20260604073000_educational_catalog`
- Backup: `data/backups/postgresql/20260604-072304/question-bank.sql`
- Backup SHA-256:
  `D1365D80504804B6D58F95D1C143A36B3CF28A67E3E27EC8401CB4C245F6E45F`

## New Files

- `apps/api/src/modules/catalog/catalog.controller.ts`
- `apps/api/src/modules/catalog/catalog.module.ts`
- `apps/api/src/modules/catalog/catalog.service.ts`
- `apps/api/src/modules/catalog/catalog.service.spec.ts`
- `apps/api/src/modules/catalog/dto/catalog-query.dto.ts`
- `apps/api/src/modules/catalog/dto/pagination-query.dto.ts`
- `apps/api/src/modules/catalog/interfaces/catalog.interfaces.ts`
- `docs/catalog/educational-catalog.md`
- `docs/database/educational-catalog-migration.md`
- `docs/database/pre-educational-catalog-backup.md`
- `infrastructure/scripts/verify-educational-catalog-migration.ps1`
- `packages/database/prisma/migrations/20260604073000_educational_catalog/migration.sql`
- `packages/database/src/classify-legacy-questions-by-subject.ts`
- `packages/database/src/map-legacy-subjects.ts`
- `packages/database/src/seed-educational-catalog.ts`
- `packages/database/src/verify-educational-catalog.ts`

## Modified Files

- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/test/app.e2e-spec.ts`
- `apps/api/test/support/question-bank-database.real.ts`
- `package.json`
- `packages/database/package.json`
- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`

## Migration

- Verification result: passed.
- Deploy result: applied successfully.
- New enums: `CatalogStatus`, `ClassificationStatus`,
  `ClassificationSource`.
- New tables: `educational_grades`, `educational_tracks`,
  `educational_subjects`, `educational_units`, `educational_lessons`,
  `legacy_subject_mappings`, `question_classifications`, `catalog_audit_logs`.

## Catalog Counts

- Grades: 2
- Tracks: 4
- Legacy subjects: 5
- Educational subjects: 5
- Legacy mappings: 5
- Units: 0
- Lessons: 0
- Question classifications: 18,291
- Unclassified: 0
- Partially classified: 18,291
- Classified: 0
- Needs review: 0

## Permissions

- Before: roles 2, permissions 7, users 0.
- After: roles 4, permissions 10, users 0.
- Added permissions: `catalog.read`, `catalog.manage`,
  `catalog.classifications.review`.
- Added roles: `content_editor`, `content_reviewer`.
- No users were created.

## Legacy Data Comparison

- Before: questions 18,291; subjects 5; question options 35,921.
- After: questions 18,291; subjects 5; question options 35,921.
- ready questions: 15,675.
- manual review questions: 2,616.

## Verification Results

- Docker: PostgreSQL and Redis healthy.
- PostgreSQL health: accepting connections.
- Redis health: `PONG`.
- `pnpm db:prisma:verify`: passed.
- `pnpm db:verify`: passed.
- `pnpm db:catalog:verify`: passed.
- `pnpm --filter @question-bank/database typecheck`: passed.
- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- `pnpm --filter api test -- --runInBand`: passed, 19 tests.
- `pnpm --filter api test:e2e -- --runInBand`: passed, 21 tests.
- `GET /api/v1/health`: passed.
- `GET /api/v1/health/database`: passed.
- `GET /api/v1/health/redis`: passed.
- `GET /api/v1/health/realtime`: passed.
- Realtime smoke: passed.
- Reconnect smoke: passed.
- Catalog runtime smoke: passed with a temporary student, 2 grades, 5
  subjects, 2 question items, and no answer metadata exposure.

## Catalog Endpoints

- `GET /api/v1/catalog/grades`
- `GET /api/v1/catalog/grades/:gradeId/tracks`
- `GET /api/v1/catalog/grades/:gradeId/subjects`
- `GET /api/v1/catalog/subjects/:subjectId/units`
- `GET /api/v1/catalog/units/:unitId/lessons`
- `GET /api/v1/catalog/subjects/:subjectId/statistics`
- `GET /api/v1/catalog/questions`

## Notes

- `challenge:access-check` was left in place.
- No Next.js pages, write endpoints, challenge rooms, matchmaking, or
  leaderboards were added.
- No unit or lesson auto-classification was performed.
- Jest e2e still reports the known one-second open-handle warning after
  success.
- Runtime issue found and fixed: `GET /api/v1/catalog/questions` initially
  passed string query values to Prisma for `take` and an undefined `page`.
  `CatalogService` now normalizes and validates pagination before querying.
- Final process check: no project `node`, `pnpm`, `tsx`, or `jest` processes
  remained, and port 4000 was closed.
