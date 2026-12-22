import * as THREE from 'three';
import { canvasTex, card, glowSprite } from './props.js';
import { rng } from './textures.js';

// ======================================================================
// 2026-12-22 props: giant 15/70 film, projector, platters, trophy, theatre.
// All generic and procedural (no logos, no film imagery from any real movie).
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (r, h, mat, p = [0, 0, 0], rot = [0, 0, 0], seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(...p); m.rotation.set(...rot); return m; };

// a generic cartoon desert picture (sun, dunes, a tiny traveller); v picks a variant
export function drawDesert(c, x, y, W, H, v = 0) {
  c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip();
  const pal = [['#f39a3a', '#ffd890'], ['#e8743a', '#ffc070'], ['#f6b04a', '#fff0b0'], ['#d8603a', '#ffb070']][v % 4];
  const sky = c.createLinearGradient(0, y, 0, y + H); sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]); c.fillStyle = sky; c.fillRect(x, y, W, H);
  c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x + W * (0.25 + 0.15 * (v % 3)), y + H * (0.3 + 0.03 * v), H * 0.13, 0, 7); c.fill();
  const cols = ['#d98a3c', '#c4702a', '#a85a22'];
  for (let k = 0; k < 3; k++) { c.fillStyle = cols[k]; c.beginPath(); c.moveTo(x, y + H); for (let i = 0; i <= 40; i++) { const xx = x + W * i / 40; c.lineTo(xx, y + H * (0.58 + k * 0.13) + Math.sin(i * 0.35 + k * 2 + v) * H * 0.06); } c.lineTo(x + W, y + H); c.fill(); }
  c.fillStyle = '#3a2216'; const px = x + W * (0.55 + 0.04 * v), py = y + H * 0.74; c.fillRect(px, py - H * 0.07, W * 0.012, H * 0.07); c.beginPath(); c.arc(px + W * 0.006, py - H * 0.085, H * 0.018, 0, 7); c.fill();
  c.restore();
}

// one tile of horizontal 15/70 film: frame image between two perforation rows. 4 frames per texture.
let _filmTex;
export function filmTexture() {
  if (_filmTex) return _filmTex;
  const t = canvasTex(2048, 512, (c, W, H) => {
    c.fillStyle = '#2a1c14'; c.fillRect(0, 0, W, H);
    const fw = W / 4;
    for (let f = 0; f < 4; f++) {
      const x0 = f * fw;
      drawDesert(c, x0 + fw * 0.02, H * 0.13, fw * 0.96, H * 0.74, f);
      c.fillStyle = '#efe6d8';
      for (let p = 0; p < 15; p++) { const px = x0 + (p + 0.5) * fw / 15 - fw * 0.017; c.fillRect(px, H * 0.035, fw * 0.034, H * 0.055); c.fillRect(px, H * 0.91, fw * 0.034, H * 0.055); }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return (_filmTex = t);
}
const filmMat = (glow = 0.55) => { const tex = filmTexture().clone(); tex.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(glow, glow, glow), roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide }); };

// a straight strip of film: length L along x, height h (film width). .scroll(frames) moves the picture
export function filmStrip(L = 3, h = 0.4, glow = 0.55) {
  const mat = filmMat(glow);
  const frames = L / h; mat.map.repeat.set(frames / 4, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, h), mat);
  m.scroll = f => { mat.map.offset.x = f / 4; };
  m.castShadow = true;
  return m;
}

// a flat ribbon of film lying along a curve (points in world units); width w
export function ribbon(points, w = 1, { lift = 0.03, glow = 0.45, samples = 600 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const P = curve.getSpacedPoints(samples);
  const pos = [], uv = [], idx = []; let s = 0;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], n = P[Math.min(i + 1, P.length - 1)], q = P[Math.max(i - 1, 0)];
    const tan = n.clone().sub(q).normalize(); const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2);
    if (i > 0) s += p.distanceTo(P[i - 1]);
    pos.push(p.x + side.x, p.y + lift, p.z + side.z, p.x - side.x, p.y + lift, p.z - side.z);
    uv.push(s / w / 4, 0, s / w / 4, 1);
    if (i < P.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = filmMat(glow);
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
  m.scroll = f => { mat.map.offset.x = f / 4; };
  m.length = s; m.curve = curve;
  return m;
}

