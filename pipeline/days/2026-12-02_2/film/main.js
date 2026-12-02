// The Candy Bar That Invented a Microwave — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 34.3;
// Voice retake 2026-12-02 19:10 (same voice): the shot list keeps its original word-locked times;
// WARP maps each new word onset (real time) to the original onset so every visual still lands on its word.
const WARP = [[0.0, 0.0], [0.14, 0.24], [0.21, 0.32], [0.83, 0.89], [1.33, 1.42], [1.85, 1.93], [2.14, 2.21], [2.47, 2.47], [2.66, 2.57], [3.5, 3.26], [4.73, 4.23], [5.0, 4.48], [5.57, 5.08], [6.17, 5.64], [6.66, 6.26], [7.12, 6.76], [7.88, 7.54], [8.25, 7.87], [8.82, 8.3], [8.85, 8.36], [10.0, 9.54], [10.06, 9.6], [10.48, 10.01], [11.43, 11.02], [11.52, 11.16], [12.08, 11.69], [12.19, 11.79], [12.36, 11.99], [13.14, 12.69], [13.75, 13.04], [13.89, 13.18], [15.09, 14.44], [15.44, 14.87], [15.53, 14.97], [16.34, 15.98], [16.46, 16.1], [16.87, 16.51], [17.69, 17.35], [17.97, 17.62], [18.07, 17.7], [18.39, 18.07], [18.66, 18.22], [18.79, 18.35], [19.17, 18.75], [19.56, 19.24], [19.64, 19.31], [20.21, 19.81], [20.77, 20.33], [21.33, 20.89], [21.43, 20.98], [22.49, 22.3], [22.6, 22.4], [22.96, 22.8], [23.33, 23.26], [23.8, 23.77], [24.38, 24.47], [24.69, 24.84], [25.15, 25.33], [25.6, 25.81], [25.84, 26.07], [26.27, 26.52], [26.44, 26.82], [26.73, 27.21], [27.2, 27.65], [27.77, 28.05], [28.23, 28.52], [29.3, 29.92], [29.83, 30.62], [30.05, 30.69], [30.43, 31.16], [30.64, 31.52], [30.99, 31.83], [31.09, 31.9], [31.31, 32.02], [34.3, 34.6]];
function warp(t) { let i = 0; while (i < WARP.length - 2 && t > WARP[i + 1][0]) i++; const [a0, b0] = WARP[i], [a1, b1] = WARP[i + 1]; return b0 + (b1 - b0) * clamp((t - a0) / (a1 - a0), -1, 2); }
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  melted: .32, candy: .89, bar: 1.42, microwave: 2.57, one: 4.23, raytheon: 5.08, percy: 6.26, spencer: 6.76, magnetron: 8.36, radar: 9.60, tube: 10.01,
  pocket: 11.99, turned: 12.69, goo: 13.18, instead: 14.44, grabbed: 16.10, popcorn: 16.51, held: 17.35, near: 18.07, tube2: 18.35, popped: 19.81, lab: 20.98,
  first: 22.80, microwave2: 23.26, six: 25.33, seven: 27.21, pounds: 28.52, now: 29.92, a3: 30.62, small: 30.69, one2: 31.16, kitchen: 32.02,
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
  stone: '#efe3c8', stone2: '#d9c9a6', granite: '#d8cdb8', granite2: '#c2b59c', roof: '#5f6f86', roof2: '#c4553a',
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

// ════════ the island (a 1940s radar lab) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const PP = at(.7, -.2);         // Percy
const MG = at(.35, -1.95);       // magnetron
const KP = at(.6, 1.15);        // Radarange → kitchen microwave
const LABP = at(-2.7, 1.3), RADP = at(-2.2, -3.0);
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d === 5 ? 'sand' : d <= 2 ? 'plaza' : (hh > .75 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'plaza' ? BASE_H : .32 + hh * .1;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'plaza' ? jit('#dcd6c8', (hh - .5) * .05) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.one - .1 + d * .12 + hh * .2, hh });
}
const glow = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, flatShading: true });

