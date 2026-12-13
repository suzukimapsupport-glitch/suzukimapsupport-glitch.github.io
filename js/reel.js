/* 口コミ・マップサポート v2 — real-time 3D reel (Three.js)
   One hero object that changes with scroll:
   01 glossy map pin -> 02 pin drops onto a night city -> 03 phone listing (stars and reviews rise)
   -> 04 your shop climbs the list -> 05 ring of homepage samples */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const K = window.KMS || (window.KMS = { P: 0, mx: 0, my: 0 });
const stage = document.getElementById('stage');
const canvas = document.getElementById('gl');
const reduce = !!K.reduce;

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const seg = (p, a, b) => clamp((p - a) / (b - a));
const io = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const oc = t => 1 - Math.pow(1 - t, 3);
const back = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const bounce = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; };
const lerp = (a, b, t) => a + (b - a) * t;
const win = (p, a, b, f = .1) => seg(p, a - f, a) * (1 - seg(p, b, b + f)); // 0..1 window with fades

async function main() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  /* fonts used inside canvas textures (Japanese subsets load on demand) */
  const JP = '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
  const MIN = '"Shippori Mincho B1", serif';
  const ALLTXT = 'あなたのお店〇〇食堂△△亭□□屋◇◇軒××カフェ▽▽酒場たい焼き駅営業中評価以上持ち帰り19:00まで口コミに返信あり2日前に投稿なしルート電話保存共有連絡が遅く、説明もわかりにくくて不安でした。ご利用ありがとうございました。ご連絡が遅れ、ご説明でもご不安な思いをさせてしまい、申し訳ございません。連絡の速さと説明の仕方を見直してまいります。私たちが作る返信Y.K3日前定食0123456789.()写真が少ない代行オーナーからの';
  try {
    await Promise.all([
      document.fonts.load('400 100px Anton', 'MAPSONLY2–3REPLYEVERYSHOP'),
      document.fonts.load(`800 100px ${MIN}`, '代行'),
      document.fonts.load(`500 40px ${JP}`, ALLTXT),
      document.fonts.load(`700 40px ${JP}`, ALLTXT),
      document.fonts.load(`900 40px ${JP}`, ALLTXT),
    ]);
  } catch (e) { /* draw with fallback fonts */ }

  /* ---------- scenes, cameras, light ---------- */
  const bg = new THREE.Scene();      // words + far stars (always behind)
  const scene = new THREE.Scene();   // hero objects
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
  const wcam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = env; bg.environment = env;
  scene.environmentIntensity = .85; bg.environmentIntensity = .8;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x331a10, .7);
  const key = new THREE.DirectionalLight(0xfff1e0, 1.9); key.position.set(4, 7, 9);
  const rim = new THREE.DirectionalLight(0xffb27a, 2.2); rim.position.set(-7, 3, -5);
  const fill = new THREE.PointLight(0xff7a3c, 0, 14, 1.6);
  scene.add(hemi, key, rim, fill);
  bg.add(new THREE.HemisphereLight(0xffffff, 0x331a10, .8));
  const bkey = new THREE.DirectionalLight(0xffffff, 2); bkey.position.set(3, 5, 6); bg.add(bkey);

  /* ---------- helpers ---------- */
  function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function roundedPlane(w, h, r, seg = 10) {
    const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ShapeGeometry(s, seg); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
    return g;
  }
  function roundedBox(w, h, d, r, bevel) {
    const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 18 });
    g.translate(0, 0, -d / 2); return g;
  }
  function stars(g, x, y, size, fillFrac, gap = 1.12) {
    for (let i = 0; i < 5; i++) {
      const cx = x + i * size * gap + size / 2, cy = y;
      const path = new Path2D();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? size * .22 : size * .5; path[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
      path.closePath();
      g.fillStyle = '#dcd7cf'; g.fill(path);
      const f = clamp(fillFrac * 5 - i);
      if (f > 0) { g.save(); g.beginPath(); g.rect(cx - size / 2, cy - size / 2, size * f, size); g.clip(); g.fillStyle = '#f5b301'; g.fill(path); g.restore(); }
    }
  }
  function wrap(g, text, maxW) { const out = []; let line = ''; for (const ch of text) { if (g.measureText(line + ch).width > maxW && line) { if ('、。）」'.includes(ch)) { line += ch; continue; } out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out; }
  function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
  function cover(g, img, x, y, w, h, r) { g.save(); rr(g, x, y, w, h, r); g.clip(); if (img) { const s = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s); } g.restore(); }
  function pinPath(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-6, -10, -14, -16, -14, -26); g.arc(0, -26, 14, Math.PI, 0); g.bezierCurveTo(14, -16, 6, -10, 0, 0); g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fill(); g.shadowColor = 'transparent'; g.beginPath(); g.arc(0, -26, 5.5, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.restore(); }

  const [imM1, imMold, imM3, imHero] = await Promise.all(['img/p_m1.webp', 'img/p_mold.webp', 'img/p_m3.webp', 'img/p_hero.webp'].map(loadImg));

  /* ---------- the hero pin ---------- */
  function pinShape() {
    const s = new THREE.Shape();
    s.moveTo(0, -1.62);
    s.bezierCurveTo(.3, -1.0, 1.0, -.48, 1.0, .42);
    s.absarc(0, .42, 1.0, 0, Math.PI, false);
    s.bezierCurveTo(-1.0, -.48, -.3, -1.0, 0, -1.62);
    const h = new THREE.Path(); h.absarc(0, .42, .44, 0, Math.PI * 2, true); s.holes.push(h);
    return s;
  }
  const pinGeo = new THREE.ExtrudeGeometry(pinShape(), { depth: .46, bevelEnabled: true, bevelThickness: .24, bevelSize: .17, bevelSegments: 12, curveSegments: 64 });
  pinGeo.translate(0, 0, -.23); pinGeo.computeVertexNormals();
  const pinMat = new THREE.MeshPhysicalMaterial({ color: 0xe03200, roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .45 });
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
  function makePin(mat, withBall = true) {
    const g = new THREE.Group(); const m = new THREE.Mesh(pinGeo, mat); g.add(m);
    if (withBall) { const b = new THREE.Mesh(new THREE.SphereGeometry(.3, 48, 32), pearl); b.position.set(0, .42, 0); g.add(b); }
    return g;
  }
  const pinWrap = new THREE.Group(); scene.add(pinWrap);
  const pin = makePin(pinMat); pinWrap.add(pin);

  /* soft shadow blob */
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const g = sc.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const shadowTex = canvasTex(sc);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(shadow);

  /* ---------- gold stars ---------- */
  function starShape(ro = 1, ri = .46) { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? ri : ro; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }
  const starGeo = new THREE.ExtrudeGeometry(starShape(), { depth: .22, bevelEnabled: true, bevelThickness: .14, bevelSize: .1, bevelSegments: 5 }); starGeo.translate(0, 0, -.11);
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffbf2e, metalness: .85, roughness: .22, clearcoat: .6, clearcoatRoughness: .1 });
  const starSpec = [ // x,y,z (in view units), size, speed
    [-.36, .28, 1.5, .26, 1.1], [.42, .3, .8, .2, .8], [.3, -.26, 2.2, .16, 1.4], [.02, .42, 2.6, .12, 1.7], [.12, .38, -1.2, .14, .9],
    [-.47, .2, -.8, .18, 1.2], [.48, .02, 1.8, .11, 1.6], [-.08, .44, 1.2, .1, 1.3]];
  const goldStars = starSpec.map(s => { const m = new THREE.Mesh(starGeo, goldMat); m.userData.s = s; scene.add(m); return m; });
  // far stars that sit behind the giant word
  const farStars = [[-.3, .12, .5], [.34, -.05, .4], [.05, .3, .32], [-.12, -.2, .35], [.22, .26, .28]].map(s => { const m = new THREE.Mesh(starGeo, goldMat); m.userData.s = s; bg.add(m); return m; });

  /* ---------- giant words (canvas textures in the bg pass) ---------- */
  function wordTexture(lines, font) {
    const fs = 360, c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = font.replace('{s}', fs + 'px');
    const m = lines.map(l => g.measureText(l));
    const asc = Math.max(...m.map(x => x.actualBoundingBoxAscent)), desc = Math.max(...m.map(x => x.actualBoundingBoxDescent));
    const lh = (asc + desc) * 1.04, pad = fs * .06;
    let w = Math.max(...m.map(x => x.actualBoundingBoxLeft + x.actualBoundingBoxRight)) + pad * 2, h = lh * lines.length + pad * 2;
    const k = Math.min(1, 4096 / w, 4096 / h);
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); g.scale(k, k);
    g.font = font.replace('{s}', fs + 'px'); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    lines.forEach((l, i) => { const lw = m[i].actualBoundingBoxLeft + m[i].actualBoundingBoxRight; g.fillText(l, (w - lw) / 2 + m[i].actualBoundingBoxLeft, pad + asc + i * lh); });
    const t = canvasTex(c); return { t, a: w / h };
  }
  const WDEF = [
    { l: ['MAPS'], p: ['MAPS'], f: '400 {s} Anton', c: 0xffe7d6 },
    { l: ['ONLY 2–3'], p: ['ONLY', '2–3'], f: '400 {s} Anton', c: 0xcfd9ff },
    { l: ['REPLY'], p: ['REPLY'], f: '400 {s} Anton', c: 0x8fe0bb },
    { l: ['代行'], p: ['代', '行'], f: `800 {s} ${MIN}`, c: 0xff8a9c },
    { l: ['EVERY SHOP'], p: ['EVERY', 'SHOP'], f: '400 {s} Anton', c: 0x8fa6ff },
  ];
  const words = WDEF.map(d => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: d.c, toneMapped: false, opacity: 0 }));
    m.userData.d = d; m.position.z = -20; bg.add(m); return m;
  });
  let wordMode = null;
  function buildWords(portrait) {
    const mode = portrait ? 'p' : 'l'; if (mode === wordMode) return; wordMode = mode;
    words.forEach(m => { const d = m.userData.d; const r = wordTexture(portrait ? d.p : d.l, d.f); if (m.material.map) m.material.map.dispose(); m.material.map = r.t; m.material.needsUpdate = true; m.userData.a = r.a; });
  }

  /* ---------- night city ---------- */
  const city = new THREE.Group(); scene.add(city);
  const N = 13, pitch = 1.08, bw = .74;
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
  const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: .3, transparent: true, envMapIntensity: .22 });
  const bInst = new THREE.InstancedMesh(bGeo, bMat, N * N);
  const heights = []; const dummy = new THREE.Object3D(); const col = new THREE.Color();
  let bi = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - (N - 1) / 2) * pitch, z = (j - (N - 1) / 2) * pitch, d = Math.hypot(x, z);
    let h = .18 + rnd() * rnd() * 1.2 + (d > 3.5 ? rnd() * .8 : 0);
    if (Math.abs(x - .54) < .6 && Math.abs(z - .54) < .6) h = .18; // plaza where the pin lands
    heights.push({ x, z, h });
    dummy.position.set(x, 0, z); dummy.scale.set(bw * (.8 + rnd() * .2), h, bw * (.8 + rnd() * .2)); dummy.updateMatrix(); bInst.setMatrixAt(bi, dummy.matrix);
    col.setHSL(.63 + rnd() * .04, .55, .06 + rnd() * .06); if (rnd() > .93) col.setHSL(.08, .75, .42); bInst.setColorAt(bi, col); bi++;
  }
  city.add(bInst);
  // ground with glowing streets
  const gc = document.createElement('canvas'); gc.width = gc.height = 1024; {
    const g = gc.getContext('2d'); const gr = g.createRadialGradient(512, 512, 40, 512, 512, 512); gr.addColorStop(0, 'rgba(40,56,140,1)'); gr.addColorStop(.7, 'rgba(18,26,70,.85)'); gr.addColorStop(1, 'rgba(10,14,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter';
    const cell = 1024 / (N + 3);
    for (let i = 0; i <= N + 3; i++) { const p = i * cell; const a = .16 + (i % 3 === 0 ? .2 : 0); g.strokeStyle = `rgba(140,170,255,${a})`; g.lineWidth = i % 3 === 0 ? 5 : 2.5; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(1024, p); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(512, 512, 200, 512, 512, 512); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 1024, 1024);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry((N + 3) * pitch, (N + 3) * pitch), new THREE.MeshBasicMaterial({ map: canvasTex(gc), transparent: true, depthWrite: false, toneMapped: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = .001; city.add(ground);
  // little pins on the city
  const dimMat = new THREE.MeshPhysicalMaterial({ color: 0x9aa6d6, roughness: .35, clearcoat: .5, transparent: true });
  const hiMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0, transparent: true });
  const smallSpots = [[-2.7, -.5], [-1.6, 2.7], [2.7, -2.7], [3.8, 1.6], [-3.8, -2.7], [1.6, 3.8], [-.5, -3.8], [-4.9, 1.6], [4.9, -.5], [-2.7, 4.9], [.5, -1.6]];
  const hiSpots = [[-1.62, -.54], [1.62, -1.62]];
  function topAt(x, z) { let best = heights[0], bd = 1e9; heights.forEach(h => { const d = (h.x - x) ** 2 + (h.z - z) ** 2; if (d < bd) { bd = d; best = h; } }); return best.h; }
  const smallPins = smallSpots.map(([x, z], i) => { const g = makePin(dimMat, false); g.position.set(x, topAt(x, z) + .38, z); g.scale.setScalar(.22); g.userData.base = g.position.y; g.userData.i = i; city.add(g); return g; });
  const hiPins = hiSpots.map(([x, z], i) => { const g = makePin(hiMat, false); g.position.set(x, topAt(x, z) + .48, z); g.scale.setScalar(.28); g.userData.base = g.position.y; city.add(g); return g; });
  const TARGET = new THREE.Vector3(.54, .18, .54);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff8a50, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(TARGET.x, TARGET.y + .02, TARGET.z); city.add(ring);
  const ring2 = ring.clone(); ring2.material = ring.material.clone(); city.add(ring2);

  /* ---------- phone ---------- */
  const PW = 1.0, PH = 2.06;
  const phone = new THREE.Group(); scene.add(phone);
  const body = new THREE.Mesh(roundedBox(PW - .08, PH - .08, .06, .15, .04), new THREE.MeshPhysicalMaterial({ color: 0x1a1a1f, metalness: .9, roughness: .28, clearcoat: 1, clearcoatRoughness: .2 }));
  phone.add(body);
  const SW = 800, SH = Math.round(800 * (PH - .07) / (PW - .07));
  const scr = document.createElement('canvas'); scr.width = SW; scr.height = SH; const sg = scr.getContext('2d');
  const scrTex = canvasTex(scr);
  const screen = new THREE.Mesh(roundedPlane(PW - .07, PH - .07, .12), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
  screen.position.z = .076; phone.add(screen);
  const glass = new THREE.Mesh(roundedPlane(PW - .07, PH - .07, .12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .08, roughness: .05, metalness: 0, clearcoat: 1 }));
  glass.position.z = .08; phone.add(glass);
  let lastScreen = '';
  function drawScreen(rating, count, photoA, replied) {
    const sig = rating.toFixed(1) + count + photoA.toFixed(2) + replied; if (sig === lastScreen) return; lastScreen = sig;
    const g = sg, W = SW, H = SH; g.clearRect(0, 0, W, H);
    // map
    g.fillStyle = '#eef0e9'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dbe9d3'; g.fillRect(0, 300, 260, 220); g.fillStyle = '#d3e4f0'; g.fillRect(560, 560, 260, 300); g.fillStyle = '#e6e2d8'; g.fillRect(380, 290, 150, 110);
    const road = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    road(-20, 640, 820, 540, 44, '#fff'); road(-20, 640, 820, 540, 18, '#f7d98a'); road(300, 260, 380, 980, 32, '#fff'); road(-20, 840, 820, 900, 22, '#fff');
    road(640, 260, 670, 980, 18, '#fff'); road(110, 260, 160, 980, 16, '#fff'); road(-20, 420, 820, 450, 14, '#fff');
    pinPath(g, 200, 600, 1.6, '#d93b2b'); pinPath(g, 600, 470, 1.4, '#e57a6e'); pinPath(g, 560, 760, 1.4, '#e57a6e'); pinPath(g, 440, 700, 2.6, '#ff5a1f');
    // status + island
    g.fillStyle = '#000'; rr(g, W / 2 - 110, 26, 220, 62, 31); g.fill();
    g.fillStyle = '#202124'; g.font = `700 32px ${JP}`; g.fillText('9:41', 70, 70); rr(g, W - 120, 48, 52, 24, 7); g.fill();
    // search pill
    g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 6; g.fillStyle = '#fff'; rr(g, 36, 118, W - 72, 100, 50); g.fill(); g.restore();
    g.fillStyle = '#202124'; g.font = `500 36px ${JP}`; g.fillText('たい焼き　〇〇駅', 92, 180);
    g.fillStyle = '#7a5cd6'; g.beginPath(); g.arc(W - 100, 168, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 30px ${JP}`; g.textAlign = 'center'; g.fillText('S', W - 100, 179); g.textAlign = 'left';
    // chips
    let cx = 36; ['営業中', '評価 4.0 以上', '持ち帰り'].forEach(t => { g.font = `700 26px ${JP}`; const w = g.measureText(t).width + 44; g.fillStyle = '#fff'; g.strokeStyle = '#dadce0'; g.lineWidth = 2; rr(g, cx, 240, w, 56, 28); g.fill(); g.stroke(); g.fillStyle = '#3c4043'; g.fillText(t, cx + 22, 278); cx += w + 14; });
    // sheet
    const sy = 940;
    g.save(); g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 30; g.shadowOffsetY = -6; g.fillStyle = '#fff'; rr(g, 0, sy, W, H - sy + 60, 44); g.fill(); g.restore();
    g.fillStyle = '#dadce0'; rr(g, W / 2 - 40, sy + 18, 80, 10, 5); g.fill();
    g.fillStyle = '#202124'; g.font = `900 50px ${JP}`; g.fillText('あなたのお店', 48, sy + 110);
    const nw = g.measureText('あなたのお店').width; g.fillStyle = '#e0602c'; rr(g, 48 + nw + 16, sy + 70, 46, 46, 10); g.fill(); g.fillStyle = '#fff'; g.font = `700 32px ${JP}`; g.textAlign = 'center'; g.fillText('1', 48 + nw + 39, sy + 105); g.textAlign = 'left';
    g.fillStyle = '#202124'; g.font = `700 36px ${JP}`; g.fillText(rating.toFixed(1), 48, sy + 172);
    stars(g, 116, sy + 160, 34, rating / 5); g.fillStyle = '#70757a'; g.font = `500 32px ${JP}`; g.fillText(`(${count})`, 116 + 34 * 1.12 * 5 + 10, sy + 172);
    g.font = `500 30px ${JP}`; g.fillStyle = '#70757a'; g.fillText('たい焼き · ', 48, sy + 226); let mx = 48 + g.measureText('たい焼き · ').width; g.fillStyle = '#188038'; g.fillText('営業中', mx, sy + 226); mx += g.measureText('営業中').width; g.fillStyle = '#70757a'; g.fillText(' · 19:00まで', mx, sy + 226);
    // photos
    const py = sy + 256, pw = (W - 96 - 24) / 3, ph = 230;
    for (let i = 0; i < 3; i++) { const x = 48 + i * (pw + 12); g.save(); rr(g, x, py, pw, ph, 18); g.clip(); g.fillStyle = '#e9e6e1'; g.fillRect(x, py, pw, ph); g.strokeStyle = '#e0dcd5'; g.lineWidth = 10; for (let k = -ph; k < pw; k += 26) { g.beginPath(); g.moveTo(x + k, py + ph); g.lineTo(x + k + ph, py); g.stroke(); } g.restore(); }
    if (photoA < 1) { g.fillStyle = '#9b958c'; g.font = `500 26px ${JP}`; g.textAlign = 'center'; g.fillText('写真が少ない', W / 2, py + ph / 2 + 10); g.textAlign = 'left'; }
    g.globalAlpha = photoA; [imM1, imMold, imM3].forEach((im, i) => cover(g, im, 48 + i * (pw + 12), py, pw, ph, 18)); g.globalAlpha = 1;
    // reply line
    g.font = `700 28px ${JP}`;
    if (replied) { g.fillStyle = '#188038'; g.fillText('✓ 口コミに返信あり · 2日前に投稿', 48, py + ph + 62); }
    else { g.fillStyle = '#b3261e'; g.strokeStyle = '#e3b5b5'; g.lineWidth = 2; rr(g, 48, py + ph + 28, 150, 46, 23); g.stroke(); g.fillText('返信なし', 70, py + ph + 61); }
    // actions
    let ax = 48; const ay = py + ph + 104;['ルート', '電話', '保存', '共有'].forEach((t, i) => { g.font = `700 28px ${JP}`; const w = g.measureText(t).width + 56; if (i === 0) { g.fillStyle = '#e0602c'; rr(g, ax, ay, w, 64, 32); g.fill(); g.fillStyle = '#fff'; } else { g.strokeStyle = '#dadce0'; g.lineWidth = 2; rr(g, ax, ay, w, 64, 32); g.stroke(); g.fillStyle = '#c4501f'; } g.fillText(t, ax + 28, ay + 42); ax += w + 14; });
    // next result
    const ny = ay + 120; g.fillStyle = '#ececec'; g.fillRect(48, ny - 30, W - 96, 2);
    g.fillStyle = '#202124'; g.font = `700 40px ${JP}`; g.fillText('〇〇食堂', 48, ny + 34); g.font = `500 28px ${JP}`; g.fillStyle = '#70757a'; g.fillText('4.3', 48, ny + 86); stars(g, 104, ny + 76, 28, 4 / 5); g.fillText('(18)', 104 + 28 * 1.12 * 5 + 8, ny + 86);
    scrTex.needsUpdate = true;
  }

  /* review cards next to the phone */
  function cardCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const badC = cardCanvas(900, 300), badT = canvasTex(badC);
  { const g = badC.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 300); g.fillStyle = '#8d6e63'; g.beginPath(); g.arc(80, 80, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 36px ${JP}`; g.textAlign = 'center'; g.fillText('Y', 80, 93); g.textAlign = 'left';
    g.fillStyle = '#1d1c20'; g.font = `700 36px ${JP}`; g.fillText('Y.K', 140, 72); stars(g, 140, 112, 30, 2 / 5); g.fillStyle = '#70757a'; g.font = `500 28px ${JP}`; g.fillText('3日前', 140 + 30 * 1.12 * 5 + 14, 122);
    g.fillStyle = '#1d1c20'; g.font = `500 36px ${JP}`; wrap(g, '連絡が遅く、説明もわかりにくくて不安でした。', 800).forEach((l, i) => g.fillText(l, 50, 200 + i * 54)); badT.needsUpdate = true; }
  const REPLY = 'ご利用ありがとうございました。ご連絡が遅れ、ご説明でもご不安な思いをさせてしまい、申し訳ございません。連絡の速さと説明の仕方を見直してまいります。';
  const repC = cardCanvas(900, 470), repT = canvasTex(repC); let lastN = -1;
  function drawReply(n) {
    if (n === lastN) return; lastN = n; const g = repC.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 470); g.fillStyle = '#188038'; g.fillRect(0, 0, 14, 470);
    g.fillStyle = '#e8f3ec'; rr(g, 48, 40, 300, 56, 28); g.fill(); g.fillStyle = '#188038'; g.font = `700 30px ${JP}`; g.fillText('私たちが作る返信', 74, 79);
    g.fillStyle = '#1d1c20'; g.font = `500 36px ${JP}`; const lines = wrap(g, REPLY, 790); let left = n;
    lines.forEach((l, i) => { if (left <= 0) return; const s = [...l].slice(0, left).join(''); left -= [...l].length; g.fillText(s, 50, 160 + i * 56); if (left <= 0 && n < [...REPLY].length) { const w = g.measureText(s).width; g.fillStyle = '#188038'; g.fillRect(54 + w, 128 + i * 56, 4, 42); g.fillStyle = '#1d1c20'; } });
    repT.needsUpdate = true;
  }
  drawReply(0);
  const cardMat = t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true });
  const badCard = new THREE.Mesh(roundedPlane(1.5, .5, .07), cardMat(badT)); scene.add(badCard);
  const repCard = new THREE.Mesh(roundedPlane(1.5, 1.5 * 470 / 900, .07), cardMat(repT)); scene.add(repCard);
  const cardShadow = (m) => { const s = new THREE.Mesh(roundedPlane(1, 1, .08), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .25, depthWrite: false })); scene.add(s); return s; };
  const badSh = cardShadow(), repSh = cardShadow();

  /* ---------- ranking list ---------- */
  const RK = [
    { n: 'あなたのお店', r: 4.9, me: true }, { n: '〇〇食堂', r: 4.3 }, { n: '△△亭', r: 4.1 }, { n: '□□屋', r: 4.0 }, { n: '◇◇軒', r: 3.9 }, { n: '××カフェ', r: 3.8 }, { n: '▽▽酒場', r: 3.7 }];
  const CW = 2.7, CH = .5, GAP = .1;
  const rank = new THREE.Group(); scene.add(rank);
  const rows = RK.map((d, i) => {
    const c = cardCanvas(1080, 200), g = c.getContext('2d');
    g.fillStyle = d.me ? '#fff6ef' : '#ffffff'; g.fillRect(0, 0, 1080, 200);
    if (d.me) { g.fillStyle = '#e0602c'; g.fillRect(0, 0, 16, 200); }
    if (d.me && imHero) cover(g, imHero, 44, 30, 140, 140, 22); else { const gr = g.createLinearGradient(44, 30, 184, 170); gr.addColorStop(0, '#e9e4dc'); gr.addColorStop(1, '#d6d0c6'); g.fillStyle = gr; rr(g, 44, 30, 140, 140, 22); g.fill(); }
    g.fillStyle = '#1d1c20'; g.font = `${d.me ? 900 : 700} 50px ${JP}`; g.fillText(d.n, 220, 92);
    g.fillStyle = '#5f6368'; g.font = `700 34px ${JP}`; g.fillText(d.r.toFixed(1), 220, 152); stars(g, 288, 140, 32, d.r / 5);
    g.font = `500 30px ${JP}`; g.fillStyle = '#188038'; g.fillText('営業中', 288 + 32 * 1.12 * 5 + 18, 152);
    if (d.me) { g.fillStyle = '#e0602c'; rr(g, 840, 66, 200, 68, 34); g.fill(); g.fillStyle = '#fff'; g.font = `700 30px ${JP}`; g.textAlign = 'center'; g.fillText('ルート', 940, 112); g.textAlign = 'left'; }
    const m = new THREE.Mesh(roundedPlane(CW, CH, .1), new THREE.MeshBasicMaterial({ map: canvasTex(c), toneMapped: false, transparent: true }));
    const sh = new THREE.Mesh(roundedPlane(CW, CH, .1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false }));
    sh.position.set(.05, -.07, -.06); m.add(sh); rank.add(m); m.userData.me = !!d.me; return m;
  });
  const nums = RK.map((_, i) => {
    const c = cardCanvas(200, 200), g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '400 170px Anton'; g.textAlign = 'center'; g.fillText(String(i + 1), 100, 180);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, toneMapped: false, depthWrite: false })); rank.add(m); return m;
  });

  /* ---------- ring of homepage samples ---------- */
  const ringG = new THREE.Group(); scene.add(ringG);
  const loader = new THREE.TextureLoader();
  const RH = 2.6, RW = RH * 440 / 952;
  const panels = [1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => {
    const t = loader.load(`img/s${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
    const m = new THREE.Mesh(roundedPlane(RW, RH, .14), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true }));
    ringG.add(m); return m;
  });

  /* ---------- layout ---------- */
  let W = 1, H = 1, portrait = false, vh0 = 1, vw0 = 1;
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight; portrait = W / H < .85;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 821 ? 2 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = wcam.aspect = W / H; camera.updateProjectionMatrix(); wcam.updateProjectionMatrix();
    vh0 = 2 * 12 * Math.tan(15 * Math.PI / 180); vw0 = vh0 * W / H;
    buildWords(portrait);
  }
  resize(); addEventListener('resize', resize);

  /* ---------- per-frame ---------- */
  const tmpC = new THREE.Color(); const camA = new THREE.Vector3(), camB = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  let Ps = K.P, last = performance.now(), time = 0, first = true;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduce) time += dt;
    const raw = K.raw == null ? 0 : K.raw;
    if (raw > 5.05 || raw < -1.2 || document.hidden) { if (!first) return; }
    Ps = (K.shot || reduce) ? K.P : Ps + (K.P - Ps) * Math.min(1, dt * 9);
    const P = Ps, mx = K.mx || 0, my = K.my || 0;
    const visH20 = 2 * 20 * Math.tan(15 * Math.PI / 180), visW20 = visH20 * W / H;

    /* camera path: hero -> city -> hero */
    const toCity = io(seg(P, .8, 1.12)), fromCity = io(seg(P, 1.84, 2.12)), cityW = toCity * (1 - fromCity);
    const cityPos = portrait ? tmp.set(0, 7.5, 24) : tmp.set(0, 4.8, 14.5);
    camA.set(mx * .35, -my * .2 + (P > 4 ? seg(P, 4, 4.2) * 1.0 : 0), 12);
    camera.position.copy(camA).lerp(cityPos, cityW);
    look.set(0, 0, 0).lerp(tmp.set(portrait ? .3 : -.9, portrait ? -.2 : 1.0, 0), cityW);
    camera.lookAt(look);

    /* word layer */
    words.forEach((m, i) => {
      const a = m.userData.a || 4;
      let w = (portrait ? .94 : .92) * visW20, h = w / a; const maxH = (portrait ? .4 : .46) * visH20; if (h > maxH) { h = maxH; w = h * a; }
      const inT = i === 0 ? 1 : oc(seg(P, i - .06, i + .1)), out = i === 4 ? 0 : io(seg(P, i + .76, i + .92));
      const vis = inT * (1 - out);
      m.visible = vis > .001; m.material.opacity = vis * (i === 1 ? .9 : .95);
      const push = 1 + seg(P, i, i + 1) * .06;
      m.scale.set(w * push, h * push, 1);
      const cy = (portrait ? (i === 0 ? .25 : .15) : .11) * visH20 + (i === 1 ? (portrait ? .1 : .09) * visH20 : 0) + (1 - inT) * -.12 * visH20 + out * .14 * visH20;
      m.position.set(-mx * .25, cy + my * .12, -20);
    });
    farStars.forEach((m, k) => { const s = m.userData.s; const v = win(P, -.5, .8, .15) + win(P, 2.05, 2.85, .12); m.visible = v > .01;
      const sz = s[2] * (portrait ? .6 : 1) * v; m.scale.set(sz, sz, sz); m.position.set(s[0] * visW20 * (portrait ? 1.2 : 1) - mx * .5, s[1] * visH20 + (portrait ? .2 * visH20 : 0), -26 - k); m.rotation.set(.3, time * .6 + k, 0); });

    /* --- 01 hero pin --- */
    const heroX = portrait ? .02 * vw0 : .13 * vw0, heroY = portrait ? .07 * vh0 : .03 * vh0;
    const heroS = (portrait ? Math.min(.29 * vh0, .6 * vw0) : .56 * vh0) / 3.3;
    const lift = io(seg(P, .7, .98));            // pin rises and spins out of the hero
    const drop = seg(P, 1.04, 1.42);             // then drops onto the city
    const gone = io(seg(P, 1.86, 2.08));
    const onCity = P >= 1.0;
    let pinScale, px, py, pz, ry, rx = 0;
    if (!onCity) {
      pinScale = heroS * (1 - lift * .25); px = heroX * (1 - lift); py = heroY + Math.sin(time * 1.4) * .08 + lift * vh0 * .9; pz = 0;
      ry = time * .5 + P * 2.6 + lift * 5 + mx * .5; rx = -my * .25;
    } else {
      const s = .62; pinScale = s * (1 - gone);
      const db = drop < 1 ? bounce(drop) : 1;
      px = TARGET.x; pz = TARGET.z; py = lerp(9, TARGET.y + 1.62 * s + .26 * s, db) + gone * 1.5;
      ry = (1 - oc(drop)) * 6 + Math.sin(time * .9) * .25; rx = 0;
    }
    pinWrap.position.set(px, py, pz); pinWrap.scale.setScalar(Math.max(pinScale, .0001)); pin.rotation.set(rx, ry, 0);
    pinWrap.visible = pinScale > .001;
    shadow.visible = !onCity && lift < .95; shadow.material.opacity = (1 - lift) * .9 * (1 - Math.sin(time * 1.4) * .12);
    shadow.position.set(heroX, heroY - 1.75 * heroS, -.4); shadow.scale.set(heroS * 2.6, heroS * .5, 1);
    fill.intensity = onCity ? 6 * (1 - gone) * seg(P, 1.3, 1.45) : 0; fill.position.set(TARGET.x, 1.4, TARGET.z);

    /* gold stars: around the pin (01) and bursting from the phone (03) */
    const sv1 = 1 - io(seg(P, .7, .95)), sv3 = io(seg(P, 2.2, 2.45)) * (1 - io(seg(P, 2.8, 3.0)));
    goldStars.forEach((m, k) => {
      const s = m.userData.s; const v = Math.max(sv1, sv3); m.visible = v > .01;
      const spread = portrait ? [1.25, .55] : [1, 1];
      const ox = s[0] * vw0 * spread[0] + (sv3 > sv1 ? (portrait ? 0 : .12 * vw0) : heroX * .5);
      const oy = s[1] * vh0 * spread[1] + (portrait ? .17 * vh0 : 0) + Math.sin(time * s[4] + k) * .12;
      m.position.set(ox, oy, s[2]); const sz = s[3] * (portrait ? .75 : 1) * v * (1 + (1 - v) * .5); m.scale.setScalar(sz);
      m.rotation.set(.35 + Math.sin(time * .7 + k) * .2, time * s[4] + k + P * 3, Math.sin(time * .5 + k) * .2);
    });

    /* --- 02 city --- */
    const cityIn = io(seg(P, .84, 1.1)), cityOut = io(seg(P, 1.84, 2.06));
    const cv = cityIn * (1 - cityOut); city.visible = cv > .001;
    city.position.y = (1 - cityIn) * -4 - cityOut * 3; city.rotation.y = -.5 + P * .25;
    bMat.opacity = cv; ground.material.opacity = cv;
    const pinsIn = seg(P, 1.32, 1.6), focus = io(seg(P, 1.5, 1.7));
    smallPins.forEach((g, i) => { const t = back(clamp(pinsIn * 1.6 - i * .06)); g.scale.setScalar(.22 * Math.max(t, .0001)); g.rotation.y = time * .8 + i; g.position.y = g.userData.base + Math.sin(time * 2 + i) * .04; });
    dimMat.opacity = cv * (1 - focus * .7);
    hiPins.forEach((g, i) => { const t = back(clamp(pinsIn * 1.6 - .1 - i * .1)); g.scale.setScalar(.28 * Math.max(t, .0001) * (1 + focus * .25)); g.rotation.y = time * .8 + i * 2; g.position.y = g.userData.base + Math.sin(time * 2.2 + i) * .05 + focus * .15; });
    hiMat.opacity = cv; hiMat.emissiveIntensity = focus * .5;
    [ring, ring2].forEach((r, k) => { const ph = ((time * .55 + k * .5) % 1); const show = seg(P, 1.36, 1.44) * cv; r.scale.setScalar(.2 + ph * 1.8); r.material.opacity = show * (1 - ph) * .9; r.visible = show > .01; });

    /* --- 03 phone --- */
    const phIn = io(seg(P, 1.9, 2.18)), phOut = io(seg(P, 2.82, 3.02));
    const phV = phIn * (1 - phOut * .0);
    phone.visible = phIn > .001 && phOut < .999;
    const phH = portrait ? Math.min(.4 * vh0, .9 * vw0 * 2.06) : .72 * vh0; const phS = phH / PH;
    const phX = portrait ? 0 : .14 * vw0, phY = portrait ? .14 * vh0 : .01 * vh0;
    phone.scale.setScalar(phS * (1 - phOut * .2));
    phone.position.set(phX - phOut * (portrait ? 0 : .3 * vw0), phY + (1 - phIn) * -vh0 * .9 + phOut * (portrait ? .1 : 0) * vh0 + Math.sin(time * 1.1) * .05, -phOut * 6);
    phone.rotation.set(-.08 - my * .15 + phOut * -.5 + (1 - phIn) * .6, -.32 + mx * .3 + (1 - phIn) * 1.4 + Math.sin(time * .5) * .04, .04 - phOut * .1);
    body.material.opacity = 1; screen.material.opacity = 1;
    const q = io(seg(P, 2.12, 2.72));
    drawScreen(4.1 + .5 * q, Math.round(9 + 22 * q), seg(P, 2.18, 2.42), P > 2.5);
    // cards
    const cIn = back(seg(P, 2.1, 2.3)), cOut = io(seg(P, 2.8, 2.95));
    const cS = portrait ? .72 * vw0 / 1.5 : Math.min(.22 * vw0, 3.4) / 1.5;
    badCard.visible = !portrait && cIn > .001 && cOut < .999; repCard.visible = seg(P, 2.26, 2.3) > 0 && cOut < .999;
    const bx = portrait ? -.08 * vw0 : phX - .25 * vw0, byy = portrait ? .43 * vh0 : .24 * vh0;
    badCard.scale.setScalar(cS * Math.max(cIn, .0001) * (portrait ? .82 : 1)); badCard.position.set(bx + Math.sin(time * .8) * .04, byy + Math.sin(time) * .05, 1.6 + cOut * 3); badCard.rotation.set(.05, .25 + mx * .2, .03);
    const rIn = back(seg(P, 2.26, 2.44));
    const rx2 = portrait ? .12 * vw0 : phX + .1 * vw0, ry2 = portrait ? .0 * vh0 : -.22 * vh0;
    repCard.scale.setScalar(cS * Math.max(rIn, .0001) * (portrait ? .78 : 1)); repCard.position.set(rx2 + Math.sin(time * .7) * .04, ry2 + Math.cos(time * .9) * .05, 2.0 + cOut * 3); repCard.rotation.set(-.05, -.22 + mx * .2, -.02);
    drawReply(Math.round(seg(P, 2.32, 2.74) * [...REPLY].length));
    badSh.visible = badCard.visible; badSh.position.copy(badCard.position).add(tmp.set(.08, -.1, -.08)); badSh.scale.set(badCard.scale.x * 1.5, badCard.scale.y * .5, 1); badSh.rotation.copy(badCard.rotation); badSh.material.opacity = .22 * cIn * (1 - cOut);
    repSh.visible = repCard.visible; repSh.position.copy(repCard.position).add(tmp.set(.08, -.1, -.08)); repSh.scale.set(repCard.scale.x * 1.5, repCard.scale.y * 1.5 * 470 / 900, 1); repSh.rotation.copy(repCard.rotation); repSh.material.opacity = .22 * rIn * (1 - cOut);

    /* --- 04 ranking: your shop climbs to the top --- */
    const rIn4 = io(seg(P, 2.9, 3.16)), rOut4 = io(seg(P, 3.82, 4.04));
    rank.visible = rIn4 > .001 && rOut4 < .999;
    const nRows = portrait ? 5 : 7;
    const totalH = nRows * CH + (nRows - 1) * GAP;
    const rS = portrait ? Math.min(.86 * vw0 / (CW + .5), .44 * vh0 / totalH) : Math.min(.66 * vh0 / totalH, .36 * vw0 / CW);
    rank.scale.setScalar(rS);
    rank.position.set(portrait ? .03 * vw0 : .15 * vw0, (portrait ? .14 * vh0 : .02 * vh0) + (1 - rIn4) * -.4 * vh0 + rOut4 * .8 * vh0, -rOut4 * 4);
    rank.rotation.set(-.12 - my * .12, (portrait ? -.18 : -.38) + mx * .3 + (1 - rIn4) * -.8, .02);
    const climb = io(seg(P, 3.18, 3.72));
    const myPos = lerp(nRows - 1, 0, climb);
    const slotY = s => (totalH / 2 - CH / 2) - s * (CH + GAP);
    let other = 0;
    rows.forEach((m, i) => {
      if (i >= nRows) { m.visible = false; return; }
      let slot; if (m.userData.me) slot = myPos; else { const base = other++; slot = base + clamp(base + 1 - myPos, 0, 1); }
      const stagger = back(clamp(rIn4 * 1.8 - i * .1));
      m.visible = rank.visible; m.position.set(.25 + (1 - stagger) * 2, slotY(slot), m.userData.me ? .35 + Math.sin(climb * Math.PI) * .5 : 0);
      m.scale.setScalar(m.userData.me ? 1.04 + Math.sin(climb * Math.PI) * .06 : 1);
    });
    nums.forEach((m, i) => { m.visible = rank.visible && i < nRows; m.position.set(-CW / 2 - .1, slotY(i), .05); m.material.opacity = clamp(rIn4 * 1.6 - i * .08) * .9; });

    /* --- 05 ring of homepage samples --- */
    const gIn = io(seg(P, 3.86, 4.12));
    ringG.visible = gIn > .001;
    const t5 = seg(P, 4.08, 4.5), rot = -t5 * 7 * Math.PI / 4;
    const rH = portrait ? .27 * vh0 : .37 * vh0, rs = rH / RH, R0 = RW * 8 * 1.18 / (2 * Math.PI);
    ringG.scale.setScalar(rs * (.6 + gIn * .4));
    ringG.position.set(portrait ? 0 : .17 * vw0, (portrait ? .14 * vh0 : .05 * vh0) + (1 - gIn) * -.6 * vh0, 0);
    ringG.rotation.set(.1 + my * .08, mx * .25, 0);
    panels.forEach((m, i) => {
      const a = i * Math.PI / 4 + rot + (1 - gIn) * 2;
      m.position.set(Math.sin(a) * R0 * (portrait ? 1.0 : 1.05), 0, Math.cos(a) * R0 * 1.35);
      m.rotation.set(0, a * (portrait ? .7 : .6), 0);
      const d = (1 + Math.cos(a)) / 2; m.material.color.setScalar(.35 + d * .65);
      m.renderOrder = Math.round(d * 10);
    });

    key.intensity = lerp(1.9, .9, cityW); hemi.intensity = lerp(.7, .35, cityW);
    /* light colour per scene */
    const sceneI = Math.min(4, Math.floor(P + .1));
    const rimC = [0xffb27a, 0x6f8cff, 0x7af0c0, 0xff7a8a, 0x8aa2ff][sceneI];
    rim.color.lerp(tmpC.setHex(rimC), first ? 1 : .08);

    renderer.clear();
    renderer.render(bg, wcam);
    renderer.clearDepth();
    renderer.render(scene, camera);
    if (first) { first = false; stage.classList.add('gl-on'); K.ready = true; }
  }
  requestAnimationFrame(tick);
}
main().catch(e => console.warn('3D reel disabled:', e && e.message));
