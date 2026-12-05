// A Wall Hid the Rosetta Stone — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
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
  crumbling: .30, wall: .97, hid: 1.47, key: 1.93, egypt: 3.15, writing: 4.25,
  in: 5.68, seventeen: 5.82, french: 7.54, soldiers: 7.89, tearing: 8.71, down: 9.17, wall2: 9.90, strengthen: 10.75, fort: 11.43, egypt2: 12.01,
  rubble: 13.55, dark: 14.30, stone: 14.72, slab: 15.17, carved: 16.02, one: 16.59, message: 16.91, three: 17.58, times: 17.96,
  greek: 19.06, two: 19.90, egyptian: 20.21, scripts: 20.71,
  because: 22.35, scholars: 22.66, read: 23.39, greek2: 23.76, eighteen: 24.70, hiero: 26.26, finally: 27.09, cracked: 27.62,
  pile: 29.06, rubble2: 29.64, gave: 30.06, lost: 30.88, voice: 31.35, pharaohs: 32.17,
};
const S1 = 5.6, S2 = 13.2, S3 = 22.2, S4 = 28.8, TITLE = 32.2;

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
  sandTop: '#f3dfab', sandSide: '#e2c68e', scrub: '#c8c47a', scrub2: '#b9bd6c', yard: '#ead29c', earth: '#c99c6e', path: '#e9d6b0',
  palm: ['#5f9a4e', '#6fae58'], trunk: '#9a6a44',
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

