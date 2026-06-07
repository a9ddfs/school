# Phase 19 - PWA and Performance

Date: 2026-06-06

## Summary

Added safe PWA foundations to the Next.js web app: manifest route, theme color metadata, placeholder icons, offline fallback page, and a service worker that caches static assets only.

No backend code, migrations, SQL writes, users, roles, or question data were changed.

## New Files

- `apps/web/src/app/manifest.ts`
- `apps/web/src/components/pwa-register.tsx`
- `apps/web/public/sw.js`
- `apps/web/public/offline.html`
- `apps/web/public/icons/icon.svg`
- `apps/web/public/icons/maskable-icon.svg`
- `docs/web/pwa-performance.md`
- `docs/checkpoints/phase-19-pwa-performance.md`

## Modified Files

- `apps/web/src/app/layout.tsx`

## Verification

- `pnpm --filter web lint`: passed.
- `pnpm --filter web build`: passed.
- `GET /manifest.webmanifest`: `200`, content type `application/manifest+json`.
- `GET /offline.html`: `200`.
- `GET /sw.js`: `200`.
- Service worker excludes `/api`.
- Service worker excludes `/socket.io`.
- `pnpm db:prisma:verify`: passed, `questions=18291`, `subjects=5`, `question_options=35921`.
- `pnpm db:verify`: passed, database tables visible and stable.

## Security Notes

- API responses are not cached.
- Socket.IO requests are not cached.
- Requests with `Authorization` are not cached.
- Tokens are not stored in Cache Storage.
- Offline fallback does not include private data.

## Data Safety

- No migration was created.
- No SQL write was executed.
- Legacy question counts remained `questions=18291`, `subjects=5`, `question_options=35921`.

## Remaining Work

- Replace placeholder icons with final product icons.
- Add production deployment headers and compression in the deployment phase.
- Continue using pagination and lazy loading when API-backed data is connected.
