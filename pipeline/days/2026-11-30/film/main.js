// The Cave Saved by Closing Its Door — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 65.3;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  masterpiece: 3.20, september: 5.71, countryside: 9.12, dog: 10.28, led: 10.79, hole: 12.05, squeezed: 13.68, inside: 14.63,
  walls: 16.15, alive: 16.74, animals: 17.60, horses: 18.72, bulls: 19.31, deer: 20.07, seventeen: 21.69, six: 24.79, paintings: 25.54,
  fifteen: 26.88, engravings: 28.02, lascaux: 30.13, y1948: 31.70, opened: 33.15, public: 33.70, crowds: 34.62, world: 36.51,
  heat: 38.12, moisture: 38.82, microbes: 39.68, algae: 40.79, art: 42.64, destroying: 44.62, y1963: 46.59, france: 48.08,
  brave: 49.27, shut: 50.37, cave: 50.89, twenty: 51.97, replica: 53.29, lascaux2: 54.06, two: 54.49, opened2: 55.06,
  real: 56.81, rpaint: 57.15, dark: 58.73, found2: 59.49, lucky: 60.21, saved: 61.55, door: 62.83,
};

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

// —— materials / helpers ——
const MC = new Map();
const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .9, metalness: 0, ...o })); return MC.get(k); };
const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const PAL = {
  sandTop: '#f3dfab', sandSide: '#e2c68e', grass: '#9bcb6e', grass2: '#86bf63', earth: '#c99c6e', path: '#e9dcc0',
  rock: '#b88a5c', rock2: '#a77a4f', lime: '#e8d2a6', caveFloor: '#7d5f43', field: ['#e6c766', '#c9d77a', '#b5cf6a'],
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fc36a', '#9ad06f', '#6fb35e'], trunk: '#8a5a3c', roof: '#c4553a', wallW: '#f1e7d2',
};
const hex2w = (q, r) => [SQ3 * (q + r / 2), 1.5 * r];
const hdist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
function hexPrism(r, h, top, side, y0 = -2.4, sideMat, capMat) {
  const g = new THREE.Group();
  const col = M(new THREE.CylinderGeometry(r * .985, r * .985, h - y0 - .05, 6), sideMat ?? mat(side)); col.position.y = (y0 + h - .05) / 2;
  const cap = M(new THREE.CylinderGeometry(r, r, .08, 6), capMat ?? mat(top)); cap.position.y = h - .04;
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
const showS = (o, s, base = 1) => { o.visible = s > .01; o.scale.setScalar(Math.max(.001, s) * base); };

// camera axis for the cutaway: everything "front" faces this direction
const CAZ = 35 * DEG; const FWD = [Math.sin(CAZ), Math.cos(CAZ)], RGT = [Math.cos(CAZ), -Math.sin(CAZ)];
const at = (f, r) => [FWD[0] * f + RGT[0] * r, FWD[1] * f + RGT[1] * r];
const frontness = (x, z) => (x * FWD[0] + z * FWD[1]) / (Math.hypot(x, z) || 1);

// ════════ the island (Vézère countryside) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const ROAD = (x, z) => { const f = x * FWD[0] + z * FWD[1], r = x * RGT[0] + z * RGT[1]; return f > 3.2 && Math.abs(r) < 1.0; };
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  if (d <= 2) continue;   // the hill is built below
  const road = ROAD(x, z);
  const kind = d === 5 ? 'sand' : road ? 'path' : (hh > .78 && d === 4) ? 'field' : 'grass';
  const h = kind === 'sand' ? .1 + hh * .04 : d === 3 ? .5 + hh * .12 : .3 + hh * .08;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : kind === 'field' ? PAL.field[(hh * 30 | 0) % 3] : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.september + .05 + (d - 3) * .35 + hh * .3, hh });
}

// —— the hill: floor (d≤1), ring walls (d=2), roof slabs (d≤1) ——
const HILL = [], FLOOR = [], ROOF = [];
const FLOOR_Y = .3, ROOF_Y = 2.45;
for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
  const d = hdist(q, r); if (d > 2) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 9.3 + r * 2.1 + 4);
  if (d <= 1) {
    const f = hexPrism(.97, FLOOR_Y, jit(PAL.caveFloor, (hh - .5) * .1), PAL.rock2); f.position.set(x, 0, z); island.add(f); FLOOR.push(f);
    const isHole = q === 0 && r === 1 ? false : false;
    const sl = hexPrism(.97, ROOF_Y, jit(PAL.grass2, (hh - .5) * .08), PAL.rock, 1.95); sl.position.set(x, 0, z); island.add(sl);
    ROOF.push({ g: sl, x, z, fr: frontness(x, z), hh, d });
  } else {
    const fr = frontness(x, z); const front = fr > .05;
    const h = 2.35 + hh * .3;
    let sideMat, capMat;
    if (front) { sideMat = new THREE.MeshStandardMaterial({ color: PAL.rock, flatShading: true, roughness: .9, transparent: true }); capMat = new THREE.MeshStandardMaterial({ color: jit(PAL.grass, (hh - .5) * .08), flatShading: true, roughness: .9, transparent: true }); }
    const c = hexPrism(.97, h, jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08), PAL.rock, -2.4, sideMat, capMat); c.position.set(x, 0, z); island.add(c);
    HILL.push({ g: c, x, z, h, fr, front, hh, sideMat, capMat });
  }
}
// the hole: the roof slab most facing the camera
const holeSlab = ROOF.filter(s => s.d === 1).sort((a, b) => b.fr - a.fr)[0];
const HOLE = new THREE.Vector3(holeSlab.x, ROOF_Y, holeSlab.z);
const holeMat = new THREE.MeshStandardMaterial({ color: '#2a1c14', emissive: '#ffb45a', emissiveIntensity: 0, flatShading: true });
const holeDisk = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .03, 7), holeMat); holeDisk.position.y = ROOF_Y + .005; holeSlab.g.add(holeDisk); holeDisk.position.set(0, ROOF_Y + .01, 0);
const glowMat = new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const glow = new THREE.Mesh(new THREE.CylinderGeometry(.38, .2, 1.6, 7, 1, true), glowMat); glow.position.set(0, ROOF_Y + .8, 0); holeSlab.g.add(glow);

