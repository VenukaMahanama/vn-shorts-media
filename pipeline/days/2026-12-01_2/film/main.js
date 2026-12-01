// The Cure That Sat on a Shelf — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 52.8;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  messy: .18, lab: .61, antibiotic: 3.10, september: 4.47, y1928: 5.04, london: 6.16, fleming: 7.03, holiday: 8.78,
  stack: 9.57, dishes: 11.03, one: 12.06, fuzzy: 13.01, mould: 13.45, around: 14.60, died: 16.29, named: 17.93,
  penicillin: 18.99, published: 20.07, y1929: 20.75, purify: 22.98, sat: 25.10, shelf: 25.56, ten: 26.42,
  then: 27.77, oxford: 28.29, florey: 29.02, chain: 30.32, picked: 30.73, paper: 31.45, y1940: 32.56,
  proved: 33.65, cure: 34.53, infections: 34.97, factories: 36.63, growing: 37.33, vat: 38.09, end: 39.46, war: 39.76,
  treating: 40.55, soldiers: 41.29, y1945: 42.60, three: 44.12, nobel: 44.97, dirty: 46.62, dish: 47.02,
  dusty: 48.72, paper2: 49.19, life: 50.56,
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
  stone: '#efe3c8', stone2: '#d9c9a6', roof: '#5f6f86', roof2: '#c4553a', iron: '#8a5d3f', iron2: '#a8714a',
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fc36a', '#9ad06f', '#6fb35e'], trunk: '#8a5a3c',
};
const hex2w = (q, r) => [SQ3 * (q + r / 2), 1.5 * r];
const hdist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
function hexPrism(r, h, top, side, y0 = -2.4) {
  const g = new THREE.Group();
  const col = M(new THREE.CylinderGeometry(r * .985, r * .985, h - y0 - .05, 6), mat(side)); col.position.y = (y0 + h - .05) / 2;
  const cap = M(new THREE.CylinderGeometry(r, r, .08, 6), mat(top)); cap.position.y = h - .04;
  g.add(col, cap); return g;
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

const CAZ = 35 * DEG; const FWD = [Math.sin(CAZ), Math.cos(CAZ)], RGT = [Math.cos(CAZ), -Math.sin(CAZ)];
const at = (f, r) => [FWD[0] * f + RGT[0] * r, FWD[1] * f + RGT[1] * r];

// ════════ the island (a laboratory) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const HOSP = at(-3.4, -4.2), SHELF = at(-2.0, -3.0), OXF = at(-3.4, 4.2), FACT = at(2.8, 3.6), ARMYP = at(3.0, -3.6), POD = at(3.6, .2);
const KP = [HOSP, SHELF, OXF, FACT, ARMYP, POD];
const RISE0 = 4.5;
for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) {
  const d = hdist(q, r); if (d > 6) continue;
  if (d === 6 && hash(q * 3.1 + r * 7.7) < .35) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const nearK = KP.some(p => Math.hypot(x - p[0], z - p[1]) < 1.9);
  const kind = d === 6 ? 'sand' : d <= 1 ? 'plaza' : nearK ? 'plaza' : (hh > .74 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'plaza' ? BASE_H : .32 + hh * .1;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'plaza' ? jit(PAL.path, (hh - .5) * .04) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: RISE0 - .1 + d * .12 + hh * .2, hh });
}
const place = (o, p, y = BASE_H) => { o.position.set(p[0], y, p[1]); o.rotation.y = CAZ; island.add(o); return o; };
const glass = (c, op = .55) => mat(c, { transparent: true, opacity: op, roughness: .2, metalness: .05 });

