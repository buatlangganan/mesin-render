// Tangga batu konsistensi (three.js) + karakter 2D bean-head (toon kit
// cartoon_short) sebagai kartu billboard. State murni fungsi frame.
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
  scene.background = new THREE.Color('#cdeBff');
  scene.fog = new THREE.Fog('#ffe3f0', 15, 36);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  const grad = (() => { const d = new Uint8Array([110,110,110,255,255,255,255,255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    grass: texM(P.plaster(71, 90), 6, 6, '#a8e6a1'),
    grassDark: toon({ color: '#6db34c' }),
    stone: texM(P.plaster(72, 30), 1.4, 1.4, '#cfc8bd'),
    stoneDark: toon({ color: '#9a927f' }),
    stoneLight: toon({ color: '#ffe3ec' }),
    wood: texM(P.beam(73, [36, 42, 38]), 1, 1),
    woodDark: toon({ color: '#6b4630' }),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), green: toon({ color: '#4d8a3a' }),
    leaf: toon({ color: '#4f9a44' }), leafDark: toon({ color: '#35702e' }),
    trunk: toon({ color: '#7a5233' }),
    white: toon({ color: '#f7f2e6' }), blue: toon({ color: '#4f7fb8' }),
    pink: toon({ color: '#e58bb1' }), purple: toon({ color: '#7a5aa8' }),
    gold: toon({ color: '#e8b93e' }), dark: toon({ color: '#2b2f3a' }),
    cream: texM(P.plaster(74, 160), 1.4, 1.4, '#ffe9c9'),
    path: texM(P.plaster(75, 60), 2, 4, '#e3d3ae'),
    glow: new THREE.MeshBasicMaterial({ color: '#ffe9a8' }),
  };
  const inkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.5 });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, ink = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m);
    if (ink && geo.type === 'BoxGeometry')
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), inkLine));
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 18) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sph = (r, s = 20) => new THREE.SphereGeometry(r, s, Math.max(10, s * 0.7 | 0));
  const cone = (r, h, s = 4) => new THREE.ConeGeometry(r, h, s);

  // cahaya
  const hemi = new THREE.HemisphereLight('#fff6e0', '#6d8a52', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe9bd', 2.5);
  sun.position.set(-5, 9, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -3;
  scene.add(sun); scene.add(sun.target);
  const warmLight = new THREE.PointLight('#ffd98a', 0, 11, 1.5);
  warmLight.position.set(0, 4.6, 0.5); scene.add(warmLight);

  const sunBall = add(sph(0.55), M.glow, -3.6, 6.4, -8.5, scene, false); sunBall.castShadow = false;
  const clouds = [];
  const cloud = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    [[0,0,0,0.5],[-0.55,-0.08,0,0.36],[0.55,-0.06,0,0.4],[0.1,0.22,0,0.38]]
      .forEach(([cx,cy,cz,r]) => { const b = add(sph(r), M.white, cx, cy, cz, g, false); b.castShadow = false; b.scale.y = 0.62; });
    clouds.push(g); return g;
  };
  cloud(-2.8, 5.8, -7, 1.1); cloud(3.0, 6.4, -7.5, 1.35); cloud(0.2, 7.2, -8.5, 1.6);

  // tanah + bukit belakang
  const ground = add(box(18, 0.2, 18), M.grass, 0, -0.1, -1); ground.castShadow = false;
  const hill = add(sph(5.2, 28), M.grassDark, 0, -2.6, -6.4, scene, false);
  hill.scale.set(1.25, 0.85, 0.8); hill.castShadow = false;
  add(box(1.3, 0.05, 4.6), M.path, -0.4, 0.025, 2.6, scene, false).castShadow = false;
  const frng = P.rng(41);
  const flowerMats = [M.pink, M.yellow, M.white, M.red];
  for (let i = 0; i < 36; i++) {
    const x = -5 + frng() * 10, z = -5.4 + frng() * 9.4;
    if (Math.abs(x) < 1.7 && z > -4.6 && z < 2.2) continue;
    add(cyl(0.016, 0.016, 0.16, 6), M.leafDark, x, 0.08, z, scene, false).castShadow = false;
    add(sph(0.055, 10), flowerMats[i % 4], x, 0.19, z, scene, false).castShadow = false;
  }
  const tree = (x, z, s = 1, y = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    add(cyl(0.11, 0.16, 0.85), M.trunk, 0, 0.42, 0, g);
    [[0,1.3,0,0.62],[-0.45,1.0,0.1,0.42],[0.45,1.05,-0.08,0.44],[0.05,1.72,0,0.42]]
      .forEach(([bx,by,bz,r], i) => add(sph(r), i % 2 ? M.leafDark : M.leaf, bx, by, bz, g, false));
    return g;
  };
  const trees = [tree(-3.8,-3.2,1.25), tree(3.9,-3.0,1.15), tree(-4.4,-0.4,1.0),
    tree(4.5,0.1,1.05), tree(-3.3,2.0,0.85), tree(3.5,2.3,0.8),
    tree(-2.6,-5.4,1.35,0.7), tree(2.7,-5.6,1.3,0.7)];

  // ---- tangga batu: 9 anak tangga naik ke puncak ----
  const STEPS = 9;
  const stepPos = (i) => ({ x: -0.55 + i * 0.14, y: 0.32 + i * 0.42, z: 0.9 - i * 0.62 });
  const stepMeshes = [];
  for (let i = 0; i < STEPS; i++) {
    const p = stepPos(i);
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); scene.add(g);
    add(box(1.9, p.y, 0.72), i % 2 ? M.stone : M.stoneLight, 0, p.y / 2, 0, g);
    add(box(2.02, 0.12, 0.84), M.stoneDark, 0, p.y + 0.02, 0, g);
    // lumut di sisi
    add(box(0.4, 0.08, 0.5), M.grassDark, -0.72, p.y + 0.1, 0.05, g, false).castShadow = false;
    stepMeshes.push(g);
  }
  // retakan di anak tangga bolong (indeks 6)
  const crack = add(box(0.07, 0.5, 0.05), M.dark, stepPos(6).x + 0.45, stepPos(6).y - 0.2, stepPos(6).z + 0.38, scene, false);
  crack.rotation.z = 0.35; crack.visible = false;
  // puncak: platform + bendera + trofi kecil
  const top = stepPos(STEPS - 1);
  const summit = new THREE.Group(); summit.position.set(top.x + 0.1, top.y + 0.08, top.z - 0.85); scene.add(summit);
  add(cyl(1.15, 1.3, 0.3, 22), M.stone, 0, 0.05, 0, summit);
  add(cyl(0.04, 0.05, 1.7, 8), M.woodDark, -0.55, 0.95, -0.2, summit, false);
  const summitFlag = add(box(0.72, 0.42, 0.03), M.red, -0.17, 1.55, -0.2, summit, false);
  const trophy = new THREE.Group(); trophy.position.set(0.62, 0.2, 0.1); summit.add(trophy);
  add(cyl(0.16, 0.1, 0.3, 14), M.gold, 0, 0.32, 0, trophy);
  add(cyl(0.05, 0.05, 0.16, 8), M.gold, 0, 0.1, 0, trophy, false);
  add(box(0.3, 0.08, 0.3), M.woodDark, 0, 0.02, 0, trophy);
  // pagar tali sisi tangga
  const posts = [];
  for (let i = 0; i < STEPS; i += 2) {
    const p = stepPos(i);
    [-1.15, 1.15].forEach((dx) => {
      add(cyl(0.045, 0.055, 0.85, 8), M.woodDark, p.x + dx, p.y + 0.42, p.z, scene, false);
      posts.push({ x: p.x + dx, y: p.y + 0.82, z: p.z });
    });
  }

  // ---- properti lingkungan: pintu + sepatu, meja + ponsel jauh ----
  const doorG = new THREE.Group(); doorG.position.set(-2.3, 0, -0.15); doorG.rotation.y = 0.5; scene.add(doorG);
  add(box(1.25, 2.15, 0.18), M.cream, 0, 1.07, 0, doorG);
  const doorRoof = add(cone(1.05, 0.6, 4), M.red, 0, 2.42, 0, doorG); doorRoof.rotation.y = Math.PI / 4;
  add(box(0.72, 1.5, 0.09), M.teal, 0, 0.78, 0.12, doorG);
  add(sph(0.05, 10), M.gold, 0.26, 0.8, 0.2, doorG, false);
  add(box(1.1, 0.1, 0.55), M.path, 0, 0.05, 0.42, doorG, false);
  const shoe = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0.12, z); g.rotation.y = ry; doorG.add(g);
    add(box(0.17, 0.11, 0.42), M.red, 0, 0.05, 0, g);
    add(box(0.19, 0.06, 0.46), M.white, 0, 0.0, 0, g, false);
    add(box(0.17, 0.16, 0.16), M.red, 0, 0.1, -0.13, g);
    return g;
  };
  shoe(-0.18, 0.62, 0.12); shoe(0.14, 0.66, -0.08);
  const tableG = new THREE.Group(); tableG.position.set(2.4, 0, 0.1); tableG.rotation.y = -0.45; scene.add(tableG);
  add(box(1.15, 0.09, 0.7), M.wood, 0, 0.78, 0, tableG);
  [[-0.48,-0.26],[0.48,-0.26],[-0.48,0.26],[0.48,0.26]].forEach(([lx,lz]) =>
    add(box(0.09, 0.78, 0.09), M.woodDark, lx, 0.39, lz, tableG, false));
  const phone = add(box(0.3, 0.05, 0.58), M.dark, -0.15, 0.86, 0, tableG);
  phone.rotation.y = 0.4;
  const phoneScreen = add(box(0.25, 0.02, 0.5), M.glow, -0.15, 0.89, 0, tableG, false);
  phoneScreen.rotation.y = 0.4; phoneScreen.castShadow = false;
  // kasur kecil jauh dari ponsel (sisi kiri belakang)
  const bedG = new THREE.Group(); bedG.position.set(-3.2, 0, 1.7); bedG.rotation.y = 0.9; scene.add(bedG);
  add(box(1.5, 0.32, 0.95), M.blue, 0, 0.28, 0, bedG);
  add(box(1.54, 0.14, 0.99), M.white, 0, 0.5, 0, bedG, false);
  add(box(0.45, 0.16, 0.6), M.cream, -0.45, 0.6, 0, bedG, false);
  add(box(0.12, 0.85, 0.95), M.woodDark, -0.78, 0.42, 0, bedG);

  // ---- kartu simbol/label ----
  const textCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const symbolCard = (txt, bg, fg, size = 0.62) => {
    const c = textCanvas(320, 320, (g, w, h) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 64); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = '900 170px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 10);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const labelCard = (txt, bg, fg, w = 1.05, fs = null) => {
    const c = textCanvas(760, 300, (g, cw, ch) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 58); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = `900 ${fs || (txt.length > 10 ? 62 : 92)}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.395),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const qCard = symbolCard('?', '#f2c14e', INK, 0.56);
  const fireCard = symbolCard('🔥', '#fdf6e3', INK, 0.66);
  const crossCard = symbolCard('✕', '#d9534f', '#ffffff', 0.5);
  const smallCard = labelCard('SISTEM KECIL', '#4d8a3a', '#ffffff', 1.5);
  const tenCard = labelCard('10 MENIT', '#147d8a', '#ffffff', 1.25);
  const envCard = labelCard('LINGKUNGAN ✓', '#7a5aa8', '#ffffff', 1.55);
  const mustCard = labelCard('"aku harus rajin"', '#fdf6e3', '#8a7a68', 1.7, 58);
  const iamCard = labelCard('"aku menepati janji"', '#f2c14e', INK, 1.85, 62);
  const checkCard = symbolCard('✓', '#4d8a3a', '#ffffff', 0.6);
  const heartCard = symbolCard('♥', '#e58bb1', '#ffffff', 0.56);

  // jam dinding (jarum bergerak, beat jam yang sama)
  const clockCanvas = document.createElement('canvas'); clockCanvas.width = 420; clockCanvas.height = 420;
  const clockTex = new THREE.CanvasTexture(clockCanvas); clockTex.colorSpace = THREE.SRGBColorSpace;
  const clockCard = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: clockTex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
  clockCard.castShadow = false; scene.add(clockCard);
  function drawClock(f) {
    const g = clockCanvas.getContext('2d');
    g.clearRect(0, 0, 420, 420);
    g.fillStyle = '#fdf6e3'; g.strokeStyle = INK; g.lineWidth = 16;
    g.beginPath(); g.arc(210, 210, 188, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.fillStyle = INK; g.beginPath();
      g.arc(210 + Math.sin(a) * 152, 210 - Math.cos(a) * 152, i % 3 === 0 ? 13 : 8, 0, 7); g.fill();
    }
    const mins = 360 + seg(f, 300, 380) * 10; // 06.00 -> 06.10
    const ha = (mins / 720) * Math.PI * 2, ma = ((mins % 60) / 60) * Math.PI * 2;
    g.strokeStyle = INK; g.lineCap = 'round';
    g.lineWidth = 22; g.beginPath(); g.moveTo(210, 210);
    g.lineTo(210 + Math.sin(ha) * 95, 210 - Math.cos(ha) * 95); g.stroke();
    g.lineWidth = 14; g.beginPath(); g.moveTo(210, 210);
    g.lineTo(210 + Math.sin(ma) * 140, 210 - Math.cos(ma) * 140); g.stroke();
    g.fillStyle = '#d9534f'; g.beginPath(); g.arc(210, 210, 17, 0, 7); g.fill();
    clockTex.needsUpdate = true;
  }

  // kalender streak (centang bertambah)
  const calCanvas = document.createElement('canvas'); calCanvas.width = 560; calCanvas.height = 640;
  const calTex = new THREE.CanvasTexture(calCanvas); calTex.colorSpace = THREE.SRGBColorSpace;
  const calBoard = new THREE.Group(); calBoard.position.set(1.5, 2.15, -1.7); scene.add(calBoard);
  add(box(1.42, 1.62, 0.08), M.woodDark, 0, 0, -0.05, calBoard);
  const calFace = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.49),
    new THREE.MeshBasicMaterial({ map: calTex }));
  calFace.position.z = 0.01; calBoard.add(calFace);
  add(box(0.09, 1.5, 0.09), M.woodDark, -0.5, -1.45, -0.06, calBoard);
  add(box(0.09, 1.5, 0.09), M.woodDark, 0.5, -1.45, -0.06, calBoard);
  function drawStreak(checks, holeAt = -1) {
    const g = calCanvas.getContext('2d');
    g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, 560, 640);
    g.fillStyle = '#d9534f'; g.fillRect(0, 0, 560, 104);
    g.fillStyle = '#ffffff'; g.font = '900 54px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('STREAK', 280, 72);
    for (let i = 0; i < 28; i++) {
      const cx = 62 + (i % 7) * 73, cy = 168 + Math.floor(i / 7) * 112;
      g.fillStyle = i < checks ? '#dff0d2' : '#f3ead8';
      g.strokeStyle = 'rgba(36,23,38,0.35)'; g.lineWidth = 5;
      g.beginPath(); g.roundRect(cx - 31, cy - 42, 62, 84, 14); g.fill(); g.stroke();
      if (i === holeAt) {
        g.strokeStyle = '#d9534f'; g.lineWidth = 11; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx - 17, cy - 17); g.lineTo(cx + 17, cy + 17);
        g.moveTo(cx + 17, cy - 17); g.lineTo(cx - 17, cy + 17); g.stroke();
      } else if (i < checks) {
        g.strokeStyle = '#4d8a3a'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(cx - 19, cy + 2); g.lineTo(cx - 5, cy + 19); g.lineTo(cx + 21, cy - 20); g.stroke();
      }
    }
    calTex.needsUpdate = true;
  }

  // confetti + debu
  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.07);
  const starMats = [M.yellow, M.teal, M.pink, M.red, M.green].map((m) => new THREE.MeshBasicMaterial({ color: m.color }));
  const srng = P.rng(99);
  for (let i = 0; i < 32; i++) {
    const s = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
    s.userData = { a: srng() * Math.PI * 2, r: 0.6 + srng() * 1.8, h: 3.6 + srng() * 2.0, sp: 0.6 + srng() * 1.4, ph: srng() * 7 };
    s.visible = false; scene.add(s); stars.push(s);
  }
  const dust = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.55 });
  const drng = P.rng(55);
  for (let i = 0; i < 22; i++) {
    const d = new THREE.Mesh(sph(0.022, 8), dustMat);
    d.userData = { x: -3.6 + drng() * 7.2, y: 0.4 + drng() * 4.2, z: -4.6 + drng() * 6, ph: drng() * 7 };
    scene.add(d); dust.push(d);
  }

  // hero bean-head
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.38, 28),
      new THREE.MeshBasicMaterial({ color: '#2e4a22', transparent: true, opacity: 0.3, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, h };
  };
  const hero = mkChar(1.35, 2.25);
  const HERO_OUTFIT = { tunic: '#147d8a', skin: '#f5c9a0', hair: '#2b211c' };

  // posisi hero di tangga per beat (indeks anak tangga pecahan)
  function stepAt(f) {
    const keys = [[0,0],[170,0],[250,1],[390,2],[550,3],[740,4.4],[900,5.4],[960,5.0],[1010,6],[1110,6.6],[1180,8],[1245,8]];
    for (let i = 0; i < keys.length - 1; i++) {
      const [fa, va] = keys[i], [fb, vb] = keys[i + 1];
      if (f >= fa && f <= fb) return lerp(va, vb, smoother((f - fa) / (fb - fa)));
    }
    return 8;
  }
  function poseAt(f) {
    if (f < 80) return { expr: f < 38 ? 'shock' : 'neutral', L: 'cheek', R: 'up', look: 0.4, tilt: -3 };
    if (f < 170) return { expr: 'stern', L: 'cross', R: 'point', look: 0.7, tilt: 2 };
    if (f < 250) return { expr: 'smile', L: 'hip', R: 'point', look: 0.6, tilt: -1.5 };
    if (f < 390) return { expr: 'grin', L: 'up', R: 'point', look: 0.7, tilt: -2 };
    if (f < 550) return { expr: 'smile', L: 'wave', R: 'point', look: -0.5, tilt: 1.5 };
    if (f < 740) return { expr: 'grin', L: 'up', R: 'wave', look: 0.6, tilt: -2 };
    if (f < 900) return { expr: f < 800 ? 'neutral' : 'grin', L: f < 800 ? 'cross' : 'cheek', R: f < 800 ? 'cheek' : 'thumb', look: 0.3, tilt: -1 };
    if (f < 1010) return { expr: f < 945 ? 'shock' : 'relief', L: 'cheek', R: 'up', look: 0.4, tilt: 2.5 };
    if (f < 1110) return { expr: 'relief', L: 'hang', R: 'cheek', look: 0.2, tilt: 2 };
    return { expr: f < 1180 ? 'grin' : 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };
  }

  const KEYS = [
    { f: 0,    p: [-0.75, 1.9, 5.6],  l: [-0.6, 1.5, 0.2] },
    { f: 80,   p: [-0.4, 2.1, 6.6],   l: [-0.35, 1.7, -0.4] },
    { f: 170,  p: [0.1, 2.7, 9.4],    l: [0.0, 2.1, -1.8] },
    { f: 250,  p: [0.0, 2.6, 8.4],    l: [0.0, 2.15, -1.5] },
    { f: 390,  p: [-0.15, 2.7, 7.8],  l: [-0.1, 2.25, -1.2] },
    { f: 550,  p: [0.1, 2.9, 7.6],    l: [0.1, 2.5, -1.3] },
    { f: 740,  p: [0.15, 3.2, 7.9],   l: [0.15, 2.8, -1.6] },
    { f: 900,  p: [0.1, 3.5, 7.6],    l: [0.1, 3.1, -1.7] },
    { f: 1010, p: [0.0, 3.7, 7.4],    l: [0.05, 3.3, -1.9] },
    { f: 1110, p: [-0.1, 3.9, 7.0],   l: [0.0, 3.5, -2.1] },
    { f: 1180, p: [-0.25, 4.2, 6.2],  l: [-0.1, 3.9, -2.3] },
    { f: 1245, p: [-0.05, 4.35, 7.0], l: [0.0, 4.0, -2.4] },
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    camera.position.set(
      lerp(a.p[0], b.p[0], t) + Math.sin(f * 0.021) * 0.02,
      lerp(a.p[1], b.p[1], t) + Math.cos(f * 0.017) * 0.015,
      lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
    camera.rotation.z += Math.sin(f * 0.013) * 0.004;
  }

  // ---- karakter anime CHIBI (skill kartun_chibi): kepala besar, mata
  // sparkly, blush, kuncir dua pink, gaun mint polkadot, outline cokelat ----
  function drawChibi(ch, f, pose, seed) {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, seed);
    const bob = (id.bob + (pose.hop || 0)) * 900;
    const cx = 300, hy = 330 + bob;              // pusat kepala raksasa
    const OUT = '#6b4630';
    g.lineJoin = 'round'; g.lineCap = 'round';
    const ell = (x, y, rx, ry, fill, lw = 0) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7);
      g.fillStyle = fill; g.fill();
      if (lw) { g.strokeStyle = OUT; g.lineWidth = lw; g.stroke(); }
    };
    const limb = (x1, y1, x2, y2, wdt, col) => {
      g.strokeStyle = OUT; g.lineWidth = wdt + 9;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = wdt;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    // kuncir dua di belakang
    const sway = Math.sin(f * 0.12) * 14;
    [-1, 1].forEach((sd) => {
      ell(cx + sd * 218, hy + 95 + sway * sd * 0.3, 78, 185, '#f78fb8', 9);
      ell(cx + sd * 205, hy + 40, 34, 90, '#ffb3d1');
      ell(cx + sd * 185, hy - 118, 40, 34, '#ff5d8f', 7);   // pita
      ell(cx + sd * 150, hy - 132, 26, 20, '#ff8fab', 6);
    });
    // kaki mungil + sepatu
    limb(cx - 52, 838 + bob, cx - 62, 928, 34, '#ffe3d3');
    limb(cx + 52, 838 + bob, cx + 66, 928, 34, '#ffe3d3');
    ell(cx - 70, 942, 52, 26, '#ff5d8f', 8);
    ell(cx + 74, 942, 52, 26, '#ff5d8f', 8);
    // lengan mungil per pose
    const armY = 640 + bob;
    const arm = (side, kind) => {
      const sx = cx + side * 105;
      let ex = sx + side * 78, ey = armY + 105;
      if (kind === 'up' || kind === 'wave') { ex = sx + side * 95; ey = armY - 130 + Math.sin(f * 0.5) * (kind === 'wave' ? 22 : 6); }
      if (kind === 'point') { ex = sx + side * 135; ey = armY - 25; }
      if (kind === 'cheek') { ex = cx + side * 150; ey = hy + 95; }
      if (kind === 'cross') { ex = cx - side * 55; ey = armY + 78; }
      if (kind === 'thumb') { ex = sx + side * 92; ey = armY - 62; }
      if (kind === 'hip') { ex = sx + side * 88; ey = armY + 62; }
      limb(sx, armY, ex, ey, 36, '#ffe3d3');
      ell(ex, ey, 30, 30, '#ffe3d3', 7);
      if (kind === 'thumb') limb(ex, ey - 8, ex + side * 6, ey - 52, 20, '#ffe3d3');
    };
    // gaun mint polkadot (badan mungil)
    g.beginPath();
    g.moveTo(cx - 88, 585 + bob); g.lineTo(cx + 88, 585 + bob);
    g.lineTo(cx + 155, 855 + bob); g.quadraticCurveTo(cx, 895 + bob, cx - 155, 855 + bob);
    g.closePath(); g.fillStyle = '#8fe3cf'; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 9; g.stroke();
    g.fillStyle = '#ffffff';
    [[-70,660],[35,640],[-15,725],[80,745],[-95,780],[45,815],[-45,835]].forEach(([dx,dy]) => {
      g.beginPath(); g.arc(cx + dx, dy + bob, 17, 0, 7); g.fill();
    });
    ell(cx, 600 + bob, 58, 26, '#ffffff', 7);      // kerah
    arm(-1, pose.L); arm(1, pose.R);
    // kepala besar
    ell(cx, hy, 212, 198, '#ffe9dc', 10);
    // poni rambut pink berhelai
    g.beginPath();
    g.moveTo(cx - 212, hy - 40);
    g.quadraticCurveTo(cx - 215, hy - 215, cx, hy - 222);
    g.quadraticCurveTo(cx + 215, hy - 215, cx + 212, hy - 40);
    g.quadraticCurveTo(cx + 150, hy - 118, cx + 105, hy - 62);
    g.quadraticCurveTo(cx + 55, hy - 128, cx, hy - 70);
    g.quadraticCurveTo(cx - 55, hy - 128, cx - 105, hy - 62);
    g.quadraticCurveTo(cx - 150, hy - 118, cx - 212, hy - 40);
    g.closePath(); g.fillStyle = '#f78fb8'; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 9; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 13;
    g.beginPath(); g.arc(cx - 40, hy - 150, 105, Math.PI * 1.12, Math.PI * 1.5); g.stroke();
    ell(cx + 128, hy - 168, 17, 17, '#fff3b0', 5);  // jepit bintang-ish
    // mata sparkly besar
    const blink = blinkAt(f, seed);
    const look = (pose.look || 0) * 16;
    [-88, 88].forEach((dx) => {
      const ex = cx + dx + look, ey = hy + 28;
      if (pose.expr === 'laugh' || blink > 0.6) {
        g.strokeStyle = OUT; g.lineWidth = 13;
        g.beginPath(); g.arc(ex, ey + 12, 42, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else {
        ell(ex, ey, 44, 62, '#ffffff', 8);
        ell(ex, ey + 8, 34, 50, '#7a4a9e');
        ell(ex, ey + 14, 19, 30, '#2b1a3a');
        ell(ex - 12, ey - 16, 13, 17, '#ffffff');
        ell(ex + 13, ey + 24, 8, 10, '#ffffff');
        ell(ex + 16, ey - 30, 6, 6, '#ffe9a8');
        g.strokeStyle = OUT; g.lineWidth = 11;
        g.beginPath(); g.arc(ex, ey - 4, 47, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
        limb(ex - 44, ey - 34, ex - 62, ey - 52, 9, OUT);
        limb(ex + 44, ey - 34, ex + 62, ey - 52, 9, OUT);
      }
    });
    // alis + blush berlapis
    g.strokeStyle = '#a85d7a'; g.lineWidth = 9;
    const browY = pose.expr === 'shock' ? hy - 78 : pose.expr === 'stern' ? hy - 52 : hy - 64;
    [-88, 88].forEach((dx) => {
      g.beginPath(); g.moveTo(cx + dx - 34, browY + (pose.expr === 'stern' ? (dx < 0 ? 12 : 12) : 0));
      g.quadraticCurveTo(cx + dx, browY - 14, cx + dx + 34, browY); g.stroke();
    });
    [-138, 138].forEach((dx) => {
      ell(cx + dx, hy + 88, 46, 25, 'rgba(255,130,165,0.55)');
      ell(cx + dx, hy + 88, 28, 15, 'rgba(255,95,143,0.5)');
    });
    // mulut kecil per ekspresi
    const my = hy + 112;
    g.strokeStyle = OUT; g.fillStyle = '#c9503f'; g.lineWidth = 10;
    if (pose.expr === 'shock') { ell(cx, my + 8, 24, 32, '#8a3b4a', 8); ell(cx, my + 24, 14, 12, '#ff8fab'); }
    else if (pose.expr === 'laugh' || pose.expr === 'grin') {
      g.beginPath(); g.arc(cx, my - 16, 44, Math.PI * 0.12, Math.PI * 0.88); g.closePath();
      g.fillStyle = '#8a3b4a'; g.fill(); g.stroke();
      ell(cx, my + 14, 24, 13, '#ff8fab');
      g.fillStyle = '#ffffff'; g.fillRect(cx - 38, my - 14, 76, 15);
    } else if (pose.expr === 'stern') {
      g.beginPath(); g.moveTo(cx - 26, my + 12); g.quadraticCurveTo(cx, my - 4, cx + 26, my + 12); g.stroke();
    } else {
      g.beginPath(); g.arc(cx, my - 12, 30, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
      if (pose.expr === 'relief') ell(cx + 150, hy - 30, 13, 20, '#a8dcff', 5);
    }
    ch.tex.needsUpdate = true;
  }

  const drawChar = (ch, f, outfit, pose, seed) => {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, seed);
    T.romanFront(new T.Pen(g), outfit, {
      expr: pose.expr, blink: blinkAt(f, seed), look: pose.look, seed,
      L: pose.L, R: pose.R, tilt: pose.tilt + id.tilt, headTilt: id.headTilt,
      bob: id.bob + (pose.hop || 0), wv: f * 0.35,
    });
    ch.tex.needsUpdate = true;
  };
  const faceCam = (mesh) => {
    mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
  };
  const placeCard = (card, f, x, y, z, inn) => {
    card.visible = inn > 0.01;
    card.position.set(x, y + Math.sin(f * 0.14) * 0.045, z);
    card.scale.setScalar(Math.max(0.001, inn));
    if (card.visible) faceCam(card);
  };

  function renderFrame(f) {
    camAt(f);
    // matahari berganti hari: busur kecil berulang tiap beat
    const dayP = (f % 210) / 210;
    sunBall.position.set(lerp(-3.8, 3.8, dayP), 5.6 + Math.sin(dayP * Math.PI) * 1.7, -8.5);
    const sad = seg(f, 890, 930) * (1 - seg(f, 955, 1010));
    const warm = seg(f, 1110, 1190);
    sun.intensity = lerp(2.5, 2.05, sad);
    sun.color.set(sad > 0.5 ? '#e3e9f5' : '#ffe9bd');
    hemi.intensity = lerp(1.2, 1.02, sad) + warm * 0.05;
    warmLight.intensity = warm * 12;

    // hero naik tangga
    const si = stepAt(f);
    const i0 = Math.floor(si), i1 = Math.min(STEPS - 1, i0 + 1), fr = si - i0;
    const pa = stepPos(i0), pb = stepPos(i1);
    const climbHop = Math.sin(fr * Math.PI) * 0.13;
    const payHop = f >= 1185 ? Math.abs(Math.sin((f - 1185) * 0.2)) * 0.07 * (1 - ramp(f, 1215, 1242)) : 0;
    const slip = seg(f, 905, 935) * (1 - seg(f, 950, 1000));
    const pose = poseAt(f);
    drawChibi(hero, f, { ...pose, hop: (climbHop + payHop) * 0.7 }, 5);
    hero.mesh.position.set(lerp(pa.x, pb.x, fr) - 0.15,
      lerp(pa.y, pb.y, fr) + 0.14 + hero.h / 2 + climbHop + payHop - slip * 0.22,
      lerp(pa.z, pb.z, fr));
    hero.mesh.rotation.z = slip * 0.16;
    hero.blob.position.set(hero.mesh.position.x, lerp(pa.y, pb.y, fr) + 0.16, hero.mesh.position.z);
    hero.blob.scale.x = 1 - (climbHop + payHop) * 1.2;
    faceCam(hero.mesh);
    hero.mesh.rotation.z = slip * 0.16;

    // kartu hook + motivasi meledak disilang
    placeCard(qCard, f, 0.35, 2.7 + seg(f, 75, 100) * 1.2, 0.3,
      back(ramp(f, 8, 26)) * (1 - seg(f, 75, 100)));
    const fireIn = back(ramp(f, 88, 112)) * (1 - seg(f, 205, 240));
    placeCard(fireCard, f, 0.85, 3.15, -0.5, fireIn * (1 + Math.sin(f * 0.4) * 0.08));
    placeCard(crossCard, f, 0.85, 3.15, -0.35,
      back(ramp(f, 128, 148)) * (1 - seg(f, 205, 240)));
    // sistem kecil + 10 menit + jam
    placeCard(smallCard, f, 0, 4.35, -2.6, back(ramp(f, 185, 212)) * (1 - seg(f, 320, 355)));
    placeCard(tenCard, f, -1.15, 3.6, -1.3, back(ramp(f, 262, 288)) * (1 - seg(f, 405, 438)));
    drawClock(f);
    placeCard(clockCard, f, 1.25, 3.55, -1.5, back(ramp(f, 322, 348)) * (1 - seg(f, 470, 505)));
    // lingkungan
    placeCard(envCard, f, 0, 4.5, -2.7, back(ramp(f, 402, 428)) * (1 - seg(f, 545, 580)));
    const envPulse = 1 + Math.sin(f * 0.25) * 0.04 * seg(f, 430, 470) * (1 - seg(f, 530, 560));
    doorG.scale.setScalar(envPulse);
    phoneScreen.material = (f % 60 < 30) ? M.glow : M.dark;
    // kalender streak: centang bertambah, satu bolong, lanjut lagi
    let checks = 0;
    if (f >= 565) checks = Math.min(14, Math.floor(seg(f, 565, 730) * 14) + (f >= 565 ? 1 : 0));
    if (f >= 900) checks = 15;
    if (f >= 960) checks = 16 + Math.floor(seg(f, 960, 1180) * 8);
    drawStreak(Math.min(24, checks), f >= 900 && f < 960 ? 14 : -1);
    const calIn = back(ramp(f, 552, 582)) * (1 - seg(f, 1005, 1045)) + back(ramp(f, 1095, 1125)) * 0.85;
    calBoard.visible = calIn > 0.01;
    calBoard.scale.setScalar(Math.max(0.001, Math.min(1, calIn)));
    calBoard.position.y = 2.15 + Math.sin(f * 0.1) * 0.03 + seg(f, 1095, 1180) * 1.15;
    calBoard.rotation.y = Math.atan2(camera.position.x - calBoard.position.x,
      camera.position.z - calBoard.position.z) * 0.6;
    placeCard(heartCard, f, 1.5, 3.65, -1.55,
      back(ramp(f, 665, 692)) * (1 - seg(f, 760, 795)) + back(ramp(f, 1155, 1182)));
    // identitas
    placeCard(mustCard, f, 0.1, 4.75, -2.5, back(ramp(f, 745, 772)) * (1 - seg(f, 822, 852)));
    placeCard(iamCard, f, 0.1, 4.85, -2.5, back(ramp(f, 812, 842)) * (1 - seg(f, 985, 1020)));
    placeCard(checkCard, f, 0.55, 4.35, -2.2,
      back(ramp(f, 855, 882)) * (1 - seg(f, 960, 990)) + back(ramp(f, 1115, 1142)) * (1 - seg(f, 1170, 1200)));
    // retakan anak tangga bolong
    crack.visible = f >= 900;
    crack.scale.y = 0.4 + seg(f, 900, 940) * 0.6;
    // anak tangga aktif berdenyut lembut
    stepMeshes.forEach((g, i) => {
      const active = Math.abs(i - si) < 0.6 ? 1 + Math.sin(f * 0.22) * 0.012 : 1;
      g.scale.set(active, 1, active);
    });
    summitFlag.rotation.y = Math.sin(f * 0.16) * 0.4;
    trophy.rotation.y = seg(f, 1140, 1245) * Math.PI * 2;
    trophy.position.y = 0.2 + Math.abs(Math.sin(f * 0.14)) * 0.06 * seg(f, 1150, 1200);
    clouds.forEach((c, i) => { c.position.x += Math.sin(f * 0.004 + i * 2) * 0.0016; });
    trees.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.012; });
    dust.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.02 + u.ph) * 0.16,
        u.y + Math.sin(f * 0.015 + u.ph * 2) * 0.13, u.z);
    });
    const starT = ramp(f, 1160, 1245);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 1160) / 30;
      s.position.set(top.x + Math.cos(u.a + tt * u.sp) * u.r,
        u.h + Math.sin(tt * 2.2 + u.ph) * 0.22, top.z - 0.4 + Math.sin(u.a + tt * u.sp) * u.r * 0.45);
      s.rotation.set(f * 0.06 + u.ph, f * 0.08, 0);
      s.scale.setScalar(Math.min(1, starT * 4) * (0.8 + Math.sin(f * 0.25 + u.ph) * 0.25));
    });
    renderer.render(scene, camera);
  }
  return { renderFrame };
}
