@echo off
echo Starting QuietCircle Production Environment...

echo.
echo [1/2] Building Docker images...
docker-compose build

echo.
echo [2/2] Starting production services...
docker-compose up -d

echo.
echo ✅ Production environment started!
echo 🌐 Application: http://localhost
echo 🔧 API: http://localhost/api
echo 📚 API Docs: http://localhost/api/docs
echo.
echo To view logs: docker-compose logs -f
echo To stop: docker-compose down
echo.
pause
