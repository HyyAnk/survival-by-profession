@echo off
setlocal
cd /d "%~dp0"
if not defined SBP_SCRIPT_ROOM set "SBP_SCRIPT_ROOM=..\SBP Script Room"
set "SBP_REPO=%CD%"
node -e "fetch('http://127.0.0.1:4327/').then(async r=>process.exit((await r.text()).includes('sbp-script-room')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4327/"
  exit /b 0
)
node "%SBP_SCRIPT_ROOM%\tools\dashboard.mjs" --open
if errorlevel 1 pause