const teaserMat = new THREE.MeshBasicMaterial({ map: paintTex('horse', '#ffd38a', 5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const teaser = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .94), teaserMat); scene.add(teaser);
// back wall of the chamber: inner faces of a half cylinder facing the camera
const WALL_R = 2.12, WALL_SEG = 7;
const wallGeo = new THREE.CylinderGeometry(WALL_R, WALL_R, ROOF_Y - FLOOR_Y - .2, WALL_SEG, 1, true, CAZ + Math.PI / 2, Math.PI);
const wallMat = new THREE.MeshStandardMaterial({ color: PAL.lime, flatShading: true, roughness: 1, side: THREE.DoubleSide });
const wall = M(wallGeo, wallMat); wall.position.y = (ROOF_Y + FLOOR_Y - .2) / 2; island.add(wall);

// —— cave paintings: canvas silhouettes ——
function paintTex(kind, col, seed) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const c = cv.getContext('2d');
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const leg = (x, y, l, a = 0) => { c.lineWidth = kind === 'bull' ? 9 : 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + a, y + l); c.stroke(); };
  if (kind === 'horse') {
    c.beginPath(); c.ellipse(120, 78, 62, 30, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(165, 62); c.lineTo(205, 30); c.lineTo(222, 40); c.lineTo(190, 82); c.fill();
    c.beginPath(); c.ellipse(214, 38, 18, 10, .5, 0, TAU); c.fill();
    leg(80, 98, 46, -6); leg(100, 100, 44, 4); leg(150, 100, 44, -4); leg(168, 96, 46, 6);
    c.lineWidth = 8; c.beginPath(); c.moveTo(60, 70); c.quadraticCurveTo(38, 82, 34, 116); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(170, 52); c.lineTo(200, 26); c.stroke();
  } else if (kind === 'bull') {
    c.beginPath(); c.ellipse(118, 82, 72, 36, -.05, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(80, 60, 40, 26, -.3, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(198, 72, 26, 20, .2, 0, TAU); c.fill();
    c.lineWidth = 6; c.beginPath(); c.moveTo(200, 56); c.quadraticCurveTo(206, 22, 232, 18); c.stroke();
    c.beginPath(); c.moveTo(188, 56); c.quadraticCurveTo(178, 26, 196, 12); c.stroke();
    leg(70, 108, 40, -3); leg(92, 110, 38, 3); leg(150, 110, 38, -3); leg(172, 106, 40, 4);
    c.lineWidth = 5; c.beginPath(); c.moveTo(48, 80); c.quadraticCurveTo(30, 100, 36, 128); c.stroke();
  } else {
    c.beginPath(); c.ellipse(118, 86, 52, 22, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(156, 76); c.lineTo(186, 40); c.lineTo(198, 46); c.lineTo(172, 90); c.fill();
    c.beginPath(); c.ellipse(196, 42, 14, 8, .4, 0, TAU); c.fill();
    c.lineWidth = 4; const ant = (s) => { c.beginPath(); c.moveTo(192, 36); c.lineTo(192 + s * 16, 10); c.moveTo(192 + s * 8, 22); c.lineTo(192 + s * 24, 20); c.moveTo(192 + s * 12, 16); c.lineTo(192 + s * 6, 2); c.stroke(); }; ant(1); ant(-.6);
    c.lineWidth = 5; leg(88, 102, 46, -5); leg(102, 104, 44, 3); leg(140, 104, 44, -3); leg(154, 100, 46, 6);
  }
  // pigment speckle
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) { c.globalAlpha = .25 + hash(seed + i) * .4; c.beginPath(); c.arc(hash(seed + i * 1.3) * 256, hash(seed + i * 2.7) * 160, 1 + hash(seed + i * 4.1) * 2.5, 0, TAU); c.fill(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
function markTex(seed, white) {   // small marks (dots, signs) and fine engravings
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  c.lineCap = 'round';
  if (white) { c.strokeStyle = '#fff4e0'; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { c.beginPath(); const x = hash(seed + i) * 220 + 18, y = hash(seed + i * 3.3) * 90 + 18; c.moveTo(x, y); for (let k = 0; k < 3; k++) c.lineTo(x + (hash(seed + i * 7 + k) - .5) * 70, y + (hash(seed + i * 9 + k) - .5) * 40); c.stroke(); } }
  else { for (let i = 0; i < 14; i++) { c.fillStyle = ['#a8402a', '#2a1d16', '#c9772c'][i % 3]; c.beginPath(); c.arc(hash(seed + i) * 236 + 10, hash(seed + i * 5.1) * 108 + 10, 5 + hash(seed + i * 2.2) * 7, 0, TAU); c.fill(); } }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
const INK = { horse: '#2a1d16', bull: '#a8402a', deer: '#c9772c' };
const ORDER = ['horse', 'horse', 'bull', 'bull', 'bull', 'deer', 'deer'];
const PAINT = [], MARKS = [], ENGR = [], ALGAE = [];
const facetAng = i => CAZ + Math.PI / 2 + (i + .5) * Math.PI / WALL_SEG;   // three.js: x = r sinθ, z = r cosθ
function onWall(obj, i, y, rr = WALL_R * Math.cos(Math.PI / WALL_SEG / 2) - .03, off = 0) {
  const a = facetAng(i) + off; obj.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); obj.lookAt(0, y, 0);
}
function buildPaintings(parent, list, glowable) {
  ORDER.forEach((kind, i) => {
    const big = kind === 'bull' && i === 3;
    const m = new THREE.MeshStandardMaterial({ map: paintTex(kind, INK[kind], i * 31), transparent: true, roughness: 1, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0, depthWrite: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(big ? 1.12 : .9, big ? .72 : .58), m);
    onWall(p, i, 1.65 + (i % 2) * .12, undefined, 0); p.translateZ(.005); parent.add(p);
    list.push({ p, m, kind, i, base: p.scale.x });
  });
}
buildPaintings(island, PAINT);
for (let i = 0; i < WALL_SEG; i++) {   // small marks (row below) and engravings (upper edge)
  const mk = new THREE.Mesh(new THREE.PlaneGeometry(.7, .35), new THREE.MeshStandardMaterial({ map: markTex(i * 7.7, false), transparent: true, depthWrite: false, roughness: 1 }));
  onWall(mk, i, 1.05); mk.translateZ(.008); island.add(mk); MARKS.push({ m: mk, i });
  for (let k = 0; k < 2; k++) {
    const en = new THREE.Mesh(new THREE.PlaneGeometry(.6, .3), new THREE.MeshStandardMaterial({ map: markTex(i * 3.1 + k * 11, true), transparent: true, depthWrite: false, roughness: 1, emissive: '#fff4e0', emissiveIntensity: .2 }));
    onWall(en, i, k ? .72 : 2.08, undefined, (k ? .12 : -.1)); en.translateZ(.01); island.add(en); ENGR.push({ m: en, i, k });
  }
  for (let k = 0; k < 3; k++) {   // algae patches over each facet
    const am = new THREE.MeshStandardMaterial({ color: k % 2 ? '#4f9a3c' : '#6bb04a', flatShading: true, roughness: 1, transparent: true, opacity: .92, depthWrite: false });
    const a = new THREE.Mesh(new THREE.CircleGeometry(.22 + hash(i * 5 + k) * .12, 6), am);
    onWall(a, i, 1.25 + hash(i * 2 + k * 7) * .9, undefined, (hash(i + k * 3.3) - .5) * .3); a.translateZ(.02); island.add(a);
    ALGAE.push({ m: a, i, k, t0: T.algae + (i * .23 + k * .5) % 2.4 });
  }
}

// —— people ——
function person(body, cap, s = 1) {
  const g = new THREE.Group();
  const b = M(new THREE.ConeGeometry(.11 * s, .32 * s, 6), mat(body)); b.position.y = .16 * s; g.add(b);
  const hd = M(new THREE.IcosahedronGeometry(.075 * s, 0), mat('#f1c9a5')); hd.position.y = .38 * s; g.add(hd);
  if (cap) { const c = M(new THREE.CylinderGeometry(.07 * s, .075 * s, .06 * s, 6), mat(cap)); c.position.y = .45 * s; g.add(c); }
  return g;
}
const BOYS = ['#4f6fa8', '#b5553e', '#6e8a4a', '#8a6a9e'].map((c, i) => ({ g: person(c, i % 2 ? '#3a3a3a' : '#7a5a3a', 1.15), i }));
BOYS.forEach(b => island.add(b.g));
const dog = new THREE.Group(); {
  const body = M(new THREE.BoxGeometry(.32, .14, .14), mat('#f2ead8')); body.position.y = .17; dog.add(body);
  const spot = M(new THREE.BoxGeometry(.14, .02, .15), mat('#6b4a30')); spot.position.set(-.04, .245, 0); dog.add(spot);
  const head = M(new THREE.BoxGeometry(.13, .12, .12), mat('#f2ead8')); head.position.set(.2, .27, 0); dog.add(head);
  const ear = M(new THREE.BoxGeometry(.05, .08, .14), mat('#6b4a30')); ear.position.set(.18, .32, 0); dog.add(ear);
  for (const [x, z] of [[.11, .05], [.11, -.05], [-.11, .05], [-.11, -.05]]) { const l = M(new THREE.BoxGeometry(.04, .12, .04), mat('#e8dcc4')); l.position.set(x, .06, z); dog.add(l); }
  const tail = M(new THREE.BoxGeometry(.13, .035, .035), mat('#e8dcc4')); tail.position.set(-.2, .25, 0); tail.rotation.z = .7; dog.add(tail); dog.userData.tail = tail;
}
dog.scale.setScalar(1.2); island.add(dog);
// lamp carried in the chamber
const lamp = new THREE.PointLight('#ffbf73', 0, 0, 1.6); lamp.position.set(0, 1.0, 0); island.add(lamp);
const lampBulb = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshBasicMaterial({ color: '#ffe2a8' })); island.add(lampBulb);

// countryside: trees, farm, fields
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'grass' || hash(i * 3.3) < .3) return;
  const n = hash(i * 9.1) > .6 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const tr = makeTree(hash(i + k) > .45 ? 'round' : 'pine', .8 + hash(i * 1.7 + k) * .45);
    const a = hash(i * 5.3 + k) * TAU; tr.position.set(c.x + Math.cos(a) * .35, c.h, c.z + Math.sin(a) * .35); island.add(tr);
    TREES.push({ g: tr, cell: c, t0: T.countryside + hash(i + k * 2) * .5 });
  }
});
HILL.filter(h => !h.front && h.hh > .45).forEach((h, i) => { const tr = makeTree(i % 2 ? 'pine' : 'round', .75); tr.position.set(h.x + .2, h.h, h.z - .2); island.add(tr); TREES.push({ g: tr, cell: { tile: { position: { y: 0 } }, h: 0 }, t0: -1, fixedY: h.h }); });
const farmP = at(-1.5, -6.2);
const farm = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.9, .5, .6), mat(PAL.wallW)); b.position.y = .25; farm.add(b);
  const r = M(new THREE.ConeGeometry(.72, .42, 4), mat(PAL.roof)); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, .75); r.position.y = .7; farm.add(r);
  const ch = M(new THREE.BoxGeometry(.1, .25, .1), mat('#9a6a50')); ch.position.set(.25, .85, 0); farm.add(ch);
  const barn = M(new THREE.BoxGeometry(.5, .38, .5), mat('#c98a5a')); barn.position.set(-.75, .19, .2); farm.add(barn);
}
farm.position.set(farmP[0], .45, farmP[1]); farm.rotation.y = CAZ; island.add(farm);

