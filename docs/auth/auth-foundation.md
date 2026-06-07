# Auth Foundation

This phase adds the NestJS authentication foundation only. It does not add Next.js pages, Socket.IO authentication, challenge rooms, matchmaking, leaderboards, forgot password, or email verification.

## Design

- Passwords are hashed with Argon2id.
- Access tokens are short-lived JWTs.
- Refresh tokens are opaque random tokens.
- Only refresh token hashes are stored.
- Refresh tokens are rotated on every refresh.
- Reusing a rotated refresh token revokes the session family.
- Refresh tokens are stored in an HttpOnly cookie under `/api/v1/auth`.
- Access tokens are returned in JSON for in-memory client use only.

Do not store access tokens in `localStorage`.

## Endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/logout-all`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/sessions`
- `DELETE /api/v1/auth/sessions/:sessionId`

Bearer access tokens are used with:

`Authorization: Bearer {token}`

The refresh token is sent by HttpOnly cookie. Raw refresh tokens, password hashes, and secrets are never returned in responses.

## Roles And Permissions

Seeded system roles:

- `student`
- `admin`

Seeded permissions:

- `auth.me.read`
- `auth.sessions.read`
- `auth.sessions.revoke`
- `admin.users.manage`
- `admin.roles.manage`

Public registration always assigns `student`. Public endpoints do not accept role or permission input.

## Audit Logs

Auth audit events store safe metadata only:

- no password
- no token
- no cookie value
- no raw IP
- no raw User-Agent

## Admin Creation

Manual admin creation is available through:

```powershell
pnpm auth:create-admin -- --username=admin_name --displayName="Admin Name" --password="StrongPassword123!"
```

The script is not run automatically and does not create a session.

## Later Work

- Add Socket Auth Guard later.
- Add forgot password later.
- Add email verification later.
- Restrict or disable Swagger in production later.
