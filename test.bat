@echo off
setlocal
title Kusina Recipes - tests
cd /d "%~dp0"
set "PHP=php"
where php >nul 2>nul || set "PHP=C:\xampp\php\php.exe"
if not exist "vendor\autoload.php" (
    echo Run start.bat once first so the packages are installed.
    pause
    exit /b 1
)
"%PHP%" -r "$f='bootstrap/cache/.write-test'; exit(@file_put_contents($f,'x')===1 && @unlink($f) ? 0 : 1);"
if errorlevel 1 (
    set "APP_PACKAGES_CACHE=storage\framework\cache\packages.php"
    set "APP_SERVICES_CACHE=storage\framework\cache\services.php"
)
"%PHP%" artisan test
echo.
pause
