# Tutorial Mesin Render GitHub + Web Sendiri

Alurnya cuma ini:

```
Upload file ke GitHub (commit)
        ↓
Komputer GitHub nyala dan me-render video
        ↓
Video muncul di web GitHub kamu sendiri
        ↓
Tonton / unduh MP4-nya dari web itu
```

PC kamu tidak ikut me-render. Kamu hanya upload file dan menunggu.

---

## Langkah 1 — Buat repo di GitHub

1. Buka [github.com](https://github.com) dan login.
2. Klik tombol **+** di kanan atas → **New repository**.
3. **Repository name** isi: `mesin-render`
4. Pilih **Public**.
   - Harus public kalau akunmu GitHub Free, supaya web-nya bisa hidup.
   - Artinya isi repo dan videonya bisa dilihat siapa pun yang tahu alamatnya.
   - Jangan upload API key / password / token apa pun.
5. **Jangan** centang "Add a README file" dan pilihan init lainnya.
   Biarkan kosong.
6. Klik **Create repository**.

## Langkah 2 — Siapkan file mesin render-nya

1. Download `mesin-render-github.zip`.
2. Klik kanan zip-nya → **Extract All** / ekstrak.
3. Buka folder hasil ekstrak. Isinya kira-kira begini:

   ```
   .github/
   projects/
   site/
   render.sh
   README.md
   TUTORIAL.md
   .gitignore
   ```

   Yang nanti di-upload adalah **isi folder ini**, bukan file zip-nya
   dan bukan folder luarnya.

## Langkah 3 — Upload ke GitHub (ini namanya commit)

1. Di halaman repo `mesin-render` yang masih kosong, klik link
   **uploading an existing file**.
   - Kalau repo sudah ada isinya: tombol **Add file → Upload files**.
2. Buka folder hasil ekstrak tadi, seleksi **semua isinya**
   (Ctrl+A), termasuk folder `.github`, lalu seret ke kotak upload
   di browser. Tunggu sampai semua file selesai ter-upload.
   - Penting: folder `.github` wajib ikut. Itu file perintah
     render-nya. Tanpa itu, GitHub tidak akan me-render apa pun.
3. Di bawah, kotak **Commit changes** boleh dibiarkan apa adanya.
4. Klik tombol hijau **Commit changes**.

Selesai. Upload ini langsung memicu render pertama (video contoh
5 detik) dan pembuatan web-nya. Kamu tidak perlu pencet apa-apa lagi.

## Langkah 4 — Lihat render-nya jalan

1. Di repo kamu, klik tab **Actions** di bagian atas.
2. Akan ada pekerjaan bernama **Mesin Render**.
   - 🟡 Kuning berputar = sedang me-render, tunggu saja.
   - 🟢 Centang hijau = selesai, berhasil.
   - 🔴 Silang merah = gagal. Klik pekerjaannya, screenshot
     bagian yang merah, kirim ke Muse untuk dibetulkan.
3. Render contoh biasanya selesai dalam beberapa menit.

## Langkah 5 — Nyalakan web-nya (sekali saja, kalau belum hidup)

Workflow-nya sudah mencoba menyalakan web otomatis. Kalau web-nya
belum bisa dibuka, nyalakan manual sekali:

1. Di repo, klik **Settings** → menu kiri **Pages**.
2. Di **Build and deployment → Source**, pilih **GitHub Actions**.
3. Kembali ke tab **Actions**, jalankan ulang pekerjaan terakhir
   (klik pekerjaannya → **Re-run all jobs**), atau commit perubahan
   kecil apa pun.

## Langkah 6 — Buka web kamu sendiri

Alamatnya:

```
https://<username-github-kamu>.github.io/mesin-render/
```

Contoh: username `ytutor` → `https://ytutor.github.io/mesin-render/`

Di web itu ada status render terakhir dan video hasil render.
Klik videonya untuk menonton, atau **Unduh MP4** untuk menyimpan.
Kalau baru pertama kali, web-nya kadang butuh 1–2 menit untuk hidup;
refresh saja.

---

## Render video kamu sendiri berikutnya

Ada dua cara, hasilnya sama-sama muncul di web:

**Cara A — commit proyek baru (otomatis render)**
Tambahkan folder proyek baru di `projects/<nama-proyek>/` di repo,
lalu commit. Proyek yang baru/berubah langsung di-render otomatis.

**Cara B — jalankan manual**
Di web kamu klik **Render sekarang di GitHub**, atau di repo buka
**Actions → Mesin Render → Run workflow**, isi nama proyeknya
(misalnya `contoh-5-detik`), lalu klik **Run workflow** hijau.
Tunggu centang hijau, refresh web kamu, videonya muncul.

## Kalau ada masalah

| Masalah | Cek ini |
|---|---|
| Tab Actions kosong, tidak ada render | Folder `.github` tidak ikut ter-upload. Ulangi Langkah 3 dan pastikan `.github` ikut. |
| Render merah / gagal | Klik pekerjaannya di tab Actions, screenshot log yang merah, kirim ke Muse. |
| Web 404 | Pages belum nyala. Ulangi Langkah 5, tunggu 1–2 menit, refresh. |
| Web hidup tapi video belum muncul | Pastikan Actions sudah centang hijau, lalu refresh web-nya. Video juga bisa dicek di menu **Releases** repo. |
| Upload ditolak / file hilang | Upload isi folder hasil ekstrak, bukan zip-nya. File sangat besar jangan di-commit. |

## Ingat

- Repo, web, dan video hasil render bersifat **public**.
- Runner GitHub itu Linux tanpa GPU: `render.bat` tidak jalan di
  sana, proyeknya memakai `render.sh` / `package.json` / `render.py`.
- Satu render dibatasi 3 jam di mesin ini.
