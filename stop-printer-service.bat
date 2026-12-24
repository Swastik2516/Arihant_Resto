@echo off
title Arihant Resto - Stop Print Service

echo Stopping Arihant Resto Print Service...

REM Kill only the window with this exact title (set by start-printer-service.bat)
taskkill /F /FI "WINDOWTITLE eq Arihant Resto - Print Service" >nul 2>&1

REM If running as a background process (no window), kill by the PID file if present
if exist "%~dp0print-service\service.pid" (
    set /p PID=<"%~dp0print-service\service.pid"
    taskkill /F /PID %PID% >nul 2>&1
    del "%~dp0print-service\service.pid" >nul 2>&1
)

echo Done.
