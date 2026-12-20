# Bagaimana Jika Kamu Bisa Melihat Waktu yang Tersisa?

Animasi cinematic storytelling 55 detik: sila (karakter 2D stylized, bukan
anime) di kota futuristik 3D malam neon dengan countdown holografik di atas
kepala setiap orang, hujan membeku, lalu matahari terbit di rooftop.
Karakter tambahan dari list pertemanan sila (nama random: Nadia, Arka,
Rizky, Bima, Salsa, Kenzo, Galih, Fajar). Renderer Remotion + three.js,
semua animasi pure function-of-frame. 1080x1920, 30fps, 1650 frame,
narasi Indonesia 44 kata (free Supertonic M1).

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`melihat-waktu-yang-tersisa`, composition `MelihatWaktuYangTersisa`,
chunks 8. `package-lock.json` disertakan sesuai syarat coldframe.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/melihat-waktu-yang-tersisa/` untuk Mesin
Render biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Melihat-Waktu-Yang-Tersisa.mp4`.
