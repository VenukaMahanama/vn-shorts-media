// The Empty Can That Made Teflon — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 33.9;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  gas: .38, tank: .83, seemed: 1.41, empty: 1.97, gave: 2.79, world: 3.19, nonstick: 3.72, pans: 4.47,
  in: 5.82, nineteen: 5.98, chemist: 7.53, hunting: 8.18, safer: 8.85, fridge: 9.41, gas2: 9.86,
  opened: 11.06, cylinder: 11.52, nothing: 12.64, out: 13.32, but: 14.23, weighed: 14.96, exactly: 15.38, same: 16.12,
  so: 17.07, cut: 17.57, open: 17.92, inside: 18.97, slippery: 19.86, white: 20.57, powder: 21.01,
  gas3: 22.15, become: 22.76, solid: 23.10, almost: 24.11, nothing2: 24.55, would: 25.04, stick: 25.20,
  failed: 26.86, experiment: 27.34, became: 28.10, teflon: 28.52, now: 29.60, coats: 29.85, pans2: 30.21, kitchens: 30.94,
};
const S1 = 5.7, S2 = 10.8, S3 = 17.0, S4 = 24.0, S5 = 29.4, TITLE = 31.3;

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
const hemi = new THREE.HemisphereLight('#eef6fb', '#b8c49c', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
scene.add(sun, sun.target);

// —— materials / helpers ——
const MC = new Map();
const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .9, metalness: 0, ...o })); return MC.get(k); };
const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const PAL = {
  sandTop: '#f3dfab', sandSide: '#e2c68e', grass: '#9cc66a', grass2: '#8bb85e', yard: '#b7d488', earth: '#a57a52', path: '#e6d5ae',
  leaf: ['#5f9a4e', '#71ad58', '#4f8a44'], trunk: '#8a5e3c',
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

// ════════ the island (a 1938 chemistry lab) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const CY = at(1.0, .1);          // the cylinder on its scale
const PAN = at(1.3, 1.45);       // frying pan
const CH = at(1.25, -.62);      // chemist
const DL = at(1.45, .62);        // weighing dial
const SPILL = at(1.65, .05);     // where the powder spills
const LID = at(.35, -.75);       // where the cut-off top lands
const FR = at(-.6, -2.2);        // fridge
const LB = at(-3.0, -2.6);       // laboratory
const HS = at(-3.2, 2.5);        // house (kitchen)
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d === 5 ? 'sand' : d <= 2 ? 'yard' : (hh > .74 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'yard' ? BASE_H : .34 + hh * .14;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'yard' ? jit(PAL.yard, (hh - .5) * .05) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.in - .1 + d * .12 + hh * .2, hh });
}
// —— the scale + cylinder (cylinder in two halves so it can be cut) ——
const CR = .19, CUT = .62, CHT = 1.05;
const scaleG = new THREE.Group();
{ const pl = M(new THREE.BoxGeometry(.62, .07, .62), mat('#7c8794', { metalness: .3, roughness: .5 })); pl.position.y = .035; scaleG.add(pl);
  const ft = M(new THREE.BoxGeometry(.7, .03, .7), mat('#4d5560')); ft.position.y = .015; scaleG.add(ft); }
scaleG.position.set(CY[0], BASE_H, CY[1]); island.add(scaleG);
const cylG = new THREE.Group(); cylG.position.set(CY[0], BASE_H + .07, CY[1]); island.add(cylG);
const CYL = '#5d7f6c';
const cylBot = new THREE.Group(); cylG.add(cylBot);
{ const b = M(new THREE.CylinderGeometry(CR, CR, CUT, 12), mat(CYL, { metalness: .35, roughness: .45 })); b.position.y = CUT / 2; cylBot.add(b);
  const band = M(new THREE.CylinderGeometry(CR * 1.02, CR * 1.02, .05, 12), mat('#e8e2cf')); band.position.y = .32; cylBot.add(band); }
