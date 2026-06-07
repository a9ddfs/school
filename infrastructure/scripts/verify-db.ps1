param(
  [string]$Container = "question-bank-postgres",
  [string]$Database = "question_bank",
  [string]$User = "question_bank_user"
)

$ErrorActionPreference = "Stop"

$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
  $defaultDocker = "C:\Program Files\Docker\Docker\resources\bin\docker.exe"
  if (Test-Path -LiteralPath $defaultDocker) {
    $dockerPath = $defaultDocker
  } else {
    throw "Docker was not found in PATH."
  }
} else {
  $dockerPath = $docker.Source
}

& $dockerPath exec $Container pg_isready -U $User -d $Database
& $dockerPath exec $Container psql -U $User -d $Database -c "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema') ORDER BY table_schema, table_name;"
