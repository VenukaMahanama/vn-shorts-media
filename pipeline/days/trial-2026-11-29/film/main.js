// The Tower That Listened — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, ei, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 52.3;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  torn: 2.15, built: 3.44, e1889: 4.10, fair: 5.44, permit: 7.39, artists: 8.83, monstrous: 9.71, by1909: 11.82,
  scrapped: 13.85, so: 14.97, lab: 18.03, weather: 19.35, experiments: 20.30, idea: 22.71, radio: 23.69,
  morse: 25.15, signal: 25.79, pantheon: 27.47, km: 28.52, army: 30.14, antenna: 32.30, destroy: 34.35,
  paris: 35.53, seventy: 36.94, then: 38.61, y1914: 39.15, caught: 41.34, german: 41.67, battle: 42.83,
  helping: 44.05, counter: 45.07, wanted: 47.01, listening: 48.77, enemy: 49.52,
};
const SEG_LAND = [4.10, 4.51, 4.72, 5.00, 5.44];   // legs, 1st floor, middle, 2nd floor, upper shaft

// —— renderer / post ——
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 9, -9, 1, 1600);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .55, aoScale: 1.4, aoThickness: .9 });
post.tilt.res.value.set(W * SSAA, H * SSAA);
const sea = makeSea(scene);
const hemi = new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
scene.add(sun, sun.target);

// —— materials ——
const MC = new Map();
const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .9, metalness: 0, ...o })); return MC.get(k); };
const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const PAL = {
  sandTop: '#f3dfab', sandSide: '#e2c68e', grass: '#9bcb6e', grass2: '#86bf63', earth: '#c99c6e', path: '#e9dcc0',
  iron: '#8c5a3a', iron2: '#a86f48', ironDark: '#6e4429', stone: '#efe6d4', stone2: '#d9ccb4', roof: '#6f8fae', zinc: '#9aa8b5',
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fc36a', '#9ad06f', '#6fb35e'], trunk: '#8a5a3c',
};

const hex2w = (q, r) => [SQ3 * (q + r / 2), 1.5 * r];
const hdist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
function hexPrism(r, h, top, side, y0 = -2.4) {
  const g = new THREE.Group();
  const col = M(new THREE.CylinderGeometry(r * .985, r * .985, h - y0 - .05, 6), mat(side)); col.position.y = (y0 + h - .05) / 2;
  const cap = M(new THREE.CylinderGeometry(r, r, .08, 6), mat(top)); cap.position.y = h - .04;
  g.add(col, cap); g.userData = { col, cap }; return g;
}
function riseY(t, t0, d = .45) { const s = t - t0; if (s < 0) return null; if (s < d) return -3 * Math.pow(1 - s / d, 3); const u = s - d; return Math.sin(u * 13) * Math.exp(-u * 7) * .09; }
function popS(t, t0, k = 7, w = 16) { const s = t - t0; if (s <= 0) return 0; return 1 - Math.exp(-k * s) * Math.cos(w * s); }
function dropK(t, tl, fall = .3, hgt = 3.4) {
  const s = t - tl; if (s < -fall) return null;
  if (s < 0) return { y: hgt * Math.pow(-s / fall, 2), sy: 1.06, sx: .97 };
  const sy = 1 - .14 * Math.exp(-s * 9) * Math.cos(s * 24);
  return { y: Math.abs(Math.sin(s * 11)) * Math.exp(-s * 9) * .15, sy, sx: 1 / Math.sqrt(sy) };
}

// ════════ wide-shot frame helper (az 140): depth axis away from camera, right axis ════════
const WAZ = 140 * DEG; const DIRF = [-Math.sin(WAZ), -Math.cos(WAZ)], DIRR = [Math.cos(WAZ), -Math.sin(WAZ)];
const at = (fwd, right) => [DIRF[0] * fwd + DIRR[0] * right, DIRF[1] * fwd + DIRR[1] * right];

// ════════ Paris island (Champ de Mars) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
  const d = hdist(q, r); if (d > 4) continue;
  if ((q === 4 && r === -4) || (q === -4 && r === 4) || (q === -1 && r === 4)) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d <= 1 ? 'plaza' : d === 4 ? 'sand' : 'grass';
  const h = kind === 'plaza' ? .32 : kind === 'sand' ? .1 + hh * .04 : .26 + hh * .06;
  const top = kind === 'plaza' ? jit(PAL.path, (hh - .5) * .05) : kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const side = kind === 'sand' ? PAL.sandSide : PAL.earth;
  const tile = hexPrism(.97, h, top, side); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.built + .02 + d * .13 + hh * .1, hh });
}
const PLAZA = .32;

function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'grass' || c.d < 2 || hash(i * 3.3) < .35) return;
  const tr = makeTree(hash(i) > .5 ? 'round' : 'pine', .75 + hash(i * 1.7) * .4);
  const a = hash(i * 5.3) * TAU; tr.position.set(c.x + Math.cos(a) * .3, c.h, c.z + Math.sin(a) * .3); island.add(tr);
  TREES.push({ g: tr, cell: c, t0: c.rise + .4 + hash(i) * .3 });
});

