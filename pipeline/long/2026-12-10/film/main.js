// The Lost Goat That Found the Dead Sea Scrolls — Low-poly Isometric Island, 1920×1080, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1920, H = 1080, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 56.0;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  goat: .86, greatest: 2.24, finds: 2.87, century: 4.25, around: 5.43, nineteen: 5.77, shepherd: 7.84, searching: 8.55, cliffs: 9.09, dead: 10.2, sea: 10.47,
  spotted: 11.5, cave: 12.51, tossed: 13.41, stone: 13.75, inside: 14.24, instead: 15.41, echo: 15.96, heard: 16.81, shatter: 17.49,
  inside2: 18.55, tall: 19.52, clay: 19.98, jars: 20.44, jars2: 21.73, old: 22.48, rolled: 22.94, scrolls: 23.57, two: 25.55, kept: 27.43, dry: 28.43, air: 29.32,
  over: 30.27, searchers: 31.89, explored: 32.42, eleven: 32.96, caves: 33.47, found: 34.35, pieces: 34.59, thousand: 35.62, texts: 36.18,
  including: 37.02, oldest: 37.87, copies: 38.69, hebrew: 39.51, bible: 39.98, years2: 40.97, four: 41.93, advertised: 43.36, sale: 44.23, newspaper: 45.41,
  all: 46.57, shepherd2: 47.45, went: 48.16, looking: 48.39, lost: 49.35, goat2: 49.79,
};
const S1 = 5.3, S2 = 11.2, S3 = 18.35, S4 = 30.1, S5 = 40.75, S6 = 46.35, TITLE = 50.1;

// —— renderer / post ——
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 1, 1600);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .55, aoScale: 1.4, aoThickness: .9 });
post.tilt.res.value.set(W * SSAA, H * SSAA);
const sea = makeSea(scene);
const hemi = new THREE.HemisphereLight('#eef6fb', '#c8b08c', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
scene.add(sun, sun.target);

// —— materials / helpers ——
const MC = new Map();
const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .9, metalness: 0, ...o })); return MC.get(k); };
const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const PAL = {
  salt: '#f1ece0', saltSide: '#d9cfbb', plain: '#dcbf86', plain2: '#d2b27a', scrub: '#b9b47a', earth: '#a8794e',
  cliffTop: '#e0ae72', cliffSide: '#bd8350', rock: '#cf9a62', leaf: ['#7e9a52', '#8fa85c', '#6c8a48'], trunk: '#7a5a3c',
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
const fOf = (x, z) => x * FWD[0] + z * FWD[1];
const mid = (...ps) => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];

// ════════ the island (cliffs above the Dead Sea) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const CV = at(-1.55, .2);        // main cave rock
const CT = at(-.15, .2);         // terrace in front of the cave (jars)
const SH0 = at(2.2, 2.6);        // where the shepherd lands
const SH = at(1.0, 1.55);        // where he throws from
const HERD = at(2.0, 3.4);       // the herd
const PAPER = at(1.35, -1.9);    // newspaper landing spot
const LOSTEND = at(.25, 1.25);   // where the lost goat comes home
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9); const f = fOf(x, z);
  let kind = d === 5 ? 'salt' : f < -2.3 ? 'cliff' : (hh > .72 ? 'scrub' : 'plain');
  if (d === 5 && f < -2.3) kind = 'cliff';
  const h = kind === 'salt' ? .1 + hh * .04 : kind === 'cliff' ? BASE_H + .5 + (-f - 2.3) * .55 + hh * .35 : BASE_H - .02 + hh * .06;
  const top = kind === 'salt' ? jit(PAL.salt, (hh - .5) * .04) : kind === 'cliff' ? jit(PAL.cliffTop, (hh - .5) * .08) : kind === 'scrub' ? jit(PAL.scrub, (hh - .5) * .06) : jit(hh > .4 ? PAL.plain : PAL.plain2, (hh - .5) * .06);
  const tile = hexPrism(.97, h, top, kind === 'salt' ? PAL.saltSide : kind === 'cliff' ? PAL.cliffSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, f, rise: T.around - .1 + d * .1 + hh * .2 + (kind === 'cliff' ? .15 : 0), hh });
}
const topAt = (x, z) => { let b = null, bd = 1e9; for (const c of CELLS) { const dd = (c.x - x) ** 2 + (c.z - z) ** 2; if (dd < bd) { bd = dd; b = c; } } return b; };
// highest cliff cell for the lost goat
const GC = CELLS.filter(c => c.kind === 'cliff').sort((a, b) => (Math.hypot(fOf(a.x, a.z) + 2.9, a.x * RGT[0] + a.z * RGT[1] + 3.7)) - (Math.hypot(fOf(b.x, b.z) + 2.9, b.x * RGT[0] + b.z * RGT[1] + 3.7)))[0];
const GT = [GC.x, GC.z];

