# Student Profile, Progress, And Favorites

Phase 10 adds self-service student data only. Students can read and update their
own profile, manage their own favorite questions, and read their own progress.

## Profile

Endpoints:

- `GET /api/v1/profile/me`
- `PATCH /api/v1/profile/me`

The profile stores optional educational grade/track, school name, governorate,
city, bio, avatar URL, visibility, and daily goal. It does not store precise
location, coordinates, address, secrets, tokens, or password data.

## Favorites

Endpoints:

- `GET /api/v1/favorites`
- `POST /api/v1/favorites/:questionId`
- `PATCH /api/v1/favorites/:questionId`
- `DELETE /api/v1/favorites/:questionId`

Favorite question responses are safe for students. They include question text
and type only, without correct answer metadata or explanations.

## Progress

Endpoints:

- `GET /api/v1/progress/overview`
- `GET /api/v1/progress/subjects`
- `GET /api/v1/progress/daily`
- `GET /api/v1/progress/streak`

Progress is updated when an exam or training attempt is finished. The current
implementation updates subject progress, daily activity, and streaks. Points are
left for the gamification phase.
