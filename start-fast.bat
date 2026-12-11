@echo off
setlocal
cd /d "%~dp0"
title Sisyphe Apply

powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if not errorlevel 1 (
  start "" http://localhost:3000
  exit /b
)

start "Sisyphe Apply" cmd /k "node server/index.js"

powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(20); while((Get-Date) -lt $deadline){ try { $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',3000); $c.Close(); exit 0 } catch { Start-Sleep -Milliseconds 500 } }; exit 1"
if errorlevel 1 (
  echo.
  echo Service failed to start. Check the "Sisyphe Apply" window for errors.
  pause
  exit /b 1
)

start "" http://localhost:3000
