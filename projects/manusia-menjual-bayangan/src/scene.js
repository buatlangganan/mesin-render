// Dunia 3D: kota malam berkabut + neon, interior toko surreal, rumah megah,
// jendela kamar malam, jalan pagi. Seluruh state murni fungsi frame.
import * as THREE from './lib/three.module.js';

const W = 1080, H = 1920;
const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f, a, b) => smoother(ramp(f, a, b));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

// beat frames (mengikuti voice, lihat captions.json)
export const BEATS = { gang: 0, toko: 413, kaya: 711, jendela: 847, pagi: 1144, end: 1410 };

function signTexture(text, fg, bg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(18, 18, 988, 220);
  x.fillStyle = fg; x.font = '900 104px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = fg; x.shadowBlur = 34;
  x.fillText(text, 512, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d1026');
  scene.fog = new THREE.Fog('#141736', 9, 30);
  const camera = new THREE.PerspectiveCamera(44, W / H, 0.08, 120);

  const grad = (() => {
    const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 3, 1);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
  })();
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({color, gradientMap: grad, ...extra});
  const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({color, ...extra});
  const M = {
    asphalt: toon('#23263d'), pave: toon('#31354f'), wallA: toon('#2c2f4d'),
    wallB: toon('#3a2f4d'), wallC: toon('#24344a'), roof: toon('#1a1c30'),
    wood: toon('#5a3d28'), woodDark: toon('#3d281a'), gold: toon('#e8b64c'),
    cream: toon('#e9dfc8'), white: toon('#f4f1e6'), black: toon('#14121f'),
    purple: toon('#4a2f6e'), teal: toon('#1f6e6a'), red: toon('#8e2f3c'),
    leaf: toon('#2e6e3e'), trunk: toon('#4a3423'),
    winWarm: basic('#ffd98a'), winCool: basic('#9fd8e8'), winDark: basic('#39436b'),
    neonPink: basic('#ff5fa2'), neonCyan: basic('#4fe3e0'), neonGold: basic('#ffc94f'),
    moon: basic('#f6efce'), glass: basic('#bfe6f2', {transparent: true, opacity: 0.22}),
    puddle: basic('#3d5a8a', {transparent: true, opacity: 0.75}),
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sph = (r, s = 18) => new THREE.SphereGeometry(r, s, Math.max(10, (s * 0.7) | 0));
  const cone = (r, h, s = 4) => new THREE.ConeGeometry(r, h, s);
  const rng = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

  const hemi = new THREE.HemisphereLight('#8fa3e8', '#1c1a30', 0.85); scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#cdd8ff', 1.5);
  moonLight.position.set(-6, 10, 5); moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048); moonLight.shadow.bias = -0.0006;
  moonLight.shadow.camera.left = -9; moonLight.shadow.camera.right = 9;
  moonLight.shadow.camera.top = 10; moonLight.shadow.camera.bottom = -3;
  scene.add(moonLight); scene.add(moonLight.target);
  const neonLight = new THREE.PointLight('#ff5fa2', 14, 16, 1.7);
  neonLight.position.set(-3.4, 3.4, 1.5); scene.add(neonLight);
  const cyanLight = new THREE.PointLight('#4fe3e0', 10, 15, 1.7);
  cyanLight.position.set(3.6, 3.0, 0.5); scene.add(cyanLight);
  const warmLight = new THREE.PointLight('#ffb45e', 0, 14, 1.6);
  warmLight.position.set(0, 3.2, 1.2); scene.add(warmLight);

  const moonBall = add(sph(0.85), M.moon, 3.4, 7.6, -14); moonBall.castShadow = false;
  const moonGlow = add(sph(1.25), basic('#f6efce', {transparent: true, opacity: 0.16}), 3.4, 7.6, -14.2);
  moonGlow.castShadow = false;

  // bintang + partikel kabut melayang (deterministik)
  const starGeo = new THREE.BufferGeometry();
  {
    const r = rng(42); const pos = [];
    for (let i = 0; i < 320; i++) pos.push((r() - 0.5) * 34, 4 + r() * 11, -16 - r() * 8);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({color: '#dfe6ff', size: 0.07, transparent: true, opacity: 0.9}));
  scene.add(stars);
  const fogPuffs = [];
  {
    const r = rng(7);
    for (let i = 0; i < 26; i++) {
      const p = add(sph(0.45 + r() * 0.55), basic('#aebbe8', {transparent: true, opacity: 0.05 + r() * 0.05}),
        (r() - 0.5) * 13, 0.25 + r() * 1.1, -3 + r() * 6);
      p.castShadow = false; p.scale.y = 0.42;
      fogPuffs.push({m: p, x: p.position.x, sp: 0.12 + r() * 0.25, ph: r() * 6.28});
    }
  }

  function building(parent, x, z, w, h, mat, litRatio, seed) {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    add(box(w, h, 2.2), mat, 0, h / 2, 0, g);
    add(box(w + 0.35, 0.32, 2.55), M.roof, 0, h + 0.14, 0, g);
    const r = rng(seed);
    const cols = Math.max(2, Math.floor(w / 0.85)), rows = Math.max(2, Math.floor(h / 1.15));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lit = r() < litRatio;
      const win = add(box(0.46, 0.66, 0.06), lit ? (r() < 0.72 ? M.winWarm : M.winCool) : M.winDark,
        -w / 2 + (i + 0.5) * (w / cols), 0.85 + j * (h - 1.2) / rows, 1.13, g);
      win.castShadow = false;
    }
    return g;
  }
  function lamp(parent, x, z, color = '#ffd98a') {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    add(cyl(0.05, 0.07, 3.1), M.black, 0, 1.55, 0, g);
    const bulb = add(sph(0.21), basic(color), 0, 3.22, 0, g); bulb.castShadow = false;
    const halo = add(sph(0.5), basic(color, {transparent: true, opacity: 0.18}), 0, 3.22, 0, g);
    halo.castShadow = false;
    return g;
  }
  function neonSign(parent, text, fg, x, y, z, w = 2.6, ry = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4),
      new THREE.MeshBasicMaterial({map: signTexture(text, fg, '#10101e'), transparent: false}));
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  }

  // ============ SET A: gang kota malam + toko di ujung ============
  const setA = new THREE.Group(); scene.add(setA);
  {
    const ground = add(box(18, 0.2, 20), M.asphalt, 0, -0.1, -2, setA); ground.castShadow = false;
    add(box(3.6, 0.06, 18), M.pave, 0, 0.03, -2, setA).castShadow = false;
    for (let i = 0; i < 8; i++) // garis jalan basah memantulkan neon
      add(box(0.16, 0.02, 1.0), i % 2 ? M.neonPink : M.neonCyan, -1.55, 0.07, 4.5 - i * 1.9, setA).castShadow = false;
    const r = rng(11);
    for (let i = 0; i < 7; i++) { // genangan
      const p = add(cyl(0.5 + r() * 0.6, 0.5 + r() * 0.6, 0.02, 20), M.puddle, (r() - 0.5) * 4.6, 0.055, 4 - i * 1.7, setA);
      p.castShadow = false; p.scale.z = 0.55;
    }
    building(setA, -4.6, -1.5, 3.4, 8.6, M.wallA, 0.5, 101);
    building(setA, -4.9, -6.5, 3.8, 10.5, M.wallB, 0.42, 102);
    building(setA, 4.6, -2.2, 3.4, 9.4, M.wallC, 0.55, 103);
    building(setA, 5.0, -7.2, 3.8, 11.5, M.wallA, 0.4, 104);
    building(setA, -7.5, -11, 4.5, 13, M.wallC, 0.38, 105);
    building(setA, 7.6, -11.5, 4.5, 14, M.wallB, 0.38, 106);
    neonSign(setA, 'HOTEL', '#ff5fa2', -2.85, 5.6, -1.4, 2.2, Math.PI / 2.6);
    neonSign(setA, '24 JAM', '#4fe3e0', 2.9, 4.7, -2.1, 2.1, -Math.PI / 2.6);
    neonSign(setA, 'KOPI', '#ffc94f', -2.9, 3.4, -5.6, 1.8, Math.PI / 2.6);
    lamp(setA, -2.15, 2.6); lamp(setA, 2.15, -0.6, '#9fd8e8'); lamp(setA, -2.15, -3.8);
    // peti, tong, sepeda sederhana sebagai properti gang
    add(box(0.8, 0.8, 0.8), M.wood, -2.3, 0.4, 0.6, setA).rotation.y = 0.4;
    add(box(0.62, 0.62, 0.62), M.woodDark, -2.25, 1.1, 0.62, setA).rotation.y = -0.2;
    add(cyl(0.34, 0.3, 0.95), M.teal, 2.35, 0.48, 1.6, setA);
    add(cyl(0.34, 0.3, 0.95), M.red, 2.4, 0.48, -3.1, setA);
    // toko tua di ujung gang
    const shop = new THREE.Group(); shop.position.set(0, 0, -8.6); setA.add(shop);
    add(box(5.4, 5.6, 2.4), toon('#43304e'), 0, 2.8, 0, shop);
    add(cone(4.1, 1.7, 4), M.roof, 0, 6.45, 0, shop).rotation.y = Math.PI / 4;
    add(box(1.7, 3.1, 0.18), M.woodDark, 0, 1.55, 1.24, shop);
    const doorGlow = add(box(1.34, 2.78, 0.06), basic('#ffca7a'), 0, 1.5, 1.35, shop);
    doorGlow.castShadow = false;
    add(box(0.08, 2.78, 0.08), M.woodDark, 0, 1.5, 1.4, shop);
    for (const sx of [-1.75, 1.75]) {
      add(box(1.25, 1.6, 0.1), M.woodDark, sx, 2.5, 1.22, shop);
      add(box(1.05, 1.4, 0.06), basic('#ffe2a8'), sx, 2.5, 1.3, shop).castShadow = false;
      add(box(0.07, 1.4, 0.08), M.woodDark, sx, 2.5, 1.34, shop);
      add(box(1.05, 0.07, 0.08), M.woodDark, sx, 2.5, 1.34, shop);
    }
    neonSign(shop, 'TOKO BAYANGAN', '#ffc94f', 0, 4.55, 1.32, 4.6);
    for (const sx of [-2.35, 2.35]) lamp(shop, sx, 1.7, '#ffb45e');
    setA.userData.doorGlow = doorGlow;
  }

  // ============ SET B: interior toko surreal ============
  const setB = new THREE.Group(); scene.add(setB);
  const floaters = [];
  {
    // lantai papan catur miring
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
      const t = add(box(1.35, 0.08, 1.35), (i + j) % 2 ? toon('#2c2440') : toon('#4a3a5e'),
        -4.7 + i * 1.35, -0.04, 3.4 - j * 1.35, setB);
      t.castShadow = false;
    }
    add(box(12, 9, 0.4), toon('#241c3a'), 0, 4.5, -4.6, setB).castShadow = false;
    add(box(0.4, 9, 10), toon('#2c2145'), -5.6, 4.5, 0, setB).castShadow = false;
    add(box(0.4, 9, 10), toon('#2c2145'), 5.6, 4.5, 0, setB).castShadow = false;
    // jendela bulan bundar besar
    const winRing = add(new THREE.TorusGeometry(1.65, 0.14, 12, 40), M.gold, 0, 5.6, -4.35, setB);
    add(cyl(1.58, 1.58, 0.06, 36), basic('#1b2a5e'), 0, 5.6, -4.4, setB).rotation.x = Math.PI / 2;
    add(sph(0.42), M.moon, 0.55, 6.05, -4.3, setB).castShadow = false;
    add(box(0.09, 3.1, 0.09), M.gold, 0, 5.6, -4.3, setB);
    add(box(3.1, 0.09, 0.09), M.gold, 0, 5.6, -4.3, setB);
    // rak kiri-kanan berisi toples bayangan menyala
    const jarColors = ['#7fe8c9', '#ffb45e', '#ff8fb0', '#9fd8e8', '#c9a8ff'];
    const r = rng(23);
    for (const side of [-1, 1]) {
      for (let lvl = 0; lvl < 3; lvl++) {
        add(box(3.1, 0.14, 0.8), M.wood, side * 3.9, 1.5 + lvl * 1.55, -3.9, setB);
        for (let k = 0; k < 4; k++) {
          const jx = side * 3.9 - 1.15 + k * 0.77, jy = 1.5 + lvl * 1.55;
          add(cyl(0.26, 0.3, 0.72, 14), M.glass, jx, jy + 0.43, -3.9, setB).castShadow = false;
          const blob = add(sph(0.2 + r() * 0.08), basic(jarColors[(lvl * 4 + k + (side > 0 ? 2 : 0)) % 5]),
            jx, jy + 0.4, -3.9, setB);
          blob.castShadow = false; blob.scale.y = 1.25;
          add(cyl(0.28, 0.28, 0.12, 14), M.gold, jx, jy + 0.85, -3.9, setB);
        }
      }
    }
    // meja kasir + toples besar kosong (tempat bayangan disimpan)
    add(box(3.4, 1.15, 1.1), M.woodDark, 0.9, 0.58, -1.7, setB);
    add(box(3.6, 0.14, 1.3), M.wood, 0.9, 1.22, -1.7, setB);
    const bigJar = add(cyl(0.52, 0.6, 1.25, 20), M.glass, 1.9, 1.92, -1.7, setB);
    bigJar.castShadow = false;
    add(cyl(0.56, 0.56, 0.16, 20), M.gold, 1.9, 2.62, -1.7, setB);
    const jarShadow = add(sph(0.4), basic('#0a0818', {transparent: true, opacity: 0}), 1.9, 1.85, -1.7, setB);
    jarShadow.castShadow = false; jarShadow.scale.y = 1.35;
    setB.userData.jarShadow = jarShadow;
    // lilin + kunci & jam melayang (surreal)
    for (const [x, z] of [[-1.6, -1.2], [3.1, -0.6], [-3.4, 0.8]]) {
      add(cyl(0.09, 0.11, 0.55), M.cream, x, 0.28, z, setB);
      const fl = add(sph(0.11), basic('#ffca7a'), x, 0.68, z, setB);
      fl.castShadow = false; fl.scale.y = 1.7; floaters.push({m: fl, y: 0.68, ph: x * 3, amp: 0.05, flick: true});
    }
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      g.position.set(-3.6 + i * 1.2, 4.1 + (i % 3) * 0.55, -2.6 + (i % 2) * 1.1);
      setB.add(g);
      if (i % 2) { // kunci emas
        add(new THREE.TorusGeometry(0.2, 0.055, 10, 24), M.gold, 0, 0.28, 0, g);
        add(box(0.09, 0.62, 0.09), M.gold, 0, -0.2, 0, g);
        add(box(0.24, 0.09, 0.09), M.gold, 0.1, -0.42, 0, g);
      } else { // jam dinding
        add(cyl(0.34, 0.34, 0.09, 24), M.cream, 0, 0, 0, g).rotation.x = Math.PI / 2;
        add(new THREE.TorusGeometry(0.34, 0.05, 10, 28), M.woodDark, 0, 0, 0.05, g);
        add(box(0.05, 0.26, 0.04), M.black, 0, 0.1, 0.08, g).rotation.z = i;
        add(box(0.05, 0.2, 0.04), M.black, 0.07, 0.02, 0.08, g).rotation.z = -1.2 - i * 0.4;
      }
      floaters.push({m: g, y: g.position.y, ph: i * 1.3, amp: 0.16, rot: true});
    }
    neonSign(setB, 'SATU PERMINTAAN', '#ff8fb0', 0, 7.75, -4.35, 5.2);
  }

  // ============ SET C: rumah megah + mobil mahal ============
  const setC = new THREE.Group(); scene.add(setC);
  const coins = [];
  {
    const ground = add(box(18, 0.2, 18), toon('#2a3d33'), 0, -0.1, -1, setC); ground.castShadow = false;
    add(box(5.5, 0.06, 12), toon('#8a7a5c'), 0, 0.03, 1.5, setC).castShadow = false;
    // mansion
    const man = new THREE.Group(); man.position.set(0, 0, -6.4); setC.add(man);
    add(box(8.6, 5.2, 2.6), toon('#e5d9bd'), 0, 2.6, 0, man);
    add(box(9.2, 0.5, 3.0), M.gold, 0, 5.45, 0, man);
    add(cone(6.4, 2.0, 4), toon('#6e3a4a'), 0, 6.7, 0, man).rotation.y = Math.PI / 4;
    for (const cx of [-3.4, -1.7, 1.7, 3.4]) {
      add(cyl(0.3, 0.34, 4.6, 14), M.white, cx, 2.3, 1.65, man);
      add(box(0.85, 0.3, 0.85), M.gold, cx, 4.75, 1.65, man);
    }
    add(box(1.9, 3.4, 0.16), M.woodDark, 0, 1.7, 1.34, man);
    add(sph(0.11), M.gold, 0.62, 1.7, 1.48, man);
    for (const wx of [-2.55, 2.55]) for (const wy of [1.9, 3.9]) {
      add(box(1.15, 1.5, 0.1), M.woodDark, wx, wy, 1.32, man);
      add(box(0.95, 1.3, 0.06), basic('#ffe2a8'), wx, wy, 1.38, man).castShadow = false;
    }
    add(box(3.4, 0.28, 1.5), toon('#cfc2a2'), 0, 0.14, 2.0, man);
    // mobil mewah
    const car = new THREE.Group(); car.position.set(2.9, 0, 0.9); car.rotation.y = -0.5; setC.add(car);
    add(box(3.3, 0.62, 1.5), toon('#7a1f2e'), 0, 0.62, 0, car);
    add(box(1.8, 0.58, 1.34), toon('#5e1622'), -0.15, 1.18, 0, car);
    add(box(1.62, 0.44, 1.38), basic('#bfe6f2'), -0.15, 1.2, 0, car).castShadow = false;
    add(box(3.36, 0.14, 1.54), M.gold, 0, 0.34, 0, car);
    for (const [wx, wz] of [[-1.15, 0.78], [1.15, 0.78], [-1.15, -0.78], [1.15, -0.78]]) {
      const wheel = add(cyl(0.4, 0.4, 0.22, 20), M.black, wx, 0.4, wz, car);
      wheel.rotation.x = Math.PI / 2;
      const hub = add(cyl(0.18, 0.18, 0.24, 14), M.gold, wx, 0.4, wz, car);
      hub.rotation.x = Math.PI / 2;
    }
    add(sph(0.13), basic('#fff2b0'), 1.68, 0.68, 0.48, car).castShadow = false;
    add(sph(0.13), basic('#fff2b0'), 1.68, 0.68, -0.48, car).castShadow = false;
    // pohon + lampu taman + pagar emas
    for (const [x, z] of [[-4.4, -2.5], [4.6, -3.2], [-4.8, 1.8]]) {
      add(cyl(0.14, 0.2, 1.5), M.trunk, x, 0.75, z, setC);
      add(sph(1.05), M.leaf, x, 2.2, z, setC);
      add(sph(0.75), toon('#3a8449'), x + 0.6, 1.75, z + 0.2, setC);
    }
    lamp(setC, -2.6, 2.4); lamp(setC, 2.6, 3.4);
    for (let i = 0; i < 9; i++) add(cyl(0.05, 0.05, 1.15), M.gold, -4 + i, 0.58, 4.6, setC);
    add(box(8.4, 0.09, 0.09), M.gold, 0, 1.12, 4.6, setC);
    // hujan koin emas
    const r = rng(31);
    for (let i = 0; i < 42; i++) {
      const c = add(cyl(0.095, 0.095, 0.03, 14), basic('#ffd94f'), (r() - 0.5) * 9, r() * 7, -3 + r() * 6, setC);
      c.castShadow = false;
      coins.push({m: c, x: c.position.x, z: c.position.z, off: r() * 7, sp: 1.1 + r() * 0.9, ph: r() * 6.28});
    }
  }

  // ============ SET D: kamar + jendela malam ============
  const setD = new THREE.Group(); scene.add(setD);
  {
    add(box(14, 0.2, 12), toon('#3a2e33'), 0, -0.1, 0, setD).castShadow = false;
    add(box(14, 10, 0.4), toon('#4a3a44'), 0, 5, -3.4, setD).castShadow = false;
    // lubang jendela: bingkai + kaca + langit malam di belakang
    add(box(4.6, 5.6, 0.15), basic('#16204a'), -1.5, 4.3, -3.55, setD).castShadow = false;
    add(sph(0.55), M.moon, -2.9, 6.2, -3.45, setD).castShadow = false;
    const r = rng(53);
    for (let i = 0; i < 26; i++)
      add(sph(0.035, 8), basic('#e6ecff'), -3.6 + r() * 4.2, 2 + r() * 4.6, -3.45, setD).castShadow = false;
    const frame = new THREE.Group(); frame.position.set(-1.5, 4.3, -3.2); setD.add(frame);
    add(box(4.9, 0.34, 0.3), M.woodDark, 0, 2.85, 0, frame);
    add(box(4.9, 0.34, 0.3), M.woodDark, 0, -2.85, 0, frame);
    add(box(0.34, 6.0, 0.3), M.woodDark, -2.42, 0, 0, frame);
    add(box(0.34, 6.0, 0.3), M.woodDark, 2.42, 0, 0, frame);
    add(box(0.16, 5.6, 0.16), M.woodDark, 0, 0, 0, frame);
    add(box(4.6, 0.16, 0.16), M.woodDark, 0, 0.4, 0, frame);
    const glassPane = add(box(4.55, 5.55, 0.04), M.glass, 0, 0, 0.1, frame);
    glassPane.castShadow = false;
    setD.userData.frame = frame;
    // gorden
    for (const side of [-1, 1]) {
      const cur = add(box(0.95, 6.3, 0.22), toon('#6e2f42'), -1.5 + side * 2.85, 4.25, -3.05, setD);
      cur.rotation.z = side * 0.05;
      add(cyl(0.07, 0.07, 1.0), M.gold, -1.5 + side * 2.85, 7.55, -3.05, setD).rotation.z = Math.PI / 2;
    }
    add(cyl(0.06, 0.06, 6.6), M.gold, -1.5, 7.55, -3.05, setD).rotation.z = Math.PI / 2;
    // tempat tidur + lampu meja + lukisan miring
    const bed = new THREE.Group(); bed.position.set(3.1, 0, -0.7); bed.rotation.y = -0.25; setD.add(bed);
    add(box(2.6, 0.55, 4.4), M.woodDark, 0, 0.42, 0, bed);
    add(box(2.45, 0.4, 4.2), toon('#d8cfc0'), 0, 0.85, 0, bed);
    add(box(2.45, 0.22, 2.9), toon('#35506e'), 0, 1.02, 0.6, bed);
    add(box(1.5, 0.3, 0.95), M.white, 0, 1.08, -1.55, bed);
    add(box(2.6, 1.7, 0.22), M.wood, 0, 1.15, -2.25, bed);
    add(box(0.9, 1.0, 0.9), M.wood, 5.1, 0.5, -2.2, setD);
    add(cyl(0.06, 0.09, 0.7), M.gold, 5.1, 1.35, -2.2, setD);
    add(cone(0.42, 0.55, 18), basic('#ffd98a'), 5.1, 1.95, -2.2, setD).castShadow = false;
    const pic = new THREE.Group(); pic.position.set(3.6, 5.6, -3.15); pic.rotation.z = 0.09; setD.add(pic);
    add(box(1.9, 2.4, 0.12), M.gold, 0, 0, 0, pic);
    add(box(1.62, 2.12, 0.06), basic('#1c2447'), 0, 0, 0.06, pic).castShadow = false;
    add(sph(0.34), basic('#0a0818'), 0, 0.35, 0.12, pic).castShadow = false;
    add(box(0.72, 1.0, 0.05), basic('#0a0818'), 0, -0.45, 0.12, pic).castShadow = false;
    // karpet
    const rug = add(cyl(2.3, 2.3, 0.04, 28), toon('#5e2f3e'), 0.4, 0.03, 1.6, setD);
    rug.castShadow = false; rug.scale.z = 0.7;
  }

  // ============ SET E: jalan pagi ============
  const setE = new THREE.Group(); scene.add(setE);
  {
    const ground = add(box(18, 0.2, 20), toon('#7a8a72'), 0, -0.1, -2, setE); ground.castShadow = false;
    add(box(4.4, 0.06, 18), toon('#9a8f7d'), 0, 0.03, -2, setE).castShadow = false;
    building(setE, -5.0, -2.5, 3.6, 8.2, toon('#c9b8a3'), 0.18, 201);
    building(setE, -5.3, -7.5, 4.0, 10, toon('#b8c4c9'), 0.15, 202);
    building(setE, 5.0, -3.0, 3.6, 9.0, toon('#d3bfae'), 0.18, 203);
    building(setE, 5.3, -8.0, 4.0, 11, toon('#c2b3c9'), 0.15, 204);
    const sunBall = add(sph(1.05), basic('#fff0b0'), -3.8, 8.2, -15, setE); sunBall.castShadow = false;
    add(sph(1.6), basic('#fff0b0', {transparent: true, opacity: 0.2}), -3.8, 8.2, -15.3, setE).castShadow = false;
    for (const [x, z, s] of [[-3.1, 1.6, 1], [3.2, 0.4, 1.15], [-3.3, -3.4, 0.9], [3.4, -4.6, 1]]) {
      add(cyl(0.13, 0.19, 1.6), M.trunk, x, 0.8, z, setE);
      add(sph(1.0 * s), toon('#4d8a44'), x, 2.3 * s, z, setE);
      add(sph(0.7 * s), toon('#5da352'), x + 0.55, 1.85 * s, z + 0.2, setE);
    }
    lamp(setE, -2.5, 3.2); lamp(setE, 2.5, -1.6);
    neonSign(setE, 'TOKO BAYANGAN', '#8a6a2a', 0, 4.4, -10.6, 4.2);
    add(box(5.0, 4.6, 2.2), toon('#a08a9a'), 0, 2.3, -11.8, setE);
    add(box(1.5, 2.8, 0.16), M.woodDark, 0, 1.4, -10.65, setE);
  }

  const sets = [
    {g: setA, from: BEATS.gang, to: BEATS.toko},
    {g: setB, from: BEATS.toko, to: BEATS.kaya},
    {g: setC, from: BEATS.kaya, to: BEATS.jendela},
    {g: setD, from: BEATS.jendela, to: BEATS.pagi},
    {g: setE, from: BEATS.pagi, to: BEATS.end + 1},
  ];

  const bgNight = new THREE.Color('#0d1026'), bgShop = new THREE.Color('#17102b'),
    bgRich = new THREE.Color('#1d1830'), bgRoom = new THREE.Color('#191320'),
    bgMorning = new THREE.Color('#bfe0ee');
  const tmpColor = new THREE.Color();

  function renderFrame(f) {
    const t = f / 30;
    for (const s of sets) s.g.visible = f >= s.from && f < s.to;

    // kabut melayang selalu hidup
    for (const p of fogPuffs) {
      p.m.position.x = p.x + Math.sin(t * p.sp + p.ph) * 1.6;
      p.m.visible = f < BEATS.pagi;
    }
    stars.visible = f < BEATS.pagi;
    moonBall.visible = moonGlow.visible = f < BEATS.kaya;

    let camPos, camLook;
    if (f < BEATS.toko) {
      // gang: tracking menyamping lalu push-in ke pintu toko
      const push = seg(f, 300, 413);
      camPos = [lerp(-1.6, 0, seg(f, 0, 300)) + Math.sin(t * 0.5) * 0.12,
        lerp(3.0, 2.35, push), lerp(12.4, 3.6, push)];
      camLook = [lerp(0.2, 0, push), lerp(2.5, 2.2, push), lerp(-3, -8.4, push)];
      scene.background.copy(bgNight);
      scene.fog.color.set('#141736'); scene.fog.near = 9; scene.fog.far = 30;
      hemi.intensity = 0.85; moonLight.intensity = 1.5;
      neonLight.intensity = 13 + Math.sin(t * 7) * 1.6 + (Math.sin(t * 23) > 0.92 ? -7 : 0);
      cyanLight.intensity = 10; warmLight.intensity = seg(f, 320, 413) * 16;
      warmLight.position.set(0, 2.6, -6.4);
      const glow = setA.userData.doorGlow;
      glow.material.color.setHSL(0.09, 0.95, 0.62 + seg(f, 330, 413) * 0.14 + Math.sin(t * 5) * 0.02);
    } else if (f < BEATS.kaya) {
      // interior toko: orbit pelan + push ke toples saat bayangan diambil
      const push = seg(f, 560, 694);
      const orb = Math.sin((f - BEATS.toko) / 298 * Math.PI) * 0.85;
      camPos = [orb * (1 - push * 0.5), lerp(3.4, 2.6, push), lerp(11.2, 6.6, push)];
      camLook = [lerp(0, 1.2, push), lerp(3.0, 2.1, push), -2.4];
      scene.background.copy(bgShop);
      scene.fog.color.set('#1d1433'); scene.fog.near = 11; scene.fog.far = 26;
      hemi.intensity = 0.62; moonLight.intensity = 0.55;
      neonLight.intensity = 5; cyanLight.intensity = 4;
      warmLight.intensity = 15 + Math.sin(t * 9) * 1.4;
      warmLight.position.set(0.6, 3.4, 0.6);
      for (const fl of floaters) {
        fl.m.position.y = fl.y + Math.sin(t * 1.4 + fl.ph) * fl.amp;
        if (fl.rot) fl.m.rotation.y = Math.sin(t * 0.7 + fl.ph) * 0.5;
        if (fl.flick) fl.m.scale.x = fl.m.scale.z = 1 + Math.sin(t * 13 + fl.ph) * 0.16;
      }
      // bayangan masuk toples: blob hitam muncul & membesar
      const jar = setB.userData.jarShadow;
      const jp = seg(f, 610, 694);
      jar.material.opacity = jp * 0.92;
      jar.scale.set(0.4 + jp * 0.75, (0.4 + jp * 0.75) * 1.35, 0.4 + jp * 0.75);
      jar.position.y = 1.7 + jp * 0.22 + Math.sin(t * 3.2) * 0.03 * jp;
    } else if (f < BEATS.jendela) {
      // kekayaan: crane naik + dolly mundur memperlihatkan mansion & mobil
      const p = seg(f, BEATS.kaya, BEATS.jendela);
      camPos = [lerp(2.0, -0.8, p), lerp(2.4, 3.9, p), lerp(10.8, 13.6, p)];
      camLook = [0, lerp(2.2, 2.9, p), -3.4];
      scene.background.copy(bgRich);
      scene.fog.color.set('#241c38'); scene.fog.near = 12; scene.fog.far = 34;
      hemi.intensity = 0.95; moonLight.intensity = 1.25;
      neonLight.intensity = 3; cyanLight.intensity = 3;
      warmLight.intensity = 13; warmLight.position.set(0, 3.6, 1.5);
      for (const c of coins) {
        const fall = ((t * c.sp + c.off) % 7.5);
        c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 0.22, 7.2 - fall, c.z);
        c.m.rotation.x = t * 3.4 + c.ph; c.m.rotation.z = t * 2.2;
      }
    } else if (f < BEATS.pagi) {
      // jendela: push-in lambat, getaran kecil tiap ketukan
      const p = seg(f, BEATS.jendela, BEATS.pagi);
      const knock = Math.max(0, Math.sin((f - 880) / 9)) * (f > 880 && f < 1010 ? 1 : 0);
      camPos = [lerp(0.9, -0.5, p), lerp(3.2, 3.55, p), lerp(9.8, 7.4, p)];
      camLook = [-1.1, 3.6, -3.2];
      scene.background.copy(bgRoom);
      scene.fog.color.set('#1d1626'); scene.fog.near = 12; scene.fog.far = 28;
      hemi.intensity = 0.5; moonLight.intensity = 0.8;
      neonLight.intensity = 0; cyanLight.intensity = 2.5;
      warmLight.intensity = 9 + Math.sin(t * 6) * 0.7;
      warmLight.position.set(4.6, 2.4, -1.4);
      const fr = setD.userData.frame;
      fr.position.x = -1.5 + Math.sin(f * 2.4) * 0.012 * knock;
      fr.rotation.z = Math.sin(f * 2.4) * 0.004 * knock;
    } else {
      // pagi: tracking mengikuti bayangan yang kini "menjadi" sila
      const p = seg(f, BEATS.pagi, BEATS.end);
      const dawn = seg(f, BEATS.pagi, BEATS.pagi + 130);
      camPos = [lerp(-1.4, 0.9, p), lerp(2.6, 3.1, p), lerp(9.8, 8.6, p)];
      camLook = [lerp(-0.3, 0.4, p), 2.2, -3.5];
      tmpColor.copy(bgNight).lerp(bgMorning, dawn);
      scene.background.copy(tmpColor);
      scene.fog.color.copy(tmpColor); scene.fog.near = 13; scene.fog.far = 38;
      hemi.intensity = lerp(0.7, 1.35, dawn);
      hemi.color.set('#8fa3e8').lerp(new THREE.Color('#fff3d6'), dawn);
      moonLight.intensity = lerp(1.2, 2.3, dawn);
      moonLight.color.set('#cdd8ff').lerp(new THREE.Color('#ffe6b0'), dawn);
      neonLight.intensity = 0; cyanLight.intensity = 0;
      warmLight.intensity = dawn * 8; warmLight.position.set(-3, 5, 2);
    }

    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(camLook[0], camLook[1], camLook[2]);
    renderer.render(scene, camera);
  }

  return {renderFrame};
}
