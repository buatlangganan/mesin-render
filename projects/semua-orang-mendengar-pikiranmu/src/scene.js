// "Bagaimana Jika Semua Orang Bisa Mendengar Apa yang Sebenarnya Kamu
// Pikirkan?" — 50 dtk, 1500 frame. Master Prompt Cinematic: spatially-aware
// (gedung statis di fondasi, kendaraan ikut jalan roda berputar, karakter
// ground contact), sila 2D stylized BUKAN anime sebagai plane DI DALAM
// scene 3D kota pagi, bubble pikiran melayang dari kepala. Murni fungsi frame.
import * as THREE from './lib/three.module.js';
import * as P from './lib/paint.js';
import { clamp, lerp, ramp, idle, blinkAt } from './lib/motion.js';

const W = 1080, H = 1920;
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f, a, b) => smoother(ramp(f, a, b));
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9d6ec');
  scene.fog = new THREE.Fog('#c4e2f0', 11, 40);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.08, 120);

  const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 235, 235, 235, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 14) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sph = (r, s = 16) => new THREE.SphereGeometry(r, s, Math.max(10, s * 0.7 | 0));

  // ---------- pencahayaan: malam cyan -> sunrise oranye ----------
  const hemi = new THREE.HemisphereLight('#cfeaff', '#8a7a5f', 1.35); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#ffe3b3', 2.0);
  moon.position.set(-6, 10, 4); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 12, bottom: -4 });
  scene.add(moon); scene.add(moon.target);
  const neonLight = new THREE.PointLight('#ffd9a0', 10, 15, 1.7); neonLight.position.set(2.6, 3.2, 1.5); scene.add(neonLight);
  const warmLight = new THREE.PointLight('#ff9d4d', 0, 26, 1.4); warmLight.position.set(0, 6, -14); scene.add(warmLight);
  const sunBall = add(sph(1.5, 24), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0 }), 0, -2, -30);
  sunBall.castShadow = false;
  const moonBall = add(sph(0.8, 20), new THREE.MeshBasicMaterial({ color: '#dbeafe', transparent: true, opacity: 0.0 }), -5.5, 9.5, -26);
  moonBall.castShadow = false;

  // ---------- kota: jalan basah, gedung, neon ----------
  const roadMat = toon({ color: '#4a5568' });
  const road = add(box(7.4, 0.12, 60), roadMat, 0, -0.06, -12); road.castShadow = false;
  const walkMat = toon({ color: '#9db3a8' });
  [-4.6, 4.6].forEach((x) => { const s = add(box(2.2, 0.22, 60), walkMat, x, 0.05, -12); s.castShadow = false; });
  // garis jalan + refleksi neon di aspal basah (streak additive)
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(14, 0, 36, 256);
    const t = new THREE.CanvasTexture(c); return t;
  })();
  const streaks = [];
  const streak = (x, z, color, w = 0.5, len = 3.4, op = 0.4) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len),
      new THREE.MeshBasicMaterial({ map: streakTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; m.position.set(x, 0.02, z);
    scene.add(m); streaks.push(m); return m;
  };
  for (let i = 0; i < 14; i++) {
    const z = 6 - i * 3.2;
    const dash = add(box(0.14, 0.02, 1.3), new THREE.MeshBasicMaterial({ color: '#f7e8b0' }), 0, 0.015, z);
    dash.castShadow = false;
    streak(-2.9, z - 1.2, '#fff3d6', 0.42, 3.0, 0.10);
    streak(2.9, z - 2.4, '#ffe9c4', 0.42, 3.0, 0.10);
  }
  // tekstur gedung: jendela menyala
  const buildingTex = (seed, base, winCols) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d'); const rnd = P.rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 512);
    for (let y = 18; y < 490; y += 34) for (let x = 16; x < 230; x += 34) {
      const lit = rnd() > 0.78;
      g.fillStyle = lit ? winCols[(rnd() * winCols.length) | 0] : 'rgba(70,110,140,0.85)';
      g.globalAlpha = lit ? 0.55 + rnd() * 0.45 : 1;
      g.fillRect(x, y, 20, 24);
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1.6,1.6); return t;
  };
  const bTexes = [
    buildingTex(101, '#e8d9c0', ['#ffd98a', '#fff7e0']),
    buildingTex(202, '#c9d8e2', ['#fde68a', '#ffffff']),
    buildingTex(303, '#e5c9b8', ['#fef3c7', '#ffe9c4']),
  ];
  const buildings = [];
  const brng = P.rng(42);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 8 - Math.floor(i / 2) * 4.4 - brng() * 1.4;
    const hgt = 5.5 + brng() * 8.5, wid = 3.2 + brng() * 1.6;
    const x = side * (5.6 + wid / 2 + brng() * 0.8);
    const mat = new THREE.MeshBasicMaterial({ map: bTexes[i % 3] });
    const b = add(box(wid, hgt, 3.6), mat, x, hgt / 2, z);
    b.castShadow = false; buildings.push(b);
    // papan neon vertikal sebagian gedung
    if (i % 3 === 0) {
      const nc = ['#2a9d8f', '#e76f51', '#e9c46a'][i % 3];
      const sign = add(box(0.16, 1.9, 0.5), new THREE.MeshBasicMaterial({ color: nc }),
        side * 5.45, 2.6 + brng() * 1.6, z + 0.8);
      sign.castShadow = false;
      streak(side * 3.4, z + 0.8, nc, 0.55, 4.2, 0.08);
    }
    // antena + lampu merah kedip di atap jauh
    if (hgt > 10) {
      add(cyl(0.03, 0.03, 1.4, 6), toon({ color: '#334155' }), x, hgt + 0.7, z).castShadow = false;
      const bl = add(sph(0.09, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' }), x, hgt + 1.42, z);
      bl.castShadow = false; bl.userData.blink = i;
      buildings.push(bl);
    }
  }
  // gedung latar jauh (siluet + kabut)
  for (let i = 0; i < 10; i++) {
    const hgt = 9 + brng() * 10;
    const b = add(box(4.5, hgt, 4), new THREE.MeshBasicMaterial({ map: bTexes[i % 3], color: '#b9cfdd' }),
      -14 + i * 3.1, hgt / 2, -30 - brng() * 6);
    b.castShadow = false;
  }
  // tiang lampu jalan (foreground occlusion) + kerucut cahaya
  const lampPosts = [];
  const coneMat = new THREE.MeshBasicMaterial({ color: '#a5f3fc', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, z = 5.5 - i * 3.6;
    const g = new THREE.Group(); g.position.set(side * 3.55, 0, z); scene.add(g);
    add(cyl(0.05, 0.07, 3.4, 8), toon({ color: '#3d5a4c' }), 0, 1.7, 0, g);
    const bulb = add(sph(0.13, 12), new THREE.MeshBasicMaterial({ color: '#fff3d6' }), -side * 0.35, 3.42, 0, g);
    bulb.castShadow = false;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.3, 20, 1, true), coneMat);
    cone.position.set(-side * 0.35, 1.78, 0); g.add(cone);
    streak(side * 3.1, z, '#ffe9c4', 0.5, 3.6, 0.08);
    lampPosts.push(g);
  }
  // gedung sudut jalan (statis di fondasi, occlusion foreground)
  const roof = new THREE.Group(); roof.position.set(3.4, 0, -6.5); scene.add(roof);
  const roofB = add(box(4.6, 4.4, 4.2), new THREE.MeshBasicMaterial({ map: bTexes[0] }), 0, 2.2, 0, roof);
  roofB.castShadow = false;
  add(box(4.9, 0.22, 4.5), toon({ color: '#7d9b8a' }), 0, 4.5, 0, roof);
  add(box(4.9, 0.34, 0.3), toon({ color: '#5d7d6a' }), 0, 4.72, 2.1, roof); // ledge depan
  add(box(0.9, 0.7, 0.9), toon({ color: '#a8b8ad' }), -1.4, 4.95, -1.2, roof); // unit AC
  add(cyl(0.32, 0.32, 0.9, 12), toon({ color: '#334155' }), 1.5, 5.05, -1.4, roof); // tangki

  // mobil futuristik melintas
  const cars = [];
  const mkCar = (color, lane, speed, off) => {
    const g = new THREE.Group(); scene.add(g);
    const body = add(box(1.15, 0.34, 2.3), toon({ color }), 0, 0.42, 0, g);
    body.scale.set(1, 1, 1);
    add(box(0.95, 0.3, 1.15), toon({ color: '#274b63' }), 0, 0.72, -0.1, g);
    [-0.38, 0.38].forEach((x) => {
      const hl = add(sph(0.09, 10), new THREE.MeshBasicMaterial({ color: '#fef9c3' }), x, 0.42, 1.16, g);
      hl.castShadow = false;
      const tl = add(box(0.24, 0.07, 0.05), new THREE.MeshBasicMaterial({ color: '#ff3b30' }), x, 0.5, -1.16, g);
      tl.castShadow = false;
    });
    const wheels = [];
    [[-0.52, 0.72], [0.52, 0.72], [-0.52, -0.72], [0.52, -0.72]].forEach(([x, z]) => {
      const wh = add(cyl(0.21, 0.21, 0.14, 16), toon({ color: '#1c1d22' }), x, 0.21, z, g);
      wh.rotation.z = Math.PI / 2;
      const hub = add(cyl(0.09, 0.09, 0.16, 10), toon({ color: '#d9dee6' }), x, 0.21, z, g);
      hub.rotation.z = Math.PI / 2;
      wheels.push(wh, hub);
    });
    g.userData = { lane, speed, off, wheels };
    cars.push(g); return g;
  };
  mkCar('#2a6db0', -1.7, 0.16, 0); mkCar('#e76f51', 1.7, -0.13, 14);
  mkCar('#2a9d8f', -1.7, 0.11, 26); mkCar('#e9c46a', 1.7, -0.18, 34);

  // hujan (garis), membeku di scene 4
  const RAIN_N = 650;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = [];
  const rrng = P.rng(99);
  for (let i = 0; i < RAIN_N; i++)
    rainSeed.push({ x: -7 + rrng() * 14, y: rrng() * 11, z: 7 - rrng() * 30, sp: 6.5 + rrng() * 3 });
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo,
    new THREE.LineBasicMaterial({ color: '#fff7e0', transparent: true, opacity: 0.18 }));
  rain.frustumCulled = false; scene.add(rain);

  // kabut lembut: bidang transparan besar berlapis
  const fogPlanes = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.5),
      new THREE.MeshBasicMaterial({ color: '#eaf6fb', transparent: true, opacity: 0.05 + i * 0.012, depthWrite: false }));
    m.position.set(0, 2.4, -9 - i * 5); scene.add(m); fogPlanes.push(m);
  }

  // ---------- karakter 2D di dalam dunia 3D ----------
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.4, 28),
      new THREE.MeshBasicMaterial({ color: '#04070f', transparent: true, opacity: 0.5, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, w, h };
  };
  const sila = mkChar(1.06, 1.77);
  // 8 karakter tambahan dari list pertemanan sila, nama random fiktif
  // (KARAKTER-TAMBAHAN-TEMAN.md): Nadia, Arka, Rizky, Bima, Salsa, Kenzo, Galih, Fajar
  const CROWD_DEF = [
    { name: 'Nadia', coat: '#2a5d8f', inner: '#e8e8e8', pants: '#7a2a44', skin: '#f7f2e6', hair: '#c1442e', style: 'bun', x: -2.2, z: -3.5, dir: 1, sp: 0.55, sc: 1 },
    { name: 'Arka', coat: '#f2f2ee', inner: '#2a9d8f', pants: '#eef2ee', skin: '#f5e6d3', hair: '#1c1c26', style: 'shark', x: 2.3, z: -6.5, dir: -1, sp: 0.48, sc: 0.72 },
    { name: 'Rizky', coat: '#1d7a3a', inner: '#ffffff', pants: '#1c1d22', skin: '#c98d64', hair: '#3a2415', style: 'spiky', x: -2.6, z: -9.5, dir: 1, sp: 0.62, sc: 1.04 },
    { name: 'Bima', coat: '#1c2436', inner: '#2a6db0', pants: '#1d4030', skin: '#f7f2e6', hair: '#6b4630', style: 'castle', x: 2.0, z: -1.5, dir: -1, sp: 0.5, sc: 1 },
    { name: 'Salsa', coat: '#d98aa6', inner: '#d98aa6', pants: '#8fb8d8', skin: '#e8b58c', hair: '#1c1c26', style: 'beanie', x: -1.8, z: 2.5, dir: 1, sp: 0.44, sc: 0.96 },
    { name: 'Kenzo', coat: '#14161f', inner: '#22d3ee', pants: '#1c1d22', skin: '#e0b878', hair: '#14161f', style: 'fringe', x: 2.7, z: -12, dir: -1, sp: 0.58, sc: 1.02 },
    { name: 'Galih', coat: '#17181f', inner: '#f5f8f5', pants: '#17181f', skin: '#c98d64', hair: '#1c1c26', style: 'widebrim', x: -2.9, z: -6.8, dir: 1, sp: 0.4, sc: 1 },
    { name: 'Fajar', coat: '#23242b', inner: '#2a6db0', pants: '#1d4030', skin: '#f7f2e6', hair: '#a8763e', style: 'curtain', x: 2.5, z: 3.8, dir: -1, sp: 0.52, sc: 1 },
  ];
  const crowd = CROWD_DEF.map((d, i) => {
    const ch = mkChar(0.92 * d.sc, 1.54 * d.sc); ch.def = d; ch.seed = 30 + i * 7; return ch;
  });

  // bubble pikiran melayang dari kepala (teks jujur pendek, naik + memudar)
  const mkBubble = (w = 1.35) => {
    const c = document.createElement('canvas'); c.width = 760; c.height = 300;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 300 / 760),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.castShadow = false; scene.add(mesh);
    return { canvas: c, tex, mesh };
  };
  const bubSila = mkBubble(1.42);
  const bubCrowd = crowd.map(() => mkBubble(0.94));
  function drawBubble(bub, text, alpha, warmK = 0, pop = 0) {
    const g = bub.canvas.getContext('2d');
    g.clearRect(0, 0, 760, 300);
    if (alpha <= 0.01 || !text) { bub.tex.needsUpdate = true; bub.mesh.visible = false; return; }
    bub.mesh.visible = true;
    g.globalAlpha = alpha;
    const sc = 0.82 + pop * 0.18;
    g.save(); g.translate(380, 128); g.scale(sc, sc); g.translate(-380, -128);
    g.shadowColor = warmK > 0.3 ? 'rgba(255,170,60,0.9)' : 'rgba(60,90,120,0.45)';
    g.shadowBlur = warmK > 0.3 ? 42 : 18; g.shadowOffsetY = 8;
    g.beginPath(); g.roundRect(70, 26, 620, 168, 62);
    g.fillStyle = warmK > 0.3 ? '#fff6e0' : '#ffffff'; g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = warmK > 0.3 ? '#f2a541' : '#7fa8c4'; g.lineWidth = 7; g.stroke();
    // ekor gelembung pikiran: dua lingkaran kecil ke arah kepala
    [[330, 228, 30], [306, 272, 17]].forEach(([x, y, r]) => {
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.fillStyle = warmK > 0.3 ? '#fff6e0' : '#ffffff'; g.fill();
      g.strokeStyle = warmK > 0.3 ? '#f2a541' : '#7fa8c4'; g.lineWidth = 6; g.stroke();
    });
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 74; g.font = `800 ${size}px system-ui, sans-serif`;
    while (g.measureText(text).width > 560 && size > 34) { size -= 6; g.font = `800 ${size}px system-ui, sans-serif`; }
    g.fillStyle = '#274b63'; g.fillText(text, 380, 112);
    g.restore(); g.globalAlpha = 1;
    bub.tex.needsUpdate = true;
  }
  // teks pikiran sila per fase (bocor -> panik -> sadar -> jujur -> tulus)
  const SILA_THOUGHTS = [
    { a: 34, b: 176, text: 'pagi ini... beda?' },
    { a: 196, b: 262, text: 'ngantuk...' },
    { a: 262, b: 322, text: 'lapar banget' },
    { a: 322, b: 392, text: 'sebal. eh, kedengaran?!' },
    { a: 430, b: 610, text: 'jangan dengar aku!' },
    { a: 735, b: 975, text: 'ternyata semua sama' },
    { a: 1010, b: 1240, text: 'jujur, tapi baik' },
    { a: 1285, b: 1495, text: 'semoga harimu baik', warm: 1 },
  ];
  const CROWD_THOUGHTS = [
    ['jangan lihat aku', 'aku juga takut', 'semoga dia nggak dengar'],
    ['aku keren kan?', 'lapar...', 'mamaaa'],
    ['harus menang!', 'capek juga', 'tetap semangat'],
    ['aku baik-baik saja', 'sebenarnya nggak', 'tolong jangan tanya'],
    ['jangan nilai aku', 'aku berusaha kok', 'hampir sampai'],
    ['biasa aja...', 'jantungku kencang', 'santai, santai'],
    ['semua terkendali', 'tidak juga sih', 'tarik napas'],
    ['aku nggak apa-apa', 'bohong dikit', 'besok lebih baik'],
  ];

  // kata raksasa kinetic secukupnya
  const giantCanvas = document.createElement('canvas');
  giantCanvas.width = 1400; giantCanvas.height = 520;
  const giantTex = new THREE.CanvasTexture(giantCanvas); giantTex.colorSpace = THREE.SRGBColorSpace;
  const giant = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.15),
    new THREE.MeshBasicMaterial({ map: giantTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  giant.castShadow = false; scene.add(giant);
  function drawGiant(word, color, glow, alpha) {
    const g = giantCanvas.getContext('2d');
    g.clearRect(0, 0, 1400, 520);
    g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 320; g.font = `900 ${size}px system-ui, sans-serif`;
    while (g.measureText(word).width > 1300 && size > 60) { size -= 12; g.font = `900 ${size}px system-ui, sans-serif`; }
    g.shadowColor = glow; g.shadowBlur = 60;
    g.lineWidth = 15; g.strokeStyle = 'rgba(39,75,99,0.9)'; g.strokeText(word, 700, 260);
    g.fillStyle = color; g.fillText(word, 700, 260);
    g.shadowBlur = 0; g.globalAlpha = 1;
    giantTex.needsUpdate = true;
  }
  const GIANTS = [
    { word: 'PIKIRAN', a: 96, b: 200, color: '#ffffff', glow: '#7fb2d9', x: 0, y: 3.35, z: -3.8 },
    { word: 'BOCOR!', a: 262, b: 372, color: '#ffe1e1', glow: '#e76f51', x: 0.45, y: 3.3, z: -3.8 },
    { word: 'JUJUR', a: 1030, b: 1150, color: '#fff3d6', glow: '#f2a541', x: 0, y: 3.35, z: -3.8 },
  ];

  // partikel: digital (scene 3) + cahaya (scene 6)
  const mkParticles = (n, color, size) => {
    const arr = [];
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const geo = new THREE.OctahedronGeometry(size);
    const prng = P.rng(n * 13 + 7);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.userData = { a: prng() * Math.PI * 2, r: 0.4 + prng() * 2.2, h: prng() * 3.4, sp: 0.5 + prng() * 1.3, ph: prng() * 7 };
      m.visible = false; scene.add(m); arr.push(m);
    }
    return { arr, mat };
  };
  const digital = mkParticles(46, '#22d3ee', 0.03);
  const lightP = mkParticles(70, '#ffd9a0', 0.055);
  const freezeDrops = mkParticles(60, '#a5f3fc', 0.035);

  // ---------- gambar sila 2D stylized (bukan anime) ----------
  const INK = '#12241a';
  function drawSila(f, pose, warm) {
    const g = sila.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, 5);
    const walkPh = pose.walk || 0;               // 0 diam, >0 fase jalan
    const bob = (id.bob * 60) + (walkPh ? Math.abs(Math.sin(walkPh * Math.PI * 2)) * 12 : 0)
      + Math.sin(f * 0.045) * 3;                 // breathing
    const sit = pose.sit || 0;
    g.save();
    g.translate(300, 970 - bob * (1 - sit));
    g.rotate(((pose.tilt || 0) + id.tilt * 0.6) * Math.PI / 180 * 0.6);
    g.translate(-300, -970);
    const SKIN = '#5cc44a', SKIN_D = '#42a038', JERSEY = '#124d2e', JERSEY_D = '#0c3822';
    const limb = (x1, y1, x2, y2, w, col) => {
      g.lineCap = 'round';
      g.strokeStyle = INK; g.lineWidth = w + 13;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const rrect = (x, y, w, h, r, col, lw = 8) => {
      g.beginPath(); g.roundRect(x, y, w, h, r);
      g.fillStyle = col; g.fill();
      g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
    };
    const swing = walkPh ? Math.sin(walkPh * Math.PI * 2) : 0;
    // kaki jeans hitam + sneakers sol putih
    if (sit > 0.5) { // duduk di ledge: paha ke depan, betis menggantung
      limb(252, 640, 228, 748, 66, '#1c1d22'); limb(348, 640, 372, 748, 66, '#1c1d22');
      const sway = Math.sin(f * 0.05) * 10;
      limb(228, 748, 222 + sway, 898, 56, '#23242b'); limb(372, 748, 378 - sway, 898, 56, '#23242b');
      rrect(176 + sway, 892, 104, 44, 16, '#141419'); rrect(330 - sway, 892, 104, 44, 16, '#141419');
      g.fillStyle = '#f5f8f5'; g.fillRect(176 + sway, 922, 104, 13); g.fillRect(330 - sway, 922, 104, 13);
    } else {
      limb(256, 620, 244 + swing * 58, 866 - Math.max(0, swing) * 26, 68, '#1c1d22');
      limb(344, 620, 356 - swing * 58, 866 - Math.max(0, -swing) * 26, 68, '#1c1d22');
      g.fillStyle = 'rgba(150,160,175,0.35)';
      g.beginPath(); g.ellipse(252, 700, 26, 40, 0.2, 0, 7); g.fill();
      g.beginPath(); g.ellipse(350, 706, 24, 36, -0.2, 0, 7); g.fill();
      rrect(192 + swing * 58, 868 - Math.max(0, swing) * 26, 106, 46, 16, '#141419');
      rrect(302 - swing * 58, 868 - Math.max(0, -swing) * 26, 106, 46, 16, '#141419');
      g.fillStyle = '#f5f8f5';
      g.fillRect(192 + swing * 58, 900 - Math.max(0, swing) * 26, 106, 13);
      g.fillRect(302 - swing * 58, 900 - Math.max(0, -swing) * 26, 106, 13);
    }
    // lengan: bahu 206/394, 408
    const handAt = (side, kind) => {
      const s = side === 'L' ? -1 : 1, sx = 300 + s * 94;
      switch (kind) {
        case 'up': return [sx + s * 72, 250];
        case 'fear': return [300 + s * 108, 330];       // tangan terangkat waspada
        case 'chest': return [300 + s * 34, 500];       // tangan di dada
        case 'knee': return [300 + s * 96, 700];        // bertumpu lutut (duduk)
        case 'point': return [sx + s * 140, 400];
        case 'open': return [sx + s * 118, 540];        // terbuka menerima
        default: return [sx + s * 46 + (walkPh ? -s * swing * 44 : 0), 616];
      }
    };
    const arm = (side, kind) => {
      const s = side === 'L' ? -1 : 1;
      const [hx, hy] = handAt(side, kind);
      const ex = (300 + s * 94 + hx) / 2 + s * 26, ey = (408 + hy) / 2 + 16;
      limb(300 + s * 94, 408, ex, ey, 54, JERSEY);      // sleeve jersey
      // dua garis putih ujung lengan
      g.strokeStyle = '#f5f8f5'; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - s * 20, ey - 6); g.lineTo(ex + s * 8, ey + 16); g.stroke();
      limb(ex, ey, hx, hy, 44, SKIN);                    // lengan bawah hijau
      g.beginPath(); g.arc(hx, hy, 27, 0, 7); g.fillStyle = SKIN; g.fill();
      g.strokeStyle = INK; g.lineWidth = 7; g.stroke();  // tangan C blocky
      g.beginPath(); g.arc(hx + s * 12, hy - 4, 13, -0.6, 1.8); g.stroke();
    };
    arm('L', pose.L || 'hang');
    // torso jersey hijau hutan garis putih
    const hemSway = Math.sin(f * 0.06 + 1) * 4;
    g.beginPath();
    g.moveTo(214, 368); g.quadraticCurveTo(300, 338, 386, 368);
    g.quadraticCurveTo(402, 520, 394 + hemSway, 648);
    g.quadraticCurveTo(300, 672, 206 + hemSway, 648);
    g.quadraticCurveTo(198, 520, 214, 368); g.closePath();
    g.fillStyle = JERSEY; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    g.save(); g.clip();
    g.fillStyle = JERSEY_D; g.fillRect(344, 340, 70, 340);       // sisi gelap blok
    g.fillStyle = '#f5f8f5';
    g.fillRect(196, 452, 208, 15);                                // garis dada
    g.fillRect(196, 612 + hemSway * 0.4, 208, 15);                // garis hem
    g.beginPath(); g.arc(252, 416, 17, 0, 7); g.fill();           // emblem
    g.fillStyle = JERSEY; g.font = '900 24px system-ui'; g.textAlign = 'center';
    g.fillText('S', 252, 425);
    g.restore();
    g.beginPath(); g.moveTo(268, 356); g.quadraticCurveTo(300, 382, 332, 356);
    g.strokeStyle = '#f5f8f5'; g.lineWidth = 11; g.stroke();      // trim kerah
    arm('R', pose.R || 'hang');
    // kepala balok hijau + wajah smug side-eye / ekspresi
    g.save();
    g.translate(300, 222); g.rotate((id.headTilt + (pose.headTilt || 0)) * Math.PI / 180);
    rrect(-104, -104, 208, 216, 42, SKIN, 9);
    g.save(); g.beginPath(); g.roundRect(-104, -104, 208, 216, 42); g.clip();
    g.fillStyle = SKIN_D; g.fillRect(52, -104, 56, 216);          // sisi gelap
    g.fillStyle = 'rgba(255,243,214,0.28)'; g.fillRect(-104, -104, 34, 216); // rim cyan malam
    if (warm > 0) { g.fillStyle = `rgba(255,157,77,${0.34 * warm})`; g.fillRect(-104, -104, 208, 216); }
    g.restore();
    const expr = pose.expr || 'smug';
    const look = (pose.look ?? 0.7) * 13;
    const blink = blinkAt(f, 5);
    // alis gelap tebal
    g.strokeStyle = '#17351c'; g.lineWidth = 13; g.lineCap = 'round';
    const browY = expr === 'fear' ? -44 : expr === 'calm' ? -26 : -34;
    const browT = expr === 'fear' ? -9 : expr === 'smug' ? 7 : 2;
    g.beginPath(); g.moveTo(-70, browY - browT); g.lineTo(-22, browY + browT); g.stroke();
    g.beginPath(); g.moveTo(70, browY - browT); g.lineTo(22, browY + browT); g.stroke();
    // mata: smug setengah tertutup melirik / fear terbuka / calm lembut
    [-46, 46].forEach((dx) => {
      const ex = dx + look, ey = 2;
      if (blink > 0.6 || expr === 'calm' && blink > 0.2) {
        g.strokeStyle = INK; g.lineWidth = 9;
        g.beginPath(); g.moveTo(ex - 24, ey); g.quadraticCurveTo(ex, ey + 9, ex + 24, ey); g.stroke();
      } else {
        const open = expr === 'fear' ? 30 : expr === 'calm' ? 21 : 17;
        g.beginPath(); g.ellipse(ex, ey, 25, open, 0, 0, 7);
        g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
        g.beginPath(); g.arc(ex + look * 0.55, ey + (expr === 'smug' ? 3 : 0), expr === 'fear' ? 9 : 11, 0, 7);
        g.fillStyle = '#14240f'; g.fill();
        g.beginPath(); g.arc(ex + look * 0.55 - 4, ey - 5, 3.6, 0, 7);
        g.fillStyle = '#ffffff'; g.fill();
        if (expr === 'smug') { // kelopak setengah turun
          g.fillStyle = SKIN; g.fillRect(ex - 27, ey - open - 4, 54, open * 0.72);
          g.strokeStyle = INK; g.lineWidth = 8;
          g.beginPath(); g.moveTo(ex - 25, ey - open * 0.3); g.lineTo(ex + 25, ey - open * 0.42); g.stroke();
        }
      }
    });
    // garis pipi + mulut
    g.strokeStyle = 'rgba(20,50,24,0.55)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(-78, 44); g.quadraticCurveTo(-64, 58, -50, 56); g.stroke();
    g.strokeStyle = '#17351c'; g.lineWidth = 10;
    if (expr === 'fear') {
      g.beginPath(); g.ellipse(look * 0.5, 74, 15, 19, 0, 0, 7);
      g.fillStyle = '#17351c'; g.fill();
    } else if (expr === 'calm' || expr === 'smile') {
      g.beginPath(); g.arc(look * 0.5, 58, 30, Math.PI * 0.16, Math.PI * 0.84); g.stroke();
    } else { // smirk miring asimetris
      g.beginPath(); g.moveTo(-30 + look * 0.5, 76);
      g.quadraticCurveTo(6 + look * 0.5, 88, 40 + look * 0.5, 62); g.stroke();
    }
    // topi newsboy plaid mint (secondary motion: miring halus)
    g.save();
    g.translate(0, -96); g.rotate(Math.sin(f * 0.05) * 0.02 + (pose.capTilt || 0));
    g.beginPath();
    g.moveTo(-112, 16); g.quadraticCurveTo(-104, -64, 0, -72);
    g.quadraticCurveTo(104, -64, 112, 16); g.quadraticCurveTo(0, 38, -112, 16);
    g.closePath(); g.fillStyle = '#267a42'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(190,240,205,0.85)'; g.lineWidth = 9;
    for (let x = -96; x <= 96; x += 32) { g.beginPath(); g.moveTo(x, -76); g.lineTo(x + 14, 30); g.stroke(); }
    for (let y = -56; y <= 24; y += 26) { g.beginPath(); g.moveTo(-116, y); g.lineTo(116, y + 8); g.stroke(); }
    g.fillStyle = 'rgba(10,40,24,0.35)'; g.fillRect(48, -76, 70, 112);
    g.restore();
    g.beginPath(); g.ellipse(0, -70, 17, 10, 0, 0, 7); g.fillStyle = '#185c30'; g.fill(); // kancing
    rrect(-114, 8, 228, 30, 13, '#185c30', 8);                    // band dahi
    g.beginPath(); g.ellipse(38, 44, 88, 19, 0.05, 0, Math.PI);   // brim pendek gelap
    g.fillStyle = '#143c26'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
    g.restore();
    g.restore();
    // tint lighting matching keseluruhan badan
    if (warm > 0) {
      g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(0, 0, 600, 0);
      gr.addColorStop(0, `rgba(255,157,77,${0.20 * warm})`);
      gr.addColorStop(0.55, 'rgba(255,157,77,0)');
      gr.addColorStop(1, `rgba(20,30,70,${0.16 * (1 - warm)})`);
      g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
      g.globalCompositeOperation = 'source-over';
    } else {
      g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(0, 0, 600, 0);
      gr.addColorStop(0, 'rgba(255,227,179,0.16)');
      gr.addColorStop(0.5, 'rgba(120,90,50,0.05)');
      gr.addColorStop(1, 'rgba(70,60,40,0.14)');
      g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    sila.tex.needsUpdate = true;
  }

  // orang pendukung generik 2D biasa
  function drawPerson(ch, f, frozen) {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const d = ch.def;
    const ph = frozen ? ch.seed : f * 0.028 * d.sp * 2 + ch.seed;
    const swing = frozen ? 0 : Math.sin(ph * Math.PI);
    const bob = frozen ? 0 : Math.abs(Math.sin(ph * Math.PI)) * 10;
    g.save(); g.translate(300, 970 - bob); g.translate(-300, -970);
    const limb = (x1, y1, x2, y2, w, col) => {
      g.lineCap = 'round'; g.strokeStyle = '#0d1526'; g.lineWidth = w + 12;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    limb(258, 620, 246 + swing * 52, 868, 62, d.pants);
    limb(342, 620, 354 - swing * 52, 868, 62, d.pants);
    g.fillStyle = '#0f1626';
    g.beginPath(); g.roundRect(196 + swing * 52, 866, 100, 42, 15); g.fill();
    g.beginPath(); g.roundRect(304 - swing * 52, 866, 100, 42, 15); g.fill();
    limb(212, 410, 168 - swing * 40, 612, 50, d.coat);
    limb(388, 410, 432 + swing * 40, 612, 50, d.coat);
    g.beginPath();
    g.moveTo(214, 366); g.quadraticCurveTo(300, 336, 386, 366);
    g.quadraticCurveTo(400, 530, 392, 652); g.quadraticCurveTo(300, 676, 208, 652);
    g.quadraticCurveTo(200, 530, 214, 366); g.closePath();
    g.fillStyle = d.coat; g.fill(); g.strokeStyle = '#0d1526'; g.lineWidth = 10; g.stroke();
    g.fillStyle = d.inner; g.beginPath();
    g.moveTo(262, 372); g.lineTo(338, 372); g.lineTo(330, 640); g.lineTo(270, 640); g.closePath(); g.fill();
    if (d.style === 'fringe') { g.strokeStyle = '#22d3ee'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(232, 430); g.lineTo(240, 620); g.stroke();
      g.beginPath(); g.moveTo(368, 430); g.lineTo(360, 620); g.stroke(); }
    if (d.style === 'spiky') { g.fillStyle = '#ffffff'; g.font = '900 64px system-ui'; g.textAlign = 'center'; g.fillText('7', 300, 540); }
    g.beginPath(); g.roundRect(202, 118, 196, 210, 58);
    g.fillStyle = d.skin; g.fill(); g.stroke();
    g.beginPath(); g.roundRect(202, 104, 196, 96, 48);
    g.fillStyle = d.hair; g.fill(); g.stroke();
    // aksesoris khas tiap karakter teman
    if (d.style === 'bun') {
      g.beginPath(); g.arc(300, 96, 42, 0, 7); g.fillStyle = d.hair; g.fill(); g.stroke();
      g.fillRect(196, 150, 34, 190); g.fillRect(370, 150, 34, 190);
    } else if (d.style === 'shark') {
      g.beginPath(); g.roundRect(188, 78, 224, 110, 52); g.fillStyle = '#a8d8ea'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(300, 78); g.lineTo(340, 18); g.lineTo(372, 82); g.closePath();
      g.fillStyle = '#7fc4de'; g.fill(); g.stroke();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) { g.beginPath(); const tx = 222 + i * 32;
        g.moveTo(tx, 186); g.lineTo(tx + 14, 216); g.lineTo(tx + 28, 186); g.closePath(); g.fill(); }
      g.fillStyle = '#c23b4e'; g.fillRect(214, 180, 172, 10);
    } else if (d.style === 'spiky') {
      g.fillStyle = d.hair;
      for (let i = 0; i < 6; i++) { g.beginPath(); const tx = 216 + i * 30;
        g.moveTo(tx, 130); g.lineTo(tx + 16, 66 - (i % 2) * 18); g.lineTo(tx + 32, 130); g.closePath(); g.fill(); }
    } else if (d.style === 'castle') {
      g.fillStyle = '#8a94a6'; g.fillRect(238, 6, 124, 118);
      g.strokeStyle = '#0d1526'; g.lineWidth = 8; g.strokeRect(238, 6, 124, 118);
      [238, 282, 326].forEach((tx) => { g.fillStyle = '#8a94a6'; g.fillRect(tx, -26, 34, 36); g.strokeRect(tx, -26, 34, 36); });
      g.fillStyle = '#2a6db0'; g.beginPath();
      g.moveTo(300, -26); g.lineTo(300, -66); g.lineTo(344, -52); g.lineTo(300, -38); g.closePath(); g.fill();
      g.fillStyle = '#ffd98a'; g.fillRect(284, 44, 32, 44);
    } else if (d.style === 'beanie') {
      g.beginPath(); g.roundRect(196, 84, 208, 92, 44); g.fillStyle = '#c45a1e'; g.fill(); g.stroke();
      g.fillStyle = '#a84a16'; g.fillRect(196, 150, 208, 28);
      g.strokeStyle = '#e8a33d'; g.lineWidth = 9;
      [-44, 44].forEach((dx) => { g.beginPath(); g.arc(300 + dx, 248, 34, 0, 7); g.stroke(); });
      g.beginPath(); g.moveTo(266, 248); g.lineTo(334, 248); g.stroke();
      g.fillStyle = '#1c1c26'; g.fillRect(192, 190, 30, 130); g.fillRect(378, 190, 30, 130);
    } else if (d.style === 'fringe') {
      g.fillStyle = '#1e9fd8'; g.beginPath();
      g.moveTo(300, 108); g.lineTo(404, 130); g.lineTo(396, 300); g.lineTo(322, 196); g.closePath(); g.fill();
      g.strokeStyle = '#9aa4b5'; g.lineWidth = 16;
      g.beginPath(); g.arc(300, 216, 112, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = '#e8ecf2';
      g.beginPath(); g.roundRect(176, 208, 42, 74, 16); g.fill(); g.strokeStyle = '#0d1526'; g.lineWidth = 7; g.stroke();
      g.beginPath(); g.roundRect(382, 208, 42, 74, 16); g.fill(); g.stroke();
    } else if (d.style === 'widebrim') {
      g.beginPath(); g.ellipse(300, 148, 168, 34, 0, 0, 7); g.fillStyle = '#141419'; g.fill(); g.stroke();
      g.beginPath(); g.roundRect(224, 62, 152, 92, 26); g.fillStyle = '#1c1d22'; g.fill(); g.stroke();
      g.fillStyle = '#c23b4e'; g.fillRect(224, 126, 152, 24);
      g.strokeStyle = '#c9d2de'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(452, 160); g.lineTo(452, 268); g.stroke();
    } else if (d.style === 'curtain') {
      g.fillStyle = d.hair;
      g.fillRect(196, 130, 44, 180); g.fillRect(360, 130, 44, 180);
      g.beginPath(); g.moveTo(300, 104); g.quadraticCurveTo(240, 170, 238, 210);
      g.lineTo(300, 168); g.lineTo(362, 210); g.quadraticCurveTo(360, 170, 300, 104); g.fill();
    }
    const blink = blinkAt(frozen ? ch.seed * 3 : f, ch.seed);
    [-44, 44].forEach((dx) => {
      if (blink > 0.6) {
        g.strokeStyle = '#0d1526'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(300 + dx - 20, 248); g.lineTo(300 + dx + 20, 248); g.stroke();
      } else {
        g.beginPath(); g.ellipse(300 + dx, 248, 21, 24, 0, 0, 7);
        g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#0d1526'; g.lineWidth = 6; g.stroke();
        g.beginPath(); g.arc(300 + dx, 252, 9, 0, 7); g.fillStyle = '#14240f'; g.fill();
      }
    });
    g.strokeStyle = '#3a2a20'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(274, 304); g.quadraticCurveTo(300, 316, 326, 304); g.stroke();
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,227,179,0.14)'); gr.addColorStop(1, 'rgba(70,60,40,0.16)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    ch.tex.needsUpdate = true;
  }

  const faceCam = (mesh, amt = 1) => {
    const target = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
    mesh.rotation.y = target * amt;
  };

  // ---------- kamera sinematik per scene (durasi tidak sama rata) ----------
  // S1 hook 0-180 | S2 bocor 180-420 | S3 kacau 420-720 | S4 hening/sadar
  // 720-990 | S5 jujur 990-1260 | S6 tulus 1260-1500
  const KEYS = [
    { f: 0,    p: [0.5, 3.6, 13.5],  l: [0, 1.8, -6] },    // fly-through pagi
    { f: 90,   p: [0.2, 2.3, 7.4],   l: [0, 1.7, -3] },
    { f: 180,  p: [0.9, 2.1, 4.8],   l: [0.1, 2.0, -1.2] },// push-in bubble sila
    { f: 300,  p: [-2.7, 2.0, 4.9],  l: [-0.3, 1.6, -1] }, // tracking panik
    { f: 420,  p: [2.5, 2.2, 5.6],   l: [0.2, 1.7, -1.6] },// keramaian kacau
    { f: 570,  p: [1.2, 2.6, 4.0],   l: [0, 2.1, -1.2] },
    { f: 720,  p: [-3.2, 2.2, 2.2],  l: [0, 1.7, -1.2] },  // orbit hening
    { f: 860,  p: [-2.6, 2.7, -5.4], l: [0.2, 1.8, -1.2] },
    { f: 990,  p: [2.4, 2.4, 3.6],   l: [0.3, 1.8, -1.4] },// kembali frontal jujur
    { f: 1140, p: [1.4, 2.2, 4.6],   l: [0.2, 1.8, -1.4] },
    { f: 1260, p: [-0.8, 3.0, 7.6],  l: [0.2, 2.0, -2.4] },// pull-back hangat
    { f: 1500, p: [-2.0, 4.6, 12.5], l: [0.4, 2.4, -5] },
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smoother(clamp((f - a.f) / Math.max(1, b.f - a.f)));
    // guncangan halus saat keramaian kacau, berhenti saat hening
    const shake = seg(f, 440, 540) * (1 - seg(f, 690, 730));
    camera.position.set(
      lerp(a.p[0], b.p[0], t) + Math.sin(f * 0.9) * 0.03 * shake,
      lerp(a.p[1], b.p[1], t) + Math.cos(f * 1.13) * 0.026 * shake,
      lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
    camera.rotation.z += Math.sin(f * 0.011) * 0.003 * (1 - seg(f, 700, 760));
  }

  function renderFrame(f) {
    camAt(f);
    const t = f / 30;
    const hush = seg(f, 625, 665) * (1 - seg(f, 790, 850));  // keramaian melambat/hening
    const warm = seg(f, 1240, 1450);                          // cahaya hangat ending
    const chaos = seg(f, 420, 560) * (1 - seg(f, 640, 730));  // S3 makin ribut
    // langit pagi -> keemasan; kabut tipis pagi
    scene.background.copy(lerpC('#a9d6ec', '#ffd9a0', warm)).lerp(new THREE.Color('#7d94ad'), chaos * 0.35);
    scene.fog.color.copy(lerpC('#c4e2f0', '#f7c98b', warm));
    scene.fog.near = lerp(11, 14, warm); scene.fog.far = lerp(40, 52, warm);
    hemi.color.copy(lerpC('#cfeaff', '#ffd9a8', warm));
    hemi.intensity = lerp(1.35, 1.5, warm) - chaos * 0.15;
    moon.color.copy(lerpC('#ffe3b3', '#ffb347', warm));
    moon.intensity = lerp(2.0, 2.6, warm);
    moon.position.set(lerp(-6, 3, warm), lerp(10, 7, warm), lerp(4, -9, warm));
    neonLight.intensity = 10 + warm * 22;
    warmLight.intensity = warm * 60;
    sunBall.position.set(lerp(-7, 0, warm), lerp(6.5, 5.2, warm), -30);
    sunBall.material.opacity = 0.55 + warm * 0.4;
    moonBall.material.opacity = 0;
    coneMat.opacity = 0.015;
    rain.material.opacity = 0.16 * (1 - warm * 0.5);
    fogPlanes.forEach((m, i) => { m.material.opacity = (0.04 + i * 0.01) * (1 - warm * 0.4); });
    buildings.forEach((b) => {
      if (b.userData.blink !== undefined)
        b.material.color.set(Math.sin(f * 0.08 + b.userData.blink * 2.1) > 0.2 ? '#ff3b30' : '#8a4a44');
    });

    // serbuk pagi melayang pelan (bukan hujan)
    for (let i = 0; i < RAIN_N; i++) {
      const s = rainSeed[i];
      const y = 0.4 + ((s.y + t * 0.22 * s.sp * 0.3) % 6.5);
      const x = s.x + Math.sin(t * 0.5 + i) * 0.25;
      const o = i * 6;
      rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = s.z;
      rainPos[o + 3] = x + 0.03; rainPos[o + 4] = y + 0.07; rainPos[o + 5] = s.z;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // kendaraan ikut jalur jalan, roda berputar sesuai kecepatan,
    // melambat saat hening (akselerasi/deselerasi halus via faktor hush)
    const carT = t - hush * Math.max(0, t - 21) * 0.55;
    cars.forEach((car) => {
      const { lane, speed, off, wheels } = car.userData;
      const span = 46;
      const dist = off + carT * speed * 30 * 0.14;
      let z = ((dist % span) + span) % span;
      car.position.set(lane, 0.02, 9 - z);
      car.rotation.y = speed > 0 ? Math.PI : 0;
      const rot = dist / 0.21;               // sudut roda = jarak / jari-jari
      wheels.forEach((w) => { w.rotation.x = speed > 0 ? -rot : rot; });
    });

    // ---- sila: posisi & pose per scene (selalu ground contact) ----
    let pose, px, pz; const py = sila.h / 2;
    if (f < 180) {           // S1 jalan pagi, bubble pertama muncul
      const k = seg(f, 0, 180);
      px = lerp(-0.5, 0, k); pz = lerp(-6.5, -1.7, k);
      pose = { expr: f < 120 ? 'smug' : 'fear', L: 'hang', R: 'hang', look: 0.7, walk: f * 0.045 };
    } else if (f < 420) {    // S2 pikiran bocor: panik, menutup kepala
      const k = seg(f, 180, 420);
      px = lerp(0, 0.3, k); pz = lerp(-1.7, -1.2, k);
      pose = { expr: 'fear', L: 'fear', R: 'fear', look: -0.5, walk: f * 0.045,
        headTilt: -6, tilt: Math.sin(f * 0.22) * 1.4 };
    } else if (f < 720) {    // S3 berhenti di tengah keramaian kacau
      px = 0.3; pz = -1.2;
      pose = { expr: 'fear', L: 'chest', R: 'fear', look: Math.sin(f * 0.05) > 0 ? 0.8 : -0.8,
        headTilt: -4, tilt: Math.sin(f * 0.3) * 1.1 };
    } else if (f < 990) {    // S4 hening: sadar, tangan di dada, tenang
      px = 0.3; pz = -1.2;
      const calmK = seg(f, 760, 920);
      pose = { expr: calmK > 0.45 ? 'calm' : 'fear', L: 'chest', R: 'chest',
        look: lerp(-0.4, 0, calmK), headTilt: lerp(-4, -1, calmK) };
    } else if (f < 1260) {   // S5 jalan lagi, jujur tapi baik, melambai
      const k = seg(f, 990, 1260);
      px = lerp(0.3, 0.1, k); pz = lerp(-1.2, -1.5, k);
      pose = { expr: 'smile', L: 'hang', R: f < 1120 ? 'open' : 'hang', look: 0.3, walk: f * 0.045 };
    } else {                 // S6 berhenti, tangan terbuka, bubble tulus bercahaya
      px = 0.1; pz = -1.5;
      pose = { expr: 'smile', L: 'open', R: 'open', look: 0, headTilt: -2 };
    }
    drawSila(f, pose, warm);
    sila.mesh.position.set(px, py, pz);
    sila.blob.position.set(px, 0.03, pz);
    sila.blob.material.opacity = 0.42;
    faceCam(sila.mesh, 0.92);

    // bubble pikiran sila: pop masuk, melayang naik perlahan, memudar keluar
    let silaThought = null;
    for (const th of SILA_THOUGHTS) if (f >= th.a && f <= th.b) silaThought = th;
    if (silaThought) {
      const a = seg(f, silaThought.a, silaThought.a + 16) * (1 - seg(f, silaThought.b - 18, silaThought.b));
      const rise = seg(f, silaThought.a, silaThought.b) * 0.34;
      drawBubble(bubSila, silaThought.text, a, silaThought.warm ? warm : warm * 0.4,
        seg(f, silaThought.a, silaThought.a + 18));
      bubSila.mesh.position.set(px + 0.34, py + sila.h / 2 + 0.52 + rise + Math.sin(f * 0.06) * 0.035, pz);
      faceCam(bubSila.mesh);
    } else drawBubble(bubSila, null, 0);

    // keramaian + bubble mereka (melambat saat hening, teks berganti)
    crowd.forEach((ch, i) => {
      const d = ch.def;
      const walkT = t - hush * Math.max(0, t - 21) * 0.7;
      const span = 26;
      let z = d.z + walkT * d.sp * d.dir;
      z = ((z + 16) % span + span) % span - 16;
      drawPerson(ch, f, hush > 0.75);
      ch.mesh.visible = z <= 3.1; ch.blob.visible = z <= 3.1;
      ch.mesh.position.set(d.x, ch.h / 2, z);
      ch.blob.position.set(d.x, 0.03, z);
      ch.blob.material.opacity = 0.36;
      faceCam(ch.mesh, 0.9);
      // bubble muncul bergiliran, naik + memudar, isi pikiran jujur berganti
      const cycle = 210 + i * 23;
      const ph = ((f + i * 67) % cycle) / cycle;
      const idx = Math.floor((f + i * 67) / cycle) % 3;
      const a = seg(ph, 0.04, 0.16) * (1 - seg(ph, 0.78, 0.96))
        * seg(f, 46 + i * 14, 96 + i * 14) * (1 - hush * 0.35) * (z > 2.2 ? 0 : 1);
      drawBubble(bubCrowd[i], CROWD_THOUGHTS[i][idx], a * 0.95, warm * 0.7, seg(ph, 0.04, 0.2));
      bubCrowd[i].mesh.position.set(d.x + 0.3, ch.h + 0.42 + ph * 0.55, z);
      faceCam(bubCrowd[i].mesh);
    });

    // kata raksasa kinetic secukupnya
    let giantShown = false;
    for (const gw of GIANTS) {
      if (f >= gw.a && f <= gw.b) {
        const a = seg(f, gw.a, gw.a + 26) * (1 - seg(f, gw.b - 26, gw.b));
        drawGiant(gw.word, gw.color, gw.glow, a);
        giant.position.set(gw.x, gw.y, gw.z);
        giant.scale.setScalar(0.86 + seg(f, gw.a, gw.a + 34) * 0.2);
        faceCam(giant);
        giant.visible = a > 0.01; giantShown = true;
      }
    }
    if (!giantShown) giant.visible = false;

    // partikel bubble kecil saat kacau
    const digK = seg(f, 430, 540) * (1 - seg(f, 640, 720));
    digital.mat.opacity = digK * 0.55;
    digital.arr.forEach((m) => {
      m.visible = digK > 0.02;
      const u = m.userData, ang = u.a + f * 0.02 * u.sp;
      m.position.set(px + Math.cos(ang) * u.r, 0.4 + ((u.h + f * 0.012 * u.sp) % 3.2), pz + Math.sin(ang) * u.r * 0.7);
      m.rotation.set(f * 0.05 * u.sp, f * 0.07, 0);
    });
    freezeDrops.mat.opacity = 0;
    freezeDrops.arr.forEach((m) => { m.visible = false; });
    // partikel cahaya hangat ending: bubble tulus menyebar
    const lightK = seg(f, 1290, 1400);
    lightP.mat.opacity = lightK * 0.95;
    lightP.arr.forEach((m) => {
      m.visible = lightK > 0.02;
      const u = m.userData;
      const spread = seg(f, 1290, 1490);
      m.position.set(
        px + Math.cos(u.a) * u.r * (0.4 + spread * 3.2),
        py + 0.7 + ((u.h + (f - 1290) * 0.008 * u.sp) % 3.4) + spread * 1.1,
        pz + Math.sin(u.a) * u.r * (0.4 + spread * 2.0));
      m.scale.setScalar(0.8 + Math.sin(f * 0.08 + u.ph) * 0.4);
      m.rotation.y = f * 0.03 * u.sp;
    });

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
