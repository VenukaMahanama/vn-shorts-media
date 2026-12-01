// The Tower Saved by a Radio Signal — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 59.1;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  tore: 1.63, down: 2.04, eiffel: 2.69, rose: 4.43, y1889: 5.25, nine: 5.95, fair: 6.31, fair2: 6.80,
  gustave: 7.85, permit: 8.87, twenty: 10.41, after: 11.97, city: 13.06, take: 13.58, clock: 15.07, ticking: 15.72,
  reason: 17.88, standing: 18.96, turned: 20.42, laboratory: 22.19, november: 23.96, y1898: 24.97,
  radio: 26.65, signal: 27.14, leapt: 27.75, top: 28.41, panth: 29.13, four: 30.33, eiffel2: 32.50, paid: 33.35,
  army: 33.89, research: 34.82, suddenly: 36.17, iron: 37.21, giant: 37.65, antenna: 39.24, y1910: 40.85,
  renewed: 42.59, seventy: 43.83, y1914: 45.80, caught: 47.89, enemy: 48.23, messages: 48.55, france: 49.86,
  battle: 50.68, marne: 51.19, built: 53.15, saved: 54.95, invisible: 55.98, signal2: 56.58,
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

// ════════ the island (Paris) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const PANP = at(-3.2, -6.6);     // the Panthéon: far back-left shore
const BASE_H = .4;
for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) {
  const d = hdist(q, r); if (d > 6) continue;
  if (d === 6 && hash(q * 3.1 + r * 7.7) < .35) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const nearP = Math.hypot(x - PANP[0], z - PANP[1]) < 1.6;
  const kind = d === 6 ? 'sand' : d <= 1 ? 'plaza' : nearP ? 'plaza' : (hh > .72 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'plaza' ? BASE_H : .32 + hh * .1;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'plaza' ? jit(PAL.path, (hh - .5) * .04) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.rose - .1 + d * .12 + hh * .2, hh });
}

