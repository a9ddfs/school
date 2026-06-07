# Exam Training Engine

Phase 09 adds the backend foundation for student training, exams, and wrong
answers.

## Modes

- `TRAINING`: feedback is returned after an answer is submitted.
- `EXAM`: answers are accepted without revealing correctness until finish.

## Scopes

- `SUBJECT`
- `UNIT`
- `LESSON`
- `RANDOM`
- `WRONG_ANSWERS`

The server chooses questions and shuffles both question order and option order.
Only questions with answer options are selected for attempts in this phase.

## Endpoints

- `POST /api/v1/exams/attempts`
- `GET /api/v1/exams/attempts/:attemptId`
- `POST /api/v1/exams/attempts/:attemptId/answers`
- `POST /api/v1/exams/attempts/:attemptId/finish`
- `GET /api/v1/exams/attempts/:attemptId/result`
- `GET /api/v1/exams/history`
- `GET /api/v1/exams/wrong-answers`
- `GET /api/v1/exams/statistics`

All endpoints require authentication. Attempt ownership is enforced server-side.
The client never sends `userId`.

## Safety Rules

- Attempt creation does not expose correct answer metadata.
- Duplicate answers for the same attempt question are rejected.
- Selected options must belong to the question.
- Questions must belong to the attempt.
- Finish is idempotent.
- Scores are computed on the server.
- Wrong answers are tracked per student and legacy question.
- After three correct answers in a row, a wrong answer becomes `MASTERED`.
- A later incorrect answer returns it to `ACTIVE`.

## Current Limits

- Maximum attempt question count: 50.
- `WRONG_ANSWERS` scope only uses currently active wrong-answer records.
- Progress, streaks, points, and achievements are intentionally left for later
  phases.
