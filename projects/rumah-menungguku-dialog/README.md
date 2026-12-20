# Rumah yang Selalu Menungguku — Versi Narator + Dialog

Animasi 60 detik gaya versi sebelumnya (dunia 3D Remotion + Three.js,
karakter manusia Arga + Ibu, bukan sila/Roblox, bukan anime) dengan format
campuran: NARATOR (suara free Supertonic M4) membuka/menghubungkan tiap
scene dan menutup kesimpulan, ARGA (M1) dan IBU (F1) berdialog di momen
mereka. Tiga suara beda, giliran tidak tumpang tindih, mulut bergerak saat
bicara, caption per pembicara dengan bubble nama (NARATOR krem, ARGA gold,
IBU cyan). Aturan keras layar/subtitle/audio (2026-12-21): zona Y0-250 hanya kartu
judul, Y1340-1920 bersih; subtitle font 46 bold maks 2 baris lebar maks
880 bg hitam 60% radius 16, label pembicara tepat di atas box, tampil
1,5-4 dtk/baris, pusat box Y1188-1217; cross-dissolve 0,5 dtk pindah
waktu/lokasi; mulut per suku kata; dialog -16,08 LUFS TP -2,19 dBTP,
musik 12 dB di bawah dialog (+2,5 dB momen emosional), SFX -14 dB tepat
frame aksi, mix akhir -16,24 LUFS TP -1,75 dBTP.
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