const powderTop = M(new THREE.CylinderGeometry(CR * .9, CR * .9, .02, 12), glow('#ffffff', 0), false); powderTop.position.y = CUT - .005; cylBot.add(powderTop);
const cylTop = new THREE.Group(); cylTop.position.y = CUT; cylG.add(cylTop);
{ const b = M(new THREE.CylinderGeometry(CR, CR, CHT - CUT - .1, 12), mat(CYL, { metalness: .35, roughness: .45 })); b.position.y = (CHT - CUT - .1) / 2; cylTop.add(b);
  const dome = M(new THREE.SphereGeometry(CR, 12, 6, 0, TAU, 0, Math.PI / 2), mat(CYL, { metalness: .35, roughness: .45 })); dome.position.y = CHT - CUT - .1; cylTop.add(dome);
  const neck = M(new THREE.CylinderGeometry(.04, .05, .1, 6), mat('#b08a3c', { metalness: .5, roughness: .4 })); neck.position.y = CHT - CUT + .12; cylTop.add(neck); }
const valve = new THREE.Group(); valve.position.y = CHT - CUT + .19; cylTop.add(valve);
{ const wh = M(new THREE.TorusGeometry(.085, .018, 5, 10), mat('#c23a30')); wh.rotation.x = Math.PI / 2; valve.add(wh);
  for (let k = 0; k < 2; k++) { const sp = M(new THREE.BoxGeometry(.17, .015, .015), mat('#c23a30')); sp.rotation.y = k * Math.PI / 2; valve.add(sp); } }
const ring = M(new THREE.TorusGeometry(CR * 1.08, .022, 6, 24), glow('#ffcf6a', 2.2), false); ring.rotation.x = Math.PI / 2; ring.position.y = CUT; cylG.add(ring);
// powder flakes
const FLK = [];
for (let i = 0; i < 16; i++) {
  const h = hash(i * 5.3), a = hash(i * 2.1) * TAU, rr = .08 + h * .38;
  const m = M(new THREE.IcosahedronGeometry(.045 + hash(i * 9.1) * .035, 0), glow('#ffffff', 0));
  island.add(m); FLK.push({ m, t0: T.inside + i * .04, rest: [SPILL[0] + Math.cos(a) * rr, BASE_H + .03, SPILL[1] + Math.sin(a) * rr * .8], h });
}
// —— dial ——
const dial = new THREE.Group(); const needleG = new THREE.Group(); const dialGlow = glow('#ffcf6a', 0);
{ const post_ = M(new THREE.CylinderGeometry(.025, .03, .45, 6), mat('#4d5560')); post_.position.y = .225; dial.add(post_);
  const face = M(new THREE.CylinderGeometry(.2, .2, .05, 16), mat('#f4efe0')); face.rotation.x = Math.PI / 2; face.position.y = .6; dial.add(face);
  const rim = M(new THREE.TorusGeometry(.2, .025, 5, 16), mat('#4d5560')); rim.position.y = .6; dial.add(rim);
  needleG.position.set(0, .6, .03); dial.add(needleG);
  const nd = M(new THREE.BoxGeometry(.022, .17, .012), dialGlow); nd.position.y = .075; needleG.add(nd);
  for (let k = 0; k < 7; k++) { const tk = M(new THREE.BoxGeometry(.012, .035, .01), mat('#3a3a48'), false); const a = (-1.2 + k * .4); tk.position.set(Math.sin(a) * .16, .6 + Math.cos(a) * .16, .028); tk.rotation.z = -a; dial.add(tk); } }