// a single film frame on a stand (picture w x h), like a sign; kind '35' (with side perfs) or 'imax'
export function frameCard(w, h, v = 1) {
  const g = card(w * 1.08, h * 1.5, (c, W, H) => {
    c.fillStyle = '#2a1c14'; c.fillRect(0, 0, W, H);
    drawDesert(c, W * 0.04, H * 0.16, W * 0.92, H * 0.68, v);
    c.fillStyle = '#efe6d8'; const n = 10; for (let p = 0; p < n; p++) { const px = (p + 0.5) * W / n - W * 0.02; c.fillRect(px, H * 0.04, W * 0.04, H * 0.07); c.fillRect(px, H * 0.89, W * 0.04, H * 0.07); }
  }, { emissive: true, px: 768 });
  return g;
}

// a cartoon film projector. Lens points +z. Film runs horizontally (along x) through the gate at y=gateY.
export function projector() {
  const g = new THREE.Group();
  const body = std(0x3c5f86, { roughness: 0.45, metalness: 0.3 }), dark = std(0x22262c, { roughness: 0.4, metalness: 0.5 }), chrome = std(0xd0d4d8, { roughness: 0.2, metalness: 0.9 });
  g.add(box(1.6, 1.0, 1.0, body, [0, 0.5, 0]));            // base cabinet
  g.add(box(1.3, 0.75, 0.9, body, [0, 1.45, -0.05]));     // head
  g.add(box(1.34, 0.08, 0.94, dark, [0, 1.06, -0.05]));
  const lamp = cyl(0.33, 0.9, std(0x9aa4ae, { roughness: 0.35, metalness: 0.7 }), [0, 1.5, -0.85], [Math.PI / 2, 0, 0]); g.add(lamp); // lamphouse behind
  g.add(cyl(0.09, 0.7, dark, [0, 2.15, -0.95], [0, 0, 0], 16)); // chimney
  g.add(cyl(0.12, 0.08, dark, [0, 2.52, -0.95], [0, 0, 0], 16));
  const lens = cyl(0.13, 0.42, dark, [0.15, 1.45, 0.58], [Math.PI / 2, 0, 0]); g.add(lens);
  g.add(cyl(0.15, 0.06, chrome, [0.15, 1.45, 0.8], [Math.PI / 2, 0, 0]));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d0, toneMapped: false })); glass.position.set(0.15, 1.45, 0.835); g.add(glass);
  // rollers on the front face
  for (const x of [-0.55, 0.55]) { g.add(cyl(0.09, 0.08, chrome, [x, 1.45, 0.41], [Math.PI / 2, 0, 0], 20)); }
  // dials
  const dm = new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false });
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), dm); d.position.set(-0.5 + i * 0.25, 0.7, 0.505); g.add(d); }
  const lampWin = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); lampWin.position.set(0.335, 1.5, -0.85); lampWin.rotation.y = Math.PI / 2; g.add(lampWin);
  g.lampWin = lampWin; g.glass = glass; g.gateY = 1.45; g.gateZ = 0.47;
  return shadow(g);
}

// a wound pack of film on a horizontal platter. r = outer radius (m)
let _woundTex;
function woundTex() {
  if (_woundTex) return _woundTex;
  return (_woundTex = canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = '#3a271a'; c.fillRect(0, 0, W, H); const r = rng(4);
    for (let i = 0; i < 160; i++) { c.strokeStyle = r() < 0.5 ? 'rgba(20,10,5,0.35)' : 'rgba(120,90,60,0.25)'; c.lineWidth = 1 + r() * 1.5; c.beginPath(); c.arc(W / 2, H / 2, W * 0.09 + i * W * 0.0025, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(255,240,210,0.08)'; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, W / 2, -0.6, 0.1); c.fill();
  }));
}
export function platter(r = 0.86, { stand = true, packH = 0.07 } = {}) {
  const g = new THREE.Group();
  const metal = std(0xb8c0c8, { roughness: 0.3, metalness: 0.8 }), dark = std(0x2a2e34, { roughness: 0.4, metalness: 0.5 });
  const y0 = stand ? 0.75 : 0;
  if (stand) { g.add(cyl(0.06, y0, dark, [0, y0 / 2, 0], [0, 0, 0], 14)); g.add(cyl(0.35, 0.04, dark, [0, 0.02, 0], [0, 0, 0], 24)); }
  g.add(cyl(r + 0.04, 0.025, metal, [0, y0, 0], [0, 0, 0], 64));
  const side = std(0x2e1f15, { roughness: 0.45 });
  const top = new THREE.MeshStandardMaterial({ map: woundTex(), roughness: 0.4 });
  const pack = new THREE.Mesh(new THREE.CylinderGeometry(r, r, packH, 72, 1), [side, top, top]); pack.position.y = y0 + 0.0125 + packH / 2; g.add(pack);
  g.add(cyl(0.1, packH + 0.04, metal, [0, y0 + packH / 2 + 0.02, 0], [0, 0, 0], 20));
  g.pack = pack; g.topY = y0 + 0.0125 + packH;
  return shadow(g);
}

