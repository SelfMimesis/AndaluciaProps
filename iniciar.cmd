@echo off
setlocal
cd /d "%~dp0"
set "AP_OPEN_BROWSER=1"
if not exist "node_modules\next\package.json" (
  echo Primero instala las dependencias con pnpm install --frozen-lockfile.
  pause
  exit /b 1
)
where node.exe >nul 2>nul
if not errorlevel 1 (
  node.exe scripts\local\launch.mjs %*
  goto :result
)
set "PROJECT_RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node"
if not exist "%PROJECT_RUNTIME%\bin\node.exe" goto :missing
set "PATH=%PROJECT_RUNTIME%\bin;%PATH%"
"%PROJECT_RUNTIME%\bin\node.exe" scripts\local\launch.mjs %*
:result
if not errorlevel 1 exit /b 0
echo No se pudo iniciar la web. Revisa el mensaje anterior.
pause
exit /b 1
:missing
echo Instala Node.js 24 y pnpm 11 para iniciar el proyecto.
pause
exit /b 1
