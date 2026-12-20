# Cek mitos: cas HP semalaman

Video vertikal 1080×1920, 30fps, 35,742 dtk. Gaya Cek Mitos (kartu KATANYA/FAKTANYA +
stempel MITOS/FAKTA), disalin dari `contoh.html` paket cek-mitos lalu ceritanya diganti.

- `index.html` — animasi canvas deterministik, `window.renderAt(t)` + `window.DURATION`.
  Buka biasa untuk preview berputar; `?render` untuk render frame-per-frame.
- `voice.wav` — narator Supertonic M1 (gratis), utuh dari detik 0.
- `musik.m4a` — musik latar paket, dimix ±13,5 dB di bawah narator, fade out di akhir.
- `thump.wav` — thump stempel + klik gate hasil sintesis.
- Render: `bash render.sh` (install Playwright + Chromium, capture 1073 frame,
  ffmpeg veryfast CRF21 maxrate 4500k) → `out/cek-mitos-cas-hp-semalaman.mp4`.
  Di mesin lokal tanpa download Chromium, set `CHROMIUM_PATH` ke binary Chromium yang ada.
- QA still: `node render.mjs stills 2,6.8,11.8,16.8,21.5,27,32.5 qa`
