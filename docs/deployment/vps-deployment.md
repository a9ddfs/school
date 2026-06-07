# VPS Deployment

## Scope

This deployment setup provides a local production-style Docker and Nginx foundation for the question bank platform.

It includes:

- API Dockerfile.
- Web Dockerfile.
- `docker-compose.production.yml`.
- Nginx reverse proxy.
- WebSocket proxy for Socket.IO.
- Health checks.
- Restart policies.
- Internal networks for PostgreSQL and Redis.
- SSL placeholder directory.

It does not include real secrets or certificate files.

## Network Layout

Public access:

- Nginx only on ports `80` and `443`.

Internal services:

- `web:3000`
- `api:4000`
- `postgres:5432`
- `redis:6379`

PostgreSQL and Redis are not published to the public host interface in production compose.

## Nginx Routes

- `/` -> Next.js web app.
- `/api/` -> NestJS API.
- `/socket.io/` -> NestJS Socket.IO and WebSocket upgrade proxy.
- `/healthz` -> Nginx health check.

## Environment

Create a production environment file from the example:

```powershell
Copy-Item .env.production.example .env.production
```

Then replace every placeholder value in `.env.production` with strong deployment values.

Do not commit `.env.production`.

Required secret-like values include:

- `POSTGRES_PASSWORD`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `SECURITY_HASH_SECRET`

Production validation requires JWT and security secrets to be at least 32 characters.

## Build and Start

From the repository root:

```powershell
docker compose -f docker-compose.production.yml build
docker compose -f docker-compose.production.yml up -d
```

Check status:

```powershell
docker compose -f docker-compose.production.yml ps
```

Check Nginx health:

```powershell
Invoke-RestMethod http://localhost/healthz
```

Check API health through Nginx:

```powershell
Invoke-RestMethod http://localhost/api/v1/health
```

## Database Migrations

Do not run destructive Prisma commands in production.

Use only:

```powershell
docker compose -f docker-compose.production.yml run --rm api pnpm db:migrate:deploy
```

Before migration, create a database backup using the existing backup workflow or the VPS provider snapshot tool.

## SSL

The directory `infrastructure/nginx/ssl` is a placeholder only.

For a real VPS:

- Terminate TLS at Nginx or a managed load balancer.
- Mount certificates read-only.
- Redirect HTTP to HTTPS after certificates are configured.
- Keep private keys outside git.

## WebSocket Notes

The `/socket.io/` location forwards:

- `Upgrade`
- `Connection`
- `X-Forwarded-*`

If multiple API instances are added while HTTP long-polling is enabled, configure sticky sessions at the load balancer.

## Logs

Use:

```powershell
docker compose -f docker-compose.production.yml logs -f nginx
docker compose -f docker-compose.production.yml logs -f api
docker compose -f docker-compose.production.yml logs -f web
```

Logs must not include secrets, tokens, password hashes, or stack traces in production responses.

## Stop

Stop containers without deleting volumes:

```powershell
docker compose -f docker-compose.production.yml down
```

Do not use `docker compose down -v` unless you intentionally want to delete production data and have a verified backup.

