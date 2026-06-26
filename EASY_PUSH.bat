@echo off
echo ============================================
echo MedSync AI Backend - Easy Push to GitHub
echo ============================================
echo.

REM Ask for GitHub username
set /p GITHUB_USER="Enter your GitHub username: "
echo.
echo Using GitHub username: %GITHUB_USER%
echo.

REM Ask if they want to create a new repo or use existing
echo Do you want to:
echo 1) Create a NEW repository in your account
echo 2) Push to an EXISTING repository
echo.
set /p REPO_CHOICE="Enter choice (1 or 2): "
echo.

if "%REPO_CHOICE%"=="1" (
    set /p REPO_NAME="Enter new repository name (e.g., medsync-ai-backend): "
    echo.
    echo ============================================
    echo ACTION REQUIRED:
    echo ============================================
    echo.
    echo 1. Go to: https://github.com/new
    echo 2. Repository name: %REPO_NAME%
    echo 3. Choose: Public or Private
    echo 4. DO NOT initialize with README
    echo 5. Click "Create repository"
    echo.
    echo Press any key after you've created the repository...
    pause > nul
    
    REM Update remote URL
    git remote set-url origin https://github.com/%GITHUB_USER%/%REPO_NAME%.git
    echo.
    echo Remote updated to: https://github.com/%GITHUB_USER%/%REPO_NAME%.git
) else (
    set /p REPO_NAME="Enter existing repository name: "
    git remote set-url origin https://github.com/%GITHUB_USER%/%REPO_NAME%.git
    echo.
    echo Remote updated to: https://github.com/%GITHUB_USER%/%REPO_NAME%.git
)

echo.
echo ============================================
echo AUTHENTICATION REQUIRED
echo ============================================
echo.
echo You'll need a Personal Access Token to push.
echo.
echo If you DON'T have a token yet:
echo 1. Open: https://github.com/settings/tokens
echo 2. Click "Generate new token (classic)"
echo 3. Name: "MedSync AI Push"
echo 4. Check: [x] repo (Full control)
echo 5. Click "Generate token"
echo 6. COPY the token (you won't see it again!)
echo.
echo Press any key to continue...
pause > nul

echo.
echo ============================================
echo PUSHING TO GITHUB
echo ============================================
echo.
echo When prompted:
echo   Username: %GITHUB_USER%
echo   Password: PASTE YOUR TOKEN (not your password!)
echo.
echo Ready to push? Press any key...
pause > nul

REM Try to push
git push -u origin feature/backend-agents-nasiko

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo SUCCESS! ✓
    echo ============================================
    echo.
    echo Your code is now on GitHub:
    echo https://github.com/%GITHUB_USER%/%REPO_NAME%
    echo.
    echo Branch: feature/backend-agents-nasiko
    echo Files: 37 files, 6,198+ lines
    echo.
    echo Next steps:
    echo 1. View on GitHub: https://github.com/%GITHUB_USER%/%REPO_NAME%
    echo 2. Create Pull Request to merge to main
    echo 3. Or switch to main: git checkout -b main
    echo.
) else (
    echo.
    echo ============================================
    echo PUSH FAILED
    echo ============================================
    echo.
    echo Common issues:
    echo 1. Token doesn't have 'repo' permissions
    echo 2. Repository doesn't exist
    echo 3. Incorrect username or token
    echo.
    echo Try again or see GIT_PUSH_INSTRUCTIONS.md
)

echo.
pause
