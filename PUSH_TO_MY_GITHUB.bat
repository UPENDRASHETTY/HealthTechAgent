@echo off
echo ============================================
echo MedSync AI Backend - Push to GitHub
echo ============================================
echo.
echo Repository: https://github.com/UPENDRASHETTY/HealthTechAgent.git
echo Branch: feature/backend-agents-nasiko
echo Files: 37 files ready to push
echo.

echo ============================================
echo STEP 1: Get Your GitHub Token
echo ============================================
echo.
echo If you DON'T have a Personal Access Token:
echo.
echo 1. Open this link in browser:
echo    https://github.com/settings/tokens
echo.
echo 2. Click "Generate new token (classic)"
echo.
echo 3. Give it a name: "MedSync AI Backend"
echo.
echo 4. Select scopes - Check this box:
echo    [X] repo (Full control of private repositories)
echo.
echo 5. Scroll down and click "Generate token"
echo.
echo 6. COPY THE TOKEN (starts with ghp_...)
echo    You won't be able to see it again!
echo.
echo ============================================
echo Press any key when you have your token...
echo ============================================
pause > nul

echo.
echo ============================================
echo STEP 2: Pushing to GitHub
echo ============================================
echo.
echo When prompted for credentials:
echo   Username: UPENDRASHETTY
echo   Password: [PASTE YOUR TOKEN HERE]
echo.
echo NOTE: Paste your token as the password, NOT your GitHub password!
echo.
echo Press any key to start pushing...
pause > nul

echo.
echo Pushing to https://github.com/UPENDRASHETTY/HealthTechAgent.git ...
echo.

git push -u origin feature/backend-agents-nasiko

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo ✓ SUCCESS! Your code is on GitHub!
    echo ============================================
    echo.
    echo View your repository:
    echo https://github.com/UPENDRASHETTY/HealthTechAgent
    echo.
    echo View your branch:
    echo https://github.com/UPENDRASHETTY/HealthTechAgent/tree/feature/backend-agents-nasiko
    echo.
    echo What was pushed:
    echo - 37 files
    echo - 6,198+ lines of code
    echo - 3 AI Agents (Anonymization, Retrieval, Diet)
    echo - Nasiko Orchestration Framework
    echo - Complete REST API
    echo - 8 Google Cloud services integrated
    echo - Full documentation
    echo.
    echo ============================================
    echo NEXT STEPS:
    echo ============================================
    echo.
    echo Option 1: Create Pull Request
    echo   1. Go to: https://github.com/UPENDRASHETTY/HealthTechAgent
    echo   2. Click "Compare & pull request"
    echo   3. Merge to main branch
    echo.
    echo Option 2: Make this the main branch
    echo   git checkout -b main
    echo   git push -u origin main
    echo.
) else (
    echo.
    echo ============================================
    echo ✗ PUSH FAILED
    echo ============================================
    echo.
    echo Common reasons:
    echo.
    echo 1. Authentication failed:
    echo    - Make sure you used your TOKEN as password, not your GitHub password
    echo    - Token must have 'repo' permission
    echo.
    echo 2. Repository doesn't exist:
    echo    - Go to: https://github.com/UPENDRASHETTY/HealthTechAgent
    echo    - If it doesn't exist, create it first
    echo.
    echo 3. Network/connection issue:
    echo    - Check your internet connection
    echo    - Try again in a few moments
    echo.
    echo ============================================
    echo TRY AGAIN:
    echo ============================================
    echo.
    echo Run this script again: PUSH_TO_MY_GITHUB.bat
    echo Or get detailed help: GIT_PUSH_INSTRUCTIONS.md
    echo.
)

echo.
pause
