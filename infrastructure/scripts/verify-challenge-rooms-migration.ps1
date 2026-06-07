$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_challenge_rooms" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Challenge rooms migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Challenge rooms migration.sql was not found."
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
    throw "Forbidden SQL pattern detected in challenge rooms migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"ChallengeType`"",
  "CREATE\s+TYPE\s+`"ChallengeStatus`"",
  "CREATE\s+TYPE\s+`"ChallengeParticipantStatus`"",
  "CREATE\s+TYPE\s+`"ChallengeQuestionStatus`"",
  "CREATE\s+TABLE\s+`"challenges`"",
  "CREATE\s+TABLE\s+`"challenge_participants`"",
  "CREATE\s+TABLE\s+`"challenge_questions`"",
  "CREATE\s+TABLE\s+`"challenge_answers`"",
  "CREATE\s+TABLE\s+`"challenge_results`"",
  "CREATE\s+TABLE\s+`"challenge_invites`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected challenge rooms SQL pattern was not found: $Pattern"
  }
}

Write-Host "Challenge rooms migration verification passed: $($Migration.Name)"
