@echo off
setlocal
cd /d "%~dp0"
python scripts\prepare.py %*
if errorlevel 1 goto fail
ml-service\.venv\Scripts\python.exe scripts\demo.py %*
if errorlevel 1 goto fail
exit /b 0
:fail
pause
exit /b 1
