# Phase 07 - Socket Auth

Execution date: 2026-06-04

## Summary

Socket.IO `/challenges` now requires access-token authentication. Realtime events revalidate the session, support WebSocket permissions, and return safe realtime errors.

No migration was created. No question data was modified.

## Files Added

- `apps/api/src/modules/realtime/types/authenticated-socket.types.ts`
- `apps/api/src/modules/realtime/auth/socket-auth.service.ts`
- `apps/api/src/modules/realtime/auth/socket-auth.middleware.ts`
- `apps/api/src/modules/realtime/auth/decorators/ws-permissions.decorator.ts`
- `apps/api/src/modules/realtime/auth/guards/ws-jwt-auth.guard.ts`
- `apps/api/src/modules/realtime/auth/guards/ws-permissions.guard.ts`
- `apps/api/src/modules/realtime/auth/socket-auth.spec.ts`
- `apps/api/scripts/helpers/create-smoke-auth-session.ts`
- `docs/realtime/socket-auth.md`
- `docs/checkpoints/phase-07-socket-auth.md`

## Files Modified

- `packages/database/src/seed-auth.ts`
- `apps/api/src/modules/realtime/realtime.module.ts`
- `apps/api/src/modules/realtime/realtime.gateway.ts`
- `apps/api/src/modules/realtime/realtime.service.ts`
- `apps/api/src/modules/realtime/adapters/redis-streams-io.adapter.ts`
- `apps/api/src/common/filters/ws-exception.filter.ts`
- `apps/api/scripts/realtime-smoke-client.ts`
- `apps/api/scripts/realtime-reconnect-smoke.ts`
- `apps/api/test/app.e2e-spec.ts`
- `apps/api/test/jest-unit.json`

## Permissions

Before:

- roles: `2`
- permissions: `5`

After seed:

- roles: `2`
- permissions: `7`
- users: `0`

Added permissions:

- `challenges.join`
- `challenges.create`

Both are assigned to `student` and `admin`.

## Handshake Auth

Preferred:

`handshake.auth.accessToken`

Fallback:

`Authorization: Bearer {accessToken}`

Query-string tokens and refresh tokens are not accepted.

## Verification

- No-token connection: rejected with `connect_error`.
- Invalid-token connection: rejected with `connect_error`.
- Query-token connection: rejected with `connect_error`.
- Valid access token: connected and received `realtime:connected`.
- `auth:whoami`: returned safe identity only.
- `challenge:access-check`: succeeded with `challenges.join`.
- Missing permission: returned `realtime:error` with `FORBIDDEN`.
- After logout: open socket events and new connections were rejected.
- After logout-all: open socket events were rejected.
- Realtime health: includes `authentication=required`.

## Results

- Unit tests: passed, `9/9`.
- E2E: passed, `17/17`.
- E2E with `detectOpenHandles`: passed.
- Typecheck: passed.
- Lint: passed.
- Build: passed.

## Question Data

Before and after:

- questions: `18291`
- subjects: `5`
- question_options: `35921`
- readyQuestions: `15675`
- manualReviewQuestions: `2616`

## Notes

- `skipMiddlewares` changed to `false` for Socket.IO connection state recovery.
- Smoke scripts now create temporary `smoke_socket_` users and clean only those users.
- No migration was created.

## Remaining Work

- Remove `challenge:access-check` when real challenge logic is built.
- Build real rooms, matchmaking, and leaderboard logic later.
