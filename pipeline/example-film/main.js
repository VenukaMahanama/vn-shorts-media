// The Tower That a War Saved — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, ei, lerp, hash, monotone, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 52.0;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// —— word-locked times (audio/words.json) ——
const T = {
  tip: 1.79, cons: 4.57, y1173: 5.57, y1178: 7.20, three: 8.55, up: 9.21, mud: 10.40, sink: 11.52, side: 13.51,
  build: 15.26, snap: 16.30, eng: 19.64, war: 20.91, pisa: 22.02, brutal: 24.19, battles: 24.75, men: 27.28, sat: 29.36,
  hundred: 30.63, decades: 32.37, weight: 33.71, compr: 36.00, packing: 37.52, concrete: 39.68, builders: 40.93,
  y1272: 42.28, held: 43.96, floors: 45.56, war2: 46.59, saved: 47.74, towers: 49.11,
};
// level landing times: ground floor, 2nd, 3rd … 7th loggia, bell chamber
const LAND = [5.57, 7.20, 8.55, 43.96, 45.04, 45.56, 46.59, 47.74];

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
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target);

// —— materials ——
const MC = new Map();
const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .9, metalness: 0, ...o })); return MC.get(k); };
const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const PAL = {
  sandTop: '#f3dfab', sandSide: '#e2c68e', grass: '#9bcb6e', grass2: '#86bf63', earth: '#c99c6e', mud: '#8a6a4a', mudWet: '#6f5a48',
  stone: '#e4ddd0', stoneSide: '#c9bfae', marble: '#f6f1e7', marble2: '#e6dfd1', col: '#fffbf3', band: '#d3cbbd',
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fc36a', '#9ad06f', '#6fb35e'], trunk: '#8a5a3c', wood: '#b07e52', woodDark: '#80583a',
  roofRed: '#d9644a', roofGrey: '#9aa3ad',
  soil: ['#7b8796', '#a08a70', '#6f7c8a', '#957f66'], firm: ['#9b968e', '#8e8a83', '#a39d93', '#87837c'],
};

// —— hex helpers ——
const hex2w = (q, r, s = 1) => [SQ3 * (q + r / 2) * s, 1.5 * r * s];
const hdist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
function hexPrism(r, h, top, side, y0 = -2.4) {
  const g = new THREE.Group();
  const col = M(new THREE.CylinderGeometry(r * .985, r * .985, h - y0 - .05, 6), mat(side));
  col.position.y = (y0 + h - .05) / 2;
  const cap = M(new THREE.CylinderGeometry(r, r, .08, 6), mat(top));
  cap.position.y = h - .04;
  g.add(col, cap); g.userData = { col, cap };
  return g;
}

// rise from below: cubic ease up, damped-sine overshoot
function riseY(t, t0, d = .45) { const s = t - t0; if (s < 0) return null; if (s < d) return -3 * Math.pow(1 - s / d, 3); const u = s - d; return Math.sin(u * 13) * Math.exp(-u * 7) * .09; }
// pop: scale 1 − e^(−k s)·cos(ω s)
function popS(t, t0, k = 7, w = 16) { const s = t - t0; if (s <= 0) return 0; return 1 - Math.exp(-k * s) * Math.cos(w * s); }
// drop & stack: ease-in fall, damped bounce, squash
function dropK(t, tl, fall = .38, hgt = 3.4) {
  const s = t - tl; if (s < -fall) return null;
  if (s < 0) return { y: hgt * Math.pow(-s / fall, 2), sy: 1.06, sx: .97 };
  const sy = 1 - .16 * Math.exp(-s * 9) * Math.cos(s * 24);
  return { y: Math.abs(Math.sin(s * 11)) * Math.exp(-s * 9) * .18, sy, sx: 1 / Math.sqrt(sy) };
}

// ════════ the Pisa island ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
  const d = hdist(q, r); if (d > 4) continue;
  if ((q === 4 && r === -4) || (q === -4 && r === 4) || (q === 0 && r === -4)) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 31.7 + r * 7.3);
  const kind = d === 0 ? 'plinth' : d === 4 ? 'sand' : 'grass';
  const h = kind === 'plinth' ? .42 : kind === 'sand' ? .1 + hh * .04 : .26 + hh * .06;
  const top = kind === 'plinth' ? PAL.stone : kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const side = kind === 'plinth' ? PAL.stoneSide : kind === 'sand' ? PAL.sandSide : PAL.earth;
  let tile;
  if (d <= 2) {   // central cells carry layered soil (seen in the cutaway)
    tile = new THREE.Group();
    const cap = M(new THREE.CylinderGeometry(.97, .97, .08, 6), new THREE.MeshStandardMaterial({ color: top, flatShading: true, roughness: .9 }));
    cap.position.y = h - .04; tile.add(cap);
    const layers = []; const LB = [h - .05, -.25, -.95, -1.65, -2.4];
    for (let i = 0; i < 4; i++) {
      const lh = LB[i] - LB[i + 1];
      const m = new THREE.MeshStandardMaterial({ color: PAL.soil[i], flatShading: true, roughness: .9 });
      const L = M(new THREE.CylinderGeometry(.955, .955, lh, 6), m); L.position.y = LB[i + 1] + lh / 2; tile.add(L);
      layers.push({ L, lh, base: LB[i + 1], m, wet: i === 1 || i === 2 });
    }
    tile.userData = { cap, layers };
  } else {
    tile = hexPrism(.97, h, top, side);
    tile.userData.cap.material = tile.userData.cap.material.clone();
  }
  tile.position.set(x, 0, z); island.add(tile);
  const ring = d; const ang = Math.atan2(z, x);
  CELLS.push({ q, r, d, x, z, h, kind, tile, topCol: new THREE.Color(top), rise: T.cons + .05 + d * .17 + hh * .12, hh, ang });
}
const plinthTop = .42;

