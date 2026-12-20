// Api unggun malam (three.js cartoon_short) + karakter 2D ANIME proporsi
// normal (kartu canvas: rambut panjang berwarna, mata besar) + 2 kawan anime.
// Bukan chibi, bukan stickman. State murni fungsi frame.
import * as THREE from './lib/three.module.js';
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
  scene.background = new THREE.Color('#1d2a52');
  scene.fog = new THREE.Fog('#2a3560', 14, 34);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  const grad = (() => { const d = new Uint8Array([110,110,110,255,255,255,255,255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    grass: texM(P.plaster(81, 90), 6, 6, '#3f7a4e'),
    grassDark: toon({ color: '#2e5c3a' }),
    stone: texM(P.plaster(82, 30), 1.4, 1.4, '#a9a294'),
    stoneDark: toon({ color: '#6f6a5e' }),
    wood: texM(P.beam(83, [36, 42, 38]), 1, 1),
    woodDark: toon({ color: '#54382a' }),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), orange: toon({ color: '#e8823a' }),
    leaf: toon({ color: '#2e6b46' }), leafDark: toon({ color: '#1f4d33' }),
    trunk: toon({ color: '#4a3423' }),
    white: toon({ color: '#f7f2e6' }), blue: toon({ color: '#4f7fb8' }),
    pink: toon({ color: '#e58bb1' }), purple: toon({ color: '#7a5aa8' }),
    gold: toon({ color: '#e8b93e' }), dark: toon({ color: '#232838' }),
    cream: texM(P.plaster(84, 160), 1.4, 1.4, '#ffe9c9'),
    path: texM(P.plaster(85, 60), 2, 4, '#8a7a5e'),
    glow: new THREE.MeshBasicMaterial({ color: '#fff3c9' }),
    flameO: new THREE.MeshBasicMaterial({ color: '#e86a2a', transparent: true, opacity: 0.92 }),
    flameY: new THREE.MeshBasicMaterial({ color: '#f7b733', transparent: true, opacity: 0.95 }),
    flameW: new THREE.MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0.98 }),
  };
  const inkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 });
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

  // cahaya malam + api
  const hemi = new THREE.HemisphereLight('#8fa8e8', '#24351f', 0.85); scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#bcd2ff', 1.15);
  moonLight.position.set(5, 9, 3); moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048); moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.03;
  moonLight.shadow.camera.left = -9; moonLight.shadow.camera.right = 9;
  moonLight.shadow.camera.top = 10; moonLight.shadow.camera.bottom = -3;
  scene.add(moonLight); scene.add(moonLight.target);
  const fireLight = new THREE.PointLight('#ff9a3c', 30, 13, 1.6);
  fireLight.position.set(0, 1.1, -0.6); scene.add(fireLight);

  // bulan + bintang langit
  const moon = add(sph(0.62), M.glow, 3.4, 6.6, -9, scene, false); moon.castShadow = false;
  const moonCut = add(sph(0.55), new THREE.MeshBasicMaterial({ color: '#1d2a52' }), 3.72, 6.78, -8.9, scene, false);
  moonCut.castShadow = false;
  const skyStars = [];
  const srng0 = P.rng(7);
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Mesh(sph(0.035 + srng0() * 0.04, 6),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
    s.position.set(-7 + srng0() * 14, 3.4 + srng0() * 5.6, -9.5 + srng0() * 2);
    s.userData = { ph: srng0() * 7 };
    scene.add(s); skyStars.push(s);
  }
  const clouds = [];
  const cloud = (x, y, z, s, mat) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    [[0,0,0,0.5],[-0.55,-0.08,0,0.36],[0.55,-0.06,0,0.4],[0.1,0.22,0,0.38]]
      .forEach(([cx,cy,cz,r]) => { const b = add(sph(r), mat, cx, cy, cz, g, false); b.castShadow = false; b.scale.y = 0.62; });
    clouds.push(g); return g;
  };
  const cloudMat = toon({ color: '#3a4a7d' });
  cloud(-3.0, 6.0, -7.5, 1.15, cloudMat); cloud(1.6, 6.9, -8.2, 1.4, cloudMat);
  const rainCloud = cloud(0, 5.6, -4.6, 1.7, toon({ color: '#4a5578' }));
  rainCloud.visible = false;
  // hujan hari buruk
  const rain = [];
  const rainMat = new THREE.MeshBasicMaterial({ color: '#a8dcff', transparent: true, opacity: 0.75 });
  const rrng = P.rng(23);
  for (let i = 0; i < 46; i++) {
    const d = new THREE.Mesh(cyl(0.012, 0.012, 0.34, 5), rainMat);
    d.userData = { x: -3.4 + rrng() * 6.8, z: -4.2 + rrng() * 5.6, ph: rrng() };
    d.rotation.z = 0.18; d.visible = false; scene.add(d); rain.push(d);
  }

  // tanah perkemahan
  const ground = add(box(18, 0.2, 18), M.grass, 0, -0.1, -1); ground.castShadow = false;
  const clearing = add(cyl(2.7, 2.7, 0.06, 40), M.path, 0, 0.03, -0.7, scene, false);
  clearing.scale.z = 0.85;
  const frng = P.rng(43);
  for (let i = 0; i < 30; i++) {
    const x = -5.2 + frng() * 10.4, z = -5.6 + frng() * 9.6;
    if (Math.abs(x) < 3 && z > -3.6 && z < 1.8) continue;
    const patch = add(cyl(0.3 + frng() * 0.45, 0.3 + frng() * 0.45, 0.03, 14), M.grassDark, x, 0.02, z, scene, false);
    patch.castShadow = false;
  }
  // pinus
  const pine = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    add(cyl(0.1, 0.16, 0.9), M.trunk, 0, 0.45, 0, g);
    [[1.05,1.35],[0.82,2.05],[0.56,2.7]].forEach(([r,y],i) =>
      add(cone(r, 1.25, 10), i % 2 ? M.leafDark : M.leaf, 0, y, 0, g, false));
    return g;
  };
  const pines = [pine(-3.9,-3.4,1.3), pine(4.0,-3.2,1.2), pine(-4.6,-0.6,1.05),
    pine(4.7,-0.2,1.1), pine(-3.5,2.2,0.85), pine(3.7,2.5,0.8),
    pine(-2.5,-5.6,1.5), pine(2.6,-5.8,1.45), pine(0.2,-6.4,1.6)];
  // tenda
  const tent = (x, z, ry, mat) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const t = add(cone(1.25, 1.5, 4), mat, 0, 0.75, 0, g); t.rotation.y = Math.PI / 4; t.scale.z = 1.25;
    add(box(0.55, 0.8, 0.07), M.dark, 0, 0.4, 0.98, g, false);
    add(cyl(0.03, 0.03, 0.5, 6), M.woodDark, 0, 1.7, 0, g, false);
    const fl = add(box(0.4, 0.24, 0.03), M.yellow, 0.22, 1.82, 0, g, false);
    return { g, fl };
  };
  const tentA = tent(-3.05, -2.5, 0.55, M.orange);
  const tentB = tent(3.15, -2.7, -0.55, M.teal);
  // bangku kayu melingkar + ransel + mug
  const bench = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const log = add(cyl(0.21, 0.21, 1.7, 12), M.wood, 0, 0.34, 0, g);
    log.rotation.z = Math.PI / 2;
    add(cyl(0.2, 0.2, 0.06, 12), M.cream, -0.86, 0.34, 0, g, false).rotation.z = Math.PI / 2;
    add(cyl(0.2, 0.2, 0.06, 12), M.cream, 0.86, 0.34, 0, g, false).rotation.z = Math.PI / 2;
    return g;
  };
  bench(-1.85, 0.55, 0.65); bench(1.9, 0.5, -0.65); bench(0, -2.55, 0);
  const pack = new THREE.Group(); pack.position.set(-2.35, 0, 1.35); pack.rotation.y = 0.7; scene.add(pack);
  add(box(0.52, 0.72, 0.36), M.purple, 0, 0.36, 0, pack);
  add(box(0.4, 0.34, 0.1), M.pink, 0, 0.32, 0.22, pack, false);
  add(box(0.46, 0.16, 0.3), M.teal, 0, 0.8, 0, pack, false);
  // tumpukan kayu bakar cadangan
  const woodPile = new THREE.Group(); woodPile.position.set(2.5, 0, 1.3); scene.add(woodPile);
  [[0,0.16,0,0.2],[0.1,0.16,0.34,-0.15],[-0.05,0.44,0.16,0.1]].forEach(([x,y,z,ry]) => {
    const l = add(cyl(0.14, 0.14, 0.95, 10), M.wood, x, y, z, woodPile);
    l.rotation.z = Math.PI / 2; l.rotation.y = ry;
  });

  // ---- api unggun: lingkaran batu, kayu, api berlapis ----
  const fire = new THREE.Group(); fire.position.set(0, 0, -0.65); scene.add(fire);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2;
    const st = add(sph(0.21 + (i % 3) * 0.035, 10), i % 2 ? M.stone : M.stoneDark,
      Math.cos(a) * 0.78, 0.13, Math.sin(a) * 0.78, fire, false);
    st.scale.y = 0.72;
  }
  add(cyl(0.62, 0.7, 0.1, 20), M.dark, 0, 0.06, 0, fire, false);
  const fireLogs = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.4;
    const l = add(cyl(0.09, 0.11, 0.95, 9), M.woodDark, Math.cos(a) * 0.24, 0.22, Math.sin(a) * 0.24, fire);
    l.rotation.z = Math.PI / 2.6; l.rotation.y = -a;
    fireLogs.push(l);
  }
  // kayu "alasan" yang dilempar masuk saat beat alasan
  const reasonLog = add(cyl(0.1, 0.12, 1.0, 9), M.wood, 0, 0.3, 0, fire);
  reasonLog.rotation.z = Math.PI / 2.4;
  const flames = [];
  [[0.52,1.25,M.flameO,0],[0.38,1.0,M.flameY,0.12],[0.24,0.72,M.flameW,-0.1],
   [0.3,0.85,M.flameY,-0.3],[0.28,0.8,M.flameO,0.32]].forEach(([r,h,mat,dx],i) => {
    const fl = new THREE.Mesh(cone(r, h, 9), mat);
    fl.position.set(dx, 0.28 + h / 2, (i % 2 ? 0.1 : -0.08));
    fl.castShadow = false; fire.add(fl);
    flames.push({ mesh: fl, h, ph: i * 1.7 });
  });
  // bara + percikan naik
  const embers = [];
  const erng = P.rng(61);
  for (let i = 0; i < 26; i++) {
    const e = new THREE.Mesh(sph(0.028 + erng() * 0.025, 6),
      new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffb347' : '#fff3c9', transparent: true, opacity: 0.95 }));
    e.userData = { a: erng() * Math.PI * 2, r: erng() * 0.4, ph: erng(), sp: 0.5 + erng() * 0.8 };
    fire.add(e); embers.push(e);
  }
  // kunang-kunang
  const flies = [];
  const frng2 = P.rng(77);
  for (let i = 0; i < 18; i++) {
    const d = new THREE.Mesh(sph(0.03, 6),
      new THREE.MeshBasicMaterial({ color: '#d8f7a0', transparent: true, opacity: 0.8 }));
    d.userData = { x: -4 + frng2() * 8, y: 0.5 + frng2() * 2.6, z: -4.4 + frng2() * 6, ph: frng2() * 7 };
    scene.add(d); flies.push(d);
  }

  // ---- kartu label ----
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
  const reasonCard = labelCard('ALASAN JELAS', '#e8823a', '#ffffff', 1.6);
  const winCard = labelCard('MENANG KECIL ✓', '#4d8a3a', '#ffffff', 1.65);
  const friendCard = labelCard('TEMAN SEPERJUANGAN', '#7a5aa8', '#ffffff', 2.0, 56);
  const restCard = labelCard('ISTIRAHAT 💤', '#4f7fb8', '#ffffff', 1.5);
  const heartCard = symbolCard('♥', '#e58bb1', '#ffffff', 0.56);
  const checkCard = symbolCard('✓', '#4d8a3a', '#ffffff', 0.6);
  const zzzCard = labelCard('Z z z', '#fdf6e3', '#4f7fb8', 0.95);

  // ---- karakter ANIME proporsi normal (canvas) ----
  function drawAnime(ch, f, pose, seed, pal) {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, seed);
    const bob = (id.bob + (pose.hop || 0)) * 800;
    const cx = 300;
    const OUT = '#33222e';
    g.lineJoin = 'round'; g.lineCap = 'round';
    const ell = (x, y, rx, ry, fill, lw = 0) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7);
      g.fillStyle = fill; g.fill();
      if (lw) { g.strokeStyle = OUT; g.lineWidth = lw; g.stroke(); }
    };
    const limb = (x1, y1, x2, y2, wdt, col) => {
      g.strokeStyle = OUT; g.lineWidth = wdt + 8;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = wdt;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const sway = Math.sin(f * 0.09 + seed) * 10;
    // rambut panjang belakang
    g.beginPath();
    g.moveTo(cx - 118, 120 + bob);
    g.quadraticCurveTo(cx - 150, 430 + bob, cx - 118 + sway, 660 + bob);
    g.quadraticCurveTo(cx - 70, 610 + bob, cx - 58, 660 + bob);
    g.quadraticCurveTo(cx, 600 + bob, cx + 58, 660 + bob);
    g.quadraticCurveTo(cx + 70, 610 + bob, cx + 118 - sway, 660 + bob);
    g.quadraticCurveTo(cx + 150, 430 + bob, cx + 118, 120 + bob);
    g.quadraticCurveTo(cx, 30 + bob, cx - 118, 120 + bob);
    g.closePath(); g.fillStyle = pal.hair; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 8; g.stroke();
    g.strokeStyle = pal.hairHi; g.lineWidth = 12;
    g.beginPath(); g.moveTo(cx - 92, 190 + bob);
    g.quadraticCurveTo(cx - 108, 420 + bob, cx - 88 + sway, 600 + bob); g.stroke();
    // kaki + sepatu
    limb(cx - 42, 760 + bob, cx - 50, 922, 40, pal.pants);
    limb(cx + 42, 760 + bob, cx + 54, 922, 40, pal.pants);
    ell(cx - 58, 940, 50, 24, pal.shoe, 7);
    ell(cx + 62, 940, 50, 24, pal.shoe, 7);
    // torso hoodie
    g.beginPath();
    g.moveTo(cx - 92, 408 + bob); g.lineTo(cx + 92, 408 + bob);
    g.lineTo(cx + 82, 700 + bob); g.quadraticCurveTo(cx, 728 + bob, cx - 82, 700 + bob);
    g.closePath(); g.fillStyle = pal.top; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 8; g.stroke();
    g.fillStyle = pal.topDark; g.fillRect(cx - 52, 600 + bob, 104, 72);
    g.strokeStyle = OUT; g.lineWidth = 6; g.strokeRect(cx - 52, 600 + bob, 104, 72);
    limb(cx - 18, 430 + bob, cx - 22, 505 + bob, 9, '#ffffff');
    limb(cx + 18, 430 + bob, cx + 22, 505 + bob, 9, '#ffffff');
    ell(cx, 520 + bob, 26, 26, pal.accent, 6);
    // lengan per pose
    const arm = (side, kind) => {
      const sx = cx + side * 88, sy = 452 + bob;
      let ex = sx + side * 62, ey = sy + 190;
      if (kind === 'up' || kind === 'wave') { ex = sx + side * 88; ey = sy - 150 + Math.sin(f * 0.5 + seed) * (kind === 'wave' ? 24 : 6); }
      if (kind === 'point') { ex = sx + side * 128; ey = sy + 30; }
      if (kind === 'cheek') { ex = cx + side * 96; ey = 300 + bob; }
      if (kind === 'cross') { ex = cx - side * 48; ey = sy + 128; }
      if (kind === 'thumb') { ex = sx + side * 84; ey = sy - 66; }
      if (kind === 'hold') { ex = cx + side * 40; ey = sy + 168; }   // memegang mug/kayu di depan
      limb(sx, sy, ex, ey, 38, pal.top);
      ell(ex, ey, 27, 27, pal.skin, 7);
      if (kind === 'thumb') limb(ex, ey - 6, ex + side * 5, ey - 48, 18, pal.skin);
      if (kind === 'hold') { ell(ex, ey - 14, 30, 24, '#f2c14e', 6); }
    };
    arm(-1, pose.L); arm(1, pose.R);
    // leher + wajah anime (dagu runcing)
    g.fillStyle = pal.skin; g.fillRect(cx - 24, 352 + bob, 48, 66);
    g.beginPath();
    g.moveTo(cx - 104, 168 + bob);
    g.quadraticCurveTo(cx - 108, 300 + bob, cx - 52, 362 + bob);
    g.quadraticCurveTo(cx, 398 + bob, cx + 52, 362 + bob);
    g.quadraticCurveTo(cx + 108, 300 + bob, cx + 104, 168 + bob);
    g.quadraticCurveTo(cx, 84 + bob, cx - 104, 168 + bob);
    g.closePath(); g.fillStyle = pal.skin; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 8; g.stroke();
    // poni anime berlapis
    g.beginPath();
    g.moveTo(cx - 112, 210 + bob);
    g.quadraticCurveTo(cx - 118, 62 + bob, cx, 52 + bob);
    g.quadraticCurveTo(cx + 118, 62 + bob, cx + 112, 210 + bob);
    g.quadraticCurveTo(cx + 82, 138 + bob, cx + 52, 196 + bob);
    g.quadraticCurveTo(cx + 22, 128 + bob, cx - 6, 188 + bob);
    g.quadraticCurveTo(cx - 38, 124 + bob, cx - 66, 192 + bob);
    g.quadraticCurveTo(cx - 92, 140 + bob, cx - 112, 210 + bob);
    g.closePath(); g.fillStyle = pal.hair; g.fill();
    g.strokeStyle = OUT; g.lineWidth = 8; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 11;
    g.beginPath(); g.arc(cx - 18, 128 + bob, 74, Math.PI * 1.15, Math.PI * 1.55); g.stroke();
    ell(cx + 96, 128 + bob, 15, 15, pal.accent, 5);   // jepit
    // mata besar anime
    const blink = blinkAt(f, seed);
    const look = (pose.look || 0) * 13;
    [-52, 52].forEach((dx) => {
      const ex = cx + dx + look, ey = 262 + bob;
      if (pose.expr === 'laugh' || blink > 0.6) {
        g.strokeStyle = OUT; g.lineWidth = 11;
        g.beginPath(); g.arc(ex, ey + 10, 34, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else {
        ell(ex, ey, 33, 47, '#ffffff', 7);
        ell(ex, ey + 7, 25, 38, pal.eye);
        ell(ex, ey + 12, 13, 22, '#241726');
        ell(ex - 9, ey - 13, 10, 13, '#ffffff');
        ell(ex + 10, ey + 19, 6, 8, '#ffffff');
        g.strokeStyle = OUT; g.lineWidth = 10;
        g.beginPath(); g.arc(ex, ey - 3, 36, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
        limb(ex - 34, ey - 26, ex - 50, ey - 42, 8, OUT);
      }
    });
    g.strokeStyle = pal.hairDark; g.lineWidth = 8;
    const browY = pose.expr === 'shock' ? 196 + bob : pose.expr === 'stern' ? 216 + bob : 206 + bob;
    [-52, 52].forEach((dx) => {
      g.beginPath(); g.moveTo(cx + dx - 27, browY);
      g.quadraticCurveTo(cx + dx, browY - 11, cx + dx + 27, browY); g.stroke();
    });
    [-82, 82].forEach((dx) => {
      ell(cx + dx, 312 + bob, 30, 16, 'rgba(255,130,165,0.5)');
    });
    ell(cx, 302 + bob, 5, 8, 'rgba(200,140,110,0.8)');
    const my = 340 + bob;
    g.strokeStyle = OUT; g.lineWidth = 9;
    if (pose.expr === 'shock') { ell(cx, my + 6, 18, 24, '#8a3b4a', 7); ell(cx, my + 18, 10, 9, '#ff8fab'); }
    else if (pose.expr === 'laugh' || pose.expr === 'grin') {
      g.beginPath(); g.arc(cx, my - 14, 34, Math.PI * 0.12, Math.PI * 0.88); g.closePath();
      g.fillStyle = '#8a3b4a'; g.fill(); g.stroke();
      ell(cx, my + 10, 18, 10, '#ff8fab');
      g.fillStyle = '#ffffff'; g.fillRect(cx - 29, my - 12, 58, 12);
    } else if (pose.expr === 'stern') {
      g.beginPath(); g.moveTo(cx - 20, my + 8); g.quadraticCurveTo(cx, my - 4, cx + 20, my + 8); g.stroke();
    } else if (pose.expr === 'sleepy') {
      ell(cx, my + 4, 13, 16, '#8a3b4a', 6);
    } else {
      g.beginPath(); g.arc(cx, my - 10, 23, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
    }
    ch.tex.needsUpdate = true;
  }

  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.38, 28),
      new THREE.MeshBasicMaterial({ color: '#16281a', transparent: true, opacity: 0.4, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, h };
  };
  const hero = mkChar(1.3, 2.17);
  const HERO_PAL = { hair: '#1fb6a6', hairHi: '#7fe8dc', hairDark: '#0e6e63', skin: '#ffe3d3',
    top: '#f78fb8', topDark: '#e56a9c', pants: '#3a4a7d', shoe: '#fdf6e3', eye: '#0e8a7d', accent: '#f2c14e' };
  const mates = [
    { ...mkChar(1.12, 1.87), seed: 11, x: 1.42, z: 0.15,
      pal: { hair: '#f2a03c', hairHi: '#ffd98a', hairDark: '#a85d14', skin: '#f5c9a0',
        top: '#4f7fb8', topDark: '#3a6396', pants: '#54382a', shoe: '#d9534f', eye: '#7a4a1e', accent: '#e58bb1' } },
    { ...mkChar(1.12, 1.87), seed: 23, x: -1.68, z: 0.1,
      pal: { hair: '#9b7ede', hairHi: '#c9b3f5', hairDark: '#5f439e', skin: '#e8b58c',
        top: '#4d8a3a', topDark: '#3a6e2c', pants: '#2b2f3a', shoe: '#f2c14e', eye: '#5f439e', accent: '#7fe8dc' } },
  ];

  function poseAt(f) {
    if (f < 86) return { expr: f < 40 ? 'shock' : 'neutral', L: 'cheek', R: 'up', look: 0.4 };
    if (f < 153) return { expr: 'stern', L: 'cross', R: 'point', look: 0.5 };
    if (f < 234) return { expr: 'smile', L: 'hold', R: 'point', look: 0.6 };
    if (f < 372) return { expr: f < 272 ? 'sleepy' : 'relief', L: 'hold', R: 'up', look: 0.3 };
    if (f < 595) return { expr: 'grin', L: 'up', R: 'thumb', look: 0.3 };
    if (f < 784) return { expr: 'grin', L: 'wave', R: 'wave', look: -0.3 };
    if (f < 948) return { expr: 'sleepy', L: 'hold', R: 'cheek', look: 0.1 };
    if (f < 1050) return { expr: 'relief', L: 'cheek', R: 'up', look: 0.3 };
    return { expr: f < 1159 ? 'grin' : 'laugh', L: 'up', R: 'thumb', look: 0 };
  }
  // besar api per beat
  function fireAt(f) {
    let s = 0.85;
    s += seg(f, 86, 120) * 0.9;                    // semangat besar meledak
    s -= seg(f, 128, 165) * 0.95;                  // lalu menyusut
    s += seg(f, 272, 345) * 0.55;                  // kayu alasan masuk
    s += seg(f, 372, 470) * 0.18;                  // menang kecil
    s += seg(f, 595, 700) * 0.15;                  // teman
    s -= seg(f, 784, 850) * 0.38;                  // istirahat: api tenang kecil
    s -= seg(f, 900, 960) * 0.3;                   // hari buruk hujan
    s += seg(f, 985, 1060) * 0.55;                 // nyalakan lagi
    s += seg(f, 1107, 1180) * 0.3;                 // payoff hangat
    return Math.max(0.32, s);
  }

  const KEYS = [
    { f: 0,    p: [-0.85, 2.0, 5.8],  l: [-0.7, 1.5, -0.4] },
    { f: 86,   p: [-0.4, 2.15, 6.8],  l: [-0.3, 1.65, -0.6] },
    { f: 153,  p: [0.35, 2.6, 9.2],   l: [0.0, 1.9, -1.2] },
    { f: 234,  p: [0.5, 2.45, 8.2],   l: [0.05, 1.85, -1.0] },
    { f: 372,  p: [-0.45, 2.35, 7.6], l: [-0.15, 1.8, -0.9] },
    { f: 595,  p: [0.0, 2.4, 8.0],    l: [0.0, 1.85, -1.0] },
    { f: 784,  p: [0.45, 2.3, 7.7],   l: [0.1, 1.8, -0.9] },
    { f: 948,  p: [-0.35, 2.25, 7.3], l: [-0.1, 1.75, -0.9] },
    { f: 1050, p: [0.15, 2.35, 7.5],  l: [0.0, 1.85, -1.0] },
    { f: 1159, p: [-0.3, 2.2, 6.6],   l: [-0.2, 1.75, -0.8] },
    { f: 1230, p: [0.0, 2.4, 7.6],    l: [0.0, 1.9, -1.0] },
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    // orbit feel: ayunan x lembut mengelilingi api
    const orbit = Math.sin(f * 0.006) * 0.55;
    camera.position.set(
      lerp(a.p[0], b.p[0], t) + orbit + Math.sin(f * 0.021) * 0.02,
      lerp(a.p[1], b.p[1], t) + Math.cos(f * 0.017) * 0.015,
      lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
    camera.rotation.z += Math.sin(f * 0.013) * 0.004;
  }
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
    const fireS = fireAt(f);
    const flick = 1 + Math.sin(f * 0.55) * 0.07 + Math.sin(f * 1.31) * 0.05;
    fireLight.intensity = 26 * fireS * flick;
    fireLight.position.y = 0.7 + fireS * 0.55;
    flames.forEach((fl) => {
      const wob = 1 + Math.sin(f * 0.42 + fl.ph) * 0.14;
      fl.mesh.scale.set(fireS * (2 - wob) * 0.92, fireS * wob, fireS * 0.92);
      fl.mesh.rotation.y = f * 0.05 + fl.ph;
      fl.mesh.position.y = 0.28 + (fl.h * fireS * wob) / 2;
    });
    embers.forEach((e) => {
      const u = e.userData;
      const tt = ((f / 30) * u.sp + u.ph) % 1;
      e.position.set(Math.cos(u.a) * u.r + Math.sin(tt * 9 + u.ph * 7) * 0.14,
        0.45 + tt * (1.5 + fireS), Math.sin(u.a) * u.r);
      e.material.opacity = (1 - tt) * Math.min(1, fireS);
      e.visible = fireS > 0.4;
    });
    // kayu alasan: meluncur dari hero ke api lalu menetap
    const logP = seg(f, 285, 340);
    reasonLog.visible = f >= 262;
    reasonLog.position.set(lerp(-1.15, 0.18, logP), lerp(1.05, 0.3, logP) + Math.sin(logP * Math.PI) * 0.35,
      lerp(0.35, -0.05, logP));
    reasonLog.rotation.z = lerp(0.4, Math.PI / 2.4, logP);
    reasonLog.rotation.y = logP * 0.8;

    // hero di kiri api
    const pose = poseAt(f);
    const payHop = f >= 1165 ? Math.abs(Math.sin((f - 1165) * 0.2)) * 0.06 * (1 - ramp(f, 1200, 1226)) : 0;
    drawAnime(hero, f, { ...pose, hop: payHop * 0.7 }, 5, HERO_PAL);
    hero.mesh.position.set(-0.88 + seg(f, 595, 680) * 0.1, hero.h / 2 + payHop, 0.25);
    hero.blob.position.set(hero.mesh.position.x, 0.07, 0.25);
    faceCam(hero.mesh);
    // kawan seperjuangan muncul beat teman
    mates.forEach((mate, i) => {
      const inn = back(ramp(f, 600 + i * 48, 634 + i * 48));
      mate.mesh.visible = inn > 0.01; mate.blob.visible = mate.mesh.visible;
      if (!mate.mesh.visible) return;
      const sleepy = f >= 800 && f < 940;
      drawAnime(mate, f, {
        expr: sleepy ? 'sleepy' : (f >= 1165 ? 'laugh' : 'grin'),
        L: sleepy ? 'hold' : 'wave', R: sleepy ? 'cheek' : 'up', look: -0.35,
        hop: f >= 1165 ? Math.abs(Math.sin((f - 1165) * 0.22 + i)) * 0.045 : 0,
      }, mate.seed, mate.pal);
      mate.mesh.position.set(mate.x, mate.h / 2 +
        (f >= 1165 ? Math.abs(Math.sin((f - 1165) * 0.22 + i)) * 0.05 : 0), mate.z);
      mate.mesh.scale.setScalar(Math.max(0.001, inn));
      mate.blob.position.set(mate.x, 0.07, mate.z);
      faceCam(mate.mesh);
    });

    // kartu beat
    placeCard(qCard, f, -0.25, 2.95 + seg(f, 80, 105) * 1.2, 0.1,
      back(ramp(f, 8, 26)) * (1 - seg(f, 80, 105)));
    placeCard(reasonCard, f, 0, 3.85, -1.9, back(ramp(f, 165, 192)) * (1 - seg(f, 355, 390)));
    placeCard(winCard, f, 0.55, 3.6, -1.6, back(ramp(f, 385, 412)) * (1 - seg(f, 580, 615)));
    placeCard(friendCard, f, 0, 4.0, -2.1, back(ramp(f, 608, 638)) * (1 - seg(f, 775, 810)));
    placeCard(restCard, f, -0.5, 3.7, -1.8, back(ramp(f, 792, 820)) * (1 - seg(f, 930, 965)));
    placeCard(zzzCard, f, -1.1, 3.15, -0.2,
      back(ramp(f, 845, 872)) * (1 - seg(f, 935, 968)));
    placeCard(heartCard, f, 0.5, 3.1, -1.2,
      back(ramp(f, 700, 728)) * (1 - seg(f, 790, 822)) + back(ramp(f, 1120, 1148)));
    placeCard(checkCard, f, 0.35, 3.45, -1.4,
      back(ramp(f, 1062, 1090)) * (1 - seg(f, 1145, 1175)));

    // hujan hari buruk
    const rainP = seg(f, 915, 955) * (1 - seg(f, 1005, 1055));
    rainCloud.visible = rainP > 0.02;
    rainCloud.position.x = Math.sin(f * 0.01) * 0.3;
    rainCloud.scale.setScalar(1.7 * Math.max(0.01, rainP));
    rain.forEach((d) => {
      d.visible = rainP > 0.05;
      if (!d.visible) return;
      const u = d.userData;
      const yy = 4.6 - (((f / 30) * 2.6 + u.ph * 4.6) % 4.6);
      d.position.set(u.x + yy * 0.06, yy, u.z);
      d.material.opacity = 0.75 * rainP;
    });
    // lingkungan hidup
    skyStars.forEach((s) => { s.material.opacity = 0.45 + Math.abs(Math.sin(f * 0.05 + s.userData.ph)) * 0.55; });
    clouds.forEach((c, i) => { if (c !== rainCloud) c.position.x += Math.sin(f * 0.004 + i * 2) * 0.0016; });
    pines.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.035 + i * 1.3) * 0.01; });
    tentA.fl.rotation.y = Math.sin(f * 0.16) * 0.4;
    tentB.fl.rotation.y = Math.sin(f * 0.16 + 2) * 0.4;
    flies.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.023 + u.ph) * 0.35,
        u.y + Math.sin(f * 0.031 + u.ph * 2) * 0.22, u.z);
      d.material.opacity = 0.25 + Math.abs(Math.sin(f * 0.07 + u.ph)) * 0.65;
    });
    renderer.render(scene, camera);
  }
  return { renderFrame };
}
