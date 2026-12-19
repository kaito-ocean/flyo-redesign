@echo off
rem Double-click to run the flyo site locally on Windows. Needs Node.js 22+ (https://nodejs.org).
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org, then double-click this file again.
  pause
  exit /b 1
)
if not exist node_modules call npm install
call npm start
