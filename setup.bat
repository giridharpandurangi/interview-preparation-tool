@echo off
echo === InterviewAI Setup ===
echo.

echo [1/4] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (echo ERROR: Backend install failed & exit /b 1)

echo.
echo [2/4] Copying backend .env...
if not exist .env (
  copy .env.example .env
  echo Created backend\.env - please fill in your API keys!
) else (
  echo backend\.env already exists, skipping.
)

echo.
echo [3/4] Installing frontend dependencies...
cd ..\frontend
call npm install
if %errorlevel% neq 0 (echo ERROR: Frontend install failed & exit /b 1)

echo.
echo [4/4] Done!
echo.
echo Next steps:
echo   1. Edit backend\.env — add GEMINI_API_KEY (required) and/or ANTHROPIC_API_KEY
echo   2. Create a PostgreSQL database named 'interview_prep'
echo   3. Run backend:  cd backend ^&^& npm run dev
echo   4. Run frontend: cd frontend ^&^& npm run dev
echo   5. Open http://localhost:3000
echo.
pause
