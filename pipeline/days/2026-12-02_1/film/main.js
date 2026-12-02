// Liberty Almost Had Nowhere to Stand — Low-poly Isometric Island, 1080×1920, voice-locked (no music, no foley)
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, hash, TAU } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1);
const DUR = 32.8;
const DEG = Math.PI / 180, SQ3 = Math.sqrt(3);
const CUES = await (await fetch('cues.json')).json();

// word-locked times (../words.json)
const T = {
  statue: .38, liberty: 1.09, nowhere: 2.44, stand: 3.09, france: 4.11, copper: 4.93, statue2: 5.36, america: 6.44, build: 7.46, pedestal: 7.93,
  y1885: 9.15, money: 10.72, ran: 11.08, giant: 12.19, waited: 12.68, packed: 13.35, crates: 13.94, then: 14.98, newspaper: 15.65,
  pulitzer: 17.16, promised: 18.02, print: 18.59, every: 19.02, name: 19.85, more: 20.75, one: 21.17, people: 22.71, gave: 23.08,
  small: 24.85, change: 25.16, today: 26.31, lady: 26.94, liberty2: 27.29, stands: 28.06, pocket: 28.95, money2: 29.40, strangers: 29.92,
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

// ════════ the island (Bedloe's Island, New York harbour) ════════
const island = new THREE.Group(); scene.add(island);
const CELLS = [];
const BASE_H = .4;
const S2 = at(.2, -2.9);       // where the copper statue waits
const NP = at(2.6, .2);        // the newspaper lands here, toward the camera
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const d = hdist(q, r); if (d > 5) continue;
  if (d === 5 && hash(q * 3.1 + r * 7.7) < .3) continue;
  const [x, z] = hex2w(q, r); const hh = hash(q * 17.1 + r * 5.9);
  const nearS = Math.hypot(x - S2[0], z - S2[1]) < 1.7;
  const kind = d === 5 ? 'sand' : d <= 1 || nearS ? 'plaza' : (hh > .75 ? 'path' : 'grass');
  const h = kind === 'sand' ? .1 + hh * .04 : kind === 'plaza' ? BASE_H : .32 + hh * .1;
  const top = kind === 'sand' ? jit(PAL.sandTop, (hh - .5) * .06) : kind === 'plaza' || kind === 'path' ? jit(PAL.path, (hh - .5) * .05) : jit(hh > .5 ? PAL.grass : PAL.grass2, (hh - .5) * .08);
  const tile = hexPrism(.97, h, top, kind === 'sand' ? PAL.sandSide : PAL.earth); tile.position.set(x, 0, z); island.add(tile);
  CELLS.push({ q, r, d, x, z, h, kind, tile, rise: T.france - .1 + d * .12 + hh * .2, hh });
}

// —— star fort (Fort Wood) + pedestal ——
const fort = new THREE.Group(); {
  for (let k = 0; k < 2; k++) { const b = M(new THREE.BoxGeometry(2.3, .35, 2.3), mat(k ? PAL.stone2 : PAL.stone)); b.position.y = .175 + k * .002; b.rotation.y = k * Math.PI / 4 + CAZ; fort.add(b); }
}
fort.position.y = BASE_H; island.add(fort);
const FORT_H = BASE_H + .35, PED_H = 2.3;
const ped = new THREE.Group(); {
  const g1 = new THREE.BoxGeometry(1.25, 1, 1.25); g1.translate(0, .5, 0);
  const body = M(g1, mat(PAL.granite)); body.userData.body = true; ped.add(body);
  ped.userData.body = body;
}
ped.position.y = FORT_H; ped.rotation.y = CAZ; island.add(ped);
const pedCap = new THREE.Group(); { const c = M(new THREE.BoxGeometry(1.45, .16, 1.45), mat(PAL.granite2)); c.position.y = .08; pedCap.add(c); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = M(new THREE.BoxGeometry(x ? .03 : .5, .36, z ? .03 : .5), mat('#a89c86')); w.position.set(x * .63, -.45, z * .63); pedCap.add(w); } }
pedCap.rotation.y = CAZ; island.add(pedCap);

