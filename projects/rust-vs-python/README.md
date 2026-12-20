# Perbandingan Kode Rust vs Python?

Animasi 45 detik: sila 2D editorial (bukan anime) di studio coding malam
membandingkan Python vs Rust secara claim-safe — Python mudah dibaca dan
cepat ditulis, cocok AI/data/otomatisasi/skrip; Rust cepat dan aman memori,
borrow checker ketat, compile lebih lama, cocok sistem/game/performa.
Contoh kode dua panel (print hello vs fn main println) terketik di layar,
analogi Python sepeda santai vs Rust mobil balap bersabuk pengaman,
kesimpulan bukan siapa lebih hebat tapi sesuai kebutuhan, banyak tim
memakai keduanya. Tanpa logo resmi, tanpa angka benchmark spesifik.
Stylized 3D environment + 2D editorial character: meja kayu, dua monitor
panel kode Python biru-kuning vs Rust oranye, kursi gaming, rak buku,
lampu meja hangat, jendela kota malam fasad gedung, kabel, tanaman, papan
skor VS; material beda per jenis (kayu/kaca/logam/kain/plastik), FG/MG/BG,
spatially-aware, pure function-of-frame (Remotion + three.js).
1080x1920, 30fps, 1350 frame, narasi Indonesia 81 kata (free Supertonic M1),
caption kata-sinkron gold, musik/SFX -6 dB vs voice tanpa ducking.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`rust-vs-python`, composition `RustVsPython`, chunks 8,
output-name `Rust-Vs-Python.mp4`.
`package-lock.json` disertakan sesuai syarat coldframe.
Catatan: push folder ini memicu workflow Mesin Render biasa — cancel run
itu lalu dispatch coldframe manual.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/rust-vs-python/` untuk Mesin Render
biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Rust-Vs-Python.mp4`.
