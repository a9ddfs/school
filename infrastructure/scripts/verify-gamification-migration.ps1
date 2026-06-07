$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_gamification_points_leaderboards_achievements" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Gamification migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Gamification migration.sql was not found."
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
    throw "Forbidden SQL pattern detected in gamification migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"PointsTransactionType`"\s+AS\s+ENUM",
  "CREATE\s+TYPE\s+`"LeaderboardPeriod`"\s+AS\s+ENUM",
  "CREATE\s+TYPE\s+`"AchievementType`"\s+AS\s+ENUM",
  "CREATE\s+TABLE\s+`"points_transactions`"",
  "CREATE\s+TABLE\s+`"student_points_balances`"",
  "CREATE\s+TABLE\s+`"achievements`"",
  "CREATE\s+TABLE\s+`"user_achievements`"",
  "CREATE\s+TABLE\s+`"leaderboard_snapshots`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected gamification SQL pattern was not found: $Pattern"
  }
}

Write-Host "Gamification migration verification passed: $($Migration.Name)"
