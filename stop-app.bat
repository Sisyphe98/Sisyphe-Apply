@echo off
setlocal
cd /d "%~dp0"
if not exist "data" mkdir "data"
echo stop > "data\stop.flag"

powershell -NoProfile -Command "$p=(Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue).OwningProcess; if ($p) { Stop-Process -Id $p -Force -ErrorAction SilentlyContinue }"

ping 127.0.0.1 -n 3 >nul
del "data\stop.flag" >nul 2>&1
echo Sisyphe Apply stopped.