// —— cave rocks with mouths (index 0 = the shepherd's cave) ——
const ROCKS = [
  { p: CV, s: [1.35, 1.15, .95], mouths: [[0, .5, .34]] },
  { p: at(-2.0, 2.55), s: [1.0, .95, .8], mouths: [[-.1, .45, .24], [.32, .2, .18]] },
  { p: at(-2.15, -2.3), s: [1.1, 1.0, .85], mouths: [[.1, .5, .24], [-.35, .22, .18]] },
  { p: at(-3.3, 1.0), s: [.9, .85, .7], mouths: [[0, .38, .2], [.3, .15, .15]], up: 1.2 },
  { p: at(-3.35, -.9), s: [.95, .9, .75], mouths: [[.2, .4, .2], [-.25, .2, .16]], up: 1.25 },
  { p: at(-2.7, 3.9), s: [.75, .7, .6], mouths: [[0, .3, .18], [-.25, .1, .14]], up: .6 },
];
const MOUTHS = []; const mouthMat = new THREE.MeshStandardMaterial({ color: '#2b1b14', roughness: 1, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2 });
ROCKS.forEach((R, i) => {
  const g = new THREE.Group();
  const rk = M(new THREE.DodecahedronGeometry(1, 0), mat(jit(PAL.rock, (hash(i * 3.3) - .5) * .1))); rk.scale.set(...R.s); rk.position.y = R.s[1] * .55; rk.rotation.y = hash(i) * .6; g.add(rk);
  const ledge = M(new THREE.CylinderGeometry(R.s[0] * .7, R.s[0] * .9, .14, 7), mat(PAL.cliffSide)); ledge.position.y = .07; g.add(ledge);
  R.mouths.forEach(([mx, my, mr]) => {
    const mg = new THREE.Group(); mg.position.set(mx * R.s[0], R.s[1] * .55 + my * R.s[1] - .2, R.s[2] * .86); g.add(mg);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(mr, 7), mouthMat); disc.scale.y = 1.25; mg.add(disc);
    const lamp = M(new THREE.SphereGeometry(mr * .35, 6, 4), glow('#ffcf6a', 0), false); lamp.position.set(0, -mr * .5, .02); mg.add(lamp);
    MOUTHS.push({ mg, lamp, rock: i });
  });
  g.position.set(R.p[0], BASE_H + (R.up ?? 0), R.p[1]); g.rotation.y = CAZ; island.add(g); R.g = g;
});
const MAIN = MOUTHS[0];
const mouthW = () => { const v = new THREE.Vector3(); MAIN.mg.getWorldPosition(v); return v; };
// golden glint inside the main cave (hook)
const glint = M(new THREE.OctahedronGeometry(.09, 0), glow('#ffd36a', 0), false); MAIN.mg.add(glint); glint.position.z = .05;
// echo rings
const ECHO = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(.3, .02, 4, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); MAIN.mg.add(m); m.position.z = .06; return m; });
// shards (shatter)
const SHARDS = []; for (let i = 0; i < 14; i++) { const m = M(new THREE.TetrahedronGeometry(.05 + hash(i * 2.7) * .05, 0), mat(i % 3 ? '#c8875a' : '#a8663e'), false); island.add(m); SHARDS.push({ m, a: (hash(i * 5.1) - .5) * 2.2, v: 1.2 + hash(i * 1.9) * 1.6, up: 1.4 + hash(i * 7.3) * 1.4 }); }

