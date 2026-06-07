param(
  [string]$SqlFile = "data/import/third_secondary_question_bank_postgresql.sql",
  [string]$Container = "question-bank-postgres",
  [string]$Database = "question_bank",
  [string]$User = "question_bank_user"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $SqlFile)) {
  throw "SQL file was not found: $SqlFile"
}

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

$containerPath = "/tmp/legacy-question-bank.sql"

& $dockerPath cp $SqlFile "${Container}:${containerPath}"
& $dockerPath exec $Container psql -U $User -d $Database -v ON_ERROR_STOP=1 -f $containerPath
& $dockerPath exec $Container rm $containerPath