// cathedral + baptistery (simple primitive stand-ins, the piazza)
function makeCathedral() {
  const g = new THREE.Group();
  const nave = M(new THREE.BoxGeometry(3.2, .9, 1.1), mat(PAL.marble)); nave.position.y = .45; g.add(nave);
  const roof = M(new THREE.CylinderGeometry(.62, .62, 3.25, 3, 1, false), mat(PAL.roofGrey)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6 * 3; roof.position.y = .9 + .18; roof.scale.set(1, 1, .5); g.add(roof);
  const tr = M(new THREE.BoxGeometry(1.0, .8, 2.4), mat(PAL.marble)); tr.position.set(.5, .4, 0); g.add(tr);
  const dome = M(new THREE.SphereGeometry(.42, 8, 4, 0, TAU, 0, Math.PI / 2), mat(PAL.roofGrey)); dome.position.set(.5, 1.0, 0); g.add(dome);
  const drum = M(new THREE.CylinderGeometry(.42, .42, .25, 8), mat(PAL.marble2)); drum.position.set(.5, .9, 0); g.add(drum);
  return g;
}
function makeBaptistery() {
  const g = new THREE.Group();
  const b = M(new THREE.CylinderGeometry(.75, .75, .8, 12), mat(PAL.marble)); b.position.y = .4; g.add(b);
  const c = M(new THREE.ConeGeometry(.8, .6, 12), mat(PAL.roofRed)); c.position.y = 1.1; g.add(c);
  const s = M(new THREE.CylinderGeometry(.4, .4, .2, 12), mat(PAL.marble2)); s.position.y = .9; g.add(s);
  return g;
}
const cath = makeCathedral(); { const [x, z] = hex2w(-2, -1); cath.position.set(x - .3, .3, z + .2); cath.rotation.y = -.35; island.add(cath); }
const bapt = makeBaptistery(); { const [x, z] = hex2w(-3, 1); bapt.position.set(x, .3, z); island.add(bapt); }

// trees
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'grass' || c.d < 2) return;
  if ((c.q === -2 && c.r === -1) || (c.q === -3 && c.r === 1) || (c.q === -1 && c.r === -1) || (c.q === -3 && c.r === 0) || (c.q === -2 && c.r === 0)) return;
  const n = c.hh > .55 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const late = hash(i * 3.1 + k) > .55;   // overgrowth during the abandoned century
    const tr = makeTree(hash(i + k * 9) > .5 ? 'pine' : 'round', .8 + hash(i * 1.7 + k) * .5);
    const a = hash(i * 5.3 + k) * TAU, rr = .25 + hash(i * 2.9 + k) * .35;
    tr.position.set(c.x + Math.cos(a) * rr, c.h, c.z + Math.sin(a) * rr); island.add(tr);
    TREES.push({ g: tr, cell: c, t0: late ? 29.75 + hash(i * 7.7 + k) * 1.9 : c.rise + .45 + hash(i + k) * .3 });
  }
});

// ════════ the tower ════════
const towerRoot = new THREE.Group(); island.add(towerRoot);   // sinks with the mud
const tower = new THREE.Group(); towerRoot.add(tower);        // leans
const TS = .8;   // tower scale
function makeLevel(i) {
  const g = new THREE.Group(); let h;
  if (i === 0) {
    h = 1.15; const core = M(new THREE.CylinderGeometry(.9, .92, h, 16), mat(PAL.marble)); core.position.y = h / 2; g.add(core);
    for (let k = 0; k < 15; k++) { const a = k / 15 * TAU; const p = M(new THREE.BoxGeometry(.09, h * .86, .07), mat(PAL.col)); p.position.set(Math.cos(a) * .92, h * .45, Math.sin(a) * .92); p.rotation.y = -a; g.add(p); }
    const door = M(new THREE.BoxGeometry(.3, .5, .1), mat('#6f6252')); door.position.set(0, .25, .9); g.add(door);
  } else if (i < 7) {
    h = .78; const core = M(new THREE.CylinderGeometry(.76, .76, h, 16), mat(i % 2 ? PAL.marble2 : PAL.marble)); core.position.y = h / 2; g.add(core);
    for (let k = 0; k < 16; k++) { const a = (k + .5 * (i % 2)) / 16 * TAU; const c = M(new THREE.CylinderGeometry(.045, .045, h - .06, 6), mat(PAL.col)); c.position.set(Math.cos(a) * .95, h / 2, Math.sin(a) * .95); g.add(c); }
  } else {
    h = .72; const core = M(new THREE.CylinderGeometry(.6, .6, h, 14), mat(PAL.marble)); core.position.y = h / 2; g.add(core);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; const c = M(new THREE.CylinderGeometry(.04, .04, h - .06, 6), mat(PAL.col)); c.position.set(Math.cos(a) * .72, h / 2, Math.sin(a) * .72); g.add(c); }
    const cap = M(new THREE.CylinderGeometry(.74, .8, .1, 14), mat(PAL.band)); cap.position.y = h + .05; g.add(cap);
    const bell = M(new THREE.ConeGeometry(.2, .26, 8), mat('#c9a35a', { roughness: .5, metalness: .3 })); bell.position.y = h * .55; g.add(bell);
  }
  const slab = M(new THREE.CylinderGeometry(i === 7 ? .8 : 1.04, i === 7 ? .8 : 1.04, .08, i === 7 ? 14 : 18), mat(PAL.band));
  slab.position.y = h + .04; g.add(slab);
  const H = h + .08; g.scale.setScalar(TS);
  return { g, h: H * TS };
}
const LEVELS = []; { let y = 0; for (let i = 0; i < 8; i++) { const L = makeLevel(i); const holder = new THREE.Group(); holder.add(L.g); tower.add(holder); LEVELS.push({ holder, g: L.g, y, h: L.h }); y += L.h; } }
towerRoot.position.y = plinthTop;

