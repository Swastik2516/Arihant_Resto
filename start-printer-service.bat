@echo off
setlocal
title Arihant Resto - Print Service

cd /d "%~dp0print-service"

if not exist ".env" (
    echo ERROR: print-service\.env not found.
    echo Run install-printer-service.bat first.
    pause
    exit /b 1
)

if not exist "dist\index.js" (
    echo ERROR: dist\index.js not found. Run install-printer-service.bat first.
    pause
    exit /b 1
)

if not exist "raw-print.ps1" (
    echo ERROR: raw-print.ps1 not found in print-service directory.
    pause
    exit /b 1
)

echo Starting Arihant Resto Print Service...
echo Press Ctrl+C to stop.
echo.
node dist\index.js
