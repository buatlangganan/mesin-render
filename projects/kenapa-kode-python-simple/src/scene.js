// Dunia 3D kamar koding (three.js) + karakter 2D bean-head (canvas toon kit
// cartoon_short) sebagai kartu billboard. Seluruh state murni fungsi frame:
// renderFrame(f) deterministik, tanpa waktu nyata.
import * as THREE from './lib/three.module.js';
import * as T from './lib/toon.js';
import * as P from './lib/paint.js';
import { clamp, lerp, ramp, idle, blinkAt } from './lib/motion.js';

const W = 1080, H = 1920;
const INK = '#241726';
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const back = (t) => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const seg = (f, a, b) => smoother(ramp(f, a, b));

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f2dfc4');
  scene.fog = new THREE.Fog('#f2dfc4', 9, 26);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  // ---- material toon 2-step + tekstur lukis canvas (paint.js kit) ----
  const grad = (() => { const d = new Uint8Array([110, 110, 110, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    floor: texM(P.planks(11), 3, 3, '#e8c9a0'),
    wall: texM(P.plaster(21, 36), 2, 1.4, '#ffe9c9'),
    wallSide: texM(P.plaster(22, 200), 2, 1.4, '#cfe4e2'),
    wood: texM(P.beam(31, [36, 42, 38]), 1, 1),
    woodDark: toon({ color: '#6b4630' }),
    rug: texM(P.marble(41), 1, 1, '#d97b6c'),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), green: toon({ color: '#4d8a3a' }),
    leaf: toon({ color: '#5c9a44' }), leafDark: toon({ color: '#3f7030' }),
    pot: toon({ color: '#c26a45' }), dark: toon({ color: '#2b2f3a' }),
    white: toon({ color: '#f7f2e6' }), blue: toon({ color: '#4f7fb8' }),
    pink: toon({ color: '#e58bb1' }), purple: toon({ color: '#7a5aa8' }),
    glass: new THREE.MeshBasicMaterial({ color: '#bfe6f2' }),
    lampGlow: new THREE.MeshBasicMaterial({ color: '#ffe9a8' }),
  };

  const inkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, ink = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m);
    if (ink && geo.type === 'BoxGeometry') {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), inkLine); m.add(e);
    }
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 18) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sph = (r, s = 20) => new THREE.SphereGeometry(r, s, Math.max(10, s * 0.7 | 0));

  // ---- cahaya per beat ----
  const hemi = new THREE.HemisphereLight('#fff4e0', '#8a6a52', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe3b3', 2.4);
  sun.position.set(-4, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -2;
  scene.add(sun); scene.add(sun.target);
  const lampLight = new THREE.PointLight('#ffd98a', 0, 7, 1.6);
  lampLight.position.set(2.35, 2.15, -1.15); scene.add(lampLight);

  // ---- ruangan ----
  const floor = add(box(9, 0.2, 9), M.floor, 0, -0.1, 0.4); floor.castShadow = false;
  add(box(9, 5.4, 0.2), M.wall, 0, 2.7, -3.3).castShadow = false;
  add(box(0.2, 5.4, 9), M.wallSide, -3.6, 2.7, 0.4).castShadow = false;
  add(box(0.2, 5.4, 9), M.wallSide, 3.6, 2.7, 0.4).castShadow = false;
  const rug = add(cyl(1.55, 1.55, 0.035, 36), M.rug, -0.35, 0.02, -0.35, scene, false);
  rug.scale.z = 0.78;

  // jendela kiri + cahaya + tanaman di ambang
  const win = new THREE.Group(); win.position.set(-2.45, 2.75, -3.16); scene.add(win);
  add(box(1.5, 1.9, 0.1), M.woodDark, 0, 0, 0, win);
  add(box(1.3, 1.7, 0.06), M.glass, 0, 0, 0.04, win, false);
  add(box(0.07, 1.7, 0.08), M.woodDark, 0, 0, 0.06, win, false);
  add(box(1.3, 0.07, 0.08), M.woodDark, 0, 0.1, 0.06, win, false);
  const sunBall = add(sph(0.22), M.lampGlow, -0.34, 0.45, 0.05, win, false); sunBall.castShadow = false;
  add(sph(0.3), M.white, 0.3, -0.45, 0.05, win, false).scale.set(1.5, 0.55, 0.4);
  add(box(1.7, 0.09, 0.3), M.wood, 0, -1.0, 0.12, win);
  const plant = (x, y, z, s = 1, parent = scene) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
    add(cyl(0.17, 0.13, 0.3), M.pot, 0, 0.15, 0, g);
    add(cyl(0.03, 0.045, 0.42), M.woodDark, 0, 0.48, 0, g, false);
    const blobs = [[0, 0.85, 0, 0.34], [-0.26, 0.68, 0.06, 0.24], [0.26, 0.7, -0.04, 0.25], [0.05, 1.08, 0.02, 0.24]];
    blobs.forEach(([bx, by, bz, r], i) => add(sph(r), i % 2 ? M.leafDark : M.leaf, bx, by, bz, g, false));
    return g;
  };
  plant(-2.95, 0, -1.7, 1.25);
  plant(-2.15, 1.78, -3.0, 0.55);
  const swayPlant = plant(2.95, 0, -2.55, 1.05);

  // rak buku kanan
  const shelf = new THREE.Group(); shelf.position.set(2.85, 0, -3.0); scene.add(shelf);
  add(box(0.09, 2.5, 0.42), M.wood, -0.55, 1.25, 0, shelf);
  add(box(0.09, 2.5, 0.42), M.wood, 0.55, 1.25, 0, shelf);
  const bookCols = [M.red, M.teal, M.yellow, M.blue, M.pink, M.green, M.purple];
  const brng = P.rng(77);
  for (let lvl = 0; lvl < 4; lvl++) {
    const y = 0.32 + lvl * 0.58;
    add(box(1.2, 0.07, 0.44), M.wood, 0, y, 0, shelf);
    let bx = -0.46;
    while (bx < 0.42) {
      const bw = 0.07 + brng() * 0.06, bh = 0.34 + brng() * 0.14;
      const b = add(box(bw, bh, 0.3), bookCols[(brng() * bookCols.length) | 0], bx + bw / 2, y + 0.035 + bh / 2, 0, shelf);
      if (brng() < 0.14) b.rotation.z = 0.16;
      bx += bw + 0.015;
    }
  }

  // poster kecil "PY" (teks diegetik, terbaca benar)
  const textCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const posterTex = new THREE.CanvasTexture(textCanvas(256, 320, (g, w, h) => {
    g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#3776ab'; g.font = '900 118px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('Py', w / 2, 150);
    g.fillStyle = '#e8b93e'; g.beginPath(); g.arc(w / 2, 228, 40, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(w / 2 - 14, 218, 6, 0, 7); g.arc(w / 2 + 14, 218, 6, 0, 7); g.fill();
    g.beginPath(); g.arc(w / 2, 234, 18, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 6; g.stroke();
  }));
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78),
    new THREE.MeshBasicMaterial({ map: posterTex }));
  poster.position.set(-3.47, 2.5, -1.2); poster.rotation.y = Math.PI / 2; poster.rotation.z = -0.04;
  scene.add(poster);

  // ---- meja + monitor + lampu (kanan depan) ----
  const desk = new THREE.Group(); desk.position.set(1.55, 0, -0.75); desk.rotation.y = -0.32; scene.add(desk);
  add(box(1.9, 0.09, 0.85), M.wood, 0, 0.92, 0, desk);
  [[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]].forEach(([lx, lz]) =>
    add(box(0.09, 0.92, 0.09), M.woodDark, lx, 0.46, lz, desk));
  add(box(0.95, 0.62, 0.06), M.dark, -0.25, 1.42, -0.18, desk);
  const monTex = new THREE.CanvasTexture(textCanvas(512, 320, (g, w, h) => {
    g.fillStyle = '#1d2733'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3a49'; g.fillRect(0, 0, w, 40);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(28 + i * 34, 20, 10, 0, 7); g.fill(); });
    g.font = '600 30px "DejaVu Sans Mono", monospace'; g.textAlign = 'left';
    g.fillStyle = '#ffd479'; g.fillText('print', 36, 105);
    g.fillStyle = '#d7e3f0'; g.fillText('(', 128, 105);
    g.fillStyle = '#9ece6a'; g.fillText('"Halo!"', 146, 105);
    g.fillStyle = '#d7e3f0'; g.fillText(')', 272, 105);
    g.fillStyle = '#7aa2f7'; g.fillText('>>> Halo!', 36, 165);
    g.fillStyle = '#565f89'; g.fillText('# simpel kan?', 36, 225);
  }));
  monTex.colorSpace = THREE.SRGBColorSpace;
  const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54),
    new THREE.MeshBasicMaterial({ map: monTex }));
  mon.position.set(-0.25, 1.42, -0.145); desk.add(mon);
  add(box(0.12, 0.34, 0.08), M.dark, -0.25, 1.08, -0.2, desk);
  add(box(0.78, 0.04, 0.3), M.white, -0.2, 0.99, 0.14, desk);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++)
    add(box(0.06, 0.02, 0.06), (r + c) % 5 ? M.teal : M.yellow, -0.52 + c * 0.08, 1.02, 0.05 + r * 0.09, desk, false);
  add(cyl(0.09, 0.07, 0.16), M.red, 0.45, 1.05, 0.15, desk);
  const lampArm = add(cyl(0.03, 0.03, 0.85), M.dark, 0.78, 1.35, -0.2, desk, false);
  lampArm.rotation.z = 0.5;
  const lampShade = add(cyl(0.09, 0.19, 0.26), M.yellow, 0.58, 1.78, -0.2, desk);
  lampShade.rotation.z = 0.5;
  const lampBulb = add(sph(0.07), M.lampGlow, 0.52, 1.68, -0.2, desk, false); lampBulb.castShadow = false;
  // kursi
  const chair = new THREE.Group(); chair.position.set(1.35, 0, 0.35); chair.rotation.y = 2.75; scene.add(chair);
  add(box(0.62, 0.09, 0.58), M.purple, 0, 0.58, 0, chair);
  add(box(0.62, 0.85, 0.09), M.purple, 0, 1.15, -0.28, chair);
  add(cyl(0.05, 0.05, 0.55), M.dark, 0, 0.3, 0, chair, false);
  add(cyl(0.34, 0.38, 0.06, 24), M.dark, 0, 0.05, 0, chair, false);

  // ---- papan kode raksasa (hero) ----
  const board = new THREE.Group(); board.position.set(0.62, 2.42, -3.08); scene.add(board);
  add(box(3.5, 2.35, 0.12), M.woodDark, 0, 0, -0.05, board);
  const CODE = [
    [['print', '#ffd479'], ['(', '#d7e3f0'], ['"Halo, dunia!"', '#9ece6a'], [')', '#d7e3f0']],
    [['nama', '#d7e3f0'], [' = ', '#89ddff'], ['"Budi"', '#9ece6a']],
    [['if', '#bb9af7'], [' nama:', '#d7e3f0']],
    [['    print', '#ffd479'], ['(', '#d7e3f0'], ['"Halo, " + nama', '#9ece6a'], [')', '#d7e3f0']],
    [['# selesai, tanpa ribet', '#6b7a90']],
  ];
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 1400; boardCanvas.height = 920;
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.16),
    new THREE.MeshBasicMaterial({ map: boardTex }));
  boardFace.position.z = 0.02; board.add(boardFace);
  // sorotan indentasi: garis pemandu + kurung blok yang menyusun
  const indentGuide = add(box(0.035, 0.62, 0.02), M.yellow, -0.95, -0.28, 0.05, board, false);
  indentGuide.castShadow = false;

  function drawBoard(f) {
    const g = boardCanvas.getContext('2d'), w = 1400, h = 920;
    g.fillStyle = '#1d2733'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3a49'; g.fillRect(0, 0, w, 84);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(52 + i * 62, 42, 17, 0, 7); g.fill(); });
    g.fillStyle = '#a9b8cc'; g.font = '600 40px "DejaVu Sans Mono", monospace'; g.textAlign = 'left';
    g.fillText('halo.py', 270, 56);
    g.font = '600 66px "DejaVu Sans Mono", monospace';
    CODE.forEach((line, li) => {
      const appear = seg(f, 78 + li * 13, 92 + li * 13); // baris muncul saat "dibaca seperti bahasa manusia"
      if (appear <= 0) return;
      const y = 225 + li * 138;
      let x = 90 + (1 - appear) * -46;
      g.globalAlpha = appear;
      g.fillStyle = '#3d4c61'; g.font = '600 44px "DejaVu Sans Mono", monospace';
      g.fillText(String(li + 1), 34, y - 8);
      g.font = '600 66px "DejaVu Sans Mono", monospace';
      // blok indentasi (baris 4) meluncur masuk ke posisi rapi di beat 3
      if (li === 3) x += (1 - seg(f, 178, 205)) * 190;
      for (const [txt, col] of line) { g.fillStyle = col; g.fillText(txt, x, y); x += g.measureText(txt).width; }
      g.globalAlpha = 1;
    });
    // kursor kedip deterministik
    if ((f >> 4) % 2 === 0 && f > 120) { g.fillStyle = '#ffd479'; g.fillRect(96, 830, 34, 62); }
    boardTex.needsUpdate = true;
  }

  // ---- kartu simbol: ? { } ; ▶ (canvas, billboard) ----
  const symbolCard = (txt, bg, fg, size = 0.62) => {
    const c = textCanvas(320, 320, (g, w, h) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 64); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = '900 190px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 10);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const qCard = symbolCard('?', '#f2c14e', INK, 0.56);
  const braceL = symbolCard('{', '#e58bb1', INK, 0.72);
  const braceR = symbolCard('}', '#e58bb1', INK, 0.72);
  const semi = symbolCard(';', '#8fb8dd', INK, 0.62);
  const play = symbolCard('▶', '#4d8a3a', '#ffffff', 0.56);
  // silang merah untuk simbol yang ditolak
  const crossMat = new THREE.MeshBasicMaterial({ color: '#d9534f' });
  const mkCross = () => {
    const g = new THREE.Group();
    [-0.7, 0.7].forEach((r) => { const b = new THREE.Mesh(box(0.95, 0.11, 0.02), crossMat); b.rotation.z = r; g.add(b); });
    g.visible = false; scene.add(g); return g;
  };
  const crosses = [mkCross(), mkCross(), mkCross()];

  // bintang confetti akhir
  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.07);
  const starMats = [M.yellow, M.teal, M.pink, M.red, M.green].map((m) =>
    new THREE.MeshBasicMaterial({ color: m.color }));
  const srng = P.rng(99);
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
    s.userData = { a: srng() * Math.PI * 2, r: 0.5 + srng() * 1.1, h: 1.4 + srng() * 1.5, sp: 0.6 + srng() * 1.4, ph: srng() * 7 };
    s.visible = false; scene.add(s); stars.push(s);
  }
  // debu melayang (secondary motion)
  const dust = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.5 });
  const drng = P.rng(55);
  for (let i = 0; i < 22; i++) {
    const d = new THREE.Mesh(sph(0.02, 8), dustMat);
    d.userData = { x: -2.6 + drng() * 5.2, y: 0.5 + drng() * 3.2, z: -2.8 + drng() * 3.4, ph: drng() * 7 };
    scene.add(d); dust.push(d);
  }

  // ---- karakter 2D bean-head (toon.js kit) ----
  const charCanvas = document.createElement('canvas'); charCanvas.width = 600; charCanvas.height = 1000;
  const charTex = new THREE.CanvasTexture(charCanvas); charTex.colorSpace = THREE.SRGBColorSpace;
  charTex.anisotropy = 8;
  const hero = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.25),
    new THREE.MeshBasicMaterial({ map: charTex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
  hero.position.set(-0.92, 1.125, -0.55); scene.add(hero);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28),
    new THREE.MeshBasicMaterial({ color: '#3a2a20', transparent: true, opacity: 0.32, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(-0.92, 0.045, -0.55); blob.scale.y = 0.55; scene.add(blob);
  const OUTFIT = { tunic: '#147d8a', skin: '#f5c9a0', hair: '#2b211c' };

  function poseAt(f) {
    // ekspresi/pose per beat, reaksi mendarat sebelum kata
    if (f < 62) return { expr: f < 26 ? 'shock' : 'neutral', L: 'cheek', R: 'up', look: 0.4, tilt: -3 };
    if (f < 140) return { expr: 'smile', L: 'hip', R: 'point', look: 0.8, tilt: 1.5 };
    if (f < 175) return { expr: 'stern', L: 'cross', R: 'cross', look: 0.6, tilt: 0 };
    if (f < 210) return { expr: 'relief', L: 'hip', R: 'wave', look: 0.5, tilt: 2 };
    return { expr: f < 252 ? 'grin' : 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };
  }

  // ---- kamera: kunci per shot, glide smootherstep + creep ----
  const KEYS = [
    { f: 0,   p: [-0.62, 1.92, 3.65], l: [-0.72, 1.42, -0.6] },
    { f: 70,  p: [-0.3, 1.95, 4.5],   l: [-0.4, 1.5, -0.9] },
    { f: 140, p: [0.05, 2.1, 6.3],   l: [0.05, 1.75, -1.6] },
    { f: 210, p: [0.35, 2.3, 2.6],  l: [0.35, 2.3, -3.08] },
    { f: 232, p: [-0.35, 1.92, 3.9], l: [-0.62, 1.5, -0.8] },
    { f: 248, p: [-0.45, 1.9, 3.55], l: [-0.72, 1.45, -0.6] },
    { f: 300, p: [-0.5, 1.9, 3.7],  l: [-0.68, 1.45, -0.7] },
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    const creep = Math.sin(f * 0.021) * 0.02;
    camera.position.set(
      lerp(a.p[0], b.p[0], t) + creep, lerp(a.p[1], b.p[1], t) + Math.cos(f * 0.017) * 0.015,
      lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
    camera.rotation.z += Math.sin(f * 0.013) * 0.004;
  }

  function renderFrame(f) {
    camAt(f);
    // cahaya: hangat pagi -> netral -> lampu menyala di payoff
    const warm = seg(f, 200, 245);
    sun.intensity = lerp(2.4, 1.9, warm);
    lampLight.intensity = warm * 14;
    lampBulb.material = M.lampGlow;
    hemi.intensity = lerp(1.15, 1.02, warm);

    // karakter: idle, blink, bob, billboard yaw
    const pose = poseAt(f), id = idle(f, 3);
    const g = charCanvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const pen = new T.Pen(g);
    T.romanFront(pen, OUTFIT, {
      expr: pose.expr, blink: blinkAt(f, 3), look: pose.look, seed: 5,
      L: pose.L, R: pose.R, tilt: pose.tilt + id.tilt, headTilt: id.headTilt,
      bob: id.bob + (f >= 210 ? Math.abs(Math.sin((f - 210) * 0.22)) * 0.05 * (1 - ramp(f, 262, 292)) : 0),
      wv: f * 0.35,
    });
    charTex.needsUpdate = true;
    const hop = f >= 210 ? Math.abs(Math.sin((f - 210) * 0.22)) * 0.07 * (1 - ramp(f, 262, 292)) : 0;
    hero.position.y = 1.125 + hop;
    hero.position.x = -0.92 + seg(f, 140, 210) * -0.55 + seg(f, 210, 248) * 0.55;
    blob.position.x = hero.position.x;
    blob.scale.x = 1 - hop * 1.6;
    hero.rotation.y = Math.atan2(camera.position.x - hero.position.x, camera.position.z - hero.position.z);

    drawBoard(f);
    indentGuide.visible = f > 170;
    indentGuide.scale.y = 0.2 + seg(f, 178, 205) * 0.8;
    indentGuide.position.y = -0.28 - (1 - seg(f, 178, 205)) * 0.2;

    // kartu "?" hook
    const qIn = back(ramp(f, 8, 26)), qOut = seg(f, 62, 78);
    qCard.visible = qOut < 1;
    qCard.position.set(-0.12, 2.48 + Math.sin(f * 0.16) * 0.05 + qOut * 1.3, -0.4);
    qCard.scale.setScalar(Math.max(0.001, qIn * (1 - qOut * 0.4)));
    qCard.rotation.z = Math.sin(f * 0.13) * 0.14;
    qCard.rotation.y = hero.rotation.y;

    // { } ; masuk di beat 3, disilang lalu disapu keluar
    const syms = [
      { m: braceL, x: -0.3, y: 2.7, d: 0 }, { m: braceR, x: 1.5, y: 2.7, d: 7 },
      { m: semi, x: 0.62, y: 3.18, d: 14 },
    ];
    syms.forEach((s, i) => {
      const inn = back(ramp(f, 140 + s.d, 156 + s.d));
      const sweep = seg(f, 182 + s.d, 204 + s.d);
      s.m.visible = inn > 0 && sweep < 1;
      s.m.position.set(s.x + sweep * (i === 0 ? -3.4 : 3.4),
        s.y + Math.sin(f * 0.18 + i * 2) * 0.045 - sweep * sweep * 1.6, -2.15);
      s.m.scale.setScalar(Math.max(0.001, inn));
      s.m.rotation.z = Math.sin(f * 0.15 + i) * 0.1 + sweep * (i === 0 ? -2.4 : 2.4);
      s.m.rotation.y = Math.atan2(camera.position.x - s.m.position.x, camera.position.z - s.m.position.z);
      const cr = crosses[i], crIn = ramp(f, 168 + s.d, 176 + s.d);
      cr.visible = crIn > 0 && sweep < 0.25;
      cr.position.copy(s.m.position); cr.position.z += 0.06;
      cr.scale.setScalar(Math.max(0.001, back(crIn)));
      cr.rotation.y = s.m.rotation.y;
    });

    // tombol play payoff
    const pIn = back(ramp(f, 216, 234));
    play.visible = pIn > 0;
    play.position.set(0.18, 2.98 + Math.sin(f * 0.14) * 0.05, -1.7);
    play.scale.setScalar(Math.max(0.001, pIn * (1 + Math.sin(f * 0.3) * 0.06)));
    play.rotation.y = hero.rotation.y;
    play.rotation.z = Math.sin(f * 0.11) * 0.08;

    // bintang + debu + tanaman bergoyang
    const starT = ramp(f, 222, 300);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 222) / 30;
      s.position.set(hero.position.x + Math.cos(u.a + tt * u.sp) * u.r,
        u.h + Math.sin(tt * 2.2 + u.ph) * 0.22, -0.7 + Math.sin(u.a + tt * u.sp) * u.r * 0.45);
      s.rotation.set(f * 0.06 + u.ph, f * 0.08, 0);
      s.scale.setScalar(Math.min(1, starT * 4) * (0.8 + Math.sin(f * 0.25 + u.ph) * 0.25));
    });
    dust.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.02 + u.ph) * 0.16,
        u.y + Math.sin(f * 0.015 + u.ph * 2) * 0.13, u.z);
    });
    swayPlant.rotation.z = Math.sin(f * 0.045) * 0.02;

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