// —— 1948: visitors, dock, boats ——
const DOCK = at(9.4, 0), GATE = at(3.6, 0);
const dock = M(new THREE.BoxGeometry(.7, .08, 1.6), mat('#a9825a')); dock.position.set(DOCK[0], .14, DOCK[1]); dock.rotation.y = CAZ; island.add(dock);
const VCOL = ['#e07b5a', '#5a8fe0', '#e0c35a', '#7ac06a', '#c06ab0', '#5ac0b8', '#f0f0f0', '#e0525a'];
const VIS = [];
for (let i = 0; i < 26; i++) { const g = person(VCOL[i % VCOL.length], null, 1.0); island.add(g); const a = hash(i * 4.4) * TAU, rr = .3 + hash(i * 2.2) * 1.3; VIS.push({ g, i, t0: T.public + i * .16, spot: [Math.cos(a) * rr, Math.sin(a) * rr] }); }
const BOATS = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); const hull = M(new THREE.BoxGeometry(.9, .2, .34), mat('#8a5a3c')); hull.position.y = .1; g.add(hull);
  const sail = M(new THREE.ConeGeometry(.3, .7, 3), mat(VCOL[(i * 3) % VCOL.length])); sail.position.y = .55; sail.scale.z = .2; g.add(sail);
  scene.add(g); const a = CAZ + Math.PI / 2 + (i - 2.5) * .55; BOATS.push({ g, i, from: [DOCK[0] + Math.sin(a) * 20, DOCK[1] + Math.cos(a) * 20], t0: T.crowds + i * .25 });
}
// heat / moisture / microbes
const PART = [];
for (let i = 0; i < 54; i++) {
  const kind = i % 3; const col = ['#ff8a4a', '#8fd0ff', '#7fe060'][kind];
  const m = new THREE.Mesh(kind === 1 ? new THREE.OctahedronGeometry(.05, 0) : new THREE.IcosahedronGeometry(kind ? .035 : .06, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }));
  island.add(m); PART.push({ m, kind, i, t0: [T.heat, T.moisture, T.microbes][kind] + hash(i) * .5 });
}
// 1963: flag + door
const flag = new THREE.Group(); {
  const p = M(new THREE.CylinderGeometry(.025, .025, 1.3, 5), mat('#6b4a30')); p.position.y = .65; flag.add(p);
  ['#2f4fa0', '#f4f1ea', '#d0393b'].forEach((c, k) => { const f = M(new THREE.BoxGeometry(.16, .32, .02), mat(c, { emissive: c, emissiveIntensity: .12 })); f.position.set(.1 + k * .16, 1.1, 0); flag.add(f); });
}
const flagP = at(3.9, 1.3); flag.position.set(flagP[0], .55, flagP[1]); flag.rotation.y = CAZ - Math.PI / 2; island.add(flag);
const frontCell = HILL.filter(h => h.front).sort((a, b) => b.fr - a.fr)[0];
const door = new THREE.Group(); {
  const fr = M(new THREE.BoxGeometry(.72, .95, .08), mat('#6f6a64')); fr.position.y = .47; door.add(fr);
  const dm = new THREE.MeshStandardMaterial({ color: '#7a4e2e', flatShading: true, roughness: .8, emissive: '#ffcf7a', emissiveIntensity: 0 });
  const d = M(new THREE.BoxGeometry(.56, .82, .1), dm); d.position.set(0, .43, .02); door.add(d); door.userData.dm = dm;
  const kn = M(new THREE.IcosahedronGeometry(.035, 0), mat('#d9b25a')); kn.position.set(.18, .45, .08); door.add(kn);
}
{ const fl = Math.hypot(frontCell.x, frontCell.z); const ux = frontCell.x / fl, uz = frontCell.z / fl; door.position.set(frontCell.x + ux * .78, .34, frontCell.z + uz * .78); door.lookAt(frontCell.x + ux * 5, .34, frontCell.z + uz * 5); }
island.add(door);
const DOORW = door.position.clone();

