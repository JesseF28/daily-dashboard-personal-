@echo off
setlocal
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 LTS, then run this launcher again.
  pause
  exit /b 1
)
node "%~dp0scripts\daily-life.mjs" %*
if errorlevel 1 pause