// fair pavilions (1889 World's Fair): long glass-roofed halls + flags
const FAIR = [];
function makePavilion(w, d, col) {
  const g = new THREE.Group();
  const b = M(new THREE.BoxGeometry(w, .45, d), mat(PAL.stone)); b.position.y = .22; g.add(b);
  const r = M(new THREE.CylinderGeometry(d * .55, d * .55, w, 6, 1, false, 0, Math.PI), mat(col)); r.rotation.z = Math.PI / 2; r.rotation.y = Math.PI / 2; r.rotation.x = 0; r.position.y = .45; r.rotation.set(0, 0, Math.PI / 2); r.rotateX(-Math.PI / 2); g.add(r);
  return g;
}
[[-2.6, 2.2, 2.2, .9, '#7fa8c9', .5], [2.9, 1.4, 1.8, .8, '#c9a35a', -.6], [-.4, -3.4, 2.4, .9, '#a7c4a0', .2]].forEach(([x, z, w, d, c, ry], i) => {
  const p = makePavilion(w, d, c); p.position.set(x, .3, z); p.rotation.y = ry; island.add(p); FAIR.push({ g: p, t0: 5.0 + i * .18 });
});
function makeFlag(col) {
  const g = new THREE.Group();
  const p = M(new THREE.CylinderGeometry(.02, .02, .9, 5), mat('#6b4a30')); p.position.y = .45; g.add(p);
  const f = M(new THREE.BoxGeometry(.36, .22, .02), mat(col, { emissive: col, emissiveIntensity: .12 })); f.position.set(.19, .76, 0); g.add(f);
  g.userData.f = f; return g;
}
const FLAGS = [];
['#3b5fa8', '#f4f1ea', '#c0392b', '#e3b23c', '#2f8a5a', '#c0392b'].forEach((c, i) => { const f = makeFlag(c); const a = i / 6 * TAU + .3; f.position.set(Math.cos(a) * 2.2, PLAZA, Math.sin(a) * 2.2); island.add(f); FLAGS.push({ g: f, t0: 5.3 + i * .07, i }); });

// ════════ the tower ════════
const towerRoot = new THREE.Group(); towerRoot.position.y = PLAZA; island.add(towerRoot);
const TS = 1.0;
function frustum(rb, rt, h, col) { const m = M(new THREE.CylinderGeometry(rt, rb, h, 4, 1), mat(col)); m.rotation.y = Math.PI / 4; return m; }
function lattice(g, rb, rt, h, y0, col) {   // diagonal braces on the four faces: reads as ironwork
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2; const n = Math.max(2, Math.round(h / .45));
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n; const r0 = lerp(rb, rt, u0), r1 = lerp(rb, rt, u1);
      const y = y0 + (u0 + u1) / 2 * h; const len = Math.hypot((r0 + r1), h / n) * .98;
      const br = M(new THREE.BoxGeometry(.03, len, .03), mat(col), false);
      const off = (r0 + r1) / 2 * .72;
      br.position.set(Math.cos(a) * off, y, Math.sin(a) * off); br.rotation.y = -a; br.rotation.x = 0; br.rotation.z = (k % 2 ? 1 : -1) * Math.atan2(r0 + r1, h / n) * .9;
      br.rotateOnAxis(new THREE.Vector3(0, 1, 0), 0); g.add(br);
    }
  }
}
const SEGS = [];
{ // 0: four legs with arches
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4; const leg = M(new THREE.CylinderGeometry(.18, .32, 1.35, 4), mat(PAL.iron));
    leg.position.set(Math.cos(a) * 1.05, .62, Math.sin(a) * 1.05); leg.rotation.z = Math.cos(a) * .42; leg.rotation.x = -Math.sin(a) * .42; leg.rotation.y = Math.PI / 4; g.add(leg);
    const arch = M(new THREE.TorusGeometry(.62, .055, 4, 10, Math.PI), mat(PAL.iron2)); arch.position.set(Math.cos(k * Math.PI / 2) * .98, .1, Math.sin(k * Math.PI / 2) * .98); arch.rotation.y = -k * Math.PI / 2 + Math.PI / 2; g.add(arch);
  }
  SEGS.push({ g, y: 0 });
}
{ // 1: first platform
  const g = new THREE.Group(); const s = M(new THREE.BoxGeometry(1.9, .16, 1.9), mat(PAL.iron2)); s.position.y = .08; g.add(s);
  const rail = M(new THREE.BoxGeometry(2.0, .1, 2.0), mat(PAL.ironDark)); rail.position.y = .2; rail.scale.set(1, 1, 1); g.add(rail);
  SEGS.push({ g, y: 1.25 });
}
{ // 2: middle section
  const g = new THREE.Group(); const f = frustum(.85, .5, 1.25, PAL.iron); f.position.y = .62; g.add(f); lattice(g, .62, .37, 1.25, 0, PAL.ironDark); SEGS.push({ g, y: 1.49 });
}
{ // 3: second platform
  const g = new THREE.Group(); const s = M(new THREE.BoxGeometry(1.05, .14, 1.05), mat(PAL.iron2)); s.position.y = .07; g.add(s); SEGS.push({ g, y: 2.74 });
}
{ // 4: upper shaft + top room
  const g = new THREE.Group(); const f = frustum(.48, .13, 2.7, PAL.iron); f.position.y = 1.35; g.add(f); lattice(g, .34, .1, 2.6, 0, PAL.ironDark);
  const room = M(new THREE.BoxGeometry(.34, .26, .34), mat(PAL.iron2)); room.position.y = 2.75; g.add(room);
  SEGS.push({ g, y: 2.88 });
}
SEGS.forEach(s => { const h = new THREE.Group(); h.add(s.g); towerRoot.add(h); s.h = h; });
const TOP_Y = 2.88 + 2.9;   // tower top (local)

