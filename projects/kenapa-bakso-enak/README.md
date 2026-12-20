# Kenapa Bakso Enak?

Animasi 45 detik: sila 2D editorial (bukan anime) penasaran kenapa bakso
enak, masuk warung bakso senja->malam — kuah kaldu mengepul gurih, bakso
kenyal memantul, sambal pedas, bawang goreng wangi, seledri/jeruk segar,
tekstur mie-bakso-kuah, suasana warung hangat, suapan pertama mata berbinar,
lalu nambah satu lagi.
Stylized 3D environment + 2D editorial character: gerobak kayu berurat +
etalase kaca, panci logam mengepul, terpal kain, meja/kursi plastik, lampu
gantung, spanduk, gedung fasad jendela, kabel/tiang, pohon foreground;
material beda per jenis (kayu/kaca/logam/kain/beton/plastik), FG/MG/BG,
spatially-aware, pure function-of-frame (Remotion + three.js).
1080x1920, 30fps, 1350 frame, narasi Indonesia 82 kata (free Supertonic M1),
caption kata-sinkron gold, musik/SFX -6 dB vs voice tanpa ducking.

## Render via coldframe (paralel 8 mesin GitHub)

Workflow `coldframe` di repo mesin-render: isi project
`kenapa-bakso-enak`, composition `KenapaBaksoEnak`, chunks 8.
`package-lock.json` disertakan sesuai syarat coldframe.

## Render mesin biasa / sendiri

Commit folder ini ke `projects/kenapa-bakso-enak/` untuk Mesin Render
biasa, atau klik dua kali `render.bat` di Windows (cache bersama
MuseRenderCache, tidak download ulang).
Hasil: `out/Kenapa-Bakso-Enak.mp4`.