// —— the lab bench, the dish, the stack ——
const BENCH_Y = BASE_H + .62;
const bench = new THREE.Group(); {
  const top = M(new THREE.BoxGeometry(4.0, .14, 2.4), mat('#b98a5a')); top.position.y = .55; bench.add(top);
  for (const [x, z] of [[1.85, 1.05], [-1.85, 1.05], [1.85, -1.05], [-1.85, -1.05]]) { const l = M(new THREE.BoxGeometry(.14, .5, .14), mat('#8a5a3c')); l.position.set(x, .25, z); bench.add(l); }
}
place(bench, [0, 0]);
const BL = (r, f) => at(f, r);   // bench-local → world xz
const DISHW = BL(.5, 0);
const dish = new THREE.Group(); {
  const base = M(new THREE.CylinderGeometry(1.05, 1.05, .05, 28), glass('#dff0f2', .7)); base.position.y = .025; dish.add(base);
  const rim = M(new THREE.CylinderGeometry(1.06, 1.06, .16, 28, 1, true), glass('#e8f6f8', .35), false); rim.position.y = .08; dish.add(rim);
  const agar = M(new THREE.CylinderGeometry(1.0, 1.0, .05, 28), mat('#e8cf7e')); agar.position.y = .065; dish.add(agar);
}
place(dish, DISHW, BENCH_Y);
const AGAR_Y = .09;
const MCL = [-.28, .22];   // mould centre in dish-local (x,z)
const COL = [];
for (let i = 0; i < 54; i++) {
  const a = hash(i * 9.1) * TAU, rr = .14 + Math.sqrt(hash(i * 4.7)) * .82; const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
  const dm = Math.hypot(x - MCL[0], z - MCL[1]); if (dm < .18) continue;
  const s = .045 + hash(i * 2.3) * .04; const c = M(new THREE.IcosahedronGeometry(s, 0), mat(['#f6f1d8', '#f2e6b4', '#fbf8ea'][i % 3]), false);
  c.position.set(x, AGAR_Y, z); c.scale.y = .55; dish.add(c); COL.push({ c, dm, t0: T.one + .25 + hash(i * 7.7) * .5 });
}
const KILL_R = .62;
const MOULD = []; {
  const cols = ['#6fae8a', '#8fc49a', '#4f8f74', '#eef3e4', '#5f9f80'];
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + hash(i) * .5, rr = i === 0 ? 0 : .08 + hash(i * 3.3) * .14; const s = .07 + hash(i * 5.1) * .06;
    const m = M(new THREE.IcosahedronGeometry(s, 0), mat(cols[i % 5], { emissive: '#7fe0a0', emissiveIntensity: 0 }), false); m.position.set(MCL[0] + Math.cos(a) * rr, AGAR_Y + s * .4, MCL[1] + Math.sin(a) * rr);
    dish.add(m); MOULD.push({ m, t0: T.fuzzy + i * .05 }); }
}
const haloMat = new THREE.MeshBasicMaterial({ color: '#fff8dc', transparent: true, opacity: 0, depthWrite: false });
const halo = new THREE.Mesh(new THREE.CircleGeometry(1, 32), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.set(MCL[0], AGAR_Y + .004, MCL[1]); dish.add(halo);
// the stack of old dishes
const STACK = [];
for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const b = M(new THREE.CylinderGeometry(.34, .34, .07, 16), glass('#e0f0f2', .75)); g.add(b); const a = M(new THREE.CylinderGeometry(.31, .31, .03, 16), mat(['#e8cf7e', '#d9c27a', '#e3d6a0'][i % 3])); a.position.y = .02; g.add(a);
  const p = BL(-1.35 + (hash(i) - .5) * .08, -.62 + (hash(i * 2) - .5) * .08); g.position.set(p[0], BENCH_Y + .04 + i * .075, p[1]); g.rotation.y = hash(i * 3) * .6; island.add(g); STACK.push({ g, t: T.stack + i * .22, y: g.position.y }); }
// microscope (part of the bench from the start)
const scope = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.3, .06, .36), mat('#3d4656')); b.position.y = .03; scope.add(b);
  const arm = M(new THREE.BoxGeometry(.08, .5, .08), mat('#3d4656')); arm.position.set(0, .28, -.12); scope.add(arm);
  const tube = M(new THREE.CylinderGeometry(.05, .06, .36, 8), mat('#cfd6de', { metalness: .4, roughness: .4 })); tube.position.set(0, .45, .0); tube.rotation.x = .35; scope.add(tube);
}
place(scope, BL(1.65, -.85), BENCH_Y);
// paper (the performer)
const paperMat = new THREE.MeshStandardMaterial({ color: '#f6efdc', flatShading: true, roughness: .9, emissive: '#ffe9a0', emissiveIntensity: 0 });
const paper = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.5, .07, .36), paperMat); paper.add(b);
  const band = M(new THREE.BoxGeometry(.08, .075, .37), mat('#b0413e')); band.position.x = -.17; paper.add(band);
  const lines = M(new THREE.BoxGeometry(.26, .002, .2), mat('#9a8f7a')); lines.position.set(.06, .036, 0); paper.add(lines);
}
paper.rotation.y = CAZ; island.add(paper);
// flask that fails to purify
const flask = new THREE.Group(); {
  const body = M(new THREE.ConeGeometry(.2, .32, 10), glass('#bfe8c6', .7)); body.position.y = .16; flask.add(body);
  const neck = M(new THREE.CylinderGeometry(.045, .05, .16, 8), glass('#e6f4ec', .6)); neck.position.y = .38; flask.add(neck);
  const liq = M(new THREE.ConeGeometry(.15, .16, 10), mat('#e8d27a')); liq.position.y = .08; flask.add(liq);
}
place(flask, BL(-1.35, .02), BENCH_Y);
const SMOKE = [];
for (let i = 0; i < 7; i++) { const m = M(new THREE.IcosahedronGeometry(.09, 0), mat('#b8b2a8', { transparent: true, opacity: .8 }), false); scene.add(m); SMOKE.push({ m, i }); }
const FLASKW = BL(-1.35, .02);

