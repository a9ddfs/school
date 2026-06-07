# Local Load Tests

## Scope

Local load tests live in:

```text
apps/api/scripts/load-tests/
```

They are intended for local validation only and must not run in production.

## Script

Run from the repository root while the API is running:

```powershell
pnpm api:load:local
```

Optional local sizes:

```powershell
$env:LOAD_USERS='20'; pnpm api:load:local
$env:LOAD_USERS='50'; pnpm api:load:local
$env:LOAD_USERS='100'; pnpm api:load:local
```

Optional concurrency:

```powershell
$env:LOAD_CONCURRENCY='10'; pnpm api:load:local
```

The script caps users at `100` and concurrency at `20`.

## Covered Flows

- Catalog read.
- Exam attempt creation.
- Answer submission.
- Login limit probe.
- Socket.IO connections.
- Live room basic state flow.
- Leaderboard reads.

## Data Safety

The script creates users with the prefix:

```text
load_test_
```

It cleans only data related to those users:

- sessions
- roles
- audit logs
- exam attempts and answers
- challenge data
- points and achievements
- notifications
- users

It refuses to run when `NODE_ENV=production`.

## Requirements

Start local services first:

```powershell
docker compose up -d
pnpm dev:api
```

Then run the load test in a second terminal.

## Verification Run

A smoke-sized local run was executed with:

```powershell
$env:LOAD_USERS='2'
$env:LOAD_CONCURRENCY='2'
pnpm api:load:local
```

Result:

- register: 2/2 passed
- catalog read: passed
- exam attempt creation: 2/2 passed
- answer submission: 2/2 passed
- leaderboard reads: 2/2 passed
- socket connections: 2/2 passed
- live room basic flow: passed
- login limit probe: passed
- cleanup check: `0` users matching `load_test_%`

