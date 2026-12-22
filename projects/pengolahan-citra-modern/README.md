# Implementasi Sistem Pengolahan Citra Modern — gayakuv2

Video edukasi vertikal 84.643 detik, 1080×1920, 30fps, gaya **gayakuv2**
(contoh disetujui user 2026-12-22) tema edukasi, sila protagonis.
Preview Scene 01 disetujui user ("Pas, lanjut versi penuh render GitHub").

## Cara render
- GitHub mesin-render: folder ini di `projects/pengolahan-citra-modern/`,
  push memicu Actions -> MP4 jadi Release + web Pages.
- Lokal: `bash render.sh` (install Playwright+Chromium, lalu `node render.mjs`).
  Still QA: `node render.mjs stills 2.3,17.8,44.9 qa`.
- `index.html` satu file mandiri bisa diputar di browser dengan suara
  (animasi mengikuti jam audio, deterministik `window.renderAt(t)`).

## Storyboard + naskah + timing (dari durasi ucapan asli)
| Waktu (dtk) | Segmen | Visual | Narasi NARATOR |
|---|---|---|---|
| 0.00–4.60 | opening | Studio hangat: 550 pixel menyusun jadi gambar lanskap di easel, scan, sila menunjuk, kamera push-in ke sub-pixel RGB, judul kinetic zona atas | “Ribuan pixel, dibaca komputer jadi informasi.” |
| 4.60–8.01 | apa1 | Luar ruangan: rumah+pohon nyata, foto 'GAMBAR ASLI' melayang dengan braket deteksi | “Pengolahan citra mengolah gambar di komputer.” |
| 8.01–10.79 | apa2 | Close-up panel gambar membesar, sel pixel ditandai label R/G/B | “Kualitas naik, informasinya diambil.” |
| 10.79–13.41 | apa3 | Alur benda bergerak: INPUT -> cincin PROSES KOMPUTER -> OUTPUT DATA batang | “Gambar masuk, diproses, jadi data.” |
| 13.41–16.26 | tahap0 | Jalan batu 6 tahap (AMBIL..PUTUSKAN), sila berjalan di atasnya | “Ada enam tahap yang saling terhubung.” |
| 16.26–19.39 | acq1 | Kamera tripod menangkap rumah/pohon, kerucut + titik cahaya masuk lensa, flash | “Kamera menangkap cahaya dari objek nyata.” |
| 19.39–22.44 | acq2 | Makro lensa (pantulan rumah) -> panah cahaya -> grid sensor menyala jadi gambar | “Sensor mengubahnya menjadi data digital.” |
| 22.44–25.29 | pre | Panel gambar sama: noise+gelap tersapu scan menjadi bersih+terang | “Noise hilang, kontras dan warna naik.” |
| 25.29–28.34 | proc | Panel sama berubah jadi edge detection teal di latar gelap | “Filter mempertajam dan menonjolkan tepi.” |
| 28.34–31.19 | seg | Latar panel jadi abu, objek rumah/pohon tetap berwarna + garis putus-putus | “Objek dipisahkan dari latar belakang.” |
| 31.19–34.10 | feat | Titik fitur berdenyut di rumah/pohon/matahari pada panel | “Bentuk dan warna diekstrak jadi fitur.” |
| 34.10–37.37 | recog | Braket + label RUMAH/POHON/MATAHARI muncul bergantian di panel | “Sistem mengenali objek, lalu memberi label.” |
| 37.37–40.29 | output | Kartu keputusan TERDETEKSI/SIAP DIPAKAI dengan centang animasi | “Hasilnya membantu mengambil keputusan.” |
| 40.29–43.27 | impl0 | Lima panel mini bidang: kesehatan, keamanan, pabrik, jalan raya, pertanian | “Teknologi ini dipakai di banyak bidang.” |
| 43.27–46.61 | health | Panel X-ray dada: paru+rusuk, scan, lingkaran sorotan area analisis | “Citra medis disorot untuk membantu analisis.” |
| 46.61–49.17 | security | Jalan perumahan, CCTV tiang, kerucut pandang, kotak KENDARAAN + ORANG (sila berjalan) | “Kamera keamanan mendeteksi objek.” |
| 49.17–52.44 | factory | Conveyor botol bergerak, kamera inspeksi atas, botol retak berlabel CACAT | “Di pabrik, cacat produk ditemukan otomatis.” |
| 52.44–55.79 | transport | Jalan raya perspektif, marka bergerak terdeteksi, kotak kendaraan | “Computer vision membaca kendaraan dan marka.” |
| 55.79–58.91 | farm | Barisan tanaman + daun close-up bercak cokelat dilingkari merah | “Daun dianalisis dari gejala kerusakannya.” |
| 58.91–62.11 | ai | Panel gambar -> jaringan neural berdenyut, label machine/deep learning | “Kecerdasan buatan membuatnya makin cerdas.” |
| 62.11–65.03 | cnn | Empat lapisan GAMBAR->TEPI->OBJEK->FITUR, jendela filter 3x3 memindai | “CNN menyaring gambar lapis demi lapis.” |
| 65.03–67.80 | realtime | Mobil melaju terdeteksi seketika, jam + gelombang denyut REAL-TIME | “Analisisnya cepat, bahkan real-time.” |
| 67.80–71.43 | close1 | Montase panel implementasi muncul di studio, sila di tengah | “Dengan perkembangan teknologi kecerdasan buatan,” |
| 71.43–76.27 | close2 | Montase bertambah (pabrik/jalan), kamera mundur | “pengolahan citra modern bukan hanya meningkatkan kualitas gambar,” |
| 76.27–81.04 | close3 | Montase lengkap 6 panel, sila menunjuk | “tetapi juga membantu manusia memahami dunia melalui data visual.” |
| 81.04–84.64 | endcard | Kartu akhir: Pengolahan Citra: Mengubah Gambar Menjadi Informasi. (tanpa subtitle, ditahan 3,6 dtk) | — |

## Suara
- Narasi free TTS **Supertonic M1** Bahasa Indonesia per baris (bukan
  ElevenLabs/Gemini), timing scene mengikuti durasi ucapan terukur.
- Musik sintetis teknologi ringan (pad+arpeggio+denyut) diskala RMS-nya
  tepat **12,00 dB di bawah** RMS aktif narasi; SFX scan/shutter/pop/
  whoosh/chime di frame aksi.
- Master terukur ffmpeg loudnorm: **-16,00 LUFS integrated, true peak -2,29 dBTP** (headroom agar AAC MP4 tetap ≤-1,5 dBTP). Berkas: `voice.wav` (narasi), `musik.wav` (musik+SFX),
  `mix-master.wav` (campuran final yang dipakai render).

## Aset
Semua prosedural kode, tanpa aset eksternal: ruangan studio, easel,
gambar pixel lanskap (fungsi warna per sel yang sama dipakai sepanjang
pipeline: noisy/edge/segmentasi/fitur/recognition), rumah, pohon,
kamera, mobil, X-ray, CCTV, conveyor, daun, jaringan neural, tekstur
noise seeded. Rig sila + helper + subtitle + kartu judul diekstrak dari
contoh gayakuv2/preview yang disetujui, bukan digambar ulang.

## Aturan layar yang dijaga
Subtitle NARATOR pusat Y1210 (bawah maks Y1340), 46px bold maks 2 baris,
1,5–4 dtk/entri, ≤14 karakter/detik; Y0–250 hanya judul pembuka;
Y1340–1920 bersih objek penting; logika kedalaman/ruang per scene;
teks dalam frame utuh; kamera push-in/pull-back/pan per beat.