// ghost floors (the "what if" stack): translucent copies of levels 3–7
const ghost = new THREE.Group(); tower.add(ghost);
const ghostMat = new THREE.MeshStandardMaterial({ color: '#dfe9ff', flatShading: true, roughness: .9, transparent: true, opacity: .5, depthWrite: false });
const GH = []; { let y = LEVELS[3].y; for (let i = 3; i < 8; i++) { const L = makeLevel(i); L.g.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } }); const hold = new THREE.Group(); hold.add(L.g); ghost.add(hold); GH.push({ hold, y }); y += L.h; } }

// scaffolding: lashed poles + plank rings, per part so it can fall apart
const SCAF = [];
function makeScaffold(levels, tag) {
  const parts = []; const R = 1.12 * TS * 1.15, top = levels;
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + .2; const p = M(new THREE.CylinderGeometry(.03, .03, top, 5), mat(PAL.wood)); p.position.set(Math.cos(a) * R, top / 2, Math.sin(a) * R);
    tower.add(p); parts.push({ m: p, base: p.position.clone(), k, kind: 'pole', a });
  }
  for (let y = .7; y < top; y += .72) {
    for (let k = 0; k < 8; k++) {
      const a0 = k / 8 * TAU + .2, a1 = (k + 1) / 8 * TAU + .2; const x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
      const len = Math.hypot(x1 - x0, z1 - z0); const b = M(new THREE.BoxGeometry(len, .05, .16), mat(k % 2 ? PAL.wood : PAL.woodDark));
      b.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); tower.add(b);
      parts.push({ m: b, base: b.position.clone(), k: k + y * 3, kind: 'plank', a: a0 });
    }
  }
  SCAF.push({ parts, tag }); return parts;
}
const scafA = makeScaffold(LEVELS[3].y + .3, 'A');   // the first campaign: three stories
const scafB = makeScaffold(LEVELS[3].y + .3, 'B');   // the return in 1272

// builders: tiny figures in tunics
const BUILD = [];
const tunic = ['#b5533c', '#4f7fb8', '#c9a14a', '#6a8f4e', '#8e5a8a'];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group();
  const body = M(new THREE.ConeGeometry(.12, .34, 6), mat(tunic[i % 5])); body.position.y = .17; g.add(body);
  const head = M(new THREE.IcosahedronGeometry(.075, 0), mat('#f1c9a5')); head.position.y = .4; g.add(head);
  const a = i / 6 * TAU + .5, rr = 1.55 + (i % 2) * .35;
  g.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); g.rotation.y = -a + Math.PI / 2;
  island.add(g); BUILD.push({ g, a, rr, i });
}
// a marble block on a sledge near the base
const block = M(new THREE.BoxGeometry(.42, .3, .3), mat(PAL.marble)); block.position.set(1.9, .45, 1.0); island.add(block);

// pressure rings in the cutaway (weight pressing down)
const RINGS = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const r = new THREE.Mesh(new THREE.TorusGeometry(.95, .045, 4, 24), m); r.rotation.x = Math.PI / 2; r.visible = false; island.add(r); RINGS.push({ r, m });
}
const RING_T = [33.71, 34.66, 35.17, 36.0, 36.87, 37.52, 38.88];
// squeezed-out water droplets
const DROPS = [];
const dropMat = new THREE.MeshStandardMaterial({ color: '#7cc7e8', flatShading: true, roughness: .4, transparent: true, opacity: .9, emissive: '#3a90c0', emissiveIntensity: .4 });
for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(.07 + hash(i) * .05, 0), dropMat); d.visible = false; island.add(d); DROPS.push({ d, t0: 34 + hash(i * 3.3) * 5.4, a: hash(i * 9.1) * TAU, y: -.4 - hash(i * 1.3) * 1.3 }); }

// ════════ rival cities (the war) ════════
const RIV = [];
function makeCity(seed, roof, wall) {
  const g = new THREE.Group(); const tiles = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const d = hdist(q, r); if (d > 2) continue; const [x, z] = hex2w(q, r); const hh = hash(seed + q * 3.1 + r * 5.7);
    const t = hexPrism(.97, d === 2 ? .12 : .28 + hh * .05, d === 2 ? PAL.sandTop : jit(PAL.grass2, hh * .1 - .05), d === 2 ? PAL.sandSide : PAL.earth); t.position.set(x, 0, z); g.add(t); tiles.push(t);
    if (d < 2) {   // houses and towers
      const hgt = .4 + hh * .7 + (d === 0 ? .9 : 0);
      const b = M(new THREE.BoxGeometry(.55, hgt, .55), mat(wall)); b.position.set(x, .3 + hgt / 2, z); g.add(b);
      const rf = M(new THREE.ConeGeometry(.45, .4, 4), mat(roof)); rf.rotation.y = Math.PI / 4; rf.position.set(x, .3 + hgt + .2, z); g.add(rf);
    }
  }
  // town wall ring
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; const w = M(new THREE.BoxGeometry(.7, .35, .14), mat('#d8cbb2')); w.position.set(Math.cos(a) * 2.45, .3, Math.sin(a) * 2.45); w.rotation.y = -a + Math.PI / 2; g.add(w); }
  return g;
}
// banners: pole + flag
function makeBanner(col) {
  const g = new THREE.Group();
  const p = M(new THREE.CylinderGeometry(.025, .025, 1.1, 5), mat(PAL.woodDark)); p.position.y = .55; g.add(p);
  const f = M(new THREE.BoxGeometry(.5, .32, .03), mat(col, { emissive: col, emissiveIntensity: .15 })); f.position.set(.26, .92, 0); g.add(f);
  g.userData.f = f; return g;
}
// wide-shot layout, in the frame of the wide camera (az 140): depth axis away from camera, right axis
const WAZ = 140 * DEG; const DIRF = [-Math.sin(WAZ), -Math.cos(WAZ)], DIRR = [Math.cos(WAZ), -Math.sin(WAZ)];
const at = (fwd, right) => [DIRF[0] * fwd + DIRR[0] * right, DIRF[1] * fwd + DIRR[1] * right];
const CITY_DEF = [
  { p: at(30, -7), roof: '#4f7fb8', wall: '#efe4cf', flag: '#3b5fa8', seed: 11 },
  { p: at(18, 9), roof: '#3f8f86', wall: '#f1e6d6', flag: '#2f8a5a', seed: 23 },
  { p: at(-16, -8), roof: '#6a5a8e', wall: '#efe2d2', flag: '#e3b23c', seed: 37 },
];
CITY_DEF.forEach(c => { const g = makeCity(c.seed, c.roof, c.wall); g.position.set(c.p[0], 0, c.p[1]); scene.add(g); const b = makeBanner(c.flag); b.position.set(c.p[0] + .4, 1.5, c.p[1] + .3); b.scale.setScalar(1.6); scene.add(b); RIV.push({ ...c, g, b }); });
const pisaFlag = makeBanner('#c0392b'); pisaFlag.position.set(2.3, .3, -1.6); pisaFlag.scale.setScalar(1.4); island.add(pisaFlag);

