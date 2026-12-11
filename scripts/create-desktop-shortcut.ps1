$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root 'open-app.bat'
$icon = Join-Path $root 'assets\Sisyphe-Apply.ico'

if (-not (Test-Path $target)) { throw "Missing: $target" }
if (-not (Test-Path $icon)) { throw "Missing: $icon" }

$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop 'Sisyphe Apply.lnk'

$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)
$sc.TargetPath = $target
$sc.WorkingDirectory = $root
$sc.IconLocation = "$icon,0"
$sc.Description = 'Sisyphe Apply'
$sc.Save()

try { & "$env:SystemRoot\System32\ie4uinit.exe" -show } catch {}

Write-Host "Created: $lnkPath"
Write-Host "Icon: $icon"
