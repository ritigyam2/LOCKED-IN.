Option Explicit
Dim fso, shell, scriptDir, rootDir, distFile
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
rootDir = fso.GetAbsolutePathName(scriptDir & "\..")
distFile = rootDir & "\frontend\dist\index.html"

shell.CurrentDirectory = rootDir
If Not fso.FileExists(distFile) Then
  shell.Run "cmd /c npm --workspace=frontend run build", 0, True
End If

shell.Run """C:\Program Files\nodejs\node.exe"" backend\src\server.js", 0, False
