// A Pesky Weed Invented Velcro — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 35.2;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  weed: .33, stuck: .96, dog: 1.59, world: 2.61, fastener: 3.56, in: 5.05, nineteen: 5.18, swiss: 6.82, came: 7.79, walk: 8.67, alps: 9.26,
  burrs: 10.54, stuck2: 11.31, instead: 13.66, looked: 15.76, under: 16.38, microscope: 16.66, covered: 18.44, hooks: 19.56, grabbed: 20.29, loops: 21.12, fur: 21.68,
  spent: 23.32, years: 23.61, copying: 24.19, fabric: 25.48, in55: 27.02, nineteen55: 27.13, patented: 28.65, velcro: 29.21,
  hooks2: 30.60, side: 31.29, loops2: 32.01, other: 32.76,
};
const S1 = 4.9, S2 = 13.5, S3 = 22.9, S4 = 30.4, TITLE = 32.4;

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
const glow = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, flatShading: true });

const CAZ = 35 * DEG; const FWD = [Math.sin(CAZ), Math.cos(CAZ)], RGT = [Math.cos(CAZ), -Math.sin(CAZ)];
const at = (f, r) => [FWD[0] * f + RGT[0] * r, FWD[1] * f + RGT[1] * r];

// ════════ the island (Swiss Alps) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const GP = at(.5, -.55), DP = at(1.15, .45);            // George and the dog (end of walk)
const G0 = at(-1.7, 1.0), D0 = at(-1.2, 1.8);           // walk start
const BN = at(.15, -1.75);                               // workbench
const CH = at(-1.4, 3.0);                                // chalet
const HSP = at(1.1, 1.75);                               // hook-shot strips
const MTS = [[at(-3.4, -1.4), 1.5], [at(-3.6, 1.2), 1.15], [at(-2.4, -3.6), 1.0], [at(-4.3, -.1), .9]];
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d === 5 ? 'sand' : d <= 2 ? 'meadow' : (hh > .78 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'meadow' ? BASE_H : .34 + hh * .14;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'meadow' ? jit('#a8d47a', (hh - .5) * .06) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.in - .1 + d * .12 + hh * .2, hh });
}
// —— mountains with snow caps ——
const MOUNTS = MTS.map(([p, s], i) => {
  const g = new THREE.Group();
  const m = M(new THREE.ConeGeometry(1.2 * s, 2.6 * s, 6), mat(i % 2 ? '#8e9aa6' : '#9aa5ae')); m.position.y = 1.3 * s; g.add(m);
  const c = M(new THREE.ConeGeometry(.5 * s, 1.08 * s, 6), mat('#f8fbff')); c.position.y = 2.6 * s - .54 * s + .02; g.add(c);
  g.rotation.y = i * .7; g.position.set(p[0], .35, p[1]); island.add(g);
  return { g, t0: T.in + .5 + i * .15 };
});
// —— chalet ——
const chalet = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(1.1, .7, .9), mat('#e9dcc0')); b.position.y = .35; chalet.add(b);
  const wd = M(new THREE.BoxGeometry(1.12, .22, .92), mat('#9a6238')); wd.position.y = .6; chalet.add(wd);
  const roof = M(new THREE.CylinderGeometry(.01, .78, 1.3, 3), mat('#7a3e2a')); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = .98; roof.scale.set(1, 1, .62); chalet.add(roof);
  for (let k = 0; k < 2; k++) { const w = M(new THREE.BoxGeometry(.22, .2, .02), glow('#ffe6a8', .3)); w.position.set(-.25 + k * .5, .32, .46); chalet.add(w); }
}
chalet.position.set(CH[0], BASE_H, CH[1]); chalet.rotation.y = CAZ; island.add(chalet);
// —— workbench + microscope ——
const bench = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(1.7, .45, .8), mat('#8a6a4a')); b.position.y = .225; bench.add(b);
  const tp = M(new THREE.BoxGeometry(1.76, .05, .86), mat('#a8825a')); tp.position.y = .47; bench.add(tp);
}
bench.position.set(BN[0], BASE_H, BN[1]); bench.rotation.y = CAZ; island.add(bench);
const BTOP = BASE_H + .495;
const scope = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.34, .06, .26), mat('#2e3440')); b.position.y = .03; scope.add(b);
  const arm = M(new THREE.BoxGeometry(.07, .5, .09), mat('#3a4250')); arm.position.set(0, .3, -.09); arm.rotation.x = -.18; scope.add(arm);
  const st = M(new THREE.BoxGeometry(.24, .03, .2), mat('#c8ccd4')); st.position.set(0, .2, .03); scope.add(st);
  const tube = M(new THREE.CylinderGeometry(.055, .055, .34, 8), mat('#e6e8ec', { metalness: .3, roughness: .4 })); tube.position.set(0, .48, .04); tube.rotation.x = .3; scope.add(tube);
  const ep = M(new THREE.CylinderGeometry(.04, .04, .1, 8), mat('#2e3440')); ep.position.set(0, .66, -.02); ep.rotation.x = .3; scope.add(ep);
  const obj = M(new THREE.CylinderGeometry(.03, .02, .08, 6), mat('#c8783a')); obj.position.set(0, .29, .08); scope.add(obj);
}
scope.position.set(-.5, .495, 0); bench.add(scope);
// —— burrs ——
const burrBody = mat('#9a7a3a'), spikeMat = mat('#b08a44');
const hookTip = new THREE.MeshStandardMaterial({ color: '#c9a050', emissive: '#ffcf5a', emissiveIntensity: 0, flatShading: true });
function dirs(detail) { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, S = new Map(); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); S.set(v.toArray().map(a => a.toFixed(3)).join(), v); } return [...S.values()]; }
const Y = new THREE.Vector3(0, 1, 0);
function makeBurr(r, detail, hooks) {
  const g = new THREE.Group(); g.add(M(new THREE.IcosahedronGeometry(r, 0), burrBody));
  const cg = new THREE.ConeGeometry(r * .09, r * .75, 4), tg = new THREE.TorusGeometry(r * .1, r * .028, 3, 6, Math.PI * 1.2);
  for (const v of dirs(detail)) {
    const c = M(cg, spikeMat, false); c.quaternion.setFromUnitVectors(Y, v); c.position.copy(v).multiplyScalar(r * 1.15); g.add(c);
    if (hooks) { const h = M(tg, hookTip, false); h.position.copy(v).multiplyScalar(r * 1.5); h.quaternion.setFromUnitVectors(Y, v); h.rotateX(Math.PI / 2); g.add(h); }
  }
  return g;
}
// —— the dog (built facing +z) ——
const FUR = '#c98a4a';
const dog = new THREE.Group(); const dogBurrs = []; const tail = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.26, .24, .52), mat(FUR)); b.position.y = .3; dog.add(b);
  const ch = M(new THREE.BoxGeometry(.2, .16, .05), mat('#f4e6d0')); ch.position.set(0, .3, .26); dog.add(ch);
  const hd = M(new THREE.BoxGeometry(.22, .22, .22), mat(FUR)); hd.position.set(0, .47, .3); dog.add(hd);
  const sn = M(new THREE.BoxGeometry(.12, .1, .12), mat('#f4e6d0')); sn.position.set(0, .42, .45); dog.add(sn);
  const ns = M(new THREE.BoxGeometry(.05, .04, .03), mat('#2a2a2a')); ns.position.set(0, .46, .52); dog.add(ns);
  for (const sx of [-1, 1]) { const e = M(new THREE.ConeGeometry(.05, .13, 4), mat('#8a5a2c')); e.position.set(sx * .08, .62, .28); e.rotation.z = sx * -.3; dog.add(e);
    const ey = M(new THREE.BoxGeometry(.03, .03, .02), mat('#1a1a1a')); ey.position.set(sx * .06, .51, .41); dog.add(ey); }
  for (const [lx, lz] of [[-.08, .18], [.08, .18], [-.08, -.18], [.08, -.18]]) { const l = M(new THREE.BoxGeometry(.07, .2, .07), mat('#b07a3e')); l.position.set(lx, .1, lz); dog.add(l); }
  const tl = M(new THREE.CylinderGeometry(.025, .035, .22, 5), mat(FUR)); tl.position.y = .1; tail.add(tl); tail.position.set(0, .38, -.26); tail.rotation.x = -.7; dog.add(tail);
  const spots = [[0, .44, .05], [.1, .4, -.12], [-.11, .38, .15], [-.06, .43, -.2], [.13, .33, .12], [.04, .44, .2], [-.13, .32, -.05]];
  spots.forEach((p, i) => { const bb = makeBurr(.045, 0, false); bb.position.set(...p); dog.add(bb); dogBurrs.push({ g: bb, t0: T.burrs - .05 + i * .1 + (i ? 0 : -.05) }); });
}
const DS = 1.35; dog.scale.setScalar(DS); island.add(dog);
// the hook burr (big on its back in the first shot)
const hookBurr = makeBurr(.11, 0, false); island.add(hookBurr);
// —— George (built facing +z) ——
const PS = 1.9;
const george = new THREE.Group(); {
  const coat = M(new THREE.ConeGeometry(.13 * PS, .36 * PS, 7), mat('#7a5a3a')); coat.position.y = .18 * PS; george.add(coat);
  const legs = M(new THREE.CylinderGeometry(.06 * PS, .07 * PS, .06 * PS, 6), mat('#3a3a48')); legs.position.y = .02 * PS; george.add(legs);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#f1c9a5')); hd.position.y = .43 * PS; george.add(hd);
  const brim = M(new THREE.CylinderGeometry(.11 * PS, .11 * PS, .015 * PS, 8), mat('#3f5a3a')); brim.position.y = .49 * PS; george.add(brim);
  const crown = M(new THREE.CylinderGeometry(.06 * PS, .075 * PS, .07 * PS, 8), mat('#3f5a3a')); crown.position.y = .53 * PS; george.add(crown);
  const fth = M(new THREE.BoxGeometry(.01 * PS, .06 * PS, .02 * PS), mat('#c4453a')); fth.position.set(.07 * PS, .55 * PS, 0); george.add(fth);
  const sc = M(new THREE.BoxGeometry(.04 * PS, .04 * PS, .01 * PS), mat('#c4453a')); sc.position.set(0, .33 * PS, .07 * PS); george.add(sc);
}
island.add(george);
const flyBurr = makeBurr(.045 * DS, 0, false); island.add(flyBurr);
// —— hooks and loops strips ——
function makeStrip(kind) {
  const g = new THREE.Group();
  const base = M(new THREE.BoxGeometry(1.2, .05, .36), mat(kind === 'hook' ? '#2f6f62' : '#efe6d2')); g.add(base);
  const hg = new THREE.ConeGeometry(.018, .07, 4), lg = new THREE.TorusGeometry(.03, .009, 3, 8, Math.PI);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) {
    const x = -.54 + i * .083, z = -.12 + j * .08 + (i % 2) * .02;
    if (kind === 'hook') { const c = M(hg, mat('#1f4f46'), false); c.position.set(x, .06, z); g.add(c); }
    else { const l = M(lg, mat('#d0b48a'), false); l.position.set(x, .025, z); l.rotation.y = (i + j) * .9; g.add(l); }
  }
  return g;
}
const hookS = makeStrip('hook'), loopS = makeStrip('loop'); island.add(hookS, loopS);       // hook shot
const benchHook = makeStrip('hook'), benchLoop = makeStrip('loop'); island.add(benchHook, benchLoop);
const bigHook = makeStrip('hook'), bigLoop = makeStrip('loop'); island.add(bigHook, bigLoop);
// —— magnified view: giant burr over a pad of fur loops, in a lens ring ——
const GB = new THREE.Vector3(BN[0], BASE_H + 2.55, BN[1]);
const giant = makeBurr(.55, 1, true); scene.add(giant);
const pad = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(1.6, .14, 1.1), mat(FUR)); pad.add(b);
  const lg = new THREE.TorusGeometry(.09, .022, 4, 10, Math.PI);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const l = M(lg, mat(j % 2 ? '#e0a868' : '#d89a58'), false); l.position.set(-.7 + i * .2 + (j % 2) * .1, .07, -.48 + j * .24); l.rotation.y = hash(i * 7 + j) * TAU; pad.add(l); }
}
pad.position.set(GB.x, GB.y - 1.25, GB.z); pad.rotation.y = CAZ; scene.add(pad);
const lens = M(new THREE.TorusGeometry(1.3, .06, 5, 40), mat('#3a4250', { metalness: .4, roughness: .5 }), false); scene.add(lens);
// —— patent scroll ——
const scroll = new THREE.Group(); {
  const p = M(new THREE.BoxGeometry(.8, 1.05, .03), mat('#f7f0dc')); p.position.y = .55; scroll.add(p);
  for (let k = 0; k < 6; k++) { const ln = M(new THREE.BoxGeometry(k === 0 ? .5 : .58, .025, .01), mat(k === 0 ? '#3a3a48' : '#9a9080'), false); ln.position.set(0, .92 - k * .1 - (k ? .05 : 0), .02); scroll.add(ln); }
  const seal = M(new THREE.CylinderGeometry(.11, .11, .03, 10), mat('#c4352a')); seal.rotation.x = Math.PI / 2; seal.position.set(.2, .22, .03); scroll.add(seal);
  for (const y of [.02, 1.08]) { const r = M(new THREE.CylinderGeometry(.045, .045, .88, 8), mat('#e6d6b0')); r.rotation.z = Math.PI / 2; r.position.y = y; scroll.add(r); }
}
const SCP = at(.55, -2.95); scroll.position.set(SCP[0], BASE_H, SCP[1]); scroll.rotation.y = CAZ + .15; island.add(scroll);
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
  if (c.kind !== 'grass') return; const hh = hash(i * 3.3);
  if (Math.hypot(c.x - CH[0], c.z - CH[1]) < 1.4 || MTS.some(([p, s]) => Math.hypot(c.x - p[0], c.z - p[1]) < 1.3 * s + .4) || Math.hypot(c.x - SCP[0], c.z - SCP[1]) < 1.1 || [DP, HSP, GP, BN, at(2.5, 1.1), at(2.1, -.8)].some(p => Math.hypot(c.x - p[0], c.z - p[1]) < 1.9)) return;
  if (hh < .55) { const tr = makeTree(hh > .2 ? 'pine' : 'round', .8 + hash(i * 1.7) * .4); tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.in + .5 + hash(i + 5) * .9 }); }
});

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const NIGHT = ['#1c2a4a', '#41507a', '#123048', '#2a6070', '#b8c4ff', .7, '#6070b0', '#302838', .55, 34, 210, 1];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [23.5, DAY], [24.2, NIGHT], [24.9, DAY], [25.6, NIGHT], [26.4, DAY], [S4, DAY], [31.8, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const HK = [DP[0] * .62 + HSP[0] * .38, DP[1] * .62 + HSP[1] * .38];
const GD = [(GP[0] + DP[0]) / 2, (GP[1] + DP[1]) / 2];
const BG = [(BN[0] * 2 + GP[0]) / 3, (BN[1] * 2 + GP[1]) / 3];
function shot(t) {
  if (t < S1) { const u = seg(t, 0, S1); return { tg: [HK[0], lerp(.75, .85, u), HK[1]], az: lerp(26, 42, u), el: lerp(22, 18, u), fh: lerp(4.0, 4.7, eio(u)), hzA: .03, hzB: .3 }; }
  if (t < S2) { const u = seg(t, S1, 10.1), z = eio(seg(t, 10.1, 10.9));
    const wx = lerp(0, GD[0] * .7, eio(u)), wz = lerp(0, GD[1] * .7, eio(u));
    return { tg: [lerp(wx, DP[0], z), lerp(1.0, BASE_H + .55, z), lerp(wz, DP[1], z)], az: lerp(30, 50, eio(u)) - z * 8, el: lerp(38, 26, eio(u)) - z * 8, fh: lerp(lerp(17, 10, eio(u)), 3.6, z), hzA: .05, hzB: .4 }; }
  if (t < S3) { const p = eio(seg(t, 15.2, 16.2)), r = eio(seg(t, T.covered - .2, T.covered + .7));
    const a = [lerp(DP[0], BG[0], p), lerp(BASE_H + .55, BTOP + .3, p), lerp(DP[1], BG[1], p)];
    return { tg: [lerp(a[0], GB.x, r), lerp(a[1], GB.y - .45, r), lerp(a[2], GB.z, r)], az: lerp(42, 34, p) + seg(t, S2, S3) * 8, el: lerp(18, 16, p), fh: lerp(lerp(3.6, 4.2, p), 4.9, r), hzA: .03, hzB: .3 }; }
  if (t < S4) { const u = seg(t, S3, S4), z = eio(seg(t, T.patented - .4, T.patented + .4));
    const c = [lerp(BG[0], (BN[0] + SCP[0]) / 2, z), BTOP + .25, lerp(BG[1], (BN[1] + SCP[1]) / 2, z)];
    return { tg: c, az: lerp(30, 40, u), el: 26, fh: lerp(5.4, 6.6, u) + z * .6, hzA: .04, hzB: .35 }; }
  { const u = seg(t, S4, DUR), p = eio(seg(t, S4, 34.2)); return { tg: [BN[0], lerp(BTOP + 1.0, BTOP + 1.1, p), BN[1]], az: lerp(32, 46, u), el: lerp(16, 26, p), fh: lerp(4.6, 9.5, p), hzA: .05, hzB: .45 }; }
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
const V = new THREE.Vector3();
const benchPt = (x, y, z) => { bench.updateMatrixWorld(true); return bench.localToWorld(new THREE.Vector3(x, y, z)); };
function update(t) {
  const hook = t < S1;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 2 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(h => { const front = (h.cell.x - HK[0]) * Math.sin(34 * DEG) + (h.cell.z - HK[1]) * Math.cos(34 * DEG) > -.3; const s = hook ? (front ? 0 : 1) : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  MOUNTS.forEach(m => showS(m.g, hook ? 1 : popS(t, m.t0, 6, 12)));
  showS(chalet, hook ? 1 : popS(t, T.in + .9, 7, 14));
  showS(bench, hook ? 0 : popS(t, T.walk, 7, 14));
  showS(scope, popS(t, T.looked - .15, 7, 14));
  // George: drops in on "Swiss", walks with the dog on "walk", then turns to the bench
  { const k = hook ? null : dropK(t, T.swiss, .3, 3); george.visible = !!k;
    const w = eio(seg(t, T.came + .2, T.alps + 1.2)); const gx = lerp(G0[0], GP[0], w), gz = lerp(G0[1], GP[1], w);
    const bob = w > 0 && w < 1 ? Math.abs(Math.sin(t * 9)) * .05 : 0;
    if (k) { george.position.set(gx, BASE_H + k.y + bob, gz); george.scale.set(k.sx, k.sy, k.sx); }
    const turn = ss(seg(t, T.instead + .8, T.looked));
    const face = w < 1 && w > 0 ? [GP[0], GP[1]] : turn > .5 ? [BN[0], BN[1]] : [DP[0], DP[1]];
    if (t < T.came) george.lookAt(gx + FWD[0], george.position.y, gz + FWD[1]); else george.lookAt(face[0], george.position.y, face[1]); }
  // the dog: posed in the hook, trots in on "walk", sits by George
  { let dx, dz, vis = true, y = BASE_H, look;
    if (hook) { dx = DP[0]; dz = DP[1]; look = [DP[0] + RGT[0], DP[1] + RGT[1]]; }
    else { const w = eio(seg(t, T.came, T.alps + 1.0)); vis = t > T.came - .05; dx = lerp(D0[0], DP[0], w); dz = lerp(D0[1], DP[1], w); y += w > 0 && w < 1 ? Math.abs(Math.sin(t * 12)) * .06 : 0;
      const sh = popS(t, T.came - .05, 8, 15); dog.scale.setScalar(DS * Math.max(.001, sh)); look = w < 1 ? [DP[0], DP[1]] : [DP[0] + RGT[0] * .4 + FWD[0], DP[1] + RGT[1] * .4 + FWD[1]]; }
    if (hook) dog.scale.setScalar(DS);
    dog.visible = vis; dog.position.set(dx, y, dz); dog.lookAt(look[0], y, look[1]); tail.rotation.z = Math.sin(t * 14) * .5; }
  dogBurrs.forEach((b, i) => { let s = hook ? 0 : popS(t, b.t0, 9, 18); if (i === 0 && t > T.looked) s = 0; showS(b.g, s); });
  // hook-shot burr on its back
  { const s = hook ? popS(t, T.weed, 8, 16) : 0; hookBurr.visible = s > .01; dog.updateMatrixWorld(true); V.set(0, .45, -.05); dog.localToWorld(V); hookBurr.position.copy(V); hookBurr.scale.setScalar(Math.max(.001, s)); hookBurr.rotation.y = t * .5; }
  // hook-shot strips: loop strip pops on "world", hook strip slaps down on "fastener"
  { const sl = hook ? popS(t, T.world - .1, 8, 15) : 0, sh = hook ? popS(t, 3.0, 8, 15) : 0;
    showS(loopS, sl, .8); loopS.position.set(HSP[0], BASE_H + .03, HSP[1]); loopS.rotation.set(0, CAZ + .3, 0);
    showS(hookS, sh, .8); const d = eo(seg(t, T.fastener - .2, T.fastener)) ; const bump = t > T.fastener ? Math.abs(Math.sin((t - T.fastener) * 18)) * Math.exp(-(t - T.fastener) * 9) * .06 : 0;
    hookS.position.set(HSP[0], BASE_H + lerp(.6, .1, d) + bump, HSP[1]); hookS.rotation.set(Math.PI, -(CAZ + .3), 0); }
  // burr flies from the dog to the microscope stage on "looked"
  { const u = seg(t, T.looked, T.under + .1); flyBurr.visible = u > 0 && t < S3;
    if (flyBurr.visible) { dog.updateMatrixWorld(true); const a = dog.localToWorld(dogBurrs[0].g.position.clone()); const b = benchPt(-.5, .495 + .25, .03); const e = eio(u);
      flyBurr.position.set(lerp(a.x, b.x, e), lerp(a.y, b.y, e) + Math.sin(e * Math.PI) * .7, lerp(a.z, b.z, e)); flyBurr.rotation.set(t * 4, t * 3, 0); } }
  // magnified view
  { const s = t < S3 ? popS(t, T.covered, 6, 12) * (1 - ss(seg(t, S3 - .35, S3))) : 0;
    showS(lens, s); lens.position.set(GB.x, GB.y - .55, GB.z); lens.lookAt(camera.position);
    const d = eio(seg(t, T.grabbed - .05, T.grabbed + .3)); const bump = t > T.grabbed + .25 ? Math.sin((t - T.grabbed - .25) * 16) * Math.exp(-(t - T.grabbed - .25) * 8) * .05 : 0;
    showS(giant, s); giant.position.set(GB.x, GB.y - d * .62 + bump - (1 - s) * .5, GB.z); giant.rotation.set(.3, t * .35, .1);
    showS(pad, t < S3 ? popS(t, T.grabbed - .35, 7, 14) * (1 - ss(seg(t, S3 - .35, S3))) : 0); pad.position.set(GB.x, GB.y - 1.25, GB.z);
    hookTip.emissiveIntensity = t > T.hooks - .05 ? (.9 + .3 * Math.sin(t * 10)) * ss(seg(t, T.hooks - .05, T.hooks + .25)) : 0; }
  // strips on the bench: grow while he copies the trick
  { const s = popS(t, T.spent, 8, 15) * (t < S4 ? 1 : 0); const g = lerp(.18, 1, eio(seg(t, T.copying, T.fabric + .3)));
    for (const [o, dz, flip] of [[benchHook, -.19, false], [benchLoop, .19, false]]) { o.visible = s > .01; o.scale.set(Math.max(.001, s) * .55 * g, Math.max(.001, s) * .55, Math.max(.001, s) * .55);
      const p = benchPt(.3 - (1 - g) * .25, .495 + .02, dz); o.position.copy(p); o.rotation.set(0, CAZ, 0); } }
  // patent scroll drops in
  { const k = dropK(t, T.patented, .3, 4); scroll.visible = !!k && t < S4 + .1 && !hook; if (k) { scroll.position.y = BASE_H + k.y; scroll.scale.set(k.sx, k.sy, k.sx); } }
  // finale: hook strip rises on "hooks", loop strip on "loops", snap on "other"
  { const c = benchPt(.1, .495, 0);
    const sh = t > S4 - .1 ? popS(t, T.hooks2 - .1, 7, 14) : 0, sl = t > S4 - .1 ? popS(t, T.loops2 - .1, 7, 14) : 0;
    const snap = eo(seg(t, T.other - .25, T.other)); const bump = t > T.other ? Math.abs(Math.sin((t - T.other) * 18)) * Math.exp(-(t - T.other) * 8) * .1 : 0;
    showS(bigLoop, sl, 1.7); bigLoop.position.set(c.x, c.y + .9 - (1 - Math.min(sl, 1)) * .5, c.z); bigLoop.rotation.set(0, CAZ, 0);
    showS(bigHook, sh, 1.7); bigHook.position.set(c.x, c.y + lerp(1.75, .9 + .18, snap) + bump, c.z); bigHook.rotation.set(Math.PI, -CAZ, 0); }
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
const iconTop = t => t < S1 ? '#9a7a3a' : t < S2 ? '#a8d47a' : t < S3 ? '#c98a4a' : t < S4 ? '#2f6f62' : '#efe6d2';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.nineteen, t1: 6.6, text: '1941', size: 170 },
  { t0: T.swiss, t1: 8.6, text: 'SWISS ENGINEER', size: 96 },
  { t0: T.burrs, t1: 13.3, text: 'BURRS!', size: 150 },
  { t0: T.microscope, t1: 18.2, text: 'MICROSCOPE', size: 108 },
  { t0: T.hooks, t1: 21.0, text: 'TINY HOOKS', size: 120 },
  { t0: T.loops, t1: 22.7, text: 'HOOKS + LOOPS', size: 100 },
  { t0: T.years, t1: 26.8, text: 'YEARS', size: 140 },
  { t0: T.nineteen55, t1: 29.0, text: '1955', size: 170 },
  { t0: T.velcro, t1: 30.4, text: 'VELCRO', size: 160 },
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
    riseText(t, TITLE, 'A PESKY WEED', 250, 84, 7, 1, false, .04);
    riseText(t, TITLE + .55, 'INVENTED VELCRO', 350, 72, 6, 1, true, .04);
    TXT.push({ id: 'title', text: 'A PESKY WEED INVENTED VELCRO', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
