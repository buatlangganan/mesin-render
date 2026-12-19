# Mesin Render GitHub + Web Sendiri

Commit proyek ke GitHub, GitHub yang me-render videonya, hasilnya
muncul di **web GitHub kamu sendiri** (GitHub Pages). Tidak render
di PC, tidak render di VM.

```
commit projects/<nama>/  ->  push  ->  GitHub Actions render
   ->  MP4 jadi GitHub Release  ->  web Pages deploy ulang
   ->  https://<username>.github.io/<nama-repo>/  (tonton + unduh)
```

## Sekali pasang

1. Buat repo baru di GitHub, namanya bebas, misalnya `mesin-render`.
   **Harus public** kalau akunmu GitHub Free: GitHub Pages di akun
   Free hanya untuk repo public. Konsekuensinya semua isi repo
   (kode, aset, voiceover yang di-commit) dan web-nya bisa dilihat
   siapa pun. Jangan commit API key/token di mana pun.
2. Upload semua isi folder ini ke repo itu, termasuk folder
   `.github` dan `site`, lalu commit ke branch `main`.
   Commit pertama ini langsung memicu render contoh dan deploy web.
3. Kalau deploy web pertama gagal karena Pages belum aktif, buka
   repo > **Settings > Pages > Build and deployment > Source:
   GitHub Actions**, lalu jalankan ulang workflow-nya dari tab
   **Actions**. (Workflow ini sudah mencoba mengaktifkan Pages
   otomatis; langkah manual ini cadangan saja.)
4. Web kamu hidup di `https://<username>.github.io/<nama-repo>/`.
   Kalau repo dinamai persis `<username>.github.io`, alamatnya
   jadi `https://<username>.github.io/` tanpa nama repo di belakang.

## Cara render berikutnya

Dua jalan, hasil akhirnya sama-sama muncul di web:

- **Commit lalu push:** ubah/tambah folder di `projects/<nama>/`,
  commit, push ke `main`. Proyek yang foldernya berubah di-render
  otomatis.
- **Manual dari web:** buka web kamu, pencet **Render sekarang di
  GitHub**, lalu **Run workflow** dan isi nama proyeknya. Tombol di
  web hanya membuka halaman Actions, karena menjalankan workflow
  butuh login GitHub dan token tidak boleh ditaruh di web public.

Setelah render selesai, MP4 diterbitkan sebagai **GitHub Release**
(web membaca daftar Release ini, jadi tidak ada MP4 yang di-commit
ke repo) dan juga disimpan sebagai artifact 7 hari sebagai cadangan.

## Menambah proyek render sendiri

Buat folder baru di `projects/<nama-proyek>/`, lalu pilih satu kontrak:

| Isi folder | Yang dijalankan mesin |
|---|---|
| `render.sh` | `bash render.sh` |
| `package.json` (ada script `render`) | `npm ci` lalu `npm run render` (untuk Remotion) |
| `render.py` (+ `requirements.txt` bila perlu) | `pip install -r requirements.txt` lalu `python render.py` |

Aturan hasil: MP4 akhir harus ada di `out/` root repo, atau di
`projects/<nama-proyek>/out/` (nanti disalin otomatis).
Kalau tidak ada MP4, workflow sengaja dibuat gagal supaya ketahuan.

Catatan: runner GitHub itu **Linux** tanpa GPU, jadi `render.bat`
dari zip render lokal tidak jalan di sini. Proyek Remotion/Python/
ffmpeg kita pada dasarnya lintas platform; yang disesuaikan biasanya
cuma perintah render-nya. Dependensi npm/pip/Playwright di-cache
antar-run (seperti MuseRenderCache di PC), jadi tidak download
ulang selama lockfile/requirements tidak berubah.

## Batas yang perlu diketahui

- Repo public: runner standar gratis tanpa batas menit, 4 vCPU /
  16 GB RAM. Itu sebabnya versi web ini public, bukan private
  seperti saran versi artifact saja sebelumnya.
- Web Pages maksimal 1 GB dan bandwidth lunak 100 GB/bulan; aman
  karena MP4 disimpan di Release, bukan di web. Satu file Release
  maksimal 2 GB.
- Satu job render dibatasi 3 jam di workflow ini (batas GitHub 6 jam).
- Disk runner sekitar 14 GB, jangan commit aset raksasa.
- Web dan Release bersifat public: siapa pun yang tahu alamatnya
  bisa menonton dan mengunduh videonya. Untuk video yang belum
  mau dipublikasikan, jangan render lewat repo ini dulu.
- Ini build artifact dari kode yang ada di repo ini. Pakai untuk
  proyek render kamu sendiri, bukan komputasi yang tidak
  berhubungan dengan repo.

## Struktur

```
.github/workflows/render.yml   <- commit/manual -> render -> Release -> deploy web
.github/workflows/pages.yml    <- perubahan site/ -> deploy web saja
render.sh                      <- dispatcher cara render proyek
site/index.html                <- web kamu (daftar video dari Release)
projects/contoh-5-detik/       <- contoh bukti mesin jalan (ffmpeg, 5 detik)
```
