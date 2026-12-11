@echo off
setlocal
cd /d "%~dp0.."
if not exist "data" mkdir "data"
if exist "data\stop.flag" del "data\stop.flag" >nul 2>&1

set /a restarts=0
:loop
if exist "data\stop.flag" exit /b 0

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if not errorlevel 1 exit /b 0

set /a restarts+=1
if %restarts% gtr 30 exit /b 1

node server/index.js >> "data\server.log" 2>&1
if exist "data\stop.flag" exit /b 0
ping 127.0.0.1 -n 4 >nul
goto loop