// lab gear: weather station (spinning anemometer), lab hut on 2nd floor, wind tunnel at the base
const anemo = new THREE.Group(); { const p = M(new THREE.CylinderGeometry(.02, .02, .35, 5), mat('#ddd')); p.position.y = .17; anemo.add(p); const cups = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = M(new THREE.SphereGeometry(.05, 6, 4), mat('#f2f2f2')); const a = k / 3 * TAU; c.position.set(Math.cos(a) * .14, 0, Math.sin(a) * .14); cups.add(c); } cups.position.y = .36; anemo.add(cups); anemo.userData.cups = cups; }
anemo.position.set(.12, TOP_Y - .02, 0); towerRoot.add(anemo);
const labHut = M(new THREE.BoxGeometry(.4, .28, .32), mat('#e9e2d0')); labHut.position.set(-.25, 2.88 + .14, .2); towerRoot.add(labHut);
const tunnel = new THREE.Group(); { const b = M(new THREE.BoxGeometry(1.1, .5, .6), mat('#dcd2bf')); b.position.y = .25; tunnel.add(b); const r = M(new THREE.CylinderGeometry(.32, .32, 1.15, 6, 1, false, 0, Math.PI), mat(PAL.zinc)); r.rotation.set(0, 0, Math.PI / 2); r.rotateX(-Math.PI / 2); r.position.y = .5; tunnel.add(r); }
tunnel.position.set(2.5, PLAZA, -1.6); tunnel.rotation.y = .5; island.add(tunnel);
// the antenna spire + glowing tip
const spire = new THREE.Group(); { const s = M(new THREE.CylinderGeometry(.015, .04, .9, 5), mat('#d9d9d9')); s.position.y = .45; spire.add(s); }
const tipMat = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb84d', emissiveIntensity: 0, flatShading: true });
const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 0), tipMat); tip.position.y = .92; spire.add(tip);
spire.position.y = TOP_Y + .13; towerRoot.add(spire);

// demolition ring (scheduled for scrap) around the base
const scrapMat = new THREE.MeshStandardMaterial({ color: '#e0523f', emissive: '#d83a2a', emissiveIntensity: .6, flatShading: true, transparent: true, opacity: .9, depthWrite: false });
const scrapRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, .06, 4, 32), scrapMat); scrapRing.rotation.x = Math.PI / 2; scrapRing.position.y = PLAZA + .08; island.add(scrapRing);
// scrap markers: small red cones on the 4 feet
const MARK = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const c = M(new THREE.ConeGeometry(.12, .28, 4), mat('#e0523f', { emissive: '#d83a2a', emissiveIntensity: .4 })); c.position.set(Math.cos(a) * 1.6, PLAZA + .14, Math.sin(a) * 1.6); island.add(c); MARK.push(c); }

// storm cloud of critics
const cloud = new THREE.Group(); for (let k = 0; k < 7; k++) { const c = M(new THREE.IcosahedronGeometry(.45 + hash(k) * .3, 0), mat(k % 2 ? '#8a8f99' : '#9da2ab'), false); c.position.set((k - 3) * .45, Math.sin(k * 1.7) * .2, Math.cos(k * 2.3) * .3); cloud.add(c); }
cloud.position.y = TOP_Y + 1.6; towerRoot.add(cloud);
// critics: small figures in dark coats
const CRIT = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); const b = M(new THREE.ConeGeometry(.11, .32, 6), mat('#3d3a48')); b.position.y = .16; g.add(b); const hd = M(new THREE.IcosahedronGeometry(.07, 0), mat('#f1c9a5')); hd.position.y = .37; g.add(hd); const hat = M(new THREE.CylinderGeometry(.05, .05, .1, 6), mat('#1f1d26')); hat.position.y = .46; g.add(hat); const a = -.9 + i * .4; g.position.set(Math.cos(a) * 2.7, PLAZA, Math.sin(a) * 2.7); g.rotation.y = -a - Math.PI / 2; island.add(g); CRIT.push({ g, i }); }
// soldiers (1900s blue coats, red caps) + radio hut with a cable to the top
const SOLD = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const b = M(new THREE.ConeGeometry(.11, .32, 6), mat('#3f5f9e')); b.position.y = .16; g.add(b); const hd = M(new THREE.IcosahedronGeometry(.07, 0), mat('#f1c9a5')); hd.position.y = .37; g.add(hd); const cap = M(new THREE.CylinderGeometry(.06, .06, .09, 6), mat('#c0392b')); cap.position.y = .46; g.add(cap); const a = 2.2 + i * .32; g.position.set(Math.cos(a) * 2.5, PLAZA, Math.sin(a) * 2.5); g.rotation.y = -a + Math.PI / 2; island.add(g); SOLD.push({ g, i }); }
const hut = new THREE.Group(); { const b = M(new THREE.BoxGeometry(.6, .4, .5), mat('#d8cbb2')); b.position.y = .2; hut.add(b); const r = M(new THREE.ConeGeometry(.48, .3, 4), mat(PAL.roof)); r.rotation.y = Math.PI / 4; r.position.y = .55; hut.add(r); }
hut.position.set(-2.3, PLAZA, -1.4); island.add(hut);
const cableMat = new THREE.MeshStandardMaterial({ color: '#2b2b2b', flatShading: true });
const cable = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 4), cableMat); island.add(cable);
function placeCable(k) { const a = new THREE.Vector3(-2.3, PLAZA + .5, -1.4), b = new THREE.Vector3(0, PLAZA + TOP_Y, 0); const p = a.clone().lerp(b, k); const mid = a.clone().lerp(p, .5); cable.position.copy(mid); cable.scale.set(1, a.distanceTo(p) + 1e-3, 1); cable.lookAt(p); cable.rotateX(Math.PI / 2); }