// —— the statue ——
const stMat = new THREE.MeshStandardMaterial({ color: '#b8733a', flatShading: true, roughness: .6, metalness: .25, emissive: '#ff4a3a', emissiveIntensity: 0, transparent: true });
const flameMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb03a', emissiveIntensity: 1.2, flatShading: true });
const statue = new THREE.Group(); {
  const robe = M(new THREE.CylinderGeometry(.34, .62, 2.0, 7), stMat); robe.position.y = 1.0; statue.add(robe);
  const torso = M(new THREE.CylinderGeometry(.27, .35, .62, 7), stMat); torso.position.y = 2.3; statue.add(torso);
  const head = M(new THREE.IcosahedronGeometry(.2, 0), stMat); head.position.y = 2.8; statue.add(head);
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .38; const sp = M(new THREE.ConeGeometry(.045, .26, 4), stMat); sp.position.set(Math.cos(a) * .2, 2.95, Math.sin(a) * .2 * -1 + .02); sp.rotation.z = -Math.cos(a) * .9; sp.rotation.x = Math.sin(a) * .9; statue.add(sp); }
  const arm = M(new THREE.CylinderGeometry(.07, .09, 1.05, 5), stMat); arm.position.set(.34, 3.0, 0); arm.rotation.z = -.22; statue.add(arm);
  const torch = M(new THREE.ConeGeometry(.12, .22, 6), stMat); torch.rotation.x = Math.PI; torch.position.set(.46, 3.58, 0); statue.add(torch);
  const flame = M(new THREE.IcosahedronGeometry(.11, 0), flameMat, false); flame.position.set(.46, 3.76, 0); flame.scale.y = 1.4; statue.add(flame); statue.userData.flame = flame;
  const tab = M(new THREE.BoxGeometry(.28, .42, .08), stMat); tab.position.set(-.36, 2.15, .12); tab.rotation.z = .3; statue.add(tab);
}
statue.scale.setScalar(.92); island.add(statue);
const STATUE_H = 3.9 * .92;
const torchLight = new THREE.PointLight('#ffc060', 0, 0, 1.4); scene.add(torchLight);

// —— coin stack (the fund) ——
const coinGeo = new THREE.CylinderGeometry(.16, .16, .05, 10);
const coinMat = new THREE.MeshStandardMaterial({ color: '#e8b84a', flatShading: true, roughness: .35, metalness: .6, emissive: '#7a5a10', emissiveIntensity: .25 });
const STACK = []; const SP = at(.9, 1.5);
for (let i = 0; i < 9; i++) { const c = M(coinGeo, coinMat); c.position.set(SP[0] + (hash(i) - .5) * .04, BASE_H + .03 + i * .055, SP[1] + (hash(i * 2) - .5) * .04); island.add(c); STACK.push(c); }

// —— crates ——
const CRATES = []; {
  const spots = [[0, 0, 0], [.55, .1, 0], [-.5, .05, 0], [.1, -.55, 0], [.05, .45, 0], [.25, -.1, 1], [-.25, .25, 1]];
  spots.forEach(([f, r, lv], i) => { const g = new THREE.Group(); const b = M(new THREE.BoxGeometry(.5, .42, .5), mat(jit('#c89a62', (hash(i) - .5) * .12))); b.position.y = .21; g.add(b);
    for (const y of [.06, .36]) { const sl = M(new THREE.BoxGeometry(.53, .05, .53), mat('#9a6e42')); sl.position.y = y; g.add(sl); }
    const p = at(f, r); g.position.set(S2[0] + p[0], BASE_H + lv * .42, S2[1] + p[1]); g.rotation.y = CAZ + (hash(i * 5) - .5) * .4; island.add(g); CRATES.push({ g, t0: T.waited + .2 + i * .17 }); });
}

