@echo off
title AI Study Planner Launcher
echo ==========================================
echo    🚀 Starting AI Study Planner...
echo ==========================================

:: 1. Start Backend in a separate window (so you can see it running)
echo [+] Starting Backend Server...
start "Backend Server" cmd /k "cd /d %~dp0Backend\services && python app.py"

:: 2. Wait 3 seconds
timeout /t 3 /nobreak > nul

:: 3. Start Frontend in a separate window
echo [+] Starting Frontend (Vite)...
start "Frontend Dev" cmd /k "cd /d %~dp0Frontend && npm run dev"

:: 4. Wait 5 seconds for Vite setup
timeout /t 5 /nobreak > nul

:: 5. Open Web App
echo [+] Opening App in Browser...
start "" "http://localhost:5173"

echo ==========================================
echo    ✅ App Launchers Triggered!
echo    Check the other windows for logs.
echo ==========================================
pause
