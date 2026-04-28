@echo off
REM Quick Deploy Script for FairLens to GCP App Engine

echo ===================================
echo FairLens Deployment Script
echo ===================================

REM Check if gcloud is installed
gcloud --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Google Cloud SDK not found!
    echo Please install from: https://cloud.google.com/sdk/docs/install
    pause
    exit /b 1
)

REM Set project
gcloud config set project 420611190161

echo.
echo Step 1: Building frontend...
npm run build
if errorlevel 1 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Deploying to App Engine...
gcloud app deploy --quiet
if errorlevel 1 (
    echo ERROR: Deployment failed!
    pause
    exit /b 1
)

echo.
echo ===================================
echo Deployment Complete!
echo ===================================
echo.
echo Your app is live at:
gcloud app browse
echo.
echo To view logs:
echo   gcloud app logs tail -s default
echo.
pause