// —— lab building ——
const lab = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(2.2, .9, 1.4), mat('#b5654a')); b.position.y = .45; lab.add(b);
  for (let k = 0; k < 4; k++) { const r = M(new THREE.CylinderGeometry(.01, .32, 2.2, 3), mat('#8a95a8')); r.rotation.z = Math.PI / 2; r.rotation.x = Math.PI / 6; r.position.set(0, 1.0, -.52 + k * .35); r.scale.set(1, 1, .9); lab.add(r); }
  for (let k = 0; k < 4; k++) { const w = M(new THREE.BoxGeometry(.32, .3, .02), glow('#ffe6a8', .35)); w.position.set(-.75 + k * .5, .5, .71); lab.add(w); }
  const ch = M(new THREE.BoxGeometry(.2, .8, .2), mat('#8a4a38')); ch.position.set(.85, 1.2, -.4); lab.add(ch);
}
lab.position.set(LABP[0], BASE_H, LABP[1]); lab.rotation.y = CAZ; island.add(lab);
// —— radar mast + dish ——
const radar = new THREE.Group(); const dish = new THREE.Group(); {
  const m = M(new THREE.CylinderGeometry(.05, .09, 1.8, 5), mat('#6b7280')); m.position.y = .9; radar.add(m);
  const d = M(new THREE.SphereGeometry(.55, 10, 4, 0, TAU, 0, Math.PI / 2.6), mat('#d8dde4', { side: THREE.DoubleSide })); d.rotation.x = -Math.PI / 2.4; dish.add(d);
  const f = M(new THREE.CylinderGeometry(.015, .015, .5, 4), mat('#444')); f.rotation.x = Math.PI / 2; f.position.z = .3; dish.add(f);
  dish.position.y = 1.85; radar.add(dish);
}
radar.position.set(RADP[0], BASE_H, RADP[1]); island.add(radar);
// —— magnetron (bench + glowing tube) ——
const tubeGlow = glow('#ff9a4a', .4);
const mag = new THREE.Group(); {
  const bench = M(new THREE.BoxGeometry(1.0, .45, .6), mat('#7a6a58')); bench.position.y = .225; mag.add(bench);
  const box = M(new THREE.BoxGeometry(.5, .36, .44), mat('#5a6270')); box.position.y = .63; mag.add(box);
  const ring = M(new THREE.TorusGeometry(.17, .06, 5, 12), mat('#c8783a', { metalness: .4, roughness: .5 })); ring.position.set(0, .63, .23); mag.add(ring);
  const core = M(new THREE.CylinderGeometry(.09, .09, .06, 8), tubeGlow); core.rotation.x = Math.PI / 2; core.position.set(0, .63, .25); mag.add(core);
  for (let k = 0; k < 3; k++) { const fin = M(new THREE.BoxGeometry(.52, .02, .46), mat('#8a93a0')); fin.position.y = .48 + k * .1 + .03; mag.add(fin); }
  const knob = M(new THREE.CylinderGeometry(.04, .04, .05, 6), mat('#c4453a')); knob.rotation.x = Math.PI / 2; knob.position.set(.35, .3, .31); mag.add(knob);
}
mag.position.set(MG[0], BASE_H, MG[1]); mag.lookAt(PP[0], BASE_H, PP[1]); island.add(mag);
const MGTUBE = new THREE.Vector3(MG[0], BASE_H + .63, MG[1]);
// —— Percy ——
const PS = 1.9;
const percy = new THREE.Group(); {
  const coat = M(new THREE.ConeGeometry(.13 * PS, .36 * PS, 7), mat('#f4f4ee')); coat.position.y = .18 * PS; percy.add(coat);
  const legs = M(new THREE.CylinderGeometry(.06 * PS, .07 * PS, .06 * PS, 6), mat('#3a3a48')); legs.position.y = .02 * PS; percy.add(legs);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#f1c9a5')); hd.position.y = .43 * PS; percy.add(hd);
  const hair = M(new THREE.IcosahedronGeometry(.07 * PS, 0), mat('#5a5a5a')); hair.position.set(0, .48 * PS, -.02 * PS); hair.scale.set(1.1, .6, 1.1); percy.add(hair);
  const tie = M(new THREE.BoxGeometry(.03 * PS, .1 * PS, .01 * PS), mat('#3a5a9e')); tie.position.set(0, .3 * PS, .07 * PS); percy.add(tie);
}
percy.position.set(PP[0], BASE_H, PP[1]); island.add(percy);
// candy bar in his pocket
const candy = new THREE.Group(); scene.add(candy); const candyMat = mat('#6b3a22'); const goo = M(new THREE.IcosahedronGeometry(.05, 1), mat('#5a2e18', { roughness: .4 }), false); scene.add(goo); {
  const c = M(new THREE.BoxGeometry(.15, .06, .04), candyMat); candy.add(c);
  const w = M(new THREE.BoxGeometry(.08, .065, .045), mat('#d0393b')); w.position.x = .05; candy.add(w);
}
// —— popcorn bag + kernels ——
const bag = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.22, .3, .14), mat('#f4f1ea')); b.position.y = .15; bag.add(b);
  for (let k = 0; k < 3; k++) { const s = M(new THREE.BoxGeometry(.04, .305, .145), mat('#d0393b')); s.position.set(-.07 + k * .07, .15, 0); bag.add(s); }
}
island.add(bag);
const KERN = []; const kGeo = new THREE.IcosahedronGeometry(.07, 0); const kMat = mat('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: .25 });
for (let i = 0; i < 70; i++) { const k = M(kGeo, kMat, false); scene.add(k); const a = hash(i * 3.7) * TAU, sp = 1.2 + hash(i * 5.1) * 3.2; KERN.push({ k, a, sp, up: 2.5 + hash(i * 1.3) * 3.5, t0: T.popped - .08 + hash(i * 9.1) * .5, sc: .7 + hash(i) * .8 }); }
// —— waves from the tube ——
const RINGS = [];
for (let i = 0; i < 10; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffb070', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 3, 32), m); r.rotation.x = Math.PI / 2; scene.add(r); RINGS.push({ r, m, t0: T.magnetron + i * .55 }); }
// —— Radarange, kitchen counter, small microwave ——
const rr = new THREE.Group(); {
  const b = M(new THREE.BoxGeometry(.85, 1.75, .7), mat('#8fa3b4', { metalness: .3, roughness: .5 })); b.position.y = .875; rr.add(b);
  const door = M(new THREE.BoxGeometry(.5, .4, .02), glow('#ffd27a', .5)); door.position.set(-.08, 1.05, .36); rr.add(door);
  for (let k = 0; k < 6; k++) { const v = M(new THREE.BoxGeometry(.6, .025, .02), mat('#5a6270')); v.position.set(0, .2 + k * .07, .36); rr.add(v); }
  const pn = M(new THREE.BoxGeometry(.14, .4, .02), mat('#3a4250')); pn.position.set(.3, 1.05, .36); rr.add(pn);
  const top = M(new THREE.BoxGeometry(.9, .08, .75), mat('#6f8090')); top.position.y = 1.79; rr.add(top);
}
rr.position.set(KP[0], BASE_H, KP[1]); rr.rotation.y = CAZ; island.add(rr);
const counter = new THREE.Group(); {
  const c = M(new THREE.BoxGeometry(1.5, .5, .6), mat('#f0e6d4')); c.position.y = .25; counter.add(c);
  const tp = M(new THREE.BoxGeometry(1.56, .05, .66), mat('#5a8fe0')); tp.position.y = .525; counter.add(tp);
  for (let k = 0; k < 2; k++) { const d = M(new THREE.BoxGeometry(.6, .38, .02), mat('#e2d6be')); d.position.set(-.36 + k * .72, .24, .31); counter.add(d); }
}
counter.position.set(KP[0], BASE_H, KP[1]); counter.rotation.y = CAZ; island.add(counter);
const mwWin = glow('#ffd27a', .2);
function microwave() { const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(.56, .34, .38), mat('#f4f4f4')); b.position.y = .17; g.add(b); const w = M(new THREE.BoxGeometry(.34, .22, .02), mwWin); w.position.set(-.07, .17, .2); g.add(w); const p = M(new THREE.BoxGeometry(.1, .26, .02), mat('#3a3a48')); p.position.set(.2, .17, .2); g.add(p); return g; }
const mwEnd = microwave(); mwEnd.position.set(KP[0], BASE_H + .55, KP[1]); mwEnd.rotation.y = CAZ; island.add(mwEnd);
// —— hook: giant candy bar + small microwave beside it ——
const HKC = at(.4, -.75), HKM = at(.0, .95);
const bigCandy = new THREE.Group(); {
  const c = M(new THREE.BoxGeometry(1.6, .5, .6), candyMat); c.position.y = .25; bigCandy.add(c);
  for (let k = 0; k < 4; k++) { const s = M(new THREE.BoxGeometry(.3, .08, .5), mat('#7a4428')); s.position.set(-.55 + k * .37, .52, 0); bigCandy.add(s); }
  const w = M(new THREE.BoxGeometry(.75, .54, .64), mat('#d0393b')); w.position.set(.45, .25, 0); bigCandy.add(w);
  const wl = M(new THREE.BoxGeometry(.3, .545, .645), mat('#f4e0a0')); wl.position.set(.45, .25, 0); bigCandy.add(wl);
}
bigCandy.position.set(HKC[0], BASE_H, HKC[1]); bigCandy.rotation.y = CAZ - .5; island.add(bigCandy);
const puddle = M(new THREE.CylinderGeometry(1, 1, .04, 10), mat('#5a2e18', { roughness: .3 }), false); puddle.position.set(HKC[0], BASE_H + .02, HKC[1]); island.add(puddle);
const mwHook = microwave(); mwHook.scale.setScalar(2.2); mwHook.position.set(HKM[0], BASE_H, HKM[1]); mwHook.rotation.y = CAZ; island.add(mwHook);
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
  if (Math.hypot(c.x - LABP[0], c.z - LABP[1]) < 1.8 || Math.hypot(c.x - RADP[0], c.z - RADP[1]) < 1) return;
  if (hh < .5) { const tr = makeTree(hh > .3 ? 'pine' : 'round', .8 + hash(i * 1.7) * .4); tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.one + .5 + hash(i + 5) * .9 }); }
});

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [29.4, DAY], [31.0, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const PM = [(PP[0] + MG[0]) / 2, (PP[1] + MG[1]) / 2], PK = [(PP[0] + KP[0]) / 2, (PP[1] + KP[1]) / 2];
const HK = [(HKC[0] + HKM[0]) / 2, (HKC[1] + HKM[1]) / 2];
function shot(t) {
  if (t < 4.1) { const u = seg(t, 0, 4.1); return { tg: [HK[0], lerp(1.0, 1.2, u), HK[1]], az: lerp(28, 44, u), el: lerp(24, 20, u), fh: lerp(7.4, 8.2, eio(u)), hzA: .03, hzB: .3 }; }
  if (t < 11.0) { const u = seg(t, 4.1, 11.0); return { tg: [lerp(0, PM[0] * .6, eio(u)), lerp(1.0, 1.1, u), lerp(0, PM[1] * .6, eio(u))], az: lerp(30, 52, eio(u)), el: lerp(38, 28, eio(u)), fh: lerp(16, 11, eio(u)), hzA: .06, hzB: .45 }; }
  if (t < 14.4) { const u = seg(t, 11.0, 14.4); const z = eio(seg(t, 11.0, 11.8)); return { tg: [lerp(PM[0] * .6, PP[0], z), lerp(1.1, BASE_H + .62, z), lerp(PM[1] * .6, PP[1], z)], az: lerp(52, 30, z) + u * 6, el: lerp(28, 12, z), fh: lerp(11, 2.6, z), hzA: .02, hzB: .25 }; }
  if (t < 22.3) { const u = seg(t, 14.4, 22.3); const z = eio(seg(t, 14.4, 15.4)); const p = eio(seg(t, T.popped - .1, T.popped + 1.2));
    return { tg: [lerp(PP[0], PM[0], z), lerp(BASE_H + .62, 1.0, z) + p * .8, lerp(PP[1], PM[1], z)], az: lerp(36, 48, u), el: lerp(12, 20, z) + p * 10, fh: lerp(2.6, 6.5, z) + p * 7, hzA: .04, hzB: .4 }; }
  if (t < 29.9) { const u = seg(t, 22.3, 29.9); const z = eio(seg(t, 22.3, 23.2)); return { tg: [lerp(PM[0], PK[0], z), lerp(1.8, 1.25, z), lerp(PM[1], PK[1], z)], az: lerp(48, 22, z) + u * 10, el: lerp(30, 9, z), fh: lerp(14, 4.6, z), hzA: .03, hzB: .3 }; }
  { const u = seg(t, 29.9, DUR), p = eio(seg(t, 29.9, 33.0)); return { tg: [lerp(PK[0], KP[0] * .5, p), lerp(1.25, 2.4, p), lerp(PK[1], KP[1] * .5, p)], az: lerp(32, 48, u), el: lerp(9, 26, p), fh: lerp(4.6, 12, p), hzA: .05, hzB: .45 }; }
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
  const hook = t < 4.1;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 2 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  // hook: candy melts, microwave pops
  bigCandy.visible = hook; puddle.visible = hook && t > T.melted;
  if (hook) { const m = ss(seg(t, T.melted, T.bar + 1.3)); bigCandy.scale.set(1 + m * .25, 1 - m * .62 + Math.sin(t * 9) * .02 * m, 1 + m * .35); puddle.scale.set(.2 + m * 1.3, 1, .2 + m * 1.0); }
  { const s = hook ? popS(t, T.microwave, 7, 14) : 0; showS(mwHook, s, 2.2); }
  mwWin.emissiveIntensity = (t > T.microwave && hook) || t > T.small ? .9 + .2 * Math.sin(t * 6) : .2;
  // lab / radar / magnetron / Percy
  showS(lab, hook ? 0 : popS(t, T.raytheon, 7, 14));
  showS(radar, hook ? 0 : popS(t, T.radar, 7, 14)); dish.rotation.y = t * 1.2;
  showS(mag, hook ? 0 : popS(t, T.magnetron - .1, 7, 14));
  tubeGlow.emissiveIntensity = t > T.magnetron ? 1.1 + .4 * Math.sin(t * 11) : .3;
  { const k = hook ? null : dropK(t, T.percy, .3, 3); percy.visible = !!k; if (k) { percy.position.y = BASE_H + k.y; percy.scale.set(k.sx, k.sy, k.sx); } }
  percy.lookAt(MG[0], percy.position.y, MG[1]);
  percy.rotation.y += lerp(0, .9, ss(seg(t, T.first - .3, T.first + .4)));   // turns toward the Radarange
  // candy in his pocket (world space, at his chest)
  if (percy.visible && t < T.instead + .8) {
    const cx = percy.position.x + FWD[0] * .1, cz = percy.position.z + FWD[1] * .1, cy = percy.position.y + .25 * PS * percy.scale.y;
    candy.position.set(cx, cy, cz); candy.rotation.set(0, CAZ, .2);
    const m = ss(seg(t, T.turned - .2, T.goo + .3)); candy.scale.set(1.7 * (1 + m * .3), 1.7 * (1 - m * .7), 1.7 * (1 + m * .4));
    candyMat.color.set(m > .01 ? '#5a2e18' : '#6b3a22');
    goo.visible = m > .01; goo.position.set(cx + FWD[0] * .01, cy - .04 - m * .18, cz + FWD[1] * .01); goo.scale.set(1 + m * .5, 1 + m * 2.4, 1);
    candy.visible = true;
  } else { candy.visible = false; goo.visible = false; }
  // popcorn bag: appears in hand on "popcorn", held toward the tube on "held", empties on "popped"
  { const s = popS(t, T.popcorn, 8, 15) * (1 - ss(seg(t, T.popped + 1.6, T.popped + 2.0))); showS(bag, hook ? 0 : s);
    const hand = [PP[0] + (MG[0] - PP[0]) * .18, BASE_H + .38, PP[1] + (MG[1] - PP[1]) * .18 + .02];
    const near = [MG[0] + (PP[0] - MG[0]) * .42, BASE_H + .62, MG[1] + (PP[1] - MG[1]) * .42];
    const u = eio(seg(t, T.held, T.near + .3)); bag.position.set(lerp(hand[0], near[0], u), lerp(hand[1], near[1], u), lerp(hand[2], near[2], u)); bag.rotation.set(0, CAZ, Math.sin(t * 20) * .06 * ss(seg(t, T.tube2, T.popped))); }
  // kernels burst across the lab
  KERN.forEach(K => { const s = t - K.t0; if (s < 0 || hook || s > 3.2) { K.k.visible = false; return; } K.k.visible = true; const b = bag.position;
    const gy = BASE_H + .45; const fly = Math.min(s, 1.1); let y = b.y + K.up * fly - 6 * fly * fly; if (y < gy) y = gy;
    K.k.position.set(b.x + Math.cos(K.a) * K.sp * eo(seg(s, 0, 1.1)), y, b.z + Math.sin(K.a) * K.sp * eo(seg(s, 0, 1.1)));
    K.k.scale.setScalar(K.sc * (s < .12 ? s / .12 : 1) * (1 - ss(seg(s, 2.6, 3.2)))); K.k.rotation.set(s * 7, s * 5, 0); });
  // waves from the tube
  RINGS.forEach(R => { const s = t - R.t0; const life = 1.5; if (s < 0 || s > life || t > T.lab + .6 || (t > 12.2 && t < 14.4)) { R.r.visible = false; return; } R.r.visible = true; const u = s / life; R.r.position.copy(MGTUBE); R.r.scale.setScalar(.2 + eo(u) * 2.2); R.m.opacity = (1 - u) * .8; });
  // Radarange: drops in on "first", shrinks into the kitchen microwave on "now"
  { const k = dropK(t, T.first, .35, 5); const out = ss(seg(t, T.now - .1, T.now + .5)); rr.visible = !!k && out < 1 && !hook;
    if (k) { rr.position.y = BASE_H + k.y; rr.scale.set(k.sx * (1 - out), k.sy * (1 - out), k.sx * (1 - out)); } }
  showS(counter, hook ? 0 : popS(t, T.a3, 8, 15));
  { const s = hook ? 0 : popS(t, T.small - .05, 7, 14); showS(mwEnd, s); mwEnd.position.y = BASE_H + .55; }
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
const iconTop = t => t < 4.1 ? '#6b3a22' : t < 11 ? '#b5654a' : t < 14.4 ? '#6b3a22' : t < 22.3 ? '#fff6d8' : t < 29.9 ? '#8fa3b4' : '#5a8fe0';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.raytheon, t1: 6.2, text: 'RAYTHEON', size: 124 },
  { t0: T.percy, t1: 8.2, text: 'PERCY SPENCER', size: 92 },
  { t0: T.magnetron, t1: 10.9, text: 'MAGNETRON', size: 108 },
  { t0: T.goo, t1: 14.3, text: 'GOO!', size: 150 },
  { t0: T.popped, t1: 21.9, text: 'POP!', size: 170 },
  { t0: T.six, t1: 27.1, text: '6 FEET', size: 140 },
  { t0: T.seven, t1: 29.7, text: '750 LBS', size: 140 },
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
  if (t >= T.one2) {
    riseText(t, T.one2, 'THE CANDY BAR THAT', 250, 70, 6, 1, false, .04);
    riseText(t, T.one2 + .7, 'INVENTED A MICROWAVE', 345, 64, 5, 1, true, .04);
    TXT.push({ id: 'title', text: 'THE CANDY BAR THAT INVENTED A MICROWAVE', x0: 60, y0: 160, x1: 1020, y1: 390 });
  }
}

// ════════ render ════════
function render(tReal) {
  const t = warp(tReal);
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
  hud(t, tReal);
}
window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => TXT;
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 58px Quicksand'); await document.fonts.load('700 64px "Josefin Sans"');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
