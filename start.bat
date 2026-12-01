@echo off
setlocal
cd /d "%~dp0"

echo [Sisyphe Apply] Installing dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 goto :error

echo [Sisyphe Apply] Building frontend...
call npm run build
if errorlevel 1 goto :error

echo [Sisyphe Apply] Starting server at http://localhost:3000
echo Press Ctrl+C to stop.
call npm start
goto :eof

:error
echo.
echo Build failed. Check the output above.
pause
