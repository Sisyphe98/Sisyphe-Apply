#define MyAppName "Sisyphe Apply"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "Sisyphe98"
#define MyAppURL "https://github.com/Sisyphe98/Sisyphe-Apply"

[Setup]
AppId={{8E4F2C1A-9B7D-4C3E-8F6A-2D1B5C7E9A0F}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={localappdata}\Sisyphe Apply
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist-installer
OutputBaseFilename=Sisyphe-Apply-Setup-{#MyAppVersion}
SetupIconFile=..\assets\Sisyphe-Apply.ico
UninstallDisplayIcon={app}\assets\Sisyphe-Apply.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
LicenseFile=..\LICENSE
CloseApplications=no
SetupLogging=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional icons:"; Flags: checkedonce
Name: "autostart"; Description: "Start Sisyphe Apply at login (recommended)"; GroupDescription: "Startup:"; Flags: checkedonce

[Files]
Source: "..\..\Sisyphe-Apply-portable\node.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\Sisyphe-Apply-portable\package.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\Sisyphe-Apply-portable\server\*"; DestDir: "{app}\server"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\..\Sisyphe-Apply-portable\dist\*"; DestDir: "{app}\dist"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\..\Sisyphe-Apply-portable\node_modules\*"; DestDir: "{app}\node_modules"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\assets\Sisyphe-Apply.ico"; DestDir: "{app}\assets"; Flags: ignoreversion
Source: "..\assets\Sisyphe-Apply-icon.png"; DestDir: "{app}\assets"; Flags: ignoreversion
Source: "..\open-app.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\stop-app.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\start-fast.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\scripts\*"; DestDir: "{app}\scripts"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Dirs]
Name: "{app}\data"

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\open-app.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\Sisyphe-Apply.ico"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\open-app.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\Sisyphe-Apply.ico"; Tasks: desktopicon

[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\scripts\install-autostart.ps1"""; Flags: runhidden waituntilterminated; Tasks: autostart
Filename: "{app}\open-app.bat"; Description: "Launch Sisyphe Apply"; Flags: postinstall nowait shellexec skipifsilent

[UninstallRun]
Filename: "{app}\stop-app.bat"; Flags: runhidden waituntilterminated; RunOnceId: "StopServer"
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\scripts\uninstall-autostart.ps1"""; Flags: runhidden waituntilterminated; RunOnceId: "RemoveAutostart"


