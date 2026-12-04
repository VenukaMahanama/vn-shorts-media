// The Army Found by a Thirsty Village — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 33.7;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  thirsty: .32, dug: 1.67, well: 1.94, hit: 2.92, army: 4.10, in: 5.33, nineteen: 5.45, farmers: 7.13, china: 7.83, digging: 8.53, water: 9.03, xian: 9.69,
  few: 10.94, hit2: 12.36, clay: 12.54, first: 13.69, head: 14.16, arms: 15.17, legs: 15.83, villagers: 17.25, temple: 18.36,
  but: 19.49, arch: 19.77, thousands: 21.08, life: 21.95, soldiers: 23.04, buried: 24.01, two: 24.80, guard: 26.51, emperor: 27.75,
  all: 28.82, village: 30.24, needed: 30.84, water2: 31.14,
};
const S1 = 5.2, S2 = 13.5, S3 = 19.4, S4 = 28.7, TITLE = 30.85;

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
  sandTop: '#f3dfab', sandSide: '#e2c68e', grass: '#b4c96e', grass2: '#a3bf63', earth: '#c99c6e', path: '#e9d6b0',
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fb35a', '#96c26a', '#6fa352'], trunk: '#8a5a3c',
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
const glow = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, flatShading: true });

const CAZ = 35 * DEG; const FWD = [Math.sin(CAZ), Math.cos(CAZ)], RGT = [Math.cos(CAZ), -Math.sin(CAZ)];
const at = (f, r) => [FWD[0] * f + RGT[0] * r, FWD[1] * f + RGT[1] * r];
const mid = (...ps) => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];

