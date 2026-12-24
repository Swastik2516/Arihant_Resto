@echo off
setlocal
title Arihant Resto - Test Print

cd /d "%~dp0print-service"

if not exist ".env" (
    echo ERROR: print-service\.env not found.
    echo Run install-printer-service.bat first.
    pause
    exit /b 1
)

if not exist "node_modules\.bin\tsx.cmd" (
    echo ERROR: node_modules not found. Run install-printer-service.bat first.
    pause
    exit /b 1
)

echo ============================================
echo  Arihant Resto - Test Print
echo ============================================
echo.
echo Sending test receipt to printer...
echo.

node_modules\.bin\tsx src\testPrint.ts

echo.
pause
