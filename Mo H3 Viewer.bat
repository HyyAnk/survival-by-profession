@echo off
rem Survival by Profession - mo trang xem nhan vat 3D cua H3 (pipeline/h3/viewer.mjs) va trinh duyet.
rem Bam dup de mo. Dong cua so den nay = tat trang xem.
setlocal
set PORT=4318
set URL=http://localhost:%PORT%/viewer/
title H3 Viewer - %URL%
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Cai Node.js ^(nodejs.org^) roi chay lai.
  pause
  exit /b 1
)

echo Dang mo trang xem nhan vat 3D: %URL%
echo Dong cua so nay de tat.
echo.
node pipeline\h3\viewer.mjs --port %PORT% --open
echo.
echo Trang xem da dung.
pause
