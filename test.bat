@echo off
title Kusina Recipes - tests
cd /d "%~dp0"
set "PHP=php"
where php >nul 2>nul || set "PHP=C:\xampp\php\php.exe"
if not exist "vendor\autoload.php" (
    echo Run start.bat once first so the packages are installed.
    pause
    exit /b 1
)
"%PHP%" -r "exit(is_writable('bootstrap/cache') ? 0 : 1);"
if errorlevel 1 (
    set "APP_PACKAGES_CACHE=%CD%\storage\framework\cache\packages.php"
    set "APP_SERVICES_CACHE=%CD%\storage\framework\cache\services.php"
)
"%PHP%" artisan test
echo.
pause
