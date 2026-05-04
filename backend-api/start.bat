@echo off
title Face Attendance API (Port 8001)
cd /d "%~dp0"

echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║     FACE ATTENDANCE BACKEND API                   ║
echo ║     Port: 8001 | Reload: Enabled                  ║
echo ╚═══════════════════════════════════════════════════╝
echo.

:: Kill any existing processes on port 8001
echo [1/3] Checking for existing processes on port 8001...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8001" ^| find "LISTENING"') do (
    echo       Killing PID %%a...
    taskkill /f /pid %%a >nul 2>&1
)
echo       Done.

:: Activate Virtual Environment
echo.
echo [2/3] Activating Virtual Environment...
if exist "..\backend\.venv\Scripts\activate.bat" (
    call "..\backend\.venv\Scripts\activate.bat"
    echo       Using: backend\.venv
) else if exist "..\.venv\Scripts\activate.bat" (
    call "..\.venv\Scripts\activate.bat"
    echo       Using: root .venv
) else if exist "..\backend\venv\Scripts\activate.bat" (
    call "..\backend\venv\Scripts\activate.bat"
    echo       Using: backend\venv
) else (
    echo       Warning: No virtual environment found. Using system Python.
)

:: Start Uvicorn Server
echo.
echo [3/3] Starting Uvicorn Server...
echo.
echo ─────────────────────────────────────────────────────
echo   API Base:     http://localhost:8001
echo   API Docs:     http://localhost:8001/docs
echo   Health:       http://localhost:8001/health
echo ─────────────────────────────────────────────────────
echo.
echo Press Ctrl+C to stop the server.
echo.

uvicorn app:app --host 0.0.0.0 --port 8001 --reload

echo.
echo Server stopped.
pause