dial.position.set(DL[0], BASE_H, DL[1]); dial.rotation.y = CAZ; island.add(dial);
// —— question mark sprite ——
function qTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.font = '700 110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#2a3550'; x.strokeText('?', 64, 70); x.fillStyle = '#ffffff'; x.fillText('?', 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const qMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex(), transparent: true, alphaTest: .3, depthWrite: true, toneMapped: false })); island.add(qMark);
// —— frying pan + egg + drops ——
const pan = new THREE.Group(); const coat = glow('#3c4048', 0);
{ const body = M(new THREE.CylinderGeometry(.42, .36, .1, 16), mat('#2c2f36', { metalness: .4, roughness: .4 })); body.position.y = .05; pan.add(body);
  const inner = M(new THREE.CylinderGeometry(.38, .38, .012, 16), coat, false); inner.position.y = .1; pan.add(inner);
  const hdl = M(new THREE.BoxGeometry(.5, .05, .08), mat('#5a3a26')); hdl.position.set(.62, .08, 0); pan.add(hdl); }
pan.position.set(PAN[0], BASE_H, PAN[1]); pan.rotation.y = CAZ + .4; island.add(pan);
const egg = new THREE.Group();
{ const wht = M(new THREE.CylinderGeometry(.17, .19, .025, 10), mat('#fbfaf4')); egg.add(wht);
  const yk = M(new THREE.SphereGeometry(.07, 8, 6), mat('#f6b52e', { roughness: .4 })); yk.scale.y = .6; yk.position.set(.03, .03, 0); egg.add(yk); }
island.add(egg);
const DROPS = [['#c8342c', T.nothing2], ['#e5a92a', T.would], ['#6a3a22', T.stick], ['#c8342c', 26.0]].map(([c, t0], i) => { const m = M(new THREE.SphereGeometry(.07, 8, 6), mat(c, { roughness: .3 })); island.add(m); return { m, t0, a: CAZ + 1.4 + i * 1.7 }; });
// —— chemist (built facing +z) ——
const PS = 1.65;
function makePerson(coatC, kind) {
  const g = new THREE.Group();
  const c = M(new THREE.ConeGeometry(.13 * PS, .36 * PS, 7), mat(coatC)); c.position.y = .18 * PS; g.add(c);
  const legs = M(new THREE.CylinderGeometry(.06 * PS, .07 * PS, .06 * PS, 6), mat('#3a3a48')); legs.position.y = .02 * PS; g.add(legs);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#e6b98f')); hd.position.y = .43 * PS; g.add(hd);
  const hair = M(new THREE.IcosahedronGeometry(.085 * PS, 0), mat('#3a2a1e')); hair.position.set(0, .47 * PS, -.02 * PS); hair.scale.set(1, .6, 1); g.add(hair);
  if (kind === 'chemist') { const gl = M(new THREE.BoxGeometry(.15 * PS, .025 * PS, .02 * PS), mat('#1e2230'), false); gl.position.set(0, .44 * PS, .075 * PS); g.add(gl);
    const tie = M(new THREE.BoxGeometry(.03 * PS, .12 * PS, .02 * PS), mat('#2f4fa0'), false); tie.position.set(0, .3 * PS, .08 * PS); tie.rotation.x = -.35; g.add(tie); }
  const piv = new THREE.Group(); piv.position.set(.1 * PS, .3 * PS, .04 * PS); g.add(piv);
  const arm = M(new THREE.CylinderGeometry(.025 * PS, .025 * PS, .16 * PS, 5), mat(coatC)); arm.position.y = -.07 * PS; piv.add(arm);
  return { g, piv };
}
const chem = makePerson('#f4f2ec', 'chemist'); island.add(chem.g);
// —— lab, fridge, house ——
function makeBuilding(w, d, h, wallC, roofC, winC) {
  const g = new THREE.Group(); const parts = [];
  const b = M(new THREE.BoxGeometry(w, h, d), mat(wallC)); b.position.y = h / 2; g.add(b);
  const rf = M(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.05, h * .5, 4), mat(roofC)); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); rf.position.y = h + h * .25; g.add(rf);
  const wm = glow(winC, 0); const wins = [];
  for (let k = 0; k < 3; k++) { const wn = M(new THREE.BoxGeometry(w * .16, h * .28, .02), wm, false); wn.position.set((k - 1) * w * .3, h * .55, d / 2 + .01); g.add(wn); wins.push(wn); }
  return { g, wm };
}
const lab = makeBuilding(2.0, 1.4, 1.0, '#b4553e', '#5a4a48', '#fff3c8');
{ const ch = M(new THREE.BoxGeometry(.22, .7, .22), mat('#8e4434')); ch.position.set(.6, 1.45, -.2); lab.g.add(ch); }
lab.g.position.set(LB[0], BASE_H, LB[1]); lab.g.rotation.y = CAZ; island.add(lab.g);
const fridge = new THREE.Group(); const coldGlow = glow('#9fe4ff', 0);
{ const b = M(new THREE.BoxGeometry(.6, 1.1, .5), mat('#f4f4ee', { roughness: .5 })); b.position.y = .55; fridge.add(b);
  const top = M(new THREE.CylinderGeometry(.22, .25, .14, 10), mat('#e0e0d8')); top.position.y = 1.17; fridge.add(top);
  const hd = M(new THREE.BoxGeometry(.04, .3, .04), mat('#8a8f98', { metalness: .5 })); hd.position.set(.22, .7, .27); fridge.add(hd);
  const ln = M(new THREE.BoxGeometry(.58, .015, .01), mat('#b8b8b0'), false); ln.position.set(0, .82, .255); fridge.add(ln);
  const sf = M(new THREE.OctahedronGeometry(.1, 0), coldGlow, false); sf.position.set(0, 1.42, 0); fridge.add(sf); }