// ════════ the island (the Nile delta near Rosetta) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const WP = at(1.0, .3);                                   // the old wall
const SL = at(1.5, .3);                                   // where the slab stands in the rubble
const FT = at(-3.2, -2.9);                                // the fort
const PY = at(-3.6, 2.6);                                 // pyramid
const SP = [at(1.4, -1.25), at(1.55, 1.75), at(.55, 1.9)]; // soldiers
const KP = [at(2.15, -.7), at(2.2, 1.3)];                 // scholars
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const kind = d === 5 ? 'sand' : d <= 2 ? 'yard' : (hh > .72 ? 'path' : 'scrub');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'yard' ? BASE_H : .34 + hh * .14;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'yard' ? jit(PAL.yard, (hh - .5) * .05) : kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.scrub : PAL.scrub2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.in - .1 + d * .12 + hh * .2, hh });
}
// —— the old wall (local x across, local z toward camera) ——
const BW = .3, BH = .2, COLS = 7, ROWS = 5;
const wallG = new THREE.Group(); wallG.position.set(WP[0], BASE_H, WP[1]); wallG.rotation.y = CAZ; island.add(wallG);
const BRICKS = [];
const BCOL = ['#c9a77a', '#bf9c6e', '#d4b388', '#b8946a'];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const off = r % 2 ? BW / 2 : 0; const x = -((COLS - 1) / 2) * BW + c * BW + off - BW / 4;
  if (r === ROWS - 1 && (c === 0 || c === COLS - 1 || hash(c * 3.7) < .3)) continue;   // crumbling top edge
  const hh = hash(r * 13.1 + c * 3.3);
  const m = M(new THREE.BoxGeometry(BW * .96, BH * .94, .3), mat(BCOL[(r * 3 + c) % 4]));
  const p0 = [x, BH / 2 + r * BH, 0];
  const centre = Math.abs(x) < .42 && r <= 3;
  const a = (hh - .5) * 2.4, rr = .55 + hash(hh * 9) * .7;
  const land = [x * .7 + Math.sin(a) * .25, .1 + hash(hh * 5) * .14 + (r > 2 ? .08 : 0), .35 + rr * .55];
  wallG.add(m);
  BRICKS.push({ m, p0, land, centre, r, c, hh, tHook: T.hid + (3 - r) * .06 + hash(c) * .08, tFall: T.tearing - .05 + (ROWS - 1 - r) * .2 + hash(c * 1.3) * .14, rot: [(hh - .5) * 3, hash(c + r) * 2, (hash(r - c) - .5) * 2] });
}
// —— the stone (local) ——
function glyphCanvas(kind, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  x.strokeStyle = x.fillStyle = '#ffffff'; x.lineWidth = 3; x.lineCap = 'round';
  const rows = kind === 'greek' ? 6 : kind === 'demotic' ? 5 : 4;
  for (let i = 0; i < rows; i++) {
    const y = (i + .7) * h / (rows + .4);
    if (kind === 'greek') { x.font = `700 ${Math.round(h / (rows + .4) * .78)}px serif`; let s = ''; const L = 'ΑΒΓΔΕΘΛΜΝΠΡΣΤΦΩ'; for (let k = 0; k < 13; k++) { s += L[Math.floor(Math.abs(hash(i * 31 + k + .5)) * L.length) % L.length]; if (k === 5 || k === 9) s += ' '; } x.fillText(s, 8, y + 6, w - 16); }
    else if (kind === 'demotic') { x.beginPath(); let px = 8; x.moveTo(px, y); while (px < w - 12) { const nx = px + 8 + hash(px + i * 7) * 12; x.quadraticCurveTo((px + nx) / 2, y - 10 + hash(px * 3 + i) * 20, nx, y + (hash(nx + i) - .5) * 8); px = nx; if (hash(px * 1.7) > .8) { x.stroke(); x.beginPath(); px += 8; x.moveTo(px, y); } } x.stroke(); }
    else { let px = 10; while (px < w - 24) { const k = (hash(px * 2.3 + i * 5) * 5) | 0; x.beginPath();
      if (k === 0) { x.ellipse(px + 10, y, 10, 6, 0, 0, TAU); x.stroke(); x.beginPath(); x.arc(px + 10, y, 2.5, 0, TAU); x.fill(); }
      else if (k === 1) { x.moveTo(px, y + 10); x.lineTo(px + 10, y - 10); x.lineTo(px + 20, y + 10); x.stroke(); }
      else if (k === 2) { x.arc(px + 9, y - 6, 5, 0, TAU); x.moveTo(px + 9, y - 1); x.lineTo(px + 9, y + 12); x.moveTo(px + 2, y + 3); x.lineTo(px + 16, y + 3); x.stroke(); }
      else if (k === 3) { x.moveTo(px, y + 8); x.quadraticCurveTo(px + 6, y - 12, px + 14, y - 6); x.lineTo(px + 20, y - 2); x.moveTo(px + 6, y + 8); x.lineTo(px + 6, y + 12); x.stroke(); }
      else { for (let j = 0; j < 3; j++) { x.moveTo(px + j * 6, y - 8); x.lineTo(px + j * 6, y + 8); } x.stroke(); }
      px += 28; } }
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
const SW = .62, SH = .84, SD = .12;
const slab = new THREE.Group();
const slabInner = new THREE.Group(); slab.add(slabInner);
{
  const b = M(new THREE.BoxGeometry(SW, SH, SD), mat('#4a4e58', { roughness: .6 })); b.position.y = SH / 2; slabInner.add(b);
}
const BANDS = [['hiero', .78, .25], ['demotic', .5, .25], ['greek', .2, .3]].map(([k, cy, bh]) => {
  const m = new THREE.MeshBasicMaterial({ map: glyphCanvas(k, 256, Math.round(256 * bh / .56)), transparent: true, opacity: 0, color: '#d8dce8', depthWrite: false, toneMapped: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(SW * .9, SH * bh), m); p.position.set(0, SH * cy, SD / 2 + .004); slabInner.add(p);
  return { k, m };
});
island.add(slab);
// —— gold hieroglyph sprites ——
function spriteTex(k) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  x.strokeStyle = x.fillStyle = '#ffd76a'; x.lineWidth = 6; x.lineCap = 'round'; x.shadowColor = '#ffb030'; x.shadowBlur = 8; x.beginPath();
  if (k === 0) { x.ellipse(32, 32, 22, 13, 0, 0, TAU); x.stroke(); x.beginPath(); x.arc(32, 32, 6, 0, TAU); x.fill(); }
  else if (k === 1) { x.arc(32, 18, 10, 0, TAU); x.moveTo(32, 28); x.lineTo(32, 56); x.moveTo(16, 36); x.lineTo(48, 36); x.stroke(); }
  else if (k === 2) { x.moveTo(10, 48); x.quadraticCurveTo(20, 10, 40, 20); x.lineTo(54, 28); x.moveTo(22, 48); x.lineTo(22, 58); x.stroke(); }
  else { x.moveTo(12, 50); x.lineTo(32, 12); x.lineTo(52, 50); x.closePath(); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const STX = [0, 1, 2, 3].map(spriteTex);
const GLY = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: STX[i % 4], transparent: true, alphaTest: .25, depthWrite: true, toneMapped: false })); island.add(s); GLY.push({ s, t0: T.hiero + i * .07, a: (i / 12) * TAU + hash(i) * .5, h: hash(i * 7) }); }
// —— the fort ——
const fort = new THREE.Group(); const FPARTS = [];
{
  const FS = 2.6, WH = .5, FC = '#dcbf8e';
  for (const [w, d, x, z] of [[FS, .22, 0, -FS / 2], [FS, .22, 0, FS / 2], [.22, FS, -FS / 2, 0], [.22, FS, FS / 2, 0]]) { const m = M(new THREE.BoxGeometry(w, WH, d), mat(FC)); m.position.set(x, WH / 2, z); const g = new THREE.Group(); g.add(m); fort.add(g); FPARTS.push(g); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const tw = M(new THREE.CylinderGeometry(.32, .36, .75, 8), mat('#d2b380')); tw.position.y = .375; const cap = M(new THREE.CylinderGeometry(.36, .36, .06, 8), mat('#c4a472')); cap.position.y = .78; const g = new THREE.Group(); g.add(tw, cap); g.position.set(x * FS / 2, 0, z * FS / 2); fort.add(g); FPARTS.push(g); }
  const flagG = FPARTS[FPARTS.length - 1]; const pole = M(new THREE.CylinderGeometry(.02, .02, .7, 5), mat('#6a5a4a')); pole.position.set(0, 1.15, 0); flagG.add(pole);
  ['#2f4fa0', '#f4f1ea', '#d0383a'].forEach((c, i) => { const f = M(new THREE.BoxGeometry(.1, .24, .01), mat(c), false); f.position.set(.07 + i * .1, 1.36, 0); flagG.add(f); });
  const keep = M(new THREE.BoxGeometry(.8, .45, .7), mat('#e6cf9e')); keep.position.y = .225; const kr = M(new THREE.BoxGeometry(.86, .06, .76), mat('#c4a472')); kr.position.y = .48; const kg = new THREE.Group(); kg.add(keep, kr); fort.add(kg); FPARTS.push(kg);
}
fort.position.set(FT[0], BASE_H, FT[1]); fort.rotation.y = CAZ; island.add(fort);
// —— pyramid ——
const pyr = new THREE.Group(); const pyrGlow = glow('#ffd06a', 0);
{ const p = M(new THREE.ConeGeometry(1.5, 1.7, 4), mat('#e8c98a')); p.rotation.y = Math.PI / 4; p.position.y = .85; pyr.add(p);
  const cap = M(new THREE.ConeGeometry(.22, .25, 4), pyrGlow); cap.rotation.y = Math.PI / 4; cap.position.y = 1.58; pyr.add(cap); }
