$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_educational_catalog" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Educational catalog migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Educational catalog migration.sql was not found."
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
    throw "Forbidden SQL pattern detected in educational catalog migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"CatalogStatus`"",
  "CREATE\s+TYPE\s+`"ClassificationStatus`"",
  "CREATE\s+TYPE\s+`"ClassificationSource`"",
  "CREATE\s+TABLE\s+`"educational_grades`"",
  "CREATE\s+TABLE\s+`"educational_tracks`"",
  "CREATE\s+TABLE\s+`"educational_subjects`"",
  "CREATE\s+TABLE\s+`"educational_units`"",
  "CREATE\s+TABLE\s+`"educational_lessons`"",
  "CREATE\s+TABLE\s+`"legacy_subject_mappings`"",
  "CREATE\s+TABLE\s+`"question_classifications`"",
  "CREATE\s+TABLE\s+`"catalog_audit_logs`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected educational catalog SQL pattern was not found: $Pattern"
  }
}

Write-Host "Educational catalog migration verification passed: $($Migration.Name)"