// —— St Mary's hospital (London) ——
const hosp = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(1.9, 1.05, 1.15), mat('#b5563f')); b.position.y = .52; hosp.add(b);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const w = M(new THREE.BoxGeometry(.22, .22, .02), mat('#f4ead8', { emissive: '#ffe6b0', emissiveIntensity: .2 }), false); w.position.set(-.66 + k * .44, .32 + r * .42, .585); hosp.add(w); }
  const roof = M(new THREE.CylinderGeometry(.55, 1.2, .4, 4), mat(PAL.roof)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .68); roof.position.y = 1.25; hosp.add(roof);
  const ch = M(new THREE.BoxGeometry(.16, .4, .16), mat('#9a4634')); ch.position.set(.6, 1.35, -.2); hosp.add(ch);
  const door = M(new THREE.BoxGeometry(.26, .36, .03), mat('#f4ead8')); door.position.set(0, .18, .59); hosp.add(door);
}
place(hosp, HOSP);
// the shelf
const shelf = new THREE.Group(); const JARS = []; {
  for (const x of [-.68, .68]) { const p = M(new THREE.BoxGeometry(.08, 1.75, .3), mat('#8a5a3c')); p.position.set(x, .87, 0); shelf.add(p); }
  for (const y of [.45, 1.0, 1.55]) { const p = M(new THREE.BoxGeometry(1.45, .06, .36), mat('#a7754b')); p.position.set(0, y, 0); shelf.add(p); }
  [[-.45, .48, '#7fb7c9'], [-.15, .48, '#c9a27f'], [.3, .48, '#9cc98a'], [-.4, 1.58, '#d9cfb6'], [.1, 1.58, '#7fb7c9'], [.45, 1.58, '#c9a27f']].forEach(([x, y, c]) => { const j = M(new THREE.CylinderGeometry(.08, .08, .22, 8), glass(c, .8)); j.position.set(x, y + .11, 0); shelf.add(j); });
}
place(shelf, SHELF);
const SHELF_SPOT = new THREE.Vector3(SHELF[0], BASE_H + 1.07, SHELF[1]);
const DUST = [];
for (let i = 0; i < 14; i++) { const m = M(new THREE.IcosahedronGeometry(.025 + hash(i) * .02, 0), mat('#cfc6b4'), false); scene.add(m); DUST.push({ m, i }); }
const COBWEB = new THREE.Mesh(new THREE.CircleGeometry(.32, 6, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, wireframe: true }));
COBWEB.position.set(.0, 0, 0); shelf.add(COBWEB); COBWEB.position.set(.64, 1.5, .16); COBWEB.rotation.set(0, 0, Math.PI);

// —— Oxford ——
const OXP = [];
{
  const stone = '#e9d8ab', stone2 = '#d6c08e';
  const dome = new THREE.Group(); { const d = M(new THREE.CylinderGeometry(.6, .66, .7, 12), mat(stone)); d.position.y = .35; dome.add(d); const d2 = M(new THREE.CylinderGeometry(.5, .55, .25, 12), mat(stone2)); d2.position.y = .82; dome.add(d2); const cap = M(new THREE.SphereGeometry(.5, 12, 6, 0, TAU, 0, Math.PI / 2), mat('#9aa7b2')); cap.position.y = .94; dome.add(cap); const lan = M(new THREE.CylinderGeometry(.07, .09, .25, 6), mat(stone)); lan.position.y = 1.5; dome.add(lan); }
  dome.position.set(OXF[0], BASE_H, OXF[1]); island.add(dome); OXP.push({ o: dome, t: T.oxford });
  for (const [f, r, k] of [[-.2, -1.25, 1], [-.3, 1.2, 2]]) {
    const tw = new THREE.Group(); const b = M(new THREE.BoxGeometry(.42, 1.35, .42), mat(stone)); b.position.y = .67; tw.add(b);
    for (const [x, z] of [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2]]) { const p = M(new THREE.ConeGeometry(.05, .3, 4), mat(stone2)); p.position.set(x, 1.5, z); tw.add(p); }
    const sp = M(new THREE.ConeGeometry(.22, .85, 4), mat(stone2)); sp.rotation.y = Math.PI / 4; sp.position.y = 1.78; tw.add(sp);
    const p = at(-3.4 + f, 4.2 + r); tw.position.set(p[0], BASE_H, p[1]); tw.rotation.y = CAZ; island.add(tw); OXP.push({ o: tw, t: T.oxford + k * .16 });
  }
}
const OXDESK = at(-2.0, 4.0);
const desk = new THREE.Group(); { const b = M(new THREE.BoxGeometry(.7, .42, .42), mat('#a7754b')); b.position.y = .21; desk.add(b); }
place(desk, OXDESK);
const OXSPOT = new THREE.Vector3(OXDESK[0], BASE_H + .46, OXDESK[1]);
function person(body, cap, s = 1) {
  const g = new THREE.Group();
  const b = M(new THREE.ConeGeometry(.11 * s, .32 * s, 6), mat(body)); b.position.y = .16 * s; g.add(b);
  const hd = M(new THREE.IcosahedronGeometry(.075 * s, 0), mat('#f1c9a5')); hd.position.y = .38 * s; g.add(hd);
  if (cap) { const c = M(new THREE.CylinderGeometry(.06 * s, .07 * s, .08 * s, 6), mat(cap)); c.position.y = .46 * s; g.add(c); }
  return g;
}
const PEOPLE = [];
const addP = (g, p, t, look) => { g.position.set(p[0], BASE_H, p[1]); g.lookAt(look[0], BASE_H, look[1]); island.add(g); PEOPLE.push({ g, t }); return g; };
addP(person('#f4f4f0', null, 1.6), at(1.65, -1.0), T.fleming, DISHW);                 // Fleming, white coat
addP(person('#f4f4f0', null, 1.45), at(-1.35, 3.55), T.florey, OXDESK);              // Florey
addP(person('#f4f4f0', null, 1.45), at(-2.0, 4.75), T.chain, OXDESK);                // Chain

