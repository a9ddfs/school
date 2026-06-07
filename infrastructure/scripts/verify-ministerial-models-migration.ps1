$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_ministerial_models" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Ministerial models migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Ministerial models migration.sql was not found."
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
    throw "Forbidden SQL pattern detected in ministerial models migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"MinisterialModelStatus`"",
  "CREATE\s+TYPE\s+`"MinisterialExamRound`"",
  "CREATE\s+TYPE\s+`"MinisterialModelAttemptStatus`"",
  "CREATE\s+TABLE\s+`"ministerial_models`"",
  "CREATE\s+TABLE\s+`"ministerial_model_questions`"",
  "ALTER\s+TABLE\s+`"exam_attempts`"\s+ADD\s+COLUMN\s+`"ministerial_model_id`"",
  "REFERENCES\s+`"questions`"\(`"id`"\)"
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected ministerial models SQL pattern was not found: $Pattern"
  }
}

Write-Host "Ministerial models migration verification passed: $($Migration.Name)"
