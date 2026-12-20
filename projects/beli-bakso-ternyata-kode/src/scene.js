// Gerobak bakso 3D (three.js) + karakter 2D bean-head biasa (cartoon_short)
// + kinetic typography kata raksasa glow/glitch/marquee (mograph_lirik)
// + kamera kontinu relay mangkuk -> kata -> papan kode (kinetic_mograph_master).
// Seluruh state murni fungsi frame: deterministik.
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
  scene.background = new THREE.Color('#f7d9a8');
  scene.fog = new THREE.Fog('#f2d3a0', 15, 36);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  const grad = (() => { const d = new Uint8Array([110, 110, 110, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    ground: texM(P.plaster(71, 70), 6, 6, '#c9a06b'),
    road: toon({ color: '#8a7a68' }),
    wood: texM(P.beam(72, [36, 42, 38]), 1, 1),
    woodDark: toon({ color: '#6b4630' }),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), green: toon({ color: '#4d8a3a' }),
    leaf: toon({ color: '#4f9a44' }), leafDark: toon({ color: '#35702e' }),
    trunk: toon({ color: '#7a5233' }),
    white: toon({ color: '#f7f2e6' }), cream: texM(P.plaster(73, 160), 1.4, 1.4, '#ffe9c9'),
    metal: toon({ color: '#b9c2cc' }), dark: toon({ color: '#2b2f3a' }),
    broth: toon({ color: '#e8a33d' }), meat: toon({ color: '#9a5a3c' }),
    noodle: toon({ color: '#f7e3a1' }), chili: toon({ color: '#c0392b' }),
    glass: new THREE.MeshBasicMaterial({ color: '#cfeef5', transparent: true, opacity: 0.32 }),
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

  const hemi = new THREE.HemisphereLight('#fff6e0', '#8a6a42', 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.5);
  sun.position.set(-5, 8, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -3;
  scene.add(sun); scene.add(sun.target);
  const warmLight = new THREE.PointLight('#ffd98a', 6, 11, 1.6);
  warmLight.position.set(0, 3.6, 0.6); scene.add(warmLight);
  const errorLight = new THREE.PointLight('#ff5544', 0, 10, 1.6);
  errorLight.position.set(0, 3, 0.5); scene.add(errorLight);

  const sunBall = add(sph(0.55), M.glow, -3.6, 5.4, -7.5, scene, false); sunBall.castShadow = false;
  const clouds = [];
  const cloud = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    [[0, 0, 0, 0.5], [-0.55, -0.08, 0, 0.36], [0.55, -0.06, 0, 0.4], [0.1, 0.22, 0, 0.38]]
      .forEach(([cx, cy, cz, r]) => { const b = add(sph(r), M.white, cx, cy, cz, g, false); b.castShadow = false; b.scale.y = 0.62; });
    clouds.push(g); return g;
  };
  cloud(-2.6, 5.0, -6.5, 1.1); cloud(2.9, 5.5, -7, 1.35); cloud(0.4, 6.1, -8, 1.6);

  const ground = add(box(16, 0.2, 16), M.ground, 0, -0.1, -1); ground.castShadow = false;
  add(box(16, 0.06, 2.4), M.road, 0, 0.03, 2.6, scene, false).castShadow = false;
  for (let i = 0; i < 7; i++)
    add(box(0.7, 0.02, 0.14), M.white, -4.5 + i * 1.5, 0.07, 2.6, scene, false).castShadow = false;

  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    add(cyl(0.11, 0.16, 0.85), M.trunk, 0, 0.42, 0, g);
    [[0, 1.3, 0, 0.62], [-0.45, 1.0, 0.1, 0.42], [0.45, 1.05, -0.08, 0.44], [0.05, 1.72, 0, 0.42]]
      .forEach(([bx, by, bz, r], i) => add(sph(r), i % 2 ? M.leafDark : M.leaf, bx, by, bz, g, false));
    return g;
  };
  const trees = [tree(-3.7, -3.2, 1.25), tree(3.8, -3.0, 1.15), tree(-4.3, -0.4, 1.0), tree(4.4, 0.1, 1.05)];

  // ---- gerobak bakso ----
  const cart = new THREE.Group(); cart.position.set(0.55, 0, -2.35); scene.add(cart);
  add(box(2.5, 0.18, 1.25), M.wood, 0, 1.02, 0, cart);                    // meja gerobak
  add(box(2.3, 0.85, 1.05), M.teal, 0, 0.55, 0, cart);                    // badan
  add(box(2.34, 0.16, 1.09), M.yellow, 0, 0.98, 0, cart, false);
  [[-1.0, 0.62], [1.0, 0.62]].forEach(([x, z]) => {
    const wheel = add(cyl(0.34, 0.34, 0.1, 20), M.dark, x, 0.34, z, cart);
    wheel.rotation.x = Math.PI / 2;
    const hub = add(cyl(0.1, 0.1, 0.12, 12), M.yellow, x, 0.34, z, cart, false);
    hub.rotation.x = Math.PI / 2;
  });
  [[-1.18, -0.55], [1.18, -0.55], [-1.18, 0.55], [1.18, 0.55]].forEach(([x, z]) =>
    add(cyl(0.045, 0.045, 1.55, 8), M.woodDark, x, 1.85, z, cart, false));
  const roof = add(cone(1.95, 0.75, 4), M.red, 0, 2.95, 0, cart);
  roof.rotation.y = Math.PI / 4; roof.scale.z = 0.62;
  add(box(1.15, 0.95, 0.95), M.glass, -0.55, 1.6, 0, cart, false).castShadow = false; // etalase kaca
  add(box(1.19, 0.07, 0.99), M.woodDark, -0.55, 2.1, 0, cart);
  // bakso tumpuk di etalase
  const pile = [];
  for (let i = 0; i < 9; i++) {
    const b = add(sph(0.13, 14), M.meat, -0.88 + (i % 3) * 0.3, 1.28 + Math.floor(i / 3) * 0.2, -0.2 + (i % 2) * 0.32, cart, false);
    pile.push(b);
  }
  // panci besar + uap
  const pot = new THREE.Group(); pot.position.set(0.72, 1.11, 0); cart.add(pot);
  add(cyl(0.46, 0.4, 0.52, 22), M.metal, 0, 0.26, 0, pot);
  add(cyl(0.42, 0.42, 0.05, 22), M.broth, 0, 0.52, 0, pot, false);
  const potBalls = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    potBalls.push(add(sph(0.11, 14), M.meat, Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2, pot, false));
  }
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  const steams = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(sph(0.13, 12), steamMat);
    s.userData = { ph: i / 7 }; s.castShadow = false; pot.add(s); steams.push(s);
  }
  // botol sambal/kecap + mangkuk tumpuk
  [[-0.05, M.red], [0.14, M.dark], [0.33, M.yellow]].forEach(([x, m]) => {
    add(cyl(0.07, 0.08, 0.34, 12), m, x, 1.28, 0.42, cart, false);
    add(cyl(0.035, 0.05, 0.12, 10), M.white, x, 1.5, 0.42, cart, false);
  });
  for (let i = 0; i < 3; i++)
    add(cyl(0.2 - i * 0.015, 0.11, 0.13, 18), M.white, -1.02, 1.18 + i * 0.11, 0.4, cart, false);

  // bangku + meja makan kecil
  const table = new THREE.Group(); table.position.set(-0.55, 0, -0.55); scene.add(table);
  add(box(1.7, 0.1, 0.95), M.wood, 0, 0.92, 0, table);
  [[-0.75, -0.38], [0.75, -0.38], [-0.75, 0.38], [0.75, 0.38]].forEach(([x, z]) =>
    add(box(0.09, 0.9, 0.09), M.woodDark, x, 0.45, z, table));
  [[-1.15, 0.25], [0.55, 0.75]].forEach(([x, z]) => {
    add(cyl(0.3, 0.26, 0.09, 16), M.red, x, 0.55, z);
    add(cyl(0.05, 0.07, 0.52, 10), M.dark, x, 0.26, z, scene, false);
  });

  // mangkuk hero di meja (isi berubah: mi -> kode -> bakso)
  const bowl = new THREE.Group(); bowl.position.set(-0.55, 0.97, -0.55); bowl.scale.setScalar(0.85); scene.add(bowl);
  add(cyl(0.42, 0.2, 0.3, 24), M.white, 0, 0.15, 0, bowl);
  add(cyl(0.43, 0.43, 0.05, 24), M.teal, 0, 0.3, 0, bowl, false);
  const soup = add(cyl(0.37, 0.37, 0.04, 24), M.broth, 0, 0.31, 0, bowl, false);
  const bowlBalls = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.5;
    bowlBalls.push(add(sph(0.11, 14), M.meat, Math.cos(a) * 0.17, 0.36, Math.sin(a) * 0.17, bowl, false));
  }
  const noodles = [];
  for (let i = 0; i < 6; i++) {
    const n = add(new THREE.TorusGeometry(0.1 + (i % 3) * 0.045, 0.022, 8, 22), M.noodle,
      Math.sin(i * 2.4) * 0.12, 0.35 + i * 0.012, Math.cos(i * 2.4) * 0.12, bowl, false);
    n.rotation.x = Math.PI / 2 + Math.sin(i) * 0.35; noodles.push(n);
  }
  // sendok + kerupuk (alat debug)
  const spoon = new THREE.Group(); spoon.position.set(0.34, 0.42, 0.12); bowl.add(spoon);
  add(box(0.05, 0.02, 0.42), M.metal, 0, 0, 0.1, spoon, false);
  add(sph(0.09, 12), M.metal, 0, 0, -0.16, spoon, false).scale.set(1, 0.35, 1.35);
  const cracker = new THREE.Group(); scene.add(cracker);
  for (let i = 0; i < 5; i++) {
    const c = add(sph(0.16, 12), toon({ color: '#f3d9a4' }), Math.sin(i * 2.5) * 0.11, Math.cos(i * 2.5) * 0.11, 0, cracker, false);
    c.scale.set(1, 1, 0.35);
  }
  // tetes sambal loop
  const chiliDrops = [];
  for (let i = 0; i < 10; i++) {
    const d = add(sph(0.045, 10), M.chili, 0, 0, 0, scene, false);
    d.userData = { ph: i / 10 }; d.visible = false; chiliDrops.push(d);
  }
  // lampu gantung string
  const bulbs = [];
  for (let i = 0; i < 9; i++) {
    const x = -3.2 + i * 0.8, y = 3.85 - Math.sin(i / 8 * Math.PI) * 0.35;
    const b = add(sph(0.07, 10), M.glow, x, y, -2.9, scene, false);
    b.castShadow = false; bulbs.push(b);
  }

  // ---- kartu teks canvas ----
  const textCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const labelCard = (txt, bg, fg, w = 1.05) => {
    const c = textCanvas(640, 300, (g, cw, ch) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 58); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = `900 ${txt.length > 9 ? 64 : 96}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.47),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  const signCard = labelCard('BAKSO KODE', '#d9534f', '#ffffff', 1.5);
  signCard.position.set(0.55, 2.38, -1.5);
  const heartCard = labelCard('♥ KENYANG', '#e58bb1', '#ffffff', 1.15);
  const checkCard = labelCard('✓ JALAN', '#4d8a3a', '#ffffff', 1.05);

  // ---- kata raksasa kinetic (mograph_lirik): glow, glitch RGB, outline stack ----
  const giantCanvas = document.createElement('canvas');
  giantCanvas.width = 1400; giantCanvas.height = 560;
  const giantTex = new THREE.CanvasTexture(giantCanvas); giantTex.colorSpace = THREE.SRGBColorSpace;
  const giant = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.1),
    new THREE.MeshBasicMaterial({ map: giantTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  giant.castShadow = false; scene.add(giant);
  function drawGiant(word, color, glow, f, mode) {
    const g = giantCanvas.getContext('2d');
    g.clearRect(0, 0, 1400, 560);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 300;
    g.font = `900 ${size}px system-ui, sans-serif`;
    while (g.measureText(word).width > 1280 && size > 60) { size -= 12; g.font = `900 ${size}px system-ui, sans-serif`; }
    if (mode === 'stack') { // outline stack di belakang kata solid
      g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.85)';
      [-118, 118].forEach((dy) => g.strokeText(word, 700, 280 + dy));
    }
    if (mode === 'glitch') { // RGB split bergetar deterministik
      const dx = Math.sin(f * 2.7) * 16 + Math.sin(f * 7.3) * 7;
      g.globalAlpha = 0.75; g.fillStyle = '#00e5ff'; g.fillText(word, 700 - dx, 280);
      g.fillStyle = '#ff2e88'; g.fillText(word, 700 + dx, 280);
      g.globalAlpha = 1;
    }
    g.shadowColor = glow; g.shadowBlur = 55;
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(word, 700, 280);
    g.fillStyle = color; g.fillText(word, 700, 280);
    g.shadowBlur = 0;
    giantTex.needsUpdate = true;
  }
  const GIANT = [
    { word: 'BAKSO?!', a: 52, b: 150, color: '#f2c14e', glow: '#ff9d2e', mode: 'plain', x: 0, y: 3.12, z: -1.2 },
    { word: 'KODE?!', a: 262, b: 400, color: '#ff3b30', glow: '#ff2e4d', mode: 'glitch', x: 0, y: 3.1, z: -1.1 },
    { word: 'ERROR', a: 598, b: 720, color: '#ffffff', glow: '#ff2e4d', mode: 'stack', x: 0, y: 3.12, z: -1.15 },
    { word: 'DEBUG', a: 700, b: 820, color: '#35e0c8', glow: '#00bfa5', mode: 'plain', x: 0, y: 3.15, z: -1.2 },
    { word: 'JALAN!', a: 985, b: 1115, color: '#7ee787', glow: '#2ea043', mode: 'glitch', x: 0, y: 3.12, z: -1.1 },
  ];
  // marquee sambal (mograph_lirik marquee_run)
  const marqCanvas = document.createElement('canvas');
  marqCanvas.width = 1600; marqCanvas.height = 150;
  const marqTex = new THREE.CanvasTexture(marqCanvas); marqTex.colorSpace = THREE.SRGBColorSpace;
  marqTex.wrapS = THREE.RepeatWrapping;
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.42),
    new THREE.MeshBasicMaterial({ map: marqTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  marquee.castShadow = false; scene.add(marquee);
  (function drawMarquee() {
    const g = marqCanvas.getContext('2d');
    g.fillStyle = '#7a1610'; g.fillRect(0, 0, 1600, 150);
    g.fillStyle = '#ffd98a'; g.font = '900 92px system-ui, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('SAMBAL • SAMBAL • SAMBAL • SAMBAL • ', 0, 80);
    marqTex.needsUpdate = true;
  })();

  // ---- papan kode diegetik (teks terbaca, tidak mirror) ----
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 900; codeCanvas.height = 760;
  const codeTex = new THREE.CanvasTexture(codeCanvas); codeTex.colorSpace = THREE.SRGBColorSpace;
  const codeBoard = new THREE.Group(); codeBoard.position.set(1.02, 1.9, -1.15); scene.add(codeBoard);
  add(box(1.72, 1.46, 0.08), M.dark, 0, 0, -0.045, codeBoard);
  const codeFace = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.35),
    new THREE.MeshBasicMaterial({ map: codeTex }));
  codeFace.position.z = 0.01; codeBoard.add(codeFace);
  add(box(0.09, 1.15, 0.09), M.woodDark, -0.62, -1.28, -0.05, codeBoard);
  add(box(0.09, 1.15, 0.09), M.woodDark, 0.62, -1.28, -0.05, codeBoard);
  const CODE_LINES = [
    { txt: 'function bakso() {', at: 425, col: '#7ee787' },
    { txt: '  if (lapar) {', at: 470, col: '#79c0ff' },
    { txt: '    return semangkuk;', at: 500, col: '#f7f2e6' },
    { txt: '  }', at: 530, col: '#79c0ff' },
    { txt: '  tambahSambal();', at: 560, col: '#ffa657' },
    { txt: '  // ERROR: not found', at: 620, col: '#ff7b72' },
    { txt: '  debug(kerupuk);', at: 720, col: '#35e0c8' },
    { txt: '}', at: 760, col: '#7ee787' },
    { txt: 'bakso(); // JALAN!', at: 990, col: '#f2c14e' },
  ];
  function drawCode(f) {
    const g = codeCanvas.getContext('2d');
    g.fillStyle = '#141a26'; g.fillRect(0, 0, 900, 760);
    g.fillStyle = '#232c3d'; g.fillRect(0, 0, 900, 74);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      g.fillStyle = c; g.beginPath(); g.arc(52 + i * 52, 37, 17, 0, 7); g.fill();
    });
    g.fillStyle = '#9fb3c8'; g.font = '700 36px ui-monospace, monospace';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('warung.js', 230, 40);
    g.font = '700 47px ui-monospace, monospace';
    CODE_LINES.forEach((ln, i) => {
      const p = seg(f, ln.at, ln.at + 22);
      if (p <= 0) return;
      const chars = Math.max(1, Math.floor(ln.txt.length * p));
      const hl = f >= ln.at && f < ln.at + 55;
      if (hl) { g.fillStyle = 'rgba(242,193,78,0.20)'; g.fillRect(18, 108 + i * 70, 864, 60); }
      g.fillStyle = ln.col;
      g.fillText(ln.txt.slice(0, chars), 44, 140 + i * 70);
    });
    codeTex.needsUpdate = true;
  }

  // confetti payoff + debu
  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.07);
  const starMats = [M.yellow, M.teal, M.red, M.green, toon({ color: '#e58bb1' })]
    .map((m) => new THREE.MeshBasicMaterial({ color: m.color }));
  const srng = P.rng(99);
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
    s.userData = { a: srng() * Math.PI * 2, r: 0.6 + srng() * 1.7, h: 1.6 + srng() * 2.0, sp: 0.6 + srng() * 1.4, ph: srng() * 7 };
    s.visible = false; scene.add(s); stars.push(s);
  }
  const dust = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.5 });
  const drng = P.rng(55);
  for (let i = 0; i < 20; i++) {
    const d = new THREE.Mesh(sph(0.022, 8), dustMat);
    d.userData = { x: -3.4 + drng() * 6.8, y: 0.4 + drng() * 3.4, z: -4.4 + drng() * 5.4, ph: drng() * 7 };
    scene.add(d); dust.push(d);
  }

  // ---- karakter 2D biasa: hero + abang bakso ----
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.38, 28),
      new THREE.MeshBasicMaterial({ color: '#5a3d22', transparent: true, opacity: 0.3, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, h };
  };
  const hero = mkChar(1.35, 2.25);
  const abang = mkChar(1.2, 2.0);
  const HERO_OUTFIT = { tunic: '#147d8a', skin: '#f5c9a0', hair: '#2b211c' };
  const ABANG_OUTFIT = { tunic: '#d9534f', skin: '#e8b58c', hair: '#17120f' };

  function heroPose(f) {
    if (f < 120) return { expr: 'neutral', L: 'cheek', R: 'point', look: 0.7, tilt: -2 };       // lapar, pesan
    if (f < 235) return { expr: 'grin', L: 'up', R: 'wave', look: 0.4, tilt: -2.5 };             // mangkuk datang
    if (f < 415) return { expr: 'shock', L: 'cheek', R: 'up', look: 0.2, tilt: 3 };              // loh kode?!
    if (f < 540) return { expr: 'neutral', L: 'hip', R: 'point', look: 0.85, tilt: 1 };          // baca kode
    if (f < 655) return { expr: 'stern', L: 'cross', R: 'cheek', look: 0.4, tilt: -3 };          // error!
    if (f < 860) return { expr: 'grin', L: 'up', R: 'point', look: 0.5, tilt: -2 };              // debug kerupuk
    if (f < 970) return { expr: 'shock', L: 'cheek', R: 'point', look: 0.6, tilt: 2 };           // twist
    if (f < 1110) return { expr: 'grin', L: 'wave', R: 'up', look: 0.3, tilt: -2.5 };            // jalan!
    return { expr: 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };                            // kenyang
  }
  function abangPose(f) {
    if (f < 235) return { expr: 'grin', L: 'wave', R: 'point', look: -0.5, tilt: 2 };
    if (f < 655) return { expr: 'smile', L: 'hip', R: 'wave', look: -0.4, tilt: 1.5 };
    if (f < 860) return { expr: 'grin', L: 'thumb', R: 'point', look: -0.5, tilt: 2 };
    return { expr: 'laugh', L: 'up', R: 'wave', look: -0.3, tilt: 2 };
  }

  // kamera kontinu relay: hero -> gerobak/mangkuk -> kata raksasa -> papan kode -> panci -> payoff
  const KEYS = [
    { f: 0,    p: [-0.5, 1.95, 5.4],  l: [-0.6, 1.5, -0.8] },
    { f: 120,  p: [-0.1, 2.05, 6.6],  l: [0.0, 1.65, -1.5] },
    { f: 235,  p: [0.0, 2.2, 7.4],    l: [0.0, 1.8, -1.9] },
    { f: 330,  p: [-0.25, 2.05, 6.2], l: [-0.3, 1.7, -1.2] },
    { f: 470,  p: [0.35, 2.1, 6.9],   l: [0.35, 1.85, -1.6] },
    { f: 620,  p: [0.05, 2.15, 7.2],  l: [0.05, 1.9, -1.7] },
    { f: 760,  p: [-0.15, 2.05, 6.5], l: [-0.15, 1.7, -1.3] },
    { f: 900,  p: [0.15, 2.2, 7.6],   l: [0.1, 1.85, -1.9] },
    { f: 1030, p: [0.0, 2.1, 7.0],    l: [0.0, 1.8, -1.7] },
    { f: 1150, p: [-0.35, 1.95, 6.1], l: [-0.5, 1.55, -0.9] },
    { f: 1260, p: [-0.2, 2.05, 6.8],  l: [-0.25, 1.65, -1.2] },
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    // overlapping: jendela gerak diperpanjang melewati key berikutnya (kinetic relay)
    const t = smoother(clamp((f - a.f) / Math.max(1, (b.f - a.f) * 1.35)));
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
    const err = seg(f, 595, 630) * (1 - seg(f, 700, 760));
    const warm = seg(f, 1030, 1140);
    errorLight.intensity = err * (10 + Math.sin(f * 0.9) * 5);
    warmLight.intensity = 6 + warm * 8;
    sun.intensity = 2.5 - err * 0.45;

    // hero
    const hop = f >= 1110 ? Math.abs(Math.sin((f - 1110) * 0.2)) * 0.07 * (1 - ramp(f, 1210, 1252)) : 0;
    drawChar(hero, f, HERO_OUTFIT, { ...heroPose(f), hop: hop * 0.7 }, 5);
    hero.mesh.position.set(-1.05 + seg(f, 120, 220) * 0.18 - seg(f, 760, 850) * 0.1, 1.125 + hop, -0.35);
    hero.blob.position.set(hero.mesh.position.x, 0.06, -0.35);
    faceCam(hero.mesh);
    // abang di belakang gerobak, maju saat twist
    drawChar(abang, f, ABANG_OUTFIT, abangPose(f), 9);
    const abangFwd = seg(f, 875, 960);
    abang.mesh.position.set(2.0 - abangFwd * 0.3, 1.0, lerp(-2.0, -0.7, abangFwd));
    abang.blob.position.set(abang.mesh.position.x, 0.06, abang.mesh.position.z);
    faceCam(abang.mesh);

    // mangkuk: datang meluncur, isi mi+bakso -> kode (bakso hilang) -> bakso balik
    const bowlIn = seg(f, 140, 215);
    bowl.position.x = lerp(0.9, -0.55, bowlIn);
    bowl.position.y = 0.97 + Math.sin(bowlIn * Math.PI) * 0.35;
    const codeMode = seg(f, 245, 300) * (1 - seg(f, 1000, 1060));
    bowlBalls.forEach((b, i) => {
      const s = Math.max(0.001, 1 - codeMode) * (0.9 + Math.sin(f * 0.2 + i * 2) * 0.08);
      b.scale.setScalar(s); b.visible = codeMode < 0.98;
    });
    noodles.forEach((n, i) => {
      n.visible = codeMode < 0.9;
      n.rotation.z = f * 0.01 * (i % 2 ? 1 : -1);
      n.scale.setScalar(Math.max(0.001, 1 - codeMode * 0.7));
    });
    soup.material = codeMode > 0.5 ? M.dark : M.broth;
    spoon.rotation.z = Math.sin(f * 0.14) * 0.12;
    // uap panci selalu naik; bakso panci melompat saat JALAN
    steams.forEach((s) => {
      const t = (f / 95 + s.userData.ph) % 1;
      s.position.set(Math.sin(t * 9 + s.userData.ph * 7) * 0.14, 0.62 + t * 0.85, Math.cos(t * 7) * 0.08);
      s.scale.setScalar(0.6 + t * 1.5);
    });
    steamMat.opacity = 0.5;
    const jump = seg(f, 1010, 1055) * (1 - seg(f, 1100, 1160));
    potBalls.forEach((b, i) => {
      b.position.y = 0.56 + jump * Math.abs(Math.sin(f * 0.24 + i * 1.3)) * 0.55;
    });
    pile.forEach((b, i) => { b.position.y = 1.28 + Math.floor(i / 3) * 0.2 + Math.sin(f * 0.1 + i) * 0.008; });

    // kerupuk debug: meluncur ke mangkuk, celup berulang
    const crackIn = seg(f, 735, 800);
    cracker.visible = crackIn > 0.01;
    const dip = f >= 800 ? Math.abs(Math.sin((f - 800) * 0.16)) * 0.22 * (1 - seg(f, 900, 960)) : 0;
    cracker.position.set(lerp(1.5, -0.3, crackIn), lerp(1.9, 1.55, crackIn) - dip, lerp(-1.4, -0.45, crackIn));
    cracker.rotation.z = Math.sin(f * 0.12) * 0.25;
    cracker.scale.setScalar(Math.max(0.001, back(ramp(f, 735, 765))));
    faceCam(cracker);

    // sambal loop: tetes merah berputar masuk mangkuk tanpa berhenti
    const loopOn = seg(f, 800, 845) * (1 - seg(f, 895, 950));
    chiliDrops.forEach((d) => {
      d.visible = loopOn > 0.02;
      if (!d.visible) return;
      const t = (f / 42 + d.userData.ph) % 1;
      const ang = t * Math.PI * 4;
      d.position.set(-0.55 + Math.cos(ang) * (0.55 - t * 0.3), 2.15 - t * 0.8, -0.55 + Math.sin(ang) * 0.3);
      d.scale.setScalar(loopOn * (1.1 - t * 0.4));
    });

    // kata raksasa kinetic bergantian (relay dari mangkuk/kode)
    let giantOn = false;
    for (const gi of GIANT) {
      if (f >= gi.a - 12 && f <= gi.b + 14) {
        const inn = back(ramp(f, gi.a, gi.a + 16));
        const out = seg(f, gi.b - 8, gi.b + 14);
        const punch = 1 + Math.max(0, 1 - (f - gi.a) / 14) * 0.35;
        drawGiant(gi.word, gi.color, gi.glow, f, gi.mode);
        giant.position.set(gi.x, gi.y + Math.sin(f * 0.15) * 0.045 + out * 0.7, gi.z);
        giant.scale.setScalar(Math.max(0.001, inn * punch * (1 - out * 0.35)));
        giant.rotation.z = Math.sin(f * 0.11) * 0.03 + (gi.mode === 'glitch' ? Math.sin(f * 1.7) * 0.012 : 0);
        giant.visible = true; giantOn = true;
        faceCam(giant);
        break;
      }
    }
    if (!giantOn) giant.visible = false;

    // marquee sambal saat loop
    const marqIn = seg(f, 810, 845) * (1 - seg(f, 900, 945));
    marquee.visible = marqIn > 0.01;
    if (marquee.visible) {
      marqTex.offset.x = (f * 0.012) % 1;
      marquee.position.set(0, 2.78, -1.05);
      marquee.scale.set(1, Math.max(0.001, marqIn), 1);
      faceCam(marquee);
    }

    // papan kode muncul saat function dibaca, tetap sampai payoff
    const codeIn = back(ramp(f, 408, 442));
    codeBoard.visible = codeIn > 0.01;
    if (codeBoard.visible) {
      drawCode(f);
      codeBoard.scale.setScalar(Math.max(0.001, codeIn * 0.92));
      codeBoard.position.y = 1.9 + Math.sin(f * 0.09) * 0.03;
      codeBoard.rotation.y = Math.atan2(camera.position.x - codeBoard.position.x,
        camera.position.z - codeBoard.position.z) * 0.6;
    }

    // kartu sign/hati/centang
    signCard.rotation.z = Math.sin(f * 0.1) * 0.02;
    faceCam(signCard);
    const checkIn = back(ramp(f, 1035, 1065)) * (1 - seg(f, 1120, 1155));
    checkCard.visible = checkIn > 0.01;
    checkCard.position.set(0.85, 3.15 + Math.sin(f * 0.15) * 0.045, -1.5);
    checkCard.scale.setScalar(Math.max(0.001, checkIn));
    faceCam(checkCard);
    const heartIn = back(ramp(f, 1115, 1145));
    heartCard.visible = heartIn > 0.01;
    heartCard.position.set(-0.15, 3.25 + Math.sin(f * 0.15) * 0.05, -1.35);
    heartCard.scale.setScalar(Math.max(0.001, heartIn * (1 + Math.sin(f * 0.3) * 0.06)));
    faceCam(heartCard);

    // lingkungan hidup
    clouds.forEach((c, i) => { c.position.x += Math.sin(f * 0.004 + i * 2) * 0.0016; });
    trees.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.012; });
    bulbs.forEach((b, i) => {
      const s = 1 + Math.sin(f * 0.18 + i * 1.4) * 0.18;
      b.scale.setScalar(s);
    });
    dust.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.02 + u.ph) * 0.16,
        u.y + Math.sin(f * 0.015 + u.ph * 2) * 0.13, u.z);
    });
    const starT = ramp(f, 1110, 1260);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 1110) / 30;
      s.position.set(hero.mesh.position.x + 0.4 + Math.cos(u.a + tt * u.sp) * u.r,
        u.h + Math.sin(tt * 2.2 + u.ph) * 0.22, -0.9 + Math.sin(u.a + tt * u.sp) * u.r * 0.45);
      s.rotation.set(f * 0.06 + u.ph, f * 0.08, 0);
      s.scale.setScalar(Math.min(1, starT * 4) * (0.8 + Math.sin(f * 0.25 + u.ph) * 0.25));
    });

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
