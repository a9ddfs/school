# Admin Content Backend API

Phase 15 adds backend endpoints for content administration. It does not build
the Next.js admin UI.

## Modules

- `apps/api/src/modules/admin/catalog-admin`
- `apps/api/src/modules/admin/questions-admin`
- `apps/api/src/modules/admin/users-admin`
- `apps/api/src/modules/admin/audit-admin`

## Permissions

- `catalog.manage`
- `catalog.classifications.review`
- `content.questions.create`
- `content.questions.update`
- `content.questions.review`
- `content.questions.publish`
- `users.read`
- `users.manage`
- `audit.read`

The `admin` role receives all permissions through the existing seed. The
`content_editor` and `content_reviewer` roles receive the content permissions
needed for their scopes.

## Catalog Endpoints

- `POST /api/v1/admin/catalog/grades`
- `PATCH /api/v1/admin/catalog/grades/:id`
- `POST /api/v1/admin/catalog/tracks`
- `PATCH /api/v1/admin/catalog/tracks/:id`
- `POST /api/v1/admin/catalog/subjects`
- `PATCH /api/v1/admin/catalog/subjects/:id`
- `POST /api/v1/admin/catalog/units`
- `PATCH /api/v1/admin/catalog/units/:id`
- `POST /api/v1/admin/catalog/lessons`
- `PATCH /api/v1/admin/catalog/lessons/:id`
- `GET /api/v1/admin/catalog/classifications`
- `PATCH /api/v1/admin/catalog/classifications/:id`

## Question Endpoints

- `GET /api/v1/admin/questions`
- `GET /api/v1/admin/questions/:id`
- `PATCH /api/v1/admin/questions/:id/status`

The status endpoint writes to `question_overrides`. It does not update
`questions.question_text`, `questions.explanation`, or other legacy source
fields.

## User Endpoints

- `GET /api/v1/admin/users`
- `GET /api/v1/admin/users/:id`
- `PATCH /api/v1/admin/users/:id/status`

Disabling or suspending a user revokes active sessions. The response does not
include password hashes, refresh token hashes, raw IPs, or raw user agents.

## Audit Endpoint

- `GET /api/v1/admin/audit-logs`

Every write endpoint in this phase writes a safe record to
`catalog_audit_logs`.

## Verification

Run database verification:

```powershell
pnpm db:admin-content:verify
```

Run smoke test while API is running:

```powershell
pnpm api:admin-content:smoke
```

The smoke test creates a temporary admin user, creates a question override,
confirms legacy question text remains unchanged, checks admin users/audit
endpoints, then cleans up temporary data.
