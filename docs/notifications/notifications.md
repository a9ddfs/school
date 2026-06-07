# Notifications

Phase 16 adds basic in-app notifications. It does not add external push
notifications.

## Data Model

Enums:

- `NotificationType`
- `NotificationStatus`

Table:

- `notifications`

Fields:

- `id`
- `userId`
- `type`
- `title`
- `body`
- `metadata`
- `status`
- `readAt`
- `createdAt`
- `updatedAt`

## Endpoints

- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read`
- `PATCH /api/v1/notifications/read-all`

Permissions:

- `notifications.read.self`
- `notifications.manage.self`

## Initial Producers

The backend can create notifications for:

- Achievement unlocked.
- Challenge invite.
- Future async challenge result.
- Future daily challenge reminder.
- Future simple reminders.

## Smoke Test

Run while the API is running:

```powershell
pnpm api:notifications:smoke
```

The smoke test creates a temporary student, inserts one notification, verifies
list/read/read-all endpoints, then deletes all temporary data.
