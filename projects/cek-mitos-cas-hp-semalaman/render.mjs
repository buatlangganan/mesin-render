// Render Cek Mitos cas HP: canvas renderAt(t) -> PNG frames -> ffmpeg MP4.
// Mode: node render.mjs                 full render ke out/cek-mitos-cas-hp-semalaman.mp4
//       node render.mjs stills 2,6.8,.. qa   still QA di folder qa/
import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const OUT = path.join(DIR, 'out', 'cek-mitos-cas-hp-semalaman.mp4');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(DIR, 'index.html') + '?render');
  await page.waitForFunction(() => typeof window.renderAt === 'function', null, { timeout: 30000 });
  return page;
}
async function shot(page, t, file) {
  await page.evaluate(tt => window.renderAt(tt), t);
  await page.screenshot({ path: file, type: 'png' });
}
async function frame(page, t, file) {
  const data = await page.evaluate(tt => {
    window.renderAt(tt);
    return document.getElementById('c').toDataURL('image/jpeg', 0.94).split(',')[1];
  }, t);
  writeFileSync(file, Buffer.from(data, 'base64'));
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
      const f = path.join(dir, `still-${i + 1}-${times[i].toFixed(2)}s.png`);
      await shot(probe, times[i], f);
      console.log('still', f);
    }
  } else {
    const total = Math.ceil(DURATION * FPS);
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
        await frame(page, Math.min(i / FPS, DURATION), path.join(framesDir, String(i).padStart(5, '0') + '.jpg'));
        if (++done % 150 === 0) console.log(`frame ${done}/${total}`);
      }
    }));
    console.log(`frames selesai: ${total}`);
    await browser.close();

    // Audio: narator -25,7 LUFS dinaikkan 4,5 dB; musik -13,9 LUFS diturunkan 20,8 dB
    // => musik +-13,5 dB di bawah narator. Musik fade out 2,5 dtk terakhir.
    const ff = spawnSync('ffmpeg', ['-y',
      '-framerate', String(FPS), '-i', path.join(framesDir, '%05d.jpg'),
      '-i', path.join(DIR, 'voice.wav'),
      '-i', path.join(DIR, 'musik.m4a'),
      '-i', path.join(DIR, 'thump.wav'),
      '-filter_complex',
      `[1:a]volume=4.5dB,apad,atrim=0:${DURATION}[voice];` +
      `[2:a]apad,atrim=0:${DURATION},volume=-20.8dB,afade=t=out:st=${(DURATION - 2.5).toFixed(3)}:d=2.5[music];` +
      `[3:a]volume=-6dB,apad,atrim=0:${DURATION}[thump];` +
      `[voice][music][thump]amix=inputs=3:normalize=0,pan=stereo|c0=c0|c1=c0,alimiter=limit=0.95[aout]`,
      '-map', '0:v', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', '4500k', '-bufsize', '9M',
      '-pix_fmt', 'yuv420p', '-r', String(FPS), '-t', String(DURATION),
      '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT,
    ], { stdio: 'inherit' });
    if (ff.status !== 0) throw new Error('ffmpeg gagal: ' + ff.status);
    rmSync(framesDir, { recursive: true, force: true });
    console.log('MP4:', OUT);
  }
} finally {
  await browser.close().catch(() => {});
}
