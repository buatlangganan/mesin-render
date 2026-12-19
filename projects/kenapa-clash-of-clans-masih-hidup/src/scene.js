// Desa strategi GENERIK buatan sendiri (three.js) + karakter 2D bean-head
// (canvas toon kit cartoon_short) sebagai kartu billboard. Tanpa aset/logo
// resmi game mana pun. Seluruh state murni fungsi frame: deterministik.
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
  scene.background = new THREE.Color('#bfe3f2');
  scene.fog = new THREE.Fog('#cfe9f4', 14, 34);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  const grad = (() => { const d = new Uint8Array([110, 110, 110, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    grass: texM(P.plaster(61, 90), 6, 6, '#8fce62'),
    grassDark: toon({ color: '#6db34c' }),
    stone: texM(P.plaster(62, 30), 1.6, 1.6, '#cfc8bd'),
    stoneDark: toon({ color: '#9a927f' }),
    wood: texM(P.beam(63, [36, 42, 38]), 1, 1),
    woodDark: toon({ color: '#6b4630' }),
    roofRed: toon({ color: '#c9503f' }), roofBlue: toon({ color: '#4f7fb8' }),
    roofPurple: toon({ color: '#7a5aa8' }),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), green: toon({ color: '#4d8a3a' }),
    leaf: toon({ color: '#4f9a44' }), leafDark: toon({ color: '#35702e' }),
    trunk: toon({ color: '#7a5233' }),
    white: toon({ color: '#f7f2e6' }), blue: toon({ color: '#4f7fb8' }),
    pink: toon({ color: '#e58bb1' }), purple: toon({ color: '#7a5aa8' }),
    gold: toon({ color: '#e8b93e' }), dark: toon({ color: '#2b2f3a' }),
    cream: texM(P.plaster(64, 160), 1.4, 1.4, '#ffe9c9'),
    path: texM(P.plaster(65, 60), 2, 4, '#e3d3ae'),
    glow: new THREE.MeshBasicMaterial({ color: '#ffe9a8' }),
  };

  const inkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.5 });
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
  const cone = (r, h, s = 4) => new THREE.ConeGeometry(r, h, s);

  // ---- cahaya ----
  const hemi = new THREE.HemisphereLight('#fff6e0', '#6d8a52', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe9bd', 2.5);
  sun.position.set(-5, 8, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -3;
  scene.add(sun); scene.add(sun.target);
  const warmLight = new THREE.PointLight('#ffd98a', 0, 10, 1.5);
  warmLight.position.set(0, 3.4, 1.5); scene.add(warmLight);

  // matahari + awan
  const sunBall = add(sph(0.55), M.glow, -3.4, 5.6, -7.5, scene, false); sunBall.castShadow = false;
  const clouds = [];
  const cloud = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    [[0, 0, 0, 0.5], [-0.55, -0.08, 0, 0.36], [0.55, -0.06, 0, 0.4], [0.1, 0.22, 0, 0.38]]
      .forEach(([cx, cy, cz, r]) => { const b = add(sph(r), M.white, cx, cy, cz, g, false); b.castShadow = false; b.scale.y = 0.62; });
    clouds.push(g); return g;
  };
  cloud(-2.6, 5.0, -6.5, 1.1); cloud(2.9, 5.5, -7, 1.35); cloud(0.4, 6.1, -8, 1.6);

  // ---- tanah desa ----
  const ground = add(box(16, 0.2, 16), M.grass, 0, -0.1, -1); ground.castShadow = false;
  const plaza = add(cyl(2.5, 2.5, 0.06, 40), M.path, 0, 0.03, -1.6, scene, false);
  plaza.scale.z = 0.82;
  add(box(1.1, 0.05, 5.2), M.path, 0, 0.025, 1.9, scene, false).castShadow = false;
  // petak rumput gelap + bunga
  const frng = P.rng(31);
  for (let i = 0; i < 26; i++) {
    const x = -4.6 + frng() * 9.2, z = -5 + frng() * 8.4;
    if (Math.abs(x) < 2.7 && z > -4.4 && z < 1.2) continue;
    const patch = add(cyl(0.32 + frng() * 0.4, 0.32 + frng() * 0.4, 0.03, 14), M.grassDark, x, 0.02, z, scene, false);
    patch.castShadow = false;
  }
  const flowerMats = [M.pink, M.yellow, M.white, M.red];
  for (let i = 0; i < 34; i++) {
    const x = -4.8 + frng() * 9.6, z = -5.2 + frng() * 9;
    if (Math.abs(x) < 2.4 && z > -4.2 && z < 1.0) continue;
    add(cyl(0.016, 0.016, 0.16, 6), M.leafDark, x, 0.08, z, scene, false).castShadow = false;
    add(sph(0.055, 10), flowerMats[i % 4], x, 0.19, z, scene, false).castShadow = false;
  }

  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    add(cyl(0.11, 0.16, 0.85), M.trunk, 0, 0.42, 0, g);
    [[0, 1.3, 0, 0.62], [-0.45, 1.0, 0.1, 0.42], [0.45, 1.05, -0.08, 0.44], [0.05, 1.72, 0, 0.42]]
      .forEach(([bx, by, bz, r], i) => add(sph(r), i % 2 ? M.leafDark : M.leaf, bx, by, bz, g, false));
    return g;
  };
  const trees = [tree(-3.6, -3.4, 1.25), tree(3.7, -3.1, 1.15), tree(-4.2, -0.6, 1.0),
    tree(4.3, -0.2, 1.05), tree(-3.1, 1.6, 0.85), tree(3.3, 1.9, 0.8), tree(-2.2, -5.2, 1.4), tree(2.4, -5.4, 1.3)];

  // ---- balai kota generik (hero bangunan, bisa upgrade) ----
  const hall = new THREE.Group(); hall.position.set(0, 0, -3.35); scene.add(hall);
  add(box(2.3, 0.35, 2.0), M.stoneDark, 0, 0.17, 0, hall);
  add(box(1.9, 1.35, 1.65), M.cream, 0, 1.02, 0, hall);
  [[-0.85, -0.72], [0.85, -0.72], [-0.85, 0.72], [0.85, 0.72]].forEach(([cx, cz]) =>
    add(box(0.3, 1.5, 0.3), M.stone, cx, 1.1, cz, hall));
  const hallRoof = add(cone(1.72, 1.05, 4), M.roofRed, 0, 2.22, 0, hall);
  hallRoof.rotation.y = Math.PI / 4;
  add(cyl(0.05, 0.05, 0.85, 8), M.woodDark, 0, 3.05, 0, hall, false);
  const hallFlag = add(box(0.52, 0.3, 0.03), M.teal, 0.28, 3.32, 0, hall, false);
  add(box(0.62, 0.95, 0.08), M.woodDark, 0, 0.82, 0.86, hall);
  add(sph(0.05, 10), M.gold, 0.2, 0.82, 0.92, hall, false);
  [[-0.62, 1.25], [0.62, 1.25]].forEach(([wx, wy]) => {
    add(box(0.4, 0.5, 0.06), M.woodDark, wx, wy, 0.84, hall);
    add(box(0.3, 0.4, 0.04), M.glow, wx, wy, 0.88, hall, false).castShadow = false;
  });
  // perisai generik di depan balai (bukan logo siapa pun)
  const shield = add(cyl(0.34, 0.34, 0.07, 24), M.gold, 0, 1.78, 0.9, hall);
  shield.rotation.x = Math.PI / 2;
  const shieldIn = add(cyl(0.22, 0.22, 0.08, 24), M.red, 0, 1.78, 0.91, hall, false);
  shieldIn.rotation.x = Math.PI / 2;

  // ---- menara pemanah generik ----
  const tower = (x, z, roofMat) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(cyl(0.52, 0.66, 1.7, 10), M.stone, 0, 0.85, 0, g);
    add(cyl(0.72, 0.6, 0.32, 10), M.wood, 0, 1.86, 0, g);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add(box(0.16, 0.3, 0.1), M.woodDark, Math.cos(a) * 0.64, 2.12, Math.sin(a) * 0.64, g, false)
        .rotation.y = -a;
    }
    const roof = add(cone(0.78, 0.72, 10), roofMat, 0, 2.62, 0, g);
    add(box(0.26, 0.4, 0.05), M.dark, 0, 1.25, 0.6, g, false);
    return g;
  };
  tower(-2.55, -3.0, M.roofBlue);
  tower(2.55, -3.0, M.roofPurple);

  // ---- rumah + gudang emas generik ----
  const house = (x, z, roofMat, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    add(box(1.05, 0.8, 0.95), M.cream, 0, 0.4, 0, g);
    const roof = add(cone(0.92, 0.62, 4), roofMat, 0, 1.11, 0, g); roof.rotation.y = Math.PI / 4;
    add(box(0.34, 0.55, 0.06), M.woodDark, 0, 0.28, 0.5, g);
    add(box(0.26, 0.26, 0.05), M.glow, 0.32, 0.55, 0.5, g, false).castShadow = false;
    return g;
  };
  house(-2.9, -1.35, M.roofRed, 0.25);
  house(3.0, -1.5, M.teal, -0.3);
  house(-3.35, 0.75, M.roofBlue, 0.5);
  const vault = new THREE.Group(); vault.position.set(2.75, 0, 0.55); scene.add(vault);
  add(cyl(0.55, 0.62, 0.95, 14), M.stone, 0, 0.48, 0, vault);
  add(cyl(0.48, 0.48, 0.16, 14), M.gold, 0, 1.0, 0, vault);
  [[-0.25, 1.14, 0.1], [0.2, 1.16, -0.12], [0.02, 1.2, 0.22]].forEach(([cx, cy, cz]) =>
    add(cyl(0.13, 0.13, 0.07, 14), M.gold, cx, cy, cz, vault, false));
  // tong + peti
  [[-2.1, 0.9], [-1.75, 1.15], [2.0, -2.2]].forEach(([x, z]) => {
    add(cyl(0.24, 0.2, 0.5, 12), M.wood, x, 0.25, z);
    add(cyl(0.25, 0.25, 0.07, 12), M.woodDark, x, 0.38, z, scene, false);
  });
  add(box(0.55, 0.42, 0.45), M.wood, 1.85, 0.21, 1.05).rotation.y = 0.4;

  // ---- tembok keliling (segmen tumbuh saat beat base) ----
  const wallSegs = [];
  const wallSeg = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    add(box(0.92, 0.78, 0.3), M.stone, 0, 0.39, 0, g);
    add(box(0.98, 0.14, 0.38), M.stoneDark, 0, 0.85, 0, g);
    [-0.32, 0, 0.32].forEach((cx) => add(box(0.18, 0.2, 0.34), M.stone, cx, 1.0, 0, g, false));
    wallSegs.push(g); return g;
  };
  for (let i = 0; i < 5; i++) wallSeg(-1.9 + i * 0.95, -4.85, 0);
  for (let i = 0; i < 4; i++) { wallSeg(-2.85, -3.9 + i * 0.95, Math.PI / 2); wallSeg(2.85, -3.9 + i * 0.95, Math.PI / 2); }
  wallSeg(-1.9, 0.55, 0); wallSeg(-0.95, 0.55, 0); wallSeg(0.95, 0.55, 0); wallSeg(1.9, 0.55, 0);

  // bendera clan di tiang (kain bergoyang)
  const flags = [];
  const flagPole = (x, z, mat) => {
    add(cyl(0.035, 0.045, 2.0, 8), M.woodDark, x, 1.0, z, scene, false);
    const f = add(box(0.62, 0.38, 0.03), mat, x + 0.33, 1.78, z, scene, false);
    flags.push(f); return f;
  };
  flagPole(-1.55, -1.9, M.red); flagPole(1.55, -1.9, M.blue);
  flagPole(-1.9, 0.2, M.teal); flagPole(1.9, 0.2, M.purple);

  // ---- kartu simbol/label (canvas billboard) ----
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
  const labelCard = (txt, bg, fg, w = 1.05) => {
    const c = textCanvas(640, 300, (g, cw, ch) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 58); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = `900 ${txt.length > 8 ? 72 : 100}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.47),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const qCard = symbolCard('?', '#f2c14e', INK, 0.56);
  const updateCard = labelCard('⬆ UPDATE', '#4d8a3a', '#ffffff', 1.15);
  const eventCard = labelCard('🎁 EVENT', '#d9534f', '#ffffff', 1.05);
  const warCard = labelCard('⚔ CLAN WAR', '#7a5aa8', '#ffffff', 1.3);
  const heartCard = symbolCard('♥', '#e58bb1', '#ffffff', 0.58);
  const checkCard = symbolCard('✓', '#4d8a3a', '#ffffff', 0.6);
  const lvlCard = labelCard('Lv +1', '#f2c14e', INK, 0.78);

  // kalender tahun berganti (canvas dinamis, teks terbaca benar)
  const calCanvas = document.createElement('canvas'); calCanvas.width = 420; calCanvas.height = 420;
  const calTex = new THREE.CanvasTexture(calCanvas); calTex.colorSpace = THREE.SRGBColorSpace;
  const calCard = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: calTex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
  calCard.castShadow = false; scene.add(calCard);
  function drawCalendar(year) {
    const g = calCanvas.getContext('2d');
    g.clearRect(0, 0, 420, 420);
    g.fillStyle = '#fdf6e3'; g.strokeStyle = INK; g.lineWidth = 14;
    g.beginPath(); g.roundRect(16, 16, 388, 388, 48); g.fill(); g.stroke();
    g.fillStyle = '#d9534f'; g.beginPath(); g.roundRect(16, 16, 388, 104, 48); g.fill();
    g.fillRect(16, 72, 388, 48);
    g.fillStyle = '#ffffff'; g.font = '900 56px system-ui, sans-serif';
    g.textAlign = 'center'; g.fillText('TAHUN', 210, 88);
    g.fillStyle = INK; g.font = '900 128px system-ui, sans-serif';
    g.fillText(String(year), 210, 282);
    g.fillStyle = '#8a7a68'; g.font = '700 40px system-ui, sans-serif';
    g.fillText('desa tetap ramai', 210, 356);
    calTex.needsUpdate = true;
  }

  // papan strategi (peta mini + panah serangan, insert beat gameplay)
  const mapCanvas = document.createElement('canvas'); mapCanvas.width = 720; mapCanvas.height = 720;
  const mapTex = new THREE.CanvasTexture(mapCanvas); mapTex.colorSpace = THREE.SRGBColorSpace;
  const mapBoard = new THREE.Group(); mapBoard.position.set(1.02, 1.55, -0.9); scene.add(mapBoard);
  add(box(1.5, 1.5, 0.08), M.woodDark, 0, 0, -0.04, mapBoard);
  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36),
    new THREE.MeshBasicMaterial({ map: mapTex }));
  mapFace.position.z = 0.01; mapBoard.add(mapFace);
  add(box(0.09, 1.0, 0.09), M.woodDark, -0.55, -1.2, -0.05, mapBoard);
  add(box(0.09, 1.0, 0.09), M.woodDark, 0.55, -1.2, -0.05, mapBoard);
  function drawMap(f) {
    const g = mapCanvas.getContext('2d');
    g.fillStyle = '#9ed67a'; g.fillRect(0, 0, 720, 720);
    g.strokeStyle = 'rgba(36,23,38,0.18)'; g.lineWidth = 4;
    for (let i = 1; i < 6; i++) {
      g.beginPath(); g.moveTo(i * 120, 0); g.lineTo(i * 120, 720); g.stroke();
      g.beginPath(); g.moveTo(0, i * 120); g.lineTo(720, i * 120); g.stroke();
    }
    // tembok + balai di peta
    g.strokeStyle = '#8a8272'; g.lineWidth = 26;
    g.strokeRect(190, 150, 340, 340);
    g.fillStyle = '#c9503f'; g.beginPath();
    g.moveTo(360, 210); g.lineTo(450, 330); g.lineTo(270, 330); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#ffe9c9'; g.fillRect(300, 330, 120, 95); g.strokeRect(300, 330, 120, 95);
    [[215, 175], [505, 175], [215, 465], [505, 465]].forEach(([x, y]) => {
      g.fillStyle = '#4f7fb8'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    });
    // panah serangan muncul bergantian
    const arrows = [
      { x1: 90, y1: 640, x2: 280, y2: 480, at: 735 },
      { x1: 360, y1: 680, x2: 360, y2: 520, at: 765 },
      { x1: 630, y1: 640, x2: 450, y2: 480, at: 795 },
    ];
    arrows.forEach((a) => {
      const p = seg(f, a.at, a.at + 26);
      if (p <= 0) return;
      const x2 = lerp(a.x1, a.x2, p), y2 = lerp(a.y1, a.y2, p);
      g.strokeStyle = '#d9534f'; g.lineWidth = 17; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a.x1, a.y1); g.lineTo(x2, y2); g.stroke();
      const ang = Math.atan2(y2 - a.y1, x2 - a.x1);
      g.fillStyle = '#d9534f'; g.beginPath();
      g.moveTo(x2 + Math.cos(ang) * 34, y2 + Math.sin(ang) * 34);
      g.lineTo(x2 + Math.cos(ang + 2.5) * 30, y2 + Math.sin(ang + 2.5) * 30);
      g.lineTo(x2 + Math.cos(ang - 2.5) * 30, y2 + Math.sin(ang - 2.5) * 30);
      g.closePath(); g.fill();
      g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(a.x1, a.y1, 21, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    });
    g.fillStyle = INK; g.font = '900 46px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('STRATEGI', 360, 76);
    mapTex.needsUpdate = true;
  }

  // bintang confetti payoff + debu/serbuk sari
  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.07);
  const starMats = [M.yellow, M.teal, M.pink, M.red, M.green].map((m) =>
    new THREE.MeshBasicMaterial({ color: m.color }));
  const srng = P.rng(99);
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
    s.userData = { a: srng() * Math.PI * 2, r: 0.6 + srng() * 1.7, h: 1.5 + srng() * 1.9, sp: 0.6 + srng() * 1.4, ph: srng() * 7 };
    s.visible = false; scene.add(s); stars.push(s);
  }
  const dust = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.55 });
  const drng = P.rng(55);
  for (let i = 0; i < 22; i++) {
    const d = new THREE.Mesh(sph(0.022, 8), dustMat);
    d.userData = { x: -3.4 + drng() * 6.8, y: 0.4 + drng() * 3.4, z: -4.4 + drng() * 5.4, ph: drng() * 7 };
    scene.add(d); dust.push(d);
  }

  // ---- karakter bean-head: hero + kawan clan ----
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
  const mates = [
    { ...mkChar(0.95, 1.58), outfit: { tunic: '#d9534f', skin: '#e8b58c', hair: '#17120f' }, seed: 11, x: 0.85, z: -0.35 },
    { ...mkChar(0.95, 1.58), outfit: { tunic: '#f2c14e', skin: '#f5c9a0', hair: '#5a3a22' }, seed: 17, x: 1.55, z: -1.15 },
    { ...mkChar(0.95, 1.58), outfit: { tunic: '#7a5aa8', skin: '#c98d64', hair: '#2b211c' }, seed: 23, x: -1.8, z: -1.2 },
  ];
  const HERO_OUTFIT = { tunic: '#147d8a', skin: '#f5c9a0', hair: '#2b211c' };

  function poseAt(f) {
    if (f < 95) return { expr: f < 40 ? 'shock' : 'neutral', L: 'cheek', R: 'up', look: 0.4, tilt: -3 };
    if (f < 225) return { expr: 'smile', L: 'hip', R: 'point', look: 0.8, tilt: 1.5 };
    if (f < 410) return { expr: 'grin', L: 'up', R: 'point', look: 0.6, tilt: -2 };
    if (f < 610) return { expr: 'grin', L: 'wave', R: 'up', look: 0.35, tilt: -2.5 };
    if (f < 710) return { expr: f < 645 ? 'stern' : 'relief', L: 'cross', R: 'cheek', look: 0.3, tilt: 1 };
    if (f < 845) return { expr: 'smile', L: 'hip', R: 'point', look: 0.85, tilt: 1 };
    if (f < 990) return { expr: 'relief', L: 'cheek', R: 'wave', look: 0.45, tilt: 2 };
    if (f < 1090) return { expr: 'grin', L: 'wave', R: 'up', look: 0.3, tilt: -2 };
    return { expr: f < 1180 ? 'grin' : 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };
  }

  // ---- kamera ----
  const KEYS = [
    { f: 0,    p: [-0.55, 1.95, 5.3],  l: [-0.65, 1.45, -0.6] },
    { f: 95,   p: [-0.25, 2.0, 6.4],   l: [-0.3, 1.55, -1.1] },
    { f: 225,  p: [0.05, 2.35, 8.8],   l: [0.0, 1.7, -2.2] },
    { f: 410,  p: [0.0, 2.3, 8.0],     l: [0.0, 1.85, -2.2] },
    { f: 520,  p: [0.1, 2.15, 7.6],    l: [0.05, 1.6, -1.4] },
    { f: 610,  p: [-0.3, 1.95, 6.1],   l: [-0.45, 1.5, -0.8] },
    { f: 710,  p: [-0.15, 1.95, 5.9], l: [-0.1, 1.5, -0.9] },
    { f: 845,  p: [0.15, 2.1, 6.9],    l: [0.1, 1.65, -1.5] },
    { f: 990,  p: [0.0, 2.25, 8.2],    l: [0.0, 1.75, -2.0] },
    { f: 1090, p: [-0.1, 2.1, 7.4],    l: [-0.05, 1.6, -1.3] },
    { f: 1180, p: [-0.35, 1.95, 6.0],  l: [-0.5, 1.5, -0.8] },
    { f: 1290, p: [-0.2, 2.05, 6.7],   l: [-0.25, 1.6, -1.1] },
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

  function renderFrame(f) {
    camAt(f);
    // cahaya per beat: siang -> agak sendu saat pensiun -> hangat payoff
    const sad = seg(f, 605, 650) * (1 - seg(f, 675, 730));
    const warm = seg(f, 1090, 1190);
    sun.intensity = lerp(2.5, 2.05, sad) - warm * 0.1;
    sun.color.set(sad > 0.5 ? '#e3e9f5' : '#ffe9bd');
    hemi.intensity = lerp(1.2, 1.02, sad) + warm * 0.05;
    warmLight.intensity = warm * 12;

    // hero
    const pose = poseAt(f);
    const hop = f >= 1140 ? Math.abs(Math.sin((f - 1140) * 0.2)) * 0.07 * (1 - ramp(f, 1240, 1282)) : 0;
    drawChar(hero, f, HERO_OUTFIT, { ...pose, hop: hop * 0.7 }, 5);
    hero.mesh.position.set(
      -0.92 + seg(f, 410, 500) * 0.15 - seg(f, 710, 790) * 0.35 + seg(f, 990, 1080) * 0.2,
      1.125 + hop, -0.55);
    hero.blob.position.set(hero.mesh.position.x, 0.06, -0.55);
    hero.blob.scale.x = 1 - hop * 1.6;
    faceCam(hero.mesh);

    // kawan clan: muncul beat clan war, tetap sampai akhir (komunitas tidak bubar)
    mates.forEach((mate, i) => {
      const inn = back(ramp(f, 440 + i * 42, 472 + i * 42));
      mate.mesh.visible = inn > 0.01; mate.blob.visible = mate.mesh.visible;
      if (!mate.mesh.visible) return;
      const sadMate = f >= 605 && f < 700;
      drawChar(mate, f, mate.outfit, {
        expr: sadMate ? 'neutral' : (f >= 1140 ? 'laugh' : 'grin'),
        L: sadMate ? 'hang' : 'wave', R: sadMate ? 'cheek' : 'up',
        look: -0.3, tilt: sadMate ? 2 : -2,
        hop: f >= 1140 ? Math.abs(Math.sin((f - 1140) * 0.22 + i)) * 0.05 : 0,
      }, mate.seed);
      const gather = seg(f, 990, 1080);
      mate.mesh.position.set(
        lerp(mate.x, mate.x * 0.72, gather),
        mate.h / 2 + (f >= 1140 ? Math.abs(Math.sin((f - 1140) * 0.22 + i)) * 0.06 : 0),
        mate.z);
      mate.mesh.scale.setScalar(Math.max(0.001, inn));
      mate.blob.position.set(mate.mesh.position.x, 0.06, mate.z);
      faceCam(mate.mesh);
    });

    // kartu "?" hook
    const qIn = back(ramp(f, 8, 26)), qOut = seg(f, 88, 112);
    qCard.visible = qOut < 1;
    qCard.position.set(-0.05, 2.55 + Math.sin(f * 0.16) * 0.05 + qOut * 1.3, -0.4);
    qCard.scale.setScalar(Math.max(0.001, qIn * (1 - qOut * 0.4)));
    qCard.rotation.z = Math.sin(f * 0.13) * 0.14;
    faceCam(qCard);

    // kalender 2012 -> sekarang
    const yearP = seg(f, 115, 215);
    const year = Math.round(lerp(2012, 2026, yearP));
    drawCalendar(year);
    const calIn = back(ramp(f, 100, 128)) * (1 - seg(f, 300, 345));
    calCard.visible = calIn > 0.01;
    calCard.position.set(0.95, 2.75 + Math.sin(f * 0.12) * 0.05, -1.5);
    calCard.scale.set(Math.max(0.001, calIn * Math.abs(Math.cos(yearP * Math.PI * 7)) * 0.35 + calIn * 0.65),
      Math.max(0.001, calIn), 1);
    calCard.rotation.z = Math.sin(f * 0.1) * 0.05;
    faceCam(calCard);

    // update: kartu + balai kota upgrade + Lv+1
    const upIn = back(ramp(f, 238, 266)) * (1 - seg(f, 400, 438));
    updateCard.visible = upIn > 0.01;
    updateCard.position.set(-1.05, 3.35 + Math.sin(f * 0.13) * 0.05, -2.2);
    updateCard.scale.setScalar(Math.max(0.001, upIn));
    faceCam(updateCard);
    const upgrade = seg(f, 285, 335);
    hall.scale.setScalar(1 + upgrade * 0.13);
    hall.position.y = Math.sin(upgrade * Math.PI) * 0.12;
    const lvlIn = back(ramp(f, 330, 356)) * (1 - seg(f, 430, 465));
    lvlCard.visible = lvlIn > 0.01;
    lvlCard.position.set(0, 3.95 + Math.sin(f * 0.16) * 0.05, -3.1);
    lvlCard.scale.setScalar(Math.max(0.001, lvlIn));
    faceCam(lvlCard);

    // event musiman
    const evIn = back(ramp(f, 360, 388)) * (1 - seg(f, 470, 505));
    eventCard.visible = evIn > 0.01;
    eventCard.position.set(1.08, 3.3 + Math.sin(f * 0.14 + 2) * 0.05, -2.2);
    eventCard.scale.setScalar(Math.max(0.001, evIn));
    faceCam(eventCard);

    // clan war
    const warIn = back(ramp(f, 420, 450)) * (1 - seg(f, 600, 638));
    warCard.visible = warIn > 0.01;
    warCard.position.set(0, 3.7 + Math.sin(f * 0.12) * 0.05, -2.5);
    warCard.scale.setScalar(Math.max(0.001, warIn));
    faceCam(warCard);

    // hati: sayang base / komunitas
    const heartIn = back(ramp(f, 880, 910)) * (1 - seg(f, 1010, 1050))
      + back(ramp(f, 1160, 1190));
    heartCard.visible = heartIn > 0.01;
    heartCard.position.set(0.35, 2.95 + Math.sin(f * 0.15) * 0.05, -1.35);
    heartCard.scale.setScalar(Math.max(0.001, Math.min(1.15, heartIn) * (1 + Math.sin(f * 0.3) * 0.07)));
    faceCam(heartCard);

    // papan strategi insert
    const mapIn = back(ramp(f, 712, 744)) * (1 - seg(f, 838, 875));
    mapBoard.visible = mapIn > 0.01;
    if (mapBoard.visible) {
      drawMap(f);
      mapBoard.position.y = 1.55 + Math.sin(f * 0.1) * 0.03;
      mapBoard.scale.setScalar(Math.max(0.001, mapIn));
      mapBoard.rotation.y = Math.atan2(camera.position.x - mapBoard.position.x,
        camera.position.z - mapBoard.position.z) * 0.55;
    }

    // tembok tumbuh lapis demi lapis saat beat base bertahun-tahun
    wallSegs.forEach((segG, i) => {
      const grow = 0.55 + 0.45 * seg(f, 850 + i * 7, 905 + i * 7);
      segG.scale.y = grow;
    });

    // centang payoff
    const checkIn = back(ramp(f, 1105, 1135)) * (1 - seg(f, 1175, 1205));
    checkCard.visible = checkIn > 0.01;
    checkCard.position.set(0.3, 3.1 + Math.sin(f * 0.15) * 0.045, -1.6);
    checkCard.scale.setScalar(Math.max(0.001, checkIn));
    faceCam(checkCard);

    // lingkungan hidup: bendera, awan, pohon, debu, bintang
    hallFlag.rotation.y = Math.sin(f * 0.14) * 0.35;
    flags.forEach((fl, i) => { fl.rotation.y = Math.sin(f * 0.16 + i * 1.6) * 0.4; });
    clouds.forEach((c, i) => { c.position.x += Math.sin(f * 0.004 + i * 2) * 0.0016; });
    trees.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.012; });
    dust.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.02 + u.ph) * 0.16,
        u.y + Math.sin(f * 0.015 + u.ph * 2) * 0.13, u.z);
    });
    const starT = ramp(f, 1150, 1290);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 1150) / 30;
      s.position.set(hero.mesh.position.x + Math.cos(u.a + tt * u.sp) * u.r,
        u.h + Math.sin(tt * 2.2 + u.ph) * 0.22, -0.9 + Math.sin(u.a + tt * u.sp) * u.r * 0.45);
      s.rotation.set(f * 0.06 + u.ph, f * 0.08, 0);
      s.scale.setScalar(Math.min(1, starT * 4) * (0.8 + Math.sin(f * 0.25 + u.ph) * 0.25));
    });

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
