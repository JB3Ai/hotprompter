@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-stack.ps1" %*
set "launcherResult=%ERRORLEVEL%"
echo.
if not "%launcherResult%"=="0" echo Some services need attention. See the messages above.
pause
exit /b %launcherResult%
