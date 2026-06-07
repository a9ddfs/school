# Phase 16 Notifications Checkpoint

Date: 2026-06-06

## Summary

Added basic in-app notifications with list and read endpoints. Notifications
are created initially for achievement unlocks and challenge invites.

## Migration

- Backup before migration:
  `data/backups/postgresql/20260606-163821/question-bank.sql`
- Migration:
  `20260606164000_notifications_foundation`
- Verification script:
  `infrastructure/scripts/verify-notifications-migration.ps1`

## New Files

- `apps/api/src/modules/notifications/*`
- `apps/api/scripts/notifications-smoke.ts`
- `packages/database/src/verify-notifications.ts`
- `infrastructure/scripts/verify-notifications-migration.ps1`
- `docs/notifications/notifications.md`

## Modified Files

- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`
- `packages/database/package.json`
- `package.json`
- `apps/api/package.json`
- `apps/api/src/app.module.ts`
- `apps/api/src/modules/gamification/*`
- `apps/api/src/modules/challenges/*`
- `apps/api/test/support/question-bank-database.real.ts`

## Results

- Backup: passed
- Migration SQL verification: passed
- Migration deploy: passed after removing UTF-8 BOM from generated SQL and
  resolving the failed attempt as rolled back
- Prisma generate: passed
- Auth seed: passed; permissions count 36
- Database build: passed
- API typecheck: passed
- API lint: passed
- API build: passed
- API e2e: passed; 22 tests passed
- Notifications smoke: passed
- Notifications verify after smoke: passed
- Prisma verify: passed; questions 18291, subjects 5, question_options 35921

## Final Counts

- `notifications`: 0
- `questions`: 18291
- `subjects`: 5
- `question_options`: 35921

## Notes

- External push notifications were not added.
- The generated migration file initially contained a UTF-8 BOM from PowerShell
  output. PostgreSQL rejected the file before applying any SQL. The file was
  rewritten without BOM, the failed migration record was marked rolled back, and
  `migrate deploy` then succeeded.
