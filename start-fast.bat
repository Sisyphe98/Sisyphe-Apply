@echo off
setlocal
cd /d "%~dp0"
title Sisyphe Apply

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if not errorlevel 1 (
  start "" http://localhost:3000
  exit /b
)

start "Sisyphe Apply" cmd /k "node server/index.js"
timeout /t 2 /nobreak >nul
start "" http://localhost:3000