// ════════ the island (a farming village near Xi'an) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const WL = at(1.2, .9);                                   // the well
const HSP = at(.4, 1.65);                                 // hook soldiers
const FP = [at(1.75, .4), at(.55, .3), at(1.35, -.2)];    // farmers
const LND = at(1.95, 1.95);                               // where the clay pieces land
const SHR = at(.25, 2.75);                                // shrine
const PC = at(-1.15, -.45);                               // excavation pit
const MD = at(-3.55, -1.3);                               // emperor's mound
const AP = [at(.1, -1.7), at(-1.15, 2.05)];               // archaeologists
const HOUSES = [at(2.9, -1.7), at(1.3, -3.4), at(3.4, -3.3)];
const HILLS = [[at(-4.4, 2.2), .8], [at(-3.4, -4.4), .7], [at(-5.2, .4), .65]];
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d === 5 ? 'sand' : d <= 2 ? 'meadow' : (hh > .78 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'meadow' ? BASE_H : .34 + hh * .14;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'meadow' ? jit('#c2cf7e', (hh - .5) * .06) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.in - .1 + d * .12 + hh * .2, hh });
}
// —— Mount Li hills ——
const MOUNTS = HILLS.map(([p, s], i) => {
  const g = new THREE.Group();
  const m = M(new THREE.ConeGeometry(1.3 * s, 1.7 * s, 6), mat(i % 2 ? '#7d9a6a' : '#8aa676')); m.position.y = .85 * s; g.add(m);
  g.rotation.y = i * .7; g.position.set(p[0], .35, p[1]); island.add(g);
  return { g, t0: T.in + .5 + i * .15 };
});
// —— village houses ——
const HS = HOUSES.map((p, i) => {
  const g = new THREE.Group();
  const b = M(new THREE.BoxGeometry(.8, .42, .6), mat('#efe6d6')); b.position.y = .21; g.add(b);
  const roof = M(new THREE.ConeGeometry(.66, .34, 4), mat('#6a7280')); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .78); roof.position.y = .59; g.add(roof);
  const dr = M(new THREE.BoxGeometry(.16, .24, .02), mat('#7a4a2c')); dr.position.set(0, .12, .31); g.add(dr);
  g.position.set(p[0], BASE_H, p[1]); g.rotation.y = CAZ + (i - 1) * .25; island.add(g);
  return g;
});
// —— the well ——
const well = new THREE.Group();
const waterMat = new THREE.MeshStandardMaterial({ color: '#3a2a1e', emissive: '#5ac8f0', emissiveIntensity: 0, flatShading: true });
{
  const hole = M(new THREE.CylinderGeometry(.36, .36, .03, 10), waterMat, false); hole.position.y = .015; well.add(hole);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; const s = M(new THREE.BoxGeometry(.16, .13 + hash(k) * .04, .13), mat(k % 2 ? '#a49e92' : '#8f897e')); s.position.set(Math.cos(a) * .45, .065, Math.sin(a) * .45); s.rotation.y = -a; well.add(s); }
  const dirt = M(new THREE.ConeGeometry(.3, .26, 6), mat('#a07a52')); dirt.position.set(.15, .13, -.78); well.add(dirt);
}
well.position.set(WL[0], BASE_H, WL[1]); well.rotation.y = CAZ; island.add(well);
const frame = new THREE.Group(); {
  for (const x of [-.5, .5]) { const p = M(new THREE.BoxGeometry(.06, .7, .06), mat('#8a5a3c')); p.position.set(x, .35, 0); frame.add(p); }
  const bar = M(new THREE.CylinderGeometry(.035, .035, 1.08, 6), mat('#9a6a44')); bar.rotation.z = Math.PI / 2; bar.position.y = .68; frame.add(bar);
}
frame.position.set(WL[0], BASE_H, WL[1]); frame.rotation.y = CAZ; island.add(frame);
const bucket = new THREE.Group(); {
  const b = M(new THREE.CylinderGeometry(.11, .09, .15, 8), mat('#8a5a3c')); bucket.add(b);
  const w = M(new THREE.CylinderGeometry(.095, .095, .02, 8), glow('#6fd2f5', .8), false); w.position.y = .07; bucket.add(w);
  const rope = M(new THREE.CylinderGeometry(.008, .008, 1, 4), mat('#d8c8a0'), false); rope.position.y = .5; bucket.add(rope);
}
island.add(bucket);
// —— clay ——
const CLAY = ['#b8865e', '#a87a54', '#c49a72'];
function makeSoldier(s = 1) {
  const g = new THREE.Group();
  const lg = M(new THREE.BoxGeometry(.11, .12, .07), mat('#9c7654')); lg.position.y = .06; g.add(lg);
  const robe = M(new THREE.CylinderGeometry(.08, .115, .2, 6), mat(CLAY[0])); robe.position.y = .21; g.add(robe);
  const arm = M(new THREE.BoxGeometry(.18, .11, .12), mat(CLAY[1])); arm.position.y = .31; g.add(arm);
  for (const sx of [-1, 1]) { const a = M(new THREE.BoxGeometry(.045, .16, .05), mat(CLAY[0])); a.position.set(sx * .11, .27, .01); g.add(a); }
  const hd = M(new THREE.IcosahedronGeometry(.055, 0), mat(CLAY[2])); hd.position.y = .42; g.add(hd);
  const kn = M(new THREE.BoxGeometry(.035, .04, .035), mat('#8a6446')); kn.position.set(.02, .48, -.01); g.add(kn);
  g.scale.setScalar(s); return g;
}
const SS = 1.45;
const hookSol = [-.38, 0, .38].map(dr => { const g = makeSoldier(SS); island.add(g); return { g, p: at(.4 - Math.abs(dr) * .25, 1.65 + dr) }; });
// clay shards (hook and the dig)
const shardGeo = new THREE.TetrahedronGeometry(.07, 0);
const SHARDS = [];
for (const [set, t0] of [[0, T.hit], [1, T.hit2]]) for (let k = 0; k < 5; k++) {
  const m = M(shardGeo, mat(CLAY[k % 3])); island.add(m);
  const a = CAZ + (k / 5) * TAU + hash(k + set * 9) * .6, rr = .7 + hash(k * 3 + set) * .35;
  SHARDS.push({ m, set, t0: t0 + k * .05, to: [WL[0] + Math.cos(a) * rr, WL[1] + Math.sin(a) * rr], rot: hash(k * 7) * TAU });
}
// head, arms, legs rising out of the well
const PIECES = []; {
  const pc = (geo, c, t0, f, r, ry) => { const m = M(geo, mat(c)); island.add(m); PIECES.push({ m, t0, to: at(f, r), ry }); return m; };
  const hg = new THREE.Group(); hg.add(M(new THREE.IcosahedronGeometry(.16, 0), mat(CLAY[2]))); const kn = M(new THREE.BoxGeometry(.06, .08, .06), mat('#8a6446')); kn.position.y = .13; hg.add(kn);
  island.add(hg); PIECES.push({ m: hg, t0: T.head, to: at(1.55, 2.0), ry: 0, head: true });
  const ag = new THREE.BoxGeometry(.1, .1, .4), lgG = new THREE.BoxGeometry(.13, .12, .45);
  pc(ag, CLAY[0], T.arms, 1.95, 1.72, CAZ + .1); pc(ag, CLAY[0], T.arms + .12, 1.95, 2.28, CAZ - .1);
  pc(lgG, CLAY[1], T.legs, 2.42, 1.88, CAZ); pc(lgG, CLAY[1], T.legs + .12, 2.42, 2.1, CAZ);
}
// —— farmers (built facing +z) ——
const PS = 1.65;
function makePerson(tunic, hat) {
  const g = new THREE.Group();
  const coat = M(new THREE.ConeGeometry(.13 * PS, .36 * PS, 7), mat(tunic)); coat.position.y = .18 * PS; g.add(coat);
  const legs = M(new THREE.CylinderGeometry(.06 * PS, .07 * PS, .06 * PS, 6), mat('#3a3a48')); legs.position.y = .02 * PS; g.add(legs);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#e6b98f')); hd.position.y = .43 * PS; g.add(hd);
  if (hat === 'straw') { const h = M(new THREE.ConeGeometry(.17 * PS, .09 * PS, 8), mat('#d9b860')); h.position.y = .53 * PS; g.add(h); }
  else { const h = M(new THREE.SphereGeometry(.1 * PS, 8, 4, 0, TAU, 0, Math.PI / 2), mat('#f0ead8')); h.position.y = .47 * PS; g.add(h);
    const b = M(new THREE.CylinderGeometry(.13 * PS, .13 * PS, .01 * PS, 10), mat('#f0ead8')); b.position.y = .47 * PS; g.add(b); }
  const piv = new THREE.Group(); piv.position.set(.1 * PS, .3 * PS, .04 * PS); g.add(piv);
  if (hat === 'straw') {
    const hdl = M(new THREE.CylinderGeometry(.012 * PS, .012 * PS, .4 * PS, 5), mat('#9a6a44')); hdl.position.y = -.14 * PS; piv.add(hdl);
    const bl = M(new THREE.BoxGeometry(.09 * PS, .1 * PS, .015 * PS), mat('#7a8088', { metalness: .3, roughness: .5 })); bl.position.y = -.36 * PS; piv.add(bl);
  } else { const br = M(new THREE.BoxGeometry(.03 * PS, .12 * PS, .03 * PS), mat('#c4453a')); br.position.y = -.08 * PS; piv.add(br); }
  return { g, piv };
}
const FARM = ['#5a6f8a', '#6a7a5a', '#8a5a4a'].map((c, i) => { const f = makePerson(c, 'straw'); island.add(f.g); return { ...f, p: FP[i], t0: T.farmers + i * .14 }; });
const ARCH = ['#c8b48a', '#b8a47a'].map((c, i) => { const f = makePerson(c, 'helmet'); island.add(f.g); return { ...f, p: AP[i], t0: T.arch + i * .16 }; });
// —— shrine ——
const shrine = new THREE.Group(); {
  const pl = M(new THREE.BoxGeometry(.8, .08, .65), mat('#b8b0a0')); pl.position.y = .04; shrine.add(pl);
  for (const [x, z] of [[-.28, -.2], [.28, -.2], [-.28, .2], [.28, .2]]) { const p = M(new THREE.CylinderGeometry(.03, .03, .42, 6), mat('#c4352a')); p.position.set(x, .29, z); shrine.add(p); }
  const roof = M(new THREE.ConeGeometry(.6, .32, 4), mat('#3a4656')); roof.rotation.y = Math.PI / 4; roof.position.y = .66; roof.scale.set(1, 1, .85); shrine.add(roof);
  const st = M(new THREE.IcosahedronGeometry(.09, 0), glow('#ffcf5a', .6)); st.position.y = .2; shrine.add(st);
}
shrine.position.set(SHR[0], BASE_H, SHR[1]); shrine.rotation.y = CAZ; island.add(shrine);
// —— the excavation pit (local x = r, local z = f) ——
const pit = new THREE.Group(); const SOL = [];
{
  const slab = M(new THREE.BoxGeometry(4.2, .05, 2.05), mat('#9a7656'), false); slab.position.y = .025; pit.add(slab);
  for (const [w, d, x, z] of [[4.3, .1, 0, -1.05], [4.3, .1, 0, 1.05], [.1, 2.2, -2.13, 0], [.1, 2.2, 2.13, 0]]) { const r = M(new THREE.BoxGeometry(w, .14, d), mat('#b08a62')); r.position.set(x, .07, z); pit.add(r); }
  for (const z of [-.47, .03, .53]) { const r = M(new THREE.BoxGeometry(3.95, .1, .1), mat('#a88460')); r.position.set(0, .05, z); pit.add(r); }
  const rows = [-.72, -.22, .28, .78];
  rows.forEach((z, ri) => { for (let ci = 0; ci < 8; ci++) { const x = -1.68 + ci * .48; const g = makeSoldier(SS); g.position.set(x, 0, z); pit.add(g); SOL.push({ g, ri, ci, x, z, t0: T.thousands - .2 + (3 - ri) * .1 + Math.abs(ci - 3.5) * .05 }); } });
}
pit.position.set(PC[0], BASE_H, PC[1]); pit.rotation.y = CAZ; island.add(pit);
// —— the emperor's mound ——
const mound = new THREE.Group(); const goldMat = glow('#ffcf5a', 0);
{
  [[2.5, '#86a864'], [1.8, '#91b26c'], [1.15, '#9cbc74']].forEach(([s, c], i) => { const b = M(new THREE.BoxGeometry(s, .38, s), mat(c)); b.position.y = .19 + i * .38; mound.add(b); });
  const pv = M(new THREE.BoxGeometry(.4, .22, .4), goldMat); pv.position.y = 1.25; mound.add(pv);
  const rf = M(new THREE.ConeGeometry(.38, .22, 4), mat('#c4352a')); rf.rotation.y = Math.PI / 4; rf.position.y = 1.47; mound.add(rf);
}
mound.position.set(MD[0], BASE_H, MD[1]); mound.rotation.y = CAZ; island.add(mound);
// trees
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
const pitLocal = (x, z) => { const dx = x - PC[0], dz = z - PC[1]; return [dx * RGT[0] + dz * RGT[1], dx * FWD[0] + dz * FWD[1]]; };
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'grass') return; const hh = hash(i * 3.3);
  const [pr, pf] = pitLocal(c.x, c.z);
  if (Math.abs(pr) < 2.9 && Math.abs(pf) < 1.7) return;
  if (HILLS.some(([p, s]) => Math.hypot(c.x - p[0], c.z - p[1]) < 1.3 * s + .4) || Math.hypot(c.x - MD[0], c.z - MD[1]) < 2.0) return;
  if ([WL, HSP, LND, SHR, ...FP, ...AP, ...HOUSES].some(p => Math.hypot(c.x - p[0], c.z - p[1]) < 1.5)) return;
  if (hh < .5) { const tr = makeTree(hh > .3 ? 'round' : 'pine', .8 + hash(i * 1.7) * .4); tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.in + .5 + hash(i + 5) * .9 }); }
});

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const NIGHT = ['#1c2a4a', '#41507a', '#123048', '#2a6070', '#b8c4ff', .7, '#6070b0', '#302838', .55, 34, 210, 1];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [23.9, DAY], [24.5, NIGHT], [25.2, DAY], [25.8, NIGHT], [26.4, DAY], [27.4, DAY], [28.2, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const HK = mid(WL, HSP, FP[0]);
const S3A = mid(WL, LND), S3B = mid(WL, LND, SHR);
const PM = mid(PC, MD);
function shot(t) {
  if (t < S1) { const u = seg(t, 0, S1); return { tg: [HK[0], lerp(.75, .85, u), HK[1]], az: lerp(26, 42, u), el: lerp(22, 18, u), fh: lerp(4.6, 5.2, eio(u)), hzA: .03, hzB: .3 }; }
  if (t < S2) { const u = seg(t, S1, 10.5), z = eio(seg(t, 10.5, 11.3));
    const wx = lerp(0, WL[0] * .6, eio(u)), wz = lerp(0, WL[1] * .6, eio(u));
    return { tg: [lerp(wx, WL[0], z), lerp(1.0, BASE_H + .45, z), lerp(wz, WL[1], z)], az: lerp(30, 48, eio(u)) - z * 8, el: lerp(38, 26, eio(u)) - z * 6, fh: lerp(lerp(17, 10, eio(u)), 4.2, z), hzA: .05, hzB: .4 }; }
  if (t < S3) { const p = eio(seg(t, S2, 14.3)), r = eio(seg(t, 16.9, 17.9));
    const a = [lerp(WL[0], S3A[0], p), BASE_H + .45, lerp(WL[1], S3A[1], p)];
    return { tg: [lerp(a[0], S3B[0], r), a[1] + r * .1, lerp(a[2], S3B[1], r)], az: lerp(40, 34, p) + seg(t, S2, S3) * 6, el: lerp(22, 20, p), fh: lerp(lerp(4.2, 4.6, p), 5.6, r), hzA: .03, hzB: .3 }; }
  if (t < S4) { const u = seg(t, S3, S4), z = eio(seg(t, 26.9, 28.0));
    return { tg: [lerp(PC[0], PM[0], z), BASE_H + .35 + z * .4, lerp(PC[1], PM[1], z)], az: lerp(28, 40, u), el: lerp(30, 26, u), fh: lerp(7.6, 8.8, eio(seg(t, S3, 26.5))) + z * 2.4, hzA: .04, hzB: .35 }; }
  { const u = seg(t, S4, DUR), p = eio(seg(t, S4, 32.8)); return { tg: [WL[0], lerp(BASE_H + .5, BASE_H + .75, p), WL[1]], az: lerp(30, 46, u), el: lerp(18, 26, p), fh: lerp(4.4, 7.4, p), hzA: .05, hzB: .45 }; }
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
function update(t) {
  const hook = t < S1;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 2 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(h => { const front = (h.cell.x - HK[0]) * Math.sin(34 * DEG) + (h.cell.z - HK[1]) * Math.cos(34 * DEG) > -.3; const s = hook ? (front ? 0 : 1) : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  MOUNTS.forEach(m => showS(m.g, hook ? 1 : popS(t, m.t0, 6, 12)));
  HS.forEach((g, i) => showS(g, hook ? 1 : popS(t, T.in + .8 + i * .12, 7, 14)));
  showS(well, hook ? 1 : popS(t, T.digging - .1, 7, 14));
  // hook soldiers spring up on "army"
  hookSol.forEach((h, i) => { const s = hook ? popS(t, T.army - .05 + i * .1, 8, 15) : 0; h.g.visible = s > .01; const k = Math.min(1, s);
    h.g.position.set(h.p[0], BASE_H - (1 - k) * .6 + (s > 1 ? (s - 1) * .3 : 0), h.p[1]); h.g.scale.setScalar(SS); h.g.lookAt(h.p[0] + FWD[0], h.g.position.y, h.p[1] + FWD[1]); });
  // shards
  SHARDS.forEach(s => { const live = s.set === 0 ? hook : (t > S1 && t < S3); const u = seg(t, s.t0, s.t0 + .5); s.m.visible = live && t > s.t0;
    if (s.m.visible) { const e = eo(u); s.m.position.set(lerp(WL[0], s.to[0], e), BASE_H + .05 + Math.sin(u * Math.PI) * .6, lerp(WL[1], s.to[1], e)); s.m.rotation.set(s.rot + u * 5, s.rot, u * 3); } });
  // head, arms, legs float out and land
  PIECES.forEach(p => { const u = seg(t, p.t0, p.t0 + .6); p.m.visible = t > p.t0 && t < S3;
    if (p.m.visible) { const e = eio(u); const land = p.head ? .13 : .05; const bump = u >= 1 ? Math.abs(Math.sin((t - p.t0 - .6) * 14)) * Math.exp(-(t - p.t0 - .6) * 9) * .06 : 0;
      p.m.position.set(lerp(WL[0], p.to[0], e), BASE_H + lerp(-.1, land, e) + Math.sin(e * Math.PI) * .9 + bump, lerp(WL[1], p.to[1], e)); p.m.rotation.set(0, p.ry + (1 - e) * 3, (1 - e) * 2); } });
  // farmers: the first is digging in the hook; all three drop in on "farmers", dig, then turn to the shrine and bow
  FARM.forEach((f, i) => {
    let k = hook ? (i === 0 ? { y: 0, sx: 1, sy: 1 } : null) : dropK(t, f.t0, .3, 3); f.g.visible = !!k;
    if (!k) return;
    f.g.position.set(f.p[0], BASE_H + k.y, f.p[1]); f.g.scale.set(k.sx, k.sy, k.sx);
    const turn = ss(seg(t, T.villagers - .1, T.villagers + .5));
    const look = turn > .5 ? SHR : t > T.head && t < S3 ? LND : WL;
    f.g.lookAt(look[0], f.g.position.y, look[1]);
    const bow = ss(seg(t, T.temple + .15, T.temple + .45)) * (1 - ss(seg(t, 19.0, 19.35))); f.g.rotateX(bow * .4);
    const dig = hook ? 1 : clamp(seg(t, T.digging - .2, T.digging + .1)) * (1 - seg(t, T.clay, T.clay + .3));
    f.piv.rotation.x = -(.35 + dig * (.3 + .3 * Math.sin(t * 8 + i * 2)));
  });
  // archaeologists
  ARCH.forEach(a => { const k = t > S3 - .05 && t < S4 ? dropK(t, a.t0, .3, 3) : null; a.g.visible = !!k; if (!k) return;
    a.g.position.set(a.p[0], BASE_H + k.y, a.p[1]); a.g.scale.set(k.sx, k.sy, k.sx); a.g.lookAt(PC[0], a.g.position.y, PC[1]); a.piv.rotation.x = -(.6 + .2 * Math.sin(t * 6)); });
  // shrine
  showS(shrine, t < S3 && !hook ? popS(t, T.temple - .05, 7, 14) : 0);
  // pit and its army
  { const on = t > S3 - .05 && t < S4; showS(pit, on ? popS(t, 19.55, 8, 15) : 0);
    SOL.forEach(s => { const y = riseY(t, s.t0, .4); s.g.visible = on && y !== null; if (!s.g.visible) return;
      const h = seg(t, T.guard - .05 + s.ri * .07 + s.ci * .035, T.guard + .3 + s.ri * .07 + s.ci * .035); const hop = h > 0 && h < 1 ? Math.sin(h * Math.PI) * .14 : 0;
      s.g.position.y = y * .25 + hop; }); }
  // the emperor's mound rises
  { const y = t > S3 && t < S4 ? riseY(t, T.emperor - .15, .55) : null; mound.visible = y !== null; if (y !== null) mound.position.y = BASE_H + y * .9;
    goldMat.emissiveIntensity = t > T.emperor ? (.9 + .3 * Math.sin(t * 7)) * ss(seg(t, T.emperor, T.emperor + .4)) : 0; }
  // finale: well frame, bucket of water
  { const s = t > S4 - .05 ? popS(t, T.all, 7, 14) : 0; showS(frame, s);
    const r = eio(seg(t, T.needed - .2, T.needed + .4)); bucket.visible = t > S4 && r > 0;
    bucket.position.set(WL[0], BASE_H + lerp(-.2, .3, r), WL[1]); bucket.rotation.z = Math.sin(t * 3) * .06 * r;
    waterMat.emissiveIntensity = ss(seg(t, T.water2 - .1, T.water2 + .3)) * .9; waterMat.color.set(t > T.water2 ? '#3a8ab0' : '#3a2a1e'); }
  // sea shallows
  const blobs = [];
  CELLS.forEach(c => { if (c.tile.visible) blobs.push([c.x, c.z, 2.3, clamp(1 + c.tile.position.y / 1.5)]); });
  blobs.push([0, 0, 5, 1]);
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
const iconTop = t => t < S1 ? '#b8865e' : t < S2 ? '#c2cf7e' : t < S3 ? '#c4352a' : t < S4 ? '#a87a54' : '#6fd2f5';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.nineteen, t1: 7.0, text: '1974', size: 170 },
  { t0: T.china, t1: 9.5, text: 'CHINA', size: 150 },
  { t0: T.xian, t1: 10.8, text: "XI'AN", size: 150 },
  { t0: T.clay, t1: 13.5, text: 'CLAY!', size: 150 },
  { t0: T.head, t1: 15.1, text: 'A HEAD', size: 140 },
  { t0: T.arms, t1: 15.78, text: 'ARMS', size: 150 },
  { t0: T.legs, t1: 17.0, text: 'LEGS', size: 150 },
  { t0: T.temple, t1: 19.4, text: 'TEMPLE GODS?', size: 104 },
  { t0: T.arch, t1: 21.0, text: 'ARCHAEOLOGISTS', size: 82 },
  { t0: T.thousands, t1: 21.9, text: 'THOUSANDS', size: 126 },
  { t0: T.life, t1: 23.9, text: 'LIFE-SIZE', size: 132 },
  { t0: T.two, t1: 26.4, text: '2,000+ YEARS', size: 112 },
  { t0: T.emperor - .3, t1: 28.7, text: 'FIRST EMPEROR', size: 100 },
];
let TXT = [];
function hud(t, tc) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 120, y0: y - (d.size ?? 150), x1: 960, y1: y + 20 }); }
  const v = CUES.find(c => tc >= c.t0 && tc < c.t1);
  if (v) {
    const al = ss(seg(tc, v.t0, v.t0 + .12)) * (1 - ss(seg(tc, v.t1 - .1, v.t1)));
    g.save(); g.globalAlpha = al; g.font = `600 ${SUB_SIZE}px Quicksand`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lines = wrap(v.text, 900); const lh = SUB_SIZE * 1.22; const y0 = SUB_Y - (lines.length - 1) * lh / 2;
    hexIcon(W / 2, y0 - lh * .95, 20, iconTop(t));
    g.shadowColor = 'rgba(15,20,45,.75)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6';
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  if (t >= TITLE) {
    riseText(t, TITLE, 'THE ARMY FOUND', 250, 84, 7, 1, false, .04);
    riseText(t, TITLE + .55, 'BY A THIRSTY VILLAGE', 345, 58, 5, 1, true, .035);
    TXT.push({ id: 'title', text: 'THE ARMY FOUND BY A THIRSTY VILLAGE', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
  hud(t, t);
}
window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => TXT;
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 58px Quicksand'); await document.fonts.load('700 64px "Josefin Sans"');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
