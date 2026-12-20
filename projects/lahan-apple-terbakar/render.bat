@echo off
rem ============================================================
rem render.bat versi cache bersama: tidak download ulang.
rem 1. muse-cache.bat "sebelum" memasang download-an lama dari
rem    %USERPROFILE%\MuseRenderCache (atau folder proyek lama)
rem    ke folder ini, jadi langkah install di render-asli.bat
rem    otomatis dilewati.
rem 2. render-asli.bat jalan seperti biasa.
rem 3. muse-cache.bat "sesudah" menyimpan download-an baru ke
rem    cache bersama untuk proyek berikutnya.
rem ============================================================
setlocal
cd /d "%~dp0"
set "MUSE_CACHE=%USERPROFILE%\MuseRenderCache"
set "npm_config_cache=%MUSE_CACHE%\npm-cache"
set "PIP_CACHE_DIR=%MUSE_CACHE%\pip-cache"
set "PLAYWRIGHT_BROWSERS_PATH=%MUSE_CACHE%\playwright-browsers"
if exist "muse-cache.bat" call "muse-cache.bat" sebelum
call "render-asli.bat" %*
set "RC=%ERRORLEVEL%"
if exist "muse-cache.bat" call "muse-cache.bat" sesudah
exit /b %RC%
