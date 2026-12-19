@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Kusina Recipes
cd /d "%~dp0"

echo.
echo  ===============================================
echo    Kusina Recipes - one-click start (no XAMPP)
echo  ===============================================
echo.

rem ---- 1. Find PHP (PATH first, then the PHP that ships with XAMPP) --------
set "PHP=php"
where php >nul 2>nul
if errorlevel 1 (
    if exist "C:\xampp\php\php.exe" (
        set "PHP=C:\xampp\php\php.exe"
        echo [info] Using PHP from C:\xampp\php ^(Apache and MySQL are NOT needed^).
    ) else (
        echo [error] PHP 8.2 or newer was not found.
        echo         Install it from https://windows.php.net/download or with:  winget install PHP.PHP.8.3
        goto :fail
    )
)

"%PHP%" -r "exit(version_compare(PHP_VERSION, '8.2.0', '>=') ? 0 : 1);"
if errorlevel 1 (
    echo [error] PHP 8.2 or newer is required. You have:
    "%PHP%" -v
    goto :fail
)

rem ---- 2. SQLite support ----------------------------------------------------
"%PHP%" -r "exit(extension_loaded('pdo_sqlite') ? 0 : 1);"
if errorlevel 1 (
    echo [error] PHP's SQLite driver is turned off.
    for /f "delims=" %%i in ('"%PHP%" -r "echo php_ini_loaded_file();"') do set "PHPINI=%%i"
    echo         Open !PHPINI!
    echo         and remove the ";" at the start of these two lines:
    echo             extension=pdo_sqlite
    echo             extension=sqlite3
    echo         Save the file, then run start.bat again.
    goto :fail
)

rem ---- 3. Composer and Node --------------------------------------------------
where composer >nul 2>nul
if errorlevel 1 (
    echo [error] Composer was not found. Install it from https://getcomposer.org/download/
    goto :fail
)
where npm >nul 2>nul
if errorlevel 1 (
    echo [error] Node.js was not found. Install the LTS version from https://nodejs.org
    goto :fail
)

rem ---- 3b. Make sure Laravel can write its cache files -----------------------
rem Some Windows folders (OneDrive / Documents) make PHP think bootstrap\cache
rem is read-only. If so, keep Laravel's cache files in storage instead.
attrib -r "bootstrap\cache" >nul 2>nul
"%PHP%" -r "$f='bootstrap/cache/.write-test'; exit(@file_put_contents($f,'x')===1 && @unlink($f) ? 0 : 1);"
if errorlevel 1 (
    echo [info] bootstrap\cache is not writable here, using storage\framework\cache instead.
    set "APP_PACKAGES_CACHE=storage\framework\cache\packages.php"
    set "APP_SERVICES_CACHE=storage\framework\cache\services.php"
    set "APP_CONFIG_CACHE=storage\framework\cache\config.php"
    set "APP_ROUTES_CACHE=storage\framework\cache\routes.php"
    set "APP_EVENTS_CACHE=storage\framework\cache\events.php"
)

rem ---- 4. First-time setup ---------------------------------------------------
if not exist "vendor\autoload.php" (
    echo [1/5] Installing PHP packages...
    call composer install --no-interaction --prefer-dist
    if errorlevel 1 goto :fail
) else (
    echo [1/5] PHP packages already installed.
)

if not exist ".env" (
    echo [2/5] Creating .env from .env.example...
    copy /y ".env.example" ".env" >nul
    "%PHP%" artisan key:generate --ansi
) else (
    echo [2/5] .env already exists.
    findstr /b /c:"DB_CONNECTION=mysql" .env >nul && (
        echo [info] Your .env still uses MySQL ^(XAMPP^). Switching it to SQLite...
        copy /y ".env" ".env.xampp-backup" >nul
        powershell -NoProfile -ExecutionPolicy Bypass -Command "$l = Get-Content .env | ForEach-Object { if ($_ -match '^DB_') { '# ' + $_ } else { $_ } }; $l += 'DB_CONNECTION=sqlite'; [IO.File]::WriteAllLines((Join-Path (Get-Location) '.env'), [string[]]$l)"
        echo        Done. The old file was saved as .env.xampp-backup
    )
    findstr /b /c:"APP_NAME=Laravel" .env >nul && (
        powershell -NoProfile -ExecutionPolicy Bypass -Command "$l = Get-Content .env | ForEach-Object { if ($_ -eq 'APP_NAME=Laravel') { 'APP_NAME=\"Kusina Recipes\"' } else { $_ } }; [IO.File]::WriteAllLines((Join-Path (Get-Location) '.env'), [string[]]$l)"
    )
)

if not exist "database\database.sqlite" (
    type nul > "database\database.sqlite"
)

echo [3/5] Updating the database...
"%PHP%" artisan migrate --seed --force
if errorlevel 1 goto :fail

echo [4/5] Installing or updating JavaScript packages...
call npm install --no-audit --no-fund
if errorlevel 1 goto :fail

echo [5/5] Building the user interface...
call npm run build
if errorlevel 1 (
    echo.
    echo [info] The build failed. Your node_modules folder looks damaged; reinstalling it cleanly...
    call npm ci
    if errorlevel 1 goto :fail
    call npm run build
    if errorlevel 1 goto :fail
)

echo.
echo  Ready. Opening http://127.0.0.1:8000
echo  Demo login:  demo@kusina.test  /  Password123
echo  Press Ctrl+C in this window to stop the app.
echo.
start "" http://127.0.0.1:8000
"%PHP%" artisan serve --host=127.0.0.1 --port=8000
echo.
echo  The server stopped. If that was not you, read the message above.
pause
goto :eof

:fail
echo.
echo  Setup stopped. Fix the message above and run start.bat again.
pause
exit /b 1