pyr.position.set(PY[0], .4, PY[1]); island.add(pyr);
// —— people (built facing +z) ——
const PS = 1.65;
function makePerson(coat, kind) {
  const g = new THREE.Group();
  const c = M(new THREE.ConeGeometry(.13 * PS, .36 * PS, 7), mat(coat)); c.position.y = .18 * PS; g.add(c);
  const legs = M(new THREE.CylinderGeometry(.06 * PS, .07 * PS, .06 * PS, 6), mat(kind === 'soldier' ? '#f0ead8' : '#3a3a48')); legs.position.y = .02 * PS; g.add(legs);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#e6b98f')); hd.position.y = .43 * PS; g.add(hd);
  if (kind === 'soldier') {
    const belt = M(new THREE.CylinderGeometry(.105 * PS, .11 * PS, .03 * PS, 7), mat('#f0ead8')); belt.position.y = .2 * PS; g.add(belt);
    const hat = M(new THREE.CylinderGeometry(.13 * PS, .13 * PS, .07 * PS, 3), mat('#1e2230')); hat.rotation.z = Math.PI / 2; hat.rotation.y = Math.PI / 2; hat.scale.set(1, .5, 1); hat.position.y = .52 * PS; g.add(hat);
  } else { const hair = M(new THREE.IcosahedronGeometry(.085 * PS, 0), mat('#4a3424')); hair.position.set(0, .47 * PS, -.02 * PS); hair.scale.set(1, .6, 1); g.add(hair); }
  const piv = new THREE.Group(); piv.position.set(.1 * PS, .3 * PS, .04 * PS); g.add(piv);
  if (kind === 'soldier') {
    const hdl = M(new THREE.CylinderGeometry(.012 * PS, .012 * PS, .42 * PS, 5), mat('#9a6a44')); hdl.position.y = -.15 * PS; piv.add(hdl);
    const pk = M(new THREE.BoxGeometry(.2 * PS, .03 * PS, .025 * PS), mat('#7a8088', { metalness: .3, roughness: .5 })); pk.position.y = -.36 * PS; piv.add(pk);
  } else { const bk = M(new THREE.BoxGeometry(.14 * PS, .03 * PS, .1 * PS), mat('#f4efe0')); bk.position.set(-.08 * PS, -.02 * PS, .1 * PS); const cv = M(new THREE.BoxGeometry(.15 * PS, .015 * PS, .11 * PS), mat('#8a3a2a')); cv.position.set(-.08 * PS, -.04 * PS, .1 * PS); piv.add(bk, cv); }
  return { g, piv };
}
const SOLD = ['#2f4fa0', '#33539f', '#2b4892'].map((c, i) => { const f = makePerson(c, 'soldier'); island.add(f.g); return { ...f, p: SP[i], t0: T.soldiers + i * .14 }; });
const SCH = ['#4a4a5a', '#5a4636'].map((c, i) => { const f = makePerson(c, 'scholar'); island.add(f.g); return { ...f, p: KP[i], t0: T.scholars + i * .16 }; });
// palms
function makePalm(s, lean) {
  const g = new THREE.Group(); const top = new THREE.Group();
  for (let k = 0; k < 4; k++) { const seg_ = M(new THREE.CylinderGeometry(.045 * s, .06 * s, .26 * s, 5), mat(k % 2 ? '#9a6a44' : '#a87a50')); seg_.position.set(lean * k * .05 * s, .13 * s + k * .25 * s, 0); seg_.rotation.z = -lean * .2; g.add(seg_); }
  top.position.set(lean * .2 * s, 1.02 * s, 0);
  for (let k = 0; k < 6; k++) { const lf = M(new THREE.ConeGeometry(.08 * s, .55 * s, 4), mat(PAL.palm[k % 2])); lf.rotation.z = Math.PI / 2 - .5; lf.position.x = .24 * s; const arm = new THREE.Group(); arm.add(lf); arm.rotation.y = k / 6 * TAU; top.add(arm); }
  g.add(top); return g;
}
const TREES = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'scrub') return; const hh = hash(i * 3.3);
  if ([WP, SL, ...SP, ...KP].some(p => Math.hypot(c.x - p[0], c.z - p[1]) < 1.8)) return;
  if (Math.hypot(c.x - FT[0], c.z - FT[1]) < 2.4 || Math.hypot(c.x - PY[0], c.z - PY[1]) < 2.0) return;
  if (hh < .45) { const tr = makePalm(.8 + hash(i * 1.7) * .4, hash(i * 2.9) - .5); tr.rotation.y = hash(i) * TAU; tr.position.set(c.x, c.h, c.z); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.in + .5 + hash(i + 5) * .9 }); }
});

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const NIGHT = ['#1c2a4a', '#41507a', '#123048', '#2a6070', '#b8c4ff', .7, '#6070b0', '#302838', .55, 34, 210, 1];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [24.6, DAY], [24.95, NIGHT], [25.3, DAY], [25.65, NIGHT], [26.0, DAY], [28.8, DAY], [29.9, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const WF = mid(WP, FT), SK2 = mid(SL, KP[0], KP[1]), SPY = mid(SL, SL, PY);
function shot(t) {
  if (t < S1) { const u = seg(t, 0, S1); return { tg: [WP[0], BASE_H + lerp(.5, .55, u), WP[1]], az: lerp(28, 40, u), el: lerp(14, 12, u), fh: lerp(3.3, 3.7, eio(u)), hzA: .03, hzB: .3 }; }
  if (t < S2) { const u = eio(seg(t, S1, 7.6)), z = eio(seg(t, 8.2, 8.8)), f = eio(seg(t, 10.3, 11.1));
    const a = [lerp(0, WF[0], u), lerp(1.0, BASE_H + .5, u), lerp(0, WF[1], u)];
    const b = [lerp(a[0], WP[0], z), lerp(a[1], BASE_H + .5, z), lerp(a[2], WP[1], z)];
    return { tg: [lerp(b[0], WF[0], f), lerp(b[1], BASE_H + .6, f), lerp(b[2], WF[1], f)], az: lerp(30, 42, seg(t, S1, S2)), el: lerp(36, 24, u) - z * 6 + f * 6, fh: lerp(lerp(lerp(17, 8.5, u), 5.0, z), 8.2, f), hzA: .05, hzB: .4 }; }
  if (t < S3) { const u = seg(t, S2, S3), p = eio(seg(t, 18.9, 19.5));
    return { tg: [SL[0], BASE_H + lerp(.7, .78, u), SL[1]], az: lerp(32, 40, u), el: lerp(16, 12, u), fh: lerp(lerp(3.6, 2.9, eio(seg(t, S2, 16.0))), 2.7, p), hzA: .03, hzB: .3 }; }
  if (t < S4) { const u = seg(t, S3, S4), p = eio(seg(t, S3, 23.4)), q = eio(seg(t, 25.9, 26.6));
    return { tg: [lerp(SL[0], SK2[0], p), BASE_H + lerp(.7, .95, q), lerp(SL[1], SK2[1], p)], az: lerp(26, 42, u), el: lerp(20, 16, u), fh: lerp(lerp(3.2, 4.8, p), 3.6, q), hzA: .04, hzB: .35 }; }
  { const u = seg(t, S4, DUR), p = eio(seg(t, S4, 31.6)); return { tg: [lerp(SL[0], SPY[0], p), BASE_H + lerp(.6, .9, p), lerp(SL[1], SPY[1], p)], az: lerp(32, 48, u), el: lerp(16, 26, p), fh: lerp(3.8, 7.6, p), hzA: .05, hzB: .45 }; }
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
const wallLocal = (p) => { const dx = p[0] - WP[0], dz = p[1] - WP[1]; return [dx * RGT[0] + dz * RGT[1], dx * FWD[0] + dz * FWD[1]]; };
const SLL = wallLocal(SL);   // slab rest spot in wall-local coords (x across, z toward camera)
function update(t) {
  const hook = t < S1;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 2 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  // fort: whole in the hook, re-rises on "strengthen"
  FPARTS.forEach((g, i) => { const y = hook ? 0 : t < S2 ? riseY(t, T.strengthen - .1 + i * .07, .4) : 0; g.visible = y !== null; if (y !== null) g.position.y = y * .3; });
  fort.visible = true;
  showS(pyr, hook ? 1 : popS(t, T.in + .9, 6, 12));
  pyrGlow.emissiveIntensity = (t > S4 ? ss(seg(t, T.voice - .1, T.voice + .5)) * (1 + .25 * Math.sin(t * 6)) : 0) + (hook ? ss(seg(t, T.egypt, T.egypt + .4)) * .8 : 0);
  // bricks
  const shiver = hook ? Math.sin(t * 40) * .008 * (1 - seg(t, T.crumbling, T.hid)) * (t > T.crumbling ? 1 : 0) : 0;
  BRICKS.forEach(b => {
    const tf = hook ? (b.centre ? b.tHook : 1e9) : b.tFall;
    const u = t < S1 + .01 && !hook ? 0 : seg(t, tf, tf + .55);
    const land = hook ? [b.land[0] * .6, b.land[1], b.land[2] * .8] : b.land;
    if (u <= 0) { b.m.position.set(b.p0[0] + shiver * (b.hh - .5) * 4, b.p0[1], b.p0[2]); b.m.rotation.set(0, 0, 0); return; }
    const e = eo(u), bump = u >= 1 ? Math.abs(Math.sin((t - tf - .55) * 14)) * Math.exp(-(t - tf - .55) * 9) * .04 : 0;
    b.m.position.set(lerp(b.p0[0], land[0], e), lerp(b.p0[1], land[1], u * u) + Math.sin(u * Math.PI) * .25 + bump, lerp(b.p0[2], land[2], e));
    b.m.rotation.set(b.rot[0] * e, b.rot[1] * e, b.rot[2] * e);
  });
  // slab: inside the wall → toppled in the rubble → upright on "stone"
  {
    let x = 0, y = -.12, z = 0, tilt = 0, ry = 0;
    if (!hook && t >= T.tearing + .3) {
      const fall = eo(seg(t, T.tearing + .4, T.tearing + 1.0));
      x = lerp(0, SLL[0], fall); z = lerp(0, SLL[1], fall); tilt = fall * 1.15; y = -.12 + fall * .07; ry = fall * .2;
      const up = seg(t, T.stone - .1, T.stone + .45);
      if (up > 0) { const e = eio(up); tilt = lerp(tilt, 0, e); y = lerp(y, .32, e) + Math.sin(up * Math.PI) * .35; ry = lerp(ry, 0, e); const s2 = t - T.stone - .45; if (s2 > 0) y += Math.abs(Math.sin(s2 * 12)) * Math.exp(-s2 * 8) * .05; }
    }
    const lp = [x, y, z];
    const wx = WP[0] + lp[0] * RGT[0] + lp[2] * FWD[0], wz = WP[1] + lp[0] * RGT[1] + lp[2] * FWD[1];
    slab.position.set(wx, BASE_H + lp[1], wz); slab.rotation.set(0, CAZ + ry, 0); slabInner.rotation.x = -tilt;
  }
  // carving bands
  {
    const [hi, de, gr] = BANDS;
    const base = hook ? ss(seg(t, T.key - .1, T.key + .3)) * .85 : t < S2 ? 0 : ss(seg(t, T.carved - .1, T.carved + .5)) * .55;
    const third = (k) => t < S2 || hook ? 1 : ss(seg(t, T.three + k * .13, T.three + k * .13 + .2));
    hi.m.opacity = base * third(0); de.m.opacity = base * third(1); gr.m.opacity = base * third(2);
    const gk = (t > S2 && t < S3 ? ss(seg(t, T.greek - .05, T.greek + .2)) * (1 - ss(seg(t, T.egyptian - .1, T.egyptian + .2))) : 0) + (t >= S3 && t < S4 ? ss(seg(t, T.read - .05, T.read + .25)) * (1 - ss(seg(t, 24.4, 24.8))) : 0);
    const eg = t > S2 && t < S3 ? ss(seg(t, T.egyptian - .05, T.egyptian + .2)) * (1 - ss(seg(t, 21.8, 22.1))) : 0;
    const hg = t >= S3 && t < S4 ? ss(seg(t, T.hiero - .1, T.hiero + .3)) : t >= S4 ? 1 - ss(seg(t, S4, S4 + 1)) : 0;
    const crack = t >= S3 && t < S4 ? Math.exp(-Math.max(0, t - T.cracked) * 3) * (t > T.cracked ? 1 : 0) : 0;
    if (t >= S3) { hi.m.opacity = de.m.opacity = gr.m.opacity = .55; }
    gr.m.opacity = Math.min(1, gr.m.opacity + gk * .45); hi.m.opacity = Math.min(1, hi.m.opacity + Math.max(eg, hg) * .45); de.m.opacity = Math.min(1, de.m.opacity + eg * .45);
    gr.m.color.set('#d8dce8').lerp(new THREE.Color('#9ff0ff'), gk);
    hi.m.color.set('#d8dce8').lerp(new THREE.Color('#ffd76a'), Math.max(eg, hg, crack)); de.m.color.set('#d8dce8').lerp(new THREE.Color('#ffd76a'), eg);
  }
  // glyph sprites float up on "hieroglyphs", burst on "cracked"
  GLY.forEach((g, i) => {
    const on = t >= S3 && t < S4 + 1.2 && t > g.t0; g.s.visible = on; if (!on) return;
    const u = seg(t, g.t0, g.t0 + .8), b = eo(seg(t, T.cracked, T.cracked + .7));
    const r0 = .15 + u * .35 + b * (.7 + g.h * .5); const a = g.a + t * .4;
    const lx = Math.cos(a) * r0, lz = Math.sin(a) * r0 * .5;
    const top = [SL[0], BASE_H + .32 + SH * .78, SL[1]];
    g.s.position.set(top[0] + lx * RGT[0] + lz * FWD[0], top[1] + eo(u) * (.35 + g.h * .35) + b * .25 + Math.sin(t * 3 + i) * .03, top[2] + lx * RGT[1] + lz * FWD[1]);
    const fade = 1 - ss(seg(t, S4, S4 + 1.2)); const sc = (.22 + b * .08) * Math.min(1, popS(t, g.t0, 8, 14));
    g.s.scale.setScalar(Math.max(.001, sc)); g.s.material.opacity = fade;
  });
  // soldiers: drop in on "soldiers", swing pickaxes while the wall comes down, then gone after the shot
  SOLD.forEach((f, i) => {
    const k = !hook && t < S2 ? dropK(t, f.t0, .3, 3) : null; f.g.visible = !!k; if (!k) return;
    f.g.position.set(f.p[0], BASE_H + k.y, f.p[1]); f.g.scale.set(k.sx, k.sy, k.sx);
    f.g.lookAt(WP[0], f.g.position.y, WP[1]);
    const dig = clamp(seg(t, T.tearing - .2, T.tearing + .1)) * (1 - seg(t, T.wall2 + .3, T.wall2 + .6));
    f.piv.rotation.x = -(.35 + dig * (.35 + .35 * Math.sin(t * 9 + i * 2)));
  });
  // scholars
  SCH.forEach((f, i) => {
    const k = t > S3 - .05 && t < S4 ? dropK(t, f.t0, .3, 3) : null; f.g.visible = !!k; if (!k) return;
    f.g.position.set(f.p[0], BASE_H + k.y, f.p[1]); f.g.scale.set(k.sx, k.sy, k.sx); f.g.lookAt(SL[0], f.g.position.y, SL[1]);
    const lean = ss(seg(t, T.read - .1, T.read + .3)) * (1 - ss(seg(t, T.cracked - .1, T.cracked + .2))); f.g.rotateX(lean * .25);
    const jump = t > T.cracked ? Math.abs(Math.sin((t - T.cracked) * 9)) * Math.exp(-(t - T.cracked) * 4) * .18 : 0; f.g.position.y += jump;
    f.piv.rotation.x = -(.5 + .1 * Math.sin(t * 3 + i));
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
const iconTop = t => t < S1 ? '#c9a77a' : t < S2 ? '#ead29c' : t < S3 ? '#3c3f46' : t < S4 ? '#ffd76a' : '#e8c98a';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.seventeen, t1: 7.4, text: '1799', size: 170 },
  { t0: T.french, t1: 9.6, text: 'FRENCH ARMY', size: 112 },
  { t0: T.egypt2, t1: 13.15, text: 'EGYPT', size: 150 },
  { t0: T.stone, t1: 16.5, text: 'A DARK STONE', size: 110 },
  { t0: T.one, t1: 17.5, text: '1 MESSAGE', size: 130 },
  { t0: T.three, t1: 18.9, text: '× 3', size: 170 },
  { t0: T.greek, t1: 19.85, text: 'GREEK', size: 150 },
  { t0: T.two, t1: 22.1, text: '2 EGYPTIAN SCRIPTS', size: 74 },
  { t0: T.read, t1: 24.5, text: 'GREEK = READABLE', size: 82 },
  { t0: T.eighteen, t1: 26.1, text: '1822', size: 170 },
  { t0: T.hiero, t1: 27.5, text: 'HIEROGLYPHS', size: 104 },
  { t0: T.cracked, t1: 28.8, text: 'CRACKED!', size: 140 },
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
    riseText(t, TITLE, 'A WALL HID', 250, 96, 8, 1, false, .045);
    riseText(t, TITLE + .5, 'THE ROSETTA STONE', 350, 70, 6, 1, true, .035);
    TXT.push({ id: 'title', text: 'A WALL HID THE ROSETTA STONE', x0: 60, y0: 150, x1: 1020, y1: 390 });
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
