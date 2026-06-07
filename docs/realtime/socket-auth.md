# Socket Auth

The `/challenges` Socket.IO namespace now requires authentication during the initial handshake.

## Handshake

Send the short-lived access token with:

```ts
io("http://localhost:4000/challenges", {
  path: "/socket.io",
  auth: {
    accessToken
  }
});
```

The fallback `Authorization: Bearer {accessToken}` header is supported for compatible clients.

Refresh tokens are never sent over Socket.IO. Query-string tokens are rejected. Do not log tokens.

## Socket Identity

`socket.id` is not a user id. The server derives identity from the verified access token and stores a limited object in:

`socket.data.authUser`

Allowed fields only:

- `userId`
- `sessionId`
- `username`
- `displayName`
- `roles`
- `permissions`

No email, phone, password hash, refresh token, token hash, raw IP, raw User-Agent, or secrets are stored there.

## Runtime Checks

The namespace middleware validates the access token when the socket connects. `WsJwtAuthGuard` validates the token and session again for protected events, so logout or session revocation blocks later events on already-open sockets.

`WsPermissionsGuard` reads permissions from `socket.data.authUser`; it does not trust client payloads. Use:

```ts
@WsPermissions("challenges.join")
```

## Current Events

- `health:ping`: authenticated only.
- `auth:whoami`: authenticated only; returns safe identity as `auth:identity`.
- `challenge:access-check`: temporary permission test guarded by `challenges.join`; returns `challenge:access-granted`.

`challenge:access-check` is not real challenge-room logic. Remove it when the real ChallengesModule is built.

## Adapter Note

Socket.IO connection state recovery uses `skipMiddlewares: false` so recovered connections do not bypass authentication middleware.

## Smoke

Run:

```powershell
pnpm api:realtime:smoke
pnpm api:realtime:reconnect-smoke
```

The scripts create temporary `smoke_socket_` users, pass the access token in the handshake, test authenticated realtime events, logout, and clean up only those temporary users.