// —— the tower: pieces with drop times ——
const tower = new THREE.Group(); tower.position.y = BASE_H; island.add(tower);
const TP = [];   // {o, t, mats}
const ironMats = [];
function ironMat(c) { const m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .75, metalness: .1, transparent: true, emissive: '#ff4a3a', emissiveIntensity: 0 }); ironMats.push(m); return m; }
const IM = ironMat(PAL.iron), IM2 = ironMat(PAL.iron2);
{
  const legs = new THREE.Group();
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const len = 1.75; const l = M(new THREE.CylinderGeometry(.13, .22, len, 4), IM);
    const bx = sx * 1.05, bz = sz * 1.05, tx = sx * .5, tz = sz * .5;
    l.position.set((bx + tx) / 2, 1.5 / 2, (bz + tz) / 2);
    l.lookAt(tx, 1.5, tz); l.rotateX(Math.PI / 2);
    legs.add(l);
    // arches between legs
  }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const b = M(new THREE.TorusGeometry(.55, .05, 3, 8, Math.PI), IM2); b.position.set(Math.sin(a) * .85, .45, Math.cos(a) * .85); b.rotation.y = a + Math.PI / 2; legs.add(b); }
  TP.push({ o: legs, t: T.rose });
  const p1 = new THREE.Group(); { const s = M(new THREE.BoxGeometry(1.4, .16, 1.4), IM2); s.position.y = 1.55; p1.add(s); } TP.push({ o: p1, t: T.y1889 });
  const s2 = new THREE.Group(); { const f = M(new THREE.CylinderGeometry(.34, .6, 1.5, 4), IM); f.rotation.y = Math.PI / 4; f.position.y = 1.63 + .75; s2.add(f); const p2 = M(new THREE.BoxGeometry(.95, .12, .95), IM2); p2.position.y = 3.15; s2.add(p2); } TP.push({ o: s2, t: T.nine - .3 });
  const s3 = new THREE.Group(); { const f = M(new THREE.CylinderGeometry(.09, .32, 2.1, 4), IM); f.rotation.y = Math.PI / 4; f.position.y = 3.2 + 1.05; s3.add(f); const c = M(new THREE.BoxGeometry(.34, .2, .34), IM2); c.position.y = 5.3; s3.add(c); } TP.push({ o: s3, t: T.nine });
  const sp = new THREE.Group(); { const s = M(new THREE.CylinderGeometry(.02, .05, .55, 4), IM); s.position.y = 5.65; sp.add(s); } TP.push({ o: sp, t: T.fair });
  TP.forEach(p => tower.add(p.o));
}
const TIP = new THREE.Vector3(0, BASE_H + 5.9, 0);
// lab on the tower (cabin glow, instruments, anemometer)
const LAB = [];
const cabinGlow = new THREE.MeshStandardMaterial({ color: '#ffe6a8', emissive: '#ffcf6a', emissiveIntensity: 0, flatShading: true });
{
  const win = M(new THREE.BoxGeometry(.36, .1, .36), cabinGlow); win.position.y = 5.3; tower.add(win); LAB.push({ o: win, t: T.laboratory, base: 1 });
  const instr = [[.35, 3.3, .3, '#e8e0d0'], [-.32, 3.3, -.28, '#5a8fe0'], [.3, 1.72, -.5, '#e0c35a'], [-.5, 1.72, .4, '#e8e0d0'], [.5, 1.72, .45, '#c4553a']];
  instr.forEach(([x, y, z, c], i) => { const b = M(new THREE.BoxGeometry(.16, .18, .16), mat(c)); b.position.set(x, y, z); tower.add(b); LAB.push({ o: b, t: T.laboratory + .08 + i * .07, base: 1 }); });
  const an = new THREE.Group(); { const pole = M(new THREE.CylinderGeometry(.012, .012, .3, 4), mat('#3a3a3a')); pole.position.y = .15; an.add(pole); const hub = new THREE.Group(); hub.position.y = .3; for (let k = 0; k < 3; k++) { const arm = M(new THREE.BoxGeometry(.2, .015, .015), mat('#3a3a3a')); arm.position.x = .1; const cup = M(new THREE.IcosahedronGeometry(.03, 0), mat('#e0e0e0')); cup.position.x = .2; const a = new THREE.Group(); a.add(arm, cup); a.rotation.y = k * TAU / 3; hub.add(a); } an.add(hub); an.userData.hub = hub; }
  an.position.set(.12, 5.4, .12); tower.add(an); LAB.push({ o: an, t: T.laboratory + .45, base: 1, an });
}
// antenna wires: tip → 4 ground anchors
const WIRES = [];
const wireMat = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false });
for (let k = 0; k < 4; k++) {
  const a = (k + .5) * Math.PI / 2 + .2; const A = new THREE.Vector3(Math.sin(a) * 3.4, BASE_H + .05, Math.cos(a) * 3.4);
  const len = A.distanceTo(TIP); const w = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, len, 4), wireMat);
  w.position.copy(A).add(TIP).multiplyScalar(.5); w.lookAt(TIP); w.rotateX(Math.PI / 2); island.add(w); WIRES.push(w);
  const post2 = M(new THREE.BoxGeometry(.1, .2, .1), mat('#6b6b6b')); post2.position.copy(A); post2.position.y += .1; island.add(post2); WIRES.push(post2);
}
// radio rings
const RINGS = [];
for (let i = 0; i < 14; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 3, 32), m); r.rotation.x = Math.PI / 2; scene.add(r); RINGS.push({ r, m }); }
const RING_T = [T.signal, T.signal + .45, T.leapt, T.top, T.antenna - .2, T.antenna + .2, T.antenna + .6, T.antenna + 1.0, T.caught - .2, T.caught + .3, T.invisible, T.signal2, T.signal2 + .5, T.radio];
// signal arc to the Panthéon
const ARC = []; const arcMat = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), arcMat); scene.add(m); ARC.push(m); }
const arcP = (u) => { const P = new THREE.Vector3(PANP[0], BASE_H + 1.4, PANP[1]); const p = TIP.clone().lerp(P, u); p.y += Math.sin(u * Math.PI) * 1.6; return p; };

