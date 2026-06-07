param(
  [string]$Container = "question-bank-postgres",
  [string]$Database = "question_bank",
  [string]$User = "question_bank_user",
  [string]$OutputDirectory = $env:QUESTION_BANK_BACKUP_DIR,
  [int]$RetentionCount = 3
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
  $OutputDirectory = "E:\question-bank-secure-backups\postgresql"
}

if ($RetentionCount -lt 1) {
  throw "RetentionCount must be 1 or greater."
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

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDirectory = Join-Path $OutputDirectory $timestamp
if (-not (Test-Path -LiteralPath $backupDirectory)) {
  New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null
}

$containerPath = "/tmp/question-bank-${timestamp}.sql"
$hostPath = Join-Path $backupDirectory "question-bank.sql"
$checksumPath = Join-Path $backupDirectory "question-bank.sql.sha256"

try {
  & $dockerPath exec $Container pg_dump -U $User -d $Database -f $containerPath
  if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed inside the PostgreSQL container."
  }

  & $dockerPath cp "${Container}:${containerPath}" $hostPath
  if ($LASTEXITCODE -ne 0) {
    throw "Copying the backup from the PostgreSQL container failed."
  }
} finally {
  & $dockerPath exec $Container rm -f $containerPath *> $null
}

if (-not (Test-Path -LiteralPath $hostPath)) {
  throw "Backup file was not created."
}

$hash = Get-FileHash -Algorithm SHA256 -LiteralPath $hostPath
"$($hash.Hash)  question-bank.sql" | Set-Content -LiteralPath $checksumPath -Encoding UTF8

$checksumHash = (Get-Content -LiteralPath $checksumPath -Raw).Split(" ", [System.StringSplitOptions]::RemoveEmptyEntries)[0]
if ($checksumHash -ne $hash.Hash) {
  throw "Backup checksum verification failed."
}

$allBackups = Get-ChildItem -LiteralPath $OutputDirectory -Directory |
  Sort-Object Name -Descending
$oldBackups = $allBackups | Select-Object -Skip $RetentionCount
foreach ($oldBackup in $oldBackups) {
  Remove-Item -LiteralPath $oldBackup.FullName -Recurse -Force
}

Write-Output "Backup written to $hostPath"
Write-Output "Checksum written to $checksumPath"
Write-Output "Retention kept the latest $RetentionCount backup directories in $OutputDirectory"
