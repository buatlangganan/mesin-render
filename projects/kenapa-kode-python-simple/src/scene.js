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
  const chair = new THREE.Group(); chair.position.set(2.05, 0, 0.55); chair.rotation.y = 2.75; scene.add(chair);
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
    [['for', '#bb9af7'], [' i ', '#d7e3f0'], ['in', '#bb9af7'], [' range', '#ffd479'], ['(3):', '#d7e3f0']],
    [['    print', '#ffd479'], ['(', '#d7e3f0'], ['"belajar", i', '#9ece6a'], [')', '#d7e3f0']],
    [['def', '#bb9af7'], [' sapa', '#7aa2f7'], ['(nama):', '#d7e3f0']],
    [['    return', '#bb9af7'], [' ', '#d7e3f0'], ['"Halo, " + nama', '#9ece6a']],
  ];
  const CODE_AT = [88, 104, 120, 136, 632, 648, 676, 692];
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 1400; boardCanvas.height = 920;
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.16),
    new THREE.MeshBasicMaterial({ map: boardTex }));
  boardFace.position.z = 0.02; board.add(boardFace);
  // sorotan indentasi: tiga garis pemandu blok if/for/def
  const indentGuides = [0.07, -0.38, -0.83].map((y) => {
    const guide = add(box(0.03, 0.19, 0.02), M.yellow, -1.21, y, 0.05, board, false);
    guide.castShadow = false;
    return guide;
  });

  function drawBoard(f) {
    const g = boardCanvas.getContext('2d'), w = 1400, h = 920;
    g.fillStyle = '#1d2733'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3a49'; g.fillRect(0, 0, w, 84);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(52 + i * 62, 42, 17, 0, 7); g.fill(); });
    g.fillStyle = '#a9b8cc'; g.font = '600 40px "DejaVu Sans Mono", monospace'; g.textAlign = 'left';
    g.fillText('halo.py', 270, 56);
    const activeLine =
      f >= 552 && f < 590 ? 0 :
      f >= 590 && f < 625 ? 2 :
      f >= 625 && f < 660 ? 4 :
      f >= 660 && f < 712 ? 6 : -1;
    CODE.forEach((line, li) => {
      const appear = seg(f, CODE_AT[li], CODE_AT[li] + 16);
      if (appear <= 0) return;
      const y = 190 + li * 96;
      let x = 96 + (1 - appear) * -46;
      if (li === activeLine) {
        g.fillStyle = 'rgba(242,193,78,0.18)';
        g.beginPath(); g.roundRect(76, y - 58, 1248, 78, 18); g.fill();
        g.fillStyle = '#f2c14e'; g.fillRect(76, y - 58, 8, 78);
      }
      g.globalAlpha = appear;
      g.fillStyle = '#3d4c61'; g.font = '600 36px "DejaVu Sans Mono", monospace';
      g.fillText(String(li + 1), 38, y - 4);
      g.font = '600 54px "DejaVu Sans Mono", monospace';
      // blok indentasi awal meluncur masuk ke posisi rapi saat Python membuang ribet
      if (li === 3) x += (1 - seg(f, 386, 438)) * 190;
      for (const [txt, col] of line) { g.fillStyle = col; g.fillText(txt, x, y); x += g.measureText(txt).width; }
      g.globalAlpha = 1;
    });
    if (f >= 1175) {
      g.fillStyle = '#6b7a90'; g.font = '600 38px "DejaVu Sans Mono", monospace';
      g.fillText('# tulis sedikit, hasil banyak', 96, 900);
    }
    // kursor kedip deterministik
    if ((f >> 4) % 2 === 0 && f > 150 && f < 1175) {
      g.fillStyle = '#ffd479'; g.fillRect(96, 842, 28, 48);
    }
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
  const crosses = [mkCross(), mkCross(), mkCross(), mkCross(), mkCross()];

  // kartu label lebar: deklarasi tipe + kegunaan Python + centang payoff
  const labelCard = (txt, bg, fg, w = 1.05) => {
    const c = textCanvas(640, 300, (g, cw, ch) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 58); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = `900 ${txt.length > 8 ? 76 : 104}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.47),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const typeInt = labelCard('int x = 1;', '#b8c7dd', INK, 1.08);
  const typeString = labelCard('String nama;', '#d8b8dd', INK, 1.14);
  const useCards = [
    { m: labelCard('🌐 WEB', '#4f7fb8', '#ffffff', 0.86), x: -1.12, y: 3.02, at: 802 },
    { m: labelCard('📊 DATA', '#147d8a', '#ffffff', 0.9), x: -0.38, y: 3.4, at: 842 },
    { m: labelCard('🤖 AI', '#7a5aa8', '#ffffff', 0.82), x: 0.38, y: 3.4, at: 870 },
    { m: labelCard('⚙ OTOMATISASI', '#d97b6c', '#ffffff', 1.18), x: 1.08, y: 2.98, at: 900 },
  ];
  const checkCard = symbolCard('✓', '#4d8a3a', '#ffffff', 0.62);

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
  // kembaran kecil untuk beat pemula/profesional
  const char2Canvas = document.createElement('canvas'); char2Canvas.width = 600; char2Canvas.height = 1000;
  const char2Tex = new THREE.CanvasTexture(char2Canvas); char2Tex.colorSpace = THREE.SRGBColorSpace;
  char2Tex.anisotropy = 8;
  const hero2 = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.53),
    new THREE.MeshBasicMaterial({ map: char2Tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
  hero2.visible = false; scene.add(hero2);
  const blob2 = blob.clone(); blob2.visible = false; scene.add(blob2);
  const speedLines = [];
  for (let i = 0; i < 9; i++) {
    const line = new THREE.Mesh(box(0.72, 0.035, 0.02),
      new THREE.MeshBasicMaterial({ color: i % 2 ? '#f2c14e' : '#ffffff', transparent: true, opacity: 0.85 }));
    line.visible = false; scene.add(line); speedLines.push(line);
  }

  function poseAt(f) {
    // ekspresi/pose per beat, reaksi mendarat sebelum kata
    if (f < 78) return { expr: f < 34 ? 'shock' : 'neutral', L: 'cheek', R: 'up', look: 0.4, tilt: -3 };
    if (f < 168) return { expr: 'smile', L: 'hip', R: 'point', look: 0.8, tilt: 1.5 };
    if (f < 330) return { expr: 'stern', L: 'cross', R: 'cross', look: 0.6, tilt: -1 };
    if (f < 510) return { expr: f < 386 ? 'neutral' : 'relief', L: 'hip', R: 'wave', look: 0.6, tilt: 2 };
    if (f < 720) return { expr: 'smile', L: 'hip', R: 'point', look: 0.85, tilt: 1 };
    if (f < 790) return { expr: 'relief', L: 'hip', R: 'wave', look: 0.35, tilt: 2 };
    if (f < 1005) return { expr: 'grin', L: 'up', R: 'point', look: 0.55, tilt: -1.5 };
    if (f < 1105) return { expr: 'grin', L: 'wave', R: 'up', look: 0.25, tilt: -3 };
    if (f < 1175) return { expr: f < 1135 ? 'stern' : 'grin', L: 'cross', R: 'thumb', look: 0.2, tilt: 1 };
    return { expr: f < 1245 ? 'grin' : 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };
  }

  // ---- kamera: kunci per shot, glide smootherstep + creep ----
  const KEYS = [
    { f: 0,    p: [-0.62, 1.92, 3.65], l: [-0.72, 1.42, -0.6] },
    { f: 78,   p: [-0.3, 1.95, 4.55],  l: [-0.4, 1.5, -0.9] },
    { f: 168,  p: [0.05, 2.1, 6.35],   l: [0.05, 1.75, -1.6] },
    { f: 255,  p: [0.0, 2.12, 5.9],    l: [-0.05, 1.95, -2.0] },
    { f: 330,  p: [-0.05, 2.2, 4.45],  l: [-0.02, 2.05, -2.7] },
    { f: 510,  p: [0.0, 2.25, 3.85],   l: [0.05, 2.12, -3.08] },
    { f: 615,  p: [0.04, 2.12, 3.65],  l: [0.08, 2.0, -3.08] },
    { f: 720,  p: [0.0, 2.05, 4.0],    l: [0.02, 1.9, -2.6] },
    { f: 790,  p: [-0.25, 1.98, 4.8],  l: [-0.25, 1.62, -1.2] },
    { f: 905,  p: [0.05, 2.12, 6.35],  l: [0.0, 1.9, -1.8] },
    { f: 1005, p: [-0.1, 2.0, 5.55],   l: [-0.05, 1.55, -1.0] },
    { f: 1055, p: [0.15, 1.95, 5.35],  l: [0.05, 1.5, -0.8] },
    { f: 1105, p: [-0.35, 1.92, 3.85], l: [-0.62, 1.5, -0.8] },
    { f: 1175, p: [-0.45, 1.9, 3.5],   l: [-0.7, 1.45, -0.65] },
    { f: 1245, p: [-0.2, 2.0, 4.7],    l: [-0.35, 1.65, -1.1] },
    { f: 1320, p: [-0.42, 1.92, 3.9],  l: [-0.62, 1.5, -0.75] },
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
    // cahaya per beat: pagi -> agak dingin saat ribet -> hangat contoh -> lampu payoff
    const cool = seg(f, 168, 220) * (1 - seg(f, 330, 430));
    const warm = seg(f, 1120, 1210);
    sun.intensity = lerp(2.4, 1.95, cool) - warm * 0.15;
    sun.color.set(cool > 0.5 ? '#d9e8ff' : '#ffe3b3');
    lampLight.intensity = warm * 14;
    lampBulb.material = M.lampGlow;
    hemi.intensity = lerp(1.15, 0.98, cool) + warm * 0.04;

    // karakter: idle, blink, bob, billboard yaw
    const pose = poseAt(f), id = idle(f, 3);
    const g = charCanvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const pen = new T.Pen(g);
    T.romanFront(pen, OUTFIT, {
      expr: pose.expr, blink: blinkAt(f, 3), look: pose.look, seed: 5,
      L: pose.L, R: pose.R, tilt: pose.tilt + id.tilt, headTilt: id.headTilt,
      bob: id.bob + (f >= 1175 ? Math.abs(Math.sin((f - 1175) * 0.2)) * 0.05 * (1 - ramp(f, 1275, 1312)) : 0),
      wv: f * 0.35,
    });
    charTex.needsUpdate = true;
    const hop = f >= 1175 ? Math.abs(Math.sin((f - 1175) * 0.2)) * 0.07 * (1 - ramp(f, 1275, 1312)) : 0;
    const race = seg(f, 1005, 1095) * (1 - seg(f, 1095, 1135));
    hero.position.y = 1.125 + hop + Math.abs(Math.sin(f * 0.32)) * 0.035 * race;
    hero.position.x =
      -0.92
      - seg(f, 330, 430) * 0.08
      + seg(f, 720, 800) * 0.08
      + seg(f, 1005, 1095) * 0.62
      - seg(f, 1095, 1150) * 0.62;
    blob.position.x = hero.position.x;
    blob.scale.x = 1 - hop * 1.6;
    hero.rotation.y = Math.atan2(camera.position.x - hero.position.x, camera.position.z - hero.position.z);
    hero.rotation.z = -0.06 * race;

    // kembaran kecil + speed lines hanya di beat pemula/profesional
    const duoIn = back(ramp(f, 1000, 1024)) * (1 - seg(f, 1088, 1112));
    hero2.visible = duoIn > 0.01;
    blob2.visible = hero2.visible;
    if (hero2.visible) {
      const g2 = char2Canvas.getContext('2d');
      g2.clearRect(0, 0, 600, 1000);
      const id2 = idle(f, 8);
      T.romanFront(new T.Pen(g2), { tunic: '#d97b6c', skin: '#e8b58c', hair: '#17120f' }, {
        expr: f < 1045 ? 'neutral' : 'grin', blink: blinkAt(f, 8), look: 0.45, seed: 9,
        L: 'wave', R: 'up', tilt: -2 + id2.tilt, headTilt: id2.headTilt,
        bob: id2.bob + Math.abs(Math.sin(f * 0.36)) * 0.04, wv: f * 0.4,
      });
      char2Tex.needsUpdate = true;
      hero2.position.set(
        -0.18 + seg(f, 1005, 1095) * 0.62,
        0.765 + Math.abs(Math.sin(f * 0.36)) * 0.045,
        0.16);
      hero2.scale.setScalar(Math.max(0.001, duoIn));
      hero2.rotation.y = Math.atan2(camera.position.x - hero2.position.x, camera.position.z - hero2.position.z);
      hero2.rotation.z = -0.05 * race;
      blob2.position.set(hero2.position.x, 0.045, hero2.position.z);
      blob2.scale.set(0.72, 0.4, 1);
    }
    speedLines.forEach((line, i) => {
      line.visible = race > 0.08;
      if (!line.visible) return;
      const cycle = ((f * 0.09 + i * 0.37) % 1);
      line.position.set(
        hero.position.x - 0.55 - cycle * 1.05,
        0.75 + (i % 5) * 0.3 + Math.sin(f * 0.2 + i) * 0.025,
        0.22 - (i % 3) * 0.12);
      line.scale.x = 0.55 + cycle * 1.15;
      line.material.opacity = race * (1 - cycle) * 0.85;
    });

    drawBoard(f);
    indentGuides.forEach((guide, i) => {
      const at = [386, 640, 684][i];
      const p = seg(f, at, at + 42);
      guide.visible = p > 0;
      guide.scale.y = 0.2 + p * 0.8;
    });

    // kartu "?" hook
    const qIn = back(ramp(f, 8, 26)), qOut = seg(f, 70, 92);
    qCard.visible = qOut < 1;
    qCard.position.set(-0.12, 2.48 + Math.sin(f * 0.16) * 0.05 + qOut * 1.3, -0.4);
    qCard.scale.setScalar(Math.max(0.001, qIn * (1 - qOut * 0.4)));
    qCard.rotation.z = Math.sin(f * 0.13) * 0.14;
    qCard.rotation.y = hero.rotation.y;

    // { } ; + deklarasi tipe menumpuk, disilang lalu disapu keluar
    const syms = [
      { m: braceL, x: -0.42, y: 2.66, d: 0 }, { m: braceR, x: 1.08, y: 2.66, d: 18 },
      { m: semi, x: 0.28, y: 3.02, d: 48 },
      { m: typeInt, x: -0.55, y: 3.22, d: 82 }, { m: typeString, x: 1.05, y: 3.24, d: 104 },
    ];
    syms.forEach((s, i) => {
      const inn = back(ramp(f, 184 + s.d, 204 + s.d));
      const sweep = seg(f, 342 + s.d * 0.35, 392 + s.d * 0.35);
      s.m.visible = inn > 0 && sweep < 1;
      s.m.position.set(s.x + sweep * (i === 0 ? -3.4 : 3.4),
        s.y + Math.sin(f * 0.18 + i * 2) * 0.045 - sweep * sweep * 1.6, -2.15);
      s.m.scale.setScalar(Math.max(0.001, inn));
      s.m.rotation.z = Math.sin(f * 0.15 + i) * 0.1 + sweep * (i === 0 ? -2.4 : 2.4);
      s.m.rotation.y = Math.atan2(camera.position.x - s.m.position.x, camera.position.z - s.m.position.z);
      const cr = crosses[i], crIn = ramp(f, 322 + s.d * 0.25, 338 + s.d * 0.25);
      cr.visible = crIn > 0 && sweep < 0.25;
      cr.position.copy(s.m.position); cr.position.z += 0.06;
      cr.scale.setScalar(Math.max(0.001, back(crIn) * (i >= 3 ? 1.25 : 1)));
      cr.rotation.y = s.m.rotation.y;
    });

    // kartu kegunaan: web, data, AI, otomatisasi
    useCards.forEach((card, i) => {
      const inn = back(ramp(f, card.at, card.at + 24));
      const out = seg(f, 982 + i * 8, 1012 + i * 8);
      card.m.visible = inn > 0 && out < 1;
      card.m.position.set(
        card.x + Math.sin(f * 0.035 + i * 1.7) * 0.05,
        card.y + Math.sin(f * 0.11 + i * 2.1) * 0.055 + out * 1.15,
        -2.35 - (i % 2) * 0.15);
      card.m.scale.setScalar(Math.max(0.001, inn * (1 - out * 0.35)));
      card.m.rotation.z = Math.sin(f * 0.09 + i) * 0.045;
      card.m.rotation.y = Math.atan2(camera.position.x - card.m.position.x, camera.position.z - card.m.position.z);
    });

    // centang "bukan karena lemah"
    const checkIn = back(ramp(f, 1128, 1152)) * (1 - seg(f, 1195, 1225));
    checkCard.visible = checkIn > 0.01;
    checkCard.position.set(0.18, 2.92 + Math.sin(f * 0.15) * 0.045, -1.45);
    checkCard.scale.setScalar(Math.max(0.001, checkIn));
    checkCard.rotation.y = hero.rotation.y;
    checkCard.rotation.z = Math.sin(f * 0.12) * 0.07;

    // tombol play payoff
    const pIn = back(ramp(f, 1218, 1242));
    play.visible = pIn > 0;
    play.position.set(0.18, 2.98 + Math.sin(f * 0.14) * 0.05, -1.7);
    play.scale.setScalar(Math.max(0.001, pIn * (1 + Math.sin(f * 0.3) * 0.06)));
    play.rotation.y = hero.rotation.y;
    play.rotation.z = Math.sin(f * 0.11) * 0.08;

    // bintang + debu + tanaman bergoyang
    const starT = ramp(f, 1228, 1320);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 1228) / 30;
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