// —— the Panthéon ——
const panth = new THREE.Group(); {
  const base = M(new THREE.BoxGeometry(1.3, .55, .95), mat(PAL.stone)); base.position.y = .28; panth.add(base);
  const port = M(new THREE.BoxGeometry(.75, .08, .3), mat(PAL.stone2)); port.position.set(0, .6, .62); panth.add(port);
  const ped = M(new THREE.ConeGeometry(.45, .2, 3), mat(PAL.stone)); ped.rotation.z = 0; ped.rotation.y = Math.PI / 2; ped.scale.set(1, 1, .5); ped.position.set(0, .74, .62); panth.add(ped);
  for (let k = 0; k < 5; k++) { const c = M(new THREE.CylinderGeometry(.035, .035, .52, 5), mat(PAL.stone)); c.position.set(-.3 + k * .15, .3, .7); panth.add(c); }
  const drum = M(new THREE.CylinderGeometry(.36, .38, .4, 10), mat(PAL.stone2)); drum.position.y = .75; panth.add(drum);
  const dome = M(new THREE.SphereGeometry(.38, 10, 5, 0, TAU, 0, Math.PI / 2), mat('#c9cfd6')); dome.position.y = .95; panth.add(dome);
  const lan = M(new THREE.CylinderGeometry(.06, .08, .2, 6), mat(PAL.stone)); lan.position.y = 1.4; panth.add(lan);
}
panth.position.set(PANP[0], BASE_H, PANP[1]); panth.lookAt(0, BASE_H, 0); island.add(panth);
const panthGlow = new THREE.PointLight('#ffe08a', 0, 0, 1.4); panthGlow.position.set(PANP[0], BASE_H + 1.8, PANP[1]); scene.add(panthGlow);