fridge.position.set(FR[0], BASE_H, FR[1]); fridge.rotation.y = CAZ; island.add(fridge);
const house = makeBuilding(1.3, 1.0, .75, '#f2e6cc', '#c25a3c', '#ffd27a');
house.g.position.set(HS[0], BASE_H, HS[1]); house.g.rotation.y = CAZ; island.add(house.g);
// trees
function makeTree(s, i) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.05 * s, .07 * s, .4 * s, 5), mat(PAL.trunk)); tr.position.y = .2 * s; g.add(tr);
  const c1 = M(new THREE.IcosahedronGeometry(.32 * s, 0), mat(PAL.leaf[i % 3])); c1.position.y = .6 * s; g.add(c1);
  if (hash(i * 4.4) > .5) { const c2 = M(new THREE.IcosahedronGeometry(.22 * s, 0), mat(PAL.leaf[(i + 1) % 3])); c2.position.set(.12 * s, .85 * s, 0); g.add(c2); }
  return g;
}
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'grass') return; const hh = hash(i * 3.3);
  if ([CY, PAN, CH, DL, SPILL, FR, LID].some(p => Math.hypot(c.x - p[0], c.z - p[1]) < 1.6)) return;
  if (Math.hypot(c.x - LB[0], c.z - LB[1]) < 2.0 || Math.hypot(c.x - HS[0], c.z - HS[1]) < 1.7) return;
  if (hh < .5) { const tr = makeTree(.85 + hash(i * 1.7) * .45, i); tr.rotation.y = hash(i) * TAU; tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.in + .5 + hash(i + 5) * .9 }); }
});

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#b8c49c', 1.15, 48, 300, 0];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8b088', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [S5, DAY], [S5 + 1.2, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const HOOK = mid(CY, PAN), MED = mid(CY, CH, FR), CD = mid(CY, CY, DL, CH), CUTV = mid(CY, SPILL), PH = mid(PAN, HS);
function shot(t) {
  if (t < S1) { const u = seg(t, 0, S1), p = eio(seg(t, 3.4, 4.2)); const tg = mid(CY, CY, CY, PAN); return { tg: [lerp(tg[0], HOOK[0], p), BASE_H + .55 - p * .1, lerp(tg[1], HOOK[1], p)], az: lerp(28, 40, u), el: lerp(18, 20, u), fh: lerp(lerp(3.2, 2.9, u), 3.5, p), hzA: .03, hzB: .3 }; }
  if (t < S2) { const u = eio(seg(t, S1, 7.3)), m = eio(seg(t, 7.0, 8.0));
    return { tg: [lerp(0, MED[0], u), lerp(1.0, BASE_H + .6, u), lerp(0, MED[1], u)], az: lerp(30, 40, seg(t, S1, S2)), el: lerp(36, 22, u), fh: lerp(lerp(17, 9, u), 5.6, m), hzA: .05, hzB: .4 }; }
  if (t < S3) { const u = seg(t, S2, S3), p = eio(seg(t, 14.6, 15.2));
    return { tg: [lerp(CY[0], CD[0], p), BASE_H + .75 - p * .1, lerp(CY[1], CD[1], p)], az: lerp(30, 38, u), el: lerp(16, 14, u), fh: lerp(lerp(3.4, 2.9, eio(seg(t, S2, 14.0))), 3.3, p), hzA: .03, hzB: .3 }; }
  if (t < S4) { const u = seg(t, S3, S4), p = eio(seg(t, 18.6, 19.4));
    return { tg: [lerp(CY[0], CUTV[0], p), BASE_H + lerp(.65, .4, p), lerp(CY[1], CUTV[1], p)], az: lerp(28, 40, u), el: lerp(18, 26, p), fh: lerp(3.3, lerp(2.9, 2.6, seg(t, 19.4, S4)), p), hzA: .03, hzB: .3 }; }
  if (t < S5) { const u = seg(t, S4, S5), p = eio(seg(t, S4, 24.5));
    return { tg: [lerp(CUTV[0], PAN[0], p), BASE_H + .25, lerp(CUTV[1], PAN[1], p)], az: lerp(30, 40, u), el: lerp(30, 34, u), fh: lerp(lerp(2.8, 2.4, u), 2.4, p), hzA: .03, hzB: .3 }; }
  { const u = seg(t, S5, DUR), p = eio(seg(t, S5, 31.4)); return { tg: [lerp(PAN[0], PH[0], p), BASE_H + lerp(.25, .6, p), lerp(PAN[1], PH[1], p)], az: lerp(36, 48, u), el: lerp(32, 28, p), fh: lerp(2.6, 7.6, p), hzA: .05, hzB: .45 }; }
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
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  // lab rises with the island, windows warm
  { const y = hook ? 0 : riseY(t, T.in + .3, .5); lab.g.visible = y !== null; if (y !== null) lab.g.position.y = BASE_H + y * .4; lab.wm.emissiveIntensity = .5; }
  // house: hidden until "kitchens"
  { showS(house.g, popS(t, T.kitchens - .05, 7, 14)); house.wm.emissiveIntensity = ss(seg(t, T.kitchens, T.kitchens + .6)) * 1.4; }
  // fridge pops on "fridge", cold glow
  { const s = hook ? 0 : popS(t, T.fridge - .05, 7, 15); showS(fridge, s); coldGlow.emissiveIntensity = ss(seg(t, T.fridge + .1, T.fridge + .5)) * (1.2 + .3 * Math.sin(t * 5)); fridge.children[4].rotation.y = t * 1.5; }
  // valve turns on "opened"
  valve.rotation.y = -eio(seg(t, T.opened - .05, T.opened + .7)) * TAU * .75 * (hook ? 0 : 1);
  // question mark: hook on "empty", body on "nothing"
  { const tq = hook ? T.empty : T.nothing; const on = hook ? (t > tq && t < 3.5) : (t > tq && t < 14.15);
    qMark.visible = on; if (on) { const s = popS(t, tq, 8, 15) * (hook ? 1 - ss(seg(t, 3.2, 3.5)) : 1 - ss(seg(t, 13.9, 14.15))); qMark.position.set(CY[0], BASE_H + .07 + CHT + .42 + Math.sin(t * 4) * .03, CY[1]); qMark.scale.setScalar(Math.max(.001, s) * .42); } }
  // cylinder cut on "cut": ring runs, top lifts and lands on its side
  { const r = seg(t, T.cut - .1, T.cut + .35); ring.visible = r > 0 && r < 1 && t > S3 - .1; ring.scale.setScalar(1 + .06 * Math.sin(r * Math.PI));
    ring.material.emissiveIntensity = 2.2 * Math.sin(r * Math.PI);
    const u = t < S3 ? 0 : seg(t, T.cut + .35, T.cut + 1.0); const e = eio(u);
    const tgt = [LID[0] - CY[0], -.07 + CR, LID[1] - CY[1]];
    // top half: world-offset relative to cylG (cylG has no rotation)
    cylTop.position.set(tgt[0] * e, CUT + Math.sin(u * Math.PI) * .6 + (tgt[1] - CUT) * e, tgt[2] * e);
    cylTop.rotation.x = -e * Math.PI / 2;
    powderTop.material.emissiveIntensity = t >= T.cut + .6 ? .4 + ss(seg(t, T.powder - .1, T.powder + .4)) * .9 * (1 - ss(seg(t, 23.6, S4))) : 0; }
  // flakes spill on "inside", glow on "powder", shimmer on "solid"
  FLK.forEach((f, i) => {
    const on = t > f.t0 && t < S5 + 1; f.m.visible = on; if (!on) return;
    const u = seg(t, f.t0, f.t0 + .5), e = eo(u);
    const src = [CY[0], BASE_H + .07 + CUT, CY[1]];
    f.m.position.set(lerp(src[0], f.rest[0], e), lerp(src[1], f.rest[1], u * u) + Math.sin(u * Math.PI) * .3, lerp(src[2], f.rest[2], e));
    f.m.rotation.set(f.h * 6 + e * 3, i, 0);
    const g = ss(seg(t, T.powder - .1, T.powder + .4)) * (1 - ss(seg(t, 22.0, 22.4))) + (t > T.solid ? Math.exp(-(t - T.solid) * 2.5) * (1 + Math.sin(t * 14 + i)) * .5 : 0);
    f.m.material.emissiveIntensity = .25 + g * 1.0;
  });
  // dial pops on "weighed"; needle swings, holds, glows on "same"
  { const s = hook || t < S2 ? 0 : popS(t, T.weighed - .05, 7, 15); showS(dial, t < S4 ? s : 1 - seg(t, S4, S4 + .3));
    const sw = seg(t, T.weighed + .15, T.weighed + .9); const a = t < T.weighed + .15 ? -1.2 : -1.2 + 1.9 * eo(sw) + Math.sin(Math.max(0, t - T.weighed - .9) * 14) * Math.exp(-Math.max(0, t - T.weighed - .9) * 6) * .06;
    needleG.rotation.z = -a; dialGlow.emissiveIntensity = ss(seg(t, T.same - .1, T.same + .3)) * 1.6; }
  // chemist: drops on "chemist", stays through the cut
  { const k = !hook && t < S4 ? dropK(t, T.chemist, .3, 3) : null; chem.g.visible = !!k;
    if (k) { chem.g.position.set(CH[0], BASE_H + k.y, CH[1]); chem.g.scale.set(k.sx, k.sy, k.sx); chem.g.lookAt(CY[0], chem.g.position.y, CY[1]);
      const reach = ss(seg(t, T.opened - .3, T.opened)) * (1 - ss(seg(t, 12.0, 12.4))) + ss(seg(t, T.cut - .3, T.cut)) * (1 - ss(seg(t, T.open, T.open + .3)));
      chem.piv.rotation.x = -(.3 + reach * 1.0 + (t > T.cut && t < T.open ? Math.sin(t * 30) * .2 : 0));
      const jump = t > T.inside ? Math.abs(Math.sin((t - T.inside) * 9)) * Math.exp(-(t - T.inside) * 4) * .18 : 0; chem.g.position.y += jump; } }
  // pan: hook pop on "nonstick"; returns for shot 5; coating glows on "Teflon"
  { const s = hook ? popS(t, T.nonstick - .05, 7, 15) : t >= S4 ? 1 : 0; showS(pan, s);
    coat.emissiveIntensity = hook ? 0 : ss(seg(t, T.teflon - .1, T.teflon + .4)) * (.9 + .2 * Math.sin(t * 5)); coat.color.set('#3c4048').lerp(new THREE.Color('#bfe9ff'), coat.emissiveIntensity * .6);
    coat.emissive.copy(coat.color); }
  // egg: slides across the pan on "pans" (hook) and once more in the finale
  { const on = (hook && t > T.nonstick + .15) || t > S5; egg.visible = on && pan.visible;
    if (on) { const s = hook ? popS(t, T.nonstick + .15, 8, 15) : popS(t, S5, 8, 15); const sl = hook ? Math.sin(Math.max(0, t - T.pans) * 4) * .17 * ss(seg(t, T.pans, T.pans + .3)) : Math.sin(Math.max(0, t - S5) * 3) * .14;
      egg.position.set(PAN[0] + sl * RGT[0], BASE_H + .12, PAN[1] + sl * RGT[1]); egg.rotation.y = sl * 2; egg.scale.setScalar(Math.max(.001, s)); } }
  // drops: fall onto the pan and slide straight off
  DROPS.forEach(d => {
    const on = t >= S4 && t < S5 && t > d.t0 - .3; d.m.visible = on; if (!on) return;
    const s = t - d.t0; const dir = [Math.cos(d.a), Math.sin(d.a)];
    let x = PAN[0], z = PAN[1], y;
    if (s < 0) y = BASE_H + .16 + 2.2 * (s / -.3) ** 2;
    else { const sl = eo(clamp(s / .7)) * .62; x += dir[0] * sl; z += dir[1] * sl; y = BASE_H + .16 - (s > .5 ? (s - .5) ** 2 * 3 : 0); }
    d.m.position.set(x, Math.max(BASE_H + .06, y), z); const sq = s > 0 && s < .2 ? 1 - .35 * Math.sin(s / .2 * Math.PI) : 1; d.m.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  });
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
const iconTop = t => t < S1 ? '#5d7f6c' : t < S2 ? '#b7d488' : t < S3 ? '#7c8794' : t < S4 ? '#ffffff' : t < S5 ? '#bfe9ff' : '#ffd27a';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.nineteen, t1: 7.4, text: '1938', size: 170 },
  { t0: T.safer, t1: 10.7, text: 'SAFER FRIDGE GAS', size: 84 },
  { t0: T.nothing, t1: 14.1, text: 'NOTHING?', size: 140 },
  { t0: T.weighed, t1: 16.95, text: 'SAME WEIGHT', size: 112 },
  { t0: T.white, t1: 21.95, text: 'WHITE POWDER', size: 106 },
  { t0: T.solid, t1: 23.95, text: 'NOW A SOLID', size: 112 },
  { t0: T.stick, t1: 26.4, text: 'NONSTICK', size: 140 },
  { t0: T.teflon, t1: 29.35, text: 'TEFLON', size: 160 },
];
let TXT = [];
function hud(t, tc) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 80, y0: y - (d.size ?? 150), x1: 1000, y1: y + 20 }); }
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
    riseText(t, TITLE, 'THE EMPTY CAN', 250, 92, 8, 1, false, .045);
    riseText(t, TITLE + .5, 'THAT MADE TEFLON', 350, 72, 6, 1, true, .035);
    TXT.push({ id: 'title', text: 'THE EMPTY CAN THAT MADE TEFLON', x0: 60, y0: 150, x1: 1020, y1: 390 });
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