// ════════ Lascaux II: the twin islet ════════
const TWP = at(-15, 6);
const twin = new THREE.Group(); twin.position.set(TWP[0], 0, TWP[1]); scene.add(twin);
const TWC = [];
for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
  const d = hdist(q, r); if (d > 3) continue; const [x, z] = hex2w(q, r); const hh = hash(q * 4.7 + r * 8.3 + 40);
  const fr = frontness(x, z);
  if (d === 2 && fr > .05) { const t = hexPrism(.97, .4, PAL.grass2, PAL.rock); t.position.set(x, 0, z); twin.add(t); TWC.push({ t, d, hh }); continue; }
  const h = d <= 1 ? FLOOR_Y : d === 2 ? 2.2 + hh * .3 : d === 3 ? .12 : .3;
  const top = d <= 1 ? '#d8c8a8' : d === 3 ? PAL.sandTop : jit(PAL.grass, (hh - .5) * .08);
  const t = hexPrism(.97, h, top, d === 3 ? PAL.sandSide : d === 2 ? '#c9b290' : PAL.earth); t.position.set(x, 0, z); twin.add(t); TWC.push({ t, d, hh });
}
const twinWall = M(wallGeo, new THREE.MeshStandardMaterial({ color: '#c9a070', flatShading: true, roughness: 1, side: THREE.DoubleSide })); twinWall.position.y = wall.position.y; twin.add(twinWall);
const TPAINT = []; buildPaintings(twin, TPAINT);
const TVIS = []; for (let i = 0; i < 10; i++) { const g = person(VCOL[(i + 3) % VCOL.length], null); twin.add(g); const a = hash(i * 7.4) * TAU, rr = .3 + hash(i * 3.2) * 1.2; TVIS.push({ g, i, spot: [Math.cos(a) * rr, Math.sin(a) * rr] }); }
const twinLamp = new THREE.PointLight('#fff0d0', 0, 0, 1.6); twinLamp.position.set(0, 1.4, 0); twin.add(twinLamp);

