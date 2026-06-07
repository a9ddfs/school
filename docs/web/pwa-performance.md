# PWA and Performance

## Scope

The web app is prepared for basic installability and safe offline behavior without caching sensitive student data, exam answers, challenge state, auth tokens, or API responses.

## Added PWA Files

- `apps/web/src/app/manifest.ts`
- `apps/web/src/components/pwa-register.tsx`
- `apps/web/public/sw.js`
- `apps/web/public/offline.html`
- `apps/web/public/icons/icon.svg`
- `apps/web/public/icons/maskable-icon.svg`

## Manifest

The generated manifest is available at:

```text
/manifest.webmanifest
```

It defines:

- Arabic app name.
- RTL language metadata.
- Standalone display mode.
- Theme color `#1565d8`.
- Placeholder SVG icons.

## Service Worker Policy

The service worker caches only static app assets:

- `/offline.html`
- `/icons/*`
- `/_next/static/*`

It does not cache:

- `/api/*`
- `/socket.io/*`
- auth-related paths
- requests with `Authorization` headers
- POST, PATCH, DELETE, or other non-GET requests

Navigation requests fall back to `/offline.html` only when the network fails.

## Auth Safety

- Access tokens remain in memory only.
- Tokens are not stored in Cache Storage.
- Refresh cookies are not read or copied by the frontend.
- Competitive exams, answers, challenge state, and private progress are not cached offline.

## Performance Notes

- Admin and student list surfaces are designed around pagination.
- Search and filters should be sent as query parameters when real API data is connected.
- Pages should avoid loading all questions at once.
- Socket.IO should be loaded only on live challenge pages.
- Static assets are cacheable; dynamic API data remains network-controlled.

## Verification

Run:

```powershell
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web dev -- --hostname 127.0.0.1 --port 3000
```

Then check:

```text
http://127.0.0.1:3000/manifest.webmanifest
http://127.0.0.1:3000/offline.html
http://127.0.0.1:3000/sw.js
```

