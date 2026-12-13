<#
.SYNOPSIS
    Task runner lokal (Windows PowerShell) untuk validasi cepat sebelum membuka Pull Request.
#>
$ErrorActionPreference = "Stop"

Write-Host "==> [1/3] Validasi struktur repo, SQL 3NF, CSV & JSON..." -ForegroundColor Cyan
python scripts/verify_repo.py
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> [2/3] Pengecekan ml-service (Python)..." -ForegroundColor Cyan
$pyFiles = Get-ChildItem -Path "ml-service" -Filter "*.py" -Recurse -ErrorAction SilentlyContinue
if ($pyFiles) {
    if (Get-Command ruff -ErrorAction SilentlyContinue) {
        ruff check ml-service
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    } else {
        Write-Host "    (ruff belum terpasang, melewati lint Python lokal)" -ForegroundColor Yellow
    }
    if (Get-Command pytest -ErrorAction SilentlyContinue) {
        pytest tests ml-service -q
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
} else {
    Write-Host "    Belum ada kode sumber Python di ml-service/ (lewati)." -ForegroundColor DarkGray
}

Write-Host "==> [3/3] Pengecekan web (Next.js)..." -ForegroundColor Cyan
if (Test-Path "web/package.json") {
    Push-Location web
    try {
        npm run lint
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    } finally {
        Pop-Location
    }
} else {
    Write-Host "    Belum ada web/package.json (lewati)." -ForegroundColor DarkGray
}

Write-Host "`nSemua pengecekan lokal LULUS." -ForegroundColor Green
