@echo off
rem ============================================================
rem muse-cache.bat - cache download bersama untuk semua proyek render
rem Dipanggil otomatis oleh render.bat (sebelum dan sesudah render).
rem Jangan dihapus dari folder proyek.
rem
rem Cache bersama: %USERPROFILE%\MuseRenderCache
rem - node\remotion4\node_modules        (Remotion + React + Chrome Remotion)
rem - node\remotion4-plus\node_modules   (Remotion + captions/whisper-cpp)
rem - node\playwright-core\node_modules  (playwright-core saja)
rem - venv-faster-whisper                (Python faster-whisper dll)
rem - npm-cache, pip-cache, playwright-browsers
rem
rem Cara kerja:
rem 1. Cache sudah ada  -> folder proyek memakai cache itu (junction),
rem    render.bat asli melihat node_modules/.venv sudah ada, jadi
rem    langkah download/install dilewati.
rem 2. Cache kosong tapi folder proyek lama di sebelah / Downloads /
rem    Documents / Desktop punya download-an yang cocok -> disalin
rem    sekali ke cache, tanpa download.
rem 3. Dua-duanya tidak ada -> render pertama download sekali seperti
rem    biasa, lalu hasilnya disimpan ke cache untuk proyek berikutnya.
rem ============================================================
setlocal EnableDelayedExpansion
set "MODE=%~1"
set "HERE=%~dp0"
cd /d "%HERE%"
set "CACHE=%USERPROFILE%\MuseRenderCache"
if not exist "%CACHE%" mkdir "%CACHE%" >nul 2>nul

rem ---------- tentukan kebutuhan Node proyek ini ----------
set "NODE_KEY="
if exist "package.json" (
  findstr /c:"@remotion/captions" "package.json" >nul 2>nul
  if not errorlevel 1 set "NODE_KEY=remotion4-plus"
  if not defined NODE_KEY (
    findstr /c:"remotion" "package.json" >nul 2>nul
    if not errorlevel 1 set "NODE_KEY=remotion4"
  )
  if not defined NODE_KEY (
    findstr /c:"playwright-core" "package.json" >nul 2>nul
    if not errorlevel 1 set "NODE_KEY=playwright-core"
  )
)
if not defined NODE_KEY if exist "render-asli.bat" (
  findstr /c:"playwright-core" "render-asli.bat" >nul 2>nul && set "NODE_KEY=playwright-core"
)

rem ---------- tentukan kebutuhan Python proyek ini ----------
set "PY_KEY="
if exist "requirements.txt" (
  findstr /c:"faster-whisper" "requirements.txt" >nul 2>nul && set "PY_KEY=venv-faster-whisper"
)
if not defined PY_KEY if exist "render-asli.bat" (
  findstr /c:"faster-whisper" "render-asli.bat" >nul 2>nul && set "PY_KEY=venv-faster-whisper"
)

rem ---------- whisper.cpp (Green Smooth Bounce) ----------
set "WHISPER_KEY="
if exist "scripts\transcribe-whispercpp.mjs" set "WHISPER_KEY=whisper-cpp"

if /i "%MODE%"=="sebelum" goto :sebelum
if /i "%MODE%"=="sesudah" goto :sesudah
goto :eof

:sebelum
if defined NODE_KEY call :node_sebelum
if defined PY_KEY call :venv_sebelum
if defined WHISPER_KEY call :whisper_sebelum
goto :eof

:sesudah
if defined NODE_KEY call :node_sesudah
if defined PY_KEY call :venv_sesudah
if defined WHISPER_KEY call :whisper_sesudah
goto :eof

rem ============================================================
rem NODE: sebelum render
rem ============================================================
:node_sebelum
set "CACHE_NM=%CACHE%\node\%NODE_KEY%\node_modules"
if exist "node_modules" (
  call :cek_node "node_modules"
  if not errorlevel 1 goto :eof
  if exist "node_modules\.muse-cache-key" (
    rem junction ke cache yang isinya tidak cocok/rusak: lepas junction-nya saja
    rmdir "node_modules" >nul 2>nul
  ) else (
    echo [cache] node_modules di folder ini ada tapi belum lengkap, dibiarkan apa adanya.
    goto :eof
  )
)
call :cek_node "%CACHE_NM%"
if not errorlevel 1 (
  mklink /J "node_modules" "%CACHE_NM%" >nul
  if not errorlevel 1 echo [cache] Pakai download-an lama dari MuseRenderCache ^(%NODE_KEY%^), tidak download lagi.
  goto :eof
)
rem cache kosong: cari download-an di folder proyek sebelumnya
set "SRC="
call :cari_node ".."
if not defined SRC call :cari_node "%USERPROFILE%\Downloads"
if not defined SRC call :cari_node "%USERPROFILE%\Documents"
if not defined SRC call :cari_node "%USERPROFILE%\Desktop"
if not defined SRC (
  echo [cache] Belum ada download-an lama yang cocok. Render pertama ini download sekali, berikutnya tidak lagi.
  goto :eof
)
echo [cache] Ketemu download-an lama di: !SRC!
echo [cache] Menyalin ke MuseRenderCache sekali ini saja, tanpa download. Sabar sebentar...
if not exist "%CACHE%\node\%NODE_KEY%" mkdir "%CACHE%\node\%NODE_KEY%" >nul 2>nul
robocopy "!SRC!" "%CACHE_NM%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_node "%CACHE_NM%"
if errorlevel 1 (
  echo [cache] Salinan belum lengkap, render lanjut cara lama ^(download bila perlu^).
  goto :eof
)
echo %NODE_KEY%> "%CACHE_NM%\.muse-cache-key"
mklink /J "node_modules" "%CACHE_NM%" >nul
if not errorlevel 1 echo [cache] Beres. Proyek berikutnya tinggal pakai cache ini.
goto :eof

