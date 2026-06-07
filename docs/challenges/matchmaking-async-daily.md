# Matchmaking, Async, And Daily Challenges

Phase 13 adds basic matchmaking, async friend challenges, and daily challenges.

## Matchmaking

Redis queue keys:

- `matchmaking:{gradeId}:{subjectId}`

Rules:

- Match requires the same grade and subject key.
- A student is never matched with themselves.
- Redis entries use a short TTL.
- Cancelling removes the user's waiting key when it still belongs to them.
- Durable history is stored in `matchmaking_history`.

Socket events:

- `matchmaking:join`
- `matchmaking:cancel`
- `matchmaking:matched`
- `matchmaking:error`

REST endpoints:

- `POST /api/v1/matchmaking/join`
- `POST /api/v1/matchmaking/cancel`

## Async Friend Challenges

`POST /api/v1/async-challenges` creates a `FRIEND_ASYNC` challenge with a
server-generated invite code and expiry. Both students use the same underlying
challenge questions, so scores can be compared even when they are not online at
the same time.

## Daily Challenge

REST endpoints:

- `GET /api/v1/daily-challenges`
- `POST /api/v1/daily-challenges/attempts`

The daily challenge is stored in PostgreSQL through:

- `daily_challenges`
- `daily_challenge_questions`
- `daily_challenge_attempts`

The daily challenge is cached in Redis. It is not generated if no eligible
questions exist. Official attempts are limited to one per student per daily
challenge.
