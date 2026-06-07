# Security Review

Date: 2026-06-06

## Summary

Reviewed the current API, realtime, web, PWA, and deployment foundations against the requested final security checklist.

Two hardening changes were applied during the review:

- Swagger is disabled when `NODE_ENV=production`.
- HTTP exception stack traces are not written to logs in production.

No migrations or SQL writes were created during this review.

## Checklist

| Area | Status | Notes |
| --- | --- | --- |
| Auth | Pass | JWT guards are registered globally through the auth module; public routes are explicitly decorated. |
| Refresh Token Rotation | Pass | Session records include token family and replacement tracking. |
| Session Revocation | Pass | Logout, logout-all, and revoked session checks are covered by API flows. |
| Socket Auth | Pass | Socket namespace validates access tokens and protected events use WebSocket guards. |
| Permissions | Pass | HTTP and WebSocket permission decorators and guards are in place. |
| Rate Limits | Pass | Login and register rate limits use Redis with hashed identifiers. |
| CORS | Pass | HTTP and Socket.IO use configured `CORS_ORIGIN`, not `*`. |
| Helmet | Pass | Helmet is enabled during app bootstrap. |
| Cookies | Pass | Cookie security settings are validated; production requires secure cookies. |
| Secrets | Pass | Env validation requires secrets and production length; responses are tested for no secret names. |
| SQL Injection | Pass | Prisma query APIs are used for application data paths reviewed here. |
| Mass Assignment | Pass | ValidationPipe uses whitelist and forbidNonWhitelisted. |
| IDOR | Needs continued tests | Main self-scoped flows use authenticated user context; keep adding e2e coverage per new endpoint. |
| Pagination Limits | Pass | Catalog, exams, admin, ministerial models, challenges, and leaderboards enforce bounded limits. |
| WebSocket Payload Validation | Pass | DTO validation and safe `realtime:error` responses are used. |
| Realtime Rate Limits | Gap | Socket event-specific throttling is not yet implemented beyond auth/permissions. |
| Answer Leakage | Pass with admin exception | Student catalog avoids answer metadata; admin review endpoints can expose answers only behind permissions. |
| Score Tampering | Pass | Exam and challenge scoring is calculated on the server. |
| Duplicate Submissions | Pass | Exam/challenge answer paths reject duplicate answers. |
| Challenge Cheating | Partial | Server calculates score and membership checks exist; advanced anti-cheat remains future work. |
| Redis TTL Cleanup | Pass | Auth rate limits and cached daily/leaderboard data use TTL-oriented Redis helpers. |
| Open Handles | Needs follow-up | e2e passes but Jest reports a post-run open-handle warning. |
| Logs | Improved | Production HTTP stack logging disabled; do not log secrets or tokens. |
| Swagger Production Policy | Pass | Swagger is disabled in production. |
| Admin Permissions | Pass with naming caveat | Admin APIs use permissions; web admin guard accepts broad admin permissions, while API remains the authority. |

## Verification

- `pnpm --filter api typecheck`: passed.
- `pnpm --filter api lint`: passed.
- `pnpm --filter api build`: passed.
- `pnpm --filter api test:e2e`: passed, 22 tests.

## Findings and Follow-up

1. Realtime event throttling should be added before public high-traffic challenge use.
2. Run `pnpm --filter api test:e2e -- --detectOpenHandles` in a focused follow-up to identify the remaining Jest open-handle warning.
3. Add explicit IDOR regression tests whenever new self-scoped resources are exposed.
4. Add production deployment checks to confirm `/api/docs` is unavailable with `NODE_ENV=production`.
5. Keep admin permission names aligned between seed data, backend decorators, and web route declarations.

## Data Safety

- No SQL write was executed.
- No Prisma migration was created.
- Legacy question data was not modified.

