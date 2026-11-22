@echo off
rem Survival by Profession - mo dashboard (pipeline/dashboard.mjs) va trinh duyet.
rem Bam dup de mo. Dong cua so den nay = tat dashboard.
setlocal
set PORT=4317
set URL=http://localhost:%PORT%
title SBP Dashboard - %URL%
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Cai Node.js ^(nodejs.org^) roi chay lai.
  pause
  exit /b 1
)

rem Dashboard dang chay san (cua so khac) - chi mo trinh duyet
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo Dashboard dang chay san - mo %URL%
  start "" "%URL%"
  timeout /t 2 >nul
  exit /b 0
)

echo Dang mo dashboard: %URL%
echo Dong cua so nay de tat dashboard.
echo.
rem --open: server tu mo trinh duyet khi da san sang
node pipeline\dashboard.mjs --port %PORT% --open
echo.
echo Dashboard da dung.
pause
