// "Lahan Apple Terbakar!" — 30 dtk, 900 frame, CLAIM-SAFE.
// Fakta terbatas: 23 Juli 2026 ~17.30, kebakaran LUAR RUANGAN di properti
// sewaan Apple Forge 1, Cupertino, bersebelahan Apple Park; ditutup ±45 menit;
// kerusakan terutama pagar; klaim puntung rokok TIDAK terkonfirmasi; tidak ada
// laporan kerusakan gedung utama/Apple Park. Api HANYA di semak/pagar, gedung
// ring generik jauh statis & aman, apel generik (BUKAN logo Apple resmi).
// Sila 2D bukan anime sebagai plane DI DALAM scene 3D, spatially-aware,
// murni fungsi frame (deterministik).
import * as THREE from './lib/three.module.js';
import * as P from './lib/paint.js';
import { clamp, lerp, ramp, idle, blinkAt } from './lib/motion.js';

const W = 1080, H = 1920;
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f, a, b) => smoother(ramp(f, a, b));
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));
// trek posisi [[frame,x,z],...] interpolasi halus antar kunci
const track = (f, keys) => {
  if (f <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f >= a[0] && f <= b[0]) {
      const t = smoother((f - a[0]) / Math.max(1, b[0] - a[0]));
      return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }
  }
  const l = keys[keys.length - 1]; return [l[1], l[2]];
};

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f7c98b'); // sore
  scene.fog = new THREE.Fog('#f2cf9e', 16, 46);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.08, 140);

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

  // ---------- pencahayaan sore ----------
  const hemi = new THREE.HemisphereLight('#ffe3c0', '#6a7a52', 1.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb36b', 2.4);
  sun.position.set(-8, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -4 });
  scene.add(sun); scene.add(sun.target);
  const fireLight = new THREE.PointLight('#ff7a2a', 14, 9, 1.8);
  fireLight.position.set(1.7, 1.1, -1.7); scene.add(fireLight);
  const sunBall = add(sph(1.6, 24), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), -9, 6.4, -30);
  sunBall.castShadow = false;
  // awan sore statis (jauh, tidak bergerak tanpa alasan)
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffe9d2', transparent: true, opacity: 0.9 });
  [[-7, 8.6, -28, 2.6], [4, 9.4, -30, 3.2], [10, 7.8, -27, 2.0]].forEach(([x, y, z, r]) => {
    const c = add(sph(r, 18), cloudMat, x, y, z); c.scale.y = 0.34; c.castShadow = false;
  });

  // ---------- lahan: rumput, trotoar, jalan (truk ikut jalan) ----------
  const grass = add(box(40, 0.12, 30), toon({ color: '#7fae56' }), 0, -0.07, -9);
  grass.castShadow = false;
  const lawn2 = add(box(40, 0.1, 6), toon({ color: '#93bd63' }), 0, -0.05, -6.5);
  lawn2.castShadow = false;
  const road = add(box(44, 0.12, 3.4), toon({ color: '#4a5568' }), 0, -0.04, 3.1);
  road.castShadow = false;
  const walk = add(box(44, 0.2, 1.5), toon({ color: '#cbb99a' }), 0, 0.02, 0.95);
  walk.castShadow = false;
  for (let i = 0; i < 16; i++) {
    const dash = add(box(1.2, 0.02, 0.15), new THREE.MeshBasicMaterial({ color: '#f7e8b0' }), -15 + i * 2, 0.03, 3.1);
    dash.castShadow = false;
  }
  // pohon kampus (statis di tanahnya)
  const trunkMat = toon({ color: '#6b4630' }), leafMat = toon({ color: '#4e8a3d' }), leaf2 = toon({ color: '#5f9c48' });
  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(cyl(0.09 * s, 0.14 * s, 1.7 * s, 8), trunkMat, 0, 0.85 * s, 0, g);
    add(sph(0.95 * s, 18), leafMat, 0, 2.3 * s, 0, g);
    add(sph(0.7 * s, 16), leaf2, 0.55 * s, 1.85 * s, 0.2, g);
    add(sph(0.62 * s, 16), leaf2, -0.55 * s, 1.95 * s, -0.15, g);
    return g;
  };
  tree(-4.6, -3.4, 1.15); tree(4.9, -3.8, 1.3); tree(-7.5, -5.5, 1.5);
  tree(7.8, -6, 1.4); tree(-3.4, -7.5, 1.2); tree(3.6, -8.2, 1.25);
  const fgTree = tree(-4.4, 1.6, 1.05); // foreground occlusion kiri

  // ---------- gedung ring generik JAUH, statis, AMAN (bukan Apple Park asli) ----------
  const ringTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d'); const rnd = P.rng(7);
    g.fillStyle = '#dfe9ee'; g.fillRect(0, 0, 512, 128);
    for (let y = 12; y < 116; y += 26) for (let x = 10; x < 500; x += 26) {
      g.fillStyle = rnd() > 0.72 ? '#ffd98a' : 'rgba(90,130,155,0.9)';
      g.fillRect(x, y, 17, 18);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
  })();
  const ring = add(new THREE.TorusGeometry(5.4, 1.05, 12, 48),
    new THREE.MeshBasicMaterial({ map: ringTex }), 1.5, 1.55, -19);
  ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, 0.62); ring.castShadow = false;
  // gedung kampus rendah pendukung (statis)
  [[-8.5, -13, 5, 2.6], [9.5, -12.5, 4.4, 2.2], [-6, -16.5, 4, 3.2]].forEach(([x, z, w, h]) => {
    const b = add(box(w, h, 3), new THREE.MeshBasicMaterial({ map: ringTex, color: '#cfdde6' }), x, h / 2, z);
    b.castShadow = false;
    add(box(w + 0.3, 0.18, 3.3), toon({ color: '#8aa39a' }), x, h + 0.09, z).castShadow = false;
  });

  // ---------- pagar properti + semak (yang terbakar HANYA ini) ----------
  const FENCE_Z = -1.7, FIRE_X = 1.7;
  const postMat = toon({ color: '#8a94a6' }), railMat = toon({ color: '#a7b2c2' });
  const scorchedMat = toon({ color: '#2b2320' });
  const meshMat = new THREE.MeshBasicMaterial({ color: '#c8d4de', transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false });
  const fenceMesh = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.25), meshMat);
  fenceMesh.position.set(0, 0.72, FENCE_Z); scene.add(fenceMesh);
  for (let x = -8.4; x <= 8.41; x += 1.2) {
    const burnt = Math.abs(x - FIRE_X) < 1.25;
    const p = add(cyl(0.045, 0.045, 1.45, 8), burnt ? scorchedMat : postMat, x, 0.72, FENCE_Z);
    if (burnt) p.rotation.z = (x - FIRE_X) * 0.10; // tiang gosong miring
  }
  [1.38, 0.75, 0.14].forEach((y) => {
    add(box(6.6, 0.06, 0.06), railMat, -5.1, y, FENCE_Z).castShadow = false;
    add(box(5.4, 0.06, 0.06), railMat, 5.7, y, FENCE_Z).castShadow = false;
    const mid = add(box(2.6, 0.06, 0.06), scorchedMat, FIRE_X, y - (y > 1 ? 0.10 : 0.03), FENCE_Z);
    mid.rotation.z = y > 1 ? -0.06 : 0.02; mid.castShadow = false;
  });
  // tanah gosong di kaki pagar
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1.25, 26),
    new THREE.MeshBasicMaterial({ color: '#241c18', transparent: true, opacity: 0.85, depthWrite: false }));
  scorch.rotation.x = -Math.PI / 2; scorch.position.set(FIRE_X, 0.035, FENCE_Z + 0.25);
  scorch.scale.y = 0.55; scene.add(scorch);
  // semak sepanjang pagar; semak di FIRE_X gosong
  const bushRng = P.rng(31);
  for (let x = -7.8; x <= 7.9; x += 1.05) {
    const burnt = Math.abs(x - FIRE_X) < 1.1;
    const r = 0.42 + bushRng() * 0.22;
    const b = add(sph(r, 14), burnt ? toon({ color: '#3a2c22' }) : (bushRng() > 0.5 ? leafMat : leaf2),
      x + (bushRng() - 0.5) * 0.3, r * 0.72, FENCE_Z - 0.55 - bushRng() * 0.3);
    b.scale.y = 0.78;
    if (!burnt && bushRng() > 0.6) add(sph(r * 0.55, 12), leaf2, x + 0.3, r * 1.05, FENCE_Z - 0.5).scale.y = 0.8;
  }
  // tiang lampu foreground kanan (occlusion)
  const lamp = new THREE.Group(); lamp.position.set(4.3, 0, 1.4); scene.add(lamp);
  add(cyl(0.05, 0.07, 3.6, 8), toon({ color: '#3d5a4c' }), 0, 1.8, 0, lamp);
  add(sph(0.14, 12), new THREE.MeshBasicMaterial({ color: '#fff3d6' }), -0.4, 3.62, 0, lamp).castShadow = false;
  add(box(0.85, 0.07, 0.07), toon({ color: '#3d5a4c' }), -0.2, 3.58, 0, lamp);

  // ---------- papan apel GENERIK (tanpa gigitan, bukan logo resmi) ----------
  const mkCanvasPlane = (w, h, cw, ch) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
    mesh.castShadow = false; scene.add(mesh);
    return { canvas: c, tex, mesh };
  };
  const sign = mkCanvasPlane(1.15, 1.15, 512, 512);
  sign.mesh.position.set(-2.85, 1.55, -1.25);
  add(cyl(0.05, 0.06, 1.6, 8), postMat, -2.85, 0.8, -1.3);
  (() => {
    const g = sign.canvas.getContext('2d');
    g.beginPath(); g.roundRect(56, 56, 400, 400, 70);
    g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = '#274b63'; g.lineWidth = 14; g.stroke();
    // apel merah generik utuh + daun hijau
    g.fillStyle = '#d93a2b';
    g.beginPath(); g.arc(212, 292, 92, 0, 7); g.fill();
    g.beginPath(); g.arc(300, 292, 92, 0, 7); g.fill();
    g.beginPath(); g.ellipse(256, 330, 118, 92, 0, 0, 7); g.fill();
    g.strokeStyle = '#6b4630'; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(256, 216); g.quadraticCurveTo(262, 168, 288, 146); g.stroke();
    g.fillStyle = '#4e9c3d';
    g.beginPath(); g.ellipse(330, 158, 56, 27, -0.55, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.ellipse(206, 262, 26, 42, 0.35, 0, 7); g.fill();
    sign.tex.needsUpdate = true;
  })();

  // ---------- api kecil di semak/pagar + asap ikut angin + bara ----------
  const flameTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384;
    const g = c.getContext('2d');
    const flame = (cx, w, h, col) => {
      g.beginPath();
      g.moveTo(cx, 384 - h);
      g.bezierCurveTo(cx + w, 384 - h * 0.55, cx + w * 0.72, 384 - h * 0.12, cx, 384);
      g.bezierCurveTo(cx - w * 0.72, 384 - h * 0.12, cx - w, 384 - h * 0.55, cx, 384 - h);
      g.fillStyle = col; g.fill();
    };
    flame(128, 104, 372, 'rgba(232,84,22,0.92)');
    flame(128, 74, 292, 'rgba(247,148,30,0.95)');
    flame(128, 44, 196, 'rgba(255,214,90,0.98)');
    flame(128, 20, 104, 'rgba(255,246,200,0.98)');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const flames = [];
  const frng = P.rng(53);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.85),
      new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.castShadow = false;
    m.userData = { x: FIRE_X - 0.75 + i * 0.21 + (frng() - 0.5) * 0.1, z: FENCE_Z - 0.28 + (frng() - 0.5) * 0.35,
      s: 0.75 + frng() * 0.65, ph: frng() * 7 };
    scene.add(m); flames.push(m);
  }
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#8d9299', transparent: true, opacity: 0.4, depthWrite: false });
  const smokes = [];
  const srng = P.rng(67);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(sph(0.3, 12), smokeMat.clone());
    m.castShadow = false;
    m.userData = { ph: srng(), dx: (srng() - 0.5) * 0.7, dz: (srng() - 0.5) * 0.4, sp: 0.75 + srng() * 0.5 };
    scene.add(m); smokes.push(m);
  }
  const emberMat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const embers = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.028), emberMat);
    m.userData = { ph: srng(), dx: (srng() - 0.5) * 1.3, sp: 0.7 + srng() * 0.8 };
    m.castShadow = false; scene.add(m); embers.push(m);
  }

  // ---------- mobil pemadam: ikut jalan, roda berputar, deselerasi ----------
  const truck = new THREE.Group(); scene.add(truck);
  const redMat = toon({ color: '#c62f24' }), redD = toon({ color: '#9c2118' });
  add(box(3.1, 1.05, 1.25), redMat, -0.35, 0.95, 0, truck);                 // badan
  add(box(1.15, 0.95, 1.22), redMat, 1.75, 0.9, 0, truck);                  // kabin
  add(box(0.95, 0.5, 1.1), toon({ color: '#274b63' }), 1.82, 1.22, 0, truck); // kaca
  add(box(3.14, 0.2, 1.29), new THREE.MeshBasicMaterial({ color: '#f5f8f5' }), -0.35, 0.72, 0, truck);
  add(box(1.19, 0.18, 1.26), new THREE.MeshBasicMaterial({ color: '#f2c14e' }), 1.75, 0.66, 0, truck);
  add(box(2.7, 0.12, 0.5), toon({ color: '#c9d2de' }), -0.4, 1.58, 0, truck); // tangga
  for (let i = 0; i < 7; i++) add(box(0.09, 0.16, 0.56), toon({ color: '#8a94a6' }), -1.6 + i * 0.4, 1.58, 0, truck);
  add(box(0.7, 0.62, 0.06), toon({ color: '#e8edf2' }), -0.9, 1.05, 0.66, truck); // panel samping
  add(box(0.7, 0.62, 0.06), toon({ color: '#e8edf2' }), 0.05, 1.05, 0.66, truck);
  const sirenR = add(box(0.34, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: '#ff3b30' }), 1.6, 1.48, 0.3, truck);
  const sirenB = add(box(0.34, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: '#2a6db0' }), 1.6, 1.48, -0.3, truck);
  sirenR.castShadow = sirenB.castShadow = false;
  [-0.35, 0.35].forEach((z) => {
    const hl = add(sph(0.1, 10), new THREE.MeshBasicMaterial({ color: '#fef9c3' }), 2.34, 0.78, z, truck);
    hl.castShadow = false;
  });
  const truckWheels = [];
  [[1.55, 0.62], [1.55, -0.62], [-1.25, 0.62], [-1.25, -0.62]].forEach(([x, z]) => {
    const wh = add(cyl(0.34, 0.34, 0.2, 18), toon({ color: '#1c1d22' }), x, 0.34, z, truck);
    wh.rotation.x = Math.PI / 2;
    const hub = add(cyl(0.15, 0.15, 0.22, 12), toon({ color: '#d9dee6' }), x, 0.34, z, truck);
    hub.rotation.x = Math.PI / 2;
    truckWheels.push(wh, hub);
  });
  const truckBlob = new THREE.Mesh(new THREE.CircleGeometry(2.0, 26),
    new THREE.MeshBasicMaterial({ color: '#1a1208', transparent: true, opacity: 0.35, depthWrite: false }));
  truckBlob.rotation.x = -Math.PI / 2; truckBlob.scale.set(1.15, 0.42, 1); scene.add(truckBlob);
  // selang dari truk ke petugas (tabung statis mengikuti posisi akhir truk)
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.6, 0.35, 2.55), new THREE.Vector3(2.0, 0.1, 1.7),
    new THREE.Vector3(1.3, 0.1, 1.0), new THREE.Vector3(0.9, 0.7, 0.55),
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 32, 0.04, 8), toon({ color: '#b8a888' }));
  hose.castShadow = true; scene.add(hose);
  // semprotan air: partikel parabola nozzle -> api
  const NOZZLE = new THREE.Vector3(0.85, 1.02, 0.5);
  const waterMat = new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.85, depthWrite: false });
  const waters = [];
  const wrng = P.rng(71);
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(sph(0.035, 8), waterMat);
    m.userData = { ph: wrng(), dx: (wrng() - 0.5) * 0.55, dy: (wrng() - 0.5) * 0.3 };
    m.castShadow = false; scene.add(m); waters.push(m);
  }
  const splash = new THREE.Mesh(new THREE.CircleGeometry(0.75, 22),
    new THREE.MeshBasicMaterial({ color: '#9fd4f2', transparent: true, opacity: 0, depthWrite: false }));
  splash.rotation.x = -Math.PI / 2; splash.position.set(FIRE_X, 0.045, FENCE_Z + 0.35);
  splash.scale.y = 0.55; scene.add(splash);

  // ---------- karakter 2D di dalam dunia 3D ----------
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.4, 28),
      new THREE.MeshBasicMaterial({ color: '#1a1208', transparent: true, opacity: 0.42, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, w, h };
  };
  const sila = mkChar(1.06, 1.77);
  // petugas pendukung: desain teman sila diadaptasi seragam pemadam, nama random
  const ff1 = mkChar(0.98, 1.64); ff1.def = { name: 'Rizky', skin: '#c98d64', seed: 41 };
  const ff2 = mkChar(0.98, 1.64); ff2.def = { name: 'Fajar', skin: '#f7f2e6', seed: 57 };
  const faceCam = (mesh, amt = 1) => {
    const target = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
    mesh.rotation.y = target * amt;
  };

  // ---------- kartu fakta / klaim + kata raksasa kinetic ----------
  const card = mkCanvasPlane(2.5, 1.25, 1000, 500);
  function drawCard(kind, alpha) {
    const g = card.canvas.getContext('2d');
    g.clearRect(0, 0, 1000, 500);
    if (alpha <= 0.01 || !kind) { card.tex.needsUpdate = true; card.mesh.visible = false; return; }
    card.mesh.visible = true; g.globalAlpha = alpha;
    g.shadowColor = 'rgba(60,40,10,0.45)'; g.shadowBlur = 34; g.shadowOffsetY = 12;
    g.beginPath(); g.roundRect(40, 40, 920, 420, 54);
    g.fillStyle = kind === 'claim' ? '#2b3242' : '#fffaf0'; g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = kind === 'claim' ? '#f2c14e' : '#e76f51'; g.lineWidth = 10; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'loc') {
      g.fillStyle = '#c62f24'; g.font = '900 54px system-ui, sans-serif';
      g.fillText('● LAPORAN LAPANGAN', 500, 118);
      g.fillStyle = '#274b63'; g.font = '900 88px system-ui, sans-serif';
      g.fillText('Apple Forge 1', 500, 222);
      g.font = '800 58px system-ui, sans-serif'; g.fillStyle = '#5d7d6a';
      g.fillText('Cupertino • 23 Juli 2026 • 17.30', 500, 330);
      g.font = '700 46px system-ui, sans-serif'; g.fillStyle = '#8a6a4a';
      g.fillText('properti sewaan, bersebelahan Apple Park', 500, 404);
    } else if (kind === 'claim') {
      g.fillStyle = '#f2c14e'; g.font = '900 52px system-ui, sans-serif';
      g.fillText('KLAIM MEDSOS', 500, 112);
      g.fillStyle = '#ffffff'; g.font = '900 76px system-ui, sans-serif';
      g.fillText('“puntung rokok', 500, 208);
      g.fillText('karyawan?”', 500, 296);
      g.fillStyle = '#ff8a75'; g.font = '900 64px system-ui, sans-serif';
      g.fillText('BELUM TERKONFIRMASI', 500, 402);
    } else { // headline akhir
      g.fillStyle = '#274b63'; g.font = '900 82px system-ui, sans-serif';
      g.fillText('Judul heboh?', 500, 168);
      g.fillStyle = '#2a9d8f'; g.font = '900 76px system-ui, sans-serif';
      g.fillText('Cek faktanya dulu.', 500, 292);
      g.fillStyle = '#8a6a4a'; g.font = '700 48px system-ui, sans-serif';
      g.fillText('pagar saja • ±45 menit • gedung aman', 500, 396);
    }
    g.globalAlpha = 1; card.tex.needsUpdate = true;
  }
  const giant = mkCanvasPlane(3.1, 1.15, 1400, 520);
  function drawGiant(word, color, glow, alpha) {
    const g = giant.canvas.getContext('2d');
    g.clearRect(0, 0, 1400, 520);
    g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 320; g.font = `900 ${size}px system-ui, sans-serif`;
    while (g.measureText(word).width > 1300 && size > 60) { size -= 12; g.font = `900 ${size}px system-ui, sans-serif`; }
    g.shadowColor = glow; g.shadowBlur = 60;
    g.lineWidth = 15; g.strokeStyle = 'rgba(39,40,60,0.92)'; g.strokeText(word, 700, 260);
    g.fillStyle = color; g.fillText(word, 700, 260);
    g.shadowBlur = 0; g.globalAlpha = 1; giant.tex.needsUpdate = true;
  }
  const GIANTS = [
    { word: 'TERBAKAR?!', a: 14, b: 104, color: '#ffe1e1', glow: '#e76f51', x: 0.55, y: 3.15, z: -2.6 },
    { word: '45 MENIT', a: 466, b: 572, color: '#fff3d6', glow: '#f2a541', x: 1.05, y: 2.55, z: -2.8, s: 0.72 },
    { word: 'PAGAR SAJA', a: 586, b: 656, color: '#e2f5e9', glow: '#2a9d8f', x: 0.75, y: 2.45, z: -2.6, s: 0.68 },
  ];

  // ---------- gambar sila 2D stylized (bukan anime) + mikrofon reporter ----------
  const INK = '#12241a';
  function drawSila(f, pose) {
    const g = sila.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, 5);
    const walkPh = pose.walk || 0;
    const bob = (id.bob * 60) + (walkPh ? Math.abs(Math.sin(walkPh * Math.PI * 2)) * 12 : 0)
      + Math.sin(f * 0.045) * 3;
    g.save();
    g.translate(300, 970 - bob);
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
    const handAt = (side, kind) => {
      const s = side === 'L' ? -1 : 1, sx = 300 + s * 94;
      switch (kind) {
        case 'up': return [sx + s * 72, 250];
        case 'fear': return [300 + s * 108, 330];
        case 'chest': return [300 + s * 34, 500];
        case 'mic': return [300 + s * 62, 478];        // pegang mikrofon dekat dada
        case 'point': return [sx + s * 140, 400];
        case 'shrug': return [sx + s * 122, 452];      // bahu naik, telapak terbuka
        case 'open': return [sx + s * 118, 540];
        default: return [sx + s * 46 + (walkPh ? -s * swing * 44 : 0), 616];
      }
    };
    const arm = (side, kind) => {
      const s = side === 'L' ? -1 : 1;
      const [hx, hy] = handAt(side, kind);
      const ex = (300 + s * 94 + hx) / 2 + s * 26, ey = (408 + hy) / 2 + 16;
      limb(300 + s * 94, 408, ex, ey, 54, JERSEY);
      g.strokeStyle = '#f5f8f5'; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - s * 20, ey - 6); g.lineTo(ex + s * 8, ey + 16); g.stroke();
      limb(ex, ey, hx, hy, 44, SKIN);
      g.beginPath(); g.arc(hx, hy, 27, 0, 7); g.fillStyle = SKIN; g.fill();
      g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
      g.beginPath(); g.arc(hx + s * 12, hy - 4, 13, -0.6, 1.8); g.stroke();
      return [hx, hy];
    };
    const [micX, micY] = arm('L', pose.L || 'hang');
    const hemSway = Math.sin(f * 0.06 + 1) * 4;
    g.beginPath();
    g.moveTo(214, 368); g.quadraticCurveTo(300, 338, 386, 368);
    g.quadraticCurveTo(402, 520, 394 + hemSway, 648);
    g.quadraticCurveTo(300, 672, 206 + hemSway, 648);
    g.quadraticCurveTo(198, 520, 214, 368); g.closePath();
    g.fillStyle = JERSEY; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    g.save(); g.clip();
    g.fillStyle = JERSEY_D; g.fillRect(344, 340, 70, 340);
    g.fillStyle = '#f5f8f5';
    g.fillRect(196, 452, 208, 15);
    g.fillRect(196, 612 + hemSway * 0.4, 208, 15);
    g.beginPath(); g.arc(252, 416, 17, 0, 7); g.fill();
    g.fillStyle = JERSEY; g.font = '900 24px system-ui'; g.textAlign = 'center';
    g.fillText('S', 252, 425);
    g.restore();
    g.beginPath(); g.moveTo(268, 356); g.quadraticCurveTo(300, 382, 332, 356);
    g.strokeStyle = '#f5f8f5'; g.lineWidth = 11; g.stroke();
    arm('R', pose.R || 'hang');
    if (pose.mic) { // mikrofon reporter di tangan kiri
      g.save(); g.translate(micX, micY); g.rotate(-0.5);
      g.strokeStyle = '#23242b'; g.lineWidth = 17; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 46); g.lineTo(0, -58); g.stroke();
      rrect(-42, -46, 84, 62, 12, '#c62f24', 7);
      g.fillStyle = '#ffffff'; g.font = '900 27px system-ui'; g.textAlign = 'center';
      g.fillText('LIVE', 0, -4);
      g.beginPath(); g.arc(0, -92, 40, 0, 7);
      g.fillStyle = '#3a3f4a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5;
      [-18, 0, 18].forEach((dy) => { g.beginPath(); g.moveTo(-34, -92 + dy); g.lineTo(34, -92 + dy); g.stroke(); });
      g.restore();
    }
    // kepala balok hijau + wajah smug side-eye / ekspresi
    g.save();
    g.translate(300, 222); g.rotate((id.headTilt + (pose.headTilt || 0)) * Math.PI / 180);
    rrect(-104, -104, 208, 216, 42, SKIN, 9);
    g.save(); g.beginPath(); g.roundRect(-104, -104, 208, 216, 42); g.clip();
    g.fillStyle = SKIN_D; g.fillRect(52, -104, 56, 216);
    g.fillStyle = 'rgba(255,190,120,0.30)'; g.fillRect(-104, -104, 38, 216); // rim sore
    g.restore();
    const expr = pose.expr || 'smug';
    const look = (pose.look ?? 0.7) * 13;
    const blink = blinkAt(f, 5);
    g.strokeStyle = '#17351c'; g.lineWidth = 13; g.lineCap = 'round';
    const browY = expr === 'fear' ? -44 : expr === 'calm' ? -26 : -34;
    const browT = expr === 'fear' ? -9 : expr === 'smug' ? 7 : 2;
    g.beginPath(); g.moveTo(-70, browY - browT); g.lineTo(-22, browY + browT); g.stroke();
    g.beginPath(); g.moveTo(70, browY - browT); g.lineTo(22, browY + browT); g.stroke();
    [-46, 46].forEach((dx) => {
      const ex = dx + look, ey = 2;
      if (blink > 0.6) {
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
        if (expr === 'smug') {
          g.fillStyle = SKIN; g.fillRect(ex - 27, ey - open - 4, 54, open * 0.72);
          g.strokeStyle = INK; g.lineWidth = 8;
          g.beginPath(); g.moveTo(ex - 25, ey - open * 0.3); g.lineTo(ex + 25, ey - open * 0.42); g.stroke();
        }
      }
    });
    g.strokeStyle = 'rgba(20,50,24,0.55)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(-78, 44); g.quadraticCurveTo(-64, 58, -50, 56); g.stroke();
    g.strokeStyle = '#17351c'; g.lineWidth = 10;
    if (expr === 'fear') {
      g.beginPath(); g.ellipse(look * 0.5, 74, 15, 19, 0, 0, 7);
      g.fillStyle = '#17351c'; g.fill();
    } else if (expr === 'calm' || expr === 'smile') {
      g.beginPath(); g.arc(look * 0.5, 58, 30, Math.PI * 0.16, Math.PI * 0.84); g.stroke();
    } else {
      g.beginPath(); g.moveTo(-30 + look * 0.5, 76);
      g.quadraticCurveTo(6 + look * 0.5, 88, 40 + look * 0.5, 62); g.stroke();
    }
    // topi newsboy plaid mint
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
    g.beginPath(); g.ellipse(0, -70, 17, 10, 0, 0, 7); g.fillStyle = '#185c30'; g.fill();
    rrect(-114, 8, 228, 30, 13, '#185c30', 8);
    g.beginPath(); g.ellipse(38, 44, 88, 19, 0.05, 0, Math.PI);
    g.fillStyle = '#143c26'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
    g.restore();
    g.restore();
    // tint sore keseluruhan badan
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,170,90,0.20)');
    gr.addColorStop(0.55, 'rgba(255,170,90,0)');
    gr.addColorStop(1, 'rgba(70,60,40,0.14)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    sila.tex.needsUpdate = true;
  }

  // petugas pemadam pendukung (helm kuning, garis reflektif, pegang nozzle)
  function drawFirefighter(ch, f, spraying, walkPh) {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const bob = walkPh ? Math.abs(Math.sin(walkPh * Math.PI * 2)) * 11 : Math.sin(f * 0.05 + ch.def.seed) * 3;
    const swing = walkPh ? Math.sin(walkPh * Math.PI * 2) : 0;
    const lean = spraying ? Math.sin(f * 0.35 + ch.def.seed) * 1.6 : 0; // dorongan selang
    g.save(); g.translate(300, 970 - bob); g.rotate(lean * Math.PI / 180); g.translate(-300, -970);
    const COAT = '#3a3325', COAT_D = '#2c2719', STRIPE = '#f2c14e';
    const limb = (x1, y1, x2, y2, w, col) => {
      g.lineCap = 'round'; g.strokeStyle = '#141008'; g.lineWidth = w + 12;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    limb(258, 620, 246 + swing * 54, 866, 66, COAT_D);
    limb(342, 620, 354 - swing * 54, 866, 66, COAT_D);
    g.strokeStyle = STRIPE; g.lineWidth = 13;
    g.beginPath(); g.moveTo(238 + swing * 54, 806); g.lineTo(282 + swing * 54, 806); g.stroke();
    g.beginPath(); g.moveTo(332 - swing * 54, 806); g.lineTo(376 - swing * 54, 806); g.stroke();
    g.fillStyle = '#141419';
    g.beginPath(); g.roundRect(194 + swing * 54, 864, 104, 46, 15); g.fill();
    g.beginPath(); g.roundRect(302 - swing * 54, 864, 104, 46, 15); g.fill();
    // lengan: menyemprot = dua tangan ke nozzle depan; jalan = ayun
    if (spraying) {
      limb(212, 412, 262, 540, 52, COAT); limb(388, 412, 338, 540, 52, COAT);
      g.strokeStyle = STRIPE; g.lineWidth = 11;
      g.beginPath(); g.moveTo(238, 492); g.lineTo(272, 478); g.stroke();
      g.beginPath(); g.moveTo(362, 492); g.lineTo(328, 478); g.stroke();
      g.beginPath(); g.arc(268, 548, 25, 0, 7); g.fillStyle = ch.def.skin; g.fill();
      g.beginPath(); g.arc(332, 548, 25, 0, 7); g.fill();
      g.strokeStyle = '#141008'; g.lineWidth = 7;
      g.beginPath(); g.arc(268, 548, 25, 0, 7); g.stroke();
      g.beginPath(); g.arc(332, 548, 25, 0, 7); g.stroke();
      // nozzle kuningan
      g.save(); g.translate(300, 548); g.rotate(-0.9);
      g.fillStyle = '#c9973f'; g.beginPath(); g.roundRect(-15, -88, 30, 92, 9); g.fill();
      g.strokeStyle = '#141008'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#8a6a2a'; g.fillRect(-19, -30, 38, 15);
      g.restore();
    } else {
      limb(212, 410, 166 - swing * 42, 612, 52, COAT);
      limb(388, 410, 434 + swing * 42, 612, 52, COAT);
      g.beginPath(); g.arc(166 - swing * 42, 618, 25, 0, 7); g.fillStyle = ch.def.skin; g.fill();
      g.beginPath(); g.arc(434 + swing * 42, 618, 25, 0, 7); g.fill();
    }
    g.beginPath();
    g.moveTo(214, 366); g.quadraticCurveTo(300, 336, 386, 366);
    g.quadraticCurveTo(400, 530, 392, 652); g.quadraticCurveTo(300, 676, 208, 652);
    g.quadraticCurveTo(200, 530, 214, 366); g.closePath();
    g.fillStyle = COAT; g.fill(); g.strokeStyle = '#141008'; g.lineWidth = 10; g.stroke();
    g.save(); g.clip();
    g.fillStyle = COAT_D; g.fillRect(344, 336, 66, 344);
    g.fillStyle = STRIPE; g.fillRect(196, 470, 208, 20); g.fillRect(196, 596, 208, 20);
    g.fillStyle = '#c9d2de'; g.fillRect(196, 490, 208, 8); g.fillRect(196, 616, 208, 8);
    g.restore();
    if (spraying) { // tangan+nozzle di atas torso
      limb(212, 412, 262, 540, 52, COAT); limb(388, 412, 338, 540, 52, COAT);
      g.beginPath(); g.arc(268, 548, 25, 0, 7); g.fillStyle = ch.def.skin; g.fill();
      g.beginPath(); g.arc(332, 548, 25, 0, 7); g.fill();
      g.save(); g.translate(300, 548); g.rotate(-0.9);
      g.fillStyle = '#c9973f'; g.beginPath(); g.roundRect(-15, -88, 30, 92, 9); g.fill();
      g.strokeStyle = '#141008'; g.lineWidth = 6; g.stroke();
      g.restore();
    }
    // kepala + helm pemadam kuning
    g.beginPath(); g.roundRect(206, 128, 188, 200, 54);
    g.fillStyle = ch.def.skin; g.fill(); g.strokeStyle = '#141008'; g.lineWidth = 9; g.stroke();
    const blink = blinkAt(f, ch.def.seed);
    [-42, 42].forEach((dx) => {
      if (blink > 0.6) {
        g.strokeStyle = '#141008'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(300 + dx - 19, 246); g.lineTo(300 + dx + 19, 246); g.stroke();
      } else {
        g.beginPath(); g.ellipse(300 + dx, 246, 20, 23, 0, 0, 7);
        g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#141008'; g.lineWidth = 6; g.stroke();
        g.beginPath(); g.arc(300 + dx + 5, 250, 9, 0, 7); g.fillStyle = '#14240f'; g.fill();
      }
    });
    g.strokeStyle = '#3a2a20'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(276, 300); g.quadraticCurveTo(300, 312, 324, 300); g.stroke();
    g.beginPath(); g.ellipse(300, 168, 152, 34, 0, 0, 7);
    g.fillStyle = '#e8a812'; g.fill(); g.strokeStyle = '#141008'; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.arc(300, 168, 104, Math.PI, 0); g.closePath();
    g.fillStyle = '#f2c14e'; g.fill(); g.stroke();
    g.fillStyle = '#c62f24'; g.fillRect(282, 84, 36, 58);
    g.strokeStyle = '#141008'; g.lineWidth = 6; g.strokeRect(282, 84, 36, 58);
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,170,90,0.18)'); gr.addColorStop(1, 'rgba(70,60,40,0.16)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    ch.tex.needsUpdate = true;
  }

  // ---------- kamera sinematik (durasi scene tidak sama rata) ----------
  // S1 hook low 0-112 | whip pan -> S2 wide/OTS 112-458 | S3 semprot 458-578
  // match cut S4 pagar 578-663 | S5 klaim 663-746 | S6 gedung 746-815 | ECU 815-900
  const KEYS = [
    { f: 0,   p: [-1.7, 1.05, 6.9], l: [0.3, 1.55, -1.6] },  // low angle hook
    { f: 70,  p: [-1.0, 1.45, 5.3], l: [0.4, 1.6, -1.7] },
    { f: 112, p: [0.7, 1.7, 5.1],   l: [0.7, 1.55, -1.8] },
    { f: 128, p: [4.6, 3.5, 10.6],  l: [-1.2, 0.95, -0.6] }, // whip pan ke wide
    { f: 240, p: [3.6, 3.1, 9.6],   l: [-0.7, 1.0, -0.8] },  // truk datang ikut jalan
    { f: 335, p: [-2.7, 2.15, 4.7], l: [0.9, 1.25, -1.8] },  // OTS bahu sila
    { f: 458, p: [-2.2, 2.5, 8.2],  l: [1.1, 1.05, -1.4] },  // semprotan dari samping
    { f: 578, p: [2.2, 1.38, 1.75], l: [1.5, 1.0, -1.75] },// match cut close pagar
    { f: 663, p: [0.15, 1.8, 4.7],  l: [-0.35, 1.6, -1.3] }, // kartu klaim
    { f: 746, p: [-2.9, 2.85, 7.9], l: [0.6, 1.85, -4.2] },  // gedung ring jauh aman
    { f: 815, p: [-0.58, 1.72, 1.95], l: [-0.72, 1.6, -0.8] }, // ECU wajah sila
    { f: 900, p: [-0.15, 2.15, 4.5], l: [-0.25, 1.6, -1.3] },// pull-back tenang
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const span = Math.max(1, b.f - a.f);
    const raw = clamp((f - a.f) / span);
    // whip pan (112-128) & match cut (458->578 dipercepat di ujung): easing khusus
    const whip = (a.f === 112) ? Math.pow(raw, 0.55) : smoother(raw);
    camera.position.set(
      lerp(a.p[0], b.p[0], whip), lerp(a.p[1], b.p[1], whip), lerp(a.p[2], b.p[2], whip));
    camera.lookAt(lerp(a.l[0], b.l[0], whip), lerp(a.l[1], b.l[1], whip), lerp(a.l[2], b.l[2], whip));
    const whipK = seg(f, 112, 120) * (1 - seg(f, 124, 140));
    camera.fov = 46 + whipK * 13;
    camera.updateProjectionMatrix();
    camera.rotation.z += Math.sin(f * 0.011) * 0.0025;
  }

  const SILA_TRACK = [
    [0, -0.9, 0.25], [112, -0.85, 0.25], [200, -1.25, 0.95], [335, -1.25, 0.95],
    [458, -2.6, -0.2], [577, -2.6, -0.2], [578, 3.05, -0.55], [663, -1.2, 0.15], [746, -1.55, 0.35],
    [815, -0.72, -0.8], [900, -0.72, -0.8],
  ];

  function renderFrame(f) {
    camAt(f);
    // intensitas api: menyala -> disemprot mengecil -> padam (bara/asap sisa)
    const sprayK = seg(f, 462, 482) * (1 - seg(f, 560, 580));
    const fireK = (0.92 + Math.sin(f * 0.32) * 0.08) * (1 - seg(f, 470, 568) * 0.97);
    const smokeK = 1 - seg(f, 575, 720) * 0.85;
    fireLight.intensity = 15 * fireK * (0.85 + Math.sin(f * 0.7) * 0.15);
    scene.background.copy(lerpC('#f7c98b', '#f2b183', seg(f, 700, 900)));
    hemi.intensity = 1.35 - seg(f, 700, 900) * 0.08;

    // api kecil hanya di semak/pagar
    flames.forEach((m) => {
      const u = m.userData;
      const fl = 0.82 + Math.sin(f * 0.55 + u.ph * 3) * 0.18 + Math.sin(f * 1.31 + u.ph) * 0.08;
      const s = u.s * fireK * fl;
      m.visible = s > 0.03;
      m.scale.set(Math.max(0.001, s), Math.max(0.001, s * (1.05 + Math.sin(f * 0.42 + u.ph) * 0.12)), 1);
      m.position.set(u.x + Math.sin(f * 0.4 + u.ph) * 0.03, 0.32 + 0.42 * s, u.z);
      m.material.opacity = clamp(fireK * 1.4);
      faceCam(m);
    });
    smokes.forEach((m) => {
      const u = m.userData;
      const ph = ((f * 0.0038 * u.sp + u.ph) % 1 + 1) % 1;
      m.position.set(FIRE_X + u.dx + ph * 2.1, 0.95 + ph * 3.6, FENCE_Z - 0.3 + u.dz - ph * 0.5);
      const s = (0.45 + ph * 1.7) * (0.55 + smokeK * 0.45);
      m.scale.set(s, s * 0.82, s);
      m.material.opacity = 0.40 * (1 - ph) * smokeK * seg(ph, 0, 0.12);
      m.visible = m.material.opacity > 0.01;
    });
    embers.forEach((m) => {
      const u = m.userData;
      const ph = ((f * 0.011 * u.sp + u.ph) % 1 + 1) % 1;
      m.position.set(FIRE_X + u.dx + ph * 0.9, 0.55 + ph * 1.9, FENCE_Z - 0.25);
      m.visible = fireK > 0.08;
      m.material.opacity = 0.9 * fireK * (1 - ph);
      m.rotation.set(f * 0.1, f * 0.13, 0);
    });

    // truk: datang sepanjang jalan, deselerasi, roda = jarak/jari-jari
    const arrive = seg(f, 118, 290);
    const truckX = lerp(-5.5, 3.3, arrive);
    truck.position.set(truckX, 0.02 + Math.sin(f * 0.9) * 0.008 * (1 - arrive), 3.1);
    truckBlob.position.set(truckX, 0.035, 3.1);
    const dist = truckX + 5.5;
    truckWheels.forEach((w) => { w.rotation.z = -dist / 0.34; });
    const sirenOn = f > 125 && f < 470;
    sirenR.material.color.set(sirenOn && Math.sin(f * 0.55) > 0 ? '#ff3b30' : '#8a2a24');
    sirenB.material.color.set(sirenOn && Math.sin(f * 0.55) <= 0 ? '#3a8dde' : '#274b63');
    hose.visible = f > 400 && f < 585;

    // petugas turun & jalan ke posisi semprot, lalu menyemprot pagar/semak
    const ffWalk = seg(f, 335, 448);
    const spraying = sprayK > 0.25;
    const ffAside = seg(f, 578, 648);
    [[ff1, 0.45, -2.1], [ff2, 1.28, 3.9]].forEach(([ch, postX, asideX], i) => {
      const x = lerp(lerp(2.7 - i * 0.5, postX, ffWalk), asideX, ffAside);
      const z = lerp(lerp(1.95, 0.55, ffWalk), 0.85, ffAside);
      const walking = (f > 335 && f < 448) || (f > 578 && f < 648);
      ch.mesh.visible = ch.blob.visible = f > 332;
      drawFirefighter(ch, f, spraying, walking ? f * 0.045 : 0);
      ch.mesh.position.set(x, ch.h / 2, z);
      ch.blob.position.set(x, 0.04, z);
      faceCam(ch.mesh, 0.88);
    });
    // air parabola nozzle -> titik api di pagar
    waters.forEach((m) => {
      const u = m.userData;
      const ph = ((f / 21 + u.ph) % 1 + 1) % 1;
      const tx = FIRE_X + u.dx, ty = 0.72 + u.dy;
      m.position.set(
        lerp(NOZZLE.x, tx, ph),
        lerp(NOZZLE.y, ty, ph) + Math.sin(ph * Math.PI) * 0.45,
        lerp(NOZZLE.z, FENCE_Z - 0.15, ph));
      m.visible = sprayK > 0.03;
      m.scale.setScalar(0.55 + ph * 0.7);
    });
    waterMat.opacity = 0.85 * sprayK;
    splash.material.opacity = 0.5 * sprayK;
    const splashS = 1 + Math.sin(f * 0.5) * 0.08;
    splash.scale.set(splashS, 0.55 * splashS, 1);

    // ---- sila reporter: posisi & pose per scene (ground contact) ----
    const [px, pz] = track(f, SILA_TRACK);
    let pose;
    if (f < 112) pose = { expr: f < 48 ? 'fear' : 'smug', L: 'mic', R: 'point', mic: true, look: 0.75, headTilt: -3 };
    else if (f < 335) pose = { expr: 'smug', L: 'mic', R: f < 200 ? 'hang' : 'point', mic: true, look: 0.6, walk: f < 200 ? f * 0.045 : 0 };
    else if (f < 458) pose = { expr: 'calm', L: 'mic', R: 'point', mic: true, look: 0.8, headTilt: -2 };
    else if (f < 578) pose = { expr: f < 510 ? 'fear' : 'calm', L: 'mic', R: 'open', mic: true, look: 0.7 };
    else if (f < 663) pose = { expr: 'smug', L: 'mic', R: 'point', mic: true, look: -0.75, headTilt: 3 };
    else if (f < 746) pose = { expr: 'smug', L: 'shrug', R: 'shrug', look: -0.4, headTilt: 5, tilt: Math.sin(f * 0.09) * 1.2 };
    else if (f < 815) pose = { expr: 'calm', L: 'mic', R: 'point', mic: true, look: 0.55, headTilt: -2 };
    else pose = { expr: 'smug', L: 'mic', R: f < 862 ? 'point' : 'open', mic: true, look: 0.15, headTilt: -2 };
    drawSila(f, pose);
    sila.mesh.position.set(px, sila.h / 2, pz);
    sila.blob.position.set(px, 0.045, pz);
    faceCam(sila.mesh, 0.92);
    sign.mesh.rotation.y = Math.atan2(camera.position.x - sign.mesh.position.x,
      camera.position.z - sign.mesh.position.z) * 0.55;

    // kartu fakta/klaim/headline
    let cardKind = null, cardA = 0, cardPos = [0, 3, -3];
    if (f >= 248 && f <= 450) {
      cardKind = 'loc'; cardA = seg(f, 248, 272) * (1 - seg(f, 428, 450));
      cardPos = [1.15, 2.8, -3.6];
    } else if (f >= 668 && f <= 744) {
      cardKind = 'claim'; cardA = seg(f, 668, 690) * (1 - seg(f, 724, 744));
      cardPos = [1.0, 2.42, -2.0];
    } else if (f >= 840 && f <= 899) {
      cardKind = 'end'; cardA = seg(f, 840, 862);
      cardPos = [-0.05, 3.0, -2.7];
    }
    drawCard(cardKind, cardA);
    if (cardKind) {
      card.mesh.position.set(cardPos[0], cardPos[1] + Math.sin(f * 0.05) * 0.03, cardPos[2]);
      const cs = 0.86 + seg(f, 248, 285) * 0.14;
      card.mesh.scale.setScalar(cardKind === 'loc' ? cs * 0.74 : cardKind === 'end' ? 0.66 : 0.94);
      faceCam(card.mesh);
    }

    // kata raksasa kinetic
    let giantShown = false;
    for (const gw of GIANTS) {
      if (f >= gw.a && f <= gw.b) {
        const a = seg(f, gw.a, gw.a + 18) * (1 - seg(f, gw.b - 18, gw.b));
        drawGiant(gw.word, gw.color, gw.glow, a);
        giant.mesh.position.set(gw.x, gw.y, gw.z);
        giant.mesh.scale.setScalar((0.84 + seg(f, gw.a, gw.a + 26) * 0.22) * (gw.s || 1));
        faceCam(giant.mesh);
        giant.mesh.visible = a > 0.01; giantShown = true;
      }
    }
    if (!giantShown) giant.mesh.visible = false;

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
