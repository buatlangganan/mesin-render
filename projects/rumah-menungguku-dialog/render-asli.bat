@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js belum terpasang. Install dari https://nodejs.org lalu jalankan lagi. & pause & exit /b 1)
if not exist node_modules\@remotion\cli (echo Memasang dependensi... & call npm install --no-audit --no-fund || (pause & exit /b 1))
if not exist out mkdir out
echo Me-render Rumah yang Selalu Menungguku versi Narator dan Dialog kualitas penuh 1080x1920...
call npx remotion render src/index.ts RumahMenunggukuDialog out\Rumah-Yang-Selalu-Menungguku-Dialog.mp4 --codec=h264 --crf=17
if errorlevel 1 (echo Render gagal. & pause & exit /b 1)
echo Selesai: out\Rumah-Yang-Selalu-Menungguku-Dialog.mp4
pause
