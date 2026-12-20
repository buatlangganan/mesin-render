// "Perbandingan Kode Rust vs Python?" — 45 dtk, 1350 frame.
// Stylized 3D environment + 2D editorial character (sila, bukan anime):
// studio coding malam bervolume (meja kayu, dua monitor panel kode Python
// biru-kuning vs Rust oranye, kursi, rak buku, lampu meja hangat, jendela
// kota malam fasad gedung, kabel, tanaman, papan skor VS), material beda
// per jenis (kayu/kaca/logam/kain/plastik), FG/MG/BG, sila duduk mengetik,
// menunjuk panel, teman menonton. Tanpa logo resmi: panel teks saja.
// Claim-safe, tanpa angka benchmark. Murni fungsi frame.
import * as THREE from './lib/three.module.js';
import * as P from './lib/paint.js';
import { clamp, lerp, ramp, idle, blinkAt } from './lib/motion.js';

const W = 1080, H = 1920;
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f, a, b) => smoother(ramp(f, a, b));
const pop = (f, a, b = a + 16) => { const t = ramp(f, a, b); return t <= 0 ? 0 : 1 + Math.sin(t * Math.PI) * 0.18 * (1 - t) * 2 - (1 - t) * (1 - t); };

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141a2e');
  scene.fog = new THREE.Fog('#141a2e', 16, 40);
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
    const rnd = P.rng(11); g.fillStyle = '#8a5c34'; g.fillRect(0, 0, 512, 512);
    for (let p = 0; p < 4; p++) {
      g.fillStyle = ['#96653a', '#7f522c', '#9e6c3e', '#85562f'][p];
      g.fillRect(0, p * 128, 512, 128);
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(${58 + rnd() * 36},${34 + rnd() * 22},14,${0.25 + rnd() * 0.4})`;
        g.lineWidth = 1 + rnd() * 2.4; g.beginPath();
        const y = p * 128 + rnd() * 128;
        g.moveTo(0, y);
        g.bezierCurveTo(150, y + (rnd() - 0.5) * 14, 340, y + (rnd() - 0.5) * 14, 512, y + (rnd() - 0.5) * 8);
        g.stroke();
      }
      g.fillStyle = 'rgba(42,24,8,0.8)'; g.fillRect(0, p * 128, 512, 4);
    }
  }, 2, 2);
  const wallTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(29); g.fillStyle = '#2c3350'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(${70 + rnd() * 60},${80 + rnd() * 60},${120 + rnd() * 70},${0.10 + rnd() * 0.2})`;
      g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 4, 2 + rnd() * 4);
    }
    g.strokeStyle = 'rgba(16,20,38,0.6)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  }, 4, 2);
  const rugTex = canvasTex(512, 384, (g) => {
    g.fillStyle = '#3a2c50'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = '#d96c8c'; g.lineWidth = 10; g.strokeRect(26, 26, 460, 332);
    g.strokeStyle = '#5aa7e8'; g.lineWidth = 5; g.strokeRect(58, 58, 396, 268);
    const rnd = P.rng(43);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${140 + rnd() * 90},${110 + rnd() * 80},${180 + rnd() * 60},${rnd() * 0.16})`;
      g.fillRect(rnd() * 512, rnd() * 384, 3, 2);
    }
  });
  const facadeTex = (seed, base) => canvasTex(512, 512, (g) => {
    const rnd = P.rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const x = 38 + c * 122, y = 26 + r * 82;
      g.fillStyle = '#141a2e'; g.fillRect(x - 5, y - 5, 80, 64);
      g.fillStyle = rnd() > 0.38 ? '#ffd98a' : '#33455e';
      g.fillRect(x, y, 70, 54);
      g.fillStyle = 'rgba(255,255,255,0.30)'; g.fillRect(x + 5, y + 4, 20, 46);
    }
  });

  const MAT = {
    wood: std({ map: woodTex, roughness: 0.82 }),
    woodDark: std({ map: woodTex, color: '#8a6a4c', roughness: 0.88 }),
    wall: std({ map: wallTex, roughness: 0.95 }),
    rug: std({ map: rugTex, roughness: 0.98 }),
    metal: std({ color: '#c8ccd2', roughness: 0.32, metalness: 0.88 }),
    metalDark: std({ color: '#565c66', roughness: 0.45, metalness: 0.8 }),
    blackPlastic: std({ color: '#1c1f28', roughness: 0.42 }),
    glass: std({ color: '#a8cfe0', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.22 }),
    fabric: std({ color: '#2e4a7a', roughness: 0.94 }),
    fabricRed: std({ color: '#8c3040', roughness: 0.94 }),
    ceramic: std({ color: '#f2ead8', roughness: 0.22 }),
    leaf: toon({ color: '#2f7d44' }),
    leaf2: toon({ color: '#3f9448' }),
    paper: std({ color: '#f6f1e2', roughness: 0.9 }),
  };

  // ---------- pencahayaan malam: lampu meja hangat + layar + jendela ----------
  scene.add(new THREE.HemisphereLight('#5a6cae', '#2a2036', 0.95));
  const key = new THREE.DirectionalLight('#ffe2b8', 1.25);
  key.position.set(-5, 6.5, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 9, bottom: -3 });
  scene.add(key); scene.add(key.target);
  const lampLight = new THREE.PointLight('#ffb36b', 22, 10, 1.7);
  lampLight.position.set(-1.35, 1.95, -1.55); scene.add(lampLight);
  const pyGlow = new THREE.PointLight('#5aa7e8', 9, 5.5, 1.8);
  pyGlow.position.set(-1.15, 1.85, -0.75); scene.add(pyGlow);
  const rsGlow = new THREE.PointLight('#ff8a3d', 9, 5.5, 1.8);
  rsGlow.position.set(1.15, 1.85, -0.75); scene.add(rsGlow);
  const moonLight = new THREE.PointLight('#8fb4e8', 8, 12, 1.8);
  moonLight.position.set(3.4, 3.1, -2.6); scene.add(moonLight);

  // ---------- ruangan: lantai kayu, dinding, karpet ----------
  const floor = add(box(16, 0.12, 11), MAT.wood, 0, -0.06, 0.4); floor.castShadow = false;
  const backWall = add(box(16, 6.4, 0.24), MAT.wall, 0, 3.2, -3.35); backWall.castShadow = false;
  const leftWall = add(box(0.24, 6.4, 11), MAT.wall, -4.9, 3.2, 0.4); leftWall.castShadow = false;
  const rightWall = add(box(0.24, 6.4, 11), MAT.wall, 4.9, 3.2, 0.4); rightWall.castShadow = false;
  const rug = add(box(5.6, 0.045, 3.6), MAT.rug, 0, 0.025, -0.55); rug.castShadow = false;
  // lis dinding + skirting
  add(box(16, 0.16, 0.3), MAT.woodDark, 0, 0.08, -3.3).castShadow = false;
  add(box(16, 0.1, 0.28), MAT.woodDark, 0, 4.62, -3.3).castShadow = false;

  // jendela kanan belakang: kusen + kaca + kota malam di luar
  const win = new THREE.Group(); win.position.set(3.35, 2.85, -3.18); scene.add(win);
  add(box(2.15, 2.5, 0.1), MAT.woodDark, 0, 0, -0.03, win);
  const winGlass = add(box(1.95, 2.3, 0.04), MAT.glass, 0, 0, 0.04, win); winGlass.castShadow = false;
  add(box(0.07, 2.3, 0.07), MAT.woodDark, 0, 0, 0.06, win);
  add(box(1.95, 0.07, 0.07), MAT.woodDark, 0, 0.38, 0.06, win);
  add(box(2.3, 0.09, 0.3), MAT.wood, 0, -1.3, 0.1, win); // ambang
  // tirai kain dua sisi (bergerak halus)
  const curtains = [];
  [-1.18, 1.18].forEach((x) => {
    const c = add(box(0.42, 2.7, 0.09), MAT.fabricRed, x, 0.02, 0.14, win);
    curtains.push(c);
  });
  add(cyl(0.03, 0.03, 2.9, 10), MAT.metal, 0, 1.42, 0.14, win).rotation.z = Math.PI / 2;
  // gedung kota di luar jendela + bulan + bintang
  [[2.2, -8.5, 2.6, 5.2, '#232c48', 201], [4.6, -9.5, 3.0, 6.4, '#1d2742', 203],
   [0.4, -9, 2.4, 4.2, '#27314e', 207]].forEach(([x, z, w, h, base, seed]) => {
    const b = add(box(w, h, 2.6), std({ map: facadeTex(seed, base), roughness: 0.95 }), x, h / 2 - 0.4, z);
    b.castShadow = false;
    add(box(w + 0.4, 0.24, 3), toon({ color: '#141a2e' }), x, h - 0.28, z).castShadow = false;
  });
  const moon = add(sph(0.55, 24), new THREE.MeshBasicMaterial({ color: '#f4ecd8' }), 4.9, 5.6, -13);
  moon.castShadow = false;
  const starMat = new THREE.MeshBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0.85 });
  const starRng = P.rng(71);
  for (let i = 0; i < 60; i++) {
    const s = add(sph(0.035 + starRng() * 0.04, 6), starMat,
      -3 + starRng() * 11, 3.6 + starRng() * 4.5, -13 - starRng() * 3);
    s.castShadow = false;
  }

  // ---------- rak buku kiri + poster + sticky notes ----------
  const shelf = new THREE.Group(); shelf.position.set(-3.85, 0, -2.55); shelf.rotation.y = 0.34; scene.add(shelf);
  add(box(1.5, 3.1, 0.42), MAT.woodDark, 0, 1.55, -0.1, shelf);
  const bookCols = ['#c73e2e', '#2e6fc7', '#2e9e5b', '#e8a33d', '#7a4a9e', '#d96c8c', '#3aa6a0'];
  const bookRng = P.rng(211);
  for (let lvl = 0; lvl < 4; lvl++) {
    const y = 0.42 + lvl * 0.72;
    add(box(1.38, 0.06, 0.4), MAT.wood, 0, y - 0.06, 0.02, shelf);
    let x = -0.62;
    while (x < 0.55) {
      const bw = 0.07 + bookRng() * 0.07, bh = 0.42 + bookRng() * 0.16;
      const bk = add(box(bw, bh, 0.3), std({ color: bookCols[(bookRng() * 7) | 0], roughness: 0.8 }),
        x + bw / 2, y + bh / 2, 0.02, shelf);
      if (bookRng() > 0.86) bk.rotation.z = 0.16;
      x += bw + 0.015;
    }
  }
  add(sph(0.17, 16), MAT.ceramic, 0.42, 3.28, 0, shelf); // vas di atas rak
  // poster dinding kiri (teks generik)
  const mkCanvasPlane = (w, h, cw, ch) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
    mesh.castShadow = false; scene.add(mesh);
    return { canvas: c, tex, mesh };
  };
  const poster = mkCanvasPlane(1.25, 1.6, 512, 656);
  poster.mesh.position.set(-3.15, 3.15, -3.2); poster.mesh.rotation.z = -0.03;
  (() => {
    const g = poster.canvas.getContext('2d');
    g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, 512, 656);
    g.strokeStyle = '#2c3350'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 636);
    g.textAlign = 'center';
    g.fillStyle = '#2c3350'; g.font = '900 92px system-ui, sans-serif';
    g.fillText('NGODING', 256, 150);
    g.fillStyle = '#e8762c'; g.fillText('SANTAI', 256, 256);
    g.fillStyle = '#2c3350'; g.font = '800 56px system-ui, sans-serif';
    g.fillText('tapi serius', 256, 356);
    g.font = '900 120px monospace';
    g.fillStyle = '#3776ab'; g.fillText('{ }', 256, 520);
    poster.tex.needsUpdate = true;
  })();
  // sticky notes warna-warni dekat papan VS
  const stickyCols = ['#ffd94d', '#ff9ec4', '#8ae8a8', '#8ac8f0', '#ffb36b'];
  const stickyRng = P.rng(223);
  for (let i = 0; i < 10; i++) {
    const st = add(box(0.21, 0.21, 0.02),
      std({ color: stickyCols[i % 5], roughness: 0.9 }),
      -2.05 + (i % 5) * 0.27 + stickyRng() * 0.05, 2.62 - ((i / 5) | 0) * 0.29, -3.2);
    st.rotation.z = (stickyRng() - 0.5) * 0.24; st.castShadow = false;
  }

  // ---------- papan skor VS di dinding tengah ----------
  const vsBoard = mkCanvasPlane(2.5, 1.18, 1024, 484);
  vsBoard.mesh.position.set(0, 3.42, -3.18); vsBoard.mesh.scale.setScalar(0.9);
  const drawVsBoard = (pyScore, rsScore, glowSide) => {
    const g = vsBoard.canvas.getContext('2d');
    g.clearRect(0, 0, 1024, 484);
    g.beginPath(); g.roundRect(14, 14, 996, 456, 44);
    g.fillStyle = '#171d33'; g.fill();
    g.strokeStyle = '#46538a'; g.lineWidth = 10; g.stroke();
    // sisi Python biru-kuning
    g.beginPath(); g.roundRect(44, 48, 400, 388, 34);
    g.fillStyle = glowSide === 'py' ? '#274b7a' : '#1d2c4a'; g.fill();
    g.strokeStyle = '#3776ab'; g.lineWidth = 7; g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#ffd94d'; g.font = '900 84px system-ui, sans-serif';
    g.fillText('PYTHON', 244, 168);
    g.fillStyle = '#ffffff'; g.font = '900 150px system-ui, sans-serif';
    g.fillText(String(pyScore), 244, 348);
    // sisi Rust oranye
    g.beginPath(); g.roundRect(580, 48, 400, 388, 34);
    g.fillStyle = glowSide === 'rs' ? '#6e3418' : '#3d2417'; g.fill();
    g.strokeStyle = '#e8762c'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#ffab6b'; g.font = '900 84px system-ui, sans-serif';
    g.fillText('RUST', 780, 168);
    g.fillStyle = '#ffffff'; g.font = '900 150px system-ui, sans-serif';
    g.fillText(String(rsScore), 780, 348);
    // VS tengah
    g.beginPath(); g.arc(512, 242, 86, 0, 7);
    g.fillStyle = '#f4f6ff'; g.fill();
    g.strokeStyle = '#2c3350'; g.lineWidth = 9; g.stroke();
    g.fillStyle = '#c62f24'; g.font = '900 92px system-ui, sans-serif';
    g.fillText('VS', 512, 278);
    vsBoard.tex.needsUpdate = true;
  };
  drawVsBoard(0, 0, '');

  // ---------- meja kayu + kursi + PC tower + lampu meja ----------
  const desk = new THREE.Group(); desk.position.set(0, 0, -1.55); scene.add(desk);
  add(box(3.7, 0.1, 1.15), MAT.wood, 0, 1.0, 0, desk);
  [[-1.72, -0.45], [1.72, -0.45], [-1.72, 0.45], [1.72, 0.45]].forEach(([x, z]) =>
    add(box(0.1, 0.96, 0.1), MAT.metalDark, x, 0.48, z, desk));
  add(box(1.05, 0.72, 0.95), MAT.woodDark, -1.28, 0.58, 0, desk); // laci kiri
  [0.82, 0.56, 0.30].forEach((y) => {
    add(box(0.92, 0.2, 0.04), MAT.wood, -1.28, y, 0.49, desk);
    add(box(0.34, 0.045, 0.05), MAT.metal, -1.28, y, 0.53, desk);
  });
  // PC tower kanan bawah meja, LED strip + kipas berputar
  const pc = new THREE.Group(); pc.position.set(1.42, 0, -0.05); desk.add(pc);
  add(box(0.52, 0.92, 0.95), MAT.blackPlastic, 0, 0.47, 0, pc);
  const pcGlass = add(box(0.04, 0.8, 0.82), MAT.glass, -0.27, 0.47, 0, pc); pcGlass.castShadow = false;
  const ledStrip = add(box(0.03, 0.78, 0.05),
    new THREE.MeshBasicMaterial({ color: '#5aa7e8' }), -0.28, 0.47, 0.4, pc);
  ledStrip.castShadow = false;
  const pcFan = new THREE.Group(); pcFan.position.set(-0.28, 0.62, -0.05); pc.add(pcFan);
  for (let i = 0; i < 5; i++) {
    const blade = add(box(0.02, 0.3, 0.09),
      new THREE.MeshBasicMaterial({ color: '#8ac8f0', transparent: true, opacity: 0.8 }), 0, 0, 0, pcFan);
    blade.rotation.x = i * Math.PI * 2 / 5; blade.castShadow = false;
  }
  // kursi gaming sila (sandaran kain + roda)
  const chair = new THREE.Group(); chair.position.set(-0.88, 0, -0.62); chair.rotation.y = 0.38; scene.add(chair);
  add(box(0.72, 0.11, 0.68), MAT.fabric, 0, 0.62, 0, chair);
  const chairBack = add(box(0.7, 1.05, 0.13), MAT.fabric, 0, 1.32, -0.36, chair);
  chairBack.rotation.x = -0.09;
  add(box(0.44, 0.24, 0.1), MAT.fabricRed, 0, 1.78, -0.42, chair);
  [-0.42, 0.42].forEach((x) => {
    add(box(0.09, 0.34, 0.09), MAT.metalDark, x, 0.8, 0.02, chair);
    add(box(0.12, 0.06, 0.52), MAT.blackPlastic, x, 0.99, 0.02, chair);
  });
  add(cyl(0.05, 0.05, 0.5, 10), MAT.metal, 0, 0.34, 0, chair);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const leg = add(box(0.46, 0.05, 0.08), MAT.metalDark, Math.cos(a) * 0.24, 0.09, Math.sin(a) * 0.24, chair);
    leg.rotation.y = -a;
    add(sph(0.055, 10), MAT.blackPlastic, Math.cos(a) * 0.46, 0.055, Math.sin(a) * 0.46, chair);
  }
  const chair2 = chair.clone(); chair2.position.set(0.88, 0, -0.62); chair2.rotation.y = -0.38; scene.add(chair2);
  // lampu meja kiri (lengan logam + kap + bohlam hangat)
  const lamp = new THREE.Group(); lamp.position.set(-1.78, 1.05, -0.48); desk.add(lamp);
  add(cyl(0.17, 0.2, 0.06, 18), MAT.metalDark, 0, 0.03, 0, lamp);
  const lampArm1 = add(cyl(0.03, 0.03, 0.6, 8), MAT.metalDark, 0.08, 0.32, 0, lamp);
  lampArm1.rotation.z = -0.42;
  const lampArm2 = add(cyl(0.03, 0.03, 0.5, 8), MAT.metalDark, 0.26, 0.72, 0, lamp);
  lampArm2.rotation.z = 0.85;
  const lampShade = add(cyl(0.07, 0.15, 0.2, 18), std({ color: '#e8762c', roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }), 0.42, 0.84, 0, lamp);
  lampShade.rotation.z = 0.7;
  const lampBulb = add(sph(0.06, 14), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), 0.47, 0.79, 0, lamp);
  lampBulb.castShadow = false;
  const lampGlow = new THREE.Mesh(sph(0.24, 14),
    new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0.18, depthWrite: false }));
  lampGlow.position.set(0.47, 0.79, 0); lampGlow.castShadow = false; lamp.add(lampGlow);
  // mug + headphone stand + tanaman kecil + buku di meja
  const mug = new THREE.Group(); mug.position.set(0.62, 1.05, 0.34); desk.add(mug);
  add(cyl(0.085, 0.07, 0.17, 16), std({ color: '#3776ab', roughness: 0.3 }), 0, 0.085, 0, mug);
  add(cyl(0.076, 0.076, 0.02, 16), std({ color: '#3a2415', roughness: 0.15 }), 0, 0.165, 0, mug);
  const mugHandle = add(new THREE.TorusGeometry(0.055, 0.016, 8, 18), std({ color: '#3776ab', roughness: 0.3 }), 0.1, 0.09, 0, mug);
  const hpStand = new THREE.Group(); hpStand.position.set(1.68, 1.05, -0.38); desk.add(hpStand);
  add(cyl(0.13, 0.15, 0.04, 16), MAT.blackPlastic, 0, 0.02, 0, hpStand);
  add(cyl(0.025, 0.025, 0.52, 8), MAT.metalDark, 0, 0.28, 0, hpStand);
  const hpBand = add(new THREE.TorusGeometry(0.19, 0.03, 8, 22, Math.PI), MAT.blackPlastic, 0, 0.52, 0, hpStand);
  [-0.19, 0.19].forEach((x) => add(cyl(0.105, 0.105, 0.09, 16), MAT.fabricRed, x, 0.5, 0, hpStand).rotation.z = Math.PI / 2);
  const deskPlant = new THREE.Group(); deskPlant.position.set(-0.58, 1.05, -0.42); desk.add(deskPlant);
  add(cyl(0.11, 0.085, 0.17, 14), std({ color: '#c65a3a', roughness: 0.7 }), 0, 0.085, 0, deskPlant);
  const plantLeaves = [];
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    const leaf = add(sph(0.09, 10), i % 2 ? MAT.leaf2 : MAT.leaf,
      Math.cos(a) * 0.09, 0.3 + (i % 3) * 0.05, Math.sin(a) * 0.09, deskPlant);
    leaf.scale.set(0.55, 1.25, 0.55); leaf.rotation.z = Math.cos(a) * 0.5;
    plantLeaves.push(leaf);
  }
  [[-1.05, 0.38, '#2e6fc7'], [-1.0, 0.38, '#e8762c']].forEach(([x, z, c], i) => {
    const bk = add(box(0.42, 0.055, 0.32), std({ color: c, roughness: 0.8 }), x, 1.08 + i * 0.058, z, desk);
    bk.rotation.y = i * 0.22 - 0.1;
  });
  // keyboard + mouse di depan sila
  const kb = new THREE.Group(); kb.position.set(0, 1.06, 0.36); desk.add(kb);
  add(box(1.05, 0.045, 0.36), MAT.blackPlastic, 0, 0.02, 0, kb);
  const keyRng = P.rng(229);
  const keyMats = [std({ color: '#2c3350', roughness: 0.5 }), std({ color: '#3d4a75', roughness: 0.5 }),
    std({ color: '#e8762c', roughness: 0.5 }), std({ color: '#3776ab', roughness: 0.5 })];
  const kbKeys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) {
    const k = add(box(0.066, 0.03, 0.066), keyMats[keyRng() > 0.9 ? 2 + ((keyRng() * 2) | 0) : (keyRng() * 2) | 0],
      -0.46 + c * 0.077, 0.055, -0.12 + r * 0.08, kb);
    k.castShadow = false; kbKeys.push(k);
  }
  add(box(0.42, 0.03, 0.07), keyMats[1], -0.05, 0.055, 0.145, kb).castShadow = false;
  const mouse = add(sph(0.085, 16), MAT.blackPlastic, 0.78, 1.09, 0.36, desk);
  mouse.scale.set(0.78, 0.45, 1.15);
  add(box(0.02, 0.012, 0.1), new THREE.MeshBasicMaterial({ color: '#ff8a3d' }), 0.78, 1.13, 0.32, desk).castShadow = false;
  // kabel melengkung monitor -> PC + kabel lantai
  const cable = (a, b, sag, col = '#14161f') => {
    const mid = new THREE.Vector3((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.02, 6),
      new THREE.MeshBasicMaterial({ color: col }));
    m.castShadow = false; scene.add(m); return m;
  };
  cable(new THREE.Vector3(-1.1, 1.45, -1.95), new THREE.Vector3(1.35, 0.85, -1.7), 0.42);
  cable(new THREE.Vector3(1.1, 1.45, -1.95), new THREE.Vector3(1.45, 0.8, -1.65), 0.3);
  cable(new THREE.Vector3(0.4, 1.06, -1.18), new THREE.Vector3(1.4, 0.12, -1.35), 0.1);

  // ---------- dua monitor panel kode ----------
  const PY_CODE = ['# halo.py', 'print("Halo, dunia!")', '',
    'hasil = [x*x for x in range(5)]', 'print(hasil)'];
  const RS_CODE = ['fn main() {', '    println!("Halo, dunia!");', '',
    '    let hasil: Vec<_> =', '        (0..5).map(|x| x*x).collect();',
    '    println!("{:?}", hasil);', '}'];
  const mkMonitor = (x, ry, accent, title) => {
    const g = new THREE.Group(); g.position.set(x, 1.05, -0.34); g.rotation.y = ry; desk.add(g);
    add(box(0.56, 0.05, 0.34), MAT.blackPlastic, 0, 0.025, 0.02, g);
    add(box(0.11, 0.52, 0.07), MAT.metalDark, 0, 0.3, -0.05, g);
    add(box(1.52, 0.98, 0.07), MAT.blackPlastic, 0, 0.86, 0, g);
    add(box(1.56, 0.05, 0.09), std({ color: accent, roughness: 0.4 }), 0, 0.365, 0, g);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.89),
      new THREE.MeshBasicMaterial({ map: tex }));
    screen.position.set(0, 0.86, 0.045); screen.castShadow = false; g.add(screen);
    return { g, canvas: c, tex, accent, title, lastKey: '' };
  };
  const monPy = mkMonitor(-1.12, 0.30, '#3776ab', 'PYTHON');
  const monRs = mkMonitor(1.12, -0.30, '#e8762c', 'RUST');
  const drawScreen = (mon, lines, chars, output, compilePct) => {
    const keyStr = `${chars}|${output}|${compilePct === null ? -1 : Math.round(compilePct * 20)}`;
    if (keyStr === mon.lastKey) return;
    mon.lastKey = keyStr;
    const g = mon.canvas.getContext('2d');
    g.fillStyle = '#10141f'; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#1b2236'; g.fillRect(0, 0, 1024, 74);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      g.beginPath(); g.arc(46 + i * 44, 37, 15, 0, 7); g.fillStyle = c; g.fill();
    });
    g.textAlign = 'center'; g.fillStyle = mon.accent;
    g.font = '900 40px system-ui, sans-serif';
    g.fillText(mon.title, 512, 52);
    g.textAlign = 'left'; g.font = '600 37px monospace';
    let left = chars;
    lines.forEach((line, i) => {
      const y = 140 + i * 54;
      g.fillStyle = '#46538a'; g.fillText(String(i + 1), 34, y);
      const shown = line.slice(0, Math.max(0, left));
      left -= line.length + 1;
      // pewarnaan sintaks sederhana per kata
      let x = 96;
      shown.split(/(\s+|[()[\]{}:;,.=<>!"])/).forEach((tok) => {
        if (!tok) return;
        g.fillStyle = /^(print|println!|fn|let|for|in|range|map|collect|Vec)$/.test(tok) ? '#ff9ec4'
          : /^#/.test(tok) || tok === 'halo.py' ? '#7a8a6a'
          : /Halo|dunia/.test(tok) ? '#ffd94d'
          : /^[0-9]+$/.test(tok) ? '#8ae8a8'
          : /hasil|main|x/.test(tok) ? '#8ac8f0' : '#e8ecf6';
        g.fillText(tok, x, y);
        x += g.measureText(tok).width;
      });
      if (left > 0 && left <= line.length && chars > 0) { // kursor kedip statis per redraw
        g.fillStyle = '#ffd94d'; g.fillRect(x + 4, y - 32, 20, 40);
      }
    });
    if (compilePct !== null) {
      g.fillStyle = '#1b2236'; g.fillRect(70, 520, 884, 66);
      g.strokeStyle = '#46538a'; g.lineWidth = 4; g.strokeRect(70, 520, 884, 66);
      g.fillStyle = '#e8762c'; g.fillRect(78, 528, 868 * clamp(compilePct), 50);
      g.fillStyle = '#ffffff'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(compilePct >= 1 ? 'compile selesai!' : 'mengompilasi...', 512, 566);
    } else if (output) {
      g.fillStyle = '#0c2a18'; g.fillRect(70, 500, 884, 104);
      g.strokeStyle = '#2e9e5b'; g.lineWidth = 4; g.strokeRect(70, 500, 884, 104);
      g.fillStyle = '#8ae8a8'; g.font = '700 38px monospace'; g.textAlign = 'left';
      g.fillText('> Halo, dunia!', 104, 546);
      g.fillText('> [0, 1, 4, 9, 16]', 104, 592);
    }
    mon.tex.needsUpdate = true;
  };

  // chip label melayang per panel
  const mkChip = (text, bg, fg, x, y, z) => {
    const p = mkCanvasPlane(0.8, 0.3, 512, 190);
    p.mesh.position.set(x, y, z);
    const g = p.canvas.getContext('2d');
    g.beginPath(); g.roundRect(10, 10, 492, 170, 80);
    g.fillStyle = bg; g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 8; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = fg; g.font = '900 72px system-ui, sans-serif';
    let size = 72;
    while (g.measureText(text).width > 440 && size > 30) { size -= 6; g.font = `900 ${size}px system-ui, sans-serif`; }
    g.fillText(text, 256, 100);
    p.tex.needsUpdate = true;
    p.mesh.visible = false;
    return p;
  };
  const pyChips = [
    mkChip('AI', '#3776ab', '#ffffff', -1.88, 2.62, -1.7),
    mkChip('DATA', '#3776ab', '#ffd94d', -1.95, 2.05, -1.55),
    mkChip('OTOMATISASI', '#274b7a', '#ffffff', -1.88, 1.5, -1.7),
    mkChip('SKRIP', '#3776ab', '#ffffff', -0.42, 2.72, -1.85),
  ];
  const rsChips = [
    mkChip('CEPAT', '#e8762c', '#ffffff', 1.88, 2.62, -1.7),
    mkChip('AMAN MEMORI', '#b3541e', '#ffffff', 1.95, 2.05, -1.55),
    mkChip('SISTEM', '#8c4517', '#ffd9a0', 1.88, 1.5, -1.7),
    mkChip('GAME', '#e8762c', '#ffffff', 0.42, 2.72, -1.85),
  ];

  // ---------- analogi: sepeda santai vs mobil balap (mini, lantai) ----------
  const bike = new THREE.Group(); bike.position.set(-2.5, 0, 0.9); bike.rotation.y = 0.5; scene.add(bike);
  const wheelGeo = new THREE.TorusGeometry(0.34, 0.035, 10, 28);
  const bikeWheels = [];
  [-0.42, 0.42].forEach((x) => {
    const w = add(wheelGeo, MAT.metalDark, x, 0.34, 0, bike);
    bikeWheels.push(w);
    for (let i = 0; i < 3; i++) {
      const spoke = add(box(0.03, 0.64, 0.03), MAT.metal, x, 0.34, 0, bike);
      spoke.rotation.z = i * Math.PI / 3; spoke.castShadow = false;
    }
  });
  const bikeFrame = std({ color: '#3776ab', roughness: 0.35, metalness: 0.6 });
  const tube = (a, b, mat, parent, r = 0.032) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(cyl(r, r, dir.length(), 8), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    m.castShadow = true; parent.add(m); return m;
  };
  tube(new THREE.Vector3(-0.42, 0.34, 0), new THREE.Vector3(-0.08, 0.78, 0), bikeFrame, bike);
  tube(new THREE.Vector3(-0.08, 0.78, 0), new THREE.Vector3(0.34, 0.72, 0), bikeFrame, bike);
  tube(new THREE.Vector3(0.34, 0.72, 0), new THREE.Vector3(0.42, 0.34, 0), bikeFrame, bike);
  tube(new THREE.Vector3(-0.42, 0.34, 0), new THREE.Vector3(0.02, 0.36, 0), bikeFrame, bike);
  tube(new THREE.Vector3(0.02, 0.36, 0), new THREE.Vector3(0.34, 0.72, 0), bikeFrame, bike);
  tube(new THREE.Vector3(0.02, 0.36, 0), new THREE.Vector3(-0.08, 0.78, 0), bikeFrame, bike);
  add(box(0.3, 0.06, 0.16), std({ color: '#5c3a22', roughness: 0.8 }), -0.1, 0.83, 0, bike); // sadel
  add(box(0.05, 0.05, 0.44), MAT.metalDark, 0.37, 0.8, 0, bike); // setang
  add(cyl(0.11, 0.11, 0.05, 16), std({ color: '#ffd94d', roughness: 0.5 }), 0.48, 0.62, 0, bike).rotation.x = Math.PI / 2; // keranjang? bel
  bike.visible = false; bike.scale.setScalar(0.78);
  const car = new THREE.Group(); car.position.set(2.6, 0, 0.95); car.rotation.y = -0.55; scene.add(car);
  const carPaint = std({ color: '#e8762c', roughness: 0.22, metalness: 0.55 });
  add(box(1.5, 0.34, 0.72), carPaint, 0, 0.36, 0, car);
  const carNose = add(box(0.55, 0.2, 0.62), carPaint, 0.92, 0.28, 0, car); carNose.rotation.z = -0.12;
  const carCabin = add(box(0.72, 0.34, 0.62), MAT.glass, -0.12, 0.68, 0, car); carCabin.castShadow = false;
  add(box(0.8, 0.07, 0.66), carPaint, -0.12, 0.88, 0, car);
  add(box(0.1, 0.3, 0.78), MAT.blackPlastic, -0.82, 0.62, 0, car); // spoiler
  add(box(0.34, 0.06, 0.84), MAT.blackPlastic, -0.86, 0.8, 0, car);
  add(box(1.52, 0.09, 0.2), std({ color: '#ffffff', roughness: 0.4 }), 0, 0.56, 0, car); // garis balap
  const carWheels = [];
  [[-0.52, 0.37], [0.55, 0.37], [-0.52, -0.37], [0.55, -0.37]].forEach(([x, z]) => {
    const w = add(cyl(0.21, 0.21, 0.14, 20), MAT.blackPlastic, x, 0.21, z, car);
    w.rotation.x = Math.PI / 2; carWheels.push(w);
    const hub = add(cyl(0.1, 0.1, 0.15, 14), MAT.metal, x, 0.21, z, car);
    hub.rotation.x = Math.PI / 2; carWheels.push(hub);
  });
  // sabuk pengaman melintang di kabin
  const belt = add(box(0.09, 0.62, 0.03), std({ color: '#c62f24', roughness: 0.8 }), -0.12, 0.68, 0.33, car);
  belt.rotation.z = 0.6;
  car.visible = false; car.scale.setScalar(0.74);
  // garis kecepatan mobil (muncul saat melesat)
  const speedLines = [];
  for (let i = 0; i < 8; i++) {
    const l = add(box(0.7 + (i % 3) * 0.3, 0.035, 0.035),
      new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0 }),
      3.6, 0.3 + i * 0.13, 0.95 + (i % 2) * 0.3 - 0.15);
    l.castShadow = false; speedLines.push(l);
  }
  // tanaman besar foreground kanan + sofa kecil kiri foreground
  const bigPlant = new THREE.Group(); bigPlant.position.set(3.55, 0, 1.35); scene.add(bigPlant);
  add(cyl(0.34, 0.27, 0.55, 16), std({ color: '#8c5a3a', roughness: 0.8 }), 0, 0.28, 0, bigPlant);
  const bigLeaves = [];
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9;
    const leaf = add(sph(0.3, 12), i % 2 ? MAT.leaf2 : MAT.leaf,
      Math.cos(a) * 0.3, 1.05 + (i % 3) * 0.24, Math.sin(a) * 0.3, bigPlant);
    leaf.scale.set(0.5, 1.35, 0.5); leaf.rotation.z = Math.cos(a) * 0.45; leaf.rotation.x = -Math.sin(a) * 0.45;
    bigLeaves.push(leaf);
  }
  const sofa = new THREE.Group(); sofa.position.set(-3.6, 0, 1.5); sofa.rotation.y = 0.62; scene.add(sofa);
  add(box(1.7, 0.5, 0.8), MAT.fabric, 0, 0.42, 0, sofa);
  add(box(1.7, 0.75, 0.24), MAT.fabric, 0, 0.85, -0.32, sofa);
  [-0.78, 0.78].forEach((x) => add(box(0.26, 0.62, 0.8), MAT.fabric, x, 0.62, 0, sofa));
  const cushion = add(box(0.5, 0.5, 0.16), std({ color: '#ffd94d', roughness: 0.95 }), -0.4, 0.78, -0.18, sofa);
  cushion.rotation.z = 0.18;
  const cushion2 = add(box(0.5, 0.5, 0.16), std({ color: '#d96c8c', roughness: 0.95 }), 0.42, 0.78, -0.18, sofa);
  cushion2.rotation.z = -0.14;

  // ---------- karakter 2D editorial di dalam dunia 3D ----------
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.4, 28),
      new THREE.MeshBasicMaterial({ color: '#0a0c16', transparent: true, opacity: 0.5, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, w, h };
  };
  const sila = mkChar(1.06, 1.77);
  const friend1 = mkChar(0.96, 1.62);
  friend1.def = { name: 'Salsa', skin: '#e8b48c', shirt: '#d96c8c', hair: '#3a2415', seed: 57, beanie: '#e8762c' };
  const friend2 = mkChar(0.98, 1.66);
  friend2.def = { name: 'Kenzo', skin: '#d9a05b', shirt: '#14161c', hair: '#141419', seed: 67, kenzo: true };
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
    g.lineWidth = 15; g.strokeStyle = 'rgba(10,14,28,0.92)'; g.strokeText(word, 700, 260);
    g.fillStyle = color; g.fillText(word, 700, 260);
    g.shadowBlur = 0; g.globalAlpha = 1; giant.tex.needsUpdate = true;
  }
  const GIANTS = [
    { word: 'PYTHON!', a: 40, b: 150, color: '#ffd94d', glow: '#3776ab', x: -0.95, y: 3.05, z: -2.2, s: 0.27 },
    { word: 'RUST!', a: 226, b: 320, color: '#ffab6b', glow: '#e8762c', x: 0.95, y: 3.05, z: -2.2, s: 0.30 },
    { word: 'VS', a: 1046, b: 1128, color: '#ffffff', glow: '#c62f24', x: 0, y: 2.7, z: -2.3, s: 0.24 },
  ];
  const card = mkCanvasPlane(2.6, 1.3, 1000, 500);
  function drawCard(alpha) {
    const g = card.canvas.getContext('2d');
    g.clearRect(0, 0, 1000, 500);
    if (alpha <= 0.01) { card.tex.needsUpdate = true; card.mesh.visible = false; return; }
    card.mesh.visible = true; g.globalAlpha = alpha;
    g.shadowColor = 'rgba(5,8,20,0.55)'; g.shadowBlur = 34; g.shadowOffsetY = 12;
    g.beginPath(); g.roundRect(40, 40, 920, 420, 54);
    g.fillStyle = '#171d33'; g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = '#46538a'; g.lineWidth = 10; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd94d'; g.font = '900 88px system-ui, sans-serif';
    g.fillText('Sesuai kebutuhan!', 500, 176);
    g.fillStyle = '#ffab6b'; g.font = '900 76px system-ui, sans-serif';
    g.fillText('pakai keduanya', 500, 292);
    g.fillStyle = '#aebadd'; g.font = '700 50px system-ui, sans-serif';
    g.fillText('Python santai • Rust kencang', 500, 398);
    g.globalAlpha = 1; card.tex.needsUpdate = true;
  }
  // kilau bintang ending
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
  const sparkRng = P.rng(239);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.MeshBasicMaterial({ map: sparkTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.castShadow = false; scene.add(m);
    sparkles.push({ m, ph: sparkRng(), a: sparkRng() * Math.PI * 2, r: 0.6 + sparkRng() * 0.9,
      y: 1.4 + sparkRng() * 1.1 });
  }

  // ---------- gambar sila ----------
  const INK = '#12241a';
  function drawSila(f, pose) {
    const g = sila.canvas.getContext('2d');
    g.clearRect(0, 0, 600, 1000);
    const id = idle(f, 5);
    const sit = pose.sit ?? 1;
    const bob = id.bob * 60 + Math.sin(f * 0.045) * 3 + (pose.happyBounce || 0);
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
    if (sit > 0.5) {
      limb(262, 648, 226, 726, 70, '#1c1d22'); limb(226, 726, 232, 896, 62, '#1c1d22');
      limb(338, 648, 374, 726, 70, '#1c1d22'); limb(374, 726, 368, 896, 62, '#1c1d22');
      rrect(176, 892, 112, 46, 16, '#141419'); rrect(314, 892, 112, 46, 16, '#141419');
      g.fillStyle = '#f5f8f5'; g.fillRect(176, 924, 112, 13); g.fillRect(314, 924, 112, 13);
    } else {
      limb(256, 620, 246, 866, 68, '#1c1d22'); limb(344, 620, 354, 866, 68, '#1c1d22');
      rrect(192, 868, 106, 46, 16, '#141419'); rrect(302, 868, 106, 46, 16, '#141419');
      g.fillStyle = '#f5f8f5'; g.fillRect(192, 900, 106, 13); g.fillRect(302, 900, 106, 13);
    }
    const typePh = pose.typePh || 0;
    const handAt = (side, kind) => {
      const s = side === 'L' ? -1 : 1, sx = 300 + s * 94;
      switch (kind) {
        case 'up': return [sx + s * 66, 238];
        case 'point': return [sx + s * 148, 392];
        case 'open': return [sx + s * 122, 528];
        case 'type': {
          const tap = Math.sin(typePh * Math.PI * 2 + (side === 'L' ? 0 : Math.PI));
          return [300 + s * 92, 628 - Math.max(0, tap) * 22];
        }
        case 'chin': return [300 + s * 40, 372];
        case 'tos': return [300 + s * 168, 210];
        case 'shrug': return [sx + s * 108, 452];
        default: return [sx + s * 46, 616];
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
    g.fillStyle = 'rgba(140,190,255,0.28)'; g.fillRect(-104, -104, 36, 216); // rim layar Python
    g.fillStyle = 'rgba(255,150,80,0.28)'; g.fillRect(72, -104, 32, 216);  // rim layar Rust
    if (pose.expr === 'joy') {
      g.fillStyle = 'rgba(255,140,90,0.35)';
      g.beginPath(); g.ellipse(-62, 52, 30, 18, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(62, 52, 30, 18, 0, 0, 7); g.fill();
    }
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
      if (expr === 'joy') {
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
    if (pose.talk) {
      const open = 10 + Math.abs(Math.sin(f * 0.55)) * 17;
      g.beginPath(); g.ellipse(look * 0.5, 68, 21, open, 0, 0, 7);
      g.fillStyle = '#5c2e1e'; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(look * 0.5, 68 + open * 0.45, 12, open * 0.4, 0, 0, 7);
      g.fillStyle = '#d96c6c'; g.fill();
    } else if (expr === 'joy' || expr === 'calm' || expr === 'smile') {
      g.beginPath(); g.arc(look * 0.5, 54, expr === 'joy' ? 38 : 30, Math.PI * 0.14, Math.PI * 0.86); g.stroke();
      if (expr === 'joy') { g.beginPath(); g.arc(look * 0.5, 60, 30, Math.PI * 0.2, Math.PI * 0.8);
        g.fillStyle = '#5c2e1e'; g.fill(); }
    } else if (expr === 'curious') {
      g.beginPath(); g.ellipse(look * 0.5, 74, 13, 15, 0, 0, 7);
      g.fillStyle = '#5c2e1e'; g.fill();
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
    gr.addColorStop(0, 'rgba(120,175,255,0.20)');
    gr.addColorStop(0.55, 'rgba(120,175,255,0)');
    gr.addColorStop(1, 'rgba(255,140,70,0.20)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    sila.tex.needsUpdate = true;
  }

  // teman generik 2D (bukan anime): menonton / tepuk tangan / tertawa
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
    limb(262, 648, 224, 728, 68, '#1c1d22'); limb(224, 728, 230, 896, 60, '#1c1d22');
    limb(338, 648, 376, 728, 68, '#1c1d22'); limb(376, 728, 370, 896, 60, '#1c1d22');
    g.fillStyle = '#f5f8f5';
    g.beginPath(); g.roundRect(172, 890, 116, 48, 16); g.fill();
    g.beginPath(); g.roundRect(312, 890, 116, 48, 16); g.fill();
    g.strokeStyle = '#1c1410'; g.lineWidth = 7;
    g.beginPath(); g.roundRect(172, 890, 116, 48, 16); g.stroke();
    g.beginPath(); g.roundRect(312, 890, 116, 48, 16); g.stroke();
    const clap = act === 'clap' ? Math.sin(f * 0.55 + d.seed) * 26 : 0;
    const talkBob = Math.sin(f * 0.5 + d.seed) * 14;
    const nod = act === 'listen' ? Math.abs(Math.sin(f * 0.14 + d.seed)) * 12 : 0;
    const armPose = {
      watch: [[206, 600], [430, 470 + Math.sin(f * 0.08 + d.seed) * 18]],
      point: [[206, 600], [472, 404]],
      clap: [[268 - clap, 470], [332 + clap, 470]],
      laugh: [[188, 470], [412, 470]],
      idle: [[196, 612], [404, 612]],
      talk: [[128, 400 + talkBob], [404, 600]],
      talkOpen: [[150, 500 + talkBob], [452, 500 - talkBob]],
      listen: [[214, 606], [392, 606]],
      shrug: [[150, 452], [452, 452]],
      tos: [[132, 214], [404, 600]],
      chin: [[262, 378], [404, 600]],
    }[act] || [[196, 612], [404, 612]];
    g.beginPath();
    g.moveTo(214, 366); g.quadraticCurveTo(300, 336, 386, 366);
    g.quadraticCurveTo(400, 530, 392, 652); g.quadraticCurveTo(300, 676, 208, 652);
    g.quadraticCurveTo(200, 530, 214, 366); g.closePath();
    g.fillStyle = d.shirt; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 10; g.stroke();
    if (d.kenzo) {
      g.strokeStyle = '#22c8f0'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(300, 372); g.lineTo(300, 640); g.stroke();
      g.beginPath(); g.moveTo(238, 452); g.quadraticCurveTo(300, 486, 362, 452); g.stroke();
      g.strokeStyle = 'rgba(34,200,240,0.65)'; g.lineWidth = 6;
      g.beginPath(); g.roundRect(248, 556, 104, 74, 18); g.stroke();
    }
    limb(212, 410, armPose[0][0], armPose[0][1], 52, d.shirt);
    limb(388, 410, armPose[1][0], armPose[1][1], 52, d.shirt);
    [armPose[0], armPose[1]].forEach(([hx, hy]) => {
      g.beginPath(); g.arc(hx, hy, 25, 0, 7); g.fillStyle = d.skin; g.fill();
      g.strokeStyle = '#1c1410'; g.lineWidth = 7; g.stroke();
    });
    g.save(); g.translate(0, nod);
    g.beginPath(); g.roundRect(206, 128, 188, 200, 54);
    g.fillStyle = d.skin; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 9; g.stroke();
    const blink = blinkAt(f, d.seed);
    [-42, 42].forEach((dx) => {
      if (act === 'laugh' || act === 'clap') {
        g.strokeStyle = '#1c1410'; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.arc(300 + dx, 252, 20, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else if (blink > 0.6) {
        g.strokeStyle = '#1c1410'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(300 + dx - 19, 246); g.lineTo(300 + dx + 19, 246); g.stroke();
      } else {
        g.beginPath(); g.ellipse(300 + dx, 246, 20, 23, 0, 0, 7);
        g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 6; g.stroke();
        g.beginPath(); g.arc(300 + dx - 7, 250, 9, 0, 7); g.fillStyle = '#1a5a8c'; g.fill();
      }
    });
    g.strokeStyle = '#3a2a20'; g.lineWidth = 9; g.lineCap = 'round';
    if (act === 'talk' || act === 'talkOpen') {
      const open = 9 + Math.abs(Math.sin(f * 0.52 + 2)) * 16;
      g.beginPath(); g.ellipse(292, 300, 20, open, 0, 0, 7);
      g.fillStyle = '#5c2e1e'; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(292, 300 + open * 0.45, 11, open * 0.4, 0, 0, 7);
      g.fillStyle = '#d96c6c'; g.fill();
    } else if (act === 'laugh' || act === 'clap') {
      g.beginPath(); g.ellipse(300, 302, 26, 17, 0, 0, 7); g.fillStyle = '#5c2e1e'; g.fill();
    } else {
      g.beginPath(); g.moveTo(274, 300); g.quadraticCurveTo(300, 314, 326, 300); g.stroke();
    }
    if (d.beanie) {
      g.beginPath(); g.arc(300, 176, 100, Math.PI, 0); g.closePath();
      g.fillStyle = d.beanie; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 8; g.stroke();
      g.beginPath(); g.roundRect(196, 158, 208, 34, 14); g.fillStyle = '#c65a1e'; g.fill(); g.stroke();
      g.beginPath(); g.arc(300, 74, 20, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); g.stroke();
      g.fillStyle = d.hair; g.fillRect(206, 192, 26, 90); g.fillRect(368, 192, 26, 90);
    } else {
      g.beginPath();
      g.moveTo(202, 210); g.quadraticCurveTo(196, 108, 300, 104);
      g.quadraticCurveTo(404, 108, 398, 210); g.quadraticCurveTo(350, 158, 300, 166);
      g.quadraticCurveTo(250, 158, 202, 210); g.closePath();
      g.fillStyle = d.hair; g.fill(); g.strokeStyle = '#1c1410'; g.lineWidth = 8; g.stroke();
      if (d.kenzo) {
        g.beginPath();
        g.moveTo(318, 150); g.quadraticCurveTo(396, 160, 394, 252);
        g.quadraticCurveTo(356, 214, 330, 238); g.quadraticCurveTo(316, 196, 318, 150);
        g.closePath(); g.fillStyle = '#22a8f0'; g.fill();
        g.strokeStyle = '#1c1410'; g.lineWidth = 7; g.stroke();
      }
      // headphone neon-blue di leher (ciri Kenzo)
      g.beginPath(); g.arc(300, 352, 74, Math.PI * 0.15, Math.PI * 0.85);
      g.strokeStyle = '#2e9ee8'; g.lineWidth = 16; g.stroke();
      [-66, 66].forEach((dx) => {
        g.beginPath(); g.roundRect(300 + dx - 24, 380, 48, 62, 16);
        g.fillStyle = '#1c2c4a'; g.fill(); g.strokeStyle = '#2e9ee8'; g.lineWidth = 6; g.stroke();
      });
    }
    g.restore();
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, 0, 600, 0);
    gr.addColorStop(0, 'rgba(255,170,90,0.16)');
    gr.addColorStop(1, 'rgba(90,140,255,0.16)');
    g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    ch.tex.needsUpdate = true;
  }

  // ---------- kamera sinematik (durasi scene tidak sama rata) ----------
  // S1 hook VS 0-180 | whip -> S2 Python 180-420 | S3 ECU kode Python
  // 420-600 | whip -> S4 Rust 600-780 | S5 ECU kode Rust+compile 780-990 |
  // S6 analogi sepeda vs mobil 990-1140 | S7 kesimpulan crane 1140-1350
  const KEYS = [
    { f: 0,    p: [0, 2.2, 8.6],      l: [0, 1.6, -1.6] },    // establishing dua kursi + VS
    { f: 90,   p: [1.35, 1.9, 4.0],  l: [-0.7, 1.35, -0.7] },// OTS Kenzo -> sila bicara (L1)
    { f: 186,  p: [0.4, 1.9, 4.6],    l: [0, 1.6, -1.2] },    // reaksi / whip
    { f: 240,  p: [-1.35, 1.9, 4.0], l: [0.7, 1.35, -0.7] },// OTS sila -> Kenzo bicara (L2)
    { f: 330,  p: [-0.4, 1.9, 4.6],   l: [0, 1.6, -1.2] },
    { f: 386,  p: [1.2, 1.8, 3.5],  l: [-0.75, 1.4, -0.8] }, // ECU sila AI/data (L3)
    { f: 492,  p: [0.3, 1.95, 4.8],   l: [0, 1.65, -1.4] },
    { f: 548,  p: [-1.2, 1.8, 3.5], l: [0.75, 1.4, -0.8] },  // ECU Kenzo sistem/game (L4)
    { f: 652,  p: [1.3, 1.8, 4.1],    l: [-0.6, 1.35, -0.8] }, // sila ledek compile (L5)
    { f: 774,  p: [-1.3, 1.8, 4.1],   l: [0.6, 1.35, -0.8] },  // Kenzo balas kopi (L6)
    { f: 906,  p: [0, 1.45, 6.4],     l: [0, 1.35, -1.2] },   // low wide analogi
    { f: 990,  p: [-0.8, 1.55, 5.6],  l: [-0.3, 1.3, -1.0] }, // sepeda sila (L7)
    { f: 1080, p: [0.8, 1.55, 5.6],   l: [0.3, 1.3, -1.0] },  // mobil Kenzo (L8)
    { f: 1140, p: [0, 1.95, 5.2],     l: [0, 1.65, -1.2] },   // berdua kesimpulan (L9)
    { f: 1260, p: [0, 2.3, 6.8],      l: [0, 1.6, -1.4] },    // tos + kartu
    { f: 1350, p: [0, 3.6, 10.4],     l: [0, 1.45, -1.6] },   // crane pull-back
  ];
  function camAt(f) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++)
      if (f >= KEYS[i].f && f <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    camera.position.set(lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
  }

  const PY_TOTAL = PY_CODE.reduce((s, l) => s + l.length + 1, 0);
  const RS_TOTAL = RS_CODE.reduce((s, l) => s + l.length + 1, 0);
  let vsKey = '';

  function renderFrame(f) {
    camAt(f);
    const t = f / 30;

    // lingkungan hidup: tirai, daun, kipas PC, LED, lampu
    curtains.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.9 + i * 2.1) * 0.035; });
    plantLeaves.forEach((l, i) => { l.rotation.z = Math.cos(i * 0.9) * 0.5 + Math.sin(t * 1.6 + i) * 0.06; });
    bigLeaves.forEach((l, i) => { l.rotation.y = Math.sin(t * 1.1 + i * 1.3) * 0.08; });
    pcFan.rotation.x = f * 0.55;
    ledStrip.material.color.setHSL((0.58 + t * 0.05) % 1, 0.85, 0.62);
    lampGlow.material.opacity = 0.16 + Math.sin(t * 7.3) * 0.02;
    lampLight.intensity = 22 + Math.sin(t * 7.3) * 1.2;
    pyGlow.intensity = (f < 196 || (f >= 330 && f < 492) || (f >= 652 && f < 774) || (f >= 906 && f < 1014)) ? 14 : 8;
    rsGlow.intensity = ((f >= 196 && f < 330) || (f >= 492 && f < 652) || (f >= 774 && f < 906) || (f >= 1014 && f < 1140)) ? 14 : 8;
    // tombol keyboard menekan saat mengetik
    const typingNow = f < 650 || (f >= 1140);
    kbKeys.forEach((k, i) => {
      k.position.y = 0.055 - (typingNow && ((f * 7 + i * 13) % 29 === 0) ? 0.012 : 0);
    });

    // layar monitor: kode terketik + output + compile bar
    const pyChars = Math.round(PY_TOTAL * (0.15 + seg(f, 30, 180) * 0.55 + seg(f, 350, 480) * 0.3));
    drawScreen(monPy, PY_CODE, pyChars, f >= 170, null);
    const rsChars = Math.round(RS_TOTAL * (seg(f, 210, 320) * 0.5 + seg(f, 505, 640) * 0.5));
    const compilePct = f >= 665 && f < 765 ? seg(f, 665, 755) : null;
    drawScreen(monRs, RS_CODE, rsChars, f >= 765, f >= 765 ? null : compilePct);

    // papan skor VS: poin bertambah per keunggulan, seri di akhir
    const pyScore = (f >= 150 ? 1 : 0) + (f >= 450 ? 1 : 0) + (f >= 730 ? 1 : 0) + (f >= 970 ? 1 : 0);
    const rsScore = (f >= 290 ? 1 : 0) + (f >= 610 ? 1 : 0) + (f >= 860 ? 1 : 0) + (f >= 1080 ? 1 : 0);
    const glowSide = f >= 1140 ? '' : (f >= 196 && f < 330) || (f >= 492 && f < 652) || (f >= 774 && f < 906) || f >= 1014 ? 'rs' : 'py';
    const key = `${pyScore}|${rsScore}|${glowSide}`;
    if (key !== vsKey) { vsKey = key; drawVsBoard(pyScore, rsScore, glowSide); }

    // chip label pop per panel
    const chipAt = (chips, starts) => chips.forEach((chip, i) => {
      const ecuHide = 1;
      const s = pop(f, starts[i]) * (1 - seg(f, starts[i] + 150, starts[i] + 175)) * ecuHide;
      chip.mesh.visible = s > 0.02;
      chip.mesh.scale.setScalar(Math.max(0.001, s));
      chip.mesh.position.y += Math.sin(t * 2 + i * 1.7) * 0.0006;
      faceCam(chip.mesh, 0.85);
    });
    chipAt(pyChips, [356, 396, 436, 466]);
    chipAt(rsChips, [512, 552, 592, 622]);

    // analogi sepeda santai vs mobil balap
    const bikeIn = seg(f, 928, 972), carIn = seg(f, 1032, 1076);
    bike.visible = bikeIn > 0.01;
    bike.position.x = lerp(-4.2, -1.22, bikeIn);
    bike.position.z = 1.0;
    bikeWheels.forEach((w) => { w.rotation.z = -bike.position.x / 0.34; });
    car.visible = carIn > 0.01;
    const carDash = seg(f, 1086, 1112);
    car.position.x = lerp(4.6, 1.3, carIn) - carDash * 0.38;
    car.position.z = 1.0;
    carWheels.forEach((w) => { w.rotation.y = car.position.x / 0.21; });
    speedLines.forEach((l, i) => {
      l.material.opacity = carDash > 0 && carDash < 1 ? 0.75 : 0;
      l.position.x = car.position.x + 1.35 + (i % 3) * 0.42;
    });
    const analogyOut = seg(f, 1130, 1158);
    if (analogyOut > 0) {
      bike.position.x -= analogyOut * 2.4;
      car.position.x += analogyOut * 2.8;
      bike.visible = analogyOut < 1; car.visible = analogyOut < 1;
    }

    // dialog: sila kiri bela Python, Kenzo kanan bela Rust; mulut+gestur saat gilirannya,
    // angguk/eye-contact saat mendengar, tos di ending
    let pose, kAct;
    if (f < 196) { pose = { sit: 1, L: 'open', R: 'point', expr: 'smile', look: 0.95, headTilt: 3, talk: f >= 18 && f < 182 }; kAct = 'listen'; }
    else if (f < 330) { pose = { sit: 1, L: 'hang', R: 'chin', expr: 'curious', look: 0.95, headTilt: 4 }; kAct = f >= 204 && f < 318 ? 'talk' : 'listen'; }
    else if (f < 492) { pose = { sit: 1, L: 'point', R: 'open', expr: 'smile', look: 0.9, headTilt: -2, talk: f >= 342 && f < 483 }; kAct = 'listen'; }
    else if (f < 652) { pose = { sit: 1, L: 'hang', R: 'hang', expr: 'curious', look: 0.95, headTilt: 5 }; kAct = f >= 498 && f < 644 ? 'talkOpen' : 'listen'; }
    else if (f < 774) { pose = { sit: 1, L: 'shrug', R: 'shrug', expr: 'smug', look: 0.95, talk: f >= 657 && f < 760 }; kAct = f >= 720 ? 'chin' : 'listen'; }
    else if (f < 906) { pose = { sit: 1, L: 'hang', R: 'open', expr: 'smile', look: 0.95, happyBounce: f >= 855 ? Math.abs(Math.sin(t * 5)) * 6 : 0 }; kAct = f >= 780 && f < 893 ? 'talk' : 'listen'; }
    else if (f < 1014) { pose = { sit: 1, L: 'open', R: 'point', expr: 'smile', look: 0.6, talk: f >= 921 && f < 1003 }; kAct = 'listen'; }
    else if (f < 1140) { pose = { sit: 1, L: 'hang', R: 'hang', expr: 'curious', look: 0.95, headTilt: 4 }; kAct = f >= 1026 && f < 1104 ? 'talkOpen' : 'listen'; }
    else if (f < 1240) { pose = { sit: 1, L: 'up', R: 'up', expr: 'joy', look: 0.4, talk: f >= 1146 && f < 1235, happyBounce: Math.abs(Math.sin(t * 4.4)) * 7 }; kAct = f >= 1146 && f < 1235 ? 'talkOpen' : 'laugh'; }
    else { pose = { sit: 1, L: 'hang', R: 'tos', expr: 'joy', look: 0.95, happyBounce: Math.abs(Math.sin(t * 4)) * 5 }; kAct = 'tos'; }
    drawSila(f, pose);
    sila.mesh.position.set(-0.88, 0.94, -0.55);
    sila.blob.position.set(-0.88, 0.035, -0.5);
    faceCam(sila.mesh, 0.72);
    friend1.mesh.visible = false; friend1.blob.visible = false;
    drawPerson(friend2, f, kAct);
    friend2.mesh.position.set(0.88, 0.88, -0.55);
    friend2.blob.position.set(0.88, 0.035, -0.5);
    faceCam(friend2.mesh, 0.72);

    // kata raksasa kinetic
    let giantShown = false;
    for (const gt of GIANTS) {
      if (f >= gt.a && f <= gt.b) {
        const inA = seg(f, gt.a, gt.a + 14), outA = 1 - seg(f, gt.b - 16, gt.b);
        const alpha = Math.min(inA, outA);
        const sc = gt.s * (0.72 + inA * 0.28) * (1 + Math.sin((f - gt.a) * 0.22) * 0.012);
        giant.mesh.visible = alpha > 0.02;
        giant.mesh.position.set(gt.x, gt.y, gt.z);
        giant.mesh.scale.setScalar(sc / 0.42 * 0.42);
        giant.mesh.scale.set(sc * 2.38, sc * 2.38, 1);
        faceCam(giant.mesh, 0.9);
        drawGiant(gt.word, gt.color, gt.glow, alpha);
        giantShown = true;
        break;
      }
    }
    if (!giantShown) giant.mesh.visible = false;

    // kartu akhir + kilau
    const cardA = seg(f, 1246, 1270) * (1 - seg(f, 1328, 1350));
    card.mesh.position.set(0, 2.78, -2.35);
    card.mesh.scale.setScalar(0.8);
    faceCam(card.mesh, 0.9);
    drawCard(cardA);
    sparkles.forEach((s) => {
      const on = f >= 1146 ? seg(f, 1146, 1186) : 0;
      const tw = 0.5 + 0.5 * Math.sin(t * 5 + s.ph * 9);
      s.m.visible = on > 0.02;
      s.m.position.set(Math.cos(s.a + t * 0.35) * s.r, s.y + Math.sin(t * 1.8 + s.ph * 7) * 0.12,
        -1.9 + Math.sin(s.a + t * 0.35) * 0.4);
      s.m.scale.setScalar(Math.max(0.001, on * (0.55 + tw * 0.8)));
      s.m.material.opacity = on * (0.35 + tw * 0.6);
      faceCam(s.m, 1);
    });

    renderer.render(scene, camera);
  }
  return { renderFrame };
}
