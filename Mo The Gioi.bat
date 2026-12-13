@echo off
rem Survival by Profession - mo "Xem The Gioi": di bo / bay trong cac thanh pho 3D va ghim cho can sua (pipeline/atlas/world-view.mjs).
rem Bam dup de mo. Dong cua so den nay = tat trang.
setlocal
set PORT=4324
set URL=http://localhost:%PORT%/
title Xem The Gioi - %URL%
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Cai Node.js ^(nodejs.org^) roi chay lai.
  pause
  exit /b 1
)

if exist "channel\atlas\build\layout\BEL_downtown_w5.json" (
  node pipeline\atlas\downtown-build.mjs
  if errorlevel 1 echo [WARN] Khong dong bo duoc Bellhaven. Dang giu ban da dung gan nhat.
)
echo Dang mo Xem The Gioi: %URL%
echo Ghim review luu vao channel\atlas\review\. Dong cua so nay de tat.
echo.
node pipeline\atlas\world-view.mjs --port %PORT% --open
echo.
echo Xem The Gioi da dung.
pause
