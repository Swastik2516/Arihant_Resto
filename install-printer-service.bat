@echo off
setlocal
title Arihant Resto - Install Print Service

echo ============================================
echo  Arihant Resto - Print Service Installer
echo ============================================
echo.

cd /d "%~dp0print-service"

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo Created .env from .env.example
        echo.
        echo IMPORTANT: Edit print-service\.env and set:
        echo   BACKEND_URL=https://your-app.onrender.com
        echo   PRINT_SERVICE_TOKEN=your-secret-token
        echo   PRINTER_NAME=Shreyans SRS89C-U
        echo.
        echo Also set PRINT_SERVICE_TOKEN in your Render backend environment.
        echo.
        pause
    ) else (
        echo ERROR: .env.example not found.
        pause
        exit /b 1
    )
)

echo Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: npm install failed.
    pause
    exit /b 1
)

echo.
echo Building print service...
call npm run build
if errorlevel 1 (
    echo ERROR: Build failed.
    pause
    exit /b 1
)

echo.
echo ============================================
echo  Installation complete!
echo  Run start-printer-service.bat to start.
echo ============================================
pause