// radio rings (outgoing / incoming), camera-agnostic flat torii
const RINGS = []; for (let i = 0; i < 10; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .04, 4, 40), m); r.visible = false; scene.add(r); RINGS.push({ r, m }); }

// ════════ the Panthéon (4 km away, its own islet) ════════
const PANP = at(15, -1.5);
const panIsle = new THREE.Group(); panIsle.position.set(PANP[0], 0, PANP[1]); scene.add(panIsle);
for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { if (hdist(q, r) > 1) continue; const [x, z] = hex2w(q, r); const t = hexPrism(.97, .28, hdist(q, r) ? PAL.grass2 : PAL.path, PAL.earth); t.position.set(x, 0, z); panIsle.add(t); }
const pan = new THREE.Group(); {
  const base = M(new THREE.BoxGeometry(1.4, .6, 1.4), mat(PAL.stone)); base.position.y = .3; pan.add(base);
  for (let k = 0; k < 6; k++) { const c = M(new THREE.CylinderGeometry(.05, .05, .5, 6), mat('#fbf6ea')); c.position.set(-.5 + k * .2, .25, .85); pan.add(c); }
  const ped = M(new THREE.CylinderGeometry(.3, .3, 1.3, 3), mat(PAL.stone2)); ped.rotation.z = Math.PI / 2; ped.position.set(0, .62, .85); ped.scale.set(.5, 1, .55); pan.add(ped);
  const drum = M(new THREE.CylinderGeometry(.45, .45, .5, 12), mat(PAL.stone)); drum.position.y = .85; pan.add(drum);
}
const domeMat = new THREE.MeshStandardMaterial({ color: '#c9d3db', emissive: '#ffb84d', emissiveIntensity: 0, flatShading: true, roughness: .8 });
const dome = new THREE.Mesh(new THREE.SphereGeometry(.47, 10, 5, 0, TAU, 0, Math.PI / 2), domeMat); dome.position.y = 1.1; dome.castShadow = true; pan.add(dome);
pan.position.y = .28; panIsle.add(pan);
// morse packets: dots and dashes flying tower → Panthéon
const MORSE = []; const PATTERN = [0, 0, 1, 0, 1, 1, 0, 0, 1, 0];   // 0 dot, 1 dash
PATTERN.forEach((k, i) => { const m = M(new THREE.BoxGeometry(k ? .42 : .16, .12, .12), new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb84d', emissiveIntensity: 2.2, flatShading: true }), false); m.visible = false; scene.add(m); MORSE.push({ m, t0: T.signal + i * .22 }); });

// ════════ 1914: the front (enemy islet + French counter-attack) ════════
const ENP = at(20, 9), FRP = at(9, 4.5);
const enIsle = new THREE.Group(); enIsle.position.set(ENP[0], 0, ENP[1]); scene.add(enIsle);
for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const d = hdist(q, r); if (d > 2) continue; const [x, z] = hex2w(q, r); const t = hexPrism(.97, d === 2 ? .12 : .26, d === 2 ? PAL.sandTop : '#a7a37f', d === 2 ? PAL.sandSide : PAL.earth); t.position.set(x, 0, z); enIsle.add(t); }
const enHQ = new THREE.Group(); { const b = M(new THREE.BoxGeometry(.6, .4, .5), mat('#b9b5a6')); b.position.y = .2; enHQ.add(b); const p = M(new THREE.CylinderGeometry(.02, .02, 1.6, 4), mat('#555')); p.position.set(.2, 1, 0); enHQ.add(p); }
enHQ.position.y = .26; enIsle.add(enHQ);
const ENB = [], FRB = [];
for (let i = 0; i < 8; i++) { const b = M(new THREE.BoxGeometry(.6, .36, .36), mat('#8d9298')); scene.add(b); ENB.push({ b, i }); }
for (let i = 0; i < 8; i++) { const b = M(new THREE.BoxGeometry(.6, .36, .36), mat('#4f75c0')); scene.add(b); FRB.push({ b, i }); }
// a shallow sandbar between the islands where the armies meet
const bar = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = [lerp(FRP[0], ENP[0], .25 + i * .12), lerp(FRP[1], ENP[1], .25 + i * .12)]; const t = hexPrism(.97, .06, PAL.sandTop, PAL.sandSide); t.position.set(p[0], 0, p[1]); bar.add(t); } scene.add(bar);
// intercepted packets: enemy HQ → tower (inbound)
const INTER = []; for (let i = 0; i < 6; i++) { const m = M(new THREE.OctahedronGeometry(.16, 0), new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb84d', emissiveIntensity: 2.4, flatShading: true }), false); m.visible = false; scene.add(m); INTER.push({ m, t0: T.caught - .3 + i * .32 }); }

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GREY = ['#9aa7b6', '#dcdad4', '#4d8f9e', '#8ccfc4', '#ece9e2', 1.7, '#e2e6ea', '#b0a898', 1.25, 40, 300, 0];
const LAB = ['#a9cbe8', '#fdf0de', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 40, 210, 0];
const DUSK = ['#6d5f9e', '#ff9a6a', '#3d6f94', '#6fb8b6', '#ff9b6a', 1.9, '#f2c8b8', '#8f6a64', .95, 12, 250, .3];
const NIGHT = ['#2c3a78', '#8a6aa8', '#2a4f7a', '#3f86a0', '#b4c0f0', 1.2, '#8a96d0', '#4a4a6a', 1.25, 30, 120, .7];
const DAWN = ['#a7b6e6', '#ffd2b0', '#3f9ab3', '#88d8cc', '#ffd9b0', 2.2, '#f3e4ea', '#c4ae9c', 1.05, 14, 70, .05];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [8.3, DAY], [9.6, GREY], [14.6, GREY], [15.6, LAB], [29.6, LAB], [30.5, DAY], [37.8, DAY], [38.6, DUSK], [39.6, NIGHT], [45.8, NIGHT], [46.3, DAWN], [48.4, GOLD], [52.3, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
const SKD = SK[0], SKN = SK.find(s => s.night === .7);
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) {
  let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++;
  const a = SK[i], b = SK[i + 1]; let o = mixSky(a, b, ss(seg(t, a.t, b.t)));
  if (t > 6.2 && t < 8.4) {   // the 20-year permit ticks by: days flicker
    const k = ss(seg(t, 6.25, 6.6)) * (1 - ss(seg(t, 7.9, 8.35))); const ph = (t - 6.25) / .55; const n = .5 - .5 * Math.cos(ph * TAU);
    const m = mixSky(SKD, SKN, n * .8); m.az = 300 + ph * 360; m.el = lerp(45, 15, n); o = mixSky(o, m, k);
  }
  return o;
}

// ════════ camera ════════
let CAM = {};
function shot(t) {
  if (t < 3.42) { const u = seg(t, 0, 3.42); return { tg: [0, 3.9, 0], az: lerp(30, 44, u), el: 16, fh: lerp(8.6, 9.6, eio(u)), hzA: .0, hzB: .28 }; }
  if (t < 8.3) { const u = seg(t, 3.42, 8.3); return { tg: [0, lerp(1.2, 2.6, ss(seg(t, 3.6, 6))), 0], az: lerp(44, 70, u), el: lerp(34, 28, u), fh: lerp(15, 11.5, eio(seg(t, 3.42, 6.2))), hzA: .08, hzB: .46 }; }
  if (t < 14.95) { const u = seg(t, 8.3, 14.95); return { tg: [0, 3.0, 0], az: lerp(84, 98, u), el: 18, fh: lerp(11.5, 10.5, u), hzA: .02, hzB: .3 }; }
  if (t < 23.6) { const u = seg(t, 14.95, 23.6); return { tg: [0, lerp(4.0, 4.8, ss(u)), 0], az: lerp(110, 200, eio(u)), el: lerp(22, 30, u), fh: lerp(9.0, 8.0, eio(seg(t, 14.95, 19))) , hzA: .02, hzB: .32 }; }
  if (t < 29.9) { // map shot: tower to Panthéon
    const z = eio(seg(t, 23.6, 25.4)); const mid = at(7.5, -.8);
    return { tg: [lerp(0, mid[0], z), lerp(5.4, 1.2, z), lerp(0, mid[1], z)], az: lerp(200, 140, eio(seg(t, 23.6, 25.2))), el: lerp(30, 44, z), fh: lerp(7, 27, z), hzA: lerp(.02, .1, z), hzB: lerp(.32, .5, z) };
  }
  if (t < 38.6) { const u = seg(t, 29.9, 38.6); return { tg: [0, lerp(2.2, 2.8, u), 0], az: lerp(215, 250, u), el: lerp(26, 30, u), fh: lerp(12.5, 11, eio(u)), hzA: .06, hzB: .44 }; }
  if (t < 46.3) { // 1914: zoom out to the front, map-like
    const z = eio(seg(t, 38.6, 40.8)); const mid = at(10, 4);
    return { tg: [lerp(0, mid[0], z), lerp(2.6, .6, z), lerp(0, mid[1], z)], az: lerp(250, 140, eio(seg(t, 38.6, 40.4))), el: lerp(28, 46, z), fh: lerp(11, 32, z), hzA: lerp(.06, .12, z), hzB: lerp(.44, .55, z) };
  }
  { const u = seg(t, 46.3, DUR), p = eio(seg(t, 46.3, 49)); return { tg: [0, lerp(3.4, 2.7, p), 0], az: 200 + (t - 46.3) * 9, el: lerp(20, 24, u), fh: lerp(9, 13.5, p), hzA: .03, hzB: .38 }; }
}
function cam(t) {
  const s = shot(t); const { tg, az, el, fh } = s;
  const D = Math.max(320, fh * 3), ce = Math.cos(el * DEG);
  camera.position.set(tg[0] + D * ce * Math.sin(az * DEG), tg[1] + D * Math.sin(el * DEG), tg[2] + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg[0], tg[1], tg[2]);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh / 2; camera.bottom = -fh / 2; camera.near = 1; camera.far = D + fh * 6 + 900; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(el * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = (s.hzA ?? .1) * fh * cot * 1.8; post.comp.hz1.value = (s.hzB ?? .5) * fh * cot * 1.8;
  post.tilt.fy.value = .5; post.tilt.band.value = .34;
  CAM = { ...s };
}

// ════════ world state ════════
const tmpV = new THREE.Vector3();
function update(t) {
  const hook = t < 3.42;
  // island tiles
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(tr => { const s = hook ? 1 : popS(tr.t0 > 0 ? t : t, tr.t0, 8, 15); tr.g.visible = s > .01; tr.g.scale.setScalar(Math.max(.001, s)); tr.g.position.y = tr.cell.tile.position.y + tr.cell.h; });
  FAIR.forEach(f => { const s = hook ? 1 : popS(t, f.t0, 8, 15); f.g.visible = s > .01; f.g.scale.setScalar(Math.max(.001, s)); });
  FLAGS.forEach(f => { const s = hook ? 1 : popS(t, f.t0, 9, 16); f.g.visible = s > .01; f.g.scale.setScalar(Math.max(.001, s) * 1.3); f.g.userData.f.rotation.y = Math.sin(t * 5 + f.i) * .3; });

  // tower segments: complete in the hook (top pieces lift on "torn down"), then built on the fair words
  SEGS.forEach((s, i) => {
    let k;
    if (hook) { k = { y: 0, sy: 1, sx: 1 }; const lift = i >= 3 ? ss(seg(t, T.torn, T.torn + .5)) * (i === 4 ? 1.3 : .7) * (1 - ss(seg(t, 3.1, 3.42))) : 0; k.y = lift; }
    else k = dropK(t, SEG_LAND[i]);
    if (!k) { s.h.visible = false; return; }
    s.h.visible = true; s.h.position.set(0, s.y + k.y, 0); s.h.scale.set(k.sx, k.sy, k.sx);
    s.h.rotation.z = hook && i >= 3 ? Math.sin(t * 6 + i) * .04 * ss(seg(t, T.torn, T.torn + .3)) : 0;
  });

  // lab gear
  const labOn = (t0) => popS(t, t0, 8, 16);
  { const s = hook ? 0 : labOn(T.weather); anemo.visible = s > .01; anemo.scale.setScalar(Math.max(.001, s) * 1.4); anemo.userData.cups.rotation.y = t * 6; }
  { const s = hook ? 0 : labOn(T.lab); labHut.visible = s > .01; labHut.scale.setScalar(Math.max(.001, s)); }
  { const s = hook ? 0 : labOn(T.experiments); tunnel.visible = s > .01; tunnel.scale.setScalar(Math.max(.001, s)); }
  { const s = hook ? 1 : labOn(T.radio); spire.visible = s > .01; spire.scale.set(1, Math.max(.001, s), 1); tipMat.emissiveIntensity = hook ? .4 : (t > T.radio ? 1.2 + .8 * Math.max(0, Math.sin((t - T.radio) * 7)) : 0); }

  // critics + storm cloud
  CRIT.forEach(c => { const s = popS(t, T.artists + c.i * .07) * (1 - ss(seg(t, 14.6, 15.0))); c.g.visible = s > .01; c.g.scale.setScalar(Math.max(.001, s) * 1.2); c.g.position.y = PLAZA + (t > T.monstrous && t < 14.6 ? Math.abs(Math.sin((t - T.monstrous) * 9 + c.i)) * .06 : 0); });
  { const s = popS(t, T.monstrous - .1, 6, 10) * (1 - ss(seg(t, 14.6, 15.2))); cloud.visible = s > .01; cloud.scale.setScalar(Math.max(.001, s)); cloud.position.x = Math.sin(t * .8) * .2; }

  // scrap marking: on "scrapped" until "destroy"
  { const on = popS(t, T.scrapped - .1, 8, 15) * (1 - ss(seg(t, T.destroy, T.destroy + .5))); scrapRing.visible = on > .01; scrapRing.scale.setScalar(Math.max(.001, on)); scrapMat.opacity = .9 * Math.min(1, on); scrapMat.emissiveIntensity = .5 + .4 * Math.sin(t * 8);
    MARK.forEach((m, i) => { const s = popS(t, T.scrapped + i * .06, 9, 16) * (1 - ss(seg(t, T.destroy + i * .05, T.destroy + .4 + i * .05))); m.visible = s > .01; m.scale.setScalar(Math.max(.001, s)); }); }

  // army: soldiers + radio hut + cable
  SOLD.forEach(sd => { const s = popS(t, T.army + sd.i * .07) * (t < 38.6 ? 1 : 1 - ss(seg(t, 38.6, 39))) + (t > 44.05 ? popS(t, 44.05 + sd.i * .05) : 0); sd.g.visible = s > .01; sd.g.scale.setScalar(Math.max(.001, Math.min(1.3, s)) * 1.2); });
  { const s = popS(t, T.army - .1, 8, 15); hut.visible = s > .01; hut.scale.setScalar(Math.max(.001, s)); const k = ss(seg(t, T.army + .3, T.antenna)); cable.visible = k > .01; if (cable.visible) placeCable(k); }

  // radio rings: outgoing from the tip after "Radio", bigger on "antenna"; inbound (shrinking) at "caught"
  RINGS.forEach(R => { R.r.visible = false; });
  let ri = 0; const tipW = new THREE.Vector3(0, PLAZA + TOP_Y + 1.05, 0);
  const ringAt = (t0, life, r0, r1, op, centre, inbound = false, tilt = 0) => {
    const s = t - t0; if (s < 0 || s > life || ri >= RINGS.length) return; const R = RINGS[ri++]; const u = s / life;
    R.r.visible = true; R.r.position.copy(centre); R.r.rotation.set(Math.PI / 2 + tilt, 0, 0);
    const rad = inbound ? lerp(r1, r0, eo(u)) : lerp(r0, r1, eo(u)); R.r.scale.setScalar(rad); R.m.opacity = op * (inbound ? ss(u * 3) : 1 - u);
  };
  if (!hook && t > T.radio && t < 29.9) for (let k = 0; k < 6; k++) ringAt(T.radio + k * .9, 1.8, .2, 3.2, .8, tipW);
  if (t > 29.9 && t < 38.6) for (let k = 0; k < 8; k++) ringAt(T.antenna - 1.2 + k * .75, 1.6, .3, t > T.antenna ? 6 : 3, .85, tipW);
  if (t > 38.6 && t < 46.3) for (let k = 0; k < 6; k++) ringAt(T.caught - .4 + k * .55, 1.4, .25, 4.5, .9, tipW, true);
  if (t > 46.3) for (let k = 0; k < 6; k++) ringAt(46.6 + k * .9, 1.8, .2, 3.4, .55, tipW, true);

  // morse packets: arc from tip to the Panthéon dome
  const domeW = new THREE.Vector3(PANP[0], 1.65, PANP[1]);
  MORSE.forEach(p => { const s = t - p.t0, life = 1.9; const v = s > 0 && s < life && t < 29.9; p.m.visible = v; if (!v) return; const u = s / life; tmpV.copy(tipW).lerp(domeW, u); tmpV.y += Math.sin(u * Math.PI) * 4.5; p.m.position.copy(tmpV); p.m.lookAt(domeW.x, tmpV.y, domeW.z); p.m.rotateY(Math.PI / 2); p.m.scale.setScalar(1.3); });
  domeMat.emissiveIntensity = t > T.pantheon + .2 && t < 30.5 ? (.9 + .6 * Math.sin((t - T.pantheon) * 10)) * ss(seg(t, T.pantheon + .2, T.km)) : 0;

  // 1914: armies on the sandbar, intercepted packets, counter-attack
  const war = t > 38.6 && t < 46.4;
  const ln = (k) => [lerp(FRP[0], ENP[0], k), lerp(FRP[1], ENP[1], k)];
  const side = [-(ENP[1] - FRP[1]), ENP[0] - FRP[0]]; const sl = Math.hypot(...side); side[0] /= sl; side[1] /= sl;
  const adv = ss(seg(t, 39.6, 42.6)) * .2 - ss(seg(t, T.counter, T.counter + 1.0)) * .3;   // enemy advances, then is pushed back
  ENB.forEach(e => { const s = war ? popS(t, 39.2 + e.i * .06) : 0; e.b.visible = s > .01; if (!e.b.visible) return; const p = ln(.68 - adv - (e.i % 2) * .06); const o = (e.i - 3.5) * .62; e.b.position.set(p[0] + side[0] * o, .2, p[1] + side[1] * o); e.b.lookAt(FRP[0], .2, FRP[1]); e.b.scale.setScalar(Math.max(.001, s)); });
  const fAdv = ss(seg(t, T.counter, T.counter + 1.0)) * .22;
  FRB.forEach(f => { const s = war ? popS(t, T.helping + f.i * .05) : 0; f.b.visible = s > .01; if (!f.b.visible) return; const p = ln(.38 + fAdv - (f.i % 2) * .06); const o = (f.i - 3.5) * .62; f.b.position.set(p[0] + side[0] * o, .2, p[1] + side[1] * o); f.b.lookAt(ENP[0], .2, ENP[1]); f.b.scale.setScalar(Math.max(.001, s)); });
  bar.visible = t > 38.6; enIsle.visible = true;
  const hqW = new THREE.Vector3(ENP[0] + .2, 2.0, ENP[1]);
  INTER.forEach(p => { const s = t - p.t0, life = 1.6; const v = s > 0 && s < life && war; p.m.visible = v; if (!v) return; const u = eio(s / life); tmpV.copy(hqW).lerp(tipW, u); tmpV.y += Math.sin(u * Math.PI) * 5; p.m.position.copy(tmpV); p.m.rotation.y = t * 4; });

  // sea shallows
  const blobs = [];
  CELLS.forEach(c => { if (c.tile.visible) blobs.push([c.x, c.z, 2.3, clamp(1 + c.tile.position.y / 1.5)]); });
  blobs.push([PANP[0], PANP[1], 3.4, 1], [ENP[0], ENP[1], 5, 1]);
  if (t > 38.6) for (let i = 0; i < 5; i++) { const p = [lerp(FRP[0], ENP[0], .25 + i * .12), lerp(FRP[1], ENP[1], .25 + i * .12)]; blobs.push([p[0], p[1], 1.8, 1]); }
  sea.drawShallow(blobs);
}

// ════════ 2D layer ════════
const ov = document.getElementById('ov'), g = ov.getContext('2d');
function hexIcon(x, y, s, top) {
  const P = a => [x + Math.cos(a) * s, y + Math.sin(a) * s * .58];
  const pts = [0, 1, 2, 3, 4, 5].map(i => P(i * Math.PI / 3)); const dy = s * .55;
  g.save();
  g.fillStyle = '#b88a5e'; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(pts[0][0], pts[0][1] + dy); g.lineTo(pts[1][0], pts[1][1] + dy); g.lineTo(pts[2][0], pts[2][1] + dy); g.lineTo(pts[3][0], pts[3][1] + dy); g.lineTo(...pts[3]); g.closePath(); g.fill();
  g.fillStyle = '#9a7048'; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(pts[0][0], pts[0][1] + dy); g.lineTo(pts[1][0], pts[1][1] + dy); g.lineTo(...pts[1]); g.closePath(); g.fill();
  g.fillStyle = top; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  g.restore();
}
function spaced(text, x, track) { const ws = [...text].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + track * (text.length - 1); let cx = x - tot / 2; return [...text].map((ch, i) => { const p = cx; cx += ws[i] + track; return p; }); }
function riseText(t, t0, text, y, size, track, alpha = 1, wl = true, stagger = .05, color = '#ffffff') {
  g.save(); g.globalAlpha = alpha; g.font = `600 ${size}px "Josefin Sans"`; g.textBaseline = 'alphabetic';
  const pos = spaced(text, W / 2, track);
  g.save(); g.beginPath(); g.rect(0, 0, W, y + size * .16); g.clip();
  [...text].forEach((ch, i) => {
    const s = t - (t0 + i * stagger); if (s < 0) return;
    const off = s < .28 ? size * 1.3 * Math.pow(1 - s / .28, 2) : -Math.sin((s - .28) * 14) * Math.exp(-(s - .28) * 8) * size * .12;
    g.shadowColor = 'rgba(20,40,70,.45)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = color; g.fillText(ch, pos[i], y + off);
  });
  g.restore();
  if (wl) { const k = ss(seg(t, t0, t0 + .7)); const tw = pos.length ? (pos[pos.length - 1] - pos[0]) / 2 + size * .5 : 0; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - tw * k, y + size * .2); g.lineTo(W / 2 + tw * k, y + size * .2); g.stroke(); }
  g.restore();
}
function wrap(text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; } if (cur) lines.push(cur); return lines; }
const iconTop = t => t < 8.3 ? '#9bcb6e' : t < 15 ? '#8a8f99' : t < 30 ? '#ffd27a' : t < 38.6 ? '#3f5f9e' : t < 46.3 ? '#5a4a86' : '#ffd08a';
const SUB_Y = H * .815, SUB_SIZE = 58;
const TILES = [   // big date / number tiles at the top
  { t0: 3.44, t1: 6.2, text: '1889' }, { t0: 11.82, t1: 14.95, text: '1909', col: '#ffd0c8' }, { t0: 28.2, t1: 29.9, text: '4 KM' },
  { t0: 35.53, t1: 38.6, text: '+70 YEARS', size: 110 }, { t0: 38.7, t1: 41.3, text: '1914' },
];
let TXT = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 300;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { riseText(t, d.t0, d.text, DY, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), true, .05, d.col ?? '#ffffff'); TXT.push({ id: 'tile', text: d.text, x0: 150, y0: DY - 150, x1: 930, y1: DY + 20, pass: d.t1 - d.t0 < 2 }); }
  if (t >= 6.2 && t < 8.3) {   // the permit runs out: 1889 → 1909
    const yr = String(Math.round(lerp(1889, 1909, seg(t, 6.3, 8.0)))); const a = ss(seg(t, 6.2, 6.4)) * (1 - ss(seg(t, 8.1, 8.3)));
    g.save(); g.globalAlpha = a; g.font = '600 150px "Josefin Sans"'; g.textBaseline = 'alphabetic'; const pos = spaced(yr, W / 2, 10);
    g.shadowColor = 'rgba(20,40,70,.45)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = '#ffffff'; [...yr].forEach((ch, i) => g.fillText(ch, pos[i], DY)); g.restore();
    TXT.push({ id: 'counter', text: 'year', x0: 300, y0: DY - 150, x1: 780, y1: DY + 20, pass: true });
  }
  const v = CUES.find(c => t >= c.t0 && t < c.t1);
  if (v) {
    const al = ss(seg(t, v.t0, v.t0 + .12)) * (1 - ss(seg(t, v.t1 - .1, v.t1)));
    g.save(); g.globalAlpha = al; g.font = `600 ${SUB_SIZE}px Quicksand`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lines = wrap(v.text, 880); const lh = SUB_SIZE * 1.22; const y0 = SUB_Y - (lines.length - 1) * lh / 2;
    hexIcon(W / 2, y0 - lh * .95, 20, iconTop(t));
    g.shadowColor = 'rgba(15,25,55,.7)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6';
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  if (t >= 49.0) {
    riseText(t, 49.0, 'THE TOWER', 250, 84, 10, 1, false, .045);
    riseText(t, 49.45, 'THAT LISTENED', 352, 84, 8, 1, true, .04);
    TXT.push({ id: 'title', text: 'THE TOWER THAT LISTENED', x0: 80, y0: 160, x1: 1000, y1: 390 });
  }
}

// ════════ render ════════
function render(t) {
  const sk = skyAt(t);
  cam(t);
  const night = sk.night, amp = 1 + night * .3;
  sea.U.uTime.value = t; sea.U.uAmp.value = amp; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.U.uFoam.value.set(night > .5 ? '#9fb0e0' : '#ffffff');
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  const se = sk.el * DEG, sa = sk.az * DEG;
  sun.color.copy(sk.sun); sun.intensity = sk.sunI;
  const wide = CAM.fh > 18;
  sun.target.position.set(wide ? CAM.tg[0] : 0, 0, wide ? CAM.tg[2] : 0);
  sun.position.set(sun.target.position.x + Math.cos(se) * Math.sin(sa) * 70, Math.sin(se) * 70, sun.target.position.z + Math.cos(se) * Math.cos(sa) * 70);
  const ext = wide ? 30 : 11; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor);
  post.comp.stars.value = ss(seg(night, .3, 1)); post.comp.starOff.value = CAM.az / 60; post.comp.time.value = t;
  const gd = post.grade;
  gd.sat.value = lerp(1.04, 1.1, night); gd.contrast.value = lerp(.06, .12, night); gd.lift.value.setRGB(lerp(.018, .012, night), lerp(.016, .016, night), lerp(.024, .045, night));
  gd.vig.value = lerp(.14, .3, night);
  post.bloom.strength = lerp(.25, .6, night);
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg[0], CAM.tg[2]); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = night; }
  update(t);
  post.composer.render();
  hud(t);
}
window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => TXT;
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 58px Quicksand');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
