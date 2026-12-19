param(
  [string]$ZipPath,
  [string]$AppId,
  [string]$Name,
  [string]$Tags
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not $ZipPath) {
  $ZipPath = (Read-Host "Drag & drop or paste path to .zip file").Trim('"').Trim()
}
if (-not (Test-Path $ZipPath)) {
  throw "File not found: $ZipPath"
}

if (-not $AppId) {
  $defaultId = [System.IO.Path]::GetFileNameWithoutExtension($ZipPath)
  $inputId = Read-Host "Enter AppID (press Enter for '$defaultId')"
  $AppId = if ($inputId) { $inputId.Trim() } else { $defaultId }
}

if ($AppId -notmatch '^\d+$') {
  throw "AppId must be numeric (got '$AppId')."
}

$dest = "$AppId.zip"

Write-Host "Pulling latest changes..." -ForegroundColor Cyan
git pull --rebase origin main

Write-Host "Copying $ZipPath -> $dest ..." -ForegroundColor Cyan
Copy-Item -Path $ZipPath -Destination $dest -Force

git add $dest

if (($Name -or $Tags) -and (Get-Command node -ErrorAction SilentlyContinue)) {
  $env:OVERRIDE_APPID = $AppId
  if ($Name) { $env:OVERRIDE_NAME = $Name }
  if ($Tags) { $env:OVERRIDE_TAGS = $Tags }
  node update_index.js
  Remove-Item Env:\OVERRIDE_APPID, Env:\OVERRIDE_NAME, Env:\OVERRIDE_TAGS -ErrorAction SilentlyContinue
  git add index.json
}

git commit -m "add $AppId.zip"
Write-Host "Pushing via Git LFS..." -ForegroundColor Cyan
git push origin main

Write-Host "Done! GitHub Actions will auto-update index.json if needed." -ForegroundColor Green
