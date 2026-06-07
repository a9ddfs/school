# Student Web App

## Scope

The student-facing Next.js app is built in `apps/web` with App Router, TypeScript, Tailwind CSS, and Arabic RTL layout.

This phase creates the usable front-end foundation only. It does not add database migrations, API business logic, admin screens, or new authentication rules on the backend.

## Authentication Handling

- Access tokens are kept in React memory only.
- Refresh cookies are expected to be managed by the API as HttpOnly cookies.
- The web app does not use `localStorage` or `sessionStorage` for tokens.
- Authenticated student routes use the shared `StudentPage` shell and redirect visitors to `/login` when no active in-memory session exists.

## Routes

Public routes:

- `/`
- `/login`
- `/register`

Student routes:

- `/dashboard`
- `/catalog`
- `/catalog/[gradeId]`
- `/subjects/[subjectId]`
- `/exams/new`
- `/exams/[attemptId]`
- `/exams/[attemptId]/result`
- `/exams/history`
- `/wrong-answers`
- `/favorites`
- `/profile`
- `/progress`
- `/ministerial-models`
- `/ministerial-models/[modelId]`
- `/challenges`
- `/challenges/create`
- `/challenges/join`
- `/challenges/[challengeId]`
- `/leaderboard`
- `/achievements`
- `/notifications`
- `/system-status`

## Components

- `AuthProvider`: keeps the current access token and user in memory.
- `AppShell`: shared header, desktop sidebar, and mobile bottom navigation.
- `AuthForm`: login and register form shell.
- `StudentPage`: shared protected student page layout.
- `AppCard`, `StatusPill`, `EmptyState`, `SkeletonRows`: reusable UI primitives.

## API Configuration

The frontend reads:

- `NEXT_PUBLIC_API_BASE_URL`

If it is not set, it falls back to:

- `http://localhost:4000/api/v1`

All API requests use `credentials: "include"` to support HttpOnly refresh cookies.

## Realtime Policy

Socket.IO is not opened globally. Future student challenge pages should open sockets only on pages that need live behavior and close them when leaving the page.

## UX States

The app includes:

- Loading state through `app/loading.tsx`.
- Error boundary through `app/error.tsx`.
- Empty-state cards for unfinished data surfaces.
- Responsive desktop and mobile navigation.

## Verification

Run:

```powershell
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web dev -- --hostname 127.0.0.1 --port 3000
```

Then open:

```text
http://127.0.0.1:3000
```

