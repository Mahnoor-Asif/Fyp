@echo off
REM Start admin backend (port 5001) from the correct folder
cd /d "%~dp0admin-backend\apps\admin-backend"
node server.js
pause