// —— germs (1940) and the cure's rings ——
const GERMS = [];
for (let i = 0; i < 16; i++) {
  const a = hash(i * 5.5) * TAU, rr = 1.4 + hash(i * 2.9) * 3.4; const x = OXF[0] + Math.cos(a) * rr * .9 + 1.2, z = OXF[1] + Math.sin(a) * rr - 1.2;
  const g = new THREE.Group(); const b = M(new THREE.IcosahedronGeometry(.14, 0), mat('#d8434a', { emissive: '#ff3a3a', emissiveIntensity: .35 }), false); g.add(b);
  for (let k = 0; k < 6; k++) { const sp = M(new THREE.ConeGeometry(.035, .12, 4), mat('#b8323a'), false); const v = new THREE.Vector3(hash(k + i * 7) - .5, hash(k * 3 + i) - .5, hash(k * 5 + i * 2) - .5).normalize(); sp.position.copy(v.clone().multiplyScalar(.15)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(sp); }
  g.position.set(x, BASE_H + .5 + hash(i) * .4, z); scene.add(g);
  const dd = Math.hypot(x - OXDESK[0], z - OXDESK[1]);
  GERMS.push({ g, i, y: g.position.y, t0: T.y1940 + .1 + i * .05, dd });
}
const GMAX = Math.max(...GERMS.map(g => g.dd));
const RINGS = [];
const RING_DEF = [[T.cure - .25, OXSPOT, 5.5, '#8ff0a8'], [T.cure + .2, OXSPOT, 6, '#8ff0a8'], [T.infections + .2, OXSPOT, 6.5, '#b8ffc8'],
  [T.mould - .1, null, 1.2, '#c8ffd8'], [T.dish, null, 1.6, '#fff2b0'], [T.life, null, 2.2, '#fff2b0']];
RING_DEF.forEach(([t0, c, mx, col]) => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .04, 3, 40), m); r.rotation.x = Math.PI / 2; scene.add(r); RINGS.push({ r, m, t0, c, mx }); });

// —— factories and vats ——
const FACTS = [], VATS = [];
{
  [[-.3, -.8], [.5, .55]].forEach(([f, r], i) => { const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(1.0, .6, .75), mat('#d8c7a6')); b.position.y = .3; g.add(b);
    for (let k = 0; k < 3; k++) { const rf = M(new THREE.CylinderGeometry(.2, .2, .74, 3), mat('#7a8896')); rf.rotation.x = Math.PI / 2; rf.rotation.z = Math.PI / 2 * 0; rf.position.set(-.33 + k * .33, .66, 0); g.add(rf); }
    const ch = M(new THREE.CylinderGeometry(.07, .09, .8, 6), mat('#9a4634')); ch.position.set(.38, .8, -.2); g.add(ch);
    const p = at(2.8 + f, 3.6 + r); g.position.set(p[0], BASE_H, p[1]); g.rotation.y = CAZ; island.add(g); FACTS.push({ g, t: T.factories + i * .15 }); });
  [[.75, -.35], [.85, .2], [.2, -1.5]].forEach(([f, r], i) => { const g = new THREE.Group(); const b = M(new THREE.CylinderGeometry(.3, .3, .55, 12), mat('#b9c2c9', { metalness: .35, roughness: .45 })); b.position.y = .275; g.add(b);
    const fill = M(new THREE.CylinderGeometry(.27, .27, .5, 12), mat('#6fcf8a', { emissive: '#4fdf7a', emissiveIntensity: .35 }), false); fill.position.y = .29; g.add(fill);
    const rim = M(new THREE.TorusGeometry(.3, .025, 4, 16), mat('#8a949c')); rim.rotation.x = Math.PI / 2; rim.position.y = .55; g.add(rim);
    const p = at(2.8 + f, 3.6 + r); g.position.set(p[0], BASE_H, p[1]); island.add(g); VATS.push({ g, fill, t: T.factories + .35 + i * .12, i, p }); });
}
// —— the war: medic tents, soldiers, vials ——
const ARMY = [], SOLD = [];
{
  [[0, -.6], [-.5, .5], [.6, .4]].forEach(([f, r], i) => { const g = new THREE.Group(); const tent = M(new THREE.ConeGeometry(.42, .5, 4), mat('#eeeae0')); tent.position.y = .25; tent.rotation.y = Math.PI / 4; g.add(tent);
    const c1 = M(new THREE.BoxGeometry(.18, .05, .02), mat('#d0393b'), false), c2 = M(new THREE.BoxGeometry(.05, .18, .02), mat('#d0393b'), false); c1.position.set(0, .2, .31); c2.position.set(0, .2, .31); c1.rotation.x = c2.rotation.x = -.55; g.add(c1, c2);
    const p = at(3.0 + f, -3.6 + r); g.position.set(p[0], BASE_H, p[1]); g.rotation.y = CAZ; island.add(g); ARMY.push({ g, t: T.end + i * .1 }); });
  for (let i = 0; i < 6; i++) { const s = person('#7d7a4e', '#5d5a36', 1.15); const p = at(3.7 + (i % 3) * .35, -2.4 - (i / 3 | 0) * .55 + (i % 2) * .1 - 1.4); s.position.set(p[0], BASE_H, p[1]); s.lookAt(FACT[0], BASE_H, FACT[1]); island.add(s); SOLD.push({ g: s, t: T.war + .1 + i * .08, p }); }
}
const VIALS = [];
for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const b = M(new THREE.CylinderGeometry(.05, .05, .2, 8), mat('#bfe8c6', { emissive: '#6fff9a', emissiveIntensity: .5 }), false); g.add(b); const c = M(new THREE.CylinderGeometry(.055, .055, .05, 8), mat('#d0393b'), false); c.position.y = .12; g.add(c); scene.add(g); VIALS.push({ g, i, t0: T.treating - .2 + i * .14 }); }
// —— Nobel podium ——
const podium = new THREE.Group(); const WIN = [];
{
  [[0, .5, '#efe3c8'], [-.52, .34, '#e2d4b4'], [.52, .24, '#d9c9a6']].forEach(([x, h, c]) => { const b = M(new THREE.BoxGeometry(.5, h, .5), mat(c)); b.position.set(x, h / 2, 0); podium.add(b); });
}
place(podium, POD);
const PODW = (x, h) => { const v = new THREE.Vector3(x, h, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), CAZ); return [POD[0] + v.x, BASE_H + h, POD[1] + v.z]; };
[[0, .5, '#f4f4f0'], [-.52, .34, '#2d3a5e'], [.52, .24, '#2d3a5e']].forEach(([x, h, c], i) => { const s = person(c, null, 1.35); const p = PODW(x, h); s.position.set(p[0], p[1], p[2]); s.rotation.y = CAZ; island.add(s); WIN.push({ g: s, t: T.three + i * .12 }); });
podium.userData.pop = T.y1945;
const medal = new THREE.Group(); {
  const d = M(new THREE.CylinderGeometry(.32, .32, .06, 20), mat('#e9b949', { metalness: .6, roughness: .3, emissive: '#ffc94a', emissiveIntensity: .35 }), false); d.rotation.x = Math.PI / 2; medal.add(d);
  const f = M(new THREE.CylinderGeometry(.2, .2, .07, 20), mat('#d4a238', { metalness: .6, roughness: .3 }), false); f.rotation.x = Math.PI / 2; medal.add(f);
}
scene.add(medal);
const medalGlow = new THREE.PointLight('#ffd27a', 0, 0, 1.4); scene.add(medalGlow);

