@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\next\package.json" (
  echo Primero instala las dependencias con pnpm install --frozen-lockfile.
  exit /b 1
)
where node.exe >nul 2>nul
if not errorlevel 1 (
  node.exe node_modules\next\dist\bin\next dev --webpack --hostname 127.0.0.1 %*
  exit /b
)
set "PROJECT_RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node"
if not exist "%PROJECT_RUNTIME%\bin\node.exe" goto :missing
set "PATH=%PROJECT_RUNTIME%\bin;%PATH%"
"%PROJECT_RUNTIME%\bin\node.exe" node_modules\next\dist\bin\next dev --webpack --hostname 127.0.0.1 %*
exit /b
:missing
echo Instala Node.js 24 y pnpm 11 para iniciar el proyecto.
exit /b 1
