# Perbandingan Kode Rust vs Python? — Versi Dialog 2 Orang

Animasi dialog 45 detik: SILA (bela Python, suara free Supertonic M1) vs
KENZO (bela Rust, suara free Supertonic M4, hoodie hitam neon biru) duduk
berhadapan miring di studio coding malam, giliran bicara bolak-balik dengan
kamera OTS/ECU bergantian, mulut+gestur bicara, angguk saat mendengar,
papan skor VS naik per argumen sampai seri 4-4, analogi sepeda santai vs
mobil balap bersabuk pengaman, ending berdua "Sesuai kebutuhan saja, pakai
keduanya sekaligus!" + tos. Claim-safe, tanpa logo resmi, tanpa angka
benchmark spesifik. Caption per pembicara: sila gold, Kenzo cyan, berdua
hijau, bubble nama SILA/KENZO. Musik/SFX -6 dB vs voice tanpa ducking.
Stylized 3D environment + 2D editorial character, spatially-aware, pure
function-of-frame (Remotion + three.js). 1080x1920, 30fps, 1350 frame,
dialog Indonesia 86 kata.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`rust-vs-python-dialog`, composition `RustVsPythonDialog`, chunks 8,
output-name `Rust-Vs-Python-Dialog.mp4`.
`package-lock.json` disertakan sesuai syarat coldframe.
Catatan: push folder ini memicu workflow Mesin Render biasa — cancel run
itu lalu dispatch coldframe manual.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/rust-vs-python-dialog/` untuk Mesin Render
biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Rust-Vs-Python-Dialog.mp4`.
