@echo off
rem Survival by Profession - dashboard duyet animation H3 (pipeline/h3/anim-dashboard.mjs).
rem Bam dup de mo. Dong cua so den nay = tat dashboard.
setlocal
set PORT=4330
set URL=http://localhost:%PORT%/
title Animation H3 - %URL%
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Cai Node.js ^(nodejs.org^) roi chay lai.
  pause
  exit /b 1
)

echo Dang mo dashboard animation: %URL%
echo Dong cua so nay de tat.
echo.
node pipeline\h3\anim-dashboard.mjs --port %PORT% --open
echo.
echo Dashboard da dung.
pause
