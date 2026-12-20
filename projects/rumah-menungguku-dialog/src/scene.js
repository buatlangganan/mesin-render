// "Rumah yang Selalu Menungguku" — 55 dtk, 1650 frame, 1080x1920 30fps.
// Stylized 3D environment + karakter MANUSIA BIASA kartun 2D editorial
// (Arga 22th hoodie sage + ransel cokelat, Ibu ~50th blus biru + rok batik;
// BUKAN sila/Roblox, BUKAN anime/chibi). Tiga set bervolume dalam satu scene:
// rumah kampung+jalan bus (x~0), kamar kos malam (x~40), dapur rumah (x~80).
// Karakter plane canvas-texture DI DALAM scene 3D: kontak tanah, contact
// shadow, occlusion pohon/pagar/meja. Murni fungsi frame (deterministik).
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
  scene.background = new THREE.Color('#a8c8e0'); // pagi
  scene.fog = new THREE.Fog('#b8d0e4', 18, 55);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.08, 220);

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
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(${70 + rnd() * 40},${40 + rnd() * 26},16,${0.25 + rnd() * 0.4})`;
        g.lineWidth = 1 + rnd() * 2.4; g.beginPath();
        const y = p * 128 + rnd() * 128;
        g.moveTo(0, y);
        g.bezierCurveTo(150, y + (rnd() - 0.5) * 14, 340, y + (rnd() - 0.5) * 14, 512, y + (rnd() - 0.5) * 8);
        g.stroke();
      }
      g.fillStyle = 'rgba(50,28,10,0.8)'; g.fillRect(0, p * 128, 512, 4);
    }
  });
  const gentengTex = canvasTex(512, 512, (g) => { // atap genteng tanah liat
    const rnd = P.rng(19); g.fillStyle = '#8a4a34'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = c * 64 + (r % 2 ? 32 : 0) - 32, y = r * 64;
      const grad2 = g.createLinearGradient(x, y, x + 64, y);
      grad2.addColorStop(0, '#7c3f2c'); grad2.addColorStop(0.5, '#a85c3e'); grad2.addColorStop(1, '#743a28');
      g.fillStyle = grad2;
      g.beginPath(); g.roundRect(x + 3, y + 2, 58, 62, 14); g.fill();
      g.fillStyle = 'rgba(50,24,14,0.55)'; g.fillRect(x + 3, y + 56, 58, 7);
      g.fillStyle = `rgba(255,200,160,${0.05 + rnd() * 0.1})`; g.fillRect(x + 12, y + 6, 12, 44);
    }
  }, 4, 2);
  const plasterTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(23); g.fillStyle = '#f0e2c4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(${190 + rnd() * 50},${165 + rnd() * 44},${120 + rnd() * 40},${0.14 + rnd() * 0.24})`;
      g.fillRect(rnd() * 512, rnd() * 512, 3 + rnd() * 6, 3 + rnd() * 6);
    }
    g.fillStyle = 'rgba(150,120,80,0.35)'; g.fillRect(0, 486, 512, 26); // noda bawah dinding
  }, 2, 1);
  const grassTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(29); g.fillStyle = '#6f9e4e'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      g.strokeStyle = `rgba(${70 + rnd() * 60},${130 + rnd() * 70},${50 + rnd() * 40},0.7)`;
      g.lineWidth = 2; const x = rnd() * 512, y = rnd() * 512;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 8); g.stroke();
    }
    for (let i = 0; i < 26; i++) { // bunga kecil
      g.fillStyle = ['#f2d38a', '#e88ca0', '#ffffff'][i % 3];
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 3.4, 0, 7); g.fill();
    }
  }, 7, 5);
  const dirtTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(31); g.fillStyle = '#a07a52'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${120 + rnd() * 70},${88 + rnd() * 52},${54 + rnd() * 36},${0.2 + rnd() * 0.35})`;
      g.fillRect(rnd() * 512, rnd() * 512, 3 + rnd() * 7, 3 + rnd() * 7);
    }
  }, 3, 6);
  const asphaltTex = canvasTex(512, 256, (g) => {
    const rnd = P.rng(37); g.fillStyle = '#43464e'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = `rgba(${120 + rnd() * 80},${124 + rnd() * 80},${132 + rnd() * 80},${0.12 + rnd() * 0.25})`;
      g.fillRect(rnd() * 512, rnd() * 256, 2, 2);
    }
  }, 10, 2);
  const concreteTex = canvasTex(512, 512, (g) => {
    const rnd = P.rng(41); g.fillStyle = '#b8ab94'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(${140 + rnd() * 60},${128 + rnd() * 54},${104 + rnd() * 44},${0.16 + rnd() * 0.3})`;
      g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 5);
    }
    g.strokeStyle = 'rgba(96,84,64,0.6)'; g.lineWidth = 5;
    g.strokeRect(2, 2, 508, 508); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512);
    g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  }, 4, 2);
  const curtainTex = canvasTex(256, 256, (g) => {
    for (let x = 0; x < 256; x += 32) {
      const gr = g.createLinearGradient(x, 0, x + 32, 0);
      gr.addColorStop(0, '#c98a6a'); gr.addColorStop(0.5, '#f0c8a8'); gr.addColorStop(1, '#b87858');
      g.fillStyle = gr; g.fillRect(x, 0, 32, 256);
    }
    g.fillStyle = 'rgba(140,80,50,0.5)'; g.fillRect(0, 232, 256, 24);
  }, 1, 1);
  const cityNightTex = canvasTex(512, 512, (g) => { // kota malam di jendela kos
    const rnd = P.rng(53);
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#1c2440'); sky.addColorStop(0.7, '#2c3454'); sky.addColorStop(1, '#3c3a54');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(428, 74, 30, 0, 7); g.fill();
    g.fillStyle = '#2c3454'; g.beginPath(); g.arc(442, 64, 26, 0, 7); g.fill();
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,246,220,${0.3 + rnd() * 0.7})`; g.fillRect(rnd() * 512, rnd() * 240, 2.4, 2.4); }
    let x = -10;
    while (x < 512) {
      const bw = 52 + rnd() * 70, bh = 180 + rnd() * 260;
      g.fillStyle = ['#232a44', '#1e2438', '#2a3049'][Math.floor(rnd() * 3)];
      g.fillRect(x, 512 - bh, bw, bh);
      for (let wy = 512 - bh + 16; wy < 496; wy += 26)
        for (let wx = x + 9; wx < x + bw - 12; wx += 20) {
          g.fillStyle = rnd() > 0.45 ? '#ffd98a' : 'rgba(120,140,180,0.5)';
          g.fillRect(wx, wy, 11, 15);
        }
      x += bw + 6;
    }
  });
  const laptopTex = canvasTex(512, 320, (g) => { // layar laptop: kode + dokumen kerja
    g.fillStyle = '#1e2432'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#2c3548'; g.fillRect(0, 0, 512, 34);
    ['#e86a5c', '#f2c14e', '#5cc46a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(24 + i * 30, 17, 8, 0, 7); g.fill(); });
    const rnd = P.rng(59);
    const cols = ['#8fd0ff', '#ffd98a', '#a8e6a0', '#e8b4d8', '#c8d4e8'];
    for (let r = 0; r < 11; r++) {
      let x = 28 + (r % 3) * 34;
      const n = 2 + Math.floor(rnd() * 3);
      for (let s = 0; s < n && x < 460; s++) {
        const w = 40 + rnd() * 110;
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.beginPath(); g.roundRect(x, 56 + r * 24, Math.min(w, 480 - x), 11, 5); g.fill();
        x += w + 18;
      }
    }
  });
  const photoTex = canvasTex(256, 320, (g) => { // foto Ibu di meja kos (mini, gaya sama)
    const bg = g.createLinearGradient(0, 0, 0, 320);
    bg.addColorStop(0, '#f6ddae'); bg.addColorStop(1, '#e8b47e');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#7fae5e'; g.fillRect(0, 252, 256, 68);
    g.fillStyle = '#3a6ea5'; g.beginPath(); g.roundRect(58, 168, 140, 110, 34); g.fill(); // blus
    g.fillStyle = '#c98d64'; g.beginPath(); g.ellipse(128, 116, 52, 60, 0, 0, 7); g.fill(); // wajah
    g.fillStyle = '#4a423c'; g.beginPath(); g.arc(128, 50, 21, 0, 7); g.fill(); // sanggul
    g.fillStyle = '#8a8078'; g.beginPath(); g.arc(120, 44, 11, 0, 7); g.fill();
    g.fillStyle = '#4a423c'; g.beginPath(); g.ellipse(128, 76, 56, 34, 0, Math.PI, 0); g.fill(); // rambut
    g.fillStyle = '#2c2018';
    g.beginPath(); g.ellipse(108, 118, 6, 8, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(148, 118, 6, 8, 0, 0, 7); g.fill();
    g.strokeStyle = '#8a4a34'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.arc(128, 136, 22, 0.25, Math.PI - 0.25); g.stroke(); // senyum
    g.fillStyle = 'rgba(232,140,120,0.55)';
    g.beginPath(); g.ellipse(92, 140, 13, 8, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(164, 140, 13, 8, 0, 0, 7); g.fill();
  });
  const clockTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#f8f2e2'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.strokeStyle = '#5d4630'; g.lineWidth = 10; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.strokeStyle = '#3c2c1c'; g.lineWidth = i % 3 ? 5 : 9; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
      g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke();
    }
  });
  const busGlassTex = canvasTex(256, 192, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 192);
    gr.addColorStop(0, '#b9d6e2'); gr.addColorStop(0.55, '#7fa8bc'); gr.addColorStop(1, '#5d849c');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath(); g.moveTo(30, 192); g.lineTo(120, 0); g.lineTo(168, 0); g.lineTo(78, 192); g.closePath(); g.fill();
    g.fillStyle = 'rgba(44,58,72,0.55)'; g.fillRect(0, 150, 256, 42); // siluet kursi
  });
  const busGlassMat = new THREE.MeshBasicMaterial({ map: busGlassTex });
  const busSignTex = canvasTex(512, 96, (g) => {
    g.fillStyle = '#24303e'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#ffd98a'; g.font = '900 54px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('KOTA  •  MERANTAU', 256, 52);
  });

  const MAT = {
    wood: std({ map: woodTex, roughness: 0.82 }),
    woodDark: std({ map: woodTex, color: '#a8845f', roughness: 0.88 }),
    genteng: std({ map: gentengTex, roughness: 0.9 }),
    plaster: std({ map: plasterTex, roughness: 0.94 }),
    plasterBlue: std({ map: plasterTex, color: '#b9cdd8', roughness: 0.94 }),
    grass: std({ map: grassTex, roughness: 0.98 }),
    dirt: std({ map: dirtTex, roughness: 0.98 }),
    asphalt: std({ map: asphaltTex, roughness: 0.97 }),
    concrete: std({ map: concreteTex, roughness: 0.95 }),
    curtain: std({ map: curtainTex, roughness: 0.92, side: THREE.DoubleSide }),
    metal: std({ color: '#c8ccd2', roughness: 0.32, metalness: 0.88 }),
    metalDark: std({ color: '#5d6268', roughness: 0.45, metalness: 0.8 }),
    glass: std({ color: '#a8c8d8', roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.72 }),
    glassWarm: std({ color: '#ffd9a0', roughness: 0.12, transparent: true, opacity: 0.55, emissive: '#a86a28', emissiveIntensity: 0.55 }),
    ceramic: std({ color: '#f6f1e6', roughness: 0.22 }),
    leaf: toon({ color: '#4c8a3e' }),
    leaf2: toon({ color: '#5fa04a' }),
    leafDark: toon({ color: '#3a7034' }),
    trunk: std({ map: woodTex, color: '#8a6a4c', roughness: 0.95 }),
    terracotta: std({ color: '#b0603c', roughness: 0.85 }),
    busBody: std({ color: '#2e7d8c', roughness: 0.34, metalness: 0.25 }),
    busCream: std({ color: '#f2e6c8', roughness: 0.4, metalness: 0.15 }),
    tire: std({ color: '#22242a', roughness: 0.92 }),
    fabricBlue: std({ color: '#4a6ea8', roughness: 0.94 }),
    fabricSage: std({ color: '#8fae94', roughness: 0.94 }),
    blanket: std({ color: '#c96a5c', roughness: 0.96 }),
    pillow: std({ color: '#f4ead2', roughness: 0.96 }),
  };

  // ---------- pencahayaan (dianimasi per babak) ----------
  const hemi = new THREE.HemisphereLight('#cfe4f4', '#7a6a4e', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.0);
  sun.position.set(9, 10, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 13, bottom: -5, far: 60 });
  scene.add(sun); scene.add(sun.target);
  const kosLamp = new THREE.PointLight('#ffb36b', 0, 9, 1.7);
  kosLamp.position.set(38.35, 1.65, -1.15); scene.add(kosLamp);
  const dapurLamp = new THREE.PointLight('#ffc98a', 0, 10, 1.7);
  dapurLamp.position.set(80, 2.75, -0.9); scene.add(dapurLamp);
  const terasLamp = new THREE.PointLight('#ffbe78', 0, 8, 1.7);
  terasLamp.position.set(-0.4, 2.55, -1.15); scene.add(terasLamp);
  const sunBall = add(sph(1.5, 24), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), 13, 7.5, -34);
  sunBall.castShadow = false;
  const moonBall = add(sph(0.9, 24), new THREE.MeshBasicMaterial({ color: '#f4ecd8', transparent: true, opacity: 0 }), 48, 8.8, -30);
  moonBall.castShadow = false;

  // ================= SET 1: RUMAH KAMPUNG + JALAN (x~0) =================
  const house = new THREE.Group(); scene.add(house);
  const ground = add(box(76, 0.12, 30), MAT.grass, 0, -0.06, -4, house); ground.castShadow = false;
  // jalan aspal di depan rumah + marka
  const road = add(box(76, 0.1, 3.6), MAT.asphalt, 0, -0.02, 5.6, house); road.castShadow = false;
  for (let i = 0; i < 36; i++) {
    const dash = add(box(1.2, 0.02, 0.15), new THREE.MeshBasicMaterial({ color: '#e8d98a' }), -35 + i * 2, 0.045, 5.6, house);
    dash.castShadow = false;
  }
  const sidewalk = add(box(76, 0.16, 0.9), MAT.concrete, 0, 0.02, 3.55, house); sidewalk.castShadow = false;
  // jalan setapak tanah teras -> gerbang -> trotoar
  const path = add(box(1.5, 0.05, 4.6), MAT.dirt, -0.4, 0.015, 1.15, house); path.castShadow = false;
  for (let i = 0; i < 5; i++) { // batu pijakan
    const st = add(cyl(0.27, 0.3, 0.07, 9), MAT.concrete, -0.4 + (i % 2 ? 0.16 : -0.16), 0.05, -0.1 + i * 0.82, house);
    st.scale.z = 0.78;
  }
  // badan rumah bervolume
  add(box(6.6, 3.3, 3.4), MAT.plaster, -0.4, 1.65, -3.9, house);
  add(box(6.9, 0.32, 3.7), MAT.concrete, -0.4, 0.16, -3.9, house); // fondasi
  // atap genteng: prisma segitiga (extrude) + bubungan
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.9, 0); roofShape.lineTo(3.9, 0); roofShape.lineTo(0, 1.85); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 4.3, bevelEnabled: false });
  const roof = add(roofGeo, MAT.genteng, -0.4, 3.28, -6.05, house);
  const ridge = add(cyl(0.11, 0.11, 4.05, 10), MAT.terracotta, -0.4, 5.1, -3.95, house);
  ridge.rotation.x = Math.PI / 2;
  // lisplang kayu bawah atap depan
  const eave = add(box(7.9, 0.14, 0.18), MAT.woodDark, -0.4, 3.3, -1.68, house);
  // teras: lantai ubin naik, tiang, atap teras miring
  add(box(5.6, 0.2, 1.9), MAT.concrete, -0.4, 0.1, -1.28, house);
  add(box(5.6, 0.14, 0.5), MAT.concrete, -0.4, 0.04, -0.12, house); // anak tangga
  [-2.95, 2.15].forEach((x) => {
    add(cyl(0.09, 0.11, 2.5, 10), MAT.wood, x, 1.45, -0.52, house);
    add(box(0.3, 0.16, 0.3), MAT.woodDark, x, 2.62, -0.52, house); // kapital tiang
  });
  const terasRoof = add(box(6.0, 0.12, 2.3), MAT.genteng, -0.4, 2.86, -1.28, house);
  terasRoof.rotation.x = 0.16;
  // pintu kayu berbingkai (pivot untuk dibuka S6) + lubang gelap di belakang
  add(box(1.14, 2.3, 0.1), new THREE.MeshBasicMaterial({ color: '#2c1e12' }), -0.4, 1.35, -2.16, house).castShadow = false;
  add(box(1.3, 2.46, 0.14), MAT.woodDark, -0.4, 1.38, -2.2, house);
  const doorPivot = new THREE.Group(); doorPivot.position.set(-0.92, 0.2, -2.1); house.add(doorPivot);
  const door = add(box(1.04, 2.28, 0.09), MAT.wood, 0.52, 1.14, 0, doorPivot);
  add(box(0.78, 0.85, 0.04), MAT.woodDark, 0.52, 1.72, 0.06, doorPivot); // panel atas
  add(box(0.78, 0.85, 0.04), MAT.woodDark, 0.52, 0.62, 0.06, doorPivot); // panel bawah
  add(sph(0.055, 10), MAT.metal, 0.92, 1.12, 0.1, doorPivot); // gagang
  // jendela berbingkai + kaca + tirai (kiri & kanan pintu)
  const windowUnit = (x, parent, warm = false) => {
    const g = new THREE.Group(); g.position.set(x, 1.95, -2.16); parent.add(g);
    add(box(1.34, 1.5, 0.14), MAT.woodDark, 0, 0, 0, g);
    const gl = add(box(1.14, 1.3, 0.06), warm ? MAT.glassWarm : MAT.glass, 0, 0, 0.05, g);
    gl.castShadow = false;
    add(box(0.07, 1.3, 0.05), MAT.woodDark, 0, 0, 0.09, g);
    add(box(1.14, 0.07, 0.05), MAT.woodDark, 0, 0.1, 0.09, g);
    const cur = add(box(0.34, 1.26, 0.04), MAT.curtain, -0.38, 0, 0.1, g); cur.castShadow = false;
    const cur2 = add(box(0.34, 1.26, 0.04), MAT.curtain, 0.38, 0, 0.1, g); cur2.castShadow = false;
    add(box(1.5, 0.1, 0.3), MAT.wood, 0, -0.8, 0.08, g); // ambang
    return g;
  };
  const winL = windowUnit(-2.35, house), winR = windowUnit(1.55, house);
  // lampu teras gantung
  const terasBulb = new THREE.Group(); terasBulb.position.set(-0.4, 2.78, -1.15); house.add(terasBulb);
  add(cyl(0.015, 0.015, 0.34, 6), MAT.metalDark, 0, -0.17, 0, terasBulb);
  const bulbMesh = add(sph(0.085, 12), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }), 0, -0.42, 0, terasBulb);
  bulbMesh.castShadow = false;
  add(cyl(0.02, 0.17, 0.14, 12), MAT.metalDark, 0, -0.3, 0, terasBulb);
  // pot tanaman di teras + semak bunga
  const potPlant = (x, z, s = 1, parent = house) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    add(cyl(0.2 * s, 0.14 * s, 0.34 * s, 12), MAT.terracotta, 0, 0.17 * s, 0, g);
    add(cyl(0.23 * s, 0.23 * s, 0.07 * s, 12), MAT.terracotta, 0, 0.36 * s, 0, g);
    const crowns = [];
    [[0, 0.72, 0, 0.3], [0.2, 0.58, 0.08, 0.21], [-0.2, 0.6, -0.06, 0.2]].forEach(([cx, cy, cz, r], i) => {
      const c = add(sph(r * s, 14), i % 2 ? MAT.leaf2 : MAT.leaf, cx * s, cy * s, cz * s, g);
      c.scale.y = 0.85; crowns.push(c);
    });
    const rnd = P.rng((x * 37 + z * 91) | 0);
    for (let i = 0; i < 7; i++) {
      const fl = add(sph(0.045 * s, 8), toon({ color: ['#e88ca0', '#f2d38a', '#e86a5c'][i % 3] }),
        (rnd() - 0.5) * 0.55 * s, (0.55 + rnd() * 0.4) * s, 0.16 * s + rnd() * 0.14 * s, g);
      fl.castShadow = false;
    }
    return { g, crowns };
  };
  const pots = [potPlant(-2.7, -0.85, 1.1), potPlant(1.95, -0.85, 1.0), potPlant(-1.75, -0.62, 0.8), potPlant(1.15, -0.62, 0.75)];
  pots[0].g.position.y = 0.2; pots[1].g.position.y = 0.2; pots[2].g.position.y = 0.2; pots[3].g.position.y = 0.2;
  // bangku kayu teras + sandal di dekat pintu
  add(box(1.5, 0.09, 0.42), MAT.wood, 1.9, 0.62, -1.85, house);
  [[1.3, -1.98], [2.5, -1.98], [1.3, -1.72], [2.5, -1.72]].forEach(([x, z]) => add(box(0.09, 0.42, 0.09), MAT.woodDark, x, 0.4, z, house));
  // pagar kayu depan (celah gerbang di path) — occlusion foreground
  const fence = (x0, x1) => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.34));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      add(box(0.11, 0.78, 0.05), MAT.wood, x, 0.39, 2.75, house);
      const tip = add(cyl(0.001, 0.085, 0.15, 4), MAT.wood, x, 0.85, 2.75, house);
      tip.rotation.y = Math.PI / 4;
    }
    add(box(x1 - x0, 0.09, 0.04), MAT.woodDark, (x0 + x1) / 2, 0.6, 2.71, house);
    add(box(x1 - x0, 0.09, 0.04), MAT.woodDark, (x0 + x1) / 2, 0.3, 2.71, house);
  };
  fence(-6.4, -1.35); fence(0.55, 6.4);
  add(box(0.14, 0.95, 0.14), MAT.woodDark, -1.3, 0.48, 2.75, house); // tiang gerbang
  add(box(0.14, 0.95, 0.14), MAT.woodDark, 0.5, 0.48, 2.75, house);
  // pohon: FG kanan (occlusion), BG kiri, pohon jalan
  const tree = (x, z, s = 1, parent = house) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    const trunk = add(cyl(0.11 * s, 0.2 * s, 2.5 * s, 9), MAT.trunk, 0, 1.25 * s, 0, g);
    trunk.rotation.z = 0.04;
    const crowns = [];
    [[0, 3.25, 0, 1.2], [0.72, 2.7, 0.2, 0.85], [-0.7, 2.85, -0.16, 0.78], [0.12, 3.85, -0.24, 0.82], [-0.35, 3.5, 0.3, 0.66]]
      .forEach(([cx, cy, cz, r], i) => {
        const c = add(sph(r * s, 18), [MAT.leaf, MAT.leaf2, MAT.leafDark][i % 3], cx * s, cy * s, cz * s, g);
        c.scale.y = 0.86; crowns.push(c);
      });
    return { g, crowns };
  };
  const fgTree = tree(7.7, 2.1, 1.05);
  const bgTree = tree(-5.6, -2.6, 1.35);
  tree(6.8, -1.8, 1.05); tree(-8.6, 0.6, 1.2); tree(9.5, 1.2, 1.25);
  // rumah tetangga BG + bukit + awan
  const neighbor = (x, z, w, h, mat, roofCol) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); house.add(g);
    add(box(w, h, 3), mat, 0, h / 2, 0, g).castShadow = false;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2 - 0.4, 0); sh.lineTo(w / 2 + 0.4, 0); sh.lineTo(0, h * 0.52); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }),
      std({ map: gentengTex, color: roofCol, roughness: 0.9 }), 0, h, -1.8, g).castShadow = false;
    add(box(0.8, 1.7, 0.08), MAT.woodDark, -w / 4, 0.85, 1.52, g).castShadow = false;
    add(box(0.9, 0.9, 0.08), MAT.glassWarm, w / 4, h * 0.58, 1.52, g).castShadow = false;
    return g;
  };
  neighbor(-8.8, -6.5, 4.6, 2.9, MAT.plasterBlue, '#c8a888');
  neighbor(7.9, -7.2, 5.0, 3.1, std({ map: plasterTex, color: '#e8c8b0', roughness: 0.94 }), '#b89878');
  neighbor(-14.5, -8.5, 5.4, 3.3, MAT.plaster, '#c0a080');
  neighbor(14.8, -9, 5.6, 3.4, MAT.plasterBlue, '#c8a888');
  [[-13, -19, 9, 3.4], [2, -22, 12, 4.4], [15, -19, 9, 3.2]].forEach(([x, z, r, h]) => {
    const hill = add(sph(r, 20), toon({ color: '#5d8a52' }), x, -r + h, z, house);
    hill.castShadow = false; hill.scale.z = 0.55;
  });
  const clouds = [];
  [[-9, 8.6, -26, 1.5], [4, 9.8, -28, 1.9], [12, 8.2, -25, 1.3], [-16, 9.4, -27, 1.2]].forEach(([x, y, z, s]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); house.add(g);
    const cm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 });
    [[0, 0, 0, 1.15], [1.15, -0.16, 0, 0.82], [-1.1, -0.2, 0, 0.76], [0.4, 0.34, 0, 0.8]].forEach(([cx, cy, cz, r]) => {
      const c = add(sph(r * s, 16), cm, cx * s, cy * s, cz, g);
      c.castShadow = false; c.scale.y = 0.55;
    });
    clouds.push({ g, x, sp: 0.12 + s * 0.05 });
  });
  // tiang listrik + kabel + papan halte
  const pole = (x, z) => {
    add(cyl(0.07, 0.09, 5.6, 8), MAT.trunk, x, 2.8, z, house);
    add(box(1.5, 0.09, 0.09), MAT.woodDark, x, 5.25, z, house);
  };
  pole(-7.5, 3.3); pole(7.5, 3.3);
  const wireMat = new THREE.LineBasicMaterial({ color: '#2c2c34', transparent: true, opacity: 0.75 });
  [-0.65, 0, 0.65].forEach((off) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push(new THREE.Vector3(lerp(-7.5 + off, 7.5 + off, t), 5.25 - Math.sin(t * Math.PI) * 0.55, 3.3));
    }
    house.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  });
  add(cyl(0.045, 0.045, 2.5, 8), MAT.metalDark, 4.6, 1.25, 3.35, house);
  const halteSign = add(box(0.95, 0.62, 0.06), std({ color: '#2e7d8c', roughness: 0.5 }), 4.6, 2.55, 3.35, house);
  const halteTex = canvasTex(256, 168, (g) => {
    g.fillStyle = '#2e7d8c'; g.fillRect(0, 0, 256, 168);
    g.fillStyle = '#ffffff'; g.font = '900 62px system-ui, sans-serif';
    g.textAlign = 'center'; g.fillText('BUS', 128, 76);
    g.font = '700 34px system-ui, sans-serif'; g.fillText('halte', 128, 128);
  });
  const halteFace = add(box(0.9, 0.58, 0.02), new THREE.MeshBasicMaterial({ map: halteTex }), 4.6, 2.55, 3.39, house);
  halteFace.castShadow = false;

  // ---------- BUS antarkota (badan, jendela, pintu, roda berputar) ----------
  const bus = new THREE.Group(); scene.add(bus);
  add(box(6.4, 1.55, 2.0), MAT.busBody, 0, 1.32, 0, bus); // badan bawah
  add(box(6.4, 0.34, 2.02), MAT.busCream, 0, 0.72, 0, bus); // strip krem
  add(box(6.25, 0.95, 1.92), MAT.busBody, 0, 2.55, 0, bus); // kabin atas
  const busRoof = add(cyl(1.0, 1.0, 6.25, 18), MAT.busCream, 0, 3.0, 0, bus);
  busRoof.rotation.z = Math.PI / 2; busRoof.scale.set(1, 1, 0.34);
  // jendela samping (sisi kamera z+) + kusen
  for (let i = 0; i < 5; i++) {
    const wx = -2.55 + i * 1.14;
    [0.97, -0.97].forEach((wz) => {
      add(box(0.98, 0.8, 0.06), MAT.metalDark, wx, 2.58, wz, bus);
      const gl = add(box(0.88, 0.7, 0.04), busGlassMat, wx, 2.58, wz * 1.03, bus); gl.castShadow = false;
    });
  }
  add(box(6.42, 0.2, 2.03), std({ color: '#e8762c', roughness: 0.42 }), 0, 1.98, 0, bus); // strip oranye
  // pintu depan sisi rumah (z-, menghadap halte) + tangga
  add(box(0.92, 2.05, 0.07), MAT.metalDark, 2.62, 1.62, -0.99, bus);
  const busDoorGlass = add(box(0.8, 1.9, 0.05), busGlassMat, 2.62, 1.66, -1.02, bus); busDoorGlass.castShadow = false;
  add(box(0.05, 1.9, 0.06), MAT.metalDark, 2.62, 1.66, -1.04, bus);
  add(box(0.8, 0.09, 0.3), MAT.metalDark, 2.62, 0.42, -1.12, bus); // pijakan pintu
  // hidung + kaca depan + lampu + bemper + papan tujuan
  add(box(0.5, 1.5, 1.94), MAT.busBody, 3.32, 1.35, 0, bus);
  const windshield = add(box(0.08, 1.0, 1.7), busGlassMat, 3.45, 2.5, 0, bus); windshield.castShadow = false;
  windshield.rotation.z = -0.1;
  add(box(0.08, 0.4, 1.56), MAT.metalDark, 3.5, 3.18, 0, bus);
  const sign = add(new THREE.PlaneGeometry(1.5, 0.34), new THREE.MeshBasicMaterial({ map: busSignTex }), 3.55, 3.18, 0, bus);
  sign.castShadow = false; sign.rotation.y = Math.PI / 2;
  [[0.68], [-0.68]].forEach(([z]) => {
    const hl = add(cyl(0.15, 0.15, 0.08, 14), new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), 3.58, 1.06, z, bus);
    hl.rotation.z = Math.PI / 2; hl.castShadow = false;
  });
  add(box(0.22, 0.34, 2.05), MAT.metalDark, 3.5, 0.5, 0, bus);
  add(box(0.18, 0.34, 2.05), MAT.metalDark, -3.28, 0.5, 0, bus);
  const busWheels = [];
  [[2.35, 0.98], [-2.2, 0.98], [2.35, -0.98], [-2.2, -0.98]].forEach(([x, z]) => {
    const wg = new THREE.Group(); wg.position.set(x, 0.52, z); bus.add(wg);
    const tire = add(cyl(0.52, 0.52, 0.34, 22), MAT.tire, 0, 0, 0, wg);
    tire.rotation.x = Math.PI / 2;
    const hub = add(cyl(0.24, 0.24, 0.37, 16), MAT.metal, 0, 0, 0, wg);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const spoke = add(box(0.09, 0.42, 0.38), MAT.metalDark, 0, 0, 0, wg);
      spoke.rotation.z = i * Math.PI * 2 / 5;
    }
    busWheels.push(wg);
    const arch = add(cyl(0.62, 0.62, 0.1, 18), MAT.metalDark, x, 0.62, z > 0 ? 1.0 : -1.0, bus);
    arch.rotation.x = Math.PI / 2;
  });
  bus.position.set(-30, 0, 5.6);

  // ================= SET 2: KAMAR KOS MALAM (x~40) =================
  const kos = new THREE.Group(); kos.position.x = 40; scene.add(kos);
  const kosFloor = add(box(7.6, 0.12, 5.6), MAT.wood, 0, -0.06, -0.6, kos); kosFloor.castShadow = false;
  add(box(7.6, 3.6, 0.24), std({ map: plasterTex, color: '#7e97ad', roughness: 0.95 }), 0, 1.8, -3.1, kos).castShadow = false;
  add(box(0.24, 3.6, 5.6), std({ map: plasterTex, color: '#718ba3', roughness: 0.95 }), -3.8, 1.8, -0.6, kos).castShadow = false;
  add(box(0.24, 3.6, 5.6), std({ map: plasterTex, color: '#87a0b5', roughness: 0.95 }), 3.8, 1.8, -0.6, kos).castShadow = false;
  // jendela kota malam + kusen + tirai
  const kosWin = new THREE.Group(); kosWin.position.set(1.55, 2.05, -2.95); kos.add(kosWin);
  add(box(2.0, 1.9, 0.16), MAT.woodDark, 0, 0, 0, kosWin);
  const cityPlane = add(box(1.8, 1.7, 0.05), new THREE.MeshBasicMaterial({ map: cityNightTex }), 0, 0, 0.06, kosWin);
  cityPlane.castShadow = false;
  add(box(0.07, 1.7, 0.05), MAT.woodDark, 0, 0, 0.11, kosWin);
  add(box(1.8, 0.07, 0.05), MAT.woodDark, 0, 0, 0.11, kosWin);
  const kosCurtL = add(box(0.42, 1.9, 0.05), MAT.curtain, -1.02, 0, 0.14, kosWin); kosCurtL.castShadow = false;
  const kosCurtR = add(box(0.42, 1.9, 0.05), MAT.curtain, 1.02, 0, 0.14, kosWin); kosCurtR.castShadow = false;
  add(box(2.2, 0.1, 0.34), MAT.wood, 0, -1.0, 0.1, kosWin);
  potPlant(0.75, 0, 0.55, kosWin).g.position.y = -0.95;
  // meja kerja + laptop menyala + lampu meja + foto Ibu + mug + buku
  const desk = new THREE.Group(); desk.position.set(-1.05, 0, -1.12); kos.add(desk);
  add(box(2.3, 0.09, 0.95), MAT.wood, 0, 0.78, 0, desk);
  [[-1.05, -0.38], [1.05, -0.38], [-1.05, 0.38], [1.05, 0.38]].forEach(([x, z]) =>
    add(box(0.09, 0.78, 0.09), MAT.woodDark, x, 0.39, z, desk));
  add(box(0.62, 0.5, 0.8), MAT.woodDark, 0.78, 0.5, 0, desk); // laci
  add(sph(0.035, 8), MAT.metal, 0.78, 0.58, 0.42, desk);
  const laptop = new THREE.Group(); laptop.position.set(-0.45, 0.83, -0.08); laptop.rotation.y = 0.12; desk.add(laptop);
  add(box(0.72, 0.035, 0.5), MAT.metalDark, 0, 0.02, 0, laptop);
  add(box(0.62, 0.012, 0.34), std({ color: '#33383f', roughness: 0.6 }), 0, 0.045, 0.02, laptop).castShadow = false;
  const lapScreenPivot = new THREE.Group(); lapScreenPivot.position.set(0, 0.03, -0.25); laptop.add(lapScreenPivot);
  add(box(0.72, 0.5, 0.03), MAT.metalDark, 0, 0.25, 0, lapScreenPivot);
  const lapGlow = add(box(0.65, 0.43, 0.012), new THREE.MeshBasicMaterial({ map: laptopTex }), 0, 0.25, 0.02, lapScreenPivot);
  lapGlow.castShadow = false;
  lapScreenPivot.rotation.x = -0.16;
  // foto Ibu berbingkai di meja (menghadap Arga/kamera)
  const photoFrame = new THREE.Group(); photoFrame.position.set(0.62, 0.83, -0.28); photoFrame.rotation.y = -0.22; desk.add(photoFrame);
  add(box(0.36, 0.46, 0.035), MAT.woodDark, 0, 0.23, 0, photoFrame);
  const photoFace = add(box(0.3, 0.4, 0.015), new THREE.MeshBasicMaterial({ map: photoTex }), 0, 0.23, 0.025, photoFrame);
  photoFace.castShadow = false;
  // lampu meja
  const deskLamp = new THREE.Group(); deskLamp.position.set(-0.92, 0.83, -0.3); desk.add(deskLamp);
  add(cyl(0.13, 0.16, 0.05, 14), MAT.metalDark, 0, 0.03, 0, deskLamp);
  const lampArm = add(cyl(0.025, 0.025, 0.62, 8), MAT.metalDark, 0.1, 0.34, 0, deskLamp);
  lampArm.rotation.z = -0.32;
  const lampShade = add(cyl(0.07, 0.16, 0.2, 14), std({ color: '#e8762c', roughness: 0.45, side: THREE.DoubleSide }), 0.24, 0.62, 0, deskLamp);
  lampShade.rotation.z = 0.5;
  const lampBulb = add(sph(0.055, 10), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }), 0.29, 0.56, 0, deskLamp);
  lampBulb.castShadow = false;
  // mug + buku tumpuk + telepon di meja
  add(cyl(0.07, 0.06, 0.13, 14), std({ color: '#c73e2e', roughness: 0.35 }), -0.62, 0.9, 0.28, desk);
  [[0.32, '#2e6fc7'], [0.27, '#c96a2c'], [0.22, '#3a7d4a']].forEach(([w, c], i) => {
    const bk = add(box(w, 0.055, 0.24), std({ color: c, roughness: 0.8 }), 0.95, 0.86 + i * 0.057, 0.3, desk);
    bk.rotation.y = (i - 1) * 0.14;
  });
  const phoneKos = new THREE.Group(); phoneKos.position.set(0.28, 0.845, 0.34); phoneKos.rotation.y = -0.4; desk.add(phoneKos);
  add(box(0.15, 0.025, 0.3), std({ color: '#1c1e24', roughness: 0.35 }), 0, 0, 0, phoneKos);
  const phoneScreen = add(box(0.13, 0.012, 0.27), new THREE.MeshBasicMaterial({ color: '#31435e' }), 0, 0.016, 0, phoneKos);
  phoneScreen.castShadow = false;
  // kursi kerja
  const chair = (x, z, ry, parent, mat = MAT.wood) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    add(box(0.52, 0.07, 0.5), mat, 0, 0.47, 0, g);
    [[-0.22, -0.21], [0.22, -0.21], [-0.22, 0.21], [0.22, 0.21]].forEach(([lx, lz]) =>
      add(box(0.06, 0.47, 0.06), MAT.woodDark, lx, 0.235, lz, g));
    add(box(0.06, 0.62, 0.06), MAT.woodDark, -0.22, 0.8, -0.22, g);
    add(box(0.06, 0.62, 0.06), MAT.woodDark, 0.22, 0.8, -0.22, g);
    add(box(0.5, 0.13, 0.05), mat, 0, 1.06, -0.22, g);
    add(box(0.5, 0.11, 0.05), mat, 0, 0.82, -0.22, g);
    return g;
  };
  chair(-1.15, -1.86, 0.06, kos);
  // kasur + bantal + selimut + ransel di lantai
  const bed = new THREE.Group(); bed.position.set(2.15, 0, -1.7); kos.add(bed);
  add(box(1.7, 0.34, 2.5), MAT.woodDark, 0, 0.17, 0, bed);
  add(box(1.6, 0.24, 2.4), std({ color: '#d8e2ea', roughness: 0.95 }), 0, 0.46, 0, bed);
  add(box(1.7, 0.85, 0.12), MAT.wood, 0, 0.55, -1.28, bed);
  const pillowM = add(box(0.85, 0.18, 0.5), MAT.pillow, 0, 0.64, -0.92, bed); pillowM.rotation.x = 0.18;
  const blanketM = add(box(1.64, 0.13, 1.5), MAT.blanket, 0, 0.56, 0.42, bed);
  add(box(1.64, 0.3, 0.1), MAT.blanket, 0, 0.42, 1.18, bed);
  // kipas angin berdiri (baling berputar)
  const fan = new THREE.Group(); fan.position.set(-2.85, 0, -1.5); fan.rotation.y = 0.5; kos.add(fan);
  add(cyl(0.3, 0.36, 0.08, 16), MAT.metalDark, 0, 0.04, 0, fan);
  add(cyl(0.04, 0.04, 1.25, 8), MAT.metal, 0, 0.68, 0, fan);
  const fanHead = new THREE.Group(); fanHead.position.set(0, 1.42, 0); fan.add(fanHead);
  add(cyl(0.13, 0.13, 0.3, 12), MAT.metalDark, 0, 0, -0.12, fanHead).rotation.x = Math.PI / 2;
  const fanBlades = new THREE.Group(); fanHead.add(fanBlades);
  for (let i = 0; i < 3; i++) {
    const bl = add(sph(0.3, 12), std({ color: '#b9cdd8', roughness: 0.5, transparent: true, opacity: 0.85 }), 0, 0.26, 0.02, fanBlades);
    bl.scale.set(0.62, 1, 0.14);
    const holder = new THREE.Group(); holder.rotation.z = i * Math.PI * 2 / 3;
    fanBlades.remove(bl); holder.add(bl); fanBlades.add(holder);
  }
  const fanRing = add(new THREE.TorusGeometry(0.52, 0.025, 8, 32), MAT.metal, 0, 0, 0.06, fanHead);
  // poster + rak dinding + karpet
  const posterTex = canvasTex(256, 340, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 340);
    gr.addColorStop(0, '#2c4a6e'); gr.addColorStop(1, '#e8762c');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 340);
    g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(128, 150, 52, 0, 7); g.fill();
    g.fillStyle = '#24303e';
    g.beginPath(); g.moveTo(0, 340); g.lineTo(80, 220); g.lineTo(150, 300); g.lineTo(200, 240); g.lineTo(256, 320); g.lineTo(256, 340); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('TERUS', 128, 52); g.fillText('BERJUANG', 128, 92);
  });
  const poster = add(box(0.78, 1.04, 0.03), new THREE.MeshBasicMaterial({ map: posterTex }), -2.6, 2.15, -2.94, kos);
  poster.castShadow = false; poster.rotation.z = -0.02;
  add(box(1.5, 0.06, 0.34), MAT.wood, 2.9, 2.85, -2.9, kos);
  [0xd96c2c, 0x2e6fc7, 0x3a7d4a, 0xc73e2e, 0x8a5aa8].forEach((c, i) => {
    add(box(0.09, 0.34 + (i % 3) * 0.05, 0.24), std({ color: c, roughness: 0.8 }), 2.42 + i * 0.13, 3.06, -2.9, kos);
  });
  const rug = add(cyl(1.05, 1.05, 0.025, 28), std({ color: '#5d4a6e', roughness: 0.97 }), -0.4, 0.015, -0.3, kos);
  rug.castShadow = false; rug.scale.z = 0.78;
  // ransel cokelat Arga bersandar dinding kos
  const backpackProp = new THREE.Group(); backpackProp.position.set(-2.2, 0, -2.55); backpackProp.rotation.y = 0.35; kos.add(backpackProp);
  add(box(0.52, 0.72, 0.34), std({ color: '#8a5a34', roughness: 0.9 }), 0, 0.37, 0, backpackProp);
  add(box(0.4, 0.34, 0.12), std({ color: '#744a2a', roughness: 0.9 }), 0, 0.3, 0.22, backpackProp);
  add(box(0.54, 0.16, 0.36), std({ color: '#9c6a3e', roughness: 0.9 }), 0, 0.72, 0, backpackProp);

  // ================= SET 3: DAPUR / MEJA MAKAN RUMAH (x~80) =================
  const dapur = new THREE.Group(); dapur.position.x = 80; scene.add(dapur);
  const dapurFloor = add(box(7.8, 0.12, 5.8), MAT.concrete, 0, -0.06, -0.6, dapur); dapurFloor.castShadow = false;
  add(box(7.8, 3.7, 0.24), std({ map: plasterTex, color: '#e9d3ac', roughness: 0.95 }), 0, 1.85, -3.2, dapur).castShadow = false;
  add(box(0.24, 3.7, 5.8), std({ map: plasterTex, color: '#dec49c', roughness: 0.95 }), -3.9, 1.85, -0.6, dapur).castShadow = false;
  add(box(0.24, 3.7, 5.8), std({ map: plasterTex, color: '#e4cba2', roughness: 0.95 }), 3.9, 1.85, -0.6, dapur).castShadow = false;
  // jendela sore + tirai bergoyang
  const dapurWin = new THREE.Group(); dapurWin.position.set(2.15, 2.1, -3.05); dapur.add(dapurWin);
  add(box(1.7, 1.8, 0.16), MAT.woodDark, 0, 0, 0, dapurWin);
  const soreTex = canvasTex(384, 384, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 384);
    gr.addColorStop(0, '#f7c873'); gr.addColorStop(0.6, '#f2a65c'); gr.addColorStop(1, '#d97e4a');
    g.fillStyle = gr; g.fillRect(0, 0, 384, 384);
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(268, 118, 44, 0, 7); g.fill();
    g.fillStyle = '#7a5a3c';
    g.beginPath(); g.moveTo(0, 384); g.lineTo(0, 300); g.lineTo(110, 252); g.lineTo(210, 312); g.lineTo(300, 268); g.lineTo(384, 322); g.lineTo(384, 384); g.closePath(); g.fill();
    g.fillStyle = '#4c3a28';
    g.fillRect(52, 238, 54, 44); g.beginPath(); g.moveTo(44, 240); g.lineTo(79, 212); g.lineTo(114, 240); g.closePath(); g.fill();
  });
  const sorePlane = add(box(1.5, 1.6, 0.05), new THREE.MeshBasicMaterial({ map: soreTex }), 0, 0, 0.06, dapurWin);
  sorePlane.castShadow = false;
  add(box(0.07, 1.6, 0.05), MAT.woodDark, 0, 0, 0.11, dapurWin);
  const dapurCurtL = add(box(0.4, 1.84, 0.05), MAT.curtain, -0.88, 0, 0.15, dapurWin); dapurCurtL.castShadow = false;
  const dapurCurtR = add(box(0.4, 1.84, 0.05), MAT.curtain, 0.88, 0, 0.15, dapurWin); dapurCurtR.castShadow = false;
  potPlant(-0.45, 0, 0.5, dapurWin).g.position.y = -0.92;
  // jam dinding (jarum bergerak)
  const clockG = new THREE.Group(); clockG.position.set(-2.15, 2.62, -3.04); dapur.add(clockG);
  add(cyl(0.42, 0.42, 0.07, 28), MAT.woodDark, 0, 0, 0, clockG).rotation.x = Math.PI / 2;
  const clockFace = add(cyl(0.38, 0.38, 0.02, 28), new THREE.MeshBasicMaterial({ map: clockTex }), 0, 0, 0.045, clockG);
  clockFace.rotation.x = Math.PI / 2; clockFace.castShadow = false;
  const hourHand = add(box(0.035, 0.2, 0.015), new THREE.MeshBasicMaterial({ color: '#2c2018' }), 0, 0.07, 0.065, clockG);
  const minHand = add(box(0.028, 0.3, 0.015), new THREE.MeshBasicMaterial({ color: '#2c2018' }), 0, 0.11, 0.07, clockG);
  hourHand.geometry.translate(0, 0.03, 0); minHand.geometry.translate(0, 0.04, 0);
  hourHand.position.y = 0; minHand.position.y = 0;
  // meja makan kayu + dua piring + lauk + teko + gelas
  const table = new THREE.Group(); table.position.set(0, 0, -1.05); dapur.add(table);
  add(box(2.2, 0.09, 1.15), MAT.wood, 0, 0.76, 0, table);
  [[-1.0, -0.47], [1.0, -0.47], [-1.0, 0.47], [1.0, 0.47]].forEach(([x, z]) =>
    add(box(0.1, 0.76, 0.1), MAT.woodDark, x, 0.38, z, table));
  const plate = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0.81, z); table.add(g);
    add(cyl(0.21, 0.13, 0.045, 20), MAT.ceramic, 0, 0.02, 0, g);
    const rice = add(sph(0.115, 14), std({ color: '#fdf6e8', roughness: 0.7 }), -0.04, 0.075, 0, g);
    rice.scale.y = 0.62;
    add(sph(0.075, 12), std({ color: '#a85c2c', roughness: 0.55 }), 0.1, 0.06, 0.05, g).scale.y = 0.7; // ayam goreng
    add(sph(0.055, 10), std({ color: '#4c8a3e', roughness: 0.7 }), 0.08, 0.055, -0.09, g).scale.y = 0.6; // sayur
    return g;
  };
  plate(-0.28, -0.22); // piring Ibu
  plate(0.3, 0.26); // piring kursi kosong
  const teapot = new THREE.Group(); teapot.position.set(0.78, 0.81, -0.3); table.add(teapot);
  add(sph(0.16, 16), std({ color: '#b8c4cc', roughness: 0.25, metalness: 0.85 }), 0, 0.13, 0, teapot).scale.y = 0.85;
  const spout = add(cyl(0.025, 0.045, 0.2, 8), MAT.metal, 0.17, 0.17, 0, teapot); spout.rotation.z = -0.8;
  add(new THREE.TorusGeometry(0.1, 0.02, 8, 18), MAT.metalDark, -0.16, 0.16, 0, teapot);
  add(cyl(0.055, 0.045, 0.12, 12), MAT.glass, -0.75, 0.87, -0.18, table).castShadow = false;
  add(cyl(0.055, 0.045, 0.12, 12), MAT.glass, 0.72, 0.87, 0.3, table).castShadow = false;
  const bowlSayur = new THREE.Group(); bowlSayur.position.set(0.05, 0.81, -0.02); table.add(bowlSayur);
  add(cyl(0.2, 0.11, 0.13, 18), std({ color: '#2e6fc7', roughness: 0.3 }), 0, 0.065, 0, bowlSayur);
  add(cyl(0.18, 0.18, 0.02, 18), std({ color: '#d8a84a', roughness: 0.25 }), 0, 0.125, 0, bowlSayur).castShadow = false;
  chair(-0.3, -1.95, 0, dapur); // kursi Ibu (di belakang meja)
  const emptyChair = chair(0.32, -0.18, Math.PI, dapur); // kursi kosong seberang (FG, punggung ke kamera)
  chair(1.55, -1.05, -Math.PI / 2, dapur);
  // lemari dapur + rice cooker + piring rak + foto keluarga dinding
  const cabinet = new THREE.Group(); cabinet.position.set(-2.9, 0, -2.75); dapur.add(cabinet);
  add(box(1.5, 1.0, 0.6), MAT.wood, 0, 0.5, 0, cabinet);
  add(box(1.56, 0.07, 0.66), MAT.woodDark, 0, 1.03, 0, cabinet);
  add(box(0.62, 0.78, 0.04), MAT.woodDark, -0.37, 0.5, 0.31, cabinet);
  add(box(0.62, 0.78, 0.04), MAT.woodDark, 0.37, 0.5, 0.31, cabinet);
  add(sph(0.035, 8), MAT.metal, -0.1, 0.5, 0.35, cabinet);
  add(sph(0.035, 8), MAT.metal, 0.1, 0.5, 0.35, cabinet);
  const cooker = new THREE.Group(); cooker.position.set(-0.35, 1.07, 0); cabinet.add(cooker);
  add(cyl(0.24, 0.27, 0.34, 18), std({ color: '#f0ead8', roughness: 0.35 }), 0, 0.17, 0, cooker);
  add(cyl(0.25, 0.25, 0.09, 18), std({ color: '#d96c2c', roughness: 0.4 }), 0, 0.38, 0, cooker);
  add(box(0.16, 0.05, 0.05), MAT.metalDark, 0, 0.46, 0, cooker);
  add(box(1.5, 0.06, 0.36), MAT.wood, 0, 1.95, 0.05, cabinet);
  for (let i = 0; i < 4; i++) {
    const pl = add(cyl(0.16, 0.16, 0.025, 18), MAT.ceramic, -0.52 + i * 0.34, 2.14, 0.05, cabinet);
    pl.rotation.x = Math.PI / 2 - 0.16;
  }
  const famTex = canvasTex(384, 288, (g) => { // foto keluarga: Ibu + Arga kecil
    const gr = g.createLinearGradient(0, 0, 0, 288);
    gr.addColorStop(0, '#f6ddae'); gr.addColorStop(1, '#e8b47e');
    g.fillStyle = gr; g.fillRect(0, 0, 384, 288);
    g.fillStyle = '#8a5a34'; g.fillRect(0, 232, 384, 56);
    const person = (x, s, shirt, hairCol, bun) => {
      g.fillStyle = shirt; g.beginPath(); g.roundRect(x - 44 * s, 150 * s + 40, 88 * s, 110 * s, 26 * s); g.fill();
      g.fillStyle = '#c98d64'; g.beginPath(); g.ellipse(x, 108 * s + 40, 40 * s, 46 * s, 0, 0, 7); g.fill();
      g.fillStyle = hairCol;
      if (bun) { g.beginPath(); g.arc(x, 52 * s + 40, 22 * s, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(x, 78 * s + 40, 43 * s, 26 * s, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#2c2018';
      g.beginPath(); g.ellipse(x - 15 * s, 110 * s + 40, 4.6 * s, 6 * s, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + 15 * s, 110 * s + 40, 4.6 * s, 6 * s, 0, 0, 7); g.fill();
      g.strokeStyle = '#8a4a34'; g.lineWidth = 5 * s; g.lineCap = 'round';
      g.beginPath(); g.arc(x, 122 * s + 40, 16 * s, 0.3, Math.PI - 0.3); g.stroke();
    };
    person(140, 1.05, '#3a6ea5', '#4a423c', true);
    person(252, 0.82, '#8fae94', '#1e1a16', false);
  });
  add(box(0.92, 0.7, 0.05), MAT.woodDark, -0.55, 2.5, -3.04, dapur);
  const famFace = add(box(0.82, 0.6, 0.02), new THREE.MeshBasicMaterial({ map: famTex }), -0.55, 2.5, -3.0, dapur);
  famFace.castShadow = false;
  // lampu gantung dapur
  const dapurBulb = new THREE.Group(); dapurBulb.position.set(0, 3.68, -1.05); dapur.add(dapurBulb);
  add(cyl(0.015, 0.015, 0.72, 6), MAT.metalDark, 0, -0.36, 0, dapurBulb);
  add(cyl(0.05, 0.3, 0.26, 16), std({ color: '#3a7d6e', roughness: 0.45, side: THREE.DoubleSide }), 0, -0.8, 0, dapurBulb);
  const dapurBulbMesh = add(sph(0.09, 12), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }), 0, -0.94, 0, dapurBulb);
  dapurBulbMesh.castShadow = false;
  const dapurRug = add(box(2.9, 0.025, 2.2), std({ color: '#9c5a44', roughness: 0.97 }), 0, 0.015, -1.05, dapur);
  dapurRug.castShadow = false;

  // ---------- partikel: uap makanan, daun jatuh, hujan ----------
  const puffTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,250,240,0.85)'); gr.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const steamRng = P.rng(97);
  const mkSteam = (origin, n, size) => {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.castShadow = false; scene.add(m);
      arr.push({ m, origin, ph: steamRng(), dx: (steamRng() - 0.5) * 0.16, dz: (steamRng() - 0.5) * 0.12, sp: 0.7 + steamRng() * 0.6, size });
    }
    return arr;
  };
  const steamDapur = [...mkSteam(new THREE.Vector3(79.72, 0.95, -1.27), 7, 0.34),
    ...mkSteam(new THREE.Vector3(80.3, 0.95, -0.79), 7, 0.34),
    ...mkSteam(new THREE.Vector3(80.05, 0.98, -1.07), 6, 0.4)];
  const steamMug = mkSteam(new THREE.Vector3(38.33, 1.02, -0.84), 5, 0.22);
  // daun jatuh pohon FG
  const leaves = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10),
      new THREE.MeshBasicMaterial({ color: i % 3 ? '#6fae4e' : '#d8a84a', transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }));
    m.castShadow = false; m.scale.y = 1.45; scene.add(m);
    leaves.push({ m, ph: steamRng(), x: -6.6 + steamRng() * 2.4, z: -1.4 + steamRng() * 1.6, sp: 0.5 + steamRng() * 0.7 });
  }
  // hujan: garis miring jatuh (jendela kos + dissolve transisi)
  const rainGeo = new THREE.BufferGeometry();
  const RAIN_N = 340;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = [];
  const rainRng = P.rng(113);
  for (let i = 0; i < RAIN_N; i++) rainSeed.push({ x: rainRng(), y: rainRng(), z: rainRng(), sp: 0.75 + rainRng() * 0.6 });
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#bcd4ea', transparent: true, opacity: 0 });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; scene.add(rain);
  // tetes di kaca jendela kos
  const drops = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(sph(0.016, 8),
      new THREE.MeshBasicMaterial({ color: '#cfe4f4', transparent: true, opacity: 0 }));
    m.castShadow = false; m.scale.y = 1.7; scene.add(m);
    drops.push({ m, x: 40.75 + rainRng() * 1.6, y0: 1.35 + rainRng() * 1.4, ph: rainRng(), sp: 0.25 + rainRng() * 0.5 });
  }

  // ================= KARAKTER MANUSIA 2D EDITORIAL =================
  const mkChar = (w, h) => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    mesh.castShadow = false; scene.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(w * 0.42, 28),
      new THREE.MeshBasicMaterial({ color: '#140e08', transparent: true, opacity: 0.42, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.y = 0.55; scene.add(blob);
    return { canvas: c, tex, mesh, blob, w, h };
  };
  const arga = mkChar(1.04, 1.73);
  const ibu = mkChar(0.96, 1.60);
  const faceCam = (mesh, amt = 1) => {
    const target = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
    mesh.rotation.y = target * amt;
  };

  const INK = '#2c2018';
  // wajah sederhana ekspresif: mata oval, alis, hidung garis, mulut
  function drawFace(g, who, cx, cy, expr, look, blink, f, talk = 0) {
    const ibuF = who === 'ibu';
    const ex = look * 13, ey = expr === 'rindu' || expr === 'tired' ? 7 : expr === 'binar' || expr === 'joy' ? -3 : 0;
    const eyeDX = 34, eyeY = cy + 2;
    // alis
    const brow = {
      sad: [-14, 10], rindu: [-10, 7], tired: [4, -2], smile: [-4, 2], joy: [-8, 4],
      tearful: [-13, 9], wait: [-8, 5], binar: [-9, 4], neutral: [-3, 1],
    }[expr] || [-3, 1];
    g.strokeStyle = ibuF ? '#5a4a3c' : '#241c14'; g.lineCap = 'round';
    const sadK = expr === 'sad' || expr === 'tearful' ? 1 : expr === 'rindu' || expr === 'wait' ? 0.6 : 0;
    [-1, 1].forEach((s) => {
      g.lineWidth = ibuF ? 6 : 8;
      const innerX = cx + s * 13 + ex * 0.5, outerX = cx + s * (eyeDX + 21) + ex * 0.5;
      const innerY = eyeY - 38 - sadK * 11 + brow[0] * 0.3;
      const outerY = eyeY - 36 + sadK * 5 + brow[0] * 0.3;
      g.beginPath(); g.moveTo(innerX, innerY);
      g.quadraticCurveTo(cx + s * eyeDX + ex * 0.5, Math.min(innerY, outerY) - 7, outerX, outerY);
      g.stroke();
    });
    // mata
    const closed = expr === 'joy' || blink > 0.6;
    [-1, 1].forEach((s) => {
      const x = cx + s * eyeDX + ex, y = eyeY + ey;
      if (closed) {
        g.strokeStyle = INK; g.lineWidth = 7;
        g.beginPath(); g.arc(x, y + 4, 15, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
      } else {
        const lid = expr === 'tired' ? 0.45 : expr === 'rindu' ? 0.62 : 1;
        const eh = (ibuF ? 15 : 16) * lid * (1 - blink * 0.7);
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(x, y, 14.5, Math.max(3, eh), 0, 0, 7); g.fill();
        g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke();
        g.fillStyle = '#2c1c10';
        g.beginPath(); g.ellipse(x + look * 4, y + 1, 7.5, Math.max(2.5, eh * 0.62), 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x + look * 4 - 2.5, y - 3.5, expr === 'binar' || expr === 'tearful' ? 3.4 : 2.4, 0, 7); g.fill();
        if (expr === 'tired') { // garis bawah mata lelah
          g.strokeStyle = 'rgba(90,60,40,0.55)'; g.lineWidth = 4;
          g.beginPath(); g.arc(x, y + 12, 13, 0.35, Math.PI - 0.35); g.stroke();
        }
      }
    });
    if (expr === 'tearful') { // air mata tertahan di sudut mata + satu jatuh
      g.fillStyle = 'rgba(170,215,245,0.95)';
      const drip = ((f % 90) / 90);
      g.beginPath(); g.ellipse(cx - eyeDX - 12 + ex, eyeY + 16 + drip * 34, 5, 7 + drip * 3, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(cx + eyeDX + 12 + ex, eyeY + 13, 4.4, 6, 0, 0, 7); g.fill();
    }
    if (expr === 'binar') { // kilau bintang kecil di mata
      g.fillStyle = '#ffd98a';
      [-1, 1].forEach((s) => {
        const x = cx + s * eyeDX + ex + 9, y = eyeY + ey - 12;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, r = i % 2 ? 3.5 : 9;
          g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.closePath(); g.fill();
      });
    }
    // hidung garis + pipi
    g.strokeStyle = 'rgba(120,72,44,0.85)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx + ex * 0.7 + 3, cy + 16); g.quadraticCurveTo(cx + ex * 0.7 + 9, cy + 34, cx + ex * 0.7, cy + 40); g.stroke();
    g.fillStyle = ibuF ? 'rgba(232,140,120,0.5)' : 'rgba(232,140,120,0.34)';
    g.beginPath(); g.ellipse(cx - 56 + ex * 0.6, cy + 38, 17, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx + 56 + ex * 0.6, cy + 38, 17, 10, 0, 0, 7); g.fill();
    if (ibuF) { // garis senyum halus usia ~50
      g.strokeStyle = 'rgba(140,90,60,0.5)'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx - 40, cy + 44, 16, -0.5, 0.9); g.stroke();
      g.beginPath(); g.arc(cx + 40, cy + 44, 16, Math.PI - 0.9, Math.PI + 0.5); g.stroke();
    }
    // mulut
    const mx = cx + ex * 0.7, my = cy + 62;
    if (talk > 0) { // bicara: amplitudo mulut per suku kata dari talkAt
      const open = talk;
      g.fillStyle = '#7c3324';
      g.beginPath(); g.ellipse(mx, my + 4, 15, 4 + open * 13, 0, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke();
      g.fillStyle = '#d97e7e';
      g.beginPath(); g.ellipse(mx, my + 8 + open * 6, 8, 3.5, 0, 0, 7); g.fill();
      return;
    }
    g.strokeStyle = '#7c3f2a'; g.lineCap = 'round';
    if (expr === 'joy') { // senyum terbuka lega
      g.fillStyle = '#7c3324';
      g.beginPath(); g.arc(mx, my - 6, 24, 0.12, Math.PI - 0.12); g.closePath(); g.fill();
      g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
      g.fillStyle = '#ffffff'; g.fillRect(mx - 21, my - 7, 42, 9);
      g.fillStyle = '#d97e7e';
      g.beginPath(); g.ellipse(mx, my + 11, 13, 6, 0, 0, 7); g.fill();
    } else if (expr === 'smile' || expr === 'tearful' || expr === 'binar') {
      g.lineWidth = 7;
      g.beginPath(); g.arc(mx, my - 12, expr === 'tearful' ? 21 : expr === 'binar' ? 28 : 25, 0.3, Math.PI - 0.3); g.stroke();
      if (expr === 'tearful') { // bibir bergetar menahan
        g.lineWidth = 4; g.strokeStyle = 'rgba(124,63,42,0.6)';
        g.beginPath(); g.moveTo(mx - 16, my + 13); g.quadraticCurveTo(mx, my + 9 + Math.sin(f * 0.7) * 2, mx + 16, my + 13); g.stroke();
      }
    } else if (expr === 'sad') {
      g.lineWidth = 7;
      g.beginPath(); g.arc(mx, my + 20, 17, Math.PI * 1.18, Math.PI * 1.82); g.stroke();
    } else if (expr === 'rindu' || expr === 'wait') {
      g.lineWidth = 6.5;
      g.beginPath(); g.moveTo(mx - 13, my + 4); g.quadraticCurveTo(mx, my + 9, mx + 13, my + 4); g.stroke();
    } else { // tired / neutral
      g.lineWidth = 6.5;
      g.beginPath(); g.moveTo(mx - 14, my + 5); g.lineTo(mx + 14, my + 5); g.stroke();
    }
  }

  // gambar satu manusia utuh. pose: {expr, walk, run, sit, bow, lean, flip,
  //   L, R (jenis tangan), look, headTilt, backpack, phoneGlow}
  function drawHuman(g, who, f, pose) {
    const ibuF = who === 'ibu';
    const id = idle(f, ibuF ? 9 : 5);
    const walkPh = pose.walk || 0;
    const swing = walkPh ? Math.sin(walkPh * Math.PI * 2) : 0;
    const runK = pose.run ? 1.45 : 1;
    const sit = pose.sit || 0;
    // idle 2-4%: napas + bob + goyang kepala selalu hidup walau diam
    const breathe = Math.sin(f * 0.055 + (ibuF ? 2 : 0)) * 9;
    const bob = id.bob * 420 + (walkPh ? Math.abs(Math.cos(walkPh * Math.PI * 2)) * 11 * runK : 0) + breathe * 0.55;
    const SKIN = ibuF ? '#c98d64' : '#bd8459';
    const SKIN_D = ibuF ? '#b57a52' : '#a87146';
    const TOP = ibuF ? '#3a6ea5' : '#6f8f78';       // blus biru / hoodie sage
    const TOP_D = ibuF ? '#2f5a88' : '#59755f';
    g.save();
    g.clearRect(0, 0, 600, 1000);
    if (pose.flip) { g.translate(600, 0); g.scale(-1, 1); }
    g.translate(300, 972 - bob);
    g.rotate(((pose.tilt || 0) + id.tilt * 0.45) * Math.PI / 180 * 0.7);
    g.translate(-300, -972);

    const limb = (x1, y1, x2, y2, x3, y3, w, col) => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = INK; g.lineWidth = w + 12;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.stroke();
    };
    const rrect = (x, y, w, h, r, col, lw = 7) => {
      g.beginPath(); g.roundRect(x, y, w, h, r);
      g.fillStyle = col; g.fill();
      g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
    };
    const hand = (x, y, r = 21) => {
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.fillStyle = SKIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 6.5; g.stroke();
      g.strokeStyle = 'rgba(120,72,44,0.6)'; g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(x - r * 0.45, y + 2); g.quadraticCurveTo(x, y + r * 0.4, x + r * 0.45, y + 2); g.stroke();
    };

    const hipY = 606 + sit * 64;
    const upperDy = sit * 74; // badan turun saat duduk

    // ---- kaki / rok ----
    if (ibuF) {
      // rok batik panjang: trapesium motif, hem bergoyang secondary
      const sway = swing * 16 + Math.sin(f * 0.05) * 4;
      const topY = hipY - 26, botY = sit > 0.5 ? 958 : 936;
      const topW = 118, botW = sit > 0.5 ? 196 : 168;
      g.beginPath();
      g.moveTo(300 - topW, topY);
      g.quadraticCurveTo(300 - botW - 8, (topY + botY) / 2, 300 - botW + sway, botY);
      g.quadraticCurveTo(300 + sway * 0.5, botY + 16, 300 + botW + sway, botY);
      g.quadraticCurveTo(300 + botW + 8, (topY + botY) / 2, 300 + topW, topY);
      g.closePath();
      g.fillStyle = '#7a4a2c'; g.fill();
      g.save(); g.clip();
      // motif batik: belah ketupat + titik krem/cokelat muda
      for (let ry = 0; ry < 7; ry++) for (let rx = 0; rx < 6; rx++) {
        const mx = 150 + rx * 62 + (ry % 2) * 31, my = topY + 36 + ry * 54;
        g.strokeStyle = 'rgba(240,214,170,0.85)'; g.lineWidth = 4;
        g.beginPath();
        g.moveTo(mx, my - 17); g.lineTo(mx + 14, my); g.lineTo(mx, my + 17); g.lineTo(mx - 14, my);
        g.closePath(); g.stroke();
        g.fillStyle = '#e8c890'; g.beginPath(); g.arc(mx, my, 4.4, 0, 7); g.fill();
        g.fillStyle = 'rgba(60,34,18,0.7)'; g.beginPath(); g.arc(mx + 31, my + 27, 3.4, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(40,22,10,0.28)'; g.fillRect(300 + 40, topY, 190, botY - topY); // shading sisi
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
      // kaki + sandal mengintip di bawah rok
      const footL = walkPh ? swing * 44 : -6, footR = walkPh ? -swing * 44 : 6;
      [[252 + footL, Math.max(0, swing)], [348 + footR, Math.max(0, -swing)]].forEach(([fx, lift]) => {
        const fy = 946 - lift * 20;
        limb(fx, 900, fx, fy - 8, fx, fy, 34, SKIN);
        rrect(fx - 34, fy, 76, 20, 9, '#5d3a22', 6); // sandal
        g.strokeStyle = '#3c2614'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(fx - 6, fy); g.lineTo(fx + 8, fy - 16); g.lineTo(fx + 22, fy); g.stroke();
      });
    } else if (sit > 0.5) {
      // duduk: paha ke depan, betis turun, sneakers di lantai
      limb(258, hipY, 218, hipY + 92, 226, 918, 66, '#2e3a4a');
      limb(342, hipY, 382, hipY + 92, 374, 918, 66, '#2e3a4a');
      rrect(172, 916, 112, 44, 15, '#f4f2ec'); rrect(316, 916, 112, 44, 15, '#f4f2ec');
      g.fillStyle = '#c73e2e'; g.fillRect(172, 944, 112, 9); g.fillRect(316, 944, 112, 9);
    } else {
      const liftL = Math.max(0, swing) * 30 * runK, liftR = Math.max(0, -swing) * 30 * runK;
      const fxL = 252 + swing * 62 * runK, fxR = 348 - swing * 62 * runK;
      limb(260, hipY, 250 + swing * 34 * runK, 772 - liftL * 0.4, fxL, 916 - liftL, 64, '#2e3a4a');
      limb(340, hipY, 350 - swing * 34 * runK, 772 - liftR * 0.4, fxR, 916 - liftR, 64, '#35445a');
      g.fillStyle = 'rgba(170,190,215,0.28)'; // highlight jeans
      g.beginPath(); g.ellipse(258, 700, 17, 52, 0.12, 0, 7); g.fill();
      g.beginPath(); g.ellipse(346, 700, 17, 52, -0.12, 0, 7); g.fill();
      rrect(fxL - 52, 914 - liftL, 112, 46, 15, '#f4f2ec');
      rrect(fxR - 52, 914 - liftR, 112, 46, 15, '#f4f2ec');
      g.fillStyle = '#c73e2e';
      g.fillRect(fxL - 52, 943 - liftL, 112, 10); g.fillRect(fxR - 52, 943 - liftR, 112, 10);
      g.strokeStyle = '#b8b2a4'; g.lineWidth = 4;
      [fxL, fxR].forEach((fx, i) => {
        const fy = 914 - (i ? liftR : liftL);
        g.beginPath(); g.moveTo(fx - 26, fy + 14); g.lineTo(fx + 22, fy + 14); g.stroke();
        g.beginPath(); g.moveTo(fx - 26, fy + 25); g.lineTo(fx + 22, fy + 25); g.stroke();
      });
    }

    // ---- badan atas (bisa membungkuk/condong dari pinggul) ----
    g.save();
    g.translate(300, hipY);
    g.rotate(((pose.bow || 0) * 0.42 + (pose.lean || 0)) * (ibuF ? 0.8 : 1));
    g.translate(-300, -hipY + upperDy * 0 + (sit > 0.5 ? 0 : 0));
    const torsoTop = 268 - (sit > 0.5 ? 6 : 0) + breathe * 0.5;
    const torsoBot = hipY + 26;

    // ransel cokelat di belakang badan Arga
    if (!ibuF && pose.backpack !== false) {
      const bpSway = swing * 7;
      rrect(168 + bpSway, torsoTop + 26, 264, 300, 52, '#8a5a34', 8);
      rrect(168 + bpSway, torsoTop + 26, 264, 74, 36, '#9c6a3e', 7);
      g.fillStyle = 'rgba(50,30,14,0.3)'; g.fillRect(356 + bpSway, torsoTop + 40, 62, 272);
    }
    // hood di belakang leher
    if (!ibuF) {
      g.beginPath(); g.ellipse(300, torsoTop + 16, 96, 52, 0, 0, 7);
      g.fillStyle = TOP_D; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
    }

    // posisi tangan per jenis
    const waveOsc = Math.sin(f * 0.42) * 26;
    const typeJit = Math.sin(f * 0.9) * 7, typeJit2 = Math.sin(f * 0.9 + Math.PI) * 7;
    const handPos = (side, kind) => {
      const s = side === 'L' ? -1 : 1;
      switch (kind) {
        case 'wave': return [300 + s * 212 + waveOsc, 162];
        case 'extend': return [300 + s * 212, 472];                    // tangan diulurkan (dicium)
        case 'stroke': return [300 + s * 196, 300 + Math.sin(f * 0.16) * 14]; // mengusap kepala
        case 'bowHands': return [300 + s * 30 + 152, 548 + (s > 0 ? 16 : 0)]; // dua tangan ke depan bawah
        case 'type': return [300 + s * 66, 552 + (s < 0 ? typeJit : typeJit2)];
        case 'holdPhoto': return [300 + s * 52, 512];
        case 'phone': return [300 + s * 90, 208];                     // telepon di telinga
        case 'hug': return [300 + 218, s < 0 ? 398 : 492];             // lengan melingkar ke partner (+x)
        case 'hugFar': return [300 + 196, s < 0 ? 372 : 520];
        case 'lap': return [300 + s * 58, 618];
        case 'table': return [300 + s * 84, 600];
        case 'wipe': return [300 + s * 52, 186];                       // usap air mata
        case 'strap': return [300 + s * 82, 428];                      // pegang tali ransel
        case 'reach': return [300 + s * 196, 392];
        case 'run': return [300 + s * 138, 470 + (s < 0 ? swing : -swing) * 66 * runK];
        case 'clasp': return [300 + s * 36, 620];                      // tangan bertaut di depan
        default: return [300 + s * 140, 548 + (walkPh ? (s < 0 ? swing : -swing) * 40 * runK : Math.sin(f * 0.05 + s) * 5)];
      }
    };
    const drawArm = (side, kind) => {
      const s = side === 'L' ? -1 : 1;
      const sx = 300 + s * 104, sy = torsoTop + 52;
      const [hx, hy] = handPos(side, kind);
      const exx = (sx + hx) / 2 + s * (kind === 'hug' || kind === 'hugFar' ? 6 : 42);
      const eyy = (sy + hy) / 2 + (kind === 'wave' || kind === 'phone' || kind === 'stroke' ? 26 : 34);
      if (ibuF) { // lengan atas blus 3/4, lengan bawah kulit
        limb(sx, sy, exx, eyy, lerp(exx, hx, 0.42), lerp(eyy, hy, 0.42), 52, TOP);
        limb(lerp(exx, hx, 0.36), lerp(eyy, hy, 0.36), lerp(exx, hx, 0.72), lerp(eyy, hy, 0.72), hx, hy, 38, SKIN);
      } else { // lengan hoodie sampai pergelangan
        limb(sx, sy, exx, eyy, hx, hy, 56, TOP);
        g.strokeStyle = TOP_D; g.lineWidth = 12; g.lineCap = 'round';
        g.beginPath(); g.moveTo(lerp(exx, hx, 0.82), lerp(eyy, hy, 0.82)); g.lineTo(hx, hy); g.stroke();
      }
      hand(hx, hy, ibuF ? 19 : 21);
      return [hx, hy];
    };

    const hugPose = pose.L === 'hug' || pose.R === 'hug';
    const frontArm = ['clasp', 'lap', 'table', 'strap', 'holdPhoto', 'type', 'phone', 'wipe', 'bowHands'].includes(pose.L);
    // lengan jauh dulu (kiri), torso, lalu lengan dekat — pose tangan di depan badan digambar di depan torso
    if (!hugPose && !frontArm) drawArm('L', pose.L || 'hang');

    // torso
    g.beginPath();
    g.moveTo(300 - 112, torsoTop + 34);
    g.quadraticCurveTo(300 - 122, torsoTop - 6, 300 - 62, torsoTop - 12);
    g.lineTo(300 + 62, torsoTop - 12);
    g.quadraticCurveTo(300 + 122, torsoTop - 6, 300 + 112, torsoTop + 34);
    g.lineTo(300 + (ibuF ? 104 : 108), torsoBot);
    g.quadraticCurveTo(300, torsoBot + 20, 300 - (ibuF ? 104 : 108), torsoBot);
    g.closePath();
    g.fillStyle = TOP; g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(30,40,50,0.20)'; g.fillRect(348, torsoTop - 20, 90, torsoBot - torsoTop + 60);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(196, torsoTop - 20, 42, torsoBot - torsoTop + 60);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
    if (ibuF) { // kerah V + kancing blus
      g.beginPath(); g.moveTo(300 - 40, torsoTop - 8); g.lineTo(300, torsoTop + 52); g.lineTo(300 + 40, torsoTop - 8);
      g.lineTo(300 + 26, torsoTop - 12); g.lineTo(300, torsoTop + 30); g.lineTo(300 - 26, torsoTop - 12);
      g.closePath(); g.fillStyle = SKIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#f2e6c8';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(300, torsoTop + 78 + i * 56, 7, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); }
      // bros kecil
      g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(352, torsoTop + 66, 10, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    } else { // hoodie: tali serut bergoyang, kantong kanguru, hem, tali ransel
      const swayS = swing * 13 + Math.sin(f * 0.07) * 5;
      g.strokeStyle = '#e8e2d0'; g.lineWidth = 9; g.lineCap = 'round';
      [-26, 26].forEach((dx) => {
        g.beginPath(); g.moveTo(300 + dx, torsoTop + 26);
        g.quadraticCurveTo(300 + dx + swayS * 0.5, torsoTop + 78, 300 + dx + swayS, torsoTop + 118); g.stroke();
        g.fillStyle = '#c9bfa4'; g.beginPath(); g.arc(300 + dx + swayS, torsoTop + 124, 8, 0, 7); g.fill();
      });
      g.beginPath(); // kantong kanguru
      g.moveTo(300 - 76, torsoBot - 118); g.lineTo(300 + 76, torsoBot - 118);
      g.lineTo(300 + 92, torsoBot - 26); g.lineTo(300 - 92, torsoBot - 26); g.closePath();
      g.fillStyle = TOP_D; g.fill(); g.strokeStyle = INK; g.lineWidth = 6.5; g.stroke();
      g.fillStyle = TOP_D; g.fillRect(300 - 108, torsoBot - 24, 216, 22); // hem rib
      if (pose.backpack !== false) { // tali ransel cokelat di bahu
        g.strokeStyle = '#744a2a'; g.lineWidth = 30; g.lineCap = 'round';
        [-84, 84].forEach((dx) => {
          g.beginPath(); g.moveTo(300 + dx, torsoTop + 2);
          g.quadraticCurveTo(300 + dx * 1.06, torsoTop + 130, 300 + dx * 0.94, torsoTop + 238); g.stroke();
        });
        g.strokeStyle = INK; g.lineWidth = 4;
        [-84, 84].forEach((dx) => {
          g.beginPath(); g.moveTo(300 + dx - 15, torsoTop + 6);
          g.quadraticCurveTo(300 + dx * 1.06 - 15, torsoTop + 130, 300 + dx * 0.94 - 15, torsoTop + 238); g.stroke();
        });
      }
    }

    // kepala + leher
    const headTilt = ((pose.headTilt || 0) + id.headTilt * 0.55) * Math.PI / 180;
    const look = pose.look || 0;
    g.save();
    g.translate(300, torsoTop - 6);
    g.rotate(headTilt);
    g.translate(-300, -(torsoTop - 6));
    rrect(300 - 26, torsoTop - 52, 52, 58, 16, SKIN_D, 6); // leher
    const hx = 300 + look * 8, hy = torsoTop - 118;
    // telinga
    [-1, 1].forEach((s) => {
      g.beginPath(); g.ellipse(hx + s * 74, hy + 14, 15, 21, 0, 0, 7);
      g.fillStyle = SKIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    });
    // wajah: Arga rahang sedikit tegas, Ibu oval lembut
    g.beginPath();
    if (ibuF) g.ellipse(hx, hy, 74, 86, 0, 0, 7);
    else {
      g.moveTo(hx - 74, hy - 30);
      g.quadraticCurveTo(hx - 78, hy + 44, hx - 44, hy + 76);
      g.quadraticCurveTo(hx, hy + 94, hx + 44, hy + 76);
      g.quadraticCurveTo(hx + 78, hy + 44, hx + 74, hy - 30);
      g.quadraticCurveTo(hx, hy - 96, hx - 74, hy - 30);
    }
    g.fillStyle = SKIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 7.5; g.stroke();
    g.save(); g.clip();
    g.fillStyle = 'rgba(120,70,40,0.16)'; g.fillRect(hx + 34, hy - 96, 52, 196);
    g.restore();
    // rambut
    if (ibuF) {
      // sanggul uban tipis di atas-belakang + rambut disisir ke belakang
      const bunSway = Math.sin(f * 0.06) * 3 + swing * 5;
      g.beginPath(); g.arc(hx + bunSway, hy - 102, 40, 0, 7);
      g.fillStyle = '#55483e'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
      g.strokeStyle = '#b8aca0'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(hx + bunSway - 8, hy - 108, 24, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
      g.beginPath(); g.arc(hx + bunSway + 10, hy - 96, 17, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.beginPath(); // belahan rambut menutup dahi atas
      g.moveTo(hx - 76, hy - 18);
      g.quadraticCurveTo(hx - 80, hy - 92, hx, hy - 94);
      g.quadraticCurveTo(hx + 80, hy - 92, hx + 76, hy - 18);
      g.quadraticCurveTo(hx + 40, hy - 52, hx, hy - 50);
      g.quadraticCurveTo(hx - 40, hy - 52, hx - 76, hy - 18);
      g.closePath(); g.fillStyle = '#55483e'; g.fill(); g.strokeStyle = INK; g.lineWidth = 6.5; g.stroke();
      g.strokeStyle = 'rgba(200,190,178,0.8)'; g.lineWidth = 5;
      [-34, 0, 34].forEach((dx) => {
        g.beginPath(); g.moveTo(hx + dx, hy - 88);
        g.quadraticCurveTo(hx + dx * 1.25, hy - 66, hx + dx * 1.35, hy - 50); g.stroke();
      });
      // anting kecil
      g.fillStyle = '#f2c14e';
      [-1, 1].forEach((s) => { g.beginPath(); g.arc(hx + s * 76, hy + 38, 6, 0, 7); g.fill(); });
    } else {
      // rambut hitam pendek rapi, belah samping
      g.beginPath();
      g.moveTo(hx - 78, hy - 6);
      g.quadraticCurveTo(hx - 84, hy - 88, hx - 10, hy - 94);
      g.quadraticCurveTo(hx + 82, hy - 92, hx + 78, hy - 16);
      g.quadraticCurveTo(hx + 62, hy - 44, hx + 30, hy - 40);
      g.quadraticCurveTo(hx - 6, hy - 58, hx - 38, hy - 44);
      g.quadraticCurveTo(hx - 66, hy - 34, hx - 78, hy - 6);
      g.closePath(); g.fillStyle = '#1e1a16'; g.fill(); g.strokeStyle = INK; g.lineWidth = 6.5; g.stroke();
      g.strokeStyle = 'rgba(120,110,100,0.55)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hx - 44, hy - 74); g.quadraticCurveTo(hx + 6, hy - 86, hx + 46, hy - 70); g.stroke();
      g.fillStyle = '#1e1a16'; // cambang tipis
      g.fillRect(hx - 80, hy - 14, 13, 40); g.fillRect(hx + 67, hy - 14, 13, 40);
    }
    drawFace(g, who, hx, hy + 8, pose.expr || 'neutral', look, blinkAt(f, ibuF ? 9 : 5), f, pose.talk || 0);
    g.restore(); // kepala

    // lengan dekat / dua lengan peluk di depan torso
    let handR = null, handL = null;
    if (hugPose || frontArm) { handL = drawArm('L', pose.L); handR = drawArm('R', pose.R || 'hang'); }
    else handR = drawArm('R', pose.R || 'hang');

    // properti di tangan: telepon / foto
    const phoneSide = pose.R === 'phone' ? handR : pose.L === 'phone' ? handPos('L', 'phone') : null;
    if (phoneSide) {
      g.save(); g.translate(phoneSide[0] + 6, phoneSide[1] - 18); g.rotate(0.24);
      rrect(-17, -52, 36, 72, 9, '#1c1e24', 5);
      g.fillStyle = pose.phoneGlow ? '#ffe9b0' : '#5d7ea8';
      g.fillRect(-11, -44, 24, 52);
      g.restore();
    }
    if (pose.L === 'holdPhoto' || pose.R === 'holdPhoto') {
      g.save(); g.translate(300, 500); g.rotate(-0.04 + Math.sin(f * 0.05) * 0.015);
      rrect(-64, -84, 128, 158, 8, '#f6f1e6', 6);
      g.fillStyle = '#e8b47e'; g.fillRect(-52, -72, 104, 118);
      g.fillStyle = '#3a6ea5'; g.beginPath(); g.roundRect(-34, 2, 68, 46, 16); g.fill();
      g.fillStyle = '#c98d64'; g.beginPath(); g.ellipse(0, -26, 27, 31, 0, 0, 7); g.fill();
      g.fillStyle = '#55483e'; g.beginPath(); g.arc(0, -62, 15, 0, 7); g.fill();
      g.beginPath(); g.ellipse(0, -46, 29, 17, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#2c2018';
      g.beginPath(); g.ellipse(-10, -25, 3.4, 4.4, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(10, -25, 3.4, 4.4, 0, 0, 7); g.fill();
      g.strokeStyle = '#8a4a34'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(0, -15, 11, 0.3, Math.PI - 0.3); g.stroke();
      g.restore();
    }
    g.restore(); // badan atas
    g.restore();
  }
  // Mulut per suku kata: timing kata dialog (waktu video 60 dtk) + jumlah
  // suku kata per kata (gugus vokal). Frame scene (55 dtk) dipetakan balik
  // ke waktu video lewat batas piecewise yang sama dengan Video.tsx.
  const WORDS = {
    arga: [[2.376,2.515,1],[2.515,2.794,2],[2.794,3.072,2],[3.072,3.49,3],[3.49,3.629,1],[3.982,4.316,2],[4.316,4.65,2],[15.155,15.403,2],[15.403,15.651,1],[15.929,16.27,2],[16.27,16.61,2],[20.207,20.578,2],[20.578,20.949,2],[20.949,21.32,2],[21.32,21.876,3],[21.876,22.247,2],[34.704,34.995,2],[34.995,35.14,1],[35.557,35.891,2],[35.891,36.225,2],[40.255,40.61,2],[40.61,40.788,1],[41.041,41.275,2],[41.275,41.509,2],[41.509,41.743,2],[41.743,42.21,4],[42.21,42.327,1],[47.439,47.607,1],[47.607,47.944,2],[47.944,48.281,2],[53.573,53.799,1],[53.799,54.25,2],[54.25,54.476,1],[54.836,55.096,2],[55.096,55.356,2],[55.356,55.746,3],[55.746,56.265,4]],
    ibu: [[5.0,5.239,2],[5.239,5.478,1],[5.935,6.533,4],[6.98,7.241,2],[7.241,7.633,3],[7.633,8.024,3],[8.024,8.155,1],[8.155,8.416,2],[12.396,12.754,2],[12.754,13.112,2],[13.315,13.646,2],[13.646,14.143,3],[14.143,14.474,2],[14.474,14.639,1],[14.639,14.805,1],[27.53,27.923,2],[27.923,28.317,2],[28.317,28.514,1],[28.514,28.907,2],[28.907,29.301,2],[29.301,29.694,2],[29.694,30.087,2],[30.087,30.481,2],[30.481,30.874,2],[36.574,37.026,2],[37.444,37.776,2],[37.776,38.107,2],[38.107,38.273,1],[38.716,38.978,2],[38.978,39.24,2],[39.24,39.764,4],[42.677,42.944,2],[42.944,43.211,1],[43.501,43.772,2],[43.772,44.043,2],[44.043,44.314,2],[44.314,44.72,3],[51.0,51.15,3],[51.15,51.25,2],[51.25,51.35,2],[51.35,51.5,3],[51.5,51.6,2],[51.812,53.223,1]],
  };
  const OLD_B = [0, 9, 16, 26, 35, 43, 55];
  const NEW_B = [0, 9.5, 17, 24.5, 32.5, 45, 60];
  const toVideoT = (f) => {
    const t = f / 30;
    for (let i = 0; i < OLD_B.length - 1; i++)
      if (t <= OLD_B[i + 1])
        return NEW_B[i] + ((t - OLD_B[i]) / (OLD_B[i + 1] - OLD_B[i])) * (NEW_B[i + 1] - NEW_B[i]);
    return 60;
  };
  const talkAt = (who, f) => {
    const t = toVideoT(f);
    for (const [s, e, syl] of WORDS[who]) {
      const end = Math.min(e, s + 0.45 * syl); // jeda antar kata bukan bicara
      if (t >= s && t <= end) {
        const ph = ((t - s) / Math.max(0.05, end - s)) * syl;
        return 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * ph));
      }
    }
    return 0;
  };
  const drawArga = (f, pose) => { drawHuman(arga.canvas.getContext('2d'), 'arga', f, {...pose, talk: talkAt('arga', f)}); arga.tex.needsUpdate = true; };
  const drawIbu = (f, pose) => { drawHuman(ibu.canvas.getContext('2d'), 'ibu', f, {...pose, talk: talkAt('ibu', f)}); ibu.tex.needsUpdate = true; };
  const place = (ch, x, groundY, z, flip = false) => {
    ch.mesh.position.set(x, groundY + ch.h / 2, z);
    ch.mesh.scale.x = flip ? -1 : 1;
    ch.blob.position.set(x, groundY + 0.03, z);
    ch.blob.material.opacity = 0.42;
    ch.mesh.visible = true; ch.blob.visible = true;
    faceCam(ch.mesh, 0.92);
  };
  const hide = (ch) => { ch.mesh.visible = false; ch.blob.visible = false; };

  // ================= KAMERA (cut antar set = kunci 1 frame) =================
  const CAM = [
    { f: 0,    p: [1.7, 2.7, 11.8],  l: [-0.4, 1.55, -1.2] },  // S1 wide rumah pagi
    { f: 70,   p: [0.9, 2.0, 7.7],   l: [-0.5, 1.35, -1.3] },  // dolly masuk teras
    { f: 150,  p: [-3.0, 1.82, 5.5], l: [-0.3, 1.32, -1.35] }, // OTS cium tangan/usap kepala
    { f: 215,  p: [-1.9, 1.78, 6.7], l: [0.0, 1.25, -0.7] },   // Arga jalan menjauh
    { f: 270,  p: [0.7, 1.9, 8.5],   l: [0.3, 1.2, 0.6] },     // menoleh di gerbang
    { f: 271,  p: [5.8, 2.55, 0.2],  l: [-1.4, 1.35, 3.2] },   // S2 cut: jalan + halte
    { f: 352,  p: [5.4, 2.25, 1.1],  l: [0.4, 1.4, 4.7] },     // bus berhenti, tracking
    { f: 400,  p: [5.4, 2.25, 1.1],  l: [0.4, 1.4, 4.7] },    // Arga naik, pintu bus
    { f: 428,  p: [7.4, 2.45, 10.9], l: [0.8, 1.6, 2.6] },    // whip ke sisi jalan: bus pergi, Ibu melambai
    { f: 480,  p: [6.2, 2.75, 12.0], l: [1.9, 1.7, 3.4] },    // bus mengecil, rumah+Ibu di belakang (match cut)
    { f: 481,  p: [37.1, 2.35, 4.3], l: [39.3, 1.12, -1.6] },  // S3 cut: kamar kos malam
    { f: 620,  p: [37.9, 1.98, 3.0], l: [39.05, 1.2, -1.65] },// lembur mengetik
    { f: 705,  p: [40.7, 1.8, 2.0],  l: [39.05, 1.28, -1.7] },// orbit pelan ke foto
    { f: 780,  p: [39.85, 1.6, 0.2],  l: [39.05, 1.36, -1.72] }, // ECU wajah rindu
    { f: 781,  p: [80.5, 3.45, 3.7], l: [80.0, 0.9, -1.25] },  // S4 cut: high angle dapur
    { f: 925,  p: [79.1, 2.5, 2.9],  l: [79.85, 1.05, -1.55] },// kursi kosong FG
    { f: 1050, p: [79.5, 1.86, 1.6], l: [79.72, 1.22, -1.85] },// push-in Ibu menunggu
    { f: 1051, p: [38.0, 2.15, 3.4], l: [40.4, 1.55, -2.4] },   // S5 cut: hujan jendela kos
    { f: 1120, p: [38.5, 1.9, 2.4],  l: [39.4, 1.32, -1.9] },  // telepon berdering -> angkat
    { f: 1170, p: [39.5, 1.66, 1.05], l: [39.05, 1.36, -1.72] },// Arga tersenyum di telepon
    { f: 1171, p: [78.5, 1.82, 2.3], l: [79.75, 1.26, -1.85] },// cut: Ibu di rumah, hujan dissolve
    { f: 1290, p: [79.25, 1.66, 1.35], l: [79.7, 1.3, -1.9] }, // Ibu tersenyum hangat
    { f: 1291, p: [4.8, 2.25, 10.0], l: [0.1, 1.4, 0.4] },     // S6 cut: senja, Arga pulang
    { f: 1368, p: [2.3, 1.92, 7.5],  l: [-0.25, 1.35, -0.8] }, // pintu terbuka, Ibu keluar
    { f: 1438, p: [-2.7, 1.82, 5.0], l: [-0.38, 1.3, -0.65] }, // orbit peluk di teras
    { f: 1562, p: [1.9, 2.35, 6.6],  l: [-0.38, 1.35, -0.85] },// orbit lanjut
    { f: 1650, p: [0.6, 4.7, 12.8],  l: [-0.4, 1.7, -1.6] },   // crane pull-back rumah senja
  ];
  function camAt(f) {
    let a = CAM[0], b = CAM[CAM.length - 1];
    for (let i = 0; i < CAM.length - 1; i++)
      if (f >= CAM[i].f && f <= CAM[i + 1].f) { a = CAM[i]; b = CAM[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    camera.position.set(lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t));
    camera.lookAt(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
    camera.fov = 46;
    camera.updateProjectionMatrix();
    camera.rotation.z += Math.sin(f * 0.011) * 0.0022;
  }

  // palet cahaya per babak: pagi -> kos malam -> dapur sore -> hujan -> senja emas
  const LIGHTS = [
    { f: 0,    bg: '#a8c8e0', fog: '#bcd4e6', hemi: 1.18, hemiSky: '#d4e8f6', sun: 2.05, sunCol: '#fff0d0', sunOff: [9, 10, 7], tx: 0, kos: 0, dapur: 0, teras: 0 },
    { f: 270,  bg: '#b4d0e4', fog: '#c2d8e8', hemi: 1.2, hemiSky: '#d8ecf8', sun: 2.1, sunCol: '#fff2d4', sunOff: [9, 10, 7], tx: 0, kos: 0, dapur: 0, teras: 0 },
    { f: 480,  bg: '#a9c6de', fog: '#b8d0e2', hemi: 1.15, hemiSky: '#d0e4f2', sun: 2.0, sunCol: '#ffedd0', sunOff: [9, 9, 7], tx: 0, kos: 0, dapur: 0, teras: 0 },
    { f: 481,  bg: '#232c44', fog: '#2a3350', hemi: 0.4, hemiSky: '#5d7099', sun: 0.24, sunCol: '#8fb0d8', sunOff: [6, 8, 6], tx: 40, kos: 11, dapur: 0, teras: 0 },
    { f: 780,  bg: '#202842', fog: '#28304c', hemi: 0.38, hemiSky: '#5d7099', sun: 0.22, sunCol: '#8fb0d8', sunOff: [6, 8, 6], tx: 40, kos: 12, dapur: 0, teras: 0 },
    { f: 781,  bg: '#e8c49a', fog: '#e8cba8', hemi: 0.82, hemiSky: '#ffe2bc', sun: 1.35, sunCol: '#ffb36b', sunOff: [8, 6, 5], tx: 80, kos: 0, dapur: 10, teras: 0 },
    { f: 1050, bg: '#e2ba90', fog: '#e4c29e', hemi: 0.8, hemiSky: '#ffdcae', sun: 1.25, sunCol: '#ffa95c', sunOff: [8, 5, 5], tx: 80, kos: 0, dapur: 11, teras: 0 },
    { f: 1051, bg: '#2a3450', fog: '#323c58', hemi: 0.42, hemiSky: '#6d84ad', sun: 0.28, sunCol: '#9db8dc', sunOff: [6, 8, 6], tx: 40, kos: 11, dapur: 0, teras: 0 },
    { f: 1170, bg: '#2a3450', fog: '#323c58', hemi: 0.42, hemiSky: '#6d84ad', sun: 0.28, sunCol: '#9db8dc', sunOff: [6, 8, 6], tx: 40, kos: 12, dapur: 0, teras: 0 },
    { f: 1171, bg: '#e8c49a', fog: '#e8cba8', hemi: 0.84, hemiSky: '#ffe2bc', sun: 1.32, sunCol: '#ffb36b', sunOff: [8, 6, 5], tx: 80, kos: 0, dapur: 12, teras: 0 },
    { f: 1290, bg: '#e6c096', fog: '#e8c6a2', hemi: 0.82, hemiSky: '#ffdfb4', sun: 1.28, sunCol: '#ffae62', sunOff: [8, 5.5, 5], tx: 80, kos: 0, dapur: 12, teras: 0 },
    { f: 1291, bg: '#f2b47e', fog: '#eeb287', hemi: 0.98, hemiSky: '#ffd9ae', sun: 1.95, sunCol: '#ff9a4e', sunOff: [-10, 4.2, 6], tx: 0, kos: 0, dapur: 0, teras: 9 },
    { f: 1650, bg: '#e89a6e', fog: '#e2a078', hemi: 0.9, hemiSky: '#ffcfa0', sun: 1.75, sunCol: '#ff8f42', sunOff: [-10, 3.2, 6], tx: 0, kos: 0, dapur: 0, teras: 12 },
  ];
  function lightAt(f) {
    let a = LIGHTS[0], b = LIGHTS[LIGHTS.length - 1];
    for (let i = 0; i < LIGHTS.length - 1; i++)
      if (f >= LIGHTS[i].f && f <= LIGHTS[i + 1].f) { a = LIGHTS[i]; b = LIGHTS[i + 1]; break; }
    const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
    scene.background.copy(lerpC(a.bg, b.bg, t));
    scene.fog.color.copy(lerpC(a.fog, b.fog, t));
    hemi.intensity = lerp(a.hemi, b.hemi, t);
    hemi.color.copy(lerpC(a.hemiSky, b.hemiSky, t));
    sun.intensity = lerp(a.sun, b.sun, t);
    sun.color.copy(lerpC(a.sunCol, b.sunCol, t));
    const tx = lerp(a.tx, b.tx, t);
    sun.position.set(tx + lerp(a.sunOff[0], b.sunOff[0], t), lerp(a.sunOff[1], b.sunOff[1], t), lerp(a.sunOff[2], b.sunOff[2], t));
    sun.target.position.set(tx, 0.8, -1);
    kosLamp.intensity = lerp(a.kos, b.kos, t) + (f >= 481 && f < 1171 ? Math.sin(f * 0.35) * 0.5 : 0);
    dapurLamp.intensity = lerp(a.dapur, b.dapur, t);
    terasLamp.intensity = lerp(a.teras, b.teras, t) + (f >= 1291 ? Math.sin(f * 0.3) * 0.4 : 0);
    const outdoor = f < 481 || f >= 1291;
    sunBall.visible = outdoor;
    if (outdoor) {
      const senjaK = seg(f, 1291, 1500);
      sunBall.position.set(lerp(13, -12.5, senjaK), lerp(7.5, 2.7, senjaK), -32);
      sunBall.material.color.copy(lerpC('#fff3c4', '#ff9a4e', senjaK));
      sunBall.scale.setScalar(1 + senjaK * 0.55);
    }
    moonBall.visible = false;
    bulbMesh.material.color.set(f >= 1291 ? '#ffe9b8' : '#e8dcc2');
  }

  const updateSteam = (arr, f, active) => {
    arr.forEach((s) => {
      const ph = ((f * 0.0045 * s.sp + s.ph) % 1 + 1) % 1;
      s.m.position.set(
        s.origin.x + s.dx + Math.sin(ph * 5 + s.ph * 9) * 0.07,
        s.origin.y + ph * 0.62,
        s.origin.z + s.dz + ph * 0.05);
      const sc = s.size * (0.35 + ph * 0.95);
      s.m.scale.set(sc, sc * 0.85, sc);
      s.m.material.opacity = active * 0.5 * (1 - ph) * seg(ph, 0, 0.16);
      s.m.visible = s.m.material.opacity > 0.012;
      if (s.m.visible) faceCam(s.m);
    });
  };
  const updateRain = (f, boxMin, boxSize, opacity) => {
    rainMat.opacity = opacity;
    rain.visible = opacity > 0.02;
    if (!rain.visible) return;
    for (let i = 0; i < RAIN_N; i++) {
      const s = rainSeed[i];
      const fall = ((s.y + f * 0.028 * s.sp) % 1 + 1) % 1;
      const x = boxMin[0] + s.x * boxSize[0] + fall * 0.22;
      const y = boxMin[1] + (1 - fall) * boxSize[1];
      const z = boxMin[2] + s.z * boxSize[2];
      rainPos.set([x, y, z, x - 0.045, y - 0.24, z], i * 6);
    }
    rainGeo.attributes.position.needsUpdate = true;
  };

  function renderFrame(f) {
    camAt(f);
    lightAt(f);
    arga.mesh.material.opacity = 1;
    // lingkungan hidup: awan, daun pohon, tirai, kipas, jam, daun jatuh
    clouds.forEach((c) => { c.g.position.x = c.x + ((f * 0.006 * c.sp) % 6); });
    [fgTree, bgTree].forEach((t, ti) => t.crowns.forEach((c, i) => {
      c.rotation.z = Math.sin(f * 0.028 + i * 1.4 + ti * 2) * 0.016;
    }));
    pots.forEach((p, pi) => p.crowns.forEach((c, i) => {
      c.rotation.z = Math.sin(f * 0.04 + i + pi * 2) * 0.02;
    }));
    terasBulb.rotation.z = Math.sin(f * 0.045) * 0.045;
    dapurBulb.rotation.z = Math.sin(f * 0.04 + 1) * 0.03;
    kosCurtL.rotation.z = Math.sin(f * 0.05) * 0.02;
    kosCurtR.rotation.z = Math.sin(f * 0.05 + 1.4) * 0.02;
    dapurCurtL.rotation.z = Math.sin(f * 0.045) * 0.028;
    dapurCurtR.rotation.z = Math.sin(f * 0.045 + 1.2) * 0.028;
    fanBlades.rotation.z = f * 0.85;
    fanHead.rotation.y = Math.sin(f * 0.021) * 0.55;
    minHand.rotation.z = -((f * 0.012) % (Math.PI * 2)) - 2.2;
    hourHand.rotation.z = -((f * 0.001) % (Math.PI * 2)) - 4.6;
    leaves.forEach((lf) => {
      const ph = ((f * 0.0035 * lf.sp + lf.ph) % 1 + 1) % 1;
      lf.m.position.set(lf.x + Math.sin(ph * 9 + lf.ph * 20) * 0.4 - ph * 1.1, 3.6 - ph * 3.5, lf.z);
      lf.m.rotation.set(f * 0.06 + lf.ph * 9, f * 0.045, lf.ph * 7);
      lf.m.visible = (f < 481 || f >= 1291) && ph < 0.97;
    });
    updateSteam(steamDapur, f, (f >= 781 && f < 1051) || (f >= 1171 && f < 1291) ? 1 : 0);
    updateSteam(steamMug, f, (f >= 481 && f < 781) || (f >= 1051 && f < 1171) ? 0.8 : 0);
    // hujan: S5 kos di jendela, lalu particle dissolve di dapur memudar
    if (f >= 1051 && f < 1171) updateRain(f, [40.55, 1.2, -2.82], [2.0, 1.78, 0.1], 0.8);
    else if (f >= 1171 && f < 1245) updateRain(f, [78.2, 0.2, 0.4], [3.6, 3.2, 1.6], 0.55 * (1 - seg(f, 1195, 1245)));
    else updateRain(f, [0, 0, 0], [1, 1, 1], 0);
    drops.forEach((d) => {
      const ph = ((f * 0.006 * d.sp + d.ph) % 1 + 1) % 1;
      d.m.position.set(d.x, d.y0 - ph * 0.55, -2.83);
      d.m.material.opacity = f >= 1051 && f < 1171 ? 0.75 * (1 - ph * 0.6) : 0;
      d.m.visible = d.m.material.opacity > 0.03;
    });
    // pintu rumah: tertutup, terbuka saat pulang
    doorPivot.rotation.y = -1.85 * seg(f, 1352, 1396);
    // bus: datang -> berhenti -> berangkat akselerasi, roda ikut jarak
    let busX = -30;
    if (f >= 270 && f < 352) busX = lerp(-12.5, -0.5, seg(f, 270, 352));
    else if (f >= 352 && f < 400) busX = -0.5;
    else if (f >= 400 && f < 500) { const t = ramp(f, 400, 500); busX = -0.5 + t * t * 15.5; }
    else if (f >= 500) busX = 15;
    bus.position.set(busX, (f >= 270 && f < 352) || (f >= 400 && f < 490) ? Math.abs(Math.sin(f * 0.5)) * 0.012 : 0, 5.6);
    bus.visible = f >= 262 && f < 520;
    busWheels.forEach((w) => { w.rotation.z = -busX / 0.52; });
    // telepon kos berdering: getar + layar menyala
    const ringK = seg(f, 1082, 1092) * (1 - seg(f, 1118, 1130));
    phoneKos.position.x = 0.28 + Math.sin(f * 2.3) * 0.012 * ringK;
    phoneKos.rotation.y = -0.4 + Math.sin(f * 2.3) * 0.09 * ringK;
    phoneScreen.material.color.copy(lerpC('#31435e', '#ffe9b0', ringK));
    photoFrame.visible = f < 655 || f >= 1051;
    phoneKos.visible = !(f >= 1122 && f < 1291); // telepon sudah diangkat

    // ================= KOREOGRAFI KARAKTER =================
    if (f < 270) {
      // S1 PAMIT pagi di teras
      const bowK = seg(f, 68, 98) * (1 - seg(f, 122, 152));
      const strokeK = seg(f, 128, 148) * (1 - seg(f, 168, 188));
      if (f < 175) {
        drawArga(f, {
          expr: f < 130 ? 'sad' : 'smile', bow: bowK, lean: strokeK * 0.08,
          L: bowK > 0.25 ? 'bowHands' : 'strap', R: bowK > 0.25 ? 'bowHands' : 'hang',
          look: 0.72, headTilt: bowK * 6 + strokeK * 5,
        });
        place(arga, -0.86, 0.2, -1.32);
      } else {
        const [ax, az] = track(f, [[175, -0.86, -1.32], [212, -0.5, -0.25], [243, -0.42, 1.35], [270, -0.36, 2.95]]);
        const gy = az < -0.35 ? 0.2 : az < 0.1 ? lerp(0.2, 0, ramp(az, -0.35, 0.1)) : 0;
        drawArga(f, {
          expr: 'sad', walk: f * 0.052, look: -0.85, headTilt: -6,
          L: 'hang', R: f > 232 ? 'wave' : 'hang',
        });
        place(arga, ax, gy, az);
      }
      drawIbu(f, {
        expr: 'tearful', look: -0.72, headTilt: -4,
        L: bowK > 0.25 ? 'extend' : strokeK > 0.25 ? 'stroke' : f >= 182 ? 'wave' : 'clasp',
        R: 'clasp',
      });
      place(ibu, 0.04, 0.2, -1.38);
    } else if (f < 481) {
      // S2 BUS: Arga menunggu halte, naik, bus berangkat; Ibu melambai mengecil
      drawIbu(f, { expr: 'tearful', look: 0.55, headTilt: -3, L: 'wave', R: 'clasp' });
      place(ibu, 0.04, 0.2, -1.38);
      if (f < 355) {
        drawArga(f, { expr: 'sad', look: f < 320 ? -0.8 : 0.3, headTilt: -4, L: 'strap', R: 'hang' });
        place(arga, 2.15, 0.1, 3.05);
      } else if (f < 402) {
        const [ax, az] = track(f, [[355, 2.15, 3.05], [378, 2.12, 3.95], [402, 2.12, 4.5]]);
        drawArga(f, { expr: 'sad', walk: f * 0.052, look: 0.2, L: 'hang', R: 'strap' });
        place(arga, ax, lerp(0.1, 0.32, seg(f, 378, 402)), az);
        arga.mesh.material.opacity = 1 - seg(f, 388, 400);
        arga.blob.material.opacity = 0.42 * (1 - seg(f, 388, 400));
      } else hide(arga);
    } else if (f < 781) {
      // S3 KOS malam: lembur, berhenti, menatap foto Ibu
      hide(ibu);
      let pose;
      if (f < 612) pose = { expr: 'tired', sit: 1, lean: 0.15, look: 0.18, headTilt: 7, L: 'type', R: 'type', backpack: false };
      else if (f < 662) pose = { expr: 'rindu', sit: 1, lean: 0.03, look: 0.82, headTilt: -5, L: 'lap', R: 'lap', backpack: false };
      else pose = { expr: f > 725 ? 'tearful' : 'rindu', sit: 1, lean: 0.07, look: 0.12, headTilt: -6, L: 'holdPhoto', R: 'holdPhoto', backpack: false };
      drawArga(f, pose);
      place(arga, 39.08, -0.06, -1.78);
    } else if (f < 1051) {
      // S4 IBU menunggu di meja makan, kursi kosong seberang
      hide(arga);
      let pose;
      if (f < 905) pose = { expr: 'wait', sit: 1, look: 0.58, headTilt: -4, L: 'clasp', R: 'clasp' };
      else if (f < 968) pose = { expr: 'tearful', sit: 1, look: 0.3, headTilt: 5, L: 'table', R: 'wipe' };
      else pose = { expr: 'wait', sit: 1, look: 0.62, headTilt: -5, L: 'table', R: 'table' };
      drawIbu(f, pose);
      place(ibu, 79.7, 0, -1.92);
    } else if (f < 1171) {
      // S5a HUJAN di kos: telepon berdering, Arga mengangkat tersenyum
      hide(ibu);
      let pose;
      if (f < 1095) pose = { expr: 'tired', sit: 1, lean: 0.13, look: 0.75, headTilt: 4, L: 'type', R: 'type', backpack: false };
      else if (f < 1122) pose = { expr: 'rindu', sit: 1, lean: 0.08, look: 0.55, headTilt: -3, L: 'lap', R: 'reach', backpack: false };
      else pose = { expr: f > 1145 ? 'joy' : 'smile', sit: 1, lean: -0.03, look: 0.35, headTilt: -7, L: 'lap', R: 'phone', backpack: false, phoneGlow: true };
      drawArga(f, pose);
      place(arga, 39.08, -0.06, -1.78);
    } else if (f < 1291) {
      // S5b Ibu di rumah memegang telepon, tersenyum hangat
      hide(arga);
      drawIbu(f, {
        expr: f > 1215 ? 'binar' : 'smile', sit: 1, look: -0.3, headTilt: -8,
        L: 'clasp', R: 'phone', phoneGlow: true,
      });
      place(ibu, 79.7, 0, -1.92);
    } else {
      // S6 PULANG senja: Arga berlari pulang, Ibu keluar, peluk di teras
      const hugK = seg(f, 1428, 1454);
      if (f < 1428) {
        const [ax, az] = track(f, [[1291, 6.4, 2.62], [1342, 1.9, 2.6], [1382, -0.42, 1.5], [1408, -0.62, 0.1], [1428, -0.78, -0.5]]);
        const gy = az < -0.3 ? lerp(0, 0.2, ramp(az, -0.3, -0.5)) : 0;
        drawArga(f, {
          expr: 'binar', walk: f * 0.082, run: true, lean: 0.16, look: -0.35, headTilt: -4,
          L: 'run', R: 'run',
        });
        place(arga, ax, gy, az);
      } else {
        const sway = Math.sin((f - 1428) * 0.045) * 2.2;
        drawArga(f, {
          expr: 'joy', lean: 0.1, look: 0.55, headTilt: 9 + sway * 0.4, tilt: sway * 0.35,
          L: 'hug', R: 'hug',
        });
        place(arga, lerp(-0.78, -0.64, hugK), 0.2, -0.58);
      }
      if (f < 1366) hide(ibu);
      else if (f < 1428) {
        const [ix, iz] = track(f, [[1366, -0.42, -1.95], [1398, -0.2, -1.25], [1428, 0.02, -0.52]]);
        drawIbu(f, {
          expr: 'binar', walk: f * 0.07, lean: 0.1, look: -0.5, headTilt: -5,
          L: 'reach', R: 'reach',
        });
        place(ibu, ix, 0.2, iz);
      } else {
        const sway = Math.sin((f - 1428) * 0.045) * 2.2;
        drawIbu(f, {
          expr: 'binar', lean: 0.1, look: 0.55, headTilt: 9 - sway * 0.4, tilt: -sway * 0.35,
          L: 'hug', R: 'hug', flip: true,
        });
        place(ibu, lerp(0.02, -0.1, hugK), 0.2, -0.52);
      }
    }
    renderer.render(scene, camera);
  }
  return { renderFrame, drawHuman };
}
