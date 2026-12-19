#!/usr/bin/env bash
# Contoh proyek paling sederhana: video vertikal 5 detik pakai ffmpeg murni.
# Ini bukti mesinnya jalan. Proyek aslimu nanti menggantikan folder ini
# (Remotion, Python, atau ffmpeg) dengan kontrak yang sama:
# hasil .mp4 ditulis ke out/ di dalam folder proyek ini.
set -euo pipefail

mkdir -p out

ffmpeg -y \
  -f lavfi -i "gradients=s=1080x1920:r=30:d=5:c0=0x0B1026:c1=0x123B7A:c2=0x0E7C66:c3=0x0B1026:speed=0.02" \
  -f lavfi -i "sine=frequency=440:duration=5" \
  -filter_complex "[0:v]drawtext=text='MESIN RENDER GITHUB':fontcolor=white:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2-60,drawtext=text='contoh 5 detik - 1080x1920':fontcolor=white@0.85:fontsize=40:x=(w-text_w)/2:y=(h-text_h)/2+40[v]" \
  -map "[v]" -map 1:a \
  -c:v libx264 -pix_fmt yuv420p -crf 16 -preset medium \
  -c:a aac -b:a 192k -shortest \
  out/contoh-5-detik.mp4

echo "Contoh selesai: out/contoh-5-detik.mp4"