rem cari <induk>\*\node_modules dan <induk>\*\*\node_modules yang cocok
:cari_node
if not exist "%~1" goto :eof
for /d %%D in ("%~1\*") do (
  if not defined SRC (
    if /i not "%%~fD\"=="%HERE%" (
      call :cek_node "%%~fD\node_modules"
      if not errorlevel 1 set "SRC=%%~fD\node_modules"
    )
  )
)
for /d %%D in ("%~1\*") do (
  for /d %%E in ("%%~fD\*") do (
    if not defined SRC (
      if /i not "%%~fE\"=="%HERE%" (
        call :cek_node "%%~fE\node_modules"
        if not errorlevel 1 set "SRC=%%~fE\node_modules"
      )
    )
  )
)
goto :eof

rem errorlevel 0 bila node_modules di %~1 cocok dengan NODE_KEY
:cek_node
if "%NODE_KEY%"=="playwright-core" (
  if exist "%~1\playwright-core\package.json" exit /b 0
  exit /b 1
)
if not exist "%~1\remotion\package.json" exit /b 1
if not exist "%~1\@remotion\cli\package.json" exit /b 1
if not exist "%~1\react\package.json" exit /b 1
if "%NODE_KEY%"=="remotion4-plus" (
  if not exist "%~1\@remotion\captions\package.json" exit /b 1
)
exit /b 0

rem ============================================================
rem NODE: sesudah render, simpan download-an ke cache
rem ============================================================
:node_sesudah
set "CACHE_NM=%CACHE%\node\%NODE_KEY%\node_modules"
if not exist "node_modules" goto :eof
if exist "node_modules\.muse-cache-key" goto :eof
call :cek_node "node_modules"
if errorlevel 1 goto :eof
call :cek_node "%CACHE_NM%"
if not errorlevel 1 goto :eof
echo.
echo [cache] Menyimpan download-an proyek ini ke MuseRenderCache biar proyek berikutnya tidak download lagi...
if not exist "%CACHE%\node\%NODE_KEY%" mkdir "%CACHE%\node\%NODE_KEY%" >nul 2>nul
robocopy "node_modules" "%CACHE_NM%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_node "%CACHE_NM%"
if errorlevel 1 (
  echo [cache] Gagal menyalin ke cache, folder proyek dibiarkan apa adanya.
  goto :eof
)
echo %NODE_KEY%> "%CACHE_NM%\.muse-cache-key"
fsutil reparsepoint query "node_modules" >nul 2>nul
if not errorlevel 1 (
  rmdir "node_modules" >nul 2>nul
) else (
  rmdir /s /q "node_modules"
)
mklink /J "node_modules" "%CACHE_NM%" >nul
if not errorlevel 1 echo [cache] Tersimpan. Folder proyek ini sekarang memakai cache bersama.
goto :eof

rem ============================================================
rem PYTHON .venv: sebelum render
rem ============================================================
:venv_sebelum
set "CACHE_VENV=%CACHE%\%PY_KEY%"
if exist ".venv" goto :eof
call :cek_venv "%CACHE_VENV%"
if not errorlevel 1 (
  mklink /J ".venv" "%CACHE_VENV%" >nul
  if not errorlevel 1 echo [cache] Pakai Python env lama dari MuseRenderCache, tidak install lagi.
  goto :eof
)
set "SRC="
call :cari_venv ".."
if not defined SRC call :cari_venv "%USERPROFILE%\Downloads"
if not defined SRC call :cari_venv "%USERPROFILE%\Documents"
if not defined SRC call :cari_venv "%USERPROFILE%\Desktop"
if not defined SRC (
  echo [cache] Belum ada Python env lama yang cocok. Render pertama ini install sekali, berikutnya tidak lagi.
  goto :eof
)
echo [cache] Ketemu Python env lama di: !SRC!
echo [cache] Menyalin ke MuseRenderCache sekali ini saja, tanpa download. Sabar sebentar...
robocopy "!SRC!" "%CACHE_VENV%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_venv "%CACHE_VENV%"
if errorlevel 1 (
  echo [cache] Salinan belum lengkap, render lanjut cara lama ^(install bila perlu^).
  goto :eof
)
echo %PY_KEY%> "%CACHE_VENV%\.muse-cache-key"
mklink /J ".venv" "%CACHE_VENV%" >nul
if not errorlevel 1 echo [cache] Beres. Proyek berikutnya tinggal pakai cache ini.
goto :eof

