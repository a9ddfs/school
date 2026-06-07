$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_student_profile_progress_favorites" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Student profile/progress/favorites migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Student profile/progress/favorites migration.sql was not found."
}

$Sql = Get-Content -LiteralPath $MigrationSql -Raw

$ForbiddenPatterns = @(
  "DROP\s+TABLE",
  "DROP\s+VIEW",
  "DROP\s+INDEX",
  "TRUNCATE",
  "DELETE\s+FROM",
  "UPDATE\s+`"questions`"",
  "UPDATE\s+`"question_options`"",
  "UPDATE\s+`"subjects`"",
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
    throw "Forbidden SQL pattern detected in student profile migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"ProfileVisibility`"",
  "CREATE\s+TYPE\s+`"FavoriteQuestionStatus`"",
  "CREATE\s+TYPE\s+`"ProgressMasteryLevel`"",
  "CREATE\s+TABLE\s+`"student_profiles`"",
  "CREATE\s+TABLE\s+`"favorite_questions`"",
  "CREATE\s+TABLE\s+`"student_subject_progress`"",
  "CREATE\s+TABLE\s+`"student_daily_activities`"",
  "CREATE\s+TABLE\s+`"student_streaks`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected student profile SQL pattern was not found: $Pattern"
  }
}

Write-Host "Student profile/progress/favorites migration verification passed: $($Migration.Name)"
