$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$vbs = Join-Path $PSScriptRoot 'run-hidden.vbs'
if (-not (Test-Path $vbs)) { throw "Missing: $vbs" }

$installed = $false

try {
  $action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`"" -WorkingDirectory $root
  $trigger = New-ScheduledTaskTrigger -AtLogOn
  $settings = New-ScheduledTaskSettingsSet `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -StartWhenAvailable `
    -MultipleInstances IgnoreNew `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries

  Register-ScheduledTask -TaskName 'Sisyphe Apply' -Action $action -Trigger $trigger -Settings $settings -Description 'Sisyphe Apply local server' -Force | Out-Null
  Write-Host 'Installed scheduled task: Sisyphe Apply'
  $installed = $true
} catch {
  Write-Host "Scheduled task unavailable: $($_.Exception.Message)"
}

if (-not $installed) {
  $startup = [Environment]::GetFolderPath('Startup')
  $lnk = Join-Path $startup 'Sisyphe Apply.lnk'
  $ws = New-Object -ComObject WScript.Shell
  $sc = $ws.CreateShortcut($lnk)
  $sc.TargetPath = "$env:SystemRoot\System32\wscript.exe"
  $sc.Arguments = "`"$vbs`""
  $sc.WorkingDirectory = $root
  $sc.IconLocation = "$root\assets\Sisyphe-Apply.ico,0"
  $sc.Description = 'Sisyphe Apply local server'
  $sc.Save()
  Write-Host "Installed Startup shortcut: $lnk"
}

Write-Host 'It will start at the next logon. Run open-app.bat to use it now.'
