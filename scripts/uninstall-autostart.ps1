$ErrorActionPreference = 'SilentlyContinue'
Unregister-ScheduledTask -TaskName 'Sisyphe Apply' -Confirm:$false

$startup = [Environment]::GetFolderPath('Startup')
$lnk = Join-Path $startup 'Sisyphe Apply.lnk'
if (Test-Path $lnk) { Remove-Item $lnk -Force }

Write-Host 'Removed auto-start (scheduled task and/or Startup shortcut).'