// —— London houses and trees ——
const HOUSES = [], TREES = [];
function house(s, c) { const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(.6 * s, .5 * s, .5 * s), mat(c)); b.position.y = .25 * s; g.add(b); const r = M(new THREE.CylinderGeometry(.01, .42 * s, .3 * s, 4), mat(PAL.roof)); r.rotation.y = Math.PI / 4; r.scale.z = .8; r.position.y = .65 * s; g.add(r); const ch = M(new THREE.BoxGeometry(.08 * s, .2 * s, .08 * s), mat('#9a4634')); ch.position.set(.18 * s, .7 * s, 0); g.add(ch); return g; }
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
CELLS.forEach((c, i) => {
  if (c.kind === 'sand' || c.kind === 'plaza' || c.d < 2) return;
  const hh = hash(i * 3.3);
  if (c.kind === 'grass' && hh < .5 && c.d <= 5) { const hs = house(.9 + hash(i * 2.2) * .3, ['#b5563f', '#efe0c0', '#c86a4e', '#f1e7d2'][i % 4]); hs.position.set(c.x, c.h, c.z); hs.rotation.y = CAZ + (hash(i) > .5 ? Math.PI / 2 : 0); island.add(hs); HOUSES.push({ g: hs, cell: c, t0: T.london + .3 + hash(i + 3) * .7 }); }
  else if (c.kind === 'grass') { const tr = makeTree(hh > .8 ? 'pine' : 'round', .8 + hash(i * 1.7) * .4); tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.london + .4 + hash(i + 5) * .7 }); }
});
// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const DUSK = ['#5d528e', '#ff9a6a', '#3d6f94', '#6fb8b6', '#ff9b6a', 1.8, '#f2c8b8', '#8f6a64', .95, 12, 250, .35];
const NIGHT = ['#1f2a60', '#5a4a88', '#22456e', '#3f7a96', '#b4c0f0', .8, '#7a86c0', '#3a3a5a', 1.0, 30, 120, .8];
const KEYS = [[0, DAY], [38.9, DAY], [39.7, DUSK], [41.9, DUSK], [43.0, DAY], [46.0, DAY], [47.3, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
const SKD = SK[0], SKN = KEYS.map(([t, k]) => k).includes(NIGHT) ? null : { zen: C(NIGHT[0]), hor: C(NIGHT[1]), deep: C(NIGHT[2]), shal: C(NIGHT[3]), sun: C(NIGHT[4]), sunI: NIGHT[5], hs: C(NIGHT[6]), hg: C(NIGHT[7]), hI: NIGHT[8], el: NIGHT[9], az: NIGHT[10], night: NIGHT[11] };
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
const FLK0 = 25.75, FLK1 = 27.65;   // ten years flicker by
function skyAt(t) {
  let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++;
  const a = SK[i], b = SK[i + 1]; let o = mixSky(a, b, ss(seg(t, a.t, b.t)));
  if (t > FLK0 && t < FLK1) {
    const k = ss(seg(t, FLK0, FLK0 + .25)) * (1 - ss(seg(t, FLK1 - .3, FLK1))); const ph = (t - FLK0) / .34; const n = .5 - .5 * Math.cos(ph * TAU);
    const m = mixSky(SKD, SKN, n * .8); m.az = 300 + ph * 360; m.el = lerp(45, 15, n); o = mixSky(o, m, k);
  }
  return o;
}


// ════════ camera ════════
const V3 = (p, y) => [p[0], y, p[1]];
const L3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const DSH = V3(DISHW, BENCH_Y + .1), BEN = [0, BENCH_Y, 0], BENL = V3(BL(-.6, 0), BENCH_Y);
const SHF = V3(SHELF, BASE_H + 1.0), MIDSO = V3([(SHELF[0] + OXF[0]) / 2, (SHELF[1] + OXF[1]) / 2], 1.2);
const OXC = V3([OXF[0] * .55 + 1, OXF[1] * .55 - .5], 1.0), FAC = V3(FACT, BASE_H + .6), MIDFA = V3([FACT[0] * .38 + ARMYP[0] * .62, FACT[1] * .38 + ARMYP[1] * .62], 1.0), PDC = V3(POD, BASE_H + .9);
function shot(t) {
  if (t < 4.4) { const u = seg(t, 0, 4.4); return { tg: DSH, az: lerp(22, 40, u), el: lerp(36, 42, u), fh: lerp(4.0, 5.0, eio(u)), hzA: .03, hzB: .3 }; }
  if (t < 7.0) { const u = seg(t, 4.4, 7.0); return { tg: L3([-1.2, 1.0, -.4], [-1.6, 1.2, -.3], eio(u)), az: lerp(28, 40, eio(u)), el: lerp(38, 30, eio(u)), fh: lerp(20, 15, eio(u)), hzA: .06, hzB: .45 }; }
  if (t < 12.0) { const u = seg(t, 7.0, 12.0); const z = eio(seg(t, 7.0, 8.2)); return { tg: L3([-1.6, 1.2, -.3], BEN, z), az: lerp(40, 56, eio(u)), el: lerp(30, 30, u), fh: lerp(15, 7.2, z), hzA: .03, hzB: .35 }; }
  if (t < 17.4) { const u = seg(t, 12.0, 17.4); const z = eio(seg(t, 12.0, 13.0)); return { tg: L3(BEN, DSH, z), az: lerp(56, 66, u), el: lerp(32, 46, z), fh: lerp(7.2, 3.9, z) + u * .5, hzA: .02, hzB: .3 }; }
  if (t < 22.2) { const u = seg(t, 17.4, 22.2); const z = eio(seg(t, 17.4, 18.6)); return { tg: L3(DSH, BENL, z), az: lerp(66, 48, eio(u)), el: lerp(46, 30, z), fh: lerp(4.4, 6.2, z), hzA: .03, hzB: .35 }; }
  if (t < 27.7) { const u = seg(t, 22.2, 27.7); const z = eio(seg(t, 24.2, 25.7)); return { tg: L3(BENL, SHF, z), az: lerp(48, 22, eio(u)), el: lerp(30, 20, z), fh: lerp(6.2, 6.4, z), hzA: .03, hzB: .35 }; }
  if (t < 32.4) { const u = seg(t, 27.7, 32.4); const z = eio(seg(t, 27.7, 28.9)); return { tg: L3(SHF, MIDSO, z), az: lerp(22, 36, u), el: lerp(20, 30, z), fh: lerp(6.4, 15, z), hzA: .05, hzB: .45 }; }
  if (t < 36.2) { const u = seg(t, 32.4, 36.2); const z = eio(seg(t, 32.4, 33.2)); return { tg: L3(MIDSO, OXC, z), az: lerp(36, 46, u), el: lerp(30, 36, z), fh: lerp(15, 14, z), hzA: .05, hzB: .45 }; }
  if (t < 39.0) { const u = seg(t, 36.2, 39.0); const z = eio(seg(t, 36.2, 37.0)); return { tg: L3(OXC, FAC, z), az: lerp(46, 62, u), el: lerp(36, 28, z), fh: lerp(14, 7.5, z), hzA: .03, hzB: .35 }; }
  if (t < 42.4) { const u = seg(t, 39.0, 42.4); const z = eio(seg(t, 39.0, 39.9)); return { tg: L3(FAC, MIDFA, z), az: lerp(62, 40, eio(u)), el: lerp(28, 30, z), fh: lerp(7.5, 14.5, z), hzA: .04, hzB: .4 }; }
  if (t < 46.5) { const u = seg(t, 42.4, 46.5); const z = eio(seg(t, 42.4, 43.3)); return { tg: L3(MIDFA, PDC, z), az: lerp(40, 30, u), el: lerp(30, 20, z), fh: lerp(14.5, 5.4, z), hzA: .03, hzB: .35 }; }
  { const u = seg(t, 46.5, DUR), p = eio(seg(t, 46.5, 51)); return { tg: L3(PDC, [0, 1.4, 0], p), az: lerp(30, 18, u), el: lerp(20, 32, p), fh: lerp(5.4, 21, p), hzA: .06, hzB: .5 }; }
}
let CAM = {};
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
const arc = (A, B, u, h) => { const p = A.clone().lerp(B, u); p.y += Math.sin(u * Math.PI) * h; return p; };
const P_BENCH = (() => { const p = BL(-1.35, .66); return new THREE.Vector3(p[0], BENCH_Y + .04, p[1]); })();
function paperPos(t) {
  if (t < T.sat) return P_BENCH.clone();
  if (t < T.shelf + .15) return arc(P_BENCH, SHELF_SPOT, eio(seg(t, T.sat, T.shelf + .15)), 1.2);
  if (t < T.picked) return SHELF_SPOT.clone();
  return arc(SHELF_SPOT, OXSPOT, eio(seg(t, T.picked, T.paper + .45)), 2.6);
}
const dustK = t => ss(seg(t, FLK0, FLK1 - .2)) * (1 - ss(seg(t, T.picked, T.picked + .3)));
function update(t) {
  const hook = t < 4.4;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 1 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  HOUSES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  const drop = (o, tl, base = BASE_H, hgt = 4) => { if (hook) { o.visible = true; o.position.y = base; o.scale.set(1, 1, 1); return; } const k = dropK(t, tl, .3, hgt); o.visible = !!k; if (k) { o.position.y = base + k.y; o.scale.set(k.sx, k.sy, k.sx); } };
  drop(hosp, T.london); drop(shelf, T.london + .35); drop(bench, T.london + .6); drop(scope, T.london + .75, BENCH_Y, 2);
  drop(dish, hook ? 0 : T.one - .1, BENCH_Y, 2.5); if (!dish.visible) dish.position.y = -60;
  // dish life: colonies, mould, the clear halo
  COL.forEach(c => { const born = hook ? 1 : popS(t, c.t0, 9, 16); const dieT = T.died - .25 + c.dm * 1.2; const dead = c.dm < KILL_R ? (hook ? 1 : ss(seg(t, dieT, dieT + .35))) : 0; showS(c.c, born * (1 - dead)); c.c.scale.y *= .55; });
  MOULD.forEach(m => { const s = hook ? 1 : popS(t, m.t0, 7, 12); showS(m.m, s); m.m.material.emissiveIntensity = (hook || t > T.mould) ? .25 + .15 * Math.sin(t * 3 + m.t0 * 9) : 0; });
  { const k = hook ? 1 : eo(seg(t, T.around - .1, T.died + .7)); halo.scale.setScalar(Math.max(.001, k * KILL_R)); haloMat.opacity = k * .55; halo.visible = k > .01; }
  // stack of old dishes
  STACK.forEach(s => { if (hook) { s.g.visible = true; s.g.position.y = s.y; return; } const k = dropK(t, s.t, .25, 2.2); s.g.visible = !!k; if (k) s.g.position.y = s.y + k.y; });
  // people
  PEOPLE.forEach(p => showS(p.g, popS(t, p.t, 8, 15)));
  if (hook) showS(PEOPLE[0].g, 1);
  // paper
  { const on = t > T.published - .02; const s = popS(t, T.published, 8, 15); paper.visible = on && !hook; if (paper.visible) { paper.position.copy(paperPos(t)); paper.scale.setScalar(Math.max(.001, s) * 1.25);
      const fl = (t > T.sat && t < T.shelf + .15) || (t > T.picked && t < T.paper + .45); paper.rotation.set(fl ? Math.sin(t * 9) * .25 : 0, CAZ + (fl ? t * 2 : 0), 0); }
    const dk = dustK(t); paperMat.color.set('#f6efdc').lerp(new THREE.Color('#a89d86'), dk * .7);
    paperMat.emissiveIntensity = t > T.paper2 ? .55 * Math.exp(-(t - T.paper2) * .6) + .15 : (t > T.picked && t < T.paper + 1.2 ? .35 : 0);
    COBWEB.material.opacity = dk * .8;
    DUST.forEach(d => { const k = dk; if (k < .01 && !(t > T.picked && t < T.picked + .9)) { d.m.visible = false; return; } d.m.visible = true;
      const ox = (hash(d.i) - .5) * 1.2, oz = (hash(d.i * 3) - .5) * .3;
      if (t < T.picked) { const fall = ((t * .35 + hash(d.i * 5)) % 1); d.m.position.set(SHELF_SPOT.x + ox * Math.cos(CAZ), SHELF_SPOT.y + .9 - fall * .9, SHELF_SPOT.z - ox * Math.sin(CAZ) + oz); d.m.scale.setScalar(k); }
      else { const u = seg(t, T.picked, T.picked + .9); d.m.position.set(SHELF_SPOT.x + ox * (1 + u * 2), SHELF_SPOT.y + .1 + u * .6, SHELF_SPOT.z + oz * (1 + u * 3)); d.m.scale.setScalar(1.6 * (1 - u)); } }); }
  // flask: fails to purify
  { const s = popS(t, T.purify - .05, 8, 15); const puff = ss(seg(t, 23.95, 24.25)); showS(flask, hook ? 0 : s * (1 - puff)); flask.rotation.z = t > T.purify + .2 ? Math.sin(t * 38) * .12 * ss(seg(t, T.purify + .2, 23.6)) : 0;
    SMOKE.forEach(m => { const u = seg(t, 23.95, 25.0); const on = u > 0 && u < 1; m.m.visible = on; if (on) { const a = m.i / SMOKE.length * TAU; m.m.position.set(FLASKW[0] + Math.cos(a) * u * .45, BENCH_Y + .35 + u * .9 + hash(m.i) * .2, FLASKW[1] + Math.sin(a) * u * .45); m.m.scale.setScalar(1 + u * 2.2); m.m.material.opacity = .8 * (1 - u); } }); }
  // Oxford
  OXP.forEach(o => drop(o.o, o.t)); drop(desk, T.oxford + .45);
  // germs and the green rings
  GERMS.forEach(g => { const born = popS(t, g.t0, 8, 15); const kt = T.cure - .1 + g.dd / GMAX * (T.infections + .7 - T.cure); const dead = ss(seg(t, kt, kt + .22)); const s = born * (1 - dead) * (1 + dead * .6); showS(g.g, dead > .98 ? 0 : s); g.g.position.y = g.y + Math.sin(t * 2.5 + g.i) * .08; g.g.rotation.y = t * .8 + g.i; });
  RINGS.forEach(R => { const s = t - R.t0; const life = 1.6; if (s < 0 || s > life) { R.r.visible = false; return; } R.r.visible = true; const u = s / life;
    if (R.c) R.r.position.set(R.c.x, BASE_H + .2, R.c.z); else { const p = new THREE.Vector3(MCL[0], AGAR_Y + .02, MCL[1]); dish.localToWorld(p); R.r.position.copy(p); if (R.t0 > 40) R.r.position.set(DISHW[0], BENCH_Y + .2, DISHW[1]); }
    R.r.scale.setScalar(.15 + eo(u) * R.mx); R.m.opacity = (1 - u) * .9; });
  // factories and vats
  FACTS.forEach(f => showS(f.g, popS(t, f.t, 8, 15)));
  VATS.forEach(v => { showS(v.g, popS(t, v.t, 8, 15)); const k = ss(seg(t, T.growing + v.i * .15, T.vat + .4 + v.i * .1)); v.fill.scale.y = Math.max(.02, k); v.fill.position.y = .04 + .25 * k; v.fill.visible = k > .02; });
  // war
  ARMY.forEach(a => showS(a.g, popS(t, a.t, 8, 15)));
  SOLD.forEach(s => { showS(s.g, popS(t, s.t, 8, 15)); });
  VIALS.forEach(v => { const u = seg(t, v.t0, v.t0 + 1.0); const on = t > v.t0 && u < 1; v.g.visible = on; if (!on) return; const src = VATS[v.i % 3].p, dst = SOLD[v.i].p;
    const p = arc(new THREE.Vector3(src[0], BASE_H + .7, src[1]), new THREE.Vector3(dst[0], BASE_H + .75, dst[1]), eio(u), 2.2); v.g.position.copy(p); v.g.rotation.set(u * 6, 0, u * 3); v.g.scale.setScalar(1.6 * (u > .9 ? (1 - u) * 10 : 1)); });
  // Nobel
  drop(podium, T.y1945);
  WIN.forEach(w => showS(w.g, popS(t, w.t, 8, 15)));
  { const s = popS(t, T.nobel, 6, 12); const top = PODW(0, .5); showS(medal, s, 1); medal.position.set(top[0], top[1] + 1.25 + Math.sin(t * 2) * .05, top[2]); medal.rotation.y = t * 1.6;
    medalGlow.position.set(top[0], top[1] + 1.6, top[2]); medalGlow.intensity = t > T.nobel ? 6 * Math.exp(-(t - T.nobel) * .8) + 1.5 : 0; }
  // sea shallows
  const blobs = [];
  CELLS.forEach(c => { if (c.tile.visible) blobs.push([c.x, c.z, 2.3, clamp(1 + c.tile.position.y / 1.5)]); });
  blobs.push([0, 0, 6, 1]);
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
const iconTop = t => t < 17.4 ? '#e8cf7e' : t < 27.7 ? '#f6efdc' : t < 36.2 ? '#8ff0a8' : t < 42.4 ? '#7d7a4e' : '#e9b949';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.september, t1: 6.95, text: 'SEPT', size: 80, y: 200, wl: false }, { t0: T.y1928, t1: 6.95, text: '1928' },
  { t0: T.penicillin, t1: 20.6, text: 'PENICILLIN', size: 104 },
  { t0: T.y1929, t1: 22.2, text: '1929' },
  { t0: T.oxford, t1: 32.35, text: 'OXFORD', size: 80, y: 200, wl: false }, { t0: T.florey, t1: 32.35, text: 'FLOREY & CHAIN', size: 82 },
  { t0: T.y1940, t1: 36.1, text: '1940' },
  { t0: T.factories, t1: 38.95, text: 'BY THE VAT', size: 112 },
  { t0: T.y1945, t1: 44.9, text: '1945' }, { t0: T.nobel, t1: 46.45, text: 'NOBEL PRIZE', size: 104 },
];
let TXT = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 120, y0: y - (d.size ?? 150), x1: 960, y1: y + 20 }); }
  if (t >= FLK0 - .1 && t < FLK1) {   // 1929 → 1939
    const yr = String(Math.round(lerp(1929, 1939, seg(t, FLK0 + .1, FLK1 - .3)))); const a = ss(seg(t, FLK0 - .1, FLK0 + .05)) * (1 - ss(seg(t, FLK1 - .2, FLK1)));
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
    g.shadowColor = 'rgba(10,14,32,.95)'; g.shadowBlur = 18; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6'; lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh)); g.shadowBlur = 6;
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  if (t >= T.dirty - .05) {
    riseText(t, T.dirty - .05, 'THE CURE THAT', 250, 88, 9, 1, false, .045);
    riseText(t, T.dirty + .55, 'SAT ON A SHELF', 352, 80, 8, 1, true, .045);
    TXT.push({ id: 'title', text: 'THE CURE THAT SAT ON A SHELF', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
  const ext = wide ? 32 : 14; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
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
