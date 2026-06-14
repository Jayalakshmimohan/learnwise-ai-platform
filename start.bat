@echo off
REM ============================================================
REM  LearnWise AI - one-click local launcher
REM  Double-click this file to start a local server + open the
REM  site in your default browser. Tries Python first, then Node.
REM ============================================================
title LearnWise AI - Local Server
cd /d "%~dp0"
set PORT=5500

echo.
echo   LearnWise AI is starting at http://localhost:%PORT%
echo   (Close this window or press Ctrl+C to stop the server)
echo.

REM Open the browser shortly after the server boots
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%"

REM Try Python's built-in server first
python -m http.server %PORT% 2>nul
if %errorlevel%==0 goto :eof

REM Fall back to Node's "serve" if Python isn't available
echo Python not found - falling back to Node (npx serve)...
npx serve -l %PORT% .

:eof
