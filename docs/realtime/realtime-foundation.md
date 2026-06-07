# Realtime Foundation

## Scope

The realtime foundation currently exposes one Socket.IO namespace:

- `/challenges`

This phase only establishes the transport foundation. It does not implement challenge rooms, matchmaking, scoring, leaderboards, authentication, or authorization.

## Adapter

Socket.IO uses the Redis Streams Adapter through `@socket.io/redis-streams-adapter`.

The existing general-purpose `RedisService` still uses `ioredis` for API health checks and future application-level Redis operations. The Socket.IO adapter uses a separate Redis client from the official `redis` package because the Redis Streams Adapter expects that client shape.

Keeping these two clients separate prevents the Socket.IO adapter from coupling itself to the general Redis service and avoids creating one Redis connection per socket.

## Events

Current server and client events:

- `realtime:connected`: emitted by the server when a client connects to `/challenges`.
- `health:ping`: emitted by the client to verify the socket connection.
- `health:pong`: emitted by the server after a valid `health:ping`.
- `realtime:error`: emitted by the server for safe realtime validation errors.

Payload validation is intentionally narrow. Invalid realtime payloads return a safe `VALIDATION_ERROR` message without stack traces or secrets.

## Identity

`socket.id` is only the current connection identifier. It is not a student identity and must not be used as one.

Authentication has not been implemented. A Socket Auth Guard should be added in a later phase after the account, session, and permissions model exists.

## Scaling Notes

The Redis Streams Adapter is ready for multiple API instances, but sticky sessions will still be required if HTTP long-polling remains enabled.

Production reverse proxies such as Nginx must also be configured for WebSocket upgrade traffic and the configured Socket.IO path:

- `/socket.io`

## Health

Realtime health is available at:

```powershell
Invoke-RestMethod http://localhost:4000/api/v1/health/realtime
```

Expected safe shape:

```json
{
  "status": "up",
  "namespace": "/challenges",
  "adapter": "redis-streams",
  "connectedSockets": 0,
  "redis": "up"
}
```

## Smoke Tests

Start the API first:

```powershell
pnpm dev:api
```

Run the realtime smoke client:

```powershell
pnpm api:realtime:smoke
```

Run the client reconnect smoke:

```powershell
pnpm api:realtime:reconnect-smoke
```

The smoke scripts connect to `http://localhost:4000/challenges` using path `/socket.io`, verify the health ping/pong flow, and close the socket cleanly.

## Shutdown

Stop the API with `Ctrl+C` from the terminal running `pnpm dev:api`. The realtime adapter closes its dedicated Redis client during application shutdown.
