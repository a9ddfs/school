$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_notifications_foundation" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Notifications migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Notifications migration.sql was not found."
}

$Sql = Get-Content -LiteralPath $MigrationSql -Raw

$ForbiddenPatterns = @(
  "DROP\s+TABLE",
  "DROP\s+VIEW",
  "DROP\s+INDEX",
  "TRUNCATE",
  "DELETE\s+FROM",
  "(?m)^\s*UPDATE\s+",
  "ALTER\s+TABLE\s+`"questions`"",
  "ALTER\s+TABLE\s+`"question_options`"",
  "ALTER\s+TABLE\s+`"subjects`"",
  "ALTER\s+TABLE\s+`"passages`"",
  "ALTER\s+TABLE\s+`"source_sets`"",
  "CREATE\s+OR\s+REPLACE\s+VIEW",
  "search_vector",
  "USING\s+gin"
)

foreach ($Pattern in $ForbiddenPatterns) {
  if ($Sql -match $Pattern) {
    throw "Forbidden SQL pattern detected in notifications migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"NotificationType`"\s+AS\s+ENUM",
  "CREATE\s+TYPE\s+`"NotificationStatus`"\s+AS\s+ENUM",
  "CREATE\s+TABLE\s+`"notifications`"",
  "REFERENCES\s+`"users`"\(`"id`"\)"
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected notifications SQL pattern was not found: $Pattern"
  }
}

Write-Host "Notifications migration verification passed: $($Migration.Name)"