// galleys
function makeGalley(sail) {
  const g = new THREE.Group();
  const hull = M(new THREE.BoxGeometry(1.7, .22, .42), mat('#8a5a3c')); hull.position.y = .08; g.add(hull);
  const bow = M(new THREE.ConeGeometry(.21, .5, 4), mat('#7d5436')); bow.rotation.z = -Math.PI / 2; bow.position.set(1.08, .08, 0); bow.scale.set(1, 1, .9); g.add(bow);
  const mast = M(new THREE.CylinderGeometry(.025, .025, 1.0, 5), mat(PAL.woodDark)); mast.position.y = .6; g.add(mast);
  const s = M(new THREE.BoxGeometry(.06, .6, .7), mat(sail)); s.position.set(.02, .7, 0); g.add(s);
  for (let k = 0; k < 6; k++) for (const side of [-1, 1]) { const o = M(new THREE.BoxGeometry(.03, .03, .4), mat('#6b4a30'), false); o.position.set(-.6 + k * .22, .02, side * .36); o.rotation.x = side * .5; g.add(o); }
  return g;
}
const GAL = [];
const PISA_P = [0, 0];
const gpaths = [
  { a: at(4, -3), b: CITY_DEF[0].p, sail: '#f4f1ea', t0: 22.0, sp: .16 }, { a: CITY_DEF[0].p, b: at(6, 2), sail: '#3b5fa8', t0: 22.3, sp: .15 },
  { a: at(-4, 3), b: CITY_DEF[1].p, sail: '#f4f1ea', t0: 22.6, sp: .17 }, { a: CITY_DEF[1].p, b: at(3, 5), sail: '#2f8a5a', t0: 22.2, sp: .15 },
  { a: at(-3, -4), b: CITY_DEF[2].p, sail: '#f4f1ea', t0: 22.9, sp: .16 }, { a: CITY_DEF[2].p, b: at(-5, -1), sail: '#e3b23c', t0: 22.5, sp: .15 },
];
gpaths.forEach((p, i) => { const g = makeGalley(p.sail); g.visible = false; scene.add(g); GAL.push({ g, ...p, i }); });
// clash flashes
const FLASH = [];
const flashMat = () => new THREE.MeshStandardMaterial({ color: '#ffb35a', emissive: '#ff8a2a', emissiveIntensity: 3, flatShading: true });
[24.19, 24.75, 25.28, 25.57, 26.0, 23.56, 23.16].forEach((t0, i) => { const m = M(new THREE.IcosahedronGeometry(.55, 0), flashMat(), false); m.visible = false; scene.add(m); FLASH.push({ m, t0, gi: i % 6 }); });