// —— the newspaper ——
const npc = document.createElement('canvas'); npc.width = 512; npc.height = 680; const nx = npc.getContext('2d');
const npTex = new THREE.CanvasTexture(npc); npTex.colorSpace = THREE.SRGBColorSpace;
const NAMES = ['A. KELLY ... 10¢', 'M. ROSSI ... 25¢', 'SCHOOL CLASS 4B ... $1.35', 'J. COHEN ... 5¢', 'A LITTLE GIRL ... 60¢', 'H. OLSEN ... 50¢', 'T. BYRNE ... 15¢', 'L. WEISS ... $1', 'A NEWSBOY ... 2¢', 'E. MÜLLER ... 30¢'];
let npShown = -1;
function drawPaper(n) {
  if (n === npShown) return; npShown = n;
  nx.fillStyle = '#f4ecd8'; nx.fillRect(0, 0, 512, 680);
  nx.fillStyle = '#2a2622'; nx.textAlign = 'center';
  nx.font = '700 64px "Josefin Sans"'; nx.fillText('THE WORLD', 256, 78);
  nx.fillRect(28, 94, 456, 4); nx.font = '600 20px Quicksand'; nx.fillText('NEW YORK  ·  1885  ·  2 CENTS', 256, 124); nx.fillRect(28, 136, 456, 2);
  nx.font = '700 40px "Josefin Sans"'; nx.fillText('A PEDESTAL', 256, 188); nx.fillText('FOR LIBERTY!', 256, 232);
  nx.font = '600 21px Quicksand'; nx.fillText('Every donor printed here', 256, 268); nx.fillRect(60, 284, 392, 2);
  nx.textAlign = 'left'; nx.font = '600 23px Quicksand';
  for (let i = 0; i < NAMES.length; i++) { const y = 322 + i * 34; if (i < n) { nx.fillStyle = '#2a2622'; nx.fillText(NAMES[i], 52, y); } else { nx.fillStyle = '#d8ccb0'; nx.fillRect(52, y - 14, 320 - (i * 37 % 90), 10); } }
  npTex.needsUpdate = true;
}
const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshStandardMaterial({ map: npTex, roughness: 1, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: npTex, emissiveIntensity: .35 }));
paper.castShadow = true; scene.add(paper);

// —— trees ——
function makeTree(kind, s) {
  const g = new THREE.Group();
  const tr = M(new THREE.CylinderGeometry(.04 * s, .06 * s, .3 * s, 5), mat(PAL.trunk)); tr.position.y = .15 * s; g.add(tr);
  if (kind === 'pine') { const c = M(new THREE.ConeGeometry(.28 * s, .85 * s, 6), mat(PAL.pine[(s * 10 | 0) % 2])); c.position.y = .68 * s; g.add(c); }
  else { const c = M(new THREE.IcosahedronGeometry(.3 * s, 0), mat(PAL.leaf[(s * 13 | 0) % 3])); c.position.y = .5 * s; g.add(c); }
  return g;
}
const TREES = [], PEOPLE = [];
function person(body, s = 1) {
  const g = new THREE.Group();
  const b = M(new THREE.ConeGeometry(.11 * s, .32 * s, 6), mat(body)); b.position.y = .16 * s; g.add(b);
  const hd = M(new THREE.IcosahedronGeometry(.075 * s, 0), mat('#f1c9a5')); hd.position.y = .38 * s; g.add(hd);
  return g;
}
const PCOL = ['#e0525a', '#5a8fe0', '#e0c35a', '#7ac06a', '#c06ab0', '#5ac0b8', '#f08a4a', '#4a5a9e'];
CELLS.forEach((c, i) => {
  if (c.kind === 'sand' || c.kind === 'plaza') return;
  const hh = hash(i * 3.3);
  if (c.kind === 'grass' && hh < .4 && c.d >= 3) { const tr = makeTree(hh > .3 ? 'pine' : 'round', .8 + hash(i * 1.7) * .4); tr.position.set(c.x + .3, c.h, c.z - .2); island.add(tr); TREES.push({ g: tr, cell: c, t0: T.france + .5 + hash(i + 5) * .9 }); }
  const n = c.d >= 4 ? 2 : 1;
  for (let k = 0; k < n; k++) { const p = person(PCOL[(i + k * 3) % 8], 1.05); const ox = (hash(i * 7 + k) - .5) * .9, oz = (hash(i * 9 + k) - .5) * .9; p.position.set(c.x + ox, c.h, c.z + oz); p.lookAt(0, c.h, 0); island.add(p); PEOPLE.push({ g: p, cell: c, ox, oz, t0: T.people - .35 + hash(i * 11 + k) * .9 }); }
});
// flying coins: donor → pedestal top
const FLY = []; for (let i = 0; i < 40; i++) { const c = M(coinGeo, coinMat, false); scene.add(c); FLY.push({ c, p: PEOPLE[(i * 7) % PEOPLE.length], t0: T.gave + i * .065 }); }