// —— jars + scroll on the terrace ——
const JARS = []; const JP = [[-.55, .05], [0, -.05], [.55, .08]];
JP.forEach(([dr, df], i) => {
  const g = new THREE.Group(); const c = i === 1 ? '#c98a55' : jit('#c98a55', (i - 1) * .08);
  const pts = []; const prof = [[0, 0], [.13, 0], [.19, .12], [.21, .32], [.19, .52], [.12, .62], [.11, .68]]; prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x * 1.3, y * 1.3)));
  const body = M(new THREE.LatheGeometry(pts, 8), mat(c)); g.add(body);
  const lid = new THREE.Group(); lid.position.y = .68 * 1.3; g.add(lid);
  const lc = M(new THREE.CylinderGeometry(.19, .17, .08, 8), mat('#b67a48')); lc.position.y = .04; lid.add(lc);
  const kn = M(new THREE.SphereGeometry(.07, 6, 4), mat('#b67a48')); kn.position.y = .1; lid.add(kn);
  const [x, z] = at(df - .05 + (i === 1 ? .2 : 0), dr); g.position.set(CT[0] - at(0, 0)[0] + x, BASE_H, CT[1] + z); g.rotation.y = hash(i) * 3;
  island.add(g); JARS.push({ g, lid, t0: [T.tall, T.clay, T.jars][i] - .05 });
});
// the scroll: parchment that unrolls between two rods
function parchTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = '#efdcae'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(150,110,60,${hash(i * 1.3) * .08})`; x.fillRect(hash(i * 2.1) * 512, hash(i * 3.7) * 256, 6, 3); }
  x.fillStyle = 'rgba(70,45,25,.7)';
  for (let col = 0; col < 4; col++) for (let ln = 0; ln < 11; ln++) { let cx = 40 + col * 118; const y = 30 + ln * 19; while (cx < 30 + col * 118 + 96) { const w = 5 + hash(col * 91 + ln * 13 + cx) * 12; x.fillRect(cx, y, w, 4); cx += w + 4; } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const scroll = new THREE.Group(); const sheetMat = new THREE.MeshStandardMaterial({ map: parchTex(), side: THREE.DoubleSide, roughness: .95, emissive: '#ffe6a8', emissiveIntensity: 0 });
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, .55), sheetMat); scroll.add(sheet);
const rodL = M(new THREE.CylinderGeometry(.05, .05, .62, 8), mat('#e2c58c')), rodR = rodL.clone(); rodL.rotation.x = rodR.rotation.x = 0; scroll.add(rodL, rodR);
rodL.rotation.z = rodR.rotation.z = 0; [rodL, rodR].forEach(r => { r.rotation.set(0, 0, 0); });
island.add(scroll);
// fragments (almost 1,000 texts)
const FRAG = []; const fragTex = parchTex();
for (let i = 0; i < 70; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.16 + hash(i * 4.1) * .1, .11 + hash(i * 6.3) * .06), new THREE.MeshStandardMaterial({ map: fragTex, side: THREE.DoubleSide, roughness: .95 }));
  m.castShadow = true; island.add(m);
  const mo = MOUTHS[i % MOUTHS.length]; const a = hash(i * 8.8) * TAU, rr = .3 + hash(i * 3.9) * .7;
  FRAG.push({ m, mo, t0: T.found + (i / 70) * 1.6, off: [Math.cos(a) * rr, Math.sin(a) * rr * .6], rot: hash(i * 2.2) * TAU });
}
// —— the newspaper ——
function paperTex() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 720; const x = cv.getContext('2d');
  x.fillStyle = '#f2eee2'; x.fillRect(0, 0, 1024, 720);
  x.fillStyle = '#1e1e22'; x.font = '700 64px serif'; x.textAlign = 'center'; x.fillText('THE DAILY GAZETTE', 512, 78);
  x.fillRect(40, 96, 944, 4); x.font = '400 22px serif'; x.fillText('NEW YORK  ·  1954', 512, 128); x.fillRect(40, 140, 944, 2);
  x.fillStyle = 'rgba(30,30,34,.45)'; for (let col = 0; col < 3; col++) for (let ln = 0; ln < 24; ln++) { if (col === 2 && ln > 3 && ln < 21) continue; const w = 220 + hash(col * 7 + ln) * 60; x.fillRect(48 + col * 316, 168 + ln * 21, w, 8); }
  x.strokeStyle = '#1e1e22'; x.lineWidth = 5; x.strokeRect(676, 236, 300, 360);
  x.fillStyle = '#1e1e22'; x.textAlign = 'center'; x.font = '700 30px serif'; x.fillText('MISCELLANEOUS', 826, 282); x.fillText('FOR SALE', 826, 320);
  x.fillRect(700, 338, 252, 3); x.font = '700 32px serif'; x.fillText('"The Four', 826, 392); x.fillText('Dead Sea', 826, 436); x.fillText('Scrolls"', 826, 480);
  x.font = '400 20px serif'; x.fillText('Biblical manuscripts', 826, 526); x.fillText('dating back to 200 B.C.', 826, 552);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const paperMat = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: .9, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 });
const paper = M(new THREE.BoxGeometry(2.4, .02, 1.69), [mat('#e8e2d0'), mat('#e8e2d0'), paperMat, mat('#d8d2c0'), mat('#e8e2d0'), mat('#e8e2d0')]);
const paperG = new THREE.Group(); paperG.add(paper); island.add(paperG);
// —— people + goats ——
const PS = 1.65;
function makePerson(robe, head) {
  const g = new THREE.Group();
  const c = M(new THREE.ConeGeometry(.13 * PS, .38 * PS, 7), mat(robe)); c.position.y = .19 * PS; g.add(c);
  const hd = M(new THREE.IcosahedronGeometry(.08 * PS, 0), mat('#c48d62')); hd.position.y = .44 * PS; g.add(hd);
  const cloth = M(new THREE.IcosahedronGeometry(.09 * PS, 0), mat(head)); cloth.position.set(0, .48 * PS, -.02 * PS); cloth.scale.set(1, .7, 1.05); g.add(cloth);
  const band = M(new THREE.TorusGeometry(.075 * PS, .012 * PS, 4, 10), mat('#2a2a2e')); band.rotation.x = Math.PI / 2; band.position.y = .5 * PS; g.add(band);
  const piv = new THREE.Group(); piv.position.set(.1 * PS, .3 * PS, .04 * PS); g.add(piv);
  const arm = M(new THREE.CylinderGeometry(.025 * PS, .025 * PS, .16 * PS, 5), mat(robe)); arm.position.y = -.07 * PS; piv.add(arm);
  const staff = M(new THREE.CylinderGeometry(.012 * PS, .012 * PS, .62 * PS, 5), mat('#6a4a2c')); staff.position.set(-.13 * PS, .3 * PS, .05 * PS); g.add(staff);
  const hook = M(new THREE.TorusGeometry(.035 * PS, .01 * PS, 4, 8, Math.PI), mat('#6a4a2c')); hook.position.set(-.13 * PS + .035 * PS, .61 * PS, .05 * PS); g.add(hook);
  return { g, piv };
}
const shep = makePerson('#8a6a4a', '#f2efe6'); island.add(shep.g);
function makeGoat(c, c2) {
  const g = new THREE.Group(); const k = .9;
  const body = M(new THREE.BoxGeometry(.34 * k, .17 * k, .16 * k), mat(c)); body.position.y = .24 * k; g.add(body);
  const head = new THREE.Group(); head.position.set(.2 * k, .34 * k, 0); g.add(head);
  const hd = M(new THREE.BoxGeometry(.13 * k, .1 * k, .1 * k), mat(c)); hd.position.x = .04 * k; head.add(hd);
  const snout = M(new THREE.BoxGeometry(.06 * k, .06 * k, .07 * k), mat(c2)); snout.position.set(.11 * k, -.02 * k, 0); head.add(snout);
  for (const s of [-1, 1]) { const hn = M(new THREE.ConeGeometry(.018 * k, .1 * k, 4), mat('#4a3a2c')); hn.position.set(0, .08 * k, s * .03 * k); hn.rotation.z = .6; head.add(hn);
    const ear = M(new THREE.BoxGeometry(.03 * k, .02 * k, .06 * k), mat(c2)); ear.position.set(0, .02 * k, s * .07 * k); head.add(ear); }
  const legs = []; for (const [lx, lz] of [[.12, .05], [.12, -.05], [-.12, .05], [-.12, -.05]]) { const l = M(new THREE.BoxGeometry(.04 * k, .17 * k, .04 * k), mat(c2)); l.position.set(lx * k, .085 * k, lz * k); g.add(l); legs.push(l); }
  const tail = M(new THREE.BoxGeometry(.05 * k, .03 * k, .03 * k), mat(c2)); tail.position.set(-.19 * k, .32 * k, 0); tail.rotation.z = .8; g.add(tail);
  return { g, head, legs };
}
const lost = makeGoat('#f4efe4', '#3a2e26'); island.add(lost.g); const LOSTS = 1.5;
const HERDG = [['#3a3230', '#2a2422'], ['#a8794e', '#5a3e2a'], ['#f4efe4', '#8a6a4a'], ['#5a4a40', '#2a2422']].map(([a, b], i) => { const gt = makeGoat(a, b); island.add(gt.g); const ang = i * 1.7 + .3, rr = .35 + i * .12; gt.p = [HERD[0] + Math.cos(ang) * rr, HERD[1] + Math.sin(ang) * rr]; gt.yaw = hash(i * 3.3) * TAU; gt.t0 = T.searching + i * .12; return gt; });
// small searchers with lanterns (S4)
const SEARCH = [1, 2, 4, 5].map((ri, i) => { const p = makePerson(i % 2 ? '#6a7a8a' : '#9a8060', '#e8e2d2'); island.add(p.g); const R = ROCKS[ri]; const pp = [R.p[0] + FWD[0] * (R.s[2] + .35) + RGT[0] * .35, R.p[1] + FWD[1] * (R.s[2] + .35) + RGT[1] * .35]; p.pos = pp; p.t0 = T.searchers + i * .12; p.g.scale.setScalar(.8); return p; });
// scrub bushes + palms
function makeBush(s, i) { const g = new THREE.Group(); const c1 = M(new THREE.IcosahedronGeometry(.18 * s, 0), mat(PAL.leaf[i % 3])); c1.position.y = .12 * s; c1.scale.y = .7; g.add(c1); return g; }
function makePalm(s, i) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const tr = M(new THREE.CylinderGeometry(.045 * s, .055 * s, .25 * s, 5), mat(PAL.trunk)); tr.position.set(k * .02 * s, .125 * s + k * .24 * s, 0); tr.rotation.z = -.05 * k; g.add(tr); }
  for (let k = 0; k < 6; k++) { const lf = M(new THREE.ConeGeometry(.07 * s, .55 * s, 4), mat(PAL.leaf[(i + k) % 3])); lf.position.set(.06 * s, 1.0 * s, 0); lf.rotation.set(0, k * TAU / 6, 1.75); lf.translateY(.25 * s); g.add(lf); }
  return g;
}
const PLANTS = [];
CELLS.forEach((c, i) => {
  if (c.kind !== 'scrub' && c.kind !== 'plain') return; const hh = hash(i * 3.3);
  if ([CT, SH, SH0, HERD, PAPER, LOSTEND].some(p => Math.hypot(c.x - p[0], c.z - p[1]) < 1.3)) return;
  if (ROCKS.some(R => Math.hypot(c.x - R.p[0], c.z - R.p[1]) < 1.3)) return;
  if (c.kind === 'scrub' || hh < .25) { const palm = c.d === 4 && hh < .5; const p = palm ? makePalm(.9 + hash(i * 1.7) * .3, i) : makeBush(.9 + hash(i * 1.7) * .6, i); p.rotation.y = hash(i) * TAU; p.position.set(c.x, c.h, c.z); island.add(p); PLANTS.push({ g: p, cell: c, t0: T.around + .5 + hash(i + 5) * .9 }); }
});
// dust motes (dry desert air)
const DUST = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0), glow('#fff1c8', 1.2)); island.add(m); DUST.push({ m, p: [CT[0] + (hash(i * 3.1) - .5) * 3, BASE_H + .2 + hash(i * 5.7) * 1.2, CT[1] + (hash(i * 7.9) - .5) * 3], ph: hash(i * 9.1) * TAU }); }
// stone
const stone = M(new THREE.IcosahedronGeometry(.06, 0), mat('#8a7a6a')); island.add(stone);

// ════════ sky keyframes ════════
const DAY = ['#9cc6ea', '#fbe7cf', '#2f93a6', '#93e2d2', '#fff4e2', 2.6, '#eef6fb', '#c8b08c', 1.15, 48, 300, 0];
const HOT = ['#a6cbe8', '#ffe2b8', '#2f93a6', '#9ee6d6', '#fff0d0', 3.0, '#fff4e4', '#d0b48c', 1.2, 58, 300, 0];
const GOLD = ['#8fb6e0', '#ffd39a', '#3a90a8', '#8ad8c8', '#ffcc84', 2.7, '#fff0d8', '#c8a880', 1.1, 18, 230, 0];
const KEYS = [[0, DAY], [27.6, DAY], [28.6, HOT], [30.0, HOT], [31.0, DAY], [S6, DAY], [S6 + 1.5, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const GTY = () => GC.h + .3;
const CAVEV = mid(CV, CT), THROW = mid(SH, CV), PAPV = mid(PAPER, PAPER, CT);
function shot(t) {
  if (t < S1) { const u = seg(t, 0, S1), p = eio(seg(t, 2.6, 4.2));
    return { tg: [lerp(GT[0], CAVEV[0], p), lerp(GTY() + .1, BASE_H + .9, p), lerp(GT[1], CAVEV[1], p)], az: lerp(30, 38, u), el: lerp(30, 22, u), fh: lerp(lerp(2.6, 2.3, u), 3.4, p), hzA: .03, hzB: .3 }; }
  if (t < S2) { const u = eio(seg(t, S1, 7.6)), m = eio(seg(t, 8.0, 9.4));
    return { tg: [lerp(0, mid(SH0, CV)[0], m), lerp(1.0, BASE_H + .6, u), lerp(0, mid(SH0, CV)[1], m)], az: lerp(30, 40, seg(t, S1, S2)), el: lerp(34, 24, u), fh: lerp(lerp(11.5, 8.5, u), 5.0, m), hzA: .05, hzB: .4 }; }
  if (t < S3) { const u = seg(t, S2, S3), p = eio(seg(t, 14.6, 15.4));
    return { tg: [lerp(THROW[0], CAVEV[0], p), BASE_H + lerp(.6, .75, p), lerp(THROW[1], CAVEV[1], p)], az: lerp(32, 40, u), el: lerp(18, 15, u), fh: lerp(3.4, 2.4, p) - u * .15, hzA: .03, hzB: .3 }; }
  if (t < S4) { const u = seg(t, S3, S4), p = eio(seg(t, 22.4, 23.6));
    return { tg: [CT[0] + FWD[0] * .1, BASE_H + lerp(.6, .75, p), CT[1] + FWD[1] * .1], az: lerp(28, 42, u), el: lerp(14, 22, p), fh: lerp(lerp(2.6, 2.3, seg(t, S3, 22.4)), 2.0, p) + seg(t, 27.4, S4) * .6, hzA: .03, hzB: .3 }; }
  if (t < S5) { const u = seg(t, S4, S5), w = eio(seg(t, S4, 31.6)), b = eio(seg(t, 39.2, 40.2));
    const wide = [-.6 * FWD[0], -.6 * FWD[1]];
    return { tg: [lerp(lerp(CT[0], wide[0], w), CT[0], b), lerp(BASE_H + .75, BASE_H + .9, w) - b * .2, lerp(lerp(CT[1], wide[1], w), CT[1], b)], az: lerp(30, 44, u), el: lerp(22, 30, w), fh: lerp(lerp(2.6, 7.6, w), 2.6, b), hzA: .04, hzB: .4 }; }
  if (t < S6) { const u = seg(t, S5, S6), p = eio(seg(t, 42.6, 43.9));
    return { tg: [lerp(CT[0], PAPER[0], p), BASE_H + lerp(.8, .3, p), lerp(CT[1], PAPER[1], p)], az: lerp(36, 30, u), el: lerp(24, 44, p), fh: lerp(lerp(3.2, 3.6, u), 2.6, p), hzA: .03, hzB: .35 }; }
  { const u = seg(t, S6, DUR), p = eio(seg(t, S6, 48.2)), o = eio(seg(t, 49.6, 53.5)); const meet = mid(GT, LOSTEND, SH);
    return { tg: [lerp(lerp(PAPER[0], meet[0], p), 0, o), BASE_H + lerp(.6, .9, p), lerp(lerp(PAPER[1], meet[1], p), 0, o)], az: lerp(34, 46, u), el: lerp(26, 30, p), fh: lerp(lerp(3.0, 4.4, p), 10.5, o), hzA: .05, hzB: .45 }; }
}
let CAM = {};
function cam(t) {
  const s = shot(t); const { tg, az, el, fh } = s;
  // camera shake on "shatter"
  const sh = t > T.shatter && t < T.shatter + .6 ? Math.sin((t - T.shatter) * 70) * Math.exp(-(t - T.shatter) * 8) * .05 * fh : 0;
  const D = Math.max(320, fh * 3), ce = Math.cos(el * DEG);
  camera.position.set(tg[0] + sh + D * ce * Math.sin(az * DEG), tg[1] + D * Math.sin(el * DEG), tg[2] + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg[0] + sh, tg[1], tg[2]);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh / 2; camera.bottom = -fh / 2; camera.near = 1; camera.far = D + fh * 8 + 900; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(el * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = (s.hzA ?? .05) * fh * cot * 1.8 + fw * .4; post.comp.hz1.value = (s.hzB ?? .4) * fh * cot * 1.8 + fw * .6;
  post.tilt.fy.value = .5; post.tilt.band.value = .4;
  CAM = { ...s, fw };
}

// ════════ world state ════════
const _v = new THREE.Vector3();
function update(t) {
  const hook = t < S1;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 1 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  PLANTS.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  ROCKS.forEach((R, i) => { const y = hook ? 0 : riseY(t, T.around + .25 + i * .08, .5); R.g.visible = y !== null; if (y !== null) R.g.position.y = BASE_H + (R.up ?? 0) + y * .5; });
  // main cave: hook glint on "finds", highlight on "cave"
  { const gl = hook ? ss(seg(t, T.finds - .1, T.finds + .4)) * (1 - ss(seg(t, 4.9, S1))) : 0; glint.material.emissiveIntensity = gl * (2 + Math.sin(t * 9)); glint.scale.setScalar(.001 + gl * (1 + .2 * Math.sin(t * 6))); glint.rotation.y = t * 2;
    const hi = t > T.cave - .1 && t < T.tossed ? Math.sin(seg(t, T.cave - .1, T.tossed) * Math.PI) : 0; MAIN.mg.scale.setScalar(1 + hi * .25); }
  // other mouths: hidden until "eleven", then pop one by one with lanterns
  MOUTHS.forEach((mo, i) => { if (i === 0) { mo.lamp.material.emissiveIntensity = t > T.eleven ? 1.6 : 0; return; }
    const tp = T.eleven + (i - 1) * .1; const s = t < S4 ? 0 : popS(t, tp, 8, 15); mo.mg.scale.setScalar(Math.max(.001, s)); mo.mg.visible = s > .01;
    mo.lamp.material.emissiveIntensity = ss(seg(t, tp, tp + .3)) * (1.4 + .3 * Math.sin(t * 7 + i)) * (t < S5 ? 1 : 0); });
  if (t < S4) MOUTHS[0].lamp.material.emissiveIntensity = 0;
  MOUTHS.forEach(mo => { mo.lamp.visible = mo.lamp.material.emissiveIntensity > .01; });
  // shepherd: drops on "shepherd", walks to the throw spot, throws on "tossed"; returns for the finale
  { let vis = !hook && t > T.shepherd - .3, pos = SH, face = CV;
    if (vis && t < S3) { const k = dropK(t, T.shepherd, .3, 3); const w = eio(seg(t, T.searching + .2, 11.3)); pos = [lerp(SH0[0], SH[0], w), lerp(SH0[1], SH[1], w)]; face = t < T.spotted ? GT : CV;
      shep.g.position.set(pos[0], BASE_H + (k ? k.y : 0) + (w > 0 && w < 1 ? Math.abs(Math.sin(t * 12)) * .04 : 0), pos[1]); if (k) shep.g.scale.set(k.sx, k.sy, k.sx); else shep.g.scale.setScalar(1); }
    else if (t >= S6) { vis = true; shep.g.position.set(SH[0], BASE_H + Math.abs(Math.sin(Math.max(0, t - T.goat2) * 8)) * Math.exp(-Math.max(0, t - T.goat2) * 3) * .12, SH[1]); shep.g.scale.setScalar(1); face = t < T.goat2 ? GT : LOSTEND; }
    else vis = false;
    shep.g.visible = vis; if (vis) shep.g.lookAt(face[0], shep.g.position.y, face[1]);
    const thr = seg(t, T.tossed - .35, T.stone); shep.piv.rotation.x = -(.3 + (t < S3 ? Math.sin(thr * Math.PI) * 2.0 : 0) + (t > S6 ? ss(seg(t, T.lost - .3, T.lost)) * 1.2 : 0)); }
  // stone arc
  { const u = seg(t, T.stone - .1, T.inside + .1); stone.visible = u > 0 && u < 1 && t < S3; if (stone.visible) { const m = mouthW(); island.worldToLocal(m); const a = [SH[0], BASE_H + .75, SH[1]];
      stone.position.set(lerp(a[0], m.x, u), lerp(a[1], m.y, u) + Math.sin(u * Math.PI) * .9, lerp(a[2], m.z, u)); stone.rotation.set(t * 9, t * 7, 0); } }
  // echo rings (expected, then gone) on "echo"
  ECHO.forEach((e, i) => { const u = seg(t, T.echo - .1 + i * .18, T.echo + .6 + i * .18); e.visible = u > 0 && u < 1 && t < T.heard; e.scale.setScalar(1 + u * 1.6); e.material.opacity = Math.sin(u * Math.PI) * .7; });
  // shards burst on "shatter"
  { const m = mouthW(); island.worldToLocal(m); SHARDS.forEach(s => { const u = t - T.shatter; s.m.visible = u > 0 && u < 1.1 && t < S3 + .1; if (!s.m.visible) return;
      const dir = [FWD[0] * Math.cos(s.a) + RGT[0] * Math.sin(s.a), FWD[1] * Math.cos(s.a) + RGT[1] * Math.sin(s.a)];
      s.m.position.set(m.x + dir[0] * s.v * u, Math.max(BASE_H + .04, m.y + s.up * u - 4.5 * u * u), m.z + dir[1] * s.v * u); s.m.rotation.set(u * 9 * s.a, u * 7, 0); }); }
  // jars pop on "tall / clay / jars", lid off on the second "jars"
  JARS.forEach((j, i) => { const s = t < S3 ? 0 : popS(t, j.t0, 7, 15); showS(j.g, s);
    if (i === 1) { const u = seg(t, T.jars2 - .05, T.jars2 + .5); j.lid.position.set(eo(u) * .45, .68 * 1.3 + Math.sin(u * Math.PI) * .45 - (u >= 1 ? .68 * 1.3 - .05 : eo(u) * (.68 * 1.3 - .05)), 0); j.lid.rotation.z = -eo(u) * 1.6; } });
  // scroll: rises out of the middle jar on "old", unrolls on "rolled/scrolls"; returns large for "Hebrew Bible"
  { const J = JARS[1].g; const base = [J.position.x, BASE_H + 1.15, J.position.z];
    let vis = t > T.old - .1 && t < S5, rise = eo(seg(t, T.old - .1, T.old + .5)), open = eo(seg(t, T.rolled, T.scrolls + .6)), sc = 1, y = base[1] - (1 - rise) * .7;
    if (t > S4) { const b = eio(seg(t, 39.2, 40.0)); sc = 1 + b * .25; y = base[1] + b * .2; }
    scroll.visible = vis; scroll.position.set(base[0], y + Math.sin(t * 2) * .03, base[2]); scroll.rotation.set(-.15, CAZ, 0); scroll.scale.setScalar(sc);
    const wdt = .08 + open * 1.25; sheet.scale.set(wdt, 1, 1); rodL.position.x = -wdt / 2; rodR.position.x = wdt / 2;
    sheetMat.emissiveIntensity = ss(seg(t, T.scrolls, T.scrolls + .4)) * (1 - ss(seg(t, 24.6, 25.4))) * .35 + (t > S4 ? ss(seg(t, T.hebrew - .1, T.bible + .2)) * .55 : 0); }
  // dust motes in the hot air
  { const on = ss(seg(t, T.dry - .4, T.dry + .4)) * (1 - ss(seg(t, 29.9, S4))); DUST.forEach(d => { d.m.visible = on > .02; d.m.scale.setScalar(on + .001); d.m.position.set(d.p[0] + Math.sin(t * .6 + d.ph) * .2, d.p[1] + ((t * .12 + d.ph) % 1) * .4, d.p[2] + Math.cos(t * .5 + d.ph) * .2); }); }
  // searchers with lanterns
  SEARCH.forEach((p, i) => { const k = t > S4 && t < S5 ? dropK(t, p.t0, .3, 2.5) : null; p.g.visible = !!k; if (!k) return;
    p.g.position.set(p.pos[0], BASE_H + k.y, p.pos[1]); p.g.scale.set(k.sx * .8, k.sy * .8, k.sx * .8); p.g.lookAt(ROCKS[[1, 2, 4, 5][i]].p[0], p.g.position.y, ROCKS[[1, 2, 4, 5][i]].p[1]); p.piv.rotation.x = -1.1; });
  // fragments spill from the caves on "found … thousand"
  FRAG.forEach((f, i) => { const on = t > f.t0 && t < S5; f.m.visible = on; if (!on) return; f.mo.mg.getWorldPosition(_v); island.worldToLocal(_v);
    const u = seg(t, f.t0, f.t0 + .45); const rest = [_v.x + FWD[0] * (.35 + f.off[0] * .5) + RGT[0] * f.off[1], _v.z + FWD[1] * (.35 + f.off[0] * .5) + RGT[1] * f.off[1]];
    const ground = topAt(rest[0], rest[1]); const gy = Math.max(BASE_H, ground.tile.position.y + ground.h) + .015;
    f.m.position.set(lerp(_v.x, rest[0], eo(u)), lerp(_v.y, gy, u * u) + Math.sin(u * Math.PI) * .25, lerp(_v.z, rest[1], eo(u))); f.m.rotation.set(-Math.PI / 2 + (1 - u) * 2, 0, f.rot); });
  // newspaper drops on "advertised", the ad glows on "sale"
  { const s = t - T.advertised + .45; const vis = t > S5 && t < S6 + 1.4; paperG.visible = vis && s > 0;
    if (paperG.visible) { const u = clamp(s / .55); const fall = (1 - eo(u));
      paperG.position.set(PAPER[0], BASE_H + .03 + fall * 3.2, PAPER[1]); paperG.rotation.set(fall * .5, CAZ + Math.PI / 2 - Math.PI / 2 + fall * 1.4, fall * .3);
      const bnc = u >= 1 ? Math.sin((s - .55) * 18) * Math.exp(-(s - .55) * 7) * .04 : 0; paperG.position.y += Math.abs(bnc); paperG.scale.setScalar(1 - (t > S6 ? ss(seg(t, S6 + .8, S6 + 1.4)) : 0) * .999); }
    paperMat.emissiveIntensity = 0; }
  // lost goat: on the cliff in the hook, gone in the middle, comes home in the finale
  { const vis = hook || t >= S6; lost.g.visible = vis;
    if (vis) { let p = GT, y = GTY() - .3 + topAt(GT[0], GT[1]).tile.position.y; let face = CV;
      if (t >= S6) { const u = seg(t, T.looking, T.lost + .3); const e = eio(u); p = [lerp(GT[0], LOSTEND[0], e), lerp(GT[1], LOSTEND[1], e)];
        const gy = lerp(GC.h + topAt(GT[0], GT[1]).tile.position.y, BASE_H, e); y = gy + Math.abs(Math.sin(u * Math.PI * 4)) * .25 * (u > 0 && u < 1 ? 1 : 0); face = u < 1 ? LOSTEND : SH; }
      lost.g.position.set(p[0], y, p[1]); lost.g.scale.setScalar(LOSTS); const yaw = Math.atan2(face[0] - p[0], face[1] - p[1]) - Math.PI / 2; lost.g.rotation.y = hook ? CAZ + .9 : yaw;
      lost.head.rotation.z = hook ? Math.sin(t * 3) * .2 + (t > T.goat && t < T.goat + .5 ? .4 : 0) : 0; } }
  // herd: pops on "searching"; hidden for the cave sequence; back at the end
  HERDG.forEach((gt, i) => { const on = !hook && ((t < S2) || t >= S6); const s = on ? (t < S2 ? popS(t, gt.t0, 8, 15) : popS(t, S6 + i * .1, 8, 15)) : 0; showS(gt.g, s);
    gt.g.position.set(gt.p[0], BASE_H, gt.p[1]); gt.g.rotation.y = gt.yaw + Math.sin(t * .7 + i) * .3; gt.head.rotation.z = Math.sin(t * 2 + i * 2) * .25 - .2; });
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
const iconTop = t => t < S1 ? '#f4efe4' : t < S2 ? '#dcbf86' : t < S3 ? '#2b1b14' : t < S4 ? '#c98a55' : t < S5 ? '#efdcae' : t < S6 ? '#f2eee2' : '#ffd27a';
const SUB_Y = H * .875, SUB_SIZE = 50;
const TILES = [
  { t0: T.nineteen, t1: 7.4, text: '1947', size: 130 },
  { t0: T.dead, t1: 11.1, text: 'THE DEAD SEA', size: 96 },
  { t0: T.shatter, t1: 18.3, text: 'CRASH!', size: 120 },
  { t0: T.two, t1: 27.3, text: '2,000 YEARS OLD', size: 96 },
  { t0: T.eleven, t1: 34.3, text: '11 CAVES', size: 120 },
  { t0: T.thousand, t1: 36.95, text: '~1,000 TEXTS', size: 110 },
  { t0: T.oldest, t1: 40.6, text: 'OLDEST KNOWN COPIES', size: 84 },
  { t0: T.years2, t1: 43.2, text: '1954', size: 130 },
  { t0: T.sale, t1: 46.2, text: 'FOR SALE', size: 120 },
];
let TXT = [];
function hud(t, tc) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 190;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 120, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 200, y0: y - (d.size ?? 120), x1: 1720, y1: y + 20 }); }
  const v = CUES.find(c => tc >= c.t0 && tc < c.t1);
  if (v && t < TITLE + 1.2) {
    const al = ss(seg(tc, v.t0, v.t0 + .12)) * (1 - ss(seg(tc, v.t1 - .1, v.t1)));
    g.save(); g.globalAlpha = al; g.font = `600 ${SUB_SIZE}px Quicksand`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lines = wrap(v.text, 1500); const lh = SUB_SIZE * 1.22; const y0 = SUB_Y - (lines.length - 1) * lh / 2;
    hexIcon(W / 2, y0 - lh * .95, 18, iconTop(t));
    g.shadowColor = 'rgba(15,20,45,.75)'; g.shadowBlur = 16; g.shadowOffsetY = 3; g.fillStyle = '#fffdf6';
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  if (t >= TITLE) {
    riseText(t, TITLE, 'THE LOST GOAT', 170, 96, 8, 1, false, .045);
    riseText(t, TITLE + .5, 'THAT FOUND THE DEAD SEA SCROLLS', 262, 62, 6, 1, true, .03);
    TXT.push({ id: 'title', text: 'THE LOST GOAT THAT FOUND THE DEAD SEA SCROLLS', x0: 200, y0: 70, x1: 1720, y1: 290 });
  }
}

// ════════ render ════════
function render(t) {
  const sk = skyAt(t);
  cam(t);
  const night = sk.night, amp = 1 + night * .3;
  sea.U.uTime.value = t; sea.U.uAmp.value = amp; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.U.uFoam.value.set('#ffffff');
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  const se = sk.el * DEG, sa = sk.az * DEG;
  sun.color.copy(sk.sun); sun.intensity = sk.sunI;
  const wide = CAM.fh > 6;
  sun.target.position.set(wide ? CAM.tg[0] : CAM.tg[0], 0, wide ? CAM.tg[2] : CAM.tg[2]);
  sun.position.set(sun.target.position.x + Math.cos(se) * Math.sin(sa) * 70, Math.sin(se) * 70, sun.target.position.z + Math.cos(se) * Math.cos(sa) * 70);
  const ext = wide ? 26 : 12; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor);
  post.comp.stars.value = 0; post.comp.starOff.value = CAM.az / 60; post.comp.time.value = t;
  const gd = post.grade;
  gd.sat.value = 1.05; gd.contrast.value = .07; gd.lift.value.setRGB(.018, .016, .024);
  gd.vig.value = .16;
  post.bloom.strength = .28;
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg[0], CAM.tg[2]); sea.U.uSpanF.value = Math.max(CAM.fh, CAM.fw) / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = night; }
  update(t);
  post.composer.render();
  hud(t, t);
}
window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => TXT;
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 50px Quicksand'); await document.fonts.load('700 64px "Josefin Sans"');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
