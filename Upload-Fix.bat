@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0upload.ps1" -ZipPath "%~1"
echo.
pause
