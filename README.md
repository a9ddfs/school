# Question Bank Platform

Arabic-first educational question bank platform for training, exams, challenges, progress tracking, leaderboards, notifications, and admin content workflows.

## Tech Stack

- Next.js 16, React 19, TypeScript, Tailwind CSS.
- NestJS 11, TypeScript ESM.
- Prisma ORM 7 with PostgreSQL.
- Redis with ioredis and Socket.IO Redis Streams Adapter.
- Socket.IO for realtime challenge features.
- Docker and Nginx production foundation.

## Requirements

- Node.js 22.
- pnpm 11.
- Docker Desktop.
- PostgreSQL and Redis via Docker Compose.

## Install

```powershell
pnpm install
```

## Docker Development Services

```powershell
docker compose up -d
docker compose ps
docker exec question-bank-postgres pg_isready -U question_bank_user -d question_bank
docker exec question-bank-redis redis-cli ping
```

PostgreSQL is bound locally at `127.0.0.1:15432`.
Redis is bound locally at `127.0.0.1:6379`.

## Run API

```powershell
pnpm dev:api
```

API:

```text
http://localhost:4000/api/v1
```

Swagger in non-production:

```text
http://localhost:4000/api/docs
```

## Run Web

```powershell
pnpm dev:web
```

Web:

```text
http://localhost:3000
```

## Run Full Project

```powershell
pnpm dev
```

## Migrations

Check status:

```powershell
pnpm db:migrate:status
```

Deploy migrations only:

```powershell
pnpm db:migrate:deploy
```

Do not use destructive migration commands against existing data.

## Seeds and Data Scripts

```powershell
pnpm db:seed:auth
pnpm db:seed:catalog
pnpm db:map:legacy-subjects
pnpm db:classify:legacy-questions
```

## Backups

```powershell
pnpm db:backup
```

Backups are written under:

```text
data/backups/postgresql
```

## Prisma Studio

```powershell
pnpm db:studio
```

## Verification

```powershell
pnpm db:prisma:verify
pnpm db:verify
pnpm db:catalog:verify
pnpm db:exams:verify
pnpm --filter @question-bank/database typecheck
pnpm --filter api typecheck
pnpm --filter api lint
pnpm --filter api build
pnpm --filter api test
pnpm --filter api test:e2e -- --runInBand
pnpm --filter web typecheck
pnpm --filter web lint
pnpm --filter web build
```

## Realtime Smoke

Start the API first, then run:

```powershell
pnpm api:realtime:smoke
pnpm api:realtime:reconnect-smoke
pnpm api:challenge:live-smoke
```

## Other Smoke Tests

```powershell
pnpm api:matchmaking:daily-smoke
pnpm api:gamification:smoke
pnpm api:admin-content:smoke
pnpm api:notifications:smoke
```

## Local Load Tests

Start the API first:

```powershell
$env:LOAD_USERS='20'
pnpm api:load:local
```

The load script refuses production mode, caps local users at 100, creates only `load_test_` users, and cleans its own test data.

## Production Docker Foundation

Create a production env file from the example:

```powershell
Copy-Item .env.production.example .env.production
```

Then build and run:

```powershell
docker compose -f docker-compose.production.yml build
docker compose -f docker-compose.production.yml up -d
```

Nginx routes:

- `/` -> Web
- `/api/` -> API
- `/socket.io/` -> API WebSocket

PostgreSQL and Redis are internal only in production compose.

## Project Structure

```text
apps/api        NestJS API
apps/web        Next.js web app
packages/database Prisma schema, client, verification scripts
packages/validation Environment validation
docs            Architecture, phase checkpoints, deployment, security
infrastructure  PowerShell scripts and Nginx config
```

## Environment

Use `.env.example` for local development and `.env.production.example` for production placeholders.

Never commit real secrets.

Important values:

- `DATABASE_URL`
- `REDIS_URL`
- `WEB_URL`
- `API_URL`
- `CORS_ORIGIN`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `SECURITY_HASH_SECRET`
- `SOCKET_IO_PATH`

## Security Notes

- Access tokens are kept in memory in the web app.
- Refresh tokens use HttpOnly cookies.
- CORS is configured from `CORS_ORIGIN`, not `*`.
- Swagger is disabled in production.
- Socket.IO uses authenticated events and Redis Streams Adapter.
- PostgreSQL and Redis are not publicly exposed in production compose.

## Deferred Work

- Realtime event-specific throttling.
- Deeper anti-cheat for public challenge traffic.
- Production TLS certificate wiring.
- Investigate Jest e2e open-handle warning with `--detectOpenHandles`.
- Replace placeholder PWA icons.

