# Lahan Apple Terbakar!

Animasi berita claim-safe 30 detik tepat: sila reporter 2D (bukan anime) di
depan pagar properti sewaan Apple Forge 1, Cupertino — kebakaran luar ruangan
23 Juli 2026 sekitar 17.30, mobil pemadam Santa Clara County datang, petugas
menyemprot semak/pagar, insiden ditutup sekitar 45 menit, kerusakan terutama
pagar, klaim puntung rokok karyawan belum terkonfirmasi, tidak ada laporan
kerusakan gedung utama. Api hanya di semak/pagar; gedung ring generik jauh
statis dan aman; apel generik, bukan logo Apple resmi.
Renderer Remotion + three.js, spatially-aware, pure function-of-frame.
1080x1920, 30fps, 900 frame, narasi Indonesia 62 kata (free Supertonic M1),
musik/SFX -6 dB vs voice tanpa ducking.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`lahan-apple-terbakar`, composition `LahanAppleTerbakar`, chunks 8.
`package-lock.json` disertakan sesuai syarat coldframe.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/lahan-apple-terbakar/` untuk Mesin Render
biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Lahan-Apple-Terbakar.mp4`.
