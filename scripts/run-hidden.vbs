Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
repo = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
sh.CurrentDirectory = repo
rc = sh.Run("cmd /c ""scripts\run-server.bat""", 0, True)
WScript.Quit rc
