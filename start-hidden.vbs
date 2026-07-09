Set WshShell = CreateObject("WScript.Shell")
ProjectDir = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\") - 1)

' 检查 Node.js
On Error Resume Next
Set FSO = CreateObject("Scripting.FileSystemObject")
NodePath = WshShell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not FSO.FileExists(NodePath) Then
    NodePath = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Microsoft\WinGet\Packages\OpenJS.NodeJS_Microsoft.Winget.Source_*\nodejs\node.exe"
    ' 尝试任意匹配
    Dim ShellApp
    Set ShellApp = CreateObject("Shell.Application")
End If

If Not FSO.FileExists(NodePath) Then
    WshShell.Run "cmd /c echo Node.js未安装，请访问 https://nodejs.org/zh-cn/download/ && pause", 1, True
    WScript.Quit 1
End If
On Error GoTo 0

' 检查依赖
If Not FSO.FolderExists(ProjectDir & "\node_modules") Then
    WshShell.Run "cmd /c cd /d """ & ProjectDir & """ && npm install && pause", 0, True
End If

' 启动服务（隐藏窗口）
WshShell.Run "cmd /c cd /d """ & ProjectDir & """ && npm run dev", 0, False

' 等待服务启动后打开浏览器
WScript.Sleep 4000
WshShell.Run "http://127.0.0.1:3001", 1, False

Set WshShell = Nothing
