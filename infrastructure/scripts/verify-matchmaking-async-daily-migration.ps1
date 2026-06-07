$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_matchmaking_async_daily" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Matchmaking async daily migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Matchmaking async daily migration.sql was not found."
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
  "ALTER\s+TABLE\s+`"metadata`"",
  "ALTER\s+TABLE\s+`"import_log`"",
  "CREATE\s+OR\s+REPLACE\s+VIEW",
  "search_vector",
  "USING\s+gin"
)

foreach ($Pattern in $ForbiddenPatterns) {
  if ($Sql -match $Pattern) {
    throw "Forbidden SQL pattern detected in matchmaking async daily migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "ALTER\s+TABLE\s+`"challenges`"\s+ADD\s+COLUMN",
  "CREATE\s+TABLE\s+`"matchmaking_history`"",
  "CREATE\s+TABLE\s+`"daily_challenges`"",
  "CREATE\s+TABLE\s+`"daily_challenge_questions`"",
  "CREATE\s+TABLE\s+`"daily_challenge_attempts`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected matchmaking async daily SQL pattern was not found: $Pattern"
  }
}

Write-Host "Matchmaking async daily migration verification passed: $($Migration.Name)"
