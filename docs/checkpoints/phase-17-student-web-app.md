# Phase 17 - Student Web App

Date: 2026-06-06

## Summary

Implemented the Arabic RTL student-facing Next.js foundation in `apps/web`. The phase added public auth entry pages, protected student route shells, responsive navigation, reusable UI primitives, and basic loading/error/empty states.

No API migrations were created, no SQL was executed, and legacy question data was not modified.

## Versions

- Next.js: `16.2.6`
- React: `19.2.4`
- React DOM: `19.2.4`
- Tailwind CSS: `^4`
- TypeScript: `^5`
- ESLint: `^9`

## New Files

- `apps/web/src/app/loading.tsx`
- `apps/web/src/app/error.tsx`
- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/register/page.tsx`
- `apps/web/src/app/dashboard/page.tsx`
- `apps/web/src/app/catalog/page.tsx`
- `apps/web/src/app/catalog/[gradeId]/page.tsx`
- `apps/web/src/app/subjects/[subjectId]/page.tsx`
- `apps/web/src/app/exams/new/page.tsx`
- `apps/web/src/app/exams/[attemptId]/page.tsx`
- `apps/web/src/app/exams/[attemptId]/result/page.tsx`
- `apps/web/src/app/exams/history/page.tsx`
- `apps/web/src/app/wrong-answers/page.tsx`
- `apps/web/src/app/favorites/page.tsx`
- `apps/web/src/app/profile/page.tsx`
- `apps/web/src/app/progress/page.tsx`
- `apps/web/src/app/ministerial-models/page.tsx`
- `apps/web/src/app/ministerial-models/[modelId]/page.tsx`
- `apps/web/src/app/challenges/page.tsx`
- `apps/web/src/app/challenges/create/page.tsx`
- `apps/web/src/app/challenges/join/page.tsx`
- `apps/web/src/app/challenges/[challengeId]/page.tsx`
- `apps/web/src/app/leaderboard/page.tsx`
- `apps/web/src/app/achievements/page.tsx`
- `apps/web/src/app/notifications/page.tsx`
- `apps/web/src/app/system-status/page.tsx`
- `apps/web/src/components/app-shell.tsx`
- `apps/web/src/components/auth-form.tsx`
- `apps/web/src/components/auth-provider.tsx`
- `apps/web/src/components/student-page.tsx`
- `apps/web/src/components/ui.tsx`
- `apps/web/src/lib/api.ts`
- `docs/web/student-web-app.md`
- `docs/checkpoints/phase-17-student-web-app.md`

## Modified Files

- `apps/web/src/app/layout.tsx`
- `apps/web/src/app/globals.css`
- `apps/web/src/app/page.tsx`
- `apps/web/next.config.ts`

## Verification

- `pnpm --filter web lint`: passed.
- `pnpm --filter web build`: passed.
- `pnpm db:prisma:verify`: passed, `questions=18291`, `subjects=5`, `question_options=35921`.
- `pnpm db:verify`: passed, database tables visible and stable.
- Desktop browser check at `http://127.0.0.1:3000`: passed with no console errors.
- Mobile browser check at `390x844`: passed with no console errors.

## Notes

- Fixed invalid Tailwind class `text-slate-650` to `text-slate-600`.
- Set `turbopack.root` in `apps/web/next.config.ts` to remove the extra workspace-root warning.
- The app does not store access tokens in browser storage.
- Protected pages redirect unauthenticated visitors to `/login`.
- Socket.IO is not initialized globally.

## Data Safety

- No migration was created.
- No SQL data write was executed.
- Legacy question counts remained `questions=18291`, `subjects=5`, `question_options=35921`.

## Remaining Work

- Connect pages to real API data progressively.
- Add richer page-specific forms after the corresponding backend workflows are ready.
- Add challenge Socket.IO client behavior only on challenge pages in a later phase.