// ════════ sky keyframes ════════
// zen, hor, deep, shal, sun, sunI, hemiSky, hemiGround, hemiI, sunEl, sunAz, night
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const CAVE = ['#3a3358', '#7a5a6e', '#2f5f80', '#5fa8b0', '#ffd8b0', .5, '#8a86a8', '#4a3a30', .4, 40, 300, .35];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const GREY = ['#6f7684', '#b9b4a8', '#3f6f7e', '#7ab0a8', '#d8d4c8', .5, '#9aa0a8', '#5a5048', .45, 40, 300, .3];
const DUSK = ['#6d5f9e', '#ff9a6a', '#3d6f94', '#6fb8b6', '#ff9b6a', 1.9, '#f2c8b8', '#8f6a64', .95, 12, 250, .3];
const NIGHT = ['#1f2a60', '#5a4a88', '#22456e', '#3f7a96', '#b4c0f0', .8, '#7a86c0', '#3a3a5a', 1.0, 30, 120, .8];
const DAWN = ['#a7b6e6', '#ffd2b0', '#3f9ab3', '#88d8cc', '#ffd9b0', 2.2, '#f3e4ea', '#c4ae9c', 1.05, 14, 70, .05];
const KEYS = [[0, DAY], [14.6, DAY], [15.4, CAVE], [29.0, CAVE], [30.0, GOLD], [31.6, GOLD], [32.4, DAY], [37.1, DAY], [37.6, CAVE], [43.3, CAVE], [44.8, GREY], [46.1, GREY], [46.6, DAY], [50.2, DAY], [51.2, DUSK], [51.9, DUSK],
  [53.2, DAY], [56.3, DAY], [57.0, NIGHT], [59.3, NIGHT], [60.6, DAWN], [62.4, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
const SKD = mixSky(SK[0], SK[0], 0), SKN = SK.find(s => s.night === .8);
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) {
  let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++;
  const a = SK[i], b = SK[i + 1]; let o = mixSky(a, b, ss(seg(t, a.t, b.t)));
  if (t > 51.9 && t < 53.25) {   // twenty years flicker by
    const k = ss(seg(t, 51.95, 52.2)) * (1 - ss(seg(t, 52.9, 53.2))); const ph = (t - 51.95) / .32; const n = .5 - .5 * Math.cos(ph * TAU);
    const m = mixSky(SKD, SKN, n * .8); m.az = 300 + ph * 360; m.el = lerp(45, 15, n); o = mixSky(o, m, k);
  }
  return o;
}

// ════════ camera ════════
const AZ0 = 35;
let CAM = {};
const HX = HOLE.x, HZ = HOLE.z;
const PAN = { horse: facetAng(.5), bull: facetAng(3), deer: facetAng(5.5) };
const panTo = a => [Math.sin(a) * .9, Math.cos(a) * .9];
function shot(t) {
  if (t < 5.66) { const u = seg(t, 0, 5.66); return { tg: [HX * .7, ROOF_Y + .3, HZ * .7], az: lerp(28, 46, u), el: 34, fh: lerp(6.2, 7.2, eio(u)) }; }
  if (t < 10.15) { const u = seg(t, 5.66, 10.15); return { tg: [0, lerp(.8, .4, u), 0], az: lerp(30, 52, eio(u)), el: lerp(40, 36, u), fh: lerp(13, 24, eio(seg(t, 5.66, 7.6))), hzA: .1, hzB: .5 }; }
  if (t < 14.63) { const u = seg(t, 10.15, 14.63); return { tg: [HX * .5, ROOF_Y - .2, HZ * .5], az: lerp(56, 40, eio(u)), el: lerp(32, 28, u), fh: lerp(10, 8, eio(u)) }; }
  if (t < 29.26) {
    const u = ss(seg(t, 14.63, 15.6));
    let p = [0, 0];
    const k1 = ss(seg(t, 18.4, 18.9)), k2 = ss(seg(t, 19.0, 19.5)), k3 = ss(seg(t, 19.8, 20.3)), k4 = ss(seg(t, 21.0, 22.2));
    const a = panTo(PAN.horse), b = panTo(PAN.bull), c = panTo(PAN.deer);
    p = [lerp(lerp(lerp(lerp(0, a[0], k1), b[0], k2), c[0], k3), 0, k4), lerp(lerp(lerp(lerp(0, a[1], k1), b[1], k2), c[1], k3), 0, k4)];
    const push = lerp(1, .78, ss(seg(t, 15.6, 18.4))) * lerp(1, 1.15, k4) * lerp(1, .95, ss(seg(t, 24, 29)));
    return { tg: [lerp(HX * .5, p[0], u), lerp(ROOF_Y - .2, 1.35, u), lerp(HZ * .5, p[1], u)], az: lerp(40, AZ0, u) + (t - 15.6) * .25, el: lerp(28, 13, u), fh: lerp(8, 7.4 * push, u), hzA: .02, hzB: .3 };
  }
  if (t < 31.5) { const u = eio(seg(t, 29.26, 31.3)); return { tg: [0, lerp(1.35, .9, u), 0], az: lerp(AZ0 + 3.4, 28, u), el: lerp(13, 26, u), fh: lerp(7.6, 15, u), hzA: .04, hzB: .4 }; }
  if (t < 37.32) { const u = seg(t, 31.5, 37.32); const z = eio(seg(t, 31.5, 33.2)); return { tg: [lerp(0, DOCK[0] * .35, z), .3, lerp(0, DOCK[1] * .35, z)], az: lerp(28, 18, u), el: lerp(26, 40, z), fh: lerp(15, 27, z), hzA: .1, hzB: .5 }; }
  if (t < 46.2) { const u = seg(t, 37.32, 46.2); const z = eio(seg(t, 37.32, 38.0)); const push = lerp(1, .86, ss(seg(t, 40.5, 44.5))); return { tg: [0, lerp(.6, 1.35, z), 0], az: lerp(22, AZ0, z) + u * 4, el: lerp(34, 14, z), fh: lerp(20, 7.6 * push, z), hzA: .02, hzB: .3 }; }
  if (t < 51.92) { const u = seg(t, 46.2, 51.92); const z = eio(seg(t, 46.2, 47.2)); return { tg: [lerp(0, 0.6, z) * FWD[0], lerp(1.35, 1.0, z), lerp(0, .6, z) * FWD[1]], az: lerp(39, 46, u), el: lerp(14, 24, z), fh: lerp(7.6, 11.5, z), hzA: .03, hzB: .36 }; }
  if (t < 56.66) { const u = seg(t, 51.92, 56.66); const z = eio(seg(t, 51.92, 53.4)); const mid = [TWP[0] * .5, TWP[1] * .5]; return { tg: [lerp(0, mid[0], z), .4, lerp(0, mid[1], z)], az: lerp(46, 40, u), el: lerp(24, 40, z), fh: lerp(11.5, 30, z), hzA: .1, hzB: .55 }; }
  if (t < 59.44) { const u = seg(t, 56.66, 59.44); const z = eio(seg(t, 56.66, 57.6)); const mid = [TWP[0] * .5, TWP[1] * .5]; return { tg: [lerp(mid[0], 0, z), lerp(.4, 1.3, z), lerp(mid[1], 0, z)], az: AZ0 + u * 4, el: lerp(40, 16, z), fh: lerp(30, 7.8, z), hzA: .02, hzB: .3 }; }
  if (t < 61.5) { const u = seg(t, 59.44, 61.5); const z = eio(seg(t, 59.44, 60.1)); return { tg: [lerp(0, DOORW.x, z), lerp(1.3, .75, z), lerp(0, DOORW.z, z)], az: AZ0 + 4 + u * 4, el: lerp(16, 18, z), fh: lerp(7.8, 4.6, z), hzA: .02, hzB: .3 }; }
  { const u = seg(t, 61.5, DUR), p = eio(seg(t, 61.5, 64.2)); return { tg: [lerp(DOORW.x, 0, p), lerp(.75, -.6, p), lerp(DOORW.z, 0, p)], az: lerp(43, 62, u), el: lerp(18, 30, p), fh: lerp(4.6, 17, p), hzA: .05, hzB: .45 }; }
}
function cam(t) {
  const s = shot(t); const { tg, az, el, fh } = s;
  const D = Math.max(320, fh * 3), ce = Math.cos(el * DEG);
  camera.position.set(tg[0] + D * ce * Math.sin(az * DEG), tg[1] + D * Math.sin(el * DEG), tg[2] + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg[0], tg[1], tg[2]);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh / 2; camera.bottom = -fh / 2; camera.near = 1; camera.far = D + fh * 6 + 900; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(el * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = (s.hzA ?? .05) * fh * cot * 1.8; post.comp.hz1.value = (s.hzB ?? .4) * fh * cot * 1.8;
  post.tilt.fy.value = .5; post.tilt.band.value = .34;
  CAM = { ...s };
}

// ════════ world state ════════
const tmpV = new THREE.Vector3();
const cutK = t => ss(seg(t, T.inside, T.inside + .8)) * (1 - ss(seg(t, T.shut, T.shut + .45)));   // 1 = open cutaway
function update(t) {
  const hook = t < 5.66;
  // island tiles rise on "September"
  for (const c of CELLS) { const y = hook ? (c.d === 3 ? 0 : null) : riseY(t, c.d === 3 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(tr => { const s = tr.t0 < 0 ? 1 : popS(t, tr.t0, 8, 15); showS(tr.g, s); tr.g.position.y = tr.fixedY ?? (tr.cell.tile.position.y + tr.cell.h); });
  showS(farm, popS(t, T.countryside + .1, 8, 15));

  // cutaway: front ring sinks, roof lifts; ghost wall at night
  const cut = cutK(t);
  const ghost = ss(seg(t, T.real - .2, T.rpaint)) * (1 - ss(seg(t, T.found2 - .2, T.found2 + .4)));
  HILL.forEach(hc => {
    if (!hc.front) return;
    const lag = (1 - hc.fr) * .25;
    const k = ss(seg(t, T.inside + lag, T.inside + .7 + lag)) * (1 - ss(seg(t, T.shut + lag * .6, T.shut + .38 + lag * .6)));
    hc.g.position.y = -(hc.h - .35) * k;
    if (t > T.shut && t < T.shut + .9) { const s = t - (T.shut + .38 + lag * .6); if (s > 0) hc.g.position.y += Math.sin(s * 13) * Math.exp(-s * 7) * .08; }
    const op = 1 - ghost * .8; hc.sideMat.opacity = op; hc.capMat.opacity = op; hc.sideMat.depthWrite = op > .99; hc.capMat.depthWrite = op > .99;
  });
  ROOF.forEach((r, i) => {
    const lag = hash(i * 3.7) * .25;
    const up = ss(seg(t, T.inside + .1 + lag, T.inside + .8 + lag));
    let y = up * 7;
    if (t >= T.shut) { const k = dropK(t, T.shut + .28 + lag * .5, .3, 7); y = k ? k.y : 7; }
    r.g.position.y = y; r.g.visible = y < 6.9 && ghost < .5;
  });
  holeMat.emissiveIntensity = t < T.inside ? (.6 + .5 * Math.sin(t * 3) + 1.4 * Math.exp(-Math.max(0, t - T.masterpiece) * 2) * (t > T.masterpiece ? 1 : 0) + 1.2 * Math.exp(-Math.max(0, t - T.hole) * 2.5) * (t > T.hole ? 1 : 0)) : 0;
  glowMat.opacity = t < T.inside ? (.18 + .1 * Math.sin(t * 2.3) + (t > T.masterpiece ? .35 * Math.exp(-(t - T.masterpiece) * 1.2) : 0)) : 0;

  { const s = t - T.masterpiece; const v = s > 0 && s < 2.6; teaser.visible = v; if (v) { teaser.position.set(HX, ROOF_Y + .4 + eo(seg(s, 0, 1.6)) * 1.5, HZ); teaser.quaternion.copy(camera.quaternion); teaserMat.opacity = ss(seg(s, 0, .3)) * (1 - ss(seg(s, 1.8, 2.6))); teaser.scale.setScalar(lerp(.6, 1, eo(seg(s, 0, .6)))); } }
  // boys + dog on the hilltop, then in the chamber
  const H2 = [HX, ROOF_Y, HZ];
  BOYS.forEach(b => {
    const a0 = CAZ + Math.PI + (b.i - 1.5) * .7;
    const start = [HX * .2 + Math.sin(a0) * 1.4, HZ * .2 + Math.cos(a0) * 1.4];
    const ring = [HX + Math.sin(CAZ + Math.PI / 2 + b.i * 1.1) * .62, HZ + Math.cos(CAZ + Math.PI / 2 + b.i * 1.1) * .62];
    const td = T.squeezed + b.i * .22;
    let p, y = ROOF_Y, s = 1, vis = true;
    if (t < T.led) p = hook ? ring : start;
    else if (t < T.led + 1.3) { const k = eio(seg(t, T.led + b.i * .1, T.led + 1.2 + b.i * .1)); p = [lerp(start[0], ring[0], k), lerp(start[1], ring[1], k)]; y += Math.abs(Math.sin(t * 14 + b.i)) * .05 * (k > 0 && k < 1); }
    else if (t < td) p = ring;
    else if (t < td + .35) { const k = seg(t, td, td + .35); p = [lerp(ring[0], HX, k), lerp(ring[1], HZ, k)]; y = ROOF_Y - k * k * 1.2; s = 1 - k * .6; }
    else if (t < T.inside + .2) vis = false;
    else if (t < T.public) { const a = CAZ + Math.PI + (b.i - 1.5) * .45; p = [Math.sin(a) * (.6 + (b.i % 2) * .35) + FWD[0] * .4, Math.cos(a) * (.6 + (b.i % 2) * .35) + FWD[1] * .4]; y = FLOOR_Y; s = popS(t, T.inside + .25 + b.i * .08, 8, 15); }
    else vis = false;
    b.g.visible = vis && s > .01; if (!b.g.visible) return;
    b.g.position.set(p[0], y, p[1]); b.g.scale.setScalar(Math.max(.001, s) * 1.15); b.g.lookAt(t > T.inside ? 0 : HX, y, t > T.inside ? 0 : HZ);
  });
  {
    const st = [HX * .2 + Math.sin(CAZ + Math.PI) * 1.6 + RGT[0] * .4, HZ * .2 + Math.cos(CAZ + Math.PI) * 1.6 + RGT[1] * .4];
    const edge = [HX + RGT[0] * .55, HZ + RGT[1] * .55];
    let p = hook ? edge : st, y = ROOF_Y, vis = true, face = [HX, HZ];
    if (!hook && t >= T.dog) { const k = eio(seg(t, T.dog, T.dog + 1.1)); p = [lerp(st[0], edge[0], k), lerp(st[1], edge[1], k)]; y += Math.abs(Math.sin(t * 18)) * .06 * (k < 1); }
    if (t > T.inside) vis = false;
    if (t > T.public) { vis = t > T.twenty; }
    if (t > T.twenty) { const s = DOORW.clone(); const fl = Math.hypot(s.x, s.z); p = [s.x + RGT[0] * .55 + s.x / fl * .25, s.z + RGT[1] * .55 + s.z / fl * .25]; y = .34; face = [p[0] + s.x, p[1] + s.z]; }
    dog.visible = vis; dog.position.set(p[0], y, p[1]); dog.lookAt(face[0], y, face[1]); dog.rotateY(-Math.PI / 2);
    const wag = t < T.inside ? 12 : (t > T.lucky ? 22 : 8); dog.userData.tail.rotation.y = Math.sin(t * wag) * .6;
  }
  // lamp
  const lampOn = ss(seg(t, T.walls - .3, T.walls + .3)) * (1 - ss(seg(t, T.shut - .1, T.cave))) + (t > T.real && t < T.found2 + .4 ? 0 : 0);
  const lampI = lampOn * (t < T.public ? 9 : 12) * (1 + .06 * Math.sin(t * 11) * (t < T.public)) * (t > T.destroying ? lerp(1, .55, ss(seg(t, T.destroying, T.destroying + 1))) : 1);
  lamp.intensity = lampI; lampBulb.visible = lampOn > .05 && t < T.public;
  { const b = BOYS[0].g; lampBulb.position.set(b.position.x + FWD[0] * .12, FLOOR_Y + .42, b.position.z + FWD[1] * .12); lamp.position.set(lerp(lampBulb.position.x, 0, t > T.public ? 1 : 0), t > T.public ? 2.0 : 1.0, lerp(lampBulb.position.z, 0, t > T.public ? 1 : 0)); }

  // paintings
  const fade = ss(seg(t, T.destroying - .2, T.destroying + 1.2)) * (1 - ss(seg(t, T.shut, T.shut + .4)));
  PAINT.forEach(P => {
    const on = popS(t, T.alive + P.i * .1 + (P.i > 3 ? .3 : 0), 7, 14);
    const hl = P.kind === 'horse' ? T.horses : P.kind === 'bull' ? T.bulls : T.deer;
    const pulse = t > hl ? Math.exp(-(t - hl) * 3) * .35 : 0;
    P.p.visible = on > .01; P.p.scale.setScalar(Math.max(.001, Math.min(1.25, on)) * (1 + pulse));
    const night = t > T.real && t < T.found2 + .3;
    P.m.emissiveIntensity = night ? .1 + .12 * ghost : (.06 + pulse * .6) * (1 - fade);
    P.m.opacity = lerp(1, .35, fade);
    P.m.emissive.set(P.kind === 'horse' ? '#3a2a20' : '#ff9a5a');
  });
  MARKS.forEach(m => { const s = popS(t, T.paintings + m.i * .07, 8, 15); showS(m.m, s); m.m.material.opacity = lerp(1, .3, fade); });
  ENGR.forEach(e => { const s = ss(seg(t, T.engravings + e.i * .08 + e.k * .15, T.engravings + .5 + e.i * .08 + e.k * .15)); e.m.visible = s > .01; e.m.scale.set(Math.max(.001, s), 1, 1); e.m.material.opacity = lerp(1, .3, fade); e.m.material.emissiveIntensity = .25 + .6 * Math.exp(-Math.max(0, t - T.engravings - e.i * .08) * 3); });
  ALGAE.forEach(a => { const g = ss(seg(t, a.t0, a.t0 + 2.6)) * (1 - ss(seg(t, T.shut + .2, T.shut + .8))); showS(a.m, g * (1 + .1 * Math.sin(t * 2 + a.k))); });
  wallMat.color.set(PAL.lime).lerp(new THREE.Color('#7f8a6a'), fade * .5);

  // visitors (1948–1963)
  VIS.forEach(v => {
    const s = t - v.t0; const leave = ss(seg(t, T.y1963 - .2 + v.i * .02, T.y1963 + .2 + v.i * .02));
    if (s < 0 || leave >= 1) { v.g.visible = false; return; }
    const walk = 2.6; let p;
    if (s < walk) { const k = s / walk; p = k < .65 ? [lerp(DOCK[0], GATE[0], k / .65), lerp(DOCK[1], GATE[1], k / .65)] : [lerp(GATE[0], v.spot[0], (k - .65) / .35), lerp(GATE[1], v.spot[1], (k - .65) / .35)]; }
    else p = v.spot;
    const inPath = s < walk * .65; const y = inPath ? .36 : FLOOR_Y;
    v.g.visible = true; v.g.position.set(p[0] + (hash(v.i) - .5) * .4 * inPath, y + (s < walk ? Math.abs(Math.sin(s * 12)) * .04 : 0), p[1]); v.g.scale.setScalar(Math.max(.001, Math.min(1, s * 4) * (1 - leave)));
    v.g.lookAt(0, y, 0);
  });
  BOATS.forEach(b => { const s = t - b.t0; const vis = s > 0 && t < T.y1963; b.g.visible = vis; if (!vis) return; const k = eo(seg(s, 0, 2.4)); b.g.position.set(lerp(b.from[0], DOCK[0] + (b.i - 2.5) * .9 * RGT[0], k), .05 + Math.sin(t * 2 + b.i) * .03, lerp(b.from[1], DOCK[1] + (b.i - 2.5) * .9 * RGT[1], k)); b.g.lookAt(DOCK[0], .05, DOCK[1]); b.g.rotateY(Math.PI / 2); });
  // particles: heat rises, moisture beads on the wall, microbes drift
  PART.forEach(P => {
    const s = t - P.t0; const end = ss(seg(t, T.destroying + .5, T.y1963));
    if (s < 0 || end >= 1) { P.m.visible = false; return; }
    P.m.visible = true; const r = hash(P.i * 2.3), a = CAZ + Math.PI / 2 + hash(P.i * 4.1) * Math.PI;
    if (P.kind === 0) { const u = ((s * .35 + r) % 1); P.m.position.set(Math.sin(a) * 1.4 * r, FLOOR_Y + .4 + u * 1.8, Math.cos(a) * 1.4 * r); P.m.material.opacity = .8 * Math.sin(u * Math.PI) * (1 - end); }
    else if (P.kind === 1) { const rr = WALL_R - .06; const u = (s * .12 + r) % 1; P.m.position.set(Math.sin(a) * rr, 2.1 - u * 1.4, Math.cos(a) * rr); P.m.material.opacity = .9 * Math.min(1, s * 3) * (1 - end); }
    else { P.m.position.set(Math.sin(a + s * .3) * (1 + r), 1.0 + Math.sin(s * 1.7 + P.i) * .5 + r * .6, Math.cos(a + s * .3) * (1 + r)); P.m.material.opacity = .9 * Math.min(1, s * 3) * (1 - end); }
  });
  showS(flag, popS(t, T.france, 6, 12), 1.8); flag.children.slice(1).forEach((f, k) => { f.rotation.y = Math.sin(t * 5 + k) * .25; });
  { const k = t < T.cave ? null : dropK(t, T.cave + .05, .25, 3); door.visible = !!k; if (k) { door.position.y = DOORW.y + k.y; door.scale.set(k.sx, k.sy, 1); }
    door.userData.dm.emissiveIntensity = t > T.door - .3 ? .5 * Math.exp(-Math.max(0, t - T.door) * 1.2) * ss(seg(t, T.door - .3, T.door)) + .08 : (t > T.saved ? .08 : 0); }

  // twin islet (Lascaux II)
  twin.visible = t < 57.8;
  TWC.forEach((c, i) => { const y = riseY(t, T.replica + c.d * .18 + c.hh * .15); if (y === null) { c.t.visible = false; return; } c.t.visible = true; c.t.position.y = y; });
  twinWall.visible = t > T.replica + .4; twinWall.scale.y = Math.max(.001, ss(seg(t, T.replica + .4, T.replica + .9)));
  TPAINT.forEach(P => { const on = popS(t, T.lascaux2 + P.i * .08, 7, 14); P.p.visible = on > .01; P.p.scale.setScalar(Math.max(.001, Math.min(1.2, on))); P.m.emissiveIntensity = .12; P.m.emissive.set('#ffffff'); });
  twinLamp.intensity = ss(seg(t, T.lascaux2, T.lascaux2 + .5)) * 10;
  TVIS.forEach(v => { const s = popS(t, T.opened2 + v.i * .12, 8, 15); showS(v.g, s); v.g.position.set(v.spot[0], FLOOR_Y, v.spot[1]); v.g.lookAt(0, FLOOR_Y, 0); });

  // sea shallows
  const blobs = [];
  CELLS.forEach(c => { if (c.tile.visible) blobs.push([c.x, c.z, 2.3, clamp(1 + c.tile.position.y / 1.5)]); });
  blobs.push([0, 0, 5, 1]);
  TWC.forEach(c => { if (c.t.visible && c.d === 3) blobs.push([TWP[0] + c.t.position.x, TWP[1] + c.t.position.z, 2.3, clamp(1 + c.t.position.y / 1.5)]); });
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
    g.shadowColor = 'rgba(20,30,60,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = color; g.fillText(ch, pos[i], y + off);
  });
  g.restore();
  if (wl) { const k = ss(seg(t, t0, t0 + .7)); const tw = pos.length ? (pos[pos.length - 1] - pos[0]) / 2 + size * .5 : 0; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - tw * k, y + size * .2); g.lineTo(W / 2 + tw * k, y + size * .2); g.stroke(); }
  g.restore();
}
function wrap(text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; } if (cur) lines.push(cur); return lines; }
const iconTop = t => t < 14.6 ? '#9bcb6e' : t < 29.3 ? '#c9772c' : t < 37.3 ? '#ffd27a' : t < 46.2 ? '#6bb04a' : t < 52 ? '#3b5fa8' : t < 56.7 ? '#e0c35a' : t < 59.4 ? '#5a4a86' : '#ffd08a';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.september, t1: 8.5, text: 'SEPT 12', size: 80, y: 200, wl: false }, { t0: 6.85, t1: 8.5, text: '1940' },
  { t0: T.seventeen, t1: 24.35, text: '17,000 YEARS', size: 104 }, { t0: T.six, t1: 26.3, text: '600' }, { t0: T.fifteen, t1: 29.2, text: '1,500' },
  { t0: T.lascaux, t1: 31.5, text: 'LASCAUX', size: 120 }, { t0: T.y1948, t1: 34.5, text: '1948' }, { t0: T.y1963, t1: 50.1, text: '1963' },
  { t0: 53.05, t1: 54.4, text: '1983' }, { t0: T.two, t1: 56.6, text: 'LASCAUX II', size: 112 },
];
let TXT = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 120, y0: y - (d.size ?? 150), x1: 960, y1: y + 20 }); }
  if (t >= T.twenty && t < 53.05) {   // 1963 → 1983
    const yr = String(Math.round(lerp(1963, 1983, seg(t, 52.0, 52.95)))); const a = ss(seg(t, T.twenty, T.twenty + .15));
    g.save(); g.globalAlpha = a; g.font = '600 150px "Josefin Sans"'; g.textBaseline = 'alphabetic'; const pos = spaced(yr, W / 2, 10);
    g.shadowColor = 'rgba(20,30,60,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = '#ffffff'; [...yr].forEach((ch, i) => g.fillText(ch, pos[i], DY)); g.restore();
    TXT.push({ id: 'counter', text: 'year', x0: 300, y0: DY - 150, x1: 780, y1: DY + 20, pass: true });
  }
  const v = CUES.find(c => t >= c.t0 && t < c.t1);
  if (v) {
    const al = ss(seg(t, v.t0, v.t0 + .12)) * (1 - ss(seg(t, v.t1 - .1, v.t1)));
    g.save(); g.globalAlpha = al; g.font = `600 ${SUB_SIZE}px Quicksand`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lines = wrap(v.text, 900); const lh = SUB_SIZE * 1.22; const y0 = SUB_Y - (lines.length - 1) * lh / 2;
    hexIcon(W / 2, y0 - lh * .95, 20, iconTop(t));
    g.shadowColor = 'rgba(15,20,45,.75)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6';
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  if (t >= T.saved) {
    riseText(t, T.saved, 'THE CAVE SAVED', 250, 84, 9, 1, false, .045);
    riseText(t, T.saved + .55, 'BY CLOSING ITS DOOR', 352, 74, 7, 1, true, .04);
    TXT.push({ id: 'title', text: 'THE CAVE SAVED BY CLOSING ITS DOOR', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
  const ext = wide ? 32 : 12; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor);
  post.comp.stars.value = ss(seg(night, .45, 1)); post.comp.starOff.value = CAM.az / 60; post.comp.time.value = t;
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