// a golden trophy cup, ~h tall
export function trophy(h = 1) {
  const g = new THREE.Group();
  const gold = std(0xffc83a, { roughness: 0.22, metalness: 0.95 });
  const pts = [[0, 0], [0.32, 0], [0.32, 0.08], [0.2, 0.12], [0.08, 0.2], [0.06, 0.42], [0.12, 0.5], [0.3, 0.62], [0.38, 0.8], [0.4, 0.98], [0.37, 1.0]].map(([x, y]) => new THREE.Vector2(x * h, y * h));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), gold); g.add(cup);
  for (const s of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15 * h, 0.03 * h, 10, 24, Math.PI), gold); hd.position.set(s * 0.38 * h, 0.8 * h, 0); hd.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(hd); }
  g.add(box(0.8 * h, 0.22 * h, 0.8 * h, std(0x2a2e34, { roughness: 0.5 }), [0, -0.11 * h, 0]));
  return shadow(g);
}

// theatre interior: dark room, giant screen (faces +z at z=0), rows of seats with audience heads
export function theatre({ rows = 6, perRow = 12 } = {}) {
  const g = new THREE.Group();
  const wall = std(0x2a1838, { roughness: 0.9 }), seat = std(0xb02a3a, { roughness: 0.7 }), floor = std(0x24121c, { roughness: 0.9 });
  g.add(box(30, 0.2, 40, floor, [0, -0.1, 14]));
  g.add(box(0.3, 16, 40, wall, [-14, 8, 14])); g.add(box(0.3, 16, 40, wall, [14, 8, 14]));
  g.add(box(30, 0.3, 40, wall, [0, 16, 14]));
  g.add(box(30, 16, 0.3, wall, [0, 8, -0.6]));
  const scr = card(22, 15.4, (c, W, H) => { drawDesert(c, 0, 0, W, H, 3); }, { emissive: true, px: 1536 });
  scr.position.set(0, 8.3, -0.4); g.add(scr);
  const skin = [0xe8b090, 0x9a6648, 0xc98d6a, 0x6b4430], hair = [0x15100c, 0x2a1a12, 0x8a5a2a, 0x3a2a20];
  const r = rng(9);
  for (let i = 0; i < rows; i++) {
    const z = 10 + i * 1.6, y = i * 0.45;
    g.add(box(26, y + 0.01, 1.6, floor, [0, y / 2, z]));
    for (let k = 0; k < perRow; k++) {
      const x = (k - (perRow - 1) / 2) * 1.1;
      g.add(box(0.9, 1.0, 0.18, seat, [x, y + 0.75, z + 0.35]));
      g.add(box(0.9, 0.2, 0.7, seat, [x, y + 0.45, z]));
      if (r() < 0.85) { const hm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), std(hair[Math.floor(r() * 4)], { roughness: 0.9 })); hm.position.set(x + (r() - 0.5) * 0.1, y + 1.35, z + 0.05); hm.scale.y = 1.15; g.add(hm); }
    }
  }
  g.screen = scr;
  return shadow(g);
}

// a 6-foot style measuring bar with end ticks (horizontal, length L, along x), yellow
export function measure(L, color = 0xffc83a) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  g.add(box(L, 0.035, 0.035, m)); for (const s of [-1, 1]) g.add(box(0.035, 0.22, 0.035, m, [s * L / 2, 0, 0]));
  return g;
}
export { glowSprite };
