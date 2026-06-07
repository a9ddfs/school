$ErrorActionPreference = "Stop"

$databasePackage = Join-Path (Get-Location) "packages/database"
$migrationDirectory = Join-Path $databasePackage "prisma/migrations/0_init"
$migrationFile = Join-Path $migrationDirectory "migration.sql"

if (-not (Test-Path -LiteralPath $databasePackage)) {
  throw "packages/database was not found. Run this script from the repository root."
}

if (-not (Test-Path -LiteralPath $migrationDirectory)) {
  New-Item -ItemType Directory -Path $migrationDirectory | Out-Null
}

Push-Location $databasePackage
try {
  pnpm exec prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script --output $migrationFile
}
finally {
  Pop-Location
}

Write-Output "Baseline migration written to $migrationFile"
