# Rumah yang Selalu Menungguku — Versi Narator + Dialog

Animasi 60 detik gaya versi sebelumnya (dunia 3D Remotion + Three.js,
karakter manusia Arga + Ibu, bukan sila/Roblox, bukan anime) dengan format
campuran: NARATOR (suara free Supertonic M4) membuka/menghubungkan tiap
scene dan menutup kesimpulan, ARGA (M1) dan IBU (F1) berdialog di momen
mereka. Tiga suara beda, giliran tidak tumpang tindih, mulut bergerak saat
bicara, caption per pembicara dengan bubble nama (NARATOR krem, ARGA gold,
IBU cyan). Musik piano emosional + SFX -6,0 dB vs voice, tanpa ducking.
Stylized 3D environment + 2D editorial character, spatially-aware, pure
function-of-frame. 1080x1920, 30fps, 1800 frame, naskah 122 kata.
Scene gaya lama 55 dtk dipetakan piecewise ke 60 dtk di Video.tsx.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`rumah-menungguku-dialog`, composition `RumahMenunggukuDialog`, chunks 8,
output-name `Rumah-Yang-Selalu-Menungguku-Dialog.mp4`.
`package-lock.json` disertakan sesuai syarat coldframe.
Catatan: push folder ini memicu workflow Mesin Render biasa — cancel run
itu lalu dispatch coldframe manual.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/rumah-menungguku-dialog/` untuk Mesin Render
biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Rumah-Yang-Selalu-Menungguku-Dialog.mp4`.
