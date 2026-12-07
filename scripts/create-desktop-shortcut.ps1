$ErrorActionPreference = 'Stop'

# 仓库根目录（scripts 的上一级）
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root 'start-fast.bat'
$icon = Join-Path $root 'assets\Sisyphe-Apply.ico'

if (-not (Test-Path $target)) { throw "找不到 start-fast.bat：$target" }
if (-not (Test-Path $icon)) { throw "找不到图标：$icon" }

$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop 'Sisyphe Apply.lnk'

$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)
$sc.TargetPath = $target
$sc.WorkingDirectory = $root
$sc.IconLocation = "$icon,0"
$sc.Description = 'Sisyphe Apply - AI 求职投递助手'
$sc.Save()

# 尽量刷新一下 Windows 图标缓存
try { & "$env:SystemRoot\System32\ie4uinit.exe" -show } catch {}

Write-Host "已创建桌面快捷方式：$lnkPath"
Write-Host "图标：$icon"
