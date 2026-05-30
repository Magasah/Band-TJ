@echo off
chcp 65001 >nul
title GOLD RESERVE - Demo
cd /d "%~dp0"

echo.
echo  GOLD RESERVE - starting...
echo  Stop everything: Ctrl+C in this window
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-demo.ps1"
set EXITCODE=%ERRORLEVEL%

if %EXITCODE% neq 0 (
    echo.
    echo  ERROR - check logs\backend.err.log and logs\frontend.err.log
    echo.
    pause
)
