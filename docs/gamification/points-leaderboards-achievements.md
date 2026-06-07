# Points, Leaderboards, and Achievements

This phase adds the first gamification foundation for student accounts without
changing the legacy question-bank data.

## Scope

- Server-calculated points only.
- Idempotent points transactions using `idempotencyKey`.
- Student points balance stored in PostgreSQL.
- Leaderboards calculated from durable PostgreSQL transactions and cached
  briefly in Redis.
- Achievement definitions are ensured by the API when gamification endpoints
  are used.

The client must never submit a trusted score or point amount. Client retries are
safe because each source event uses a stable idempotency key.

## Data Model

New Prisma enums:

- `PointsTransactionType`
- `LeaderboardPeriod`
- `AchievementType`

New PostgreSQL tables:

- `points_transactions`
- `student_points_balances`
- `achievements`
- `user_achievements`
- `leaderboard_snapshots`

`leaderboard_snapshots` is present for future scheduled snapshot jobs. The
current API leaderboard endpoint calculates current rankings from transactions.

## Points Rules

Current implemented source:

- Exam or training attempt finished.

The API awards completion points after `finishAttempt()` persists the server
result. The idempotency key is:

```text
exam:{attemptId}
```

Repeating the same finish request does not add more points.

## Achievements

Seeded definitions:

- First exam
- First challenge
- 5-day streak
- 10 exams
- Master 10 wrong questions
- 5 wins
- 100 correct answers

Implemented unlock checks in this phase:

- First exam
- 10 exams
- Master 10 wrong questions
- 100 correct answers

Challenge and streak achievement checks are reserved for the later challenge
completion and activity scheduler phases.

## Endpoints

- `GET /api/v1/gamification/me`
- `GET /api/v1/gamification/leaderboards`
- `GET /api/v1/gamification/achievements`

All endpoints require authentication and permissions:

- `gamification.read.self`
- `leaderboards.read`
- `achievements.read.self`

## Leaderboards

Supported periods:

- `DAILY`
- `WEEKLY`
- `MONTHLY`
- `ALL_TIME`

Supported filters:

- `gradeId`
- `subjectId`
- `limit` up to 100

Redis cache keys intentionally contain only non-secret filter values. PostgreSQL
remains the durable source of truth.

## Operational Commands

Run database verification:

```powershell
pnpm db:gamification:verify
```

Run smoke test while the API is running:

```powershell
pnpm api:gamification:smoke
```

Run full API checks:

```powershell
pnpm --filter api typecheck
pnpm --filter api lint
pnpm --filter api build
pnpm --filter api test:e2e
```

## Future Work

- Award challenge completion points.
- Unlock first challenge and 5 wins.
- Add a scheduler for daily streak evaluation.
- Persist scheduled leaderboard snapshots.
- Add admin-configurable points rules.
