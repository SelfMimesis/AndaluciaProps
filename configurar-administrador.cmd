@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 set "PATH=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;%PATH%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\local\owner.ps1
pause
