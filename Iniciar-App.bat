@echo off
cd /d "%~dp0"
start "" "server\node_modules\electron\dist\electron.exe" "%~dp0server"
exit
