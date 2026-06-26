# MedSync AI Backend - Push to GitHub (PowerShell)

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "MedSync AI Backend - Push to GitHub" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Repository: https://github.com/UPENDRASHETTY/HealthTechAgent.git"
Write-Host "Branch: feature/backend-agents-nasiko"
Write-Host "Files: 37 files ready to push"
Write-Host ""

Write-Host "============================================" -ForegroundColor Yellow
Write-Host "STEP 1: Get Your GitHub Token" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "If you DON'T have a Personal Access Token:" -ForegroundColor White
Write-Host ""
Write-Host "1. Open this link:" -ForegroundColor Green
Write-Host "   https://github.com/settings/tokens" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Click 'Generate new token (classic)'" -ForegroundColor Green
Write-Host ""
Write-Host "3. Name: 'MedSync AI Backend'" -ForegroundColor Green
Write-Host ""
Write-Host "4. Check: [X] repo (Full control)" -ForegroundColor Green
Write-Host ""
Write-Host "5. Click 'Generate token'" -ForegroundColor Green
Write-Host ""
Write-Host "6. COPY THE TOKEN (starts with ghp_...)" -ForegroundColor Red
Write-Host ""

$continue = Read-Host "Press Enter when you have your token"

Write-Host ""
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "STEP 2: Pushing to GitHub" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "When prompted:" -ForegroundColor White
Write-Host "  Username: UPENDRASHETTY" -ForegroundColor Cyan
Write-Host "  Password: [PASTE YOUR TOKEN]" -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: Use TOKEN as password, not your GitHub password!" -ForegroundColor Red
Write-Host ""

$push = Read-Host "Ready to push? (Y/N)"

if ($push -eq "Y" -or $push -eq "y") {
    Write-Host ""
    Write-Host "Pushing to GitHub..." -ForegroundColor Green
    Write-Host ""
    
    git push -u origin feature/backend-agents-nasiko
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "============================================" -ForegroundColor Green
        Write-Host "✓ SUCCESS! Your code is on GitHub!" -ForegroundColor Green
        Write-Host "============================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "View your repository:" -ForegroundColor White
        Write-Host "https://github.com/UPENDRASHETTY/HealthTechAgent" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "View your branch:" -ForegroundColor White
        Write-Host "https://github.com/UPENDRASHETTY/HealthTechAgent/tree/feature/backend-agents-nasiko" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "What was pushed:" -ForegroundColor Yellow
        Write-Host "  ✓ 37 files" -ForegroundColor White
        Write-Host "  ✓ 6,198+ lines of code" -ForegroundColor White
        Write-Host "  ✓ 3 AI Agents (Anonymization, Retrieval, Diet)" -ForegroundColor White
        Write-Host "  ✓ Nasiko Orchestration Framework" -ForegroundColor White
        Write-Host "  ✓ Complete REST API" -ForegroundColor White
        Write-Host "  ✓ 8 Google Cloud services" -ForegroundColor White
        Write-Host "  ✓ Full documentation" -ForegroundColor White
        Write-Host ""
        Write-Host "============================================" -ForegroundColor Cyan
        Write-Host "NEXT STEPS:" -ForegroundColor Cyan
        Write-Host "============================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "Option 1: Create Pull Request" -ForegroundColor Yellow
        Write-Host "  Go to: https://github.com/UPENDRASHETTY/HealthTechAgent" -ForegroundColor White
        Write-Host "  Click 'Compare & pull request'" -ForegroundColor White
        Write-Host ""
        Write-Host "Option 2: Push to main branch" -ForegroundColor Yellow
        Write-Host "  git checkout -b main" -ForegroundColor White
        Write-Host "  git push -u origin main" -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "============================================" -ForegroundColor Red
        Write-Host "✗ PUSH FAILED" -ForegroundColor Red
        Write-Host "============================================" -ForegroundColor Red
        Write-Host ""
        Write-Host "Common issues:" -ForegroundColor Yellow
        Write-Host "  • Used GitHub password instead of token" -ForegroundColor White
        Write-Host "  • Token doesn't have 'repo' permission" -ForegroundColor White
        Write-Host "  • Repository doesn't exist yet" -ForegroundColor White
        Write-Host ""
        Write-Host "Try again: .\PUSH_TO_MY_GITHUB.ps1" -ForegroundColor Cyan
        Write-Host ""
    }
} else {
    Write-Host ""
    Write-Host "Push cancelled. Run this script again when ready." -ForegroundColor Yellow
    Write-Host ""
}

Read-Host "Press Enter to exit"