:cari_venv
if not exist "%~1" goto :eof
for /d %%D in ("%~1\*") do (
  if not defined SRC (
    if /i not "%%~fD\"=="%HERE%" (
      call :cek_venv "%%~fD\.venv"
      if not errorlevel 1 set "SRC=%%~fD\.venv"
    )
  )
)
for /d %%D in ("%~1\*") do (
  for /d %%E in ("%%~fD\*") do (
    if not defined SRC (
      if /i not "%%~fE\"=="%HERE%" (
        call :cek_venv "%%~fE\.venv"
        if not errorlevel 1 set "SRC=%%~fE\.venv"
      )
    )
  )
)
goto :eof

rem errorlevel 0 bila .venv di %~1 berisi faster-whisper
:cek_venv
if not exist "%~1\Scripts\python.exe" exit /b 1
if not exist "%~1\Lib\site-packages\faster_whisper" exit /b 1
exit /b 0

rem ============================================================
rem PYTHON .venv: sesudah render, simpan ke cache
rem ============================================================
:venv_sesudah
set "CACHE_VENV=%CACHE%\%PY_KEY%"
if not exist ".venv" goto :eof
if exist ".venv\.muse-cache-key" goto :eof
call :cek_venv ".venv"
if errorlevel 1 goto :eof
call :cek_venv "%CACHE_VENV%"
if not errorlevel 1 goto :eof
echo.
echo [cache] Menyimpan Python env proyek ini ke MuseRenderCache biar proyek berikutnya tidak install lagi...
robocopy ".venv" "%CACHE_VENV%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_venv "%CACHE_VENV%"
if errorlevel 1 (
  echo [cache] Gagal menyalin ke cache, folder proyek dibiarkan apa adanya.
  goto :eof
)
echo %PY_KEY%> "%CACHE_VENV%\.muse-cache-key"
fsutil reparsepoint query ".venv" >nul 2>nul
if not errorlevel 1 (
  rmdir ".venv" >nul 2>nul
) else (
  rmdir /s /q ".venv"
)
mklink /J ".venv" "%CACHE_VENV%" >nul
if not errorlevel 1 echo [cache] Tersimpan. Folder proyek ini sekarang memakai cache bersama.
goto :eof

rem ============================================================
rem WHISPER.CPP + model: folder bersama, tidak download ulang
rem ============================================================
:whisper_sebelum
set "CACHE_W=%CACHE%\%WHISPER_KEY%"
if exist "whisper.cpp" goto :eof
call :cek_whisper "%CACHE_W%"
if not errorlevel 1 (
  mklink /J "whisper.cpp" "%CACHE_W%" >nul
  if not errorlevel 1 echo [cache] Pakai whisper.cpp + model lama dari MuseRenderCache, tidak download lagi.
  goto :eof
)
set "SRC="
call :cari_whisper ".."
if not defined SRC call :cari_whisper "%USERPROFILE%\Downloads"
if not defined SRC call :cari_whisper "%USERPROFILE%\Documents"
if not defined SRC call :cari_whisper "%USERPROFILE%\Desktop"
if not defined SRC goto :eof
echo [cache] Ketemu whisper.cpp lama di: !SRC!
echo [cache] Menyalin ke MuseRenderCache sekali ini saja, tanpa download...
robocopy "!SRC!" "%CACHE_W%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_whisper "%CACHE_W%"
if errorlevel 1 goto :eof
echo %WHISPER_KEY%> "%CACHE_W%\.muse-cache-key"
mklink /J "whisper.cpp" "%CACHE_W%" >nul
goto :eof

:cari_whisper
if not exist "%~1" goto :eof
for /d %%D in ("%~1\*") do (
  if not defined SRC (
    if /i not "%%~fD\"=="%HERE%" (
      call :cek_whisper "%%~fD\whisper.cpp"
      if not errorlevel 1 set "SRC=%%~fD\whisper.cpp"
    )
  )
)
goto :eof

:cek_whisper
if exist "%~1\ggml-*.bin" exit /b 0
exit /b 1

:whisper_sesudah
set "CACHE_W=%CACHE%\%WHISPER_KEY%"
if not exist "whisper.cpp" goto :eof
if exist "whisper.cpp\.muse-cache-key" goto :eof
call :cek_whisper "whisper.cpp"
if errorlevel 1 goto :eof
call :cek_whisper "%CACHE_W%"
if not errorlevel 1 goto :eof
echo.
echo [cache] Menyimpan whisper.cpp + model ke MuseRenderCache biar tidak download lagi...
robocopy "whisper.cpp" "%CACHE_W%" /E /MT:16 /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
call :cek_whisper "%CACHE_W%"
if errorlevel 1 goto :eof
echo %WHISPER_KEY%> "%CACHE_W%\.muse-cache-key"
fsutil reparsepoint query "whisper.cpp" >nul 2>nul
if not errorlevel 1 (
  rmdir "whisper.cpp" >nul 2>nul
) else (
  rmdir /s /q "whisper.cpp"
)
mklink /J "whisper.cpp" "%CACHE_W%" >nul
goto :eof
