# start.ps1 - Face Attendance Backend API Startup Script
# Run with: .\start.ps1 or right-click > Run with PowerShell

$Host.UI.RawUI.WindowTitle = "Face Attendance API (Port 8001)"
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║     FACE ATTENDANCE BACKEND API                   ║" -ForegroundColor Cyan
Write-Host "║     Port: 8001 | Reload: Enabled                  ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Kill existing processes on port 8001
Write-Host "[1/3] Checking for existing processes on port 8001..." -ForegroundColor Yellow
$connections = Get-NetTCPConnection -LocalPort 8001 -ErrorAction SilentlyContinue
if ($connections) {
    foreach ($conn in $connections) {
        $process = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        if ($process) {
            Write-Host "      Killing $($process.ProcessName) (PID: $($process.Id))..." -ForegroundColor Red
            Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        }
    }
}
Write-Host "      Done." -ForegroundColor Green

# Activate Virtual Environment
Write-Host ""
Write-Host "[2/3] Activating Virtual Environment..." -ForegroundColor Yellow
$venvPaths = @(
    "..\backend\.venv\Scripts\Activate.ps1",
    "..\.venv\Scripts\Activate.ps1",
    "..\backend\venv\Scripts\Activate.ps1"
)

$venvActivated = $false
foreach ($venvPath in $venvPaths) {
    if (Test-Path $venvPath) {
        & $venvPath
        Write-Host "      Using: $venvPath" -ForegroundColor Green
        $venvActivated = $true
        break
    }
}

if (-not $venvActivated) {
    Write-Host "      Warning: No virtual environment found. Using system Python." -ForegroundColor Yellow
}

# Start Uvicorn Server
Write-Host ""
Write-Host "[3/3] Starting Uvicorn Server..." -ForegroundColor Yellow
Write-Host ""
Write-Host "─────────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host "  API Base:     " -NoNewline; Write-Host "http://localhost:8001" -ForegroundColor Cyan
Write-Host "  API Docs:     " -NoNewline; Write-Host "http://localhost:8001/docs" -ForegroundColor Cyan
Write-Host "  Health:       " -NoNewline; Write-Host "http://localhost:8001/health" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""
Write-Host "Press Ctrl+C to stop the server." -ForegroundColor DarkGray
Write-Host ""

try {
    uvicorn app:app --host 0.0.0.0 --port 8001 --reload
}
catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
finally {
    Write-Host ""
    Write-Host "Server stopped." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
}
