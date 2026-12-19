@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js belum terpasang. Install dari https://nodejs.org lalu jalankan lagi. & pause & exit /b 1)
if not exist node_modules\@remotion\cli (echo Memasang dependensi... & call npm install --no-audit --no-fund || (pause & exit /b 1))
if not exist out mkdir out
echo Me-render Kenapa Clash Of Clans Masih Hidup Terus kualitas penuh 1080x1920...
call npx remotion render src/index.ts KenapaClashOfClansMasihHidup out\Kenapa-Clash-Of-Clans-Masih-Hidup.mp4 --codec=h264 --crf=17
if errorlevel 1 (echo Render gagal. & pause & exit /b 1)
echo Selesai: out\Kenapa-Clash-Of-Clans-Masih-Hidup.mp4
pause
