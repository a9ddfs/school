# Auth Foundation Migration

Migration:

`20260603132000_auth_foundation`

The migration adds only new Auth tables and enums. It does not modify the existing question-bank tables, views, search vector, or indexes.

## Enums

- `UserStatus`
- `SessionRevocationReason`
- `AuditSeverity`

## Tables

- `users`
- `roles`
- `permissions`
- `user_roles`
- `role_permissions`
- `user_sessions`
- `audit_logs`

## Verification

`infrastructure/scripts/verify-auth-migration.ps1` checks the migration file for required Auth objects and forbidden destructive SQL.

Result:

`passed`

## Counts

Before migration:

- questions: `18291`
- subjects: `5`
- question_options: `35921`

After migration:

- questions: `18291`
- subjects: `5`
- question_options: `35921`

Seeded Auth data:

- roles: `2`
- permissions: `5`
- users: `0`