// ════════ sky keyframes ════════
const DAY = ['#9fc9ec', '#fde9d6', '#3aa3b8', '#86e0d2', '#fff4e2', 2.6, '#eef6fb', '#c6b89c', 1.15, 48, 300, 0];
const GREY = ['#8fa0b4', '#d6d2cc', '#3a7f96', '#7fc0b8', '#e6e2dc', 1.5, '#dfe6ee', '#a8a090', 1.05, 40, 300, 0];
const GOLD = ['#8fb6e0', '#ffd79a', '#3a98b0', '#8ad8c8', '#ffd08a', 2.7, '#fff0d8', '#c8a888', 1.1, 20, 230, 0];
const KEYS = [[0, DAY], [10.5, DAY], [11.6, GREY], [14.6, GREY], [15.6, DAY], [26.0, DAY], [27.4, GOLD], [DUR, GOLD]];
const C = h => new THREE.Color(h);
const SK = KEYS.map(([t, k]) => ({ t, zen: C(k[0]), hor: C(k[1]), deep: C(k[2]), shal: C(k[3]), sun: C(k[4]), sunI: k[5], hs: C(k[6]), hg: C(k[7]), hI: k[8], el: k[9], az: k[10], night: k[11] }));
function mixSky(a, b, u) { const o = {}; for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u); for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u); return o; }
function skyAt(t) { let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++; const a = SK[i], b = SK[i + 1]; return mixSky(a, b, ss(seg(t, a.t, b.t))); }

