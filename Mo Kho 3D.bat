@echo off
rem Survival by Profession - mo "Kho 3D": xem, xoay, thu khop va duyet moi model vat the 3D (pipeline/atlas/item-gallery.mjs).
rem Bam dup de mo. Dong cua so den nay = tat trang.
setlocal
set PORT=4321
set URL=http://localhost:%PORT%/
title Kho 3D - %URL%
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Cai Node.js ^(nodejs.org^) roi chay lai.
  pause
  exit /b 1
)

echo Dang mo Kho 3D: %URL%
echo Trang tu cap nhat khi Antigravity tao / sua model. Dong cua so nay de tat.
echo.
node pipeline\atlas\item-gallery.mjs --port %PORT% --open
echo.
echo Kho 3D da dung.
pause
