// "Kenapa Bakso Enak?" — 45 dtk, 1350 frame.
// Stylized 3D environment + 2D editorial character (sila, bukan anime):
// warung bakso bervolume nyata (gerobak kayu berurat + etalase kaca, panci
// logam mengepul, terpal kain, meja/kursi plastik, lampu gantung, spanduk,
// gedung fasad jendela, kabel/tiang, pohon foreground), material beda per
// jenis (kayu/kaca/logam/kain/beton/plastik), FG/MG/BG, sore->malam hangat,
// uap/daun/lampu bergerak relevan, bangunan diam. Sila plane DI DALAM scene
// 3D: jalan, duduk, tiup kuah, angkat mie, suapan, nambah. Murni fungsi frame.
import * as THREE from './lib/three.module.js';
import * as P from './lib/paint.js';
import { clamp, lerp, ramp, idle, blinkAt } from './lib/motion.js';

const W = 1080, H = 1920;
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f, a, b) => smoother(ramp(f, a, b));
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));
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
  scene.background = new THREE.Color('#5b4370'); // senja
  scene.fog = new THREE.Fog('#4a3860', 15, 42);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.08, 140);

  const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 235, 235, 235, 255]);
    const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sph = (r, s = 18) => new THREE.SphereGeometry(r, s, Math.max(10, s * 0.7 | 0));

  // ---------- texture prosedural per material ----------
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
    return t;
  };
  const woodTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(11); g.fillStyle = '#9a6636'; g.fillRect(0, 0, 512, 512);
    for (let p = 0; p < 4; p++) {
      g.fillStyle = ['#a26d3a', '#93602f', '#ab753f', '#8d5a2c'][p];
      g.fillRect(0, p * 128, 512, 128);
      for (let i = 0; i < 46; i++) { // urat kayu
        g.strokeStyle = `rgba(${70 + rnd() * 40},${40 + rnd() * 26},16,${0.25 + rnd() * 0.4})`;
        g.lineWidth = 1 + rnd() * 2.4; g.beginPath();
        const y = p * 128 + rnd() * 128;
        g.moveTo(0, y);
        g.bezierCurveTo(150, y + (rnd() - 0.5) * 14, 340, y + (rnd() - 0.5) * 14, 512, y + (rnd() - 0.5) * 8);
        g.stroke();
      }
      g.fillStyle = 'rgba(50,28,10,0.8)'; g.fillRect(0, p * 128, 512, 4);
    }
  }, 1, 1);
  const concreteTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(23); g.fillStyle = '#8d8578'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${90 + rnd() * 90},${84 + rnd() * 80},${70 + rnd() * 66},${0.16 + rnd() * 0.3})`;
      g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 5);
    }
    g.strokeStyle = 'rgba(60,54,46,0.55)'; g.lineWidth = 5;
    g.strokeRect(2, 2, 508, 508); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
  }, 6, 4);
  const asphaltTex = canvasTex(512, 256, (g) => {
    const rnd = P.rng(37); g.fillStyle = '#3d4149'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = `rgba(${120 + rnd() * 80},${124 + rnd() * 80},${132 + rnd() * 80},${0.12 + rnd() * 0.25})`;
      g.fillRect(rnd() * 512, rnd() * 256, 2, 2);
    }
  }, 8, 2);
  const fabricTex = canvasTex(512, 256, (g) => { // terpal garis oranye-krem
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = (x / 64) % 2 ? '#e8ddc4' : '#d96c2c'; g.fillRect(x, 0, 64, 256);
      g.fillStyle = 'rgba(90,50,20,0.18)'; g.fillRect(x, 0, 5, 256);
    }
    const rnd = P.rng(41);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(120,90,60,${rnd() * 0.14})`;
      g.fillRect(rnd() * 512, rnd() * 256, 3, 2);
    }
  }, 3, 1);
  const facadeTex = (seed, base) => canvasTex(512, 512, (g) => {
    const rnd = P.rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(60,50,60,${rnd() * 0.12})`;
      g.fillRect(rnd() * 512, rnd() * 512, 3, 3);
    }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const x = 38 + c * 122, y = 34 + r * 98;
      g.fillStyle = '#4a3f4d'; g.fillRect(x - 6, y - 6, 84, 74); // kusen
      g.fillStyle = rnd() > 0.42 ? '#ffd98a' : '#5d7488'; // jendela menyala / kaca senja
      g.fillRect(x, y, 72, 62);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 6, y + 5, 22, 52);
      g.fillStyle = '#4a3f4d'; g.fillRect(x + 33, y, 6, 62);
      g.fillRect(x - 10, y + 68, 92, 8); // ambang
    }
  });

  // material per jenis (PBR: roughness/metalness beda)
  const MAT = {
    wood: std({ map: woodTex, roughness: 0.82, metalness: 0.0 }),
    woodDark: std({ map: woodTex, color: '#9a7a5c', roughness: 0.88 }),
    concrete: std({ map: concreteTex, roughness: 0.95 }),
    asphalt: std({ map: asphaltTex, roughness: 0.97 }),
    fabric: std({ map: fabricTex, roughness: 0.92, side: THREE.DoubleSide }),
    metal: std({ color: '#c8ccd2', roughness: 0.32, metalness: 0.88 }),
    metalDark: std({ color: '#6d7278', roughness: 0.45, metalness: 0.8 }),
    glass: std({ color: '#bfe0ea', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.30 }),
    plasticRed: std({ color: '#c73e2e', roughness: 0.42 }),
    plasticBlue: std({ color: '#2e6fc7', roughness: 0.42 }),
    plasticGreen: std({ color: '#2e9e5b', roughness: 0.42 }),
    ceramic: std({ color: '#f6f1e6', roughness: 0.22 }),
    broth: std({ color: '#c98a3d', roughness: 0.18, metalness: 0.05 }),
    bakso: std({ color: '#8a5a44', roughness: 0.55 }),
    noodle: std({ color: '#f2d38a', roughness: 0.6 }),
    leaf: toon({ color: '#3f7d38' }),
    leaf2: toon({ color: '#4f9440' }),
    trunk: std({ map: woodTex, color: '#7a5c40', roughness: 0.95 }),
  };

  // ---------- pencahayaan senja -> malam hangat ----------
  const hemi = new THREE.HemisphereLight('#8d7bb8', '#4a3a30', 1.05); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ff9a5c', 1.7);
  sun.position.set(-9, 4.5, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -4 });
  scene.add(sun); scene.add(sun.target);
  const lampLight = new THREE.PointLight('#ffb36b', 26, 11, 1.7);
  lampLight.position.set(-0.4, 2.75, -1.5); scene.add(lampLight);
  const tableLight = new THREE.PointLight('#ffc98a', 10, 6, 1.8);
  tableLight.position.set(1.05, 2.2, -0.5); scene.add(tableLight);
  const sunBall = add(sph(1.35, 24), new THREE.MeshBasicMaterial({ color: '#ffb37a' }), -10.5, 3.4, -30);
  sunBall.castShadow = false;
  // bulan + bintang malam (muncul perlahan)
  const moon = add(sph(0.85, 24), new THREE.MeshBasicMaterial({ color: '#f4ecd8', transparent: true, opacity: 0 }), 8.5, 8.6, -30);
  moon.castShadow = false;
  const starMat = new THREE.MeshBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0 });
  const starRng = P.rng(71);
  for (let i = 0; i < 70; i++) {
    const s = add(sph(0.045 + starRng() * 0.05, 6), starMat,
      -16 + starRng() * 32, 5.5 + starRng() * 8, -29 - starRng() * 4);
    s.castShadow = false;
  }

  // ---------- tanah: lantai warung beton, trotoar, jalan aspal ----------
  const floor = add(box(30, 0.12, 9), MAT.concrete, 0, -0.06, -3.4); floor.castShadow = false;
  const walk = add(box(30, 0.2, 1.7), MAT.concrete, 0, 0.0, 1.75); walk.castShadow = false;
  const road = add(box(34, 0.1, 4.4), MAT.asphalt, 0, -0.07, 4.9); road.castShadow = false;
  for (let i = 0; i < 15; i++) {
    const dash = add(box(1.25, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: '#e8d98a' }), -14 + i * 2, 0.0, 4.9);
    dash.castShadow = false;
  }
  // garis tepi trotoar hitam-putih
  for (let i = 0; i < 22; i++) {
    const curb = add(box(0.62, 0.22, 0.24), toon({ color: i % 2 ? '#e8e2d4' : '#33363d' }), -6.8 + i * 0.64, 0.02, 2.68);
    curb.castShadow = false;
  }

  // ---------- gedung background: fasad jendela, atap, balkon ----------
  const buildings = [
    [-7.6, -11.5, 4.6, 6.4, '#8a6f72', 101], [-2.6, -12.5, 5.2, 7.6, '#77687e', 103],
    [2.8, -12, 4.8, 6.0, '#8d7a68', 107], [7.8, -11.5, 4.4, 7.0, '#6d6478', 109],
    [-11.5, -10, 4.2, 5.0, '#7d6a66', 113], [12, -10.5, 4.6, 5.6, '#756a72', 127],
  ];
  buildings.forEach(([x, z, w, h, base, seed]) => {
    const b = add(box(w, h, 3.4), std({ map: facadeTex(seed, base), roughness: 0.92 }), x, h / 2, z);
    b.castShadow = false;
    const roof = add(box(w + 0.5, 0.28, 3.9), toon({ color: '#4c3f46' }), x, h + 0.14, z);
    roof.castShadow = false;
    // balkon + AC unit detail fasad
    add(box(1.5, 0.1, 0.55), MAT.concrete, x - w / 4, h * 0.55, z + 1.95).castShadow = false;
    add(box(0.62, 0.5, 0.4), MAT.metalDark, x + w / 4, h * 0.72, z + 1.85).castShadow = false;
  });
  // ruko samping warung (volume + pintu + jendela + atap miring)
  const shop = new THREE.Group(); shop.position.set(4.9, 0, -4.6); scene.add(shop);
  add(box(3.4, 3.1, 3), std({ map: facadeTex(131, '#96755e'), roughness: 0.9 }), 0, 1.55, 0, shop);
  const shopRoof = add(box(3.9, 0.16, 3.5), toon({ color: '#7a3b2a' }), 0, 3.35, 0, shop);
  shopRoof.rotation.z = 0.10;
  add(box(0.95, 2.05, 0.1), MAT.woodDark, -0.8, 1.03, 1.53, shop); // pintu kayu
  add(sph(0.05, 10), MAT.metal, -0.42, 1.03, 1.6, shop);
  add(box(1.15, 1.05, 0.08), MAT.glass, 0.75, 1.75, 1.53, shop).castShadow = false;

  // ---------- pohon foreground + tiang listrik & kabel ----------
  const tree = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const trunk = add(cyl(0.09 * s, 0.16 * s, 2.1 * s, 9), MAT.trunk, 0, 1.05 * s, 0, g);
    trunk.rotation.z = 0.05;
    const crowns = [];
    [[0, 2.75, 0, 1.05], [0.62, 2.3, 0.18, 0.74], [-0.6, 2.42, -0.14, 0.68], [0.1, 3.25, -0.2, 0.72]]
      .forEach(([cx, cy, cz, r], i) => {
        const c = add(sph(r * s, 18), i % 2 ? MAT.leaf2 : MAT.leaf, cx * s, cy * s, cz * s, g);
        c.scale.y = 0.86; crowns.push(c);
      });
    return { g, crowns };
  };
  const fgTree = tree(3.45, 1.9, 1.12); // foreground occlusion kanan
  const bgTree = tree(-5.4, -4.4, 1.3);
  tree(6.4, -3.2, 1.05);
  const pole = new THREE.Group(); pole.position.set(-3.65, 0, 1.15); scene.add(pole);
  add(cyl(0.07, 0.09, 5.4, 9), MAT.trunk, 0, 2.7, 0, pole);
  add(box(1.5, 0.09, 0.09), MAT.woodDark, 0, 5.05, 0, pole);
  add(box(1.1, 0.09, 0.09), MAT.woodDark, 0, 4.62, 0, pole);
  // kabel melengkung (TubeGeometry kurva catenary aproksimasi)
  const cable = (a, b, sag) => {
    const mid = new THREE.Vector3((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 6),
      new THREE.MeshBasicMaterial({ color: '#1c1a22' }));
    m.castShadow = false; scene.add(m); return m;
  };
  cable(new THREE.Vector3(-3.65, 5.05, 1.15), new THREE.Vector3(4.9, 4.4, -3.2), 0.85);
  cable(new THREE.Vector3(-3.65, 4.62, 1.15), new THREE.Vector3(-2.6, 5.6, -10.6), 0.7);
  cable(new THREE.Vector3(-3.65, 5.05, 1.15), new THREE.Vector3(-11, 4.8, 0.4), 0.6);

  // ---------- tenda terpal kain + tiang ----------
  const canopy = new THREE.Group(); scene.add(canopy);
  const tarp = add(box(6.6, 0.07, 4.9), MAT.fabric, -0.35, 3.18, -1.75, canopy);
  tarp.rotation.x = 0.10; tarp.castShadow = true;
  // tepi terpal bergelombang (rumbai kain)
  for (let i = 0; i < 13; i++) {
    const flap = add(box(0.5, 0.34, 0.04), MAT.fabric, -3.55 + i * 0.53, 2.86, 0.66, canopy);
    flap.rotation.x = 0.16 + Math.sin(i * 1.7) * 0.05;
  }
  [[-3.55, 0.55], [2.85, 0.55], [-3.55, -3.95], [2.85, -3.95]].forEach(([x, z]) => {
    add(cyl(0.045, 0.045, 3.15, 9), MAT.metalDark, x, 1.57, z, canopy);
  });

  // lampu gantung berderet (bohlam hangat, ayun halus)
  const bulbs = [];
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd9a0' });
  const stringLamp = (a, b, n, sag) => {
    const mid = new THREE.Vector3((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.016, 6),
      new THREE.MeshBasicMaterial({ color: '#241f2c' }));
    wire.castShadow = false; scene.add(wire);
    for (let i = 1; i < n; i++) {
      const p = curve.getPoint(i / n);
      const g = new THREE.Group(); g.position.copy(p); scene.add(g);
      add(cyl(0.014, 0.014, 0.22, 6), MAT.metalDark, 0, -0.11, 0, g).castShadow = false;
      const bulb = add(sph(0.085, 14), bulbMat, 0, -0.30, 0, g); bulb.castShadow = false;
      const glow = new THREE.Mesh(sph(0.21, 14),
        new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0.20, depthWrite: false }));
      glow.position.y = -0.30; glow.castShadow = false; g.add(glow);
      bulbs.push({ g, ph: i * 1.37 + a.x });
    }
  };
  stringLamp(new THREE.Vector3(-3.55, 3.02, 0.55), new THREE.Vector3(2.85, 3.02, 0.55), 9, 0.34);
  stringLamp(new THREE.Vector3(-3.55, 3.02, -1.7), new THREE.Vector3(2.85, 3.02, -1.7), 8, 0.30);

  // ---------- gerobak bakso: kayu berurat, etalase kaca, roda, spanduk ----------
  const cart = new THREE.Group(); cart.position.set(-1.15, 0, -2.35); scene.add(cart);
  add(box(2.3, 0.95, 1.05), MAT.wood, 0, 0.62, 0, cart);                 // badan gerobak
  add(box(2.44, 0.09, 1.18), MAT.woodDark, 0, 1.14, 0, cart);            // meja counter
  add(box(2.3, 0.12, 1.05), MAT.woodDark, 0, 0.16, 0, cart);
  // kaki + roda gerobak (diam, gerobak parkir)
  [[-1.0, 0.42], [1.0, 0.42]].forEach(([x, z]) => add(box(0.09, 0.34, 0.09), MAT.woodDark, x, 0.17, z, cart));
  [-0.72, 0.72].forEach((x) => {
    const wheel = add(new THREE.TorusGeometry(0.30, 0.055, 10, 26), MAT.metalDark, x, 0.32, -0.30, cart);
    for (let i = 0; i < 4; i++) {
      const spoke = add(box(0.045, 0.56, 0.045), MAT.metalDark, x, 0.32, -0.30, cart);
      spoke.rotation.z = i * Math.PI / 4;
    }
    add(cyl(0.07, 0.07, 0.1, 10), MAT.metal, x, 0.32, -0.30, cart).rotation.x = Math.PI / 2;
  });
  // etalase kaca kiri: rangka kayu + kaca + bakso & mie di dalam
  const etalase = new THREE.Group(); etalase.position.set(-0.62, 1.18, 0); cart.add(etalase);
  [[-0.52, -0.42], [0.52, -0.42], [-0.52, 0.42], [0.52, 0.42]].forEach(([x, z]) =>
    add(box(0.07, 0.92, 0.07), MAT.woodDark, x, 0.46, z, etalase));
  add(box(1.16, 0.08, 0.96), MAT.wood, 0, 0.95, 0, etalase);             // atap etalase
  add(box(1.1, 0.05, 0.9), MAT.woodDark, 0, 0.03, 0, etalase);
  const glassF = add(box(1.04, 0.86, 0.03), MAT.glass, 0, 0.48, 0.44, etalase); glassF.castShadow = false;
  const glassL = add(box(0.03, 0.86, 0.84), MAT.glass, -0.53, 0.48, 0, etalase); glassL.castShadow = false;
  const glassR = add(box(0.03, 0.86, 0.84), MAT.glass, 0.53, 0.48, 0, etalase); glassR.castShadow = false;
  // tumpukan bakso di etalase (piramida) + gulungan mie
  const baksoRng = P.rng(139);
  for (let layer = 0; layer < 3; layer++) {
    const n = 4 - layer;
    for (let i = 0; i < n; i++) for (let j = 0; j < Math.max(1, n - 1); j++) {
      const b = add(sph(0.105, 14), MAT.bakso,
        -0.34 + i * 0.22 + layer * 0.1, 0.16 + layer * 0.17, -0.18 + j * 0.24, etalase);
      b.scale.y = 0.92;
    }
  }
  for (let i = 0; i < 3; i++) {
    const mie = add(new THREE.TorusGeometry(0.13, 0.055, 8, 20), MAT.noodle, 0.34, 0.14 + i * 0.1, 0.22, etalase);
    mie.rotation.x = Math.PI / 2;
  }
  // panci kaldu logam besar di kanan gerobak + kompor + tabung gas
  const potPos = new THREE.Vector3(-0.28, 1.62, -2.35);
  const pot = new THREE.Group(); pot.position.set(0.62, 1.18, 0); cart.add(pot);
  add(cyl(0.40, 0.36, 0.52, 26), MAT.metal, 0, 0.30, 0, pot);
  add(new THREE.TorusGeometry(0.40, 0.035, 10, 30), MAT.metalDark, 0, 0.57, 0, pot).rotation.x = Math.PI / 2;
  const brothTop = add(cyl(0.375, 0.375, 0.04, 26), MAT.broth, 0, 0.55, 0, pot);
  brothTop.castShadow = false;
  // bakso & daun bawang mengapung di kaldu
  for (let i = 0; i < 6; i++) {
    const a = baksoRng() * Math.PI * 2, r = baksoRng() * 0.24;
    add(sph(0.085, 13), MAT.bakso, Math.cos(a) * r, 0.57, Math.sin(a) * r, pot).scale.y = 0.75;
  }
  [-0.44, 0.44].forEach((x) => {
    const handle = add(new THREE.TorusGeometry(0.09, 0.022, 8, 16), MAT.metalDark, x, 0.44, 0, pot);
    handle.rotation.y = Math.PI / 2;
  });
  add(cyl(0.30, 0.34, 0.16, 18), MAT.metalDark, 0, 0.02, 0, pot);       // kompor
  const flameRing = add(new THREE.TorusGeometry(0.20, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#5aa7e8', transparent: true, opacity: 0.85 }), 0, 0.10, 0, pot);
  flameRing.rotation.x = Math.PI / 2; flameRing.castShadow = false;
  const gas = add(cyl(0.17, 0.17, 0.46, 16), std({ color: '#3f9e4d', roughness: 0.4, metalness: 0.4 }), 1.42, 0.23, 0.25, cart);
  add(cyl(0.06, 0.08, 0.1, 10), MAT.metalDark, 1.42, 0.51, 0.25, cart);
  // mangkuk bertumpuk + botol sambal/kecap di counter
  for (let i = 0; i < 5; i++) {
    const bowlStack = add(cyl(0.17 - i * 0.004, 0.10, 0.085, 20), MAT.ceramic, 0.08, 1.23 + i * 0.062, 0.38, cart);
    bowlStack.castShadow = false;
  }
  const bottle = (parent, x, y, z, color, cap) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    add(cyl(0.045, 0.052, 0.24, 12), std({ color, roughness: 0.25 }), 0, 0.12, 0, g);
    add(cyl(0.02, 0.045, 0.07, 12), std({ color, roughness: 0.25 }), 0, 0.275, 0, g);
    add(cyl(0.024, 0.024, 0.045, 10), std({ color: cap, roughness: 0.5 }), 0, 0.33, 0, g);
    return g;
  };
  bottle(cart, -0.05, 1.18, -0.42, '#c62f24', '#f2c14e');
  bottle(cart, 0.10, 1.18, -0.42, '#3a2415', '#c62f24');
  bottle(cart, 0.25, 1.18, -0.42, '#e8762c', '#2e6fc7');
  // spanduk depan gerobak
  const mkCanvasPlane = (w, h, cw, ch) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
    mesh.castShadow = false; scene.add(mesh);
    return { canvas: c, tex, mesh };
  };
  const banner = mkCanvasPlane(2.26, 0.62, 1024, 280);
  banner.mesh.position.set(-1.15, 0.68, -1.80);
  (() => {
    const g = banner.canvas.getContext('2d');
    g.beginPath(); g.roundRect(8, 8, 1008, 264, 36);
    g.fillStyle = '#fff6e0'; g.fill(); g.strokeStyle = '#c62f24'; g.lineWidth = 12; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c62f24'; g.font = '900 104px system-ui, sans-serif';
    g.fillText('BAKSO SAPI', 512, 104);
    g.fillStyle = '#7a3b12'; g.font = '800 58px system-ui, sans-serif';
    g.fillText('• MIE AYAM • ES TEH •', 512, 208);
    // ikon mangkuk generik
    [118, 906].forEach((x) => {
      g.beginPath(); g.arc(x, 128, 62, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath();
      g.fillStyle = '#2e6fc7'; g.fill(); g.strokeStyle = '#274b63'; g.lineWidth = 7; g.stroke();
      g.beginPath(); g.ellipse(x, 128, 62, 15, 0, 0, 7); g.fillStyle = '#c98a3d'; g.fill();
      g.beginPath(); g.arc(x - 20, 120, 16, 0, 7); g.arc(x + 22, 118, 14, 0, 7);
      g.fillStyle = '#8a5a44'; g.fill();
    });
    banner.tex.needsUpdate = true;
  })();
  // papan menu gantung di tiang tenda
  const menu = mkCanvasPlane(0.78, 0.98, 512, 640);
  menu.mesh.position.set(2.52, 1.95, 0.5); menu.mesh.rotation.y = -0.22;
  (() => {
    const g = menu.canvas.getContext('2d');
    g.beginPath(); g.roundRect(10, 10, 492, 620, 30);
    g.fillStyle = '#2e2a33'; g.fill(); g.strokeStyle = '#9a6636'; g.lineWidth = 14; g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#ffd98a'; g.font = '900 64px system-ui, sans-serif';
    g.fillText('MENU', 256, 104);
    g.font = '700 47px system-ui, sans-serif'; g.fillStyle = '#fff6e0';
    ['Bakso Biasa', 'Bakso Urat', 'Bakso Telur', 'Mie Ayam', 'Es Teh'].forEach((s, i) =>
      g.fillText(s, 256, 205 + i * 82));
    menu.tex.needsUpdate = true;
  })();

  // ---------- meja + kursi plastik + properti meja ----------
  const tableSet = (x, z, chairMat) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(box(1.15, 0.07, 0.85), MAT.wood, 0, 0.74, 0, g);                 // meja kayu
    [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.35], [0.5, 0.35]].forEach(([lx, lz]) =>
      add(box(0.07, 0.72, 0.07), MAT.woodDark, lx, 0.36, lz, g));
    // kursi plastik belakang (sandaran berlubang aproksimasi)
    const chair = new THREE.Group(); chair.position.set(0, 0, -0.72); g.add(chair);
    add(box(0.52, 0.06, 0.48), chairMat, 0, 0.46, 0, chair);
    [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]].forEach(([lx, lz]) =>
      add(box(0.06, 0.46, 0.06), chairMat, lx, 0.23, lz, chair));
    for (let i = 0; i < 3; i++)
      add(box(0.52, 0.11, 0.05), chairMat, 0, 0.68 + i * 0.2, -0.24 - i * 0.03, chair);
    // bangku plastik depan
    const stool = new THREE.Group(); stool.position.set(0.28, 0, 0.68); g.add(stool);
    add(cyl(0.21, 0.18, 0.06, 16), chairMat, 0, 0.45, 0, stool);
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) =>
      add(box(0.055, 0.45, 0.055), chairMat, lx, 0.225, lz, stool));
    return g;
  };
  const silaTable = tableSet(1.05, -0.55, MAT.plasticRed);
  const custTable = tableSet(-2.05, 0.15, MAT.plasticBlue);
  tableSet(2.55, -2.5, MAT.plasticGreen);
  // botol + gelas es teh + tisu di meja sila
  bottle(scene, 0.62, 0.78, -0.82, '#c62f24', '#f2c14e');
  bottle(scene, 0.76, 0.78, -0.86, '#3a2415', '#c62f24');
  const teaGlass = new THREE.Group(); teaGlass.position.set(1.52, 0.78, -0.78); scene.add(teaGlass);
  add(cyl(0.075, 0.06, 0.2, 16), MAT.glass, 0, 0.1, 0, teaGlass).castShadow = false;
  add(cyl(0.068, 0.055, 0.16, 16), std({ color: '#b45a1e', roughness: 0.15, transparent: true, opacity: 0.9 }), 0, 0.085, 0, teaGlass);
  const straw = add(cyl(0.011, 0.011, 0.3, 8), MAT.plasticRed, 0.03, 0.26, 0, teaGlass);
  straw.rotation.z = -0.28;
  add(box(0.2, 0.09, 0.12), MAT.plasticBlue, 1.48, 0.83, -0.28);        // kotak tisu
  add(box(0.13, 0.1, 0.02), MAT.ceramic, 1.48, 0.92, -0.28).rotation.z = 0.15;
  // keranjang kerupuk di meja pelanggan
  add(cyl(0.19, 0.15, 0.16, 14), std({ color: '#c9973f', roughness: 0.8 }), -2.3, 0.86, 0.05);
  for (let i = 0; i < 4; i++) {
    const k = add(sph(0.09, 10), std({ color: '#f2e2bc', roughness: 0.7 }), -2.38 + (i % 2) * 0.16, 0.97, -0.02 + (i >> 1) * 0.14);
    k.scale.y = 0.45;
  }
  // ember + krat botol samping gerobak
  add(cyl(0.24, 0.19, 0.38, 16), MAT.plasticBlue, -2.75, 0.19, -1.6);
  add(box(0.55, 0.3, 0.4), MAT.plasticRed, 0.35, 0.15, -2.9);
  for (let i = 0; i < 6; i++)
    bottle(scene, 0.18 + (i % 3) * 0.17, 0.3, -2.99 + (i >> 1) * 0.18, '#7a4a22', '#c62f24');

  // ---------- mangkuk hero sila: lathe + kuah + bakso + mie + taburan ----------
  const bowlProfile = [];
  [[0.001, 0], [0.13, 0], [0.15, 0.03], [0.20, 0.10], [0.27, 0.20], [0.305, 0.27], [0.31, 0.30]]
    .forEach(([x, y]) => bowlProfile.push(new THREE.Vector2(x, y)));
  const heroBowl = new THREE.Group(); heroBowl.position.set(1.05, 0.78, -0.48); scene.add(heroBowl);
  const bowlMesh = add(new THREE.LatheGeometry(bowlProfile, 30),
    std({ color: '#f6f1e6', roughness: 0.2, side: THREE.DoubleSide }), 0, 0, 0, heroBowl);
  const bowlStripe = add(new THREE.TorusGeometry(0.302, 0.016, 8, 36), MAT.plasticBlue, 0, 0.255, 0, heroBowl);
  bowlStripe.rotation.x = Math.PI / 2;
  const heroBroth = add(cyl(0.275, 0.275, 0.035, 28), MAT.broth, 0, 0.245, 0, heroBowl);
  heroBroth.castShadow = false;
  const heroBakso = [];
  [[-0.13, 0.05], [0.12, 0.09], [0.02, -0.13], [-0.05, 0.16], [0.17, -0.06]].forEach(([x, z], i) => {
    const b = add(sph(0.076, 16), MAT.bakso, x, 0.28, z, heroBowl);
    b.scale.y = 0.88; heroBakso.push(b);
  });
  // gulungan mie di permukaan
  for (let i = 0; i < 4; i++) {
    const m = add(new THREE.TorusGeometry(0.085 - i * 0.012, 0.02, 7, 22), MAT.noodle,
      -0.1 + i * 0.07, 0.265 + i * 0.008, 0.1 - i * 0.045, heroBowl);
    m.rotation.x = Math.PI / 2 + (i - 1.5) * 0.16; m.castShadow = false;
  }
  // taburan: bawang goreng (keping cokelat), seledri (hijau), sambal (gumpalan merah)
  const tabur = { bawang: [], seledri: [], sambal: null, jeruk: null };
  const tabRng = P.rng(149);
  for (let i = 0; i < 26; i++) {
    const a = tabRng() * Math.PI * 2, r = tabRng() * 0.2;
    const b = add(box(0.035, 0.012, 0.02), std({ color: '#a8662a', roughness: 0.7 }),
      Math.cos(a) * r, 0.272, Math.sin(a) * r, heroBowl);
    b.rotation.y = tabRng() * 3; b.castShadow = false; tabur.bawang.push(b);
  }
  for (let i = 0; i < 20; i++) {
    const a = tabRng() * Math.PI * 2, r = tabRng() * 0.21;
    const s = add(box(0.03, 0.014, 0.016), std({ color: '#3f9e4d', roughness: 0.6 }),
      Math.cos(a) * r, 0.274, Math.sin(a) * r, heroBowl);
    s.rotation.y = tabRng() * 3; s.castShadow = false; tabur.seledri.push(s);
  }
  tabur.sambal = add(sph(0.075, 14), std({ color: '#c62f24', roughness: 0.35 }), 0.13, 0.275, -0.12, heroBowl);
  tabur.sambal.scale.y = 0.55;
  // bakso memantul (ECU kenyal) + sendok hero + mie terangkat
  const bounceBakso = add(sph(0.085, 18), MAT.bakso, 1.05, 1.3, -0.48);
  const spoon = new THREE.Group(); scene.add(spoon);
  const spoonBowl = add(sph(0.085, 16), MAT.metal, 0, 0, 0, spoon);
  spoonBowl.scale.set(1, 0.32, 1.35);
  const spoonHandle = add(box(0.045, 0.018, 0.26), MAT.metal, 0, 0.012, 0.20, spoon);
  spoonHandle.rotation.x = 0.1;
  const noodleStrands = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(cyl(0.008, 0.008, 1, 6), MAT.noodle);
    s.castShadow = false; scene.add(s); noodleStrands.push(s);
  }
  const strandBetween = (mesh, a, b) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(0.001, dir.length());
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };
  // jeruk nipis peras (S4)
  const jeruk = new THREE.Group(); scene.add(jeruk);
  add(sph(0.075, 16), std({ color: '#7ac74f', roughness: 0.45 }), 0, 0, 0, jeruk).scale.y = 0.72;
  add(cyl(0.058, 0.058, 0.02, 16), std({ color: '#dff2b8', roughness: 0.5 }), 0, -0.045, 0, jeruk);
  jeruk.visible = false;
  // mangkuk kedua untuk nambah (ending)
  const bowl2 = new THREE.Group(); bowl2.position.set(0.55, 0.78, -0.30); scene.add(bowl2);
  add(new THREE.LatheGeometry(bowlProfile, 30),
    std({ color: '#f6f1e6', roughness: 0.2, side: THREE.DoubleSide }), 0, 0, 0, bowl2);
  add(cyl(0.275, 0.275, 0.035, 28), MAT.broth, 0, 0.245, 0, bowl2).castShadow = false;
  [[-0.1, 0.06], [0.11, -0.04], [0.0, 0.14]].forEach(([x, z]) =>
    add(sph(0.088, 16), MAT.bakso, x, 0.285, z, bowl2).scale.y = 0.88);
  bowl2.visible = false;
  // mangkuk pelanggan di meja lain
  [[-2.22, 0.22], [-1.88, 0.02], [2.55, -2.5]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0.78, z); g.scale.setScalar(0.82); scene.add(g);
    add(new THREE.LatheGeometry(bowlProfile, 24),
      std({ color: '#f6f1e6', roughness: 0.2, side: THREE.DoubleSide }), 0, 0, 0, g);
    add(cyl(0.275, 0.275, 0.035, 24), MAT.broth, 0, 0.245, 0, g).castShadow = false;
    add(sph(0.088, 14), MAT.bakso, -0.08, 0.285, 0.05, g).scale.y = 0.88;
    add(sph(0.088, 14), MAT.bakso, 0.1, 0.285, -0.06, g).scale.y = 0.88;
  });

  // ---------- uap naik (panci + mangkuk), aroma, percik taburan, tuang kuah ----------
  const steamMat = () => new THREE.MeshBasicMaterial({ color: '#fff4e2', transparent: true, opacity: 0.3, depthWrite: false });
  const steams = [];
  const steamRng = P.rng(157);
  const mkSteam = (origin, n, spread, rise, size) => {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(sph(0.16, 12), steamMat());
      m.castShadow = false; scene.add(m);
      steams.push({ m, origin, dx: (steamRng() - 0.5) * spread, dz: (steamRng() - 0.5) * spread,
        ph: steamRng(), sp: 0.55 + steamRng() * 0.7, rise, size: size * (0.7 + steamRng() * 0.7) });
    }
  };
  mkSteam(new THREE.Vector3(potPos.x, 1.82, potPos.z), 16, 0.5, 1.5, 1.15);
  mkSteam(new THREE.Vector3(1.05, 1.10, -0.48), 12, 0.34, 0.95, 0.72);
  mkSteam(new THREE.Vector3(-2.05, 1.06, 0.12), 7, 0.3, 0.8, 0.6);
  // partikel tuang kuah parabola sendok sayur -> mangkuk counter
  const pourMat = new THREE.MeshBasicMaterial({ color: '#e0a24e', transparent: true, opacity: 0.9, depthWrite: false });
  const pours = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(sph(0.028, 8), pourMat);
    m.castShadow = false; scene.add(m);
    pours.push({ m, ph: i / 26, dx: (steamRng() - 0.5) * 0.09, dz: (steamRng() - 0.5) * 0.09 });
  }
  // percik bawang/seledri jatuh ke mangkuk (S4)
  const sprinkles = [];
  for (let i = 0; i < 34; i++) {
    const green = i >= 18;
    const m = new THREE.Mesh(box(0.034, 0.014, 0.02),
      std({ color: green ? '#3f9e4d' : '#a8662a', roughness: 0.7 }));
    m.castShadow = false; scene.add(m);
    sprinkles.push({ m, green, ph: steamRng(), dx: (steamRng() - 0.5) * 0.4, dz: (steamRng() - 0.5) * 0.4,
      rot: steamRng() * 6 });
  }
  // tetes jeruk
  const drops = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(sph(0.02, 8),
      new THREE.MeshBasicMaterial({ color: '#eaf7c8', transparent: true, opacity: 0.95 }));
    m.castShadow = false; scene.add(m);
    drops.push({ m, ph: i / 12, dx: (steamRng() - 0.5) * 0.16, dz: (steamRng() - 0.5) * 0.16 });
  }
  // kilau bintang rasa (ending)
  const sparkles = [];
  const sparkTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.translate(64, 64); g.fillStyle = '#ffd98a';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = i % 2 ? 16 : 58;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.MeshBasicMaterial({ map: sparkTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m);
    sparkles.push({ m, ph: steamRng(), a: steamRng() * Math.PI * 2, r: 0.45 + steamRng() * 0.55,
      y: 1.15 + steamRng() * 0.85 });
  }

  // ---------- karakter 2D editorial di dalam dunia 3D ----------
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.4, 28),
      new THREE.MeshBasicMaterial({ color: '#140e08', transparent: true, opacity: 0.45, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, w, h };
  };
  const sila = mkChar(1.06, 1.77);
  // penjual + pelanggan: desain teman sila, nama random fiktif
  const seller = mkChar(1.0, 1.68); seller.def = { name: 'Galih', skin: '#c98d64', shirt: '#e8e2d4', apron: '#2e6fc7', hair: '#241d18', seed: 41 };
  const cust1 = mkChar(0.96, 1.62); cust1.def = { name: 'Salsa', skin: '#e8b48c', shirt: '#d96c8c', hair: '#3a2415', seed: 57, beanie: '#e8762c' };
  const cust2 = mkChar(0.98, 1.66); cust2.def = { name: 'Kenzo', skin: '#a86b42', shirt: '#2b3242', hair: '#141419', seed: 67 };
  const faceCam = (mesh, amt = 1) => {
    const target = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
    mesh.rotation.y = target * amt;
  };

  // kata raksasa kinetic + kartu akhir
  const giant = mkCanvasPlane(3.1, 1.15, 1400, 520);
  function drawGiant(word, color, glow, alpha) {
    const g = giant.canvas.getContext('2d');
    g.clearRect(0, 0, 1400, 520);
    g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 330; g.font = `900 ${size}px system-ui, sans-serif`;
    while (g.measureText(word).width > 1300 && size > 60) { size -= 12; g.font = `900 ${size}px system-ui, sans-serif`; }
    g.shadowColor = glow; g.shadowBlur = 60;
    g.lineWidth = 15; g.strokeStyle = 'rgba(43,26,12,0.92)'; g.strokeText(word, 700, 260);
    g.fillStyle = color; g.fillText(word, 700, 260);
    g.shadowBlur = 0; g.globalAlpha = 1; giant.tex.needsUpdate = true;
  }
  const GIANTS = [
    { word: 'GURIH', a: 310, b: 405, color: '#ffe9bd', glow: '#e8762c', x: -0.8, y: 2.58, z: -3.1, s: 0.6 },
    { word: 'KENYAL', a: 447, b: 550, color: '#fff3d6', glow: '#d96c2c', x: 1.38, y: 1.63, z: -1.25, s: 0.25 },
    { word: 'PEDAS!', a: 624, b: 720, color: '#ffe1d6', glow: '#c62f24', x: 1.30, y: 1.63, z: -1.25, s: 0.25 },
  ];
  const card = mkCanvasPlane(2.5, 1.25, 1000, 500);
  function drawCard(alpha) {
    const g = card.canvas.getContext('2d');
    g.clearRect(0, 0, 1000, 500);
    if (alpha <= 0.01) { card.tex.needsUpdate = true; card.mesh.visible = false; return; }
    card.mesh.visible = true; g.globalAlpha = alpha;
    g.shadowColor = 'rgba(40,20,5,0.5)'; g.shadowBlur = 34; g.shadowOffsetY = 12;
    g.beginPath(); g.roundRect(40, 40, 920, 420, 54);
    g.fillStyle = '#fff6e0'; g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = '#c62f24'; g.lineWidth = 10; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#7a3b12'; g.font = '900 84px system-ui, sans-serif';
    g.fillText('Bang, nambah', 500, 178);
    g.fillStyle = '#c62f24'; g.font = '900 96px system-ui, sans-serif';
    g.fillText('satu lagi!', 500, 296);
    g.fillStyle = '#8a6a4a'; g.font = '700 48px system-ui, sans-serif';
    g.fillText('gurih • kenyal • pedas • hangat', 500, 402);
    g.globalAlpha = 1; card.tex.needsUpdate = true;
  }

  // ---------- gambar sila (kulit hijau, topi plaid mint, jersey hijau hutan) ----------
  const INK = '#12241a';
  function drawSila(f, pose) {
    const g = sila.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, 5);
    const walkPh = pose.walk || 0;
    const sit = pose.sit || 0;
    const bob = (id.bob * 60) + (walkPh ? Math.abs(Math.sin(walkPh * Math.PI * 2)) * 12 : 0)
      + Math.sin(f * 0.045) * 3 + (pose.happyBounce || 0);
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
    if (sit > 0.5) {
      // duduk: paha horizontal ke depan, betis turun, sepatu di lantai
      limb(262, 648, 226, 726, 70, '#1c1d22'); limb(226, 726, 232, 896, 62, '#1c1d22');
      limb(338, 648, 374, 726, 70, '#1c1d22'); limb(374, 726, 368, 896, 62, '#1c1d22');
      rrect(176, 892, 112, 46, 16, '#141419'); rrect(314, 892, 112, 46, 16, '#141419');
      g.fillStyle = '#f5f8f5'; g.fillRect(176, 924, 112, 13); g.fillRect(314, 924, 112, 13);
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
    const spoonT = pose.spoon ?? 0; // 0 di mangkuk, 1 di mulut
    const handAt = (side, kind) => {
      const s = side === 'L' ? -1 : 1, sx = 300 + s * 94;
      switch (kind) {
        case 'up': return [sx + s * 66, 238];                       // angkat tangan nambah
        case 'point': return [sx + s * 140, 400];
        case 'open': return [sx + s * 118, 540];
        case 'table': return [300 + s * 128, 612];                  // tangan di meja
        case 'spoon': return [lerp(452, 392, spoonT), lerp(598, 336, spoonT)]; // sendok mangkuk->mulut
        case 'blow': return [418, 372];                             // pegang sendok dekat mulut, tiup
        case 'sniff': return [300 + s * 58, 392];                   // hirup aroma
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
    arm('L', pose.L || 'hang');
    const hemSway = Math.sin(f * 0.06 + 1) * 4;
    const torsoBot = sit > 0.5 ? 678 : 648;
    g.beginPath();
    g.moveTo(214, 368); g.quadraticCurveTo(300, 338, 386, 368);
    g.quadraticCurveTo(402, 520, 394 + hemSway, torsoBot);
    g.quadraticCurveTo(300, torsoBot + 24, 206 + hemSway, torsoBot);
    g.quadraticCurveTo(198, 520, 214, 368); g.closePath();
    g.fillStyle = JERSEY; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    g.save(); g.clip();
    g.fillStyle = JERSEY_D; g.fillRect(344, 340, 70, 360);
    g.fillStyle = '#f5f8f5';
    g.fillRect(196, 452, 208, 15);
    g.fillRect(196, torsoBot - 36 + hemSway * 0.4, 208, 15);
    g.beginPath(); g.arc(252, 416, 17, 0, 7); g.fill();
    g.fillStyle = JERSEY; g.font = '900 24px system-ui'; g.textAlign = 'center';
    g.fillText('S', 252, 425);
    g.restore();
    g.beginPath(); g.moveTo(268, 356); g.quadraticCurveTo(300, 382, 332, 356);
    g.strokeStyle = '#f5f8f5'; g.lineWidth = 11; g.stroke();
    arm('R', pose.R || 'hang');
    // kepala balok hijau + ekspresi
    g.save();
    g.translate(300, 222); g.rotate((id.headTilt + (pose.headTilt || 0)) * Math.PI / 180);
    rrect(-104, -104, 208, 216, 42, SKIN, 9);
    g.save(); g.beginPath(); g.roundRect(-104, -104, 208, 216, 42); g.clip();
    g.fillStyle = SKIN_D; g.fillRect(52, -104, 56, 216);
    g.fillStyle = 'rgba(255,190,120,0.30)'; g.fillRect(-104, -104, 38, 216); // rim lampu hangat
    if (pose.expr === 'joy') { g.fillStyle = 'rgba(255,140,90,0.35)'; // pipi hangat
      g.beginPath(); g.ellipse(-62, 52, 30, 18, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(62, 52, 30, 18, 0, 0, 7); g.fill(); }
    g.restore();
    const expr = pose.expr || 'smug';
    const look = (pose.look ?? 0.7) * 13;
    const blink = expr === 'joy' ? 0 : blinkAt(f, 5);
    g.strokeStyle = '#17351c'; g.lineWidth = 13; g.lineCap = 'round';
    const browY = expr === 'curious' ? -46 : expr === 'joy' ? -38 : expr === 'calm' ? -26 : -34;
    const browT = expr === 'smug' ? 7 : expr === 'curious' ? -6 : 2;
    g.beginPath(); g.moveTo(-70, browY - browT); g.lineTo(-22, browY + browT); g.stroke();
    g.beginPath(); g.moveTo(70, browY - browT); g.lineTo(22, browY + browT); g.stroke();
    [-46, 46].forEach((dx) => {
      const ex = dx + look, ey = 2;
      if (expr === 'joy') { // mata berbinar: lengkung bahagia + bintang
        g.strokeStyle = INK; g.lineWidth = 10;
        g.beginPath(); g.arc(ex, ey + 8, 24, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
        g.fillStyle = '#ffd98a';
        g.save(); g.translate(ex + 26, ey - 26); g.rotate(f * 0.03);
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 5 : 15;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.fill(); g.restore();
      } else if (blink > 0.6) {
        g.strokeStyle = INK; g.lineWidth = 9;
        g.beginPath(); g.moveTo(ex - 24, ey); g.quadraticCurveTo(ex, ey + 9, ex + 24, ey); g.stroke();
      } else {
        const open = expr === 'curious' ? 27 : expr === 'calm' ? 21 : 17;
        g.beginPath(); g.ellipse(ex, ey, 25, open, 0, 0, 7);
        g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
        g.beginPath(); g.arc(ex + look * 0.55, ey + (expr === 'smug' ? 3 : 0), 11, 0, 7);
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
    if (expr === 'blow') { // bibir meniup
      g.beginPath(); g.ellipse(look * 0.5 + 8, 72, 11, 9, 0, 0, 7);
      g.fillStyle = '#17351c'; g.fill();
    } else if (expr === 'eat') { // mulut mengunyah
      const chew = 10 + Math.sin(f * 0.5) * 5;
      g.beginPath(); g.ellipse(look * 0.5, 72, 20, chew, 0, 0, 7);
      g.fillStyle = '#5c2e1e'; g.fill();
    } else if (expr === 'joy' || expr === 'calm' || expr === 'smile') {
      g.beginPath(); g.arc(look * 0.5, 54, expr === 'joy' ? 38 : 30, Math.PI * 0.14, Math.PI * 0.86); g.stroke();
      if (expr === 'joy') { g.beginPath(); g.arc(look * 0.5, 60, 30, Math.PI * 0.2, Math.PI * 0.8);
        g.fillStyle = '#5c2e1e'; g.fill(); }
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
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,170,90,0.20)');
    gr.addColorStop(0.55, 'rgba(255,170,90,0)');
    gr.addColorStop(1, 'rgba(50,40,80,0.16)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    sila.tex.needsUpdate = true;
  }

  // penjual / pelanggan generik 2D (bukan anime)
  function drawPerson(ch, f, act) {
    const g = ch.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const d = ch.def;
    const laugh = act === 'laugh' ? Math.abs(Math.sin(f * 0.22 + d.seed)) * 9 : 0;
    const bob = Math.sin(f * 0.05 + d.seed) * 3 + laugh;
    g.save(); g.translate(300, 970 - bob); g.translate(-300, -970);
    const limb = (x1, y1, x2, y2, w, col) => {
      g.lineCap = 'round'; g.strokeStyle = '#1c1410'; g.lineWidth = w + 12;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const sit = act === 'eat' || act === 'laugh' || act === 'chat';
    if (sit) {
      limb(262, 648, 228, 726, 68, '#33363d'); limb(228, 726, 234, 896, 60, '#33363d');
      limb(338, 648, 372, 726, 68, '#33363d'); limb(372, 726, 366, 896, 60, '#33363d');
      g.fillStyle = '#1c1d22';
      g.beginPath(); g.roundRect(180, 892, 108, 44, 15); g.fill();
      g.beginPath(); g.roundRect(314, 892, 108, 44, 15); g.fill();
    } else {
      limb(258, 620, 248, 866, 66, '#33363d'); limb(342, 620, 352, 866, 66, '#33363d');
      g.fillStyle = '#1c1d22';
      g.beginPath(); g.roundRect(196, 864, 104, 46, 15); g.fill();
      g.beginPath(); g.roundRect(300, 864, 104, 46, 15); g.fill();
    }
    // lengan per aksi
    const ladleT = act === 'ladle' ? (Math.sin(f * 0.045) * 0.5 + 0.5) : 0;
    const armPose = {
      ladle: [[196, 560], [lerp(420, 486, ladleT), lerp(500, 428, ladleT)]],
      sprinkle: [[196, 560], [452, 380 + Math.sin(f * 0.3) * 26]],
      serve: [[210, 590], [470, 520]],
      eat: [[196, 612], [lerp(440, 392, (Math.sin(f * 0.055 + d.seed) * 0.5 + 0.5)), lerp(600, 350, (Math.sin(f * 0.055 + d.seed) * 0.5 + 0.5))]],
      laugh: [[188, 470], [412, 470]],
      chat: [[196, 612], [440, 540 + Math.sin(f * 0.09 + d.seed) * 30]],
      idle: [[196, 612], [404, 612]],
    }[act] || [[196, 612], [404, 612]];
    limb(212, 410, armPose[0][0], armPose[0][1], 52, d.shirt);
    limb(388, 410, armPose[1][0], armPose[1][1], 52, d.shirt);
    [armPose[0], armPose[1]].forEach(([hx, hy]) => {
      g.beginPath(); g.arc(hx, hy, 25, 0, 7); g.fillStyle = d.skin; g.fill();
      g.strokeStyle = '#1c1410'; g.lineWidth = 7; g.stroke();
    });
    if (act === 'ladle') { // sendok sayur logam di tangan kanan
      const [hx, hy] = armPose[1];
      g.strokeStyle = '#8a9099'; g.lineWidth = 13; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 66, hy - 74); g.stroke();
      g.beginPath(); g.ellipse(hx + 78, hy - 82, 34, 20, -0.5, 0, 7);
      g.fillStyle = '#c8ccd2'; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 6; g.stroke();
      g.beginPath(); g.ellipse(hx + 78, hy - 86, 27, 14, -0.5, 0, 7);
      g.fillStyle = '#c98a3d'; g.fill();
    }
    // torso + celemek penjual
    g.beginPath();
    g.moveTo(214, 366); g.quadraticCurveTo(300, 336, 386, 366);
    g.quadraticCurveTo(400, 530, 392, 652); g.quadraticCurveTo(300, 676, 208, 652);
    g.quadraticCurveTo(200, 530, 214, 366); g.closePath();
    g.fillStyle = d.shirt; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 10; g.stroke();
    if (d.apron) {
      g.beginPath(); g.roundRect(238, 420, 124, 232, 18);
      g.fillStyle = d.apron; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 7; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.roundRect(272, 560, 56, 44, 8); g.fill();
      g.strokeStyle = d.apron; g.lineWidth = 12;
      g.beginPath(); g.moveTo(252, 420); g.lineTo(272, 356); g.stroke();
      g.beginPath(); g.moveTo(348, 420); g.lineTo(328, 356); g.stroke();
    }
    // kepala
    g.beginPath(); g.roundRect(206, 128, 188, 200, 54);
    g.fillStyle = d.skin; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 9; g.stroke();
    const blink = blinkAt(f, d.seed);
    [-42, 42].forEach((dx) => {
      if (act === 'laugh') {
        g.strokeStyle = '#1c1410'; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.arc(300 + dx, 252, 20, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else if (blink > 0.6) {
        g.strokeStyle = '#1c1410'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(300 + dx - 19, 246); g.lineTo(300 + dx + 19, 246); g.stroke();
      } else {
        g.beginPath(); g.ellipse(300 + dx, 246, 20, 23, 0, 0, 7);
        g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 6; g.stroke();
        g.beginPath(); g.arc(300 + dx + 5, 250, 9, 0, 7); g.fillStyle = '#14240f'; g.fill();
      }
    });
    g.strokeStyle = '#3a2a20'; g.lineWidth = 9; g.lineCap = 'round';
    if (act === 'laugh') {
      g.beginPath(); g.ellipse(300, 302, 26, 17, 0, 0, 7); g.fillStyle = '#5c2e1e'; g.fill();
    } else {
      g.beginPath(); g.moveTo(274, 300); g.quadraticCurveTo(300, 314, 326, 300); g.stroke();
    }
    // rambut / beanie / topi penjual
    if (d.beanie) {
      g.beginPath(); g.arc(300, 176, 100, Math.PI, 0); g.closePath();
      g.fillStyle = d.beanie; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 8; g.stroke();
      g.beginPath(); g.roundRect(196, 158, 208, 34, 14); g.fillStyle = '#c65a1e'; g.fill(); g.stroke();
      g.beginPath(); g.arc(300, 74, 20, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); g.stroke();
      g.fillStyle = d.hair; g.fillRect(206, 192, 26, 90); g.fillRect(368, 192, 26, 90);
    } else if (d.apron) { // topi penjual
      g.beginPath(); g.arc(300, 172, 98, Math.PI, 0); g.closePath();
      g.fillStyle = '#c62f24'; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 8; g.stroke();
      g.beginPath(); g.ellipse(316, 178, 104, 20, 0.04, 0, Math.PI);
      g.fillStyle = '#9e2418'; g.fill(); g.stroke();
    } else {
      g.beginPath();
      g.moveTo(202, 210); g.quadraticCurveTo(196, 108, 300, 104);
      g.quadraticCurveTo(404, 108, 398, 210); g.quadraticCurveTo(350, 158, 300, 166);
      g.quadraticCurveTo(250, 158, 202, 210); g.closePath();
      g.fillStyle = d.hair; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 8; g.stroke();
    }
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,170,90,0.18)');
    gr.addColorStop(1, 'rgba(50,40,80,0.14)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    ch.tex.needsUpdate = true;
  }

  // ---------- kamera sinematik (durasi scene tidak sama rata) ----------
  // S1 hook jalan 0-200 | whip -> S2 gerobak/tuang 200-410 | S3 ECU bakso
  // 410-600 | S4 taburan orbit 600-810 | S5 tiup+mie 810-1020 |
  // S6 suasana wide 1020-1185 | match cut S7 ECU->nambah->crane 1185-1350
  const KEYS = [
    { f: 0,    p: [-0.5, 1.6, 8.0],   l: [-0.3, 1.3, -1.2] },  // establishing warung senja
    { f: 95,   p: [0.9, 1.4, 6.4],    l: [-0.6, 1.25, -1.5] }, // tracking sila jalan
    { f: 190,  p: [1.6, 1.3, 4.8],    l: [-0.9, 1.3, -2.2] },  // mendekat aroma
    { f: 208,  p: [0.55, 0.85, 2.0],  l: [-0.8, 1.4, -2.4] }, // whip: low angle gerobak
    { f: 330,  p: [0.1, 1.55, 1.5], l: [-0.62, 1.3, -2.4] }, // tuang kuah OTS counter
    { f: 410,  p: [1.78, 1.58, 1.2],  l: [1.02, 0.88, -0.5] }, // ECU mangkuk/bakso
    { f: 520,  p: [0.32, 1.38, 1.1],  l: [1.05, 0.92, -0.55] },// orbit mangkuk
    { f: 600,  p: [1.92, 1.72, 0.95], l: [1.03, 0.88, -0.5] }, // taburan sambal
    { f: 720,  p: [0.18, 1.52, 1.25], l: [1.05, 0.95, -0.6] }, // orbit jeruk/seledri
    { f: 810,  p: [2.05, 1.62, 1.7],   l: [1.0, 1.12, -0.85] }, // medium sila tiup
    { f: 930,  p: [0.05, 1.55, 1.85], l: [1.02, 1.12, -0.9] }, // orbit angkat mie
    { f: 1020, p: [-0.25, 2.65, 8.8], l: [-0.3, 1.2, -1.6] },  // wide suasana warung
    { f: 1120, p: [1.85, 2.25, 7.6],  l: [-0.5, 1.15, -1.7] }, // pelanggan tertawa
    { f: 1185, p: [1.66, 1.64, 0.9],  l: [1.05, 1.4, -1.2] },  // match cut ECU wajah
    { f: 1265, p: [1.95, 1.72, 2.3],  l: [1.0, 1.22, -0.9] },  // angkat tangan nambah
    { f: 1350, p: [0.2, 3.5, 10.6],   l: [-0.2, 1.1, -1.5] },  // crane pull-back malam
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const span = Math.max(1, b.f - a.f);
    const raw = clamp((f - a.f) / span);
    const whip = (a.f === 190 || a.f === 1120) ? Math.pow(raw, 0.5) : smoother(raw);
    camera.position.set(
      lerp(a.p[0], b.p[0], whip), lerp(a.p[1], b.p[1], whip), lerp(a.p[2], b.p[2], whip));
    camera.lookAt(lerp(a.l[0], b.l[0], whip), lerp(a.l[1], b.l[1], whip), lerp(a.l[2], b.l[2], whip));
    const whipK = seg(f, 190, 200) * (1 - seg(f, 208, 226))
      + seg(f, 1120, 1150) * (1 - seg(f, 1170, 1192));
    camera.fov = 46 + clamp(whipK) * 12;
    camera.updateProjectionMatrix();
    camera.rotation.z += Math.sin(f * 0.011) * 0.0025;
  }

  const SILA_TRACK = [
    [0, -1.5, 1.6], [95, -0.7, 1.25], [190, 0.3, 0.85],
    [208, 1.05, -1.28], [1350, 1.05, -1.28],
  ];

  function renderFrame(f) {
    camAt(f);
    const nightK = seg(f, 120, 1250);
    scene.background.copy(lerpC('#5b4370', '#241d3d', nightK));
    scene.fog.color.copy(lerpC('#4a3860', '#2b2344', nightK));
    hemi.intensity = 1.05 - nightK * 0.32;
    sun.intensity = 1.7 - nightK * 1.25;
    sunBall.material.color.copy(lerpC('#ffb37a', '#c65a3a', nightK));
    sunBall.position.y = 3.4 - nightK * 2.6;
    moon.material.opacity = nightK * 0.95;
    starMat.opacity = nightK * (0.55 + Math.sin(f * 0.05) * 0.2);
    lampLight.intensity = 20 + nightK * 14 + Math.sin(f * 0.4) * 1.2;
    tableLight.intensity = 8 + nightK * 6;
    flameRing.material.opacity = 0.65 + Math.sin(f * 0.8) * 0.25;
    brothTop.position.y = 0.55 + Math.sin(f * 0.22) * 0.006; // kaldu mendidih pelan
    heroBroth.position.y = 0.245 + Math.sin(f * 0.3 + 1) * 0.003;

    // daun pohon bergoyang angin malam; lampu berayun halus
    [fgTree, bgTree].forEach((t, ti) => t.crowns.forEach((c, i) => {
      c.position.x += Math.sin(f * 0.03 + i * 1.4 + ti * 2) * 0.0006;
      c.rotation.z = Math.sin(f * 0.025 + i) * 0.012;
    }));
    bulbs.forEach(({ g, ph }) => { g.rotation.z = Math.sin(f * 0.045 + ph) * 0.05; });

    // uap naik berputar pelan, memudar di atas
    steams.forEach((s) => {
      const ph = ((f * 0.0042 * s.sp + s.ph) % 1 + 1) % 1;
      const blowK = (f > 845 && f < 915 && s.origin.x > 0.5) ? seg(f, 845, 870) * (1 - seg(f, 895, 915)) : 0;
      s.m.position.set(
        s.origin.x + s.dx + Math.sin(ph * 5 + s.ph * 9) * 0.09 + ph * 0.22 + blowK * ph * 0.55,
        s.origin.y + ph * s.rise,
        s.origin.z + s.dz + ph * 0.1 + blowK * ph * 0.3);
      const sc = s.size * (0.28 + ph * 0.85);
      s.m.scale.set(sc, sc * 0.8, sc);
      s.m.material.opacity = 0.12 * (1 - ph) * seg(ph, 0, 0.14);
      s.m.visible = s.m.material.opacity > 0.012;
    });

    // tuang kuah S2: sendok sayur panci -> mangkuk counter (parabola)
    const pourK = seg(f, 252, 275) * (1 - seg(f, 372, 398));
    pours.forEach((p) => {
      const ph = ((f / 17 + p.ph) % 1 + 1) % 1;
      p.m.position.set(
        lerp(-0.62, -0.95, ph) + p.dx,
        lerp(1.98, 1.32, ph) + Math.sin(ph * Math.PI) * 0.16,
        lerp(-2.3, -1.95, ph) + p.dz);
      p.m.visible = pourK > 0.04;
      p.m.scale.setScalar(0.7 + ph * 0.6);
    });
    pourMat.opacity = 0.9 * pourK;

    // bakso memantul ECU S3 (squash saat menyentuh kuah)
    const bounceK = seg(f, 418, 445) * (1 - seg(f, 562, 592));
    const bPh = Math.abs(Math.sin(f * 0.105));
    bounceBakso.visible = bounceK > 0.03;
    bounceBakso.position.set(1.05, 1.12 + bPh * 0.34 * bounceK, -0.48);
    const squash = 1 - (1 - bPh) * 0.22;
    bounceBakso.scale.set(2 - squash > 1.22 ? 1.22 : 1 + (1 - bPh) * 0.18, squash, 1 + (1 - bPh) * 0.18);
    heroBakso.forEach((b, i) => { b.position.y = 0.285 + Math.sin(f * 0.16 + i * 1.7) * 0.006; });

    // taburan S4: sambal muncul, bawang/seledri jatuh, jeruk diperas
    const sambalK = seg(f, 622, 652);
    tabur.sambal.scale.set(Math.max(0.01, sambalK), Math.max(0.01, sambalK * 0.55), Math.max(0.01, sambalK));
    tabur.bawang.forEach((b, i) => { b.visible = f > 662 + (i % 7) * 3; });
    tabur.seledri.forEach((s, i) => { s.visible = f > 706 + (i % 6) * 3; });
    sprinkles.forEach((p) => {
      const start = p.green ? 700 : 656, end = p.green ? 752 : 712;
      const ph = ((f - start) / 26 + p.ph) % 1;
      const on = f >= start && f <= end && ph >= 0;
      p.m.visible = on;
      if (on) {
        p.m.position.set(1.05 + p.dx * (1 - ph * 0.4), lerp(1.72, 1.06, ph * ph), -0.48 + p.dz * (1 - ph * 0.4));
        p.m.rotation.set(p.rot + f * 0.12, p.rot, 0);
      }
    });
    const jerukK = seg(f, 728, 748) * (1 - seg(f, 782, 804));
    jeruk.visible = jerukK > 0.03;
    jeruk.position.set(1.05 + Math.sin(f * 0.14) * 0.05, 1.58, -0.48);
    jeruk.scale.setScalar(0.6 + jerukK * 0.4);
    jeruk.rotation.z = Math.sin(f * 0.14) * 0.18;
    drops.forEach((p) => {
      const ph = ((f / 13 + p.ph) % 1 + 1) % 1;
      p.m.visible = jerukK > 0.4 && f > 742;
      p.m.position.set(1.05 + p.dx, lerp(1.5, 1.07, ph * ph), -0.48 + p.dz);
    });

    // sendok + mie terangkat: S5 tiup/angkat, S7 suapan
    let spoonPos = new THREE.Vector3(1.32, 1.06, -0.30); // istirahat di mangkuk
    let spoonTilt = 0.5, noodleK = 0;
    if (f >= 810 && f < 1020) {
      const lift = seg(f, 838, 878) * (1 - seg(f, 958, 1002));
      spoonPos = new THREE.Vector3(lerp(1.18, 1.26, lift), lerp(1.10, 1.34, lift), lerp(-0.42, -0.80, lift));
      spoonTilt = lerp(0.5, 0.12, lift); noodleK = lift;
    } else if (f >= 1185) {
      const bite = seg(f, 1196, 1232) * (1 - seg(f, 1252, 1282));
      spoonPos = new THREE.Vector3(lerp(1.18, 1.17, bite), lerp(1.10, 1.20, bite), lerp(-0.42, -0.95, bite));
      spoonTilt = lerp(0.5, 0.05, bite); noodleK = bite * 0.7;
    }
    spoon.position.copy(spoonPos);
    spoon.rotation.set(spoonTilt, 0.95, 0.12);
    spoon.scale.setScalar(0.78);
    noodleStrands.forEach((s, i) => {
      s.visible = noodleK > 0.06;
      if (s.visible) {
        const a = new THREE.Vector3(0.96 + i * 0.045, 1.06, -0.52 + (i % 2) * 0.07);
        const b = new THREE.Vector3(spoonPos.x - 0.04 + i * 0.02, spoonPos.y - 0.02, spoonPos.z + 0.03);
        const mid = a.clone().lerp(b, 0.5); mid.y -= 0.10 * noodleK; mid.x += Math.sin(f * 0.1 + i) * 0.012;
        strandBetween(s, a, mid);
        s.scale.x = s.scale.z = noodleK;
      }
    });
    // mangkuk kedua datang saat nambah
    bowl2.visible = f > 1306;
    if (bowl2.visible) {
      const k = seg(f, 1306, 1332);
      bowl2.position.set(lerp(-0.1, 0.55, k), 0.78 + Math.sin(k * Math.PI) * 0.12, lerp(-1.5, -0.30, k));
    }
    // kilau rasa ending
    const sparkK = seg(f, 1238, 1270);
    sparkles.forEach((s) => {
      const ph = ((f * 0.012 + s.ph) % 1 + 1) % 1;
      s.m.visible = sparkK > 0.03;
      s.m.position.set(1.05 + Math.cos(s.a + f * 0.01) * s.r, s.y + Math.sin(ph * Math.PI) * 0.22, -0.85 + Math.sin(s.a) * 0.3);
      const sc = sparkK * Math.sin(ph * Math.PI) * 1.15;
      s.m.scale.setScalar(Math.max(0.01, sc));
      s.m.material.opacity = sparkK * Math.sin(ph * Math.PI);
      faceCam(s.m);
    });

    // ---- sila: jalan -> duduk makan -> nambah ----
    const [px, pz] = track(f, SILA_TRACK);
    let pose;
    if (f < 95) pose = { expr: 'curious', L: 'hang', R: 'hang', look: 0.75, walk: f * 0.045, headTilt: -3 };
    else if (f < 200) pose = { expr: 'curious', L: 'sniff', R: 'point', look: 0.8, walk: f * 0.045, headTilt: -4 };
    else if (f < 410) pose = { expr: 'curious', sit: 1, L: 'table', R: 'point', look: -0.75, headTilt: -3 };
    else if (f < 600) pose = { expr: 'curious', sit: 1, L: 'table', R: 'table', look: 0.25, headTilt: 4 };
    else if (f < 810) pose = { expr: f > 700 ? 'smile' : 'curious', sit: 1, L: 'table', R: 'table', look: 0.2, headTilt: 3 };
    else if (f < 1020) {
      const lift = seg(f, 838, 878) * (1 - seg(f, 958, 1002));
      pose = { expr: f > 845 && f < 925 ? 'blow' : 'smile', sit: 1, L: 'table',
        R: 'spoon', spoon: lift * 0.82, look: 0.3, headTilt: 3 };
    } else if (f < 1185) pose = { expr: 'smile', sit: 1, L: 'table', R: 'spoon', spoon: 0.25, look: -0.5, headTilt: -2 };
    else if (f < 1265) {
      const bite = seg(f, 1196, 1232) * (1 - seg(f, 1252, 1282));
      pose = { expr: f < 1236 ? 'eat' : 'joy', sit: 1, L: 'table', R: 'spoon',
        spoon: bite, look: 0.15, headTilt: f < 1236 ? 4 : -3,
        happyBounce: f > 1236 ? Math.abs(Math.sin(f * 0.16)) * 7 : 0 };
    } else pose = { expr: 'joy', sit: 1, L: 'table', R: 'up', look: -0.65, headTilt: -4,
      happyBounce: Math.abs(Math.sin(f * 0.14)) * 6 };
    drawSila(f, pose);
    const seated = f >= 200;
    sila.mesh.position.set(px, seated ? 0.80 : sila.h / 2, pz);
    sila.blob.position.set(px, 0.045, pz);
    faceCam(sila.mesh, 0.92);

    // penjual di belakang gerobak: meracik, tuang, tabur, sajikan
    const sellerAct = f < 240 ? 'idle' : f < 405 ? 'ladle' : f < 640 ? 'idle'
      : f < 790 ? 'sprinkle' : f < 1185 ? 'serve' : 'idle';
    drawPerson(seller, f, sellerAct);
    seller.mesh.position.set(0.30, seller.h / 2 + 0.06, -3.02);
    seller.blob.position.set(0.30, 0.04, -3.02);
    faceCam(seller.mesh, 0.9);
    // pelanggan meja sebelah: makan, ngobrol, tertawa (S6)
    drawPerson(cust1, f, f > 1020 && f < 1185 ? 'laugh' : 'eat');
    cust1.mesh.position.set(-2.32, 0.74, -0.55);
    cust1.blob.position.set(-2.32, 0.04, -0.55);
    faceCam(cust1.mesh, 0.9);
    drawPerson(cust2, f, f > 1020 && f < 1185 ? 'laugh' : 'chat');
    cust2.mesh.position.set(-1.60, 0.76, -0.58);
    cust2.blob.position.set(-1.60, 0.04, -0.58);
    faceCam(cust2.mesh, 0.9);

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
    // kartu akhir nambah
    const cardA = seg(f, 1288, 1312);
    drawCard(cardA);
    if (cardA > 0.01) {
      card.mesh.position.set(0.1, 2.38 + Math.sin(f * 0.05) * 0.03, -0.35);
      card.mesh.scale.setScalar(1.0);
      faceCam(card.mesh);
    }
    menu.mesh.rotation.y = -0.22 + Math.sin(f * 0.04) * 0.03; // papan menu bergoyang

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
