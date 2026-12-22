#!/usr/bin/env bash
# Render proyek ini di GitHub Actions / lokal: install Playwright + Chromium, lalu render.mjs
set -euo pipefail
cd "$(dirname "$0")"
if [ -f package-lock.json ]; then npm ci; else npm install; fi
if [ -n "${CHROMIUM_PATH:-}" ]; then
  echo "Pakai Chromium dari CHROMIUM_PATH=$CHROMIUM_PATH"
elif [ -n "${CI:-}" ]; then
  npx playwright install --with-deps chromium
else
  npx playwright install chromium
fi
node render.mjs
