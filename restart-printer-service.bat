@echo off
title Arihant Resto - Restart Print Service

call "%~dp0stop-printer-service.bat"
timeout /t 2 /nobreak >nul
start "" "%~dp0start-printer-service.bat"