// ════════ sky keyframes [t, zenith, horizon, deep, shallow, sun, sunI, hemiSky, hemiGround, hemiI, sunEl, sunAz, night] ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GREY = ['#a9b8c8', '#e3e2dc', '#4d8f9e', '#8ccfc4', '#f1efe8', 1.9, '#e6ecf0', '#b9b2a2', 1.25, 40, 300, 0];
const DUSK = ['#6d5f9e', '#ff9a6a', '#3d6f94', '#6fb8b6', '#ff9b6a', 2.0, '#f2c8b8', '#8f6a64', .95, 12, 250, .25];
const NIGHT = ['#1c2350', '#5a4a86', '#1f3b62', '#2f6a80', '#8ea0e0', .5, '#5866a8', '#2a2a4a', .7, 25, 120, 1];
const DAWN = ['#a7b6e6', '#ffd2b0', '#3f9ab3', '#88d8cc', '#ffd9b0', 2.2, '#f3e4ea', '#c4ae9c', 1.05, 14, 70, .05];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const SOIL = ['#b3c3dc', '#f3e6da', '#3aa3b8', '#86e0d2', '#fff0e0', 2.4, '#eef3f8', '#c0b4a0', 1.25, 50, 320, 0];
const KEYS = [[0, DAY], [9.6, DAY], [10.2, GREY], [18.0, GREY], [19.8, DAY], [20.7, DAY], [21.4, DUSK], [25.8, DUSK], [27.6, NIGHT], [28.39, NIGHT],
  [28.4, DAY], [32.0, DAY], [32.8, SOIL], [40.2, SOIL], [41.4, DAWN], [44.0, DAWN], [46.0, GOLD], [52, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
const SKD = SK[0], SKN = SK.find(s => s.night === 1);
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) {
  let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++;
  const a = SK[i], b = SK[i + 1]; let o = mixSky(a, b, ss(seg(t, a.t, b.t)));
  // the abandoned century: days and nights flicker past (light is the clock)
  if (t > 28.4 && t < 32.4) {
    const k = ss(seg(t, 28.5, 28.9)) * (1 - ss(seg(t, 31.6, 32.3)));
    const ph = (t - 28.5) / .95; const n = .5 - .5 * Math.cos(ph * TAU);
    const m = mixSky(SKD, SKN, n * .85); m.az = 300 + ph * 360; m.el = lerp(45, 15, n);
    o = mixSky(o, m, k);
  }
  return o;
}

// ════════ camera ════════
let CAM = {};
function shot(t) {
  // returns { tg, az, el, fh }
  if (t < 4.5) { const u = seg(t, 0, 4.5); return { tg: [0, .9, 0], az: lerp(100, 92, u), el: 18, fh: lerp(7.4, 6.6, eio(u)), hzA: .02, hzB: .3 }; }
  if (t < 9.7) { const u = seg(t, 4.5, 9.7); return { tg: [0, lerp(.6, 1.4, ss(u)), 0], az: lerp(40, 62, u), el: lerp(34, 30, u), fh: lerp(14, 8.4, eio(seg(t, 4.5, 9.4))), hzA: .1, hzB: .5 }; }
  if (t < 18.0) { // side-on, low: the lean reads as a silhouette
    const u = seg(t, 9.7, 18); const pull = eio(seg(t, 14.8, 16.0));
    return { tg: [0, lerp(.95, 3.0, pull), 0], az: lerp(84, 92, u), el: 20, fh: lerp(lerp(6.6, 6.0, seg(t, 9.7, 14.6)), 10.5, pull), hzA: .02, hzB: .32 };
  }
  if (t < 28.4) { // zoom out: the tower among cities at war, then up to a map
    const z = eio(seg(t, 18.2, 21.6)), up = eio(seg(t, 21.6, 24.5));
    const tgw = at(6, 0);
    return { tg: [lerp(0, tgw[0], z), lerp(2.2, 0, z), lerp(0, tgw[1], z)], az: lerp(96, 140, eio(seg(t, 18.2, 22))), el: lerp(lerp(20, 30, z), 48, up), fh: lerp(9.5, 52, z) * lerp(1, .9, seg(t, 24, 28.4)), hzA: lerp(.02, .1, z), hzB: lerp(.32, .5, z) };
  }
  if (t < 40.7) {
    // locked 3/4 wide during the time-lapse, then the descent into the cutaway
    const dn = eio(seg(t, 32.1, 33.8));
    return { tg: [0, lerp(1.4, -.35, dn), 0], az: lerp(205, 214, seg(t, 28.4, 40.7)), el: lerp(30, 14, dn), fh: lerp(13.5, 10.4, dn), hzA: lerp(.1, .0, dn), hzB: lerp(.5, .3, dn) };
  }
  if (t < 44.9) { const up = eio(seg(t, 40.7, 42.0)); return { tg: [0, lerp(-.35, 1.9, up), 0], az: lerp(214, 222, seg(t, 40.7, 44.9)), el: lerp(14, 26, up), fh: lerp(10.4, 9.0, up), hzA: lerp(0, .04, up), hzB: lerp(.3, .38, up) }; }
  { // turntable as the floors land, then the final pull-back
    const u = seg(t, 44.9, DUR), p = eio(seg(t, 47.9, 50.6));
    return { tg: [0, lerp(3.2, 2.2, p), 0], az: 222 + (t - 44.9) * 11, el: lerp(24, 28, u), fh: lerp(lerp(9.5, 10.5, seg(t, 44.9, 47.9)), 15.5, p), hzA: .04, hzB: .4 };
  }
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

// ════════ world state at t ════════
const WATCH = (o, v) => { o.visible = v; };
function leanAt(t) {
  if (t < 4.5) return ss(seg(t, 1.55, 3.7)) * 7 + Math.sin(seg(t, 1.55, 2.2) * Math.PI) * .8;
  if (t < 10.4) return 0;
  return ss(seg(t, 11.0, 13.8)) * 7;
}
function sinkAt(t) {
  if (t < 4.5) return -ss(seg(t, 1.55, 3.7)) * .14;
  if (t < 10.4) return 0;
  return -ss(seg(t, 11.0, 13.8)) * .24 - ss(seg(t, 33.7, 39.7)) * .12;
}
function cutAt(t) { return ss(seg(t, 32.15, 33.3)) * (1 - ss(seg(t, 40.75, 41.7))); }
function update(t, sk) {
  const hook = t < 4.5;
  const lean = leanAt(t) * DEG, sink = sinkAt(t), cut = cutAt(t);
  // camera-side direction for the cutaway (fixed at the cutaway azimuth)
  const caz = 212 * DEG, cx = Math.sin(caz), cz = Math.cos(caz);
  const mudK = hook ? ss(seg(t, 1.5, 2.6)) : ss(seg(t, 10.1, 10.9)) * (1 - ss(seg(t, 29.8, 31.6)) * (t < 40.7 ? 1 : 1));
  const firm = ss(seg(t, 36.0, 39.8));
  const grassC = new THREE.Color(), mudC = new THREE.Color(PAL.mud);
  for (const c of CELLS) {
    let y = hook ? 0 : riseY(t, c.rise);
    const tile = c.tile;
    if (y === null) { tile.visible = false; continue; }
    tile.visible = true;
    // mud: the ring around the tower sinks with it
    const near = c.d <= 1 ? 1 : c.d === 2 ? .35 : 0;
    y += sink * near * (c.d === 0 ? 1 : .8);
    // cutaway: cells on the camera side fall away into the sea, staggered
    const side = (c.x * cx + c.z * cz);
    if (side > .4 && cut > 0) {
      const st = clamp(cut * 1.6 - (side / 7) * .6); y -= ei(st) * 7; if (st >= 1) { tile.visible = false; continue; }
    }
    tile.position.y = y;
    const cap = tile.userData.cap;
    if (c.kind === 'grass' && c.d <= 2) { grassC.copy(c.topCol).lerp(mudC, mudK * (c.d <= 1 ? .85 : .45)); cap.material.color.copy(grassC); }
    if (tile.userData.layers) {
      // compression: wet layers lose height and turn firm grey; the stack sinks to match
      let acc = 0;
      const L = tile.userData.layers;
      for (let i = L.length - 1; i >= 0; i--) {
        const l = L[i]; const shrink = l.wet ? 1 - .22 * firm * (c.d <= 1 ? 1 : .6) : 1;
        const hh = l.lh * shrink; l.L.scale.y = shrink; l.L.position.y = l.base + acc + hh / 2; acc += hh - l.lh;
        l.m.color.set(PAL.soil[i]).lerp(new THREE.Color(PAL.firm[i]), firm * (l.wet ? 1 : .5));
      }
      cap.position.y = c.h - .04 + acc; tile.userData.capDrop = acc;
    }
  }
  const centre = CELLS.find(c => c.d === 0);
  towerRoot.position.y = plinthTop + (centre.tile.position.y) + (centre.tile.userData.capDrop || 0);
  tower.rotation.set(lean, 0, 0);   // leans toward +z (south)

  // tower levels
  LEVELS.forEach((L, i) => {
    let k;
    if (hook) k = i < 3 ? { y: 0, sy: 1, sx: 1 } : null;
    else k = (cut > .99 && i >= 3) ? null : dropK(t, LAND[i]);
    if (!k) { L.holder.visible = false; return; }
    L.holder.visible = true;
    const curve = i >= 3 ? -(i - 2) * .55 * DEG : 0;   // later floors built back toward vertical: the slight curve
    L.holder.position.set(0, L.y + k.y, 0); L.holder.scale.set(k.sx, k.sy, k.sx); L.holder.rotation.x = curve * ss(seg(t, LAND[i], LAND[i] + .3));
  });

  // ghost "what if" floors
  const gOn = t > 15.0 && t < 17.9;
  ghost.visible = gOn;
  if (gOn) {
    GH.forEach((g, j) => { const tl = 15.18 + j * .2; const k = dropK(t, tl, .25, 2.2); if (!k) { g.hold.visible = false; return; } g.hold.visible = true; g.hold.position.set(0, g.y + k.y, 0); g.hold.scale.set(k.sx, k.sy, k.sx); });
    const s = t - T.snap; ghost.position.set(0, 0, 0); ghost.rotation.set(0, 0, 0);
    // extra lean as it grows
    const extra = ss(seg(t, 15.3, 16.25)) * 3 * DEG;
    if (s > 0) { const piv = LEVELS[3].y; const fall = Math.min(1.4, .6 * s * s + .25 * s); ghost.position.set(0, piv - (piv) * Math.cos(fall) - s * s * .9, piv * Math.sin(fall) * .9); ghost.rotation.x = extra + fall; }
    else ghost.rotation.x = extra;
    ghostMat.opacity = .5 * (1 - ss(seg(t, 16.9, 17.8)));
  }

  // scaffolding A: up at 9.0–9.4 (and in the hook), collapses 28.7–29.7
  for (const S of SCAF) S.parts.forEach((p, j) => {
    let s, v;
    if (S.tag === 'A') {
      if (hook) { s = 1; v = true; }
      else { const tin = 8.95 + (j % 9) * .05; s = popS(t, tin, 9, 18); v = t > tin && t < 30; }
      const col = seg(t, 28.7 + hash(j * 2.3) * .7, 29.4 + hash(j * 2.3) * .7);
      p.m.position.copy(p.base); p.m.rotation.z = 0;
      if (col > 0) { p.m.position.y = p.base.y * (1 - ei(col)) - .2 * col; p.m.rotation.z = (hash(j) - .5) * 2 * col; s *= 1 - ss(seg(col, .7, 1)); }
      p.m.visible = v && s > .01; p.m.scale.setScalar(Math.max(.001, s));
    } else {
      const tin = 41.6 + (j % 9) * .05; s = popS(t, tin, 9, 18) * (1 - ss(seg(t, 46.4 + hash(j) * .5, 46.9 + hash(j) * .5)));
      p.m.position.copy(p.base); p.m.visible = t > tin && s > .01 && !(cut > .99); p.m.scale.setScalar(Math.max(.001, s));
    }
  });

  // builders
  BUILD.forEach(b => {
    let s;
    if (hook) s = 1;
    else s = popS(t, 8.8 + b.i * .09) * (1 - ss(seg(t, 26.74 + b.i * .08, 27.2 + b.i * .08))) + (t > 40.9 ? popS(t, 40.93 + b.i * .08) : 0) * (cut > .99 ? 0 : 1);
    s = Math.min(s, 1.3);
    b.g.visible = s > .01; b.g.scale.setScalar(Math.max(.001, s));
    const work = Math.sin(t * 6 + b.i) * .04; b.g.position.y = .32 + work * (s > .9 ? 1 : 0) + (b.rr < 1.7 ? sink * .8 : sink * .3);
    if (hook && t > 1.8) b.g.rotation.y = -b.a + Math.PI / 2 + Math.sin(t * 2 + b.i) * .2;
  });
  block.visible = hook || (t > 8.8 && t < 26.8) || t > 41.0; block.position.y = .36 + (hook ? 0 : 0);

  // trees
  TREES.forEach(tr => { const s = hook ? 1 : popS(tr.g ? t : t, tr.t0, 8, 15) * (cut > 0 && (tr.cell.x * cx + tr.cell.z * cz) > .4 ? (cut > .05 ? 0 : 1) : 1); tr.g.visible = s > .01; tr.g.scale.setScalar(Math.max(.001, s)); tr.g.position.y = tr.cell.tile.position.y + tr.cell.h; });
  cath.visible = bapt.visible = hook || t > T.cons + .9;
  cath.scale.setScalar(hook ? 1 : popS(t, T.cons + .9, 8, 15) + 1e-3); bapt.scale.setScalar(hook ? 1 : popS(t, T.cons + 1.1, 8, 15) + 1e-3);
  { const cc = CELLS.find(c => c.q === -2 && c.r === -1); cath.position.y = cc.tile.position.y + .3; const bc = CELLS.find(c => c.q === -3 && c.r === 1); bapt.position.y = bc.tile.position.y + .3; }
  if ((cut > .05)) { cath.visible = cath.visible && (cath.position.x * cx + cath.position.z * cz) < .4; bapt.visible = bapt.visible && (bapt.position.x * cx + bapt.position.z * cz) < .4; }

  // pressure rings + droplets in the cutaway
  RINGS.forEach((R, i) => { R.r.visible = false; });
  if (cut > .5) {
    RING_T.forEach((t0, i) => { const R = RINGS[i % RINGS.length]; const s = t - t0; if (s < 0 || s > 1.3) return; R.r.visible = true; R.r.position.set(0, towerRoot.position.y - .1 - s * 1.9, 0); R.r.scale.setScalar(1 + s * .5); R.m.opacity = .85 * (1 - s / 1.3); });
  }
  DROPS.forEach(d => { const s = t - d.t0; const v = cut > .5 && s > 0 && s < 1.6; d.d.visible = v; if (!v) return; const r = .9 + s * 1.2; d.d.position.set(Math.cos(d.a) * r, d.y + s * .35 - s * s * .4, Math.sin(d.a) * r); d.d.scale.setScalar(1 - ss(seg(s, 1.1, 1.6)) + .001); });

  // war: banners, galleys, flashes
  const flagS = popS(t, T.war, 8, 16) * (t < 28.4 ? 1 : 1 - ss(seg(t, 28.4, 28.41)));
  RIV.forEach((c, i) => { const s = popS(t, T.war + i * .1, 8, 16); c.b.visible = s > .01; c.b.scale.setScalar(1.6 * Math.max(.001, s)); c.b.userData.f.rotation.y = Math.sin(t * 5 + i) * .25; });
  { const s = popS(t, T.war - .05, 8, 16) * (t < 26.7 ? 1 : 1 - ss(seg(t, 26.7, 27.2))); pisaFlag.visible = s > .01; pisaFlag.scale.setScalar(1.4 * Math.max(.001, s)); pisaFlag.position.y = .3 + CELLS.find(c => c.q === 2 && c.r === -1).tile.position.y; }
  GAL.forEach(g => {
    const s = t - g.t0; const v = s > 0 && t < 28.4; g.g.visible = v; if (!v) return;
    const u = .5 - .5 * Math.cos(clamp(s * g.sp) * Math.PI * 1.0);   // sail out and hold near the meeting point
    const x = lerp(g.a[0], g.b[0], u), z = lerp(g.a[1], g.b[1], u);
    const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1];
    g.g.position.set(x, -.02 + Math.sin(t * 2.2 + g.i) * .05, z); g.g.rotation.y = -Math.atan2(dz, dx); g.g.rotation.x = Math.sin(t * 1.7 + g.i) * .05;
    g.g.scale.setScalar(1.5 * Math.min(1, popS(t, g.t0, 8, 14) + .001));
  });
  FLASH.forEach(f => { const s = t - f.t0; const v = s > 0 && s < .8 && t < 28.4; f.m.visible = v; if (!v) return; const G = GAL[f.gi].g; f.m.position.set(G.position.x + .4, .9, G.position.z); const k = popS(t, f.t0, 9, 18) * (1 - ss(seg(s, .35, .8))); f.m.scale.setScalar(Math.max(.001, k * 1.3)); f.m.material.emissiveIntensity = 3 * (1 - s / .8); });

  // sea: sinks below the soil during the cutaway; shallows map
  const seaY = -cut * 3.0;
  sea.near.position.y = seaY; sea.far.position.y = seaY - .55;
  const blobs = [];
  CELLS.forEach(c => { if (c.tile.visible && c.tile.position.y > -1.5) blobs.push([c.x, c.z, 2.3, clamp(1 + c.tile.position.y / 1.5)]); });
  RIV.forEach(c => blobs.push([c.p[0], c.p[1], 5.2, 1]));
  sea.drawShallow(blobs);
}

// ════════ 2D layer: dates, counter, subtitles, title ════════
const ov = document.getElementById('ov'), g = ov.getContext('2d');
function hexIcon(x, y, s, top) {
  const P = a => [x + Math.cos(a) * s, y + Math.sin(a) * s * .58];
  const pts = [0, 1, 2, 3, 4, 5].map(i => P(i * Math.PI / 3)); const dy = s * .55;
  g.save();
  g.fillStyle = '#b88a5e'; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(pts[0][0], pts[0][1] + dy); g.lineTo(pts[1][0], pts[1][1] + dy); g.lineTo(pts[2][0], pts[2][1] + dy); g.lineTo(pts[3][0], pts[3][1] + dy); g.lineTo(...pts[3]); g.closePath(); g.fill();
  g.fillStyle = '#9a7048'; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(pts[0][0], pts[0][1] + dy); g.lineTo(pts[1][0], pts[1][1] + dy); g.lineTo(...pts[1]); g.closePath(); g.fill();
  g.fillStyle = top; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x, y); g.lineTo(...pts[3]); g.lineTo(...pts[4]); g.lineTo(...pts[5]); g.closePath(); g.fill();
  g.restore();
}
function spaced(text, x, track) { const ws = [...text].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + track * (text.length - 1); let cx = x - tot / 2; return [...text].map((ch, i) => { const p = cx; cx += ws[i] + track; return p; }); }
// tile-like type: letters rise from under a water line, overshoot and settle
function riseText(t, t0, text, y, size, track, alpha = 1, wl = true, stagger = .05) {
  g.save(); g.globalAlpha = alpha; g.font = `600 ${size}px "Josefin Sans"`; g.textBaseline = 'alphabetic';
  const pos = spaced(text, W / 2, track);
  g.save(); g.beginPath(); g.rect(0, 0, W, y + size * .16); g.clip();
  [...text].forEach((ch, i) => {
    const s = t - (t0 + i * stagger); if (s < 0) return;
    const off = s < .28 ? size * 1.3 * Math.pow(1 - s / .28, 2) : -Math.sin((s - .28) * 14) * Math.exp(-(s - .28) * 8) * size * .12;
    g.shadowColor = 'rgba(20,40,70,.4)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = '#ffffff'; g.fillText(ch, pos[i], y + off);
  });
  g.restore();
  if (wl) { const k = ss(seg(t, t0, t0 + .7)); const tw = pos.length ? (pos[pos.length - 1] - pos[0]) / 2 + size * .5 : 0; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - tw * k, y + size * .2); g.lineTo(W / 2 + tw * k, y + size * .2); g.stroke(); }
  g.restore();
}
function wrap(text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; } if (cur) lines.push(cur); return lines; }
const iconTop = t => t < 10 ? '#9bcb6e' : t < 18 ? '#8a6a4a' : t < 28.4 ? '#ff9a6a' : t < 32 ? '#9bcb6e' : t < 40.7 ? '#9b968e' : t < 44.9 ? '#ffd2b0' : '#ffd08a';
const SUB_Y = H * .815, SUB_SIZE = 58;
let TXT = [];
const yearAt = t => Math.round(lerp(1178, 1272, Math.pow(seg(t, 28.7, T.y1272), 1.15)));
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 300;
  // dates
  if (t >= 4.55 && t < 7.15) { riseText(t, 4.6, '1173', DY, 150, 10, 1 - ss(seg(t, 6.95, 7.15))); TXT.push({ id: 'date', text: '1173', x0: 300, y0: DY - 150, x1: 780, y1: DY + 20 }); }
  if (t >= 7.15 && t < 9.75) { riseText(t, 7.2, '1178', DY, 150, 10, 1 - ss(seg(t, 9.5, 9.75))); TXT.push({ id: 'date', text: '1178', x0: 300, y0: DY - 150, x1: 780, y1: DY + 20 }); }
  if (t >= 28.5 && t < 44.9) {
    const yr = String(yearAt(t)); const a = ss(seg(t, 28.5, 28.8)) * (1 - ss(seg(t, 44.6, 44.9)));
    const landed = t >= T.y1272;
    g.save(); g.globalAlpha = a; g.font = '600 150px "Josefin Sans"'; g.textBaseline = 'alphabetic';
    const pos = spaced(yr, W / 2, 10); const bump = landed ? -Math.sin((t - T.y1272) * 14) * Math.exp(-(t - T.y1272) * 7) * 22 : 0;
    g.shadowColor = 'rgba(20,40,70,.4)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.fillStyle = landed ? '#fff1c8' : '#ffffff';
    [...yr].forEach((ch, i) => g.fillText(ch, pos[i], DY + bump));
    g.restore();
    TXT.push({ id: 'counter', text: landed ? '1272' : 'year', x0: 300, y0: DY - 150, x1: 780, y1: DY + 20, pass: !landed });
  }
  // subtitles
  const v = CUES.find(c => t >= c.t0 && t < c.t1);
  if (v) {
    const al = ss(seg(t, v.t0, v.t0 + .12)) * (1 - ss(seg(t, v.t1 - .1, v.t1)));
    g.save(); g.globalAlpha = al; g.font = `600 ${SUB_SIZE}px Quicksand`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lines = wrap(v.text, 880); const lh = SUB_SIZE * 1.22; const y0 = SUB_Y - (lines.length - 1) * lh / 2;
    hexIcon(W / 2, y0 - lh * .95, 20, iconTop(t));
    g.shadowColor = 'rgba(15,25,55,.65)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6';
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  // end title
  if (t >= 46.9) {
    const a = 1;
    riseText(t, 47.0, 'THE TOWER', 250, 80, 10, a, false, .045);
    riseText(t, 47.45, 'THAT A WAR SAVED', 350, 80, 7, a, true, .04);
    TXT.push({ id: 'title', text: 'THE TOWER THAT A WAR SAVED', x0: 80, y0: 170, x1: 1000, y1: 400 });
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
  const tgv = new THREE.Vector3(...CAM.tg); const wide = CAM.fh > 20;
  sun.target.position.set(wide ? tgv.x : 0, 0, wide ? tgv.z : 0);
  sun.position.set(sun.target.position.x + Math.cos(se) * Math.sin(sa) * 70, Math.sin(se) * 70, sun.target.position.z + Math.cos(se) * Math.cos(sa) * 70);
  const ext = wide ? 40 : 11; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor);
  post.comp.stars.value = ss(seg(night, .3, 1)); post.comp.starOff.value = CAM.az / 60; post.comp.time.value = t;
  const gd = post.grade;
  gd.sat.value = lerp(1.04, 1.1, night); gd.contrast.value = lerp(.06, .12, night); gd.lift.value.setRGB(lerp(.018, .012, night), lerp(.016, .016, night), lerp(.024, .045, night));
  gd.vig.value = lerp(.14, .3, night);
  post.bloom.strength = lerp(.2, .5, night);
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg[0], CAM.tg[2]); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = night; }
  update(t, sk);
  post.composer.render();
  hud(t);
}

window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => TXT;
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 58px Quicksand');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
