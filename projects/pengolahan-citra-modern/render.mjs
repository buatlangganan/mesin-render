// Render "Implementasi Sistem Pengolahan Citra Modern" (gayakuv2):
// canvas deterministik renderAt(t) -> frame JPEG -> ffmpeg MP4 + mix-master.wav.
// Mode: node render.mjs                 full render ke out/pengolahan-citra-modern.mp4
//       node render.mjs stills 2,6.8,.. qa   still QA di folder qa/
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const OUT = path.join(DIR, 'out', 'pengolahan-citra-modern.mp4');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('pageerror:', String(e)));
  await page.goto('file://' + path.join(DIR, 'index.html') + '?render');
  await page.waitForFunction(() => typeof window.renderAt === 'function', null, { timeout: 30000 });
  return page;
}

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--disable-accelerated-2d-canvas', '--disable-gpu-rasterization', '--no-sandbox'],
});
try {
  const probe = await openPage(browser);
  const DURATION = await probe.evaluate(() => window.DURATION);
  console.log('DURATION', DURATION);

  if (process.argv[2] === 'stills') {
    const times = process.argv[3].split(',').map(Number);
    const dir = path.join(DIR, process.argv[4] || 'qa');
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < times.length; i++) {
      const data = await probe.evaluate(tt => {
        window.renderAt(tt);
        return document.getElementById('cv').toDataURL('image/png').split(',')[1];
      }, times[i]);
      const f = path.join(dir, `still-${i + 1}-${times[i].toFixed(2)}s.png`);
      writeFileSync(f, Buffer.from(data, 'base64'));
      console.log('still', f);
    }
  } else {
    const total = Math.round(DURATION * FPS);
    const framesDir = path.join(DIR, 'frames');
    rmSync(framesDir, { recursive: true, force: true });
    mkdirSync(framesDir, { recursive: true });
    mkdirSync(path.join(DIR, 'out'), { recursive: true });
    const workers = Number(process.env.WORKERS || 4);
    const pages = [probe];
    for (let i = 1; i < workers; i++) pages.push(await openPage(browser));
    let next = 0, done = 0;
    await Promise.all(pages.map(async page => {
      while (true) {
        const i = next++;
        if (i >= total) break;
        const data = await page.evaluate(tt => {
          window.renderAt(tt);
          return document.getElementById('cv').toDataURL('image/jpeg', 0.94).split(',')[1];
        }, Math.min(i / FPS, DURATION));
        writeFileSync(path.join(framesDir, String(i).padStart(5, '0') + '.jpg'),
                      Buffer.from(data, 'base64'));
        if (++done % 150 === 0) console.log(`frame ${done}/${total}`);
      }
    }));
    console.log(`frames selesai: ${total}`);
    await browser.close();

    // Audio sudah dimastering: -16,00 LUFS, true peak -1,69 dBTP (mix-master.wav).
    const ff = spawnSync('ffmpeg', ['-y',
      '-framerate', String(FPS), '-i', path.join(framesDir, '%05d.jpg'),
      '-i', path.join(DIR, 'mix-master.wav'),
      '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      '-maxrate', '9000k', '-bufsize', '18M',
      '-pix_fmt', 'yuv420p', '-r', String(FPS), '-t', String(DURATION),
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT,
    ], { stdio: 'inherit' });
    if (ff.status !== 0) throw new Error('ffmpeg gagal: ' + ff.status);
    rmSync(framesDir, { recursive: true, force: true });
    console.log('MP4:', OUT);
  }
} finally {
  await browser.close().catch(() => {});
}
