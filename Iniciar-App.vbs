Set oShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
oShell.CurrentDirectory = currentDir

exePath = currentDir & "\server\node_modules\electron\dist\electron.exe"
serverDir = currentDir & "\server"

oShell.Run """" & exePath & """ """ & serverDir & """", 0, False
