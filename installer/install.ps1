param(
  [string]$Dest = (Join-Path $env:LOCALAPPDATA 'Sisyphe Apply')
)

$ErrorActionPreference = 'Stop'
$src = Join-Path $PSScriptRoot 'payload'
if (-not (Test-Path $src)) { throw "Missing payload: $src" }

# Stop any running instance to avoid locked files
try {
  $p = (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue).OwningProcess
  if ($p) { Stop-Process -Id $p -Force -ErrorAction SilentlyContinue }
} catch {}

New-Item -ItemType Directory -Force $Dest | Out-Null
Copy-Item (Join-Path $src '*') $Dest -Recurse -Force
New-Item -ItemType Directory -Force (Join-Path $Dest 'data') | Out-Null

$icon = Join-Path $Dest 'assets\Sisyphe-Apply.ico'
$open = Join-Path $Dest 'open-app.bat'
$desktop = [Environment]::GetFolderPath('Desktop')
$programs = [Environment]::GetFolderPath('Programs')
$ws = New-Object -ComObject WScript.Shell

foreach ($lnkPath in @((Join-Path $desktop 'Sisyphe Apply.lnk'), (Join-Path $programs 'Sisyphe Apply.lnk'))) {
  $sc = $ws.CreateShortcut($lnkPath)
  $sc.TargetPath = $open
  $sc.WorkingDirectory = $Dest
  $sc.IconLocation = "$icon,0"
  $sc.Description = 'Sisyphe Apply'
  $sc.Save()
}

# Login auto-start (no admin; falls back to Startup folder if task registration is denied)
& (Join-Path $Dest 'scripts\install-autostart.ps1')

# Uninstaller
$uninstallBat = Join-Path $Dest 'uninstall.bat'
$uninstallContent = @"
@echo off
setlocal
cd /d "%~dp0"
call stop-app.bat
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall-autostart.ps1"
powershell -NoProfile -Command "Remove-Item ([Environment]::GetFolderPath('Desktop') + '\Sisyphe Apply.lnk') -Force -ErrorAction SilentlyContinue; Remove-Item ([Environment]::GetFolderPath('Programs') + '\Sisyphe Apply.lnk') -Force -ErrorAction SilentlyContinue"
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\Sisyphe Apply" /f >nul 2>&1
echo Uninstalled. You can delete this folder: %~dp0
pause
"@
[System.IO.File]::WriteAllText($uninstallBat, $uninstallContent.Replace("`n", "`r`n"), [System.Text.Encoding]::ASCII)

$reg = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Sisyphe Apply'
New-Item -Path $reg -Force | Out-Null
Set-ItemProperty -Path $reg -Name DisplayName -Value 'Sisyphe Apply'
Set-ItemProperty -Path $reg -Name DisplayVersion -Value '0.1.0'
Set-ItemProperty -Path $reg -Name Publisher -Value 'Sisyphe98'
Set-ItemProperty -Path $reg -Name InstallLocation -Value $Dest
Set-ItemProperty -Path $reg -Name UninstallString -Value "`"$uninstallBat`""
Set-ItemProperty -Path $reg -Name DisplayIcon -Value $icon

Write-Host ''
Write-Host "Installed to: $Dest"
Write-Host 'Desktop and Start Menu shortcuts created.'
Write-Host 'Login auto-start installed.'
Write-Host 'Run the desktop shortcut to open the app.'
