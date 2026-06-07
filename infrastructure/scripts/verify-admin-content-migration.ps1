$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_admin_content_backend" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Admin content migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Admin content migration.sql was not found."
}

$Sql = Get-Content -LiteralPath $MigrationSql -Raw

$ForbiddenPatterns = @(
  "DROP\s+TABLE",
  "DROP\s+VIEW",
  "DROP\s+INDEX",
  "TRUNCATE",
  "DELETE\s+FROM",
  "(?m)^\s*UPDATE\s+",
  "ALTER\s+TABLE\s+`"questions`"\s+(?!ADD\s+CONSTRAINT)",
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
    throw "Forbidden SQL pattern detected in admin content migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TABLE\s+`"question_overrides`"",
  "`"text_override`"\s+TEXT",
  "`"explanation_override`"\s+TEXT",
  "`"status_override`"\s+VARCHAR\(80\)",
  "REFERENCES\s+`"questions`"\(`"id`"\)",
  "REFERENCES\s+`"users`"\(`"id`"\)"
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected admin content SQL pattern was not found: $Pattern"
  }
}

Write-Host "Admin content migration verification passed: $($Migration.Name)"
