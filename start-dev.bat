@echo off
echo Starting QuietCircle Development Environment...

echo.
echo [1/3] Installing frontend dependencies...
cd startup-app
call npm install

echo.
echo [2/3] Installing backend dependencies...
cd backend
pip install -r requirements.txt

echo.
echo [3/3] Starting development servers...
echo.
echo Starting backend server on http://localhost:8000
echo Starting frontend server on http://localhost:3000
echo.
echo Press Ctrl+C to stop all servers
echo.

start "Backend Server" cmd /k "cd backend && uvicorn app.main:app --reload --port 8000"
timeout /t 3 /nobreak >nul
start "Frontend Server" cmd /k "cd startup-app && npm run dev"

echo.
echo ✅ Development environment started!
echo 🌐 Frontend: http://localhost:3000
echo 🔧 Backend: http://localhost:8000
echo 📚 API Docs: http://localhost:8000/docs
echo.
pause
