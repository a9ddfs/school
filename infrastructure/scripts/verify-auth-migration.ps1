$ErrorActionPreference = "Stop"

$migrationPath = Join-Path $PSScriptRoot "..\..\packages\database\prisma\migrations\20260603132000_auth_foundation\migration.sql"

if (-not (Test-Path $migrationPath)) {
  throw "Auth migration file was not found."
}

$sql = Get-Content -LiteralPath $migrationPath -Raw
$forbidden = @(
  "DROP TABLE",
  "DROP VIEW",
  "DROP INDEX",
  "TRUNCATE",
  "DELETE FROM",
  "ALTER TABLE `"questions`"",
  "ALTER TABLE `"question_options`"",
  "ALTER TABLE `"subjects`"",
  "ALTER TABLE `"passages`"",
  "ALTER TABLE `"source_sets`"",
  "ALTER TABLE `"import_log`"",
  "ALTER TABLE `"metadata`""
)

foreach ($pattern in $forbidden) {
  if ($sql -match [regex]::Escape($pattern)) {
    throw "Forbidden SQL found in auth migration: $pattern"
  }
}

$required = @(
  'CREATE TYPE "UserStatus"',
  'CREATE TYPE "SessionRevocationReason"',
  'CREATE TYPE "AuditSeverity"',
  'CREATE TABLE "users"',
  'CREATE TABLE "roles"',
  'CREATE TABLE "permissions"',
  'CREATE TABLE "user_roles"',
  'CREATE TABLE "role_permissions"',
  'CREATE TABLE "user_sessions"',
  'CREATE TABLE "audit_logs"'
)

foreach ($pattern in $required) {
  if ($sql -notlike "*$pattern*") {
    throw "Required SQL was not found in auth migration: $pattern"
  }
}

Write-Output "Auth migration verification passed."
Write-Output "Migration: $migrationPath"
