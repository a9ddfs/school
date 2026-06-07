param(
  [string]$WorkspaceRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path,
  [int64]$LargeDumpBytes = 1048576
)

$ErrorActionPreference = "Stop"
$issues = New-Object System.Collections.Generic.List[object]

function Add-Issue {
  param(
    [string]$Path,
    [string]$Type
  )

  $issues.Add([pscustomobject]@{
    Path = $Path
    Type = $Type
  }) | Out-Null
}

function Test-IsUnderPath {
  param(
    [string]$Path,
    [string]$Parent
  )

  $fullPath = [System.IO.Path]::GetFullPath($Path)
  $fullParent = [System.IO.Path]::GetFullPath($Parent).TrimEnd('\') + '\'
  return $fullPath.StartsWith($fullParent, [System.StringComparison]::OrdinalIgnoreCase)
}

$root = [System.IO.Path]::GetFullPath($WorkspaceRoot)
$dumpExtensions = @(".sql", ".dump", ".backup")
$dumpFiles = Get-ChildItem -LiteralPath $root -Recurse -File -Force -ErrorAction SilentlyContinue |
  Where-Object {
    $dumpExtensions -contains $_.Extension.ToLowerInvariant()
  }

foreach ($file in $dumpFiles) {
  $fullName = [System.IO.Path]::GetFullPath($file.FullName)
  $isPrismaMigration = (
    Test-IsUnderPath -Path $fullName -Parent (Join-Path $root "packages\database\prisma\migrations")
  ) -and $file.Name -eq "migration.sql"
  $isAllowedSchema = $isPrismaMigration -and $file.Length -le $LargeDumpBytes

  if (-not $isAllowedSchema) {
    Add-Issue -Path $fullName -Type "SQL_DUMP_IN_WORKSPACE"
  }

  if ($file.Length -gt $LargeDumpBytes) {
    Add-Issue -Path $fullName -Type "LARGE_DUMP_IN_WORKSPACE"
  }
}

$publicDirectories = @(
  (Join-Path $root "apps\web\public")
) | Where-Object { Test-Path -LiteralPath $_ }

foreach ($publicDirectory in $publicDirectories) {
  $publicDumpFiles = Get-ChildItem -LiteralPath $publicDirectory -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object {
      $dumpExtensions -contains $_.Extension.ToLowerInvariant() -or
      $_.Extension.ToLowerInvariant() -in @(".zip", ".gz")
    }

  foreach ($file in $publicDumpFiles) {
    Add-Issue -Path $file.FullName -Type "BACKUP_FILE_IN_PUBLIC_DIRECTORY"
  }
}

$secretPatterns = @(
  @{ Name = "DATABASE_URL_IN_LOG"; Pattern = "DATABASE_URL\s*=" },
  @{ Name = "REDIS_URL_IN_LOG"; Pattern = "REDIS_URL\s*=" },
  @{ Name = "JWT_SECRET_IN_LOG"; Pattern = "JWT[_A-Z]*SECRET\s*=" },
  @{ Name = "TOKEN_IN_LOG"; Pattern = "Bearer\s+[A-Za-z0-9._-]+" },
  @{ Name = "PASSWORD_IN_LOG"; Pattern = "PASSWORD\s*=" },
  @{ Name = "POSTGRES_URL_IN_LOG"; Pattern = "postgres(?:ql)?://" },
  @{ Name = "REDIS_CONNECTION_IN_LOG"; Pattern = "redis://" }
)

$logsDirectory = Join-Path $root "data\logs"
if (Test-Path -LiteralPath $logsDirectory) {
  $logFiles = Get-ChildItem -LiteralPath $logsDirectory -Recurse -File -Force -ErrorAction SilentlyContinue
  foreach ($file in $logFiles) {
    $content = Get-Content -LiteralPath $file.FullName -Raw -ErrorAction SilentlyContinue
    foreach ($secretPattern in $secretPatterns) {
      if ($content -match $secretPattern.Pattern) {
        Add-Issue -Path $file.FullName -Type $secretPattern.Name
      }
    }
  }
}

if ($issues.Count -gt 0) {
  Write-Output "Sensitive workspace check failed."
  $issues |
    Sort-Object Path, Type -Unique |
    Format-Table -AutoSize
  exit 1
}

Write-Output "Sensitive workspace check passed."
exit 0
