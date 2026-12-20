// Bengkel rel 3D (three.js) + karakter 2D biasa (faceless_shorts_sendiri Deep Dive 3D)
// + kinetic typography kata raksasa (mograph_lirik)
// + kamera kontinu relay antar elemen (kinetic_mograph_master).
// BUKAN cartoon_short. Seluruh state murni fungsi frame: deterministik.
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
  scene.background = new THREE.Color('#f6cf9a');
  scene.fog = new THREE.Fog('#eec493', 15, 36);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 100);

  const grad = (() => { const d = new Uint8Array([110, 110, 110, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const texM = (c, rx = 1, ry = 1, color = '#ffffff') => toon({ map: P.tex(c, rx, ry), color });
  const M = {
    ground: texM(P.dirt(31), 6, 6, '#c79a68'),
    gravel: toon({ color: '#8d7a63' }),
    rust: toon({ color: '#c85a2a' }), rustDark: toon({ color: '#9c3f1c' }),
    orange: toon({ color: '#e8842c' }), cream: texM(P.plaster(32, 40), 1.4, 1.4, '#ffe9c9'),
    wood: texM(P.beam(33, [32, 44, 36]), 1, 1), woodDark: toon({ color: '#6b4630' }),
    metal: toon({ color: '#aeb9c4' }), dark: toon({ color: '#2b2f3a' }),
    teal: toon({ color: '#147d8a' }), yellow: toon({ color: '#f2c14e' }),
    red: toon({ color: '#d9534f' }), green: toon({ color: '#4d8a3a' }),
    leaf: toon({ color: '#4f9a44' }), leafDark: toon({ color: '#35702e' }),
    trunk: toon({ color: '#7a5233' }), white: toon({ color: '#f7f2e6' }),
    brick: texM(P.stone(34, 18, 42, 52, 96, 48), 2, 1.4),
    glass: new THREE.MeshBasicMaterial({ color: '#bfe6f2', transparent: true, opacity: 0.75 }),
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

  scene.add(new THREE.HemisphereLight('#fff6e0', '#8a6a42', 1.25));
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
  // rel kereta diagonal + bantalan
  const rails = new THREE.Group(); rails.position.set(0, 0, -1.9); rails.rotation.y = 0.06; scene.add(rails);
  add(box(11, 0.07, 1.5), M.gravel, 0, 0.035, 0, rails, false).castShadow = false;
  for (let i = 0; i < 15; i++)
    add(box(0.24, 0.07, 1.25), M.woodDark, -4.9 + i * 0.7, 0.09, 0, rails, false);
  [-0.42, 0.42].forEach((z) => add(box(11, 0.09, 0.09), M.metal, 0, 0.16, z, rails, false));

  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    add(cyl(0.11, 0.16, 0.85), M.trunk, 0, 0.42, 0, g);
    [[0, 1.3, 0, 0.62], [-0.45, 1.0, 0.1, 0.42], [0.45, 1.05, -0.08, 0.44], [0.05, 1.72, 0, 0.42]]
      .forEach(([bx, by, bz, r], i) => add(sph(r), i % 2 ? M.leafDark : M.leaf, bx, by, bz, g, false));
    return g;
  };
  const trees = [tree(-3.9, -3.4, 1.25), tree(4.0, -3.2, 1.15), tree(-4.4, -0.5, 1.0), tree(4.5, 0.0, 1.05)];

  // ---- bengkel bata di belakang ----
  const shop = new THREE.Group(); shop.position.set(0.4, 0, -4.6); scene.add(shop);
  add(box(6.4, 3.1, 0.5), M.brick, 0, 1.55, 0, shop);
  const shopRoof = add(cone(4.6, 1.15, 4), M.rustDark, 0, 3.68, 0, shop);
  shopRoof.rotation.y = Math.PI / 4; shopRoof.scale.z = 0.32;
  add(box(2.3, 2.0, 0.14), M.dark, -1.35, 1.0, 0.3, shop);            // pintu bengkel gelap
  add(box(2.5, 0.18, 0.2), M.woodDark, -1.35, 2.08, 0.3, shop);
  [[1.35, 2.15], [2.45, 2.15]].forEach(([x, y]) => {
    add(box(0.85, 0.95, 0.12), M.woodDark, x, y, 0.3, shop);
    add(box(0.68, 0.78, 0.14), M.glass, x, y, 0.31, shop, false).castShadow = false;
  });
  add(cyl(0.16, 0.2, 1.15, 12), M.rust, 2.5, 3.9, -0.1, shop);        // cerobong bengkel

  // ---- lokomotif oranye karat, huruf R generik ----
  const train = new THREE.Group(); train.position.set(0.75, 0.2, -1.9); scene.add(train);
  const boiler = add(cyl(0.52, 0.52, 1.9, 24), M.rust, -0.45, 1.12, 0, train);
  boiler.rotation.z = Math.PI / 2;
  add(sph(0.52, 24), M.rustDark, -1.4, 1.12, 0, train).scale.x = 0.45;
  add(cyl(0.13, 0.2, 0.62, 14), M.dark, -1.18, 1.85, 0, train);       // cerobong
  add(sph(0.24, 16), M.yellow, -0.35, 1.68, 0, train, false);         // kubah uap
  add(box(1.15, 1.45, 1.15), M.orange, 0.95, 1.28, 0, train);         // kabin
  const cabRoof = add(cone(1.05, 0.42, 4), M.rustDark, 0.95, 2.22, 0, train);
  cabRoof.rotation.y = Math.PI / 4; cabRoof.scale.z = 0.95;
  add(box(0.62, 0.62, 0.08), M.glass, 0.95, 1.55, 0.59, train, false).castShadow = false;
  add(box(3.1, 0.22, 1.2), M.dark, -0.1, 0.52, 0, train);             // rangka
  const wheels = [];
  [[-1.05, 0.34], [-0.25, 0.34], [0.75, 0.46]].forEach(([x, r]) => {
    [-0.52, 0.52].forEach((z) => {
      const w = add(cyl(r, r, 0.12, 22), M.dark, x, r, z, train);
      w.rotation.x = Math.PI / 2;
      const hub = add(cyl(r * 0.32, r * 0.32, 0.14, 12), M.yellow, x, r, z, train, false);
      hub.rotation.x = Math.PI / 2;
      wheels.push(w, hub);
    });
  });
  const cow = add(cone(0.62, 0.85, 4), M.metal, -1.85, 0.42, 0, train);
  cow.rotation.z = Math.PI / 2.4; cow.scale.z = 1.5;
  // uap cerobong
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  const steams = [];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(sph(0.14, 12), steamMat);
    s.userData = { ph: i / 8 }; s.castShadow = false; train.add(s); steams.push(s);
  }

  // peti, tong, perkakas
  [[-2.7, -0.7, 0.62], [-2.05, -0.85, 0.48], [-2.45, -0.75, 0.4]].forEach(([x, z, s], i) => {
    const c = add(box(s, s, s), M.wood, x, s / 2 + (i === 2 ? 0.62 : 0), z);
    c.rotation.y = i * 0.3;
  });
  [[2.85, -0.55, M.teal], [3.35, -0.85, M.rust]].forEach(([x, z, m]) => {
    add(cyl(0.3, 0.3, 0.85, 18), m, x, 0.43, z);
    add(cyl(0.32, 0.32, 0.09, 18), M.dark, x, 0.68, z, scene, false);
  });
  // lampu sinyal rel
  const signal = new THREE.Group(); signal.position.set(-2.9, 0, -1.15); scene.add(signal);
  add(cyl(0.05, 0.07, 1.9, 10), M.dark, 0, 0.95, 0, signal, false);
  add(box(0.34, 0.78, 0.2), M.dark, 0, 2.05, 0, signal);
  const sigRed = add(sph(0.1, 12), new THREE.MeshBasicMaterial({ color: '#5a1610' }), 0, 2.26, 0.12, signal, false);
  const sigGreen = add(sph(0.1, 12), new THREE.MeshBasicMaterial({ color: '#2ea043' }), 0, 1.86, 0.12, signal, false);
  sigRed.castShadow = sigGreen.castShadow = false;
  // lampu gantung
  const bulbs = [];
  for (let i = 0; i < 9; i++) {
    const x = -3.2 + i * 0.8, y = 3.95 - Math.sin(i / 8 * Math.PI) * 0.35;
    const b = add(sph(0.07, 10), M.glow, x, y, -3.1, scene, false);
    b.castShadow = false; bulbs.push(b);
  }

  // ---- kartu teks canvas ----
  const textCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const labelCard = (txt, bg, fg, w = 1.05) => {
    const c = textCanvas(640, 300, (g, cw, ch) => {
      g.fillStyle = bg; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 58); g.fill(); g.stroke();
      g.fillStyle = fg; g.font = `900 ${txt.length > 9 ? 60 : 92}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 6);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.47),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  };
  // huruf R generik di badan lokomotif (bukan logo resmi)
  const rCard = (() => {
    const c = textCanvas(420, 420, (g) => {
      g.fillStyle = '#f7f2e6'; g.strokeStyle = INK; g.lineWidth = 18;
      g.beginPath(); g.arc(210, 210, 185, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#c85a2a'; g.font = '900 250px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R', 210, 226);
      g.fillStyle = INK;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
        g.beginPath(); g.arc(210 + Math.cos(a) * 158, 210 + Math.sin(a) * 158, 13, 0, 7); g.fill(); }
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; train.add(m); m.position.set(-0.45, 1.12, 0.54); return m;
  })();
  const signCard = labelCard('BENGKEL R', '#9c3f1c', '#ffffff', 1.55);
  signCard.position.set(0.4, 3.15, -4.28);
  const browserCard = labelCard('🌐 BROWSER', '#147d8a', '#ffffff', 1.3);
  const serverCard = labelCard('🖥 SERVER', '#2b2f3a', '#7ee787', 1.3);
  const toolCard = labelCard('🛠 TOOL', '#e8842c', '#ffffff', 1.3);
  const checkCard = labelCard('✓ AMAN', '#4d8a3a', '#ffffff', 1.05);
  const heartCard = labelCard('♥ RAMAI', '#c85a2a', '#ffffff', 1.15);

  // ---- perisai keamanan ----
  const shield = new THREE.Group(); scene.add(shield);
  (() => {
    const c = textCanvas(520, 620, (g) => {
      g.beginPath();
      g.moveTo(260, 30); g.lineTo(470, 110); g.lineTo(470, 300);
      g.quadraticCurveTo(470, 500, 260, 590);
      g.quadraticCurveTo(50, 500, 50, 300); g.lineTo(50, 110); g.closePath();
      g.fillStyle = '#2ea043'; g.fill(); g.lineWidth = 20; g.strokeStyle = INK; g.stroke();
      g.beginPath();
      g.moveTo(260, 85); g.lineTo(415, 145); g.lineTo(415, 300);
      g.quadraticCurveTo(415, 455, 260, 525);
      g.quadraticCurveTo(105, 455, 105, 300); g.lineTo(105, 145); g.closePath();
      g.fillStyle = '#57c96b'; g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 52; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(165, 310); g.lineTo(240, 395); g.lineTo(365, 215); g.stroke();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.25),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; shield.add(m);
  })();
  // bug/error merah yang ditolak perisai
  const bug = new THREE.Group(); scene.add(bug);
  add(sph(0.3, 18), M.red, 0, 0, 0, bug, false).scale.set(1, 0.85, 0.7);
  add(sph(0.17, 14), M.dark, 0, 0.24, 0.1, bug, false);
  [-1, 1].forEach((s) => {
    add(sph(0.055, 8), M.white, s * 0.07, 0.3, 0.26, bug, false);
    for (let i = 0; i < 3; i++) {
      const leg = add(cyl(0.025, 0.025, 0.42, 6), M.dark, s * 0.36, -0.08 - i * 0.1, 0, bug, false);
      leg.rotation.z = s * (1.15 - i * 0.25);
    }
  });
  const bugCard = labelCard('CRASH!', '#7a1610', '#ffd98a', 0.85);

  // ---- speedometer ----
  const gauge = new THREE.Group(); gauge.position.set(1.52, 0, 0.15); scene.add(gauge);
  add(cyl(0.05, 0.07, 1.15, 10), M.dark, 0, 0.57, 0, gauge, false);
  const gaugeFace = (() => {
    const c = textCanvas(520, 520, (g) => {
      g.fillStyle = '#f7f2e6'; g.strokeStyle = INK; g.lineWidth = 18;
      g.beginPath(); g.arc(260, 260, 235, 0, 7); g.fill(); g.stroke();
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.78 + i / 10 * Math.PI * 1.44;
        g.strokeStyle = i > 7 ? '#d9534f' : INK; g.lineWidth = i % 5 === 0 ? 14 : 8;
        g.beginPath();
        g.moveTo(260 + Math.cos(a) * 178, 260 + Math.sin(a) * 178);
        g.lineTo(260 + Math.cos(a) * 212, 260 + Math.sin(a) * 212); g.stroke();
      }
      g.fillStyle = '#c85a2a'; g.font = '900 64px system-ui, sans-serif';
      g.textAlign = 'center'; g.fillText('CEPAT', 260, 395);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; m.position.y = 1.62; gauge.add(m); return m;
  })();
  const needle = add(box(0.05, 0.4, 0.03), M.red, 0, 1.62, 0.04, gauge, false);
  needle.geometry.translate(0, 0.17, 0);

  // ---- tangga curam belajar + jam compile ----
  const stairs = new THREE.Group(); stairs.position.set(-2.35, 0, -1.15); scene.add(stairs);
  for (let i = 0; i < 7; i++)
    add(box(0.85, 0.16 + i * 0.3, 0.34), i % 2 ? M.wood : M.woodDark, 0, (0.16 + i * 0.3) / 2, -i * 0.34, stairs);
  const clockCard = (() => {
    const c = textCanvas(460, 460, (g) => {
      g.fillStyle = '#f7f2e6'; g.strokeStyle = INK; g.lineWidth = 18;
      g.beginPath(); g.arc(230, 230, 205, 0, 7); g.fill(); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
        g.fillStyle = INK; g.beginPath();
        g.arc(230 + Math.cos(a) * 168, 230 + Math.sin(a) * 168, 10, 0, 7); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 20; g.lineCap = 'round';
      g.beginPath(); g.moveTo(230, 230); g.lineTo(230, 105); g.stroke();
      g.strokeStyle = '#d9534f'; g.lineWidth = 14;
      g.beginPath(); g.moveTo(230, 230); g.lineTo(335, 285); g.stroke();
      g.fillStyle = '#c85a2a'; g.beginPath(); g.arc(230, 230, 24, 0, 7); g.fill();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m); return m;
  })();
  const compileCard = labelCard('COMPILE…', '#2b2f3a', '#f2c14e', 1.25);

  // tongkat sulap dicoret (bukan sulap)
  const wand = new THREE.Group(); scene.add(wand);
  const wandStick = add(cyl(0.035, 0.05, 1.15, 10), M.dark, 0, 0, 0, wand, false);
  wandStick.rotation.z = 0.7;
  add(sph(0.13, 10), M.yellow, 0.4, 0.48, 0, wand, false);
  const crossCard = (() => {
    const c = textCanvas(420, 420, (g) => {
      g.strokeStyle = '#d9534f'; g.lineWidth = 46; g.lineCap = 'round';
      g.beginPath(); g.moveTo(70, 70); g.lineTo(350, 350); g.stroke();
      g.beginPath(); g.moveTo(350, 70); g.lineTo(70, 350); g.stroke();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    m.castShadow = false; wand.add(m); m.position.z = 0.08; return m;
  })();

  // ---- kata raksasa kinetic (mograph_lirik) ----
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
    if (mode === 'stack') {
      g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.85)';
      [-118, 118].forEach((dy) => g.strokeText(word, 700, 280 + dy));
    }
    if (mode === 'glitch') {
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
    { word: 'RUST', a: 42, b: 122, color: '#ffb347', glow: '#ff7b2e', mode: 'plain', x: 0, y: 3.18, z: -1.2 },
    { word: 'CEPAT', a: 128, b: 212, color: '#f2c14e', glow: '#ff9d2e', mode: 'glitch', x: 0, y: 3.15, z: -1.1 },
    { word: 'AMAN', a: 218, b: 300, color: '#7ee787', glow: '#2ea043', mode: 'plain', x: 0, y: 3.18, z: -1.2 },
    { word: 'ERROR?!', a: 345, b: 452, color: '#ffffff', glow: '#ff2e4d', mode: 'stack', x: 0, y: 3.18, z: -1.15 },
    { word: 'RAMAI!', a: 1148, b: 1238, color: '#ffb347', glow: '#ff7b2e', mode: 'glitch', x: 0, y: 3.2, z: -1.1 },
  ];
  // marquee komunitas
  const marqCanvas = document.createElement('canvas');
  marqCanvas.width = 1600; marqCanvas.height = 150;
  const marqTex = new THREE.CanvasTexture(marqCanvas); marqTex.colorSpace = THREE.SRGBColorSpace;
  marqTex.wrapS = THREE.RepeatWrapping;
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.42),
    new THREE.MeshBasicMaterial({ map: marqTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  marquee.castShadow = false; scene.add(marquee);
  (function drawMarquee() {
    const g = marqCanvas.getContext('2d');
    g.fillStyle = '#5a2a10'; g.fillRect(0, 0, 1600, 150);
    g.fillStyle = '#ffd98a'; g.font = '900 92px system-ui, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('RUST • KOMUNITAS • RUST • KOMUNITAS • ', 0, 80);
    marqTex.needsUpdate = true;
  })();

  // ---- papan kode borrow checker ----
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 900; codeCanvas.height = 760;
  const codeTex = new THREE.CanvasTexture(codeCanvas); codeTex.colorSpace = THREE.SRGBColorSpace;
  const codeBoard = new THREE.Group(); codeBoard.position.set(1.3, 1.95, -0.85); scene.add(codeBoard);
  add(box(1.72, 1.46, 0.08), M.dark, 0, 0, -0.045, codeBoard);
  const codeFace = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.35),
    new THREE.MeshBasicMaterial({ map: codeTex }));
  codeFace.position.z = 0.01; codeBoard.add(codeFace);
  add(box(0.09, 1.15, 0.09), M.woodDark, -0.62, -1.28, -0.05, codeBoard);
  add(box(0.09, 1.15, 0.09), M.woodDark, 0.62, -1.28, -0.05, codeBoard);
  const CODE_LINES = [
    { txt: 'fn main() {', at: 300, col: '#7ee787' },
    { txt: '  let data = muat();', at: 330, col: '#f7f2e6' },
    { txt: '  pinjam(&data);', at: 365, col: '#79c0ff' },
    { txt: '  // borrow checker:', at: 400, col: '#ffa657' },
    { txt: '  // AMAN ✓', at: 432, col: '#7ee787' },
    { txt: '}', at: 462, col: '#7ee787' },
    { txt: 'cargo run // JALAN!', at: 960, col: '#f2c14e' },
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
    g.fillText('main.rs', 230, 40);
    g.font = '700 47px ui-monospace, monospace';
    CODE_LINES.forEach((ln, i) => {
      const p = seg(f, ln.at, ln.at + 22);
      if (p <= 0) return;
      const chars = Math.max(1, Math.floor(ln.txt.length * p));
      const hl = f >= ln.at && f < ln.at + 55;
      if (hl) { g.fillStyle = 'rgba(242,193,78,0.20)'; g.fillRect(18, 108 + i * 82, 864, 66); }
      g.fillStyle = ln.col;
      g.fillText(ln.txt.slice(0, chars), 44, 142 + i * 82);
    });
    codeTex.needsUpdate = true;
  }

  // confetti + debu
  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.07);
  const starMats = [M.yellow, M.orange, M.red, M.green, M.teal]
    .map((m) => new THREE.MeshBasicMaterial({ color: m.color }));
  const srng = P.rng(77);
  for (let i = 0; i < 32; i++) {
    const s = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
    s.userData = { a: srng() * Math.PI * 2, r: 0.6 + srng() * 1.9, h: 1.6 + srng() * 2.1, sp: 0.6 + srng() * 1.4, ph: srng() * 7 };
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

  // ---- karakter 2D ANIME proporsi normal: hero + montir + kerumunan ----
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
  const hero = mkChar(1.5, 2.25);
  const montir = mkChar(1.34, 2.0);
  const HERO_OUTFIT = { tunic: '#c85a2a', skin: '#ffe3d3', hair: '#4a2c1a', hairHi: '#8a5a34', eye: '#7a4a1e', style: 0 };
  const MONTIR_OUTFIT = { tunic: '#147d8a', skin: '#f5c9a0', hair: '#1c1c26', hairHi: '#4a4a66', eye: '#2a4a7a', style: 1 };
  const CROWD_COLS = ['#d9534f', '#147d8a', '#4d8a3a', '#e58bb1', '#f2c14e', '#7a5fb0', '#e8842c', '#3a7bd5'];
  const crowd = CROWD_COLS.map((col, i) => {
    const ch = mkChar(0.9, 1.33);
    ch.outfit = { tunic: col, skin: ['#ffe3d3', '#f5c9a0', '#e8b58c'][i % 3],
      hair: ['#2b211c', '#7a3b1e', '#1fb6a6', '#e58bb1', '#f2a03c', '#9b7ede', '#3a4a7d', '#c23b4e'][i],
      hairHi: ['#5a4636', '#b06a3a', '#7fe8dc', '#ffb3d1', '#ffd98a', '#c9b3f5', '#7a90c9', '#ff8fa0'][i],
      eye: ['#7a4a1e', '#2a4a7a', '#0e8a7d', '#a03a5e', '#7a4a1e', '#5f439e', '#2a4a7a', '#7a2a2a'][i],
      style: i % 3 };
    ch.seed = 20 + i * 3;
    ch.home = [-2.45 + i * 0.7, 0.45 - (i % 2) * 0.5];
    return ch;
  });

  function heroPose(f) {
    if (f < 125) return { expr: 'neutral', L: 'cheek', R: 'point', look: 0.7, tilt: -2 };   // kenapa ramai?
    if (f < 215) return { expr: 'grin', L: 'up', R: 'wave', look: 0.5, tilt: -2.5 };          // cepat!
    if (f < 300) return { expr: 'grin', L: 'thumb', R: 'point', look: 0.4, tilt: -2 };        // aman
    if (f < 455) return { expr: 'shock', L: 'cheek', R: 'up', look: 0.6, tilt: 3 };           // compiler galak
    if (f < 600) return { expr: 'neutral', L: 'hip', R: 'point', look: 0.85, tilt: 1 };       // dipakai di mana-mana
    if (f < 725) return { expr: 'grin', L: 'wave', R: 'up', look: 0.2, tilt: -2 };            // komunitas tumbuh
    if (f < 840) return { expr: 'stern', L: 'cross', R: 'cheek', look: -0.4, tilt: -3 };      // curam + compile lama
    if (f < 945) return { expr: 'neutral', L: 'hip', R: 'point', look: 0.5, tilt: 1 };        // bukan sulap
    if (f < 1145) return { expr: 'grin', L: 'thumb', R: 'point', look: 0.3, tilt: -2 };       // alat tajam, cocok
    return { expr: 'laugh', L: 'up', R: 'thumb', look: 0, tilt: -2 };                         // ramai!
  }
  function montirPose(f) {
    if (f < 300) return { expr: 'grin', L: 'wave', R: 'point', look: -0.5, tilt: 2 };
    if (f < 600) return { expr: 'smile', L: 'hip', R: 'thumb', look: -0.4, tilt: 1.5 };
    if (f < 945) return { expr: 'grin', L: 'thumb', R: 'point', look: -0.5, tilt: 2 };
    return { expr: 'laugh', L: 'up', R: 'wave', look: -0.3, tilt: 2 };
  }

  // kamera kontinu relay: hero -> lokomotif -> speedometer -> perisai -> papan kode
  // -> kartu pemakaian -> kerumunan -> tangga -> tongkat -> payoff (anti-black)
  const KEYS = [
    { f: 0,    p: [-0.6, 1.95, 6.75],  l: [-0.7, 1.5, -0.8] },
    { f: 125,  p: [-0.1, 2.05, 7.95],  l: [0.0, 1.65, -1.5] },
    { f: 230,  p: [0.25, 2.15, 8.55],  l: [0.25, 1.8, -1.7] },
    { f: 360,  p: [0.1, 2.1, 8.35],    l: [0.1, 1.85, -1.6] },
    { f: 520,  p: [0.0, 2.2, 8.85],    l: [0.0, 1.9, -1.8] },
    { f: 660,  p: [-0.1, 2.1, 8.65],   l: [-0.1, 1.8, -1.7] },
    { f: 790,  p: [-0.45, 2.15, 8.25], l: [-0.55, 1.85, -1.8] },
    { f: 900,  p: [0.1, 2.1, 8.45],    l: [0.1, 1.8, -1.6] },
    { f: 1040, p: [0.0, 2.1, 8.55],    l: [0.0, 1.85, -1.7] },
    { f: 1160, p: [-0.3, 2.0, 7.75],   l: [-0.4, 1.65, -1.2] },
    { f: 1245, p: [-0.15, 2.05, 8.25], l: [-0.2, 1.7, -1.4] },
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
  // Karakter 2D ANIME proporsi NORMAL (bukan chibi/bean-head/stickman):
  // mata anime besar berkilau, rambut berlayer poni lancip, dagu runcing,
  // badan normal hoodie, lengan/kaki normal bertangan + sepatu.
  const CHAR_INK = '#33231a';
  const PANTS = ['#33506e', '#4a3b5c', '#37503c', '#5c3a3a', '#2f4f4f', '#54432a', '#3d3d55', '#6e4630'];
  const drawChar = (ch, f, outfit, pose, seed) => {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, seed);
    const bob = (id.bob + (pose.hop || 0)) * 60;
    g.save();
    g.translate(300, 965 - bob);
    g.rotate(((pose.tilt || 0) + id.tilt) * Math.PI / 180 * 0.6);
    g.translate(-300, -965);
    const hoodie = outfit.tunic, skin = outfit.skin, hair = outfit.hair;
    const pants = outfit.pants || PANTS[Math.abs(seed) % PANTS.length];
    const limb = (x1, y1, x2, y2, w, col) => {
      g.lineCap = 'round';
      g.strokeStyle = CHAR_INK; g.lineWidth = w + 14;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const blob = (x, y, rx, ry, col, lw = 9) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = col; g.fill();
      g.strokeStyle = CHAR_INK; g.lineWidth = lw; g.stroke();
    };
    const rrect = (x, y, w, h, r, col, lw = 9) => {
      g.beginPath(); g.roundRect(x, y, w, h, r);
      g.fillStyle = col; g.fill();
      g.strokeStyle = CHAR_INK; g.lineWidth = lw; g.stroke();
    };
    // kaki bercelana tebal + sepatu
    limb(256, 600, 240, 862, 68, pants);
    limb(344, 600, 360, 862, 68, pants);
    blob(230, 892, 56, 28, '#f4f1ea'); blob(370, 892, 56, 28, '#f4f1ea');
    g.fillStyle = hoodie;
    g.beginPath(); g.ellipse(230, 884, 52, 15, 0, Math.PI, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(370, 884, 52, 15, 0, Math.PI, Math.PI * 2); g.fill();
    // titik tangan per pose (bahu di 192/408, 392)
    const wave = Math.sin(f * 0.35 + seed) * 26;
    const handAt = (side, kind) => {
      const s = side === 'L' ? -1 : 1, sx = 300 + s * 96;
      switch (kind) {
        case 'up': return [sx + s * 78, 205];
        case 'wave': return [sx + s * 88 + wave * s, 195];
        case 'point': return [sx + s * 146, 385];
        case 'thumb': return [sx + s * 82, 478];
        case 'cheek': return [300 + s * 92, 292];
        case 'hip': return [300 + s * 118, 560];
        case 'cross': return [300 - s * 62, 505];
        default: return [sx + s * 52, 600];
      }
    };
    const arm = (side, kind) => {
      const s = side === 'L' ? -1 : 1;
      const [hx, hy] = handAt(side, kind);
      const ex = (300 + s * 96 + hx) / 2 + s * (kind === 'hip' ? 52 : 20);
      const ey = (392 + hy) / 2 + (kind === 'cross' ? 34 : 12);
      limb(300 + s * 96, 392, ex, ey, 52, hoodie);       // lengan atas bersleeve hoodie
      limb(ex, ey, hx, hy, 44, hoodie);                    // lengan bawah tetap tebal
      blob(hx, hy, 27, 27, skin, 7);                       // tangan
      if (kind === 'thumb') blob(hx + s * 6, hy - 36, 13, 22, skin, 7);
      if (kind === 'point') limb(hx, hy, hx + s * 40, hy - 4, 17, skin);
    };
    arm('L', pose.L || 'hang');
    // torso hoodie lebar
    g.beginPath();
    g.moveTo(212, 352);
    g.quadraticCurveTo(300, 322, 388, 352);
    g.quadraticCurveTo(406, 500, 396, 640);
    g.quadraticCurveTo(300, 664, 204, 640);
    g.quadraticCurveTo(194, 500, 212, 352);
    g.closePath();
    g.fillStyle = hoodie; g.fill();
    g.strokeStyle = CHAR_INK; g.lineWidth = 10; g.stroke();
    rrect(238, 548, 124, 78, 20, hoodie, 8);               // kantong kanguru
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 7;   // resleting
    g.beginPath(); g.moveTo(300, 372); g.lineTo(300, 540); g.stroke();
    g.strokeStyle = '#fff6e8'; g.lineWidth = 9; g.lineCap = 'round'; // tali hoodie
    g.beginPath(); g.moveTo(276, 368); g.lineTo(268, 428); g.stroke();
    g.beginPath(); g.moveTo(324, 368); g.lineTo(332, 428); g.stroke();
    arm('R', pose.R || 'hang');
    // leher + wajah ANIME (dagu runcing, mata besar berkilau)
    const hairHi = outfit.hairHi || '#6a4a34', eyeCol = outfit.eye || '#7a4a1e';
    const style = outfit.style || 0;
    rrect(278, 300, 44, 66, 14, skin, 7);
    g.save();
    g.translate(300, 212); g.rotate(id.headTilt * Math.PI / 180);
    // rambut belakang samping (layer jatuh di sisi wajah)
    g.beginPath();
    g.moveTo(-102, -70); g.quadraticCurveTo(-122, 40, -104, 128);
    g.quadraticCurveTo(-84, 96, -80, 40); g.lineTo(-78, -60); g.closePath();
    g.moveTo(102, -70); g.quadraticCurveTo(122, 40, 104, 128);
    g.quadraticCurveTo(84, 96, 80, 40); g.lineTo(78, -60); g.closePath();
    g.fillStyle = hair; g.fill(); g.strokeStyle = CHAR_INK; g.lineWidth = 7; g.stroke();
    // wajah dagu runcing
    g.beginPath();
    g.moveTo(-96, -62);
    g.quadraticCurveTo(-100, 52, -48, 112);
    g.quadraticCurveTo(0, 146, 48, 112);
    g.quadraticCurveTo(100, 52, 96, -62);
    g.quadraticCurveTo(0, -128, -96, -62);
    g.closePath(); g.fillStyle = skin; g.fill();
    g.strokeStyle = CHAR_INK; g.lineWidth = 8; g.stroke();
    blob(-98, 22, 14, 22, skin, 6); blob(98, 22, 14, 22, skin, 6); // telinga
    // poni anime berlayer lancip (3 variasi gaya)
    const spikes = style === 1
      ? [[-108,-28],[-84,-66],[-56,-18],[-30,-74],[-4,-22],[22,-78],[48,-20],[74,-70],[108,-30]]
      : style === 2
      ? [[-108,-20],[-78,-58],[-48,-30],[-18,-66],[10,-26],[40,-70],[68,-28],[92,-60],[108,-22]]
      : [[-108,-34],[-80,-52],[-52,-12],[-24,-64],[4,-16],[32,-68],[58,-14],[84,-56],[108,-34]];
    g.beginPath();
    g.moveTo(-110, 6);
    g.quadraticCurveTo(-116, -118, 0, -128);
    g.quadraticCurveTo(116, -118, 110, 6);
    for (let i = spikes.length - 1; i >= 0; i--) {
      const [sx2, sy2] = spikes[i];
      g.lineTo(sx2, sy2 + 44);
      if (i > 0) g.quadraticCurveTo((sx2 + spikes[i-1][0]) / 2, Math.min(sy2, spikes[i-1][1]) - 6, spikes[i-1][0], spikes[i-1][1] + 44);
    }
    g.closePath(); g.fillStyle = hair; g.fill();
    g.strokeStyle = CHAR_INK; g.lineWidth = 8; g.stroke();
    // highlight rambut + ahoge
    g.strokeStyle = hairHi; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.arc(-14, -52, 76, Math.PI * 1.12, Math.PI * 1.5); g.stroke();
    g.strokeStyle = hair; g.lineWidth = 9;
    g.beginPath(); g.moveTo(6, -126); g.quadraticCurveTo(30, -162, 58, -150); g.stroke();
    // mata anime besar
    const look = (pose.look || 0) * 11;
    const blink = blinkAt(f, seed);
    const expr = pose.expr || 'neutral';
    [-46, 46].forEach((dx) => {
      const ex = dx + look, ey = 30;
      if (expr === 'laugh' || blink > 0.6) {
        g.strokeStyle = CHAR_INK; g.lineWidth = 10;
        g.beginPath(); g.arc(ex, ey + 8, 30, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else {
        blob(ex, ey, 29, 42, '#ffffff', 6);
        blob(ex, ey + 6, 22, 34, eyeCol, 0.1);
        blob(ex, ey + 11, 11, 20, '#241726', 0.1);
        blob(ex - 8, ey - 12, 9, 12, '#ffffff', 0.1);
        blob(ex + 9, ey + 17, 5.5, 7.5, '#ffffff', 0.1);
        g.strokeStyle = CHAR_INK; g.lineWidth = 10; g.lineCap = 'round';
        g.beginPath(); g.arc(ex, ey - 4, 32, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        limb(ex - 30, ey - 24, ex - 44, ey - 38, 7, CHAR_INK); // bulu mata
      }
    });
    // alis anime tipis
    g.strokeStyle = hair; g.lineWidth = 7; g.lineCap = 'round';
    const browY = expr === 'shock' ? -30 : expr === 'stern' ? -12 : -20;
    const browTilt = expr === 'stern' ? 10 : expr === 'shock' ? -5 : 2;
    g.beginPath(); g.moveTo(-72 + look, browY - browTilt); g.quadraticCurveTo(-46 + look, browY - 9, -20 + look, browY + browTilt); g.stroke();
    g.beginPath(); g.moveTo(72 + look, browY - browTilt); g.quadraticCurveTo(46 + look, browY - 9, 20 + look, browY + browTilt); g.stroke();
    blob(look, 66, 4.5, 7, 'rgba(200,140,110,0.85)', 0.1); // hidung kecil
    g.fillStyle = 'rgba(255,130,165,0.45)'; // blush anime
    g.beginPath(); g.ellipse(-68, 74, 24, 12, -0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(68, 74, 24, 12, 0.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = CHAR_INK; g.lineWidth = 8;
    if (expr === 'shock') { blob(look, 102, 16, 21, '#8a3b4a', 7); blob(look, 112, 9, 8, '#ff8fab', 0.1); }
    else if (expr === 'laugh' || expr === 'grin') {
      g.beginPath(); g.ellipse(look, 92, 30, expr === 'laugh' ? 27 : 20, 0, 0, Math.PI);
      g.closePath(); g.fillStyle = '#8a3b4a'; g.fill(); g.stroke();
      blob(look, 106, 16, 9, '#ff8fab', 0.1);
      g.fillStyle = '#ffffff'; g.fillRect(look - 26, 90, 52, 10);
    } else if (expr === 'stern') {
      g.beginPath(); g.moveTo(-20 + look, 104); g.quadraticCurveTo(look, 95, 20 + look, 104); g.stroke();
    } else {
      g.beginPath(); g.arc(look, 84, 22, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
    }
    g.restore();
    g.restore();
    ch.tex.needsUpdate = true;
  };
  const faceCam = (mesh) => {
    mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
  };

  function renderFrame(f) {
    camAt(f);
    const err = seg(f, 340, 380) * (1 - seg(f, 440, 500));
    const warm = seg(f, 1080, 1180);
    errorLight.intensity = err * (10 + Math.sin(f * 0.9) * 5);
    warmLight.intensity = 6 + warm * 8;
    sun.intensity = 2.5 - err * 0.45;
    sigRed.material.color.set(err > 0.4 && Math.sin(f * 0.8) > 0 ? '#ff3b30' : '#5a1610');
    sigGreen.material.color.set(err > 0.4 ? '#123d1e' : '#2ea043');

    // hero
    const hop = f >= 1150 ? Math.abs(Math.sin((f - 1150) * 0.2)) * 0.07 * (1 - ramp(f, 1215, 1242)) : 0;
    drawChar(hero, f, HERO_OUTFIT, { ...heroPose(f), hop: hop * 0.7 }, 5);
    hero.mesh.position.set(-1.35 + seg(f, 125, 220) * 0.2 - seg(f, 725, 815) * 0.15, 1.125 + hop, -0.3);
    hero.blob.position.set(hero.mesh.position.x, 0.06, -0.3);
    faceCam(hero.mesh);
    // montir di dekat lokomotif, maju saat payoff
    drawChar(montir, f, MONTIR_OUTFIT, montirPose(f), 9);
    const monFwd = seg(f, 1090, 1170);
    montir.mesh.position.set(1.98 - monFwd * 0.25, 1.0, lerp(-0.55, -0.1, monFwd));
    montir.blob.position.set(montir.mesh.position.x, 0.06, montir.mesh.position.z);
    faceCam(montir.mesh);

    // lokomotif: melaju pelan saat CEPAT, roda berputar, uap naik
    const speedOn = seg(f, 120, 165) * (1 - seg(f, 300, 360)) + seg(f, 1145, 1200) * 0.6;
    train.position.x = 0.75 + Math.sin(clamp((f - 120) / 240) * Math.PI) * 0.35 * seg(f, 120, 160);
    train.position.y = 0.2 + Math.abs(Math.sin(f * 0.55)) * 0.012 * speedOn;
    wheels.forEach((w) => { w.rotation.set(Math.PI / 2, 0, f * 0.06 * speedOn); });
    steams.forEach((s) => {
      const t = (f / (95 - speedOn * 45) + s.userData.ph) % 1;
      s.position.set(-1.18 - t * (0.3 + speedOn * 0.9), 2.2 + t * 0.95, Math.cos(t * 7) * 0.08);
      s.scale.setScalar(0.6 + t * 1.6);
    });
    steamMat.opacity = 0.42 + speedOn * 0.25;
    rCard.rotation.z = Math.sin(f * 0.1) * 0.02;

    // speedometer: jarum naik saat CEPAT, turun lagi
    const gaugeIn = back(ramp(f, 118, 148)) * (1 - seg(f, 285, 330));
    gauge.visible = gaugeIn > 0.01;
    gauge.scale.setScalar(Math.max(0.001, gaugeIn));
    const needleT = seg(f, 135, 200) * (1 - seg(f, 270, 325));
    needle.rotation.z = lerp(2.25, -2.25, needleT) + Math.sin(f * 0.6) * 0.05 * needleT;
    faceCam(gauge);

    // perisai AMAN + bug CRASH ditolak
    const shieldIn = back(ramp(f, 205, 238)) * (1 - seg(f, 505, 555));
    shield.visible = shieldIn > 0.01;
    shield.position.set(0.15, 1.8 + Math.sin(f * 0.13) * 0.05, -0.75);
    shield.scale.setScalar(Math.max(0.001, shieldIn * (1 + Math.sin(f * 0.3) * 0.03)));
    faceCam(shield);
    const bugIn = seg(f, 320, 375) * (1 - seg(f, 450, 505));
    bug.visible = bugCard.visible = bugIn > 0.01;
    if (bug.visible) {
      const hit = Math.max(0, Math.sin(clamp((f - 375) / 55) * Math.PI));
      bug.position.set(lerp(2.2, 1.05, seg(f, 320, 380)) + hit * 0.55,
        2.15 + Math.sin(f * 0.35) * 0.09 + hit * 0.35, -0.7);
      bug.rotation.z = Math.sin(f * 0.4) * 0.25 + hit * 1.4;
      bug.scale.setScalar(Math.max(0.001, bugIn));
      bugCard.position.set(bug.position.x, bug.position.y + 0.62, -0.7);
      bugCard.scale.setScalar(Math.max(0.001, bugIn));
      faceCam(bugCard);
    }

    // kartu pemakaian: browser -> server -> tool (relay berurutan)
    const cards = [
      { m: browserCard, a: 470, x: -1.35 }, { m: serverCard, a: 535, x: 0 },
      { m: toolCard, a: 560, x: 1.35 },
    ];
    cards.forEach(({ m, a, x }, i) => {
      const inn = back(ramp(f, a, a + 30)) * (1 - seg(f, 640 + i * 12, 685 + i * 12));
      m.visible = inn > 0.01;
      m.position.set(x, 2.82 + Math.sin(f * 0.14 + i * 1.6) * 0.05, -1.25);
      m.scale.setScalar(Math.max(0.001, inn));
      faceCam(m);
    });

    // kerumunan komunitas tumbuh + marquee
    const crowdIn = seg(f, 600, 700);
    crowd.forEach((ch, i) => {
      const inn = back(ramp(f, 600 + i * 14, 632 + i * 14));
      const stay = 1 - seg(f, 845, 905) * 0.0; // tetap sampai payoff, mundur ke belakang
      const backOff = seg(f, 845, 925);
      ch.mesh.visible = ch.blob.visible = inn > 0.01;
      if (!ch.mesh.visible) return;
      const bounce = Math.abs(Math.sin(f * 0.16 + i * 1.3)) * 0.05 * (0.4 + crowdIn);
      drawChar(ch, f, ch.outfit,
        { expr: i % 3 === 0 ? 'laugh' : 'grin', L: i % 2 ? 'wave' : 'up', R: i % 2 ? 'up' : 'wave', look: 0, tilt: (i % 3 - 1) * 2 }, ch.seed);
      ch.mesh.position.set(ch.home[0], 0.67 + bounce, ch.home[1] - backOff * 1.15);
      ch.mesh.scale.setScalar(Math.max(0.001, inn * stay));
      ch.blob.position.set(ch.home[0], 0.06, ch.home[1] - backOff * 1.15);
      faceCam(ch.mesh);
    });
    const marqIn = seg(f, 625, 665) * (1 - seg(f, 800, 845));
    marquee.visible = marqIn > 0.01;
    if (marquee.visible) {
      marqTex.offset.x = (f * 0.012) % 1;
      marquee.position.set(0, 3.05, -1.05);
      marquee.scale.set(1, Math.max(0.001, marqIn), 1);
      faceCam(marquee);
    }

    // tangga curam + jam compile lama
    const stairIn = back(ramp(f, 725, 765)) * (1 - seg(f, 905, 955));
    stairs.visible = stairIn > 0.01;
    stairs.scale.setScalar(Math.max(0.001, stairIn));
    stairs.position.y = (1 - stairIn) * -0.4;
    const clockIn = back(ramp(f, 765, 800)) * (1 - seg(f, 900, 950));
    clockCard.visible = compileCard.visible = clockIn > 0.01;
    clockCard.position.set(1.68, 2.6 + Math.sin(f * 0.12) * 0.05, -0.85);
    clockCard.scale.setScalar(Math.max(0.001, clockIn));
    clockCard.rotation.z = Math.sin(f * 0.5) * 0.05;
    faceCam(clockCard);
    compileCard.position.set(1.42, 1.82, -0.55);
    compileCard.scale.setScalar(Math.max(0.001, clockIn));
    faceCam(compileCard);

    // tongkat sulap dicoret
    const wandIn = back(ramp(f, 845, 880)) * (1 - seg(f, 985, 1030));
    wand.visible = wandIn > 0.01;
    wand.position.set(0.85, 2.25 + Math.sin(f * 0.15) * 0.06, -0.95);
    wand.scale.setScalar(Math.max(0.001, wandIn));
    wand.rotation.z = Math.sin(f * 0.1) * 0.08;
    faceCam(wand);

    // kata raksasa kinetic bergantian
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

    // papan kode borrow checker
    const codeIn = back(ramp(f, 290, 324)) * (1 - seg(f, 600, 650)) + back(ramp(f, 945, 980)) * (1 - seg(f, 1100, 1150));
    codeBoard.visible = codeIn > 0.01;
    if (codeBoard.visible) {
      drawCode(f);
      codeBoard.scale.setScalar(Math.max(0.001, Math.min(1, codeIn) * 0.9));
      codeBoard.position.y = 1.95 + Math.sin(f * 0.09) * 0.03;
      codeBoard.rotation.y = Math.atan2(camera.position.x - codeBoard.position.x,
        camera.position.z - codeBoard.position.z) * 0.6;
    }

    // kartu sign/aman/hati
    signCard.rotation.z = Math.sin(f * 0.1) * 0.02;
    faceCam(signCard);
    const checkIn = back(ramp(f, 430, 462)) * (1 - seg(f, 520, 560));
    checkCard.visible = checkIn > 0.01;
    checkCard.position.set(-1.5, 3.0 + Math.sin(f * 0.15) * 0.045, -1.35);
    checkCard.scale.setScalar(Math.max(0.001, checkIn));
    faceCam(checkCard);
    const heartIn = back(ramp(f, 1165, 1195));
    heartCard.visible = heartIn > 0.01;
    heartCard.position.set(-1.55, 3.15 + Math.sin(f * 0.15) * 0.05, -1.3);
    heartCard.scale.setScalar(Math.max(0.001, heartIn * (1 + Math.sin(f * 0.3) * 0.06)));
    faceCam(heartCard);

    // lingkungan hidup
    clouds.forEach((c, i) => { c.position.x += Math.sin(f * 0.004 + i * 2) * 0.0016; });
    trees.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.012; });
    bulbs.forEach((b, i) => { b.scale.setScalar(1 + Math.sin(f * 0.18 + i * 1.4) * 0.18); });
    dust.forEach((d) => {
      const u = d.userData;
      d.position.set(u.x + Math.sin(f * 0.02 + u.ph) * 0.16,
        u.y + Math.sin(f * 0.015 + u.ph * 2) * 0.13, u.z);
    });
    const starT = ramp(f, 1150, 1245);
    stars.forEach((s) => {
      s.visible = starT > 0;
      if (!s.visible) return;
      const u = s.userData, tt = (f - 1150) / 30;
      s.position.set(hero.mesh.position.x + 0.5 + Math.cos(u.a + tt * u.sp) * u.r,
        u.h + Math.sin(tt * 2.2 + u.ph) * 0.22, -0.9 + Math.sin(u.a + tt * u.sp) * u.r * 0.45);
      s.rotation.set(f * 0.06 + u.ph, f * 0.08, 0);
      s.scale.setScalar(Math.min(1, starT * 4) * (0.8 + Math.sin(f * 0.25 + u.ph) * 0.25));
    });

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
