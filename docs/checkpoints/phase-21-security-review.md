# Phase 21 - Final Security Review

Date: 2026-06-06

## Summary

Completed the security review document and applied two safe production hardening changes.

## New Files

- `docs/security/security-review.md`
- `docs/checkpoints/phase-21-security-review.md`

## Modified Files

- `apps/api/src/bootstrap.ts`
- `apps/api/src/common/filters/http-exception.filter.ts`

## Changes

- Swagger setup now runs only outside production.
- Startup logs no longer print Swagger URL in production.
- HTTP exception filter no longer logs stack traces in production.

## Verification

- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- `pnpm --filter api test:e2e`: passed, 22 tests.
- `pnpm db:prisma:verify`: passed, `questions=18291`, `subjects=5`, `question_options=35921`.
- `pnpm db:verify`: passed, database tables visible and stable.

## Notes

- Jest still reports a post-run open-handle warning after e2e completion. The suite exits with success, but this should be investigated in a focused follow-up using `--detectOpenHandles`.

## Data Safety

- No migration was created.
- No SQL write was executed.
- Legacy question counts remained `questions=18291`, `subjects=5`, `question_options=35921`.
