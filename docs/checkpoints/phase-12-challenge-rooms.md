# Phase 12 Challenge Rooms Checkpoint

- Execution date: 2026-06-05
- Migration: `20260605150500_challenge_rooms`
- Backup: `data/backups/postgresql/20260605-150235/question-bank.sql`

## New Files

- `apps/api/src/modules/challenges/dto/challenges.dto.ts`
- `apps/api/src/modules/challenges/challenges.controller.ts`
- `apps/api/src/modules/challenges/challenges.module.ts`
- `apps/api/src/modules/challenges/challenges.service.ts`
- `apps/api/scripts/challenge-live-smoke.ts`
- `docs/challenges/live-challenge-rooms.md`
- `infrastructure/scripts/verify-challenge-rooms-migration.ps1`
- `packages/database/prisma/migrations/20260605150500_challenge_rooms/migration.sql`
- `packages/database/src/verify-challenge-rooms.ts`

## Modified Files

- `apps/api/package.json`
- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/src/modules/redis/redis.service.ts`
- `apps/api/src/modules/realtime/realtime.gateway.ts`
- `apps/api/src/modules/realtime/realtime.module.ts`
- `apps/api/test/app.e2e-spec.ts`
- `apps/api/test/support/question-bank-database.real.ts`
- `package.json`
- `packages/database/package.json`
- `packages/database/prisma/schema.prisma`
- `packages/database/src/index.ts`
- `packages/database/src/seed-auth.ts`

## Migration

- Verification script: passed.
- SQL review: passed; it creates challenge enums/tables only and does not alter
  legacy question-bank tables.
- Deploy: passed with `pnpm db:migrate:deploy`.
- Prisma generate: passed.
- New enums: `ChallengeType`, `ChallengeStatus`,
  `ChallengeParticipantStatus`, `ChallengeQuestionStatus`.
- New tables: `challenges`, `challenge_participants`,
  `challenge_questions`, `challenge_answers`, `challenge_results`,
  `challenge_invites`.

## Permissions

- Added `challenges.read.self`, `challenges.invite`, `challenges.cancel`.
- Existing `challenges.join` and `challenges.create` remain in use.
- Auth seed result: roles 4, permissions 24, users 0 after smoke cleanup.

## API And Realtime

- REST:
  - `POST /api/v1/challenges`
  - `GET /api/v1/challenges/:challengeId`
  - `GET /api/v1/challenges/history`
  - `POST /api/v1/challenges/:challengeId/invite`
  - `POST /api/v1/challenges/:challengeId/cancel`
- Socket events added:
  - `challenge:create`
  - `challenge:join`
  - `challenge:leave`
  - `challenge:ready`
  - `challenge:start`
  - `challenge:answer`
  - `challenge:next`
  - `challenge:state`
  - `challenge:invite`
- Temporary event removed:
  - `challenge:access-check`

## Runtime Smoke

- `pnpm api:challenge:live-smoke`: passed.
- Created a temporary student and challenge.
- Received live challenge state over Socket.IO.
- Verified payload did not expose correct answer metadata.
- Temporary smoke cleanup: passed.

## Verification

- `pnpm db:prisma:verify`: passed.
- `pnpm db:challenges:verify`: passed.
- `pnpm --filter @question-bank/database build`: passed.
- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- Unit tests: passed, 19 tests.
- e2e tests: passed, 21 tests, with the known Jest open-handle warning.
- Final process check: API closed, no project Node/Jest/watch process remained.

## New Table Counts After Cleanup

- roles: 4
- permissions: 24
- users: 0
- challenges: 0
- challenge_participants: 0
- challenge_questions: 0
- challenge_answers: 0
- challenge_results: 0
- challenge_invites: 0

## Legacy Data Comparison

- questions before/after: 18,291 / 18,291
- legacy subjects before/after: 5 / 5
- question options before/after: 35,921 / 35,921
- question classifications: 18,291

## Issues Fixed

- Added the reverse Prisma relation from `question_options` to
  `ChallengeAnswer` after validation required it.
- Updated e2e coverage to stop relying on the removed temporary
  `challenge:access-check` event.
- `challenge:next` is present but returns a safe not-available error; full
  multi-question sequencing can be expanded later.

## Remaining Work

- Continue with Phase 13 matchmaking, async challenges, and daily challenges.
- Add deeper e2e coverage for challenge REST and Socket.IO flows.
