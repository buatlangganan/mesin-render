# Rumah yang Selalu Menungguku

Animasi emosional 55 detik, karakter MANUSIA BIASA kartun 2D editorial
(bukan sila/Roblox, bukan anime): Arga (22, hoodie sage, ransel cokelat)
pamit merantau, bus meninggalkan kampung, kos malam lembur rindu, Ibu
(blus biru, rok batik, sanggul uban) menatap kursi kosong, hujan dan
telepon Ibu, lalu pulang senja berpelukan di teras.
Stylized 3D environment + 2D editorial character: rumah kampung
bervolume (teras bertiang, pintu kayu, jendela, atap genteng), jalan
kampung + bus roda berputar, kamar kos, dapur/meja makan, hujan
partikel, senja keemasan; material beda per jenis, FG/MG/BG,
spatially-aware, pure function-of-frame (Remotion + three.js).
1080x1920, 30fps, 1650 frame, narasi Indonesia 86 kata (free
Supertonic M1), caption kata-sinkron gold, musik piano + SFX -6 dB
vs voice tanpa ducking.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`rumah-yang-selalu-menungguku`, composition
`RumahYangSelaluMenungguku`, chunks 8, output-name
`Rumah-Yang-Selalu-Menungguku.mp4`.
`package-lock.json` disertakan sesuai syarat coldframe.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/rumah-yang-selalu-menungguku/` untuk
Mesin Render biasa, atau klik dua kali `render.bat` di Windows
(cache bersama MuseRenderCache, tidak download ulang).
Hasil: `out/Rumah-Yang-Selalu-Menungguku.mp4`.
