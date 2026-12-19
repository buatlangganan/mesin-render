#!/usr/bin/env bash
# Mesin Render GitHub — dispatcher.
# Cara pakai: bash render.sh <nama-folder-di-projects>
#
# Kontrak proyek (pilih salah satu, urutan prioritas):
#   1. projects/<nama>/render.sh   -> dijalankan dengan bash
#   2. projects/<nama>/package.json -> npm ci/install, lalu npm run render
#   3. projects/<nama>/render.py   -> pip install -r requirements.txt (kalau ada), lalu python render.py
#
# Hasil akhir WAJIB berakhir sebagai file .mp4 di folder out/ di root repo.
# Proyek boleh menulis ke out/ sendiri; kalau MP4-nya ada di
# projects/<nama>/out/, dispatcher ini yang memindahkannya ke out/ root.
set -euo pipefail

PROJECT="${1:-}"
if [ -z "$PROJECT" ]; then
  echo "Pakai: bash render.sh <nama-folder-di-projects>" >&2
  exit 1
fi

# Nama proyek hanya boleh huruf, angka, titik, strip, underscore.
# Ini mencegah path traversal seperti ../.. dari input workflow.
case "$PROJECT" in
  *[!A-Za-z0-9._-]*|.*|*..*)
    echo "Nama proyek tidak valid: $PROJECT" >&2
    exit 1
    ;;
esac

ROOT="$(cd "$(dirname "$0")" && pwd)"
DIR="$ROOT/projects/$PROJECT"
if [ ! -d "$DIR" ]; then
  echo "Folder proyek tidak ditemukan: projects/$PROJECT" >&2
  echo "Proyek yang tersedia:" >&2
  ls -1 "$ROOT/projects" >&2 || true
  exit 1
fi

mkdir -p "$ROOT/out"
cd "$DIR"
echo "== Render proyek: $PROJECT =="
echo "Folder: $DIR"

if [ -f render.sh ]; then
  bash render.sh
elif [ -f package.json ]; then
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
  npm run render
elif [ -f render.py ]; then
  if [ -f requirements.txt ]; then
    python -m pip install --upgrade pip
    python -m pip install -r requirements.txt
  fi
  python render.py
else
  echo "Proyek $PROJECT tidak punya render.sh, package.json, atau render.py" >&2
  exit 1
fi

# Kumpulkan MP4 dari folder out/ proyek ke out/ root repo.
shopt -s nullglob
moved=0
for f in "$DIR"/out/*.mp4; do
  cp -f "$f" "$ROOT/out/"
  moved=1
done
[ "$moved" = "1" ] && echo "MP4 proyek disalin ke out/ root."

count=$(find "$ROOT/out" -maxdepth 1 -name '*.mp4' | wc -l)
if [ "$count" -eq 0 ]; then
  echo "Render selesai tapi tidak ada .mp4 di out/ — cek script proyekmu." >&2
  exit 1
fi

echo "== Selesai. Hasil di out/: =="
ls -lh "$ROOT/out"