// —— Paris houses (mansard blocks) and trees ——
const HOUSES = [], TREES = [];
function house(s, c) { const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(.6 * s, .45 * s, .5 * s), mat(c)); b.position.y = .22 * s; g.add(b); const r = M(new THREE.CylinderGeometry(.22 * s, .4 * s, .2 * s, 4), mat(PAL.roof)); r.rotation.y = Math.PI / 4; r.scale.z = .8; r.position.y = .55 * s; g.add(r); return g; }
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
CELLS.forEach((c, i) => {
  if (c.kind === 'sand' || c.kind === 'plaza' || c.d < 3) return;
  const hh = hash(i * 3.3);
  if (c.kind === 'grass' && hh < .55 && c.d <= 5) { const hs = house(.9 + hash(i * 2.2) * .3, ['#f1e7d2', '#efe0c0', '#f4ead8'][i % 3]); hs.position.set(c.x, c.h, c.z); hs.rotation.y = CAZ + (hash(i) > .5 ? Math.PI / 2 : 0); island.add(hs); HOUSES.push({ g: hs, cell: c, t0: T.y1889 + .2 + hash(i + 3) * .9 }); }
  else if (c.kind === 'grass') { const tr = makeTree(hh > .8 ? 'pine' : 'round', .8 + hash(i * 1.7) * .4); tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.y1889 + .3 + hash(i + 5) * .9 }); }
});
// World's Fair pavilions (striped tents + flags) near the tower
const FAIR = [];
const FCOL = ['#e0525a', '#5a8fe0', '#e0c35a', '#7ac06a', '#c06ab0', '#5ac0b8'];
for (let i = 0; i < 8; i++) {
  const a = i / 8 * TAU + .3, rr = 2.0 + (i % 2) * .4; const g = new THREE.Group();
  const b = M(new THREE.CylinderGeometry(.22, .22, .25, 6), mat('#f6efe0')); b.position.y = .12; g.add(b);
  const top = M(new THREE.ConeGeometry(.3, .35, 6), mat(FCOL[i % 6])); top.position.y = .42; g.add(top);
  const fp = M(new THREE.CylinderGeometry(.01, .01, .3, 4), mat('#555')); fp.position.y = .7; g.add(fp);
  const fl = M(new THREE.BoxGeometry(.12, .07, .01), mat(FCOL[(i + 2) % 6])); fl.position.set(.06, .8, 0); g.add(fl);
  g.position.set(Math.sin(a) * rr, BASE_H, Math.cos(a) * rr); island.add(g); FAIR.push({ g, i });
}
// —— army: tents, hut, soldiers ——
function person(body, cap, s = 1) {
  const g = new THREE.Group();
  const b = M(new THREE.ConeGeometry(.11 * s, .32 * s, 6), mat(body)); b.position.y = .16 * s; g.add(b);
  const hd = M(new THREE.IcosahedronGeometry(.075 * s, 0), mat('#f1c9a5')); hd.position.y = .38 * s; g.add(hd);
  if (cap) { const c = M(new THREE.CylinderGeometry(.06 * s, .07 * s, .08 * s, 6), mat(cap)); c.position.y = .46 * s; g.add(c); }
  return g;
}
const ARMY = [];
{
  const spots = [[1.9, .6], [1.6, -1.2], [2.3, -.3]];
  spots.forEach(([f, r], i) => { const p = at(f, r); const tent = M(new THREE.ConeGeometry(.34, .4, 4), mat('#7f8a5a')); tent.position.set(p[0], BASE_H + .2, p[1]); tent.rotation.y = CAZ + Math.PI / 4; island.add(tent); ARMY.push({ g: tent, t: T.army + i * .1, base: 1 }); });
  const hp = at(1.2, 1.5); const hut = new THREE.Group(); { const b = M(new THREE.BoxGeometry(.6, .4, .45), mat('#d8cbb0')); b.position.y = .2; hut.add(b); const rf = M(new THREE.BoxGeometry(.68, .06, .52), mat(PAL.roof2)); rf.position.y = .43; hut.add(rf); const ant = M(new THREE.CylinderGeometry(.012, .012, .6, 4), mat('#444')); ant.position.set(.2, .7, 0); hut.add(ant); }
  hut.position.set(hp[0], BASE_H, hp[1]); hut.rotation.y = CAZ; island.add(hut); ARMY.push({ g: hut, t: T.radio + 7.6, base: 1 });
  for (let i = 0; i < 6; i++) { const s = person('#3f5f9e', '#c4453a', 1.1); const p = at(1.0 + (i % 3) * .45, -.4 + (i / 3 | 0) * .7 + (i % 2) * .15); s.position.set(p[0], BASE_H, p[1]); s.lookAt(0, BASE_H, 0); island.add(s); ARMY.push({ g: s, t: T.army + .15 + i * .09, base: 1 }); }
}
// —— 1914: enemy envelopes from the east, French flag ——
const ENV = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(.42, .02, .28), mat('#fbf6ea', { emissive: '#ffffff', emissiveIntensity: .15 }), false); g.add(b);
  const fl = M(new THREE.ConeGeometry(.17, .12, 3), mat('#e9dcc0'), false); fl.rotation.x = Math.PI / 2; fl.rotation.z = Math.PI; fl.position.set(0, .015, -.05); fl.scale.set(1.2, 1, .2); g.add(fl);
  const seal = M(new THREE.CylinderGeometry(.04, .04, .03, 6), mat('#c4453a'), false); seal.position.set(0, .02, .02); g.add(seal);
  scene.add(g); ENV.push({ g, i, t0: T.enemy - .3 + i * .22 });
}
const flag = new THREE.Group(); {
  const p = M(new THREE.CylinderGeometry(.025, .025, 1.0, 5), mat('#6b4a30')); p.position.y = .5; flag.add(p);
  ['#2f4fa0', '#f4f1ea', '#d0393b'].forEach((c, k) => { const f = M(new THREE.BoxGeometry(.14, .28, .02), mat(c, { emissive: c, emissiveIntensity: .15 })); f.position.set(.09 + k * .14, .82, 0); flag.add(f); });
}
flag.position.set(0, BASE_H + 5.4, 0); flag.position.y = BASE_H + 3.25; flag.position.x = .35; flag.rotation.y = CAZ - Math.PI / 2; island.add(flag);

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const DUSK = ['#5d528e', '#ff9a6a', '#3d6f94', '#6fb8b6', '#ff9b6a', 1.8, '#f2c8b8', '#8f6a64', .95, 12, 250, .35];
const NIGHT = ['#1f2a60', '#5a4a88', '#22456e', '#3f7a96', '#b4c0f0', .8, '#7a86c0', '#3a3a5a', 1.0, 30, 120, .8];
const KEYS = [[0, DAY], [45.4, DAY], [46.3, DUSK], [52.4, DUSK], [53.6, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
const SKD = SK[0], SKN = KEYS.map(([t, k]) => k).includes(NIGHT) ? null : { zen: C(NIGHT[0]), hor: C(NIGHT[1]), deep: C(NIGHT[2]), shal: C(NIGHT[3]), sun: C(NIGHT[4]), sunI: NIGHT[5], hs: C(NIGHT[6]), hg: C(NIGHT[7]), hI: NIGHT[8], el: NIGHT[9], az: NIGHT[10], night: NIGHT[11] };
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
const FLK0 = 14.95, FLK1 = 16.9;   // twenty years flicker by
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
function shot(t) {
  if (t < 4.25) { const u = seg(t, 0, 4.25); return { tg: [0, lerp(3.4, 2.9, eio(u)), 0], az: lerp(24, 40, u), el: lerp(18, 22, u), fh: lerp(8.4, 10, eio(u)), hzA: .03, hzB: .35 }; }
  if (t < 7.45) { const u = seg(t, 4.25, 7.45); return { tg: [0, lerp(1.6, 3.2, eio(u)), 0], az: lerp(30, 46, eio(u)), el: lerp(36, 26, eio(u)), fh: lerp(17, 13, eio(u)), hzA: .06, hzB: .45 }; }
  if (t < 11.92) { const u = seg(t, 7.45, 11.92); return { tg: [0, 3.4, 0], az: lerp(46, 70, eio(u)), el: lerp(26, 22, u), fh: lerp(13, 12, u), hzA: .04, hzB: .4 }; }
  if (t < 16.9) { const u = seg(t, 11.92, 16.9); return { tg: [0, lerp(3.5, 3.6, u), 0], az: lerp(70, 92, u), el: lerp(14, 18, u), fh: lerp(12, 12.5, u), hzA: .03, hzB: .35 }; }
  if (t < 23.8) { const u = seg(t, 16.9, 23.8); const z = eio(seg(t, 16.9, 20.3)); return { tg: [0, lerp(3.6, 5.3, z), 0], az: lerp(92, 120, u), el: lerp(18, 22, u), fh: lerp(12.5, 6, z), hzA: .02, hzB: .3 }; }
  if (t < 32.4) { const u = seg(t, 23.8, 32.4); const z = eio(seg(t, 23.8, 25.6)); const mid = [PANP[0] * .45, PANP[1] * .45];
    return { tg: [lerp(0, mid[0], z), lerp(5.3, 2.6, z), lerp(0, mid[1], z)], az: lerp(120, 132, z) + u * 6, el: lerp(22, 30, z), fh: lerp(6, 17, z), hzA: .08, hzB: .5 }; }
  if (t < 36.1) { const u = seg(t, 32.4, 36.1); const z = eio(seg(t, 32.4, 33.3)); const ap = at(1.6, 0);
    return { tg: [lerp(PANP[0] * .45, ap[0] * .6, z), lerp(2.6, 1.3, z), lerp(PANP[1] * .45, ap[1] * .6, z)], az: lerp(138, 20, z) + u * 8, el: lerp(30, 22, z), fh: lerp(17, 7.5, z), hzA: .03, hzB: .35 }; }
  if (t < 40.7) { const u = seg(t, 36.1, 40.7); const z = eio(seg(t, 36.1, 38.2)); return { tg: [0, lerp(1.3, 3.2, z), 0], az: lerp(28, 52, u), el: lerp(22, 16, z), fh: lerp(7.5, 13.5, z), hzA: .03, hzB: .35 }; }
  if (t < 45.5) { const u = seg(t, 40.7, 45.5); return { tg: [0, 3.7, 0], az: lerp(52, 82, eio(u)), el: lerp(18, 24, u), fh: lerp(13, 12, u), hzA: .03, hzB: .4 }; }
  if (t < 52.5) { const u = seg(t, 45.5, 52.5); const z = eio(seg(t, 45.5, 47.0)); return { tg: [lerp(0, .8, z), lerp(3.7, 3.4, z), lerp(0, -.6, z)], az: lerp(82, 60, eio(u)), el: lerp(24, 18, z), fh: lerp(12, 14, z), hzA: .04, hzB: .45 }; }
  { const u = seg(t, 52.5, DUR), p = eio(seg(t, 52.5, 57)); return { tg: [lerp(.8, 0, p), lerp(3.4, 1.4, p), lerp(-.6, 0, p)], az: lerp(60, 30, u), el: lerp(18, 28, p), fh: lerp(14, 21, p), hzA: .06, hzB: .5 }; }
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
function ghostK(t) {   // tower flickers like a ghost when it could be torn down
  const a = ss(seg(t, T.tore, T.down + .2)) * (1 - ss(seg(t, 3.6, 4.2)));
  const b = ss(seg(t, T.take, T.take + .3)) * (1 - ss(seg(t, T.clock + .6, T.ticking + .9)));
  return Math.max(a, b);
}
function update(t) {
  const hook = t < 4.25;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 1 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  HOUSES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  // tower pieces
  TP.forEach(p => { if (hook) { p.o.visible = true; p.o.position.y = 0; p.o.scale.set(1, 1, 1); return; } const k = dropK(t, p.t, .3, 4); p.o.visible = !!k; if (k) { p.o.position.y = k.y; p.o.scale.set(k.sx, k.sy, k.sx); } });
  const gk = ghostK(t); const flick = gk * (.55 + .45 * Math.sin(t * 22) * Math.sin(t * 7.3));
  const glint = t > T.iron ? Math.exp(-(t - T.iron) * 1.5) * .6 : 0;
  ironMats.forEach(m => { m.opacity = 1 - flick * .65; m.depthWrite = flick < .05; m.emissive.set(gk > .01 ? '#ff4a3a' : '#ffd08a'); m.emissiveIntensity = gk > .01 ? gk * .5 : glint; });
  tower.position.x = gk * Math.sin(t * 31) * .04;
  // fair pavilions: pop on "World's Fair", gone after the fair
  FAIR.forEach(f => { const s = popS(t, T.fair2 + f.i * .06, 8, 15) * (1 - ss(seg(t, T.after + f.i * .05, T.after + .4 + f.i * .05))); showS(f.g, hook ? 0 : s); });
  // lab
  LAB.forEach(l => { showS(l.o, popS(t, l.t, 8, 15), l.base); if (l.an) l.an.userData.hub.rotation.y = t * 9; });
  cabinGlow.emissiveIntensity = t > T.laboratory ? .9 + .2 * Math.sin(t * 4) : 0;
  // army
  ARMY.forEach(a => showS(a.g, popS(t, a.t, 8, 15), a.base));
  // wires glow on "antenna"
  const wk = ss(seg(t, T.antenna - .5, T.antenna + .2));
  WIRES.forEach(w => { w.visible = wk > .01; });
  wireMat.opacity = wk * (.55 + .35 * Math.max(0, Math.sin(t * 6)));
  // rings
  RINGS.forEach((R, i) => { const s = t - RING_T[i]; const life = 1.6; if (s < 0 || s > life) { R.r.visible = false; return; } R.r.visible = true; const u = s / life; R.r.position.set(TIP.x, TIP.y - u * .6, TIP.z); R.r.scale.setScalar(.2 + eo(u) * (i >= 4 && i <= 7 ? 5 : 3)); R.m.opacity = (1 - u) * .9; });
  // signal arc to the Panthéon
  { const s0 = T.leapt, s1 = T.panth + .1; const head = clamp(seg(t, s0, s1)); const fade = 1 - ss(seg(t, T.four + .6, T.eiffel2 - .2));
    ARC.forEach((m, i) => { const u = i / (ARC.length - 1); const on = t > s0 && u <= head && fade > .01; m.visible = on; if (on) { m.position.copy(arcP(u)); m.scale.setScalar(1 + .6 * Math.exp(-(head - u) * 8)); } }); arcMat.opacity = fade;
    panthGlow.intensity = t > T.panth ? 10 * Math.exp(-(t - T.panth) * .9) : 0; }
  // envelopes fly in from the east and get caught at the tip
  ENV.forEach(e => { const s = t - e.t0; const end = ss(seg(t, T.built - .4, T.built + .2)); if (s < 0 || end >= 1) { e.g.visible = false; return; }
    e.g.visible = true; const k = eo(seg(s, 0, 1.3)); const a = e.i / ENV.length * TAU; const ring = [TIP.x + Math.cos(a) * .9, TIP.y - .9 + Math.sin(e.i * 1.7) * .25, TIP.z + Math.sin(a) * .9];
    const from = [RGT[0] * 12 - FWD[0] * 2 + (hash(e.i) - .5) * 3, TIP.y + 1.2 + hash(e.i * 2) * 1.5, RGT[1] * 12 - FWD[1] * 2 + (hash(e.i * 3) - .5) * 3];
    e.g.position.set(lerp(from[0], ring[0], k), lerp(from[1], ring[1], k) + Math.sin(s * 6 + e.i) * .05 * (1 - k), lerp(from[2], ring[2], k));
    e.g.rotation.set(Math.sin(s * 3 + e.i) * .3 * (1 - k) + .5, a + s * .4, 0); e.g.scale.setScalar(1.6 * (1 - end)); });
  showS(flag, popS(t, T.france, 6, 12), 1.4); flag.children.slice(1).forEach((f, k) => { f.rotation.y = Math.sin(t * 5 + k) * .25; });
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
const iconTop = t => t < 14.9 ? '#9bcb6e' : t < 23.8 ? '#e0c35a' : t < 32.4 ? '#ffe08a' : t < 40.7 ? '#7f8a5a' : t < 45.5 ? '#9bcb6e' : t < 52.5 ? '#3b5fa8' : '#ffd08a';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.y1889, t1: 7.4, text: '1889' },
  { t0: T.permit, t1: 10.3, text: 'PERMIT', size: 110 }, { t0: T.twenty, t1: 13.5, text: '20 YEARS', size: 130 },
  { t0: T.laboratory, t1: 23.8, text: 'LABORATORY', size: 92 },
  { t0: T.november, t1: 26.5, text: 'NOV 5', size: 80, y: 200, wl: false }, { t0: T.y1898, t1: 26.5, text: '1898' },
  { t0: T.four, t1: 32.3, text: '4 KM', size: 130 },
  { t0: T.army, t1: 36.0, text: 'ARMY RADIO', size: 96 },
  { t0: T.antenna, t1: 40.6, text: 'ANTENNA', size: 110 },
  { t0: T.y1910, t1: 43.6, text: '1910' }, { t0: T.seventy, t1: 45.5, text: '+70 YEARS', size: 124 },
  { t0: T.y1914, t1: 49.6, text: '1914' }, { t0: T.marne, t1: 52.5, text: 'THE MARNE', size: 112 },
];
let TXT = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 120, y0: y - (d.size ?? 150), x1: 960, y1: y + 20 }); }
  if (t >= T.clock - .1 && t < FLK1) {   // 1889 → 1909
    const yr = String(Math.round(lerp(1889, 1909, seg(t, FLK0 + .1, FLK1 - .3)))); const a = ss(seg(t, T.clock - .1, T.clock + .05)) * (1 - ss(seg(t, FLK1 - .2, FLK1)));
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
    riseText(t, T.saved, 'THE TOWER SAVED', 250, 84, 9, 1, false, .045);
    riseText(t, T.saved + .55, 'BY A RADIO SIGNAL', 352, 74, 7, 1, true, .04);
    TXT.push({ id: 'title', text: 'THE TOWER SAVED BY A RADIO SIGNAL', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
