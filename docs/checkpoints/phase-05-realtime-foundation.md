# Phase 05 - Realtime Foundation

Execution date: 2026-06-03

## Summary

Implemented the NestJS Socket.IO realtime foundation for the `/challenges` namespace using the Redis Streams Adapter. This phase only adds connection health, validation, in-memory connection counting, smoke scripts, and documentation.

No authentication, users, roles, challenge tables, migrations, rooms, matchmaking, scores, leaderboards, or Next.js pages were added.

## Installed Versions

- `@nestjs/websockets`: `^11.1.24`
- `@nestjs/platform-socket.io`: `^11.1.24`
- `socket.io`: `^4.8.3`
- `@socket.io/redis-streams-adapter`: `^0.3.1`
- `redis`: `^6.0.0`
- `socket.io-client`: `^4.8.3`

## New Files

- `apps/api/src/modules/realtime/adapters/redis-streams-io.adapter.ts`
- `apps/api/src/modules/realtime/dto/realtime-ping.dto.ts`
- `apps/api/src/modules/realtime/realtime.gateway.ts`
- `apps/api/src/modules/realtime/realtime.module.ts`
- `apps/api/src/modules/realtime/realtime.service.ts`
- `apps/api/src/modules/realtime/types/realtime.types.ts`
- `apps/api/src/common/filters/ws-exception.filter.ts`
- `apps/api/scripts/realtime-smoke-client.ts`
- `apps/api/scripts/realtime-reconnect-smoke.ts`
- `docs/realtime/realtime-foundation.md`
- `docs/checkpoints/phase-05-realtime-foundation.md`

## Modified Files

- `.env`
- `.env.example`
- `package.json`
- `apps/api/package.json`
- `apps/api/src/app.module.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/src/main.ts`
- `apps/api/src/modules/health/health.controller.ts`
- `apps/api/src/modules/health/health.module.ts`
- `apps/api/src/modules/health/health.service.ts`
- `apps/api/test/app.e2e-spec.ts`
- `packages/validation/src/env.ts`
- `pnpm-lock.yaml`

## Current Results

- Docker status: `question-bank-postgres` and `question-bank-redis` healthy.
- PostgreSQL health: `/var/run/postgresql:5432 - accepting connections`.
- Redis health: `PONG`.
- API health: `status=ok`, database `up`, redis `up`, realtime `up`.
- Realtime health: `status=up`, namespace `/challenges`, adapter `redis-streams`, Redis `up`, connected sockets `0`.
- Realtime smoke client: passed.
- Reconnect smoke: passed.
- API typecheck: passed.
- API lint: passed.
- API build: passed.
- E2E: passed, 8 tests.
- Prisma verify before final run: passed with `questions=18291`, `subjects=5`, `question_options=35921`.
- SQL verify before final run: passed.
- Prisma verify after final run: passed with `questions=18291`, `subjects=5`, `question_options=35921`.
- SQL verify after final run: passed.

## Issues Fixed

- The Redis Streams Adapter package exposes `createAdapter`, so the implementation uses that API.
- The realtime health endpoint required `HealthModule` to import `RealtimeModule` explicitly so `RealtimeService` is visible to `HealthService`.
- The e2e setup now guards app and adapter shutdown so failed setup does not mask the first error.
- The Socket.IO `realtime:connected` e2e listener is registered immediately through the socket connection helper to avoid missing the initial event.
- Jest originally exceeded the timeout because Redis Streams Adapter read-only and pub/sub clients remained open. `RedisStreamsIoAdapter.close()` now closes namespace adapters, Socket.IO servers, and the dedicated Redis client.
- PostgreSQL e2e sockets remained visible while the test mock pool was idle. The test mock now uses `allowExitOnIdle` and idempotent disconnect.
- `apps/api` production start script pointed to `dist/main.js`, while the Nest build output is `dist/src/main.js`; the script was corrected.
- Realtime smoke scripts initially failed inside the sandbox with `spawn EPERM` from `tsx`/`esbuild`. They passed when run with the required elevated execution context.

## Remaining Work

- Add socket authentication in a later phase after the account/session/permissions model exists.
- Build real challenge rooms, matchmaking, scoring, and leaderboards in later phases only.
- Review Jest's one-second open-handle warning if it becomes noisy in CI. The command exits successfully, and the previous timeout was resolved.

## Data Safety

No migrations were created. No SQL data modification commands were run. Question data was not changed by this phase.
