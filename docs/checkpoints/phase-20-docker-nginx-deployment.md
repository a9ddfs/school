# Phase 20 - Docker, Nginx, and Local Production Deployment

Date: 2026-06-06

## Summary

Added production-oriented Docker and Nginx deployment foundation without adding secrets or changing database data.

## New Files

- `.dockerignore`
- `.env.production.example`
- `apps/api/Dockerfile`
- `apps/web/Dockerfile`
- `docker-compose.production.yml`
- `infrastructure/nginx/nginx.conf`
- `infrastructure/nginx/conf.d/question-bank.conf`
- `infrastructure/nginx/ssl/.gitkeep`
- `docs/deployment/vps-deployment.md`
- `docs/checkpoints/phase-20-docker-nginx-deployment.md`

## Production Compose

- Nginx publishes `80` and `443`.
- Web and API are exposed only inside Docker networks.
- PostgreSQL is not published publicly.
- Redis is not published publicly.
- Restart policies are set to `unless-stopped`.
- Health checks are configured for Nginx, Web, API, PostgreSQL, and Redis.

## Nginx Routing

- `/` -> `web:3000`
- `/api/` -> `api:4000`
- `/socket.io/` -> `api:4000` with WebSocket upgrade headers
- `/healthz` -> Nginx local health endpoint

## Verification

- `docker compose -f docker-compose.production.yml config --quiet`: passed with safe placeholder environment variables.
- `pnpm db:prisma:verify`: passed, `questions=18291`, `subjects=5`, `question_options=35921`.
- `pnpm db:verify`: passed, database tables visible and stable.

## Security Notes

- No real secrets were added.
- `.env.production.example` contains placeholders only.
- `.dockerignore` excludes `.env` and `.env.*` except safe examples.
- SSL directory is placeholder-only.
- Production database and Redis services are internal.

## Data Safety

- No migration was created.
- No SQL write was executed.
- Legacy question counts remained `questions=18291`, `subjects=5`, `question_options=35921`.

## Remaining Work

- Build and run production containers on the target VPS after creating `.env.production`.
- Add real TLS certificates outside git.
- Configure HTTP to HTTPS redirect after certificates are ready.
- Run `pnpm db:migrate:deploy` only after a verified backup.
