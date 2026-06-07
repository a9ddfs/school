# Admin Panel

## Scope

The admin panel lives under `apps/web/src/app/admin` and uses the existing Next.js App Router, Arabic RTL layout, TypeScript, and Tailwind CSS setup.

This phase creates the web foundation for admin screens only. It does not create users, roles, permissions, migrations, or new API logic.

## Routes

- `/admin`
- `/admin/catalog`
- `/admin/catalog/grades`
- `/admin/catalog/tracks`
- `/admin/catalog/subjects`
- `/admin/catalog/units`
- `/admin/catalog/lessons`
- `/admin/classifications`
- `/admin/questions`
- `/admin/ministerial-models`
- `/admin/users`
- `/admin/audit-logs`
- `/admin/system-status`

## Permission Model

The UI checks the authenticated user's permissions before rendering admin screens.

Accepted broad admin permissions in the UI:

- `admin.manage`
- `admin.roles.manage`
- `*`

Each page also declares its own required permission, such as `admin.catalog.manage` or `admin.users.manage`.

Important: UI checks are not security boundaries. The API must reject unauthorized admin requests through backend guards and permission checks.

## Security Rules

- Do not display secrets, tokens, password hashes, stack traces, or internal connection strings.
- Do not rely on hiding buttons as authorization.
- Use confirmation dialogs before sending any future mutating admin request.
- Keep audit trails on API-backed operations.
- Do not expose sensitive payloads in empty, error, or loading states.

## Current Components

- `AdminShell`: guarded admin layout with sidebar navigation.
- `AdminPage`: shared admin table surface with search, filters, pagination controls, confirmation dialog, audit trail, empty state, and safe copy.

## Future API Integration

When connecting real data:

- Use server-enforced permissions.
- Pass access tokens from memory only.
- Use pagination for list endpoints.
- Use search and filters through query parameters.
- Show loading and error states without internal details.
- Record mutating operations in audit logs.

## Verification

Run:

```powershell
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web dev -- --hostname 127.0.0.1 --port 3000
```

Then verify:

```text
http://127.0.0.1:3000/admin
```

Unauthenticated users should be redirected to `/login`.

