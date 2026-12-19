@echo off
setlocal
set "SCRIPT=%~dp0upload.ps1"
if not exist "%SCRIPT%" set "SCRIPT=C:\Users\USER\.gemini\antigravity\scratch\Fixes-Database\upload.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" -ZipPath "%~1"
echo.
pause
