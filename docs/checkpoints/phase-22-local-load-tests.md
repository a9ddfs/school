# Phase 22 - Basic Local Load Tests

Date: 2026-06-06

## Summary

Added a local-only load test script for safe smoke-scale and small local load validation.

## New Files

- `apps/api/scripts/load-tests/local-load-test.ts`
- `docs/performance/local-load-test.md`
- `docs/checkpoints/phase-22-local-load-tests.md`

## Modified Files

- `apps/api/package.json`
- `package.json`

## Script

- `pnpm api:load:local`
- `pnpm --filter api load:local`

## Covered Flows

- Catalog read.
- Exam attempt creation.
- Answer submission.
- Login limits.
- Socket.IO connections.
- Live room basic flow.
- Leaderboard reads.

## Verification

- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- `LOAD_USERS=2 LOAD_CONCURRENCY=2 pnpm api:load:local`: passed.
- Cleanup verification: `SELECT count(*) FROM users WHERE username LIKE 'load_test_%'` returned `0`.
- `pnpm db:prisma:verify`: passed, `questions=18291`, `subjects=5`, `question_options=35921`.
- `pnpm db:verify`: passed, database tables visible and stable.

## Data Safety

- No migration was created.
- No SQL write was executed outside test-data cleanup.
- Cleanup is restricted to `load_test_` users for this run.
- Legacy question counts remained `questions=18291`, `subjects=5`, `question_options=35921`.

## Remaining Work

- Run 20, 50, and 100 user profiles manually when ready to observe local machine capacity.
- Capture CPU, memory, and p95 latency in a later benchmarking pass.
