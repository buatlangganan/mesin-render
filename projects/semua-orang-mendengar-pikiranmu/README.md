# Bagaimana Jika Semua Orang Bisa Mendengar Apa yang Sebenarnya Kamu Pikirkan?

Animasi cinematic storytelling 50 detik: sila (karakter 2D stylized, bukan
anime) di kota pagi 3D, bubble pikiran jujur melayang dari kepala setiap
orang, keramaian kacau, hening, lalu memilih jujur tapi baik dan bubble
tulus bercahaya hangat. Karakter tambahan dari list pertemanan sila (nama
random: Nadia, Arka, Rizky, Bima, Salsa, Kenzo, Galih, Fajar). Renderer
Remotion + three.js, spatially-aware, semua animasi pure function-of-frame.
1080x1920, 30fps, 1500 frame, narasi Indonesia 73 kata (free Supertonic M1).

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`semua-orang-mendengar-pikiranmu`, composition
`SemuaOrangMendengarPikiranmu`, chunks 8. `package-lock.json` disertakan
sesuai syarat coldframe.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/semua-orang-mendengar-pikiranmu/` untuk
Mesin Render biasa, atau klik dua kali `render.bat` di Windows (cache
bersama MuseRenderCache, tidak download ulang).
Hasil: `out/Semua-Orang-Mendengar-Pikiranmu.mp4`.
