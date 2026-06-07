# Phase 14: Gamification Foundation

Date: 2026-06-06

## Summary

Added the foundation for server-side points, student balances, achievements,
and leaderboards.

## Migration

- Backup before migration:
  `data/backups/postgresql/20260606-103436/question-bank.sql`
- Migration:
  `20260606103500_gamification_points_leaderboards_achievements`
- SQL verification script:
  `infrastructure/scripts/verify-gamification-migration.ps1`

## New Files

- `apps/api/src/modules/gamification/dto/leaderboard-query.dto.ts`
- `apps/api/src/modules/gamification/gamification.controller.ts`
- `apps/api/src/modules/gamification/gamification.module.ts`
- `apps/api/src/modules/gamification/gamification.service.ts`
- `apps/api/scripts/gamification-smoke.ts`
- `packages/database/src/verify-gamification.ts`
- `infrastructure/scripts/verify-gamification-migration.ps1`
- `docs/gamification/points-leaderboards-achievements.md`

## Modified Files

- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`
- `packages/database/package.json`
- `package.json`
- `apps/api/package.json`
- `apps/api/src/app.module.ts`
- `apps/api/src/modules/exams/exams.module.ts`
- `apps/api/src/modules/exams/exams.service.ts`
- `apps/api/test/app.e2e-spec.ts`

## Results

- Docker: passed; PostgreSQL and Redis containers healthy
- PostgreSQL health: passed; `pg_isready` accepting connections
- Redis health: passed; `PONG`
- Prisma verify before: passed before migration
- SQL verify before: passed before migration
- Migration deploy: passed
- Prisma generate: passed after rerun with network access
- Auth permission seed: passed
- Database typecheck: passed
- API typecheck: passed
- API lint: passed
- API build: passed
- Gamification database verify: passed
- API health: passed; `GET /api/v1/health` returned `status: ok`
- Realtime health: passed; `GET /api/v1/health/realtime` returned
  `status: up`
- Gamification smoke: passed; points increased from 0 to 30, rank 1 during
  smoke, and temporary user data was cleaned up
- API e2e: passed; 22 tests passed
- Prisma verify after: passed; questions 18291, subjects 5, question_options
  35921
- SQL verify after: passed

## Final Counts

- `points_transactions`: 0
- `student_points_balances`: 0
- `achievements`: 7
- `user_achievements`: 0
- `leaderboard_snapshots`: 0
- `questions`: 18291
- `subjects`: 5
- `question_options`: 35921

## Notes

- `pnpm db:generate` initially failed because Prisma needed to download a
  binary and the sandbox blocked network access. It passed after running with
  approved external access.
- Two parallel `pnpm` commands briefly created locked `_tmp_*` files. The
  temporary zero-byte files were removed with approved external access, and
  later `pnpm` commands were run sequentially.
- No legacy question tables were altered.
- No SQL was executed to modify question data.
