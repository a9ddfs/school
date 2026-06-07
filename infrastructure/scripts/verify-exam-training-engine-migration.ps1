$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$MigrationsRoot = Join-Path $RepoRoot "packages\database\prisma\migrations"
$Migration = Get-ChildItem -LiteralPath $MigrationsRoot -Directory |
  Where-Object { $_.Name -like "*_exam_training_engine" } |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $Migration) {
  throw "Exam training engine migration directory was not found."
}

$MigrationSql = Join-Path $Migration.FullName "migration.sql"
if (-not (Test-Path -LiteralPath $MigrationSql)) {
  throw "Exam training engine migration.sql was not found."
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
  "UPDATE\s+`"passages`"",
  "UPDATE\s+`"source_sets`"",
  "UPDATE\s+`"metadata`"",
  "UPDATE\s+`"import_log`"",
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
    throw "Forbidden SQL pattern detected in exam training migration: $Pattern"
  }
}

$RequiredPatterns = @(
  "CREATE\s+TYPE\s+`"ExamAttemptMode`"",
  "CREATE\s+TYPE\s+`"ExamScopeType`"",
  "CREATE\s+TYPE\s+`"ExamAttemptStatus`"",
  "CREATE\s+TYPE\s+`"ExamAnswerStatus`"",
  "CREATE\s+TYPE\s+`"WrongAnswerStatus`"",
  "CREATE\s+TABLE\s+`"exam_attempts`"",
  "CREATE\s+TABLE\s+`"exam_attempt_questions`"",
  "CREATE\s+TABLE\s+`"student_answers`"",
  "CREATE\s+TABLE\s+`"student_wrong_answers`"",
  "CREATE\s+TABLE\s+`"exam_attempt_audit_logs`""
)

foreach ($Pattern in $RequiredPatterns) {
  if ($Sql -notmatch $Pattern) {
    throw "Expected exam training SQL pattern was not found: $Pattern"
  }
}

Write-Host "Exam training engine migration verification passed: $($Migration.Name)"
