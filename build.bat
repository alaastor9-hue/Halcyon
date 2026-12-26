@echo off
cd /d "%~dp0"
call npm install --save-dev --save-exact electron@latest electron-builder@latest || goto end
call npm install --save-exact electron-updater@latest || goto end
call npm run dist
:end
pause
