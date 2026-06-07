# Live Challenge Rooms

Phase 12 adds the foundation for friend and group challenge rooms.

## Data Model

- `Challenge`
- `ChallengeParticipant`
- `ChallengeQuestion`
- `ChallengeAnswer`
- `ChallengeResult`
- `ChallengeInvite`

Legacy question-bank tables are not edited. Challenge questions reference
existing legacy question ids.

## Redis State

Temporary room state uses Redis keys with TTL:

- `room:{roomId}:state`
- `room:{roomId}:players`
- `room:{roomId}:scores`
- `room:{roomId}:question`
- `room:{roomId}:expiresAt`

PostgreSQL stores durable challenge, answer, invite, and result data. Redis is
only a temporary live-room cache.

## REST

- `POST /api/v1/challenges`
- `GET /api/v1/challenges/:challengeId`
- `GET /api/v1/challenges/history`
- `POST /api/v1/challenges/:challengeId/invite`
- `POST /api/v1/challenges/:challengeId/cancel`

## Socket.IO

Client events:

- `challenge:create`
- `challenge:join`
- `challenge:leave`
- `challenge:ready`
- `challenge:start`
- `challenge:answer`
- `challenge:next`
- `challenge:state`
- `challenge:invite`

Server events:

- `challenge:created`
- `challenge:joined`
- `challenge:left`
- `challenge:player_joined`
- `challenge:player_left`
- `challenge:ready_updated`
- `challenge:started`
- `challenge:question`
- `challenge:answer_result`
- `challenge:score_updated`
- `challenge:leaderboard_updated`
- `challenge:error`

`challenge:access-check` was removed after the real challenge events were added.

## Security Notes

- Socket auth and permissions are required.
- The server reads the user id from the access token only.
- Scores are calculated on the server.
- A selected option must belong to the active question.
- Duplicate answers for the same challenge question are rejected.
- Answers after question expiry are rejected.
- Students cannot challenge themselves.
- A participant cannot join the same challenge twice.
- Group rooms are capped at 30 players.