// ════════ camera ════════
const MIDC = [(S2[0] + SP[0]) / 2, (S2[1] + SP[1]) / 2];
function shot(t) {
  if (t < 4.0) { const u = seg(t, 0, 4.0); return { tg: [0, lerp(4.6, 4.3, eio(u)), 0], az: lerp(22, 40, u), el: lerp(14, 18, u), fh: lerp(8.6, 9.8, eio(u)), hzA: .03, hzB: .35 }; }
  if (t < 8.9) { const u = seg(t, 4.0, 8.9); return { tg: [lerp(0, MIDC[0] * .5, eio(u)), lerp(1.2, 1.7, eio(u)), lerp(0, MIDC[1] * .5, eio(u))], az: lerp(28, 46, eio(u)), el: lerp(38, 28, eio(u)), fh: lerp(17, 12.5, eio(u)), hzA: .06, hzB: .45 }; }
  if (t < 14.9) { const u = seg(t, 8.9, 14.9); return { tg: [lerp(MIDC[0] * .5, S2[0] * .7, eio(u)), lerp(1.7, 1.5, u), lerp(MIDC[1] * .5, S2[1] * .7, eio(u))], az: lerp(46, 66, eio(u)), el: lerp(28, 24, u), fh: lerp(12.5, 9.5, eio(u)), hzA: .04, hzB: .4 }; }
  if (t < 20.7) { const u = seg(t, 14.9, 20.7); const z = eio(seg(t, 14.9, 15.8)); return { tg: [lerp(S2[0] * .7, NP[0] * .8, z), lerp(1.5, 2.3, z), lerp(S2[1] * .7, NP[1] * .8, z)], az: lerp(66, 36, z) - u * 4, el: lerp(24, 12, z), fh: lerp(9.5, 6.4, z) - u * .4, hzA: .03, hzB: .3 }; }
  if (t < 26.3) { const u = seg(t, 20.7, 26.3); const z = eio(seg(t, 20.7, 21.9)); return { tg: [lerp(NP[0] * .8, 0, z), lerp(2.3, 1.6, z), lerp(NP[1] * .8, 0, z)], az: lerp(32, 60, eio(u)), el: lerp(12, 34, z), fh: lerp(6, 14.5, z), hzA: .06, hzB: .45 }; }
  { const u = seg(t, 26.3, DUR), p = eio(seg(t, 26.3, 30.5)); return { tg: [0, lerp(3.2, 3.9, p), 0], az: lerp(56, 30, eio(u)), el: lerp(30, 20, p), fh: lerp(11, 14.5, p), hzA: .05, hzB: .45 }; }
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
function pedK(t) {   // pedestal height 0..1
  if (t < 4) return 1 - ss(seg(t, T.nowhere, T.nowhere + .7));
  if (t < T.pedestal) return 0;
  const stub = .3 * popS(t, T.pedestal, 7, 14);
  return t < T.gave ? stub : lerp(.3, 1, ss(seg(t, T.gave + .3, T.today - .2)));
}
const COPPER = new THREE.Color('#b8733a'), GREEN = new THREE.Color('#7fc2a8');
function update(t) {
  const hook = t < 4;
  for (const c of CELLS) { const y = hook ? 0 : riseY(t, c.d <= 1 ? -1 : c.rise); if (y === null) { c.tile.visible = false; continue; } c.tile.visible = true; c.tile.position.y = y; }
  TREES.forEach(h => { const s = hook ? 1 : popS(t, h.t0, 8, 15); showS(h.g, s); h.g.position.y = h.cell.tile.position.y + h.cell.h; });
  // pedestal
  const pk = pedK(t); const ph = PED_H * pk;
  ped.visible = ph > .01; ped.userData.body.scale.y = Math.max(.001, ph);
  pedCap.visible = ph > .01; pedCap.position.y = FORT_H + ph;
  // statue
  let sv = true, sx = 0, sy = 0, sz = 0, ky = 1, kx = 1, tilt = 0;
  if (hook) { sy = FORT_H + PED_H + Math.sin(t * 2) * .04 * ss(seg(t, T.nowhere, T.stand)); tilt = Math.sin(t * 5) * .05 * ss(seg(t, T.nowhere, T.stand)); }
  else if (t < T.today - .4) {
    const k = dropK(t, T.statue2, .3, 4); if (!k) sv = false; else { sx = S2[0]; sz = S2[1]; sy = BASE_H + k.y; ky = k.sy; kx = k.sx; }
    const out = ss(seg(t, T.giant, T.waited + .3)); ky *= 1 - out; kx *= 1 - out; if (out > .99) sv = false;
  } else { const k = dropK(t, T.today, .4, 5); sy = FORT_H + PED_H + (k ? k.y : 0); if (k) { ky = k.sy; kx = k.sx; } }
  statue.visible = sv; statue.position.set(sx, sy, sz); statue.scale.set(.92 * Math.max(.001, kx), .92 * Math.max(.001, ky), .92 * Math.max(.001, kx)); statue.rotation.set(0, CAZ - .2, tilt);
  stMat.color.copy(COPPER).lerp(GREEN, hook ? 1 : ss(seg(t, T.liberty2 - .2, T.liberty2 + 1.2)));
  const gk = hook ? ss(seg(t, T.nowhere, T.nowhere + .3)) * (1 - ss(seg(t, 3.6, 4))) : 0;
  stMat.emissiveIntensity = gk * (.45 + .35 * Math.sin(t * 22)); stMat.opacity = 1;
  const fl = statue.userData.flame; fl.scale.set(1 + .1 * Math.sin(t * 13), 1.4 + .2 * Math.sin(t * 9), 1);
  const lit = t > T.today ? 1 : 0;
  flameMat.emissiveIntensity = 1.2 + lit * (.8 + .3 * Math.sin(t * 7));
  torchLight.position.set(statue.position.x + .3, statue.position.y + 3.6, statue.position.z); torchLight.intensity = lit * 6 * ss(seg(t, T.lady, T.lady + .8));
  // coin stack: pops with the pedestal stub, coins vanish top-down on "ran out"
  STACK.forEach((c, i) => { const inS = popS(t, T.pedestal + .2 + i * .04, 9, 15); const outS = 1 - ss(seg(t, T.ran + (8 - i) * .1, T.ran + (8 - i) * .1 + .15)); const s = hook ? 0 : inS * outS; showS(c, s); c.rotation.y = i; });
  // crates
  CRATES.forEach(c => { const s = popS(t, c.t0, 8, 15) * (1 - ss(seg(t, T.today - .5, T.today - .1))); showS(c.g, hook ? 0 : s); });
  // newspaper: falls in, faces camera, prints names, flies off
  { const s = t - T.newspaper; const out = ss(seg(t, T.more - .2, T.more + .4));
    if (s < -.5 || out >= 1) paper.visible = false;
    else { paper.visible = true; const fall = s < 0 ? Math.pow(-s / .5, 2) * 7 : Math.abs(Math.sin(s * 10)) * Math.exp(-s * 8) * .2;
      paper.position.set(NP[0], BASE_H + .42 + 1.6 + fall + out * 6, NP[1]); paper.rotation.set(-.05 + (s < 0 ? -s * .8 : 0), CAZ + Math.sin(s * 2) * .04, (s < 0 ? s * .5 : 0) + out * .6); paper.scale.setScalar(1 - out * .3);
      drawPaper(Math.floor(clamp(seg(t, T.every - .1, T.more - .4)) * NAMES.length + .001)); } }
  // donors
  PEOPLE.forEach(p => { const s = popS(t, p.t0, 8, 15); showS(p.g, hook ? 0 : s); p.g.position.y = p.cell.tile.position.y + p.cell.h + Math.abs(Math.sin((t - p.t0) * 6)) * .05 * clamp(seg(t, T.gave, T.gave + .2)) * (1 - clamp(seg(t, T.today, T.today + .3))); });
  FLY.forEach(f => { const s = t - f.t0, d = .8; if (s < 0 || s > d || hook) { f.c.visible = false; return; } f.c.visible = true; const u = s / d; const P = f.p.g.position; const top = FORT_H + ph + .2;
    f.c.position.set(lerp(P.x, 0, u), lerp(P.y + .6, top, u) + Math.sin(u * Math.PI) * 1.8, lerp(P.z, 0, u)); f.c.rotation.set(s * 9, s * 5, 0); f.c.scale.setScalar(1 - u * .4); });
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
const iconTop = t => t < 8.9 ? '#9bcb6e' : t < 14.9 ? '#c89a62' : t < 20.7 ? '#f4ecd8' : t < 26.3 ? '#e8b84a' : '#7fc2a8';
const SUB_Y = H * .85, SUB_SIZE = 58;
const TILES = [
  { t0: T.france, t1: 6.2, text: 'FRANCE', size: 130 },
  { t0: T.pedestal, t1: 8.95, text: 'PEDESTAL', size: 116 },
  { t0: T.y1885, t1: 10.9, text: '1885' },
  { t0: T.ran, t1: 12.4, text: 'NO MONEY', size: 120 },
  { t0: T.pulitzer, t1: 18.95, text: 'PULITZER', size: 120 },
  { t0: T.one, t1: 22.9, text: '120,000', size: 150 },
  { t0: T.small, t1: 26.2, text: 'SMALL CHANGE', size: 96 },
];
let TXT = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (QS.get('nohud')) return;
  const DY = 330;
  for (const d of TILES) if (t >= d.t0 && t < d.t1) { const y = d.y ?? DY; riseText(t, d.t0, d.text, y, d.size ?? 150, 10, 1 - ss(seg(t, d.t1 - .2, d.t1)), d.wl ?? true, .05); TXT.push({ id: 'tile', text: d.text, x0: 120, y0: y - (d.size ?? 150), x1: 960, y1: y + 20 }); }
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
  if (t >= T.money2) {
    riseText(t, T.money2, 'LIBERTY ALMOST HAD', 250, 80, 8, 1, false, .04);
    riseText(t, T.money2 + .7, 'NOWHERE TO STAND', 352, 80, 8, 1, true, .04);
    TXT.push({ id: 'title', text: 'LIBERTY ALMOST HAD NOWHERE TO STAND', x0: 60, y0: 160, x1: 1020, y1: 390 });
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
await document.fonts.load('600 92px "Josefin Sans"'); await document.fonts.load('600 58px Quicksand'); await document.fonts.load('700 64px "Josefin Sans"'); drawPaper(0);
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
