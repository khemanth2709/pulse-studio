@echo off
setlocal
set "PIDFILE=%TEMP%\pulse-studio-server.pid"
if not exist "%PIDFILE%" (
  echo No Pulse Studio server PID file found. Close the server window with CTRL+C.
  pause
  exit /b 0
)
set /p SERVERPID=<"%PIDFILE%"
taskkill /PID %SERVERPID% /T /F >nul 2>nul
 del "%PIDFILE%" >nul 2>nul
echo Pulse Studio local server stopped.
pause
endlocal
