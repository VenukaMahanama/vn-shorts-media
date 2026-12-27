import * as THREE from 'three';
import { glowSprite, canvasTex, card } from './props.js';
import { rng } from './textures.js';

// 2026-12-27: a generic gold-mirror space telescope, a generic two-booster rocket with a fairing,
// a tennis court, a Christmas tree, galaxies. All original shapes: no logos, no real liveries.
// Scale: 1 unit = 1 m.
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (r, h, mat, p = [0, 0, 0], rot = [0, 0, 0], seg = 32, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat); m.position.set(...p); m.rotation.set(...rot); return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rod(a, b, r, mat) {
  const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}

export function goldMat() { return std(0xffc23a, { metalness: 1.0, roughness: 0.22, emissive: 0x4a2c00, emissiveIntensity: 0.55 }); }

// one hexagon tile (flat-top), circumradius s, in the xy plane facing +z
function hexTile(s, mat) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const x = Math.cos(a) * s * 0.955, y = Math.sin(a) * s * 0.955; i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  geo.translate(0, 0, -0.08);
  return new THREE.Mesh(geo, mat);
}

// ---------- the mirror: 18 hex segments (rings 1 and 2 of a hex grid), two 3-segment wings ----------
// built in the xy plane, centre at origin, facing +z. Width about 6.5 m.
// .fold(k): 0 = open, 1 = wings folded back. .tiles[i] for highlights.
export function mirror({ s = 0.8 } = {}) {
  const g = new THREE.Group(); const gold = goldMat();
  const back = std(0x23262d, { roughness: 0.7 });
  const L = new THREE.Group(), Rr = new THREE.Group(); // wing pivots
  const hinge = 2.0 * s;
  L.position.x = -hinge; Rr.position.x = hinge; g.add(L, Rr);
  const tiles = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    if (d < 1 || d > 2) continue;
    const x = 1.5 * s * q, y = Math.sqrt(3) * s * (r + q / 2);
    const t = hexTile(s, gold); t.material = gold;
    // gentle dish: tilt each tile toward the centre
    const p = V(x, y, -0.03 * (x * x + y * y));
    t.position.copy(p);
    t.lookAt(V(-x * 0.06, -y * 0.06, 6).add(p)); // face mostly +z
    const bk = box(s * 1.5, s * 1.5, 0.25, back, [p.x, p.y, p.z - 0.25]);
    if (q === -2) { t.position.x -= -hinge; bk.position.x -= -hinge; L.add(t, bk); }
    else if (q === 2) { t.position.x -= hinge; bk.position.x -= hinge; Rr.add(t, bk); }
    else { g.add(t, bk); }
    tiles.push(t);
  }
  g.tiles = tiles; g.wingL = L; g.wingR = Rr;
  g.fold = k => { const a = k * Math.PI * 0.55; L.rotation.y = a; Rr.rotation.y = -a; };
  g.width = 8 * s;
  return shadow(g);
}

// ---------- the telescope: mirror on top of a five-layer sunshield ----------
// shield lies in the xz plane (long axis z), bus below it, mirror stands above facing +z (tilted back).
// .set({ wings, shield, strut }) each 0 = stowed .. 1 = deployed
export function telescope() {
  const g = new THREE.Group();
  const shieldMat = (i) => std(new THREE.Color().setHSL(0.82 - i * 0.02, 0.35, 0.72 - i * 0.04), { metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide, emissive: 0x2a1830, emissiveIntensity: 0.4 });
  // kite-like shield outline 21 x 14 (units: m)
  const sh = new THREE.Shape();
  const pts = [[0, 10.5], [5.2, 6.5], [7.1, 0], [5.2, -6.5], [0, -10.5], [-5.2, -6.5], [-7.1, 0], [-5.2, 6.5]];
  pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
  const shieldGeo = new THREE.ShapeGeometry(sh); shieldGeo.rotateX(-Math.PI / 2);
  const shield = new THREE.Group(); g.add(shield);
  const layers = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(shieldGeo, shieldMat(i)); m.scale.setScalar(1 - i * 0.045); shield.add(m); layers.push(m);
  }
  // pallets / booms
  const boomMat = std(0x3a3f48, { metalness: 0.5, roughness: 0.5 });
  const pallets = [box(2.6, 0.5, 1.0, boomMat, [0, -0.3, 0]), box(2.6, 0.5, 1.0, boomMat, [0, -0.3, 0])];
  g.add(...pallets);
  // spacecraft bus (below) with a solar panel and an antenna
  const bus = new THREE.Group(); g.add(bus);
  bus.add(box(2.2, 1.2, 2.2, std(0x2b2e35, { roughness: 0.5, metalness: 0.4 }), [0, -1.4, 0]));
  const panel = box(5.5, 0.08, 1.9, std(0x1d3a7a, { metalness: 0.6, roughness: 0.3, emissive: 0x061230 }), [0, -2.05, -2.6]); bus.add(panel);
  bus.add(box(0.08, 0.6, 0.08, boomMat, [0, -2.0, -1.4]));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), std(0xe8e8e8, { side: THREE.DoubleSide })); dish.position.set(0.9, -2.2, 0.9); dish.rotation.x = Math.PI; bus.add(dish);
  // tower + mirror
  const tower = new THREE.Group(); g.add(tower);
  tower.add(box(0.6, 1.6, 0.6, boomMat, [0, 0.8, -0.5]));
  const mir = mirror(); tower.add(mir);
  const MIRY = 4.6, MIRZ = -0.8, TILT = -0.12;
  mir.position.set(0, MIRY, MIRZ); mir.rotation.x = TILT;
  // instrument box behind the mirror
  tower.add(box(2.4, 2.4, 1.6, std(0x30343c, { metalness: 0.4, roughness: 0.5 }), [0, 3.8, -2.2]));
  // secondary mirror on 3 struts (hinged at the bottom of the mirror)
  const strutG = new THREE.Group(); strutG.position.set(0, MIRY - 3.0, MIRZ + 0.1); tower.add(strutG);
  const sMat = std(0x2b2e35, { metalness: 0.5, roughness: 0.4 });
  const tip = V(0, 3.0, 6.8);
  const feet = [V(-2.6, 0, 0), V(2.6, 0, 0), V(0, 6.1, -0.3)];
  feet.forEach(f => strutG.add(rod(f, tip, 0.06, sMat)));
  const sec = new THREE.Group(); sec.position.copy(tip); strutG.add(sec);
  const secT = hexTile(0.38, goldMat()); secT.rotation.y = Math.PI; secT.rotation.x = 0.12; sec.add(secT);
  sec.add(cyl(0.45, 0.2, sMat, [0, 0, 0.12], [Math.PI / 2, 0, 0], 6));
  g.set = ({ wings = 1, shield: sk = 1, strut = 1, lift = null } = {}) => {
    mir.fold(1 - wings);
    // shield: first spreads along z (fore/aft pallets), then out along x (mid booms), layers separate
    const kz = THREE.MathUtils.smoothstep(sk, 0, 0.5), kx = THREE.MathUtils.smoothstep(sk, 0.4, 1);
    shield.scale.set(0.16 + 0.84 * kx, 1, 0.12 + 0.88 * kz);
    shield.visible = true;
    layers.forEach((m, i) => { m.position.y = 0.05 + i * (0.03 + 0.17 * kx); });
    pallets[0].position.z = -0.7 - 9 * kz; pallets[1].position.z = 0.7 + 9 * kz;
    pallets.forEach(p => { p.visible = kz < 0.98; p.scale.setScalar(1 - 0.5 * kz); });
    // tower lifts the mirror away from the shield when deployed
    const lk = lift == null ? THREE.MathUtils.smoothstep(sk, 0.2, 0.5) : lift;
    tower.position.y = 0.4 + 1.2 * lk;
    // struts: folded flat against the mirror face (rotated down) when stowed
    strutG.rotation.x = -(1 - strut) * 1.12;
  };
  g.set({});
  g.mirror = mir; g.shield = shield; g.shieldLayers = layers; g.tower = tower; g.bus = bus; g.sec = sec; g.panel = panel;
  return shadow(g);
}

// ---------- generic heavy rocket: core + two side boosters + fairing. 1 unit = 1 m, base at y=0 ----------
// .open(k) splits the fairing halves sideways. .fairR = fairing outer radius (2.7 m)
export function rocket2({ fairR = 2.7 } = {}) {
  const g = new THREE.Group();
  const cream = std(0xf4efe2, { roughness: 0.45 }), white = std(0xfafafa, { roughness: 0.35 }), dark = std(0x2a2d33, { roughness: 0.5 }), red = std(0xd8262a, { roughness: 0.45 });
  g.add(cyl(2.7, 30, cream, [0, 15, 0], [0, 0, 0], 40));
  g.add(cyl(2.72, 0.6, dark, [0, 30.2, 0], [0, 0, 0], 40));
  g.add(cyl(2.72, 0.5, red, [0, 4, 0], [0, 0, 0], 40));
  for (const s of [-1, 1]) {
    g.add(cyl(1.5, 27, white, [s * 4.3, 13.5 + 1, 0], [0, 0, 0], 28));
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 28), white); nose.position.set(s * 4.3, 29.5, 0); g.add(nose);
    g.add(cyl(1.0, 1.4, dark, [s * 4.3, 0.3, 0], [0, 0, 0], 20, 1.5));
    g.add(box(1.2, 0.5, 0.5, dark, [s * 3.3, 6, 0]));
    g.add(box(1.2, 0.5, 0.5, dark, [s * 3.3, 24, 0]));
  }
  g.add(cyl(1.0, 1.2, dark, [0, 0.0, 0], [0, 0, 0], 20, 1.6));
  // fairing: two half shells (cylinder + ogive cone), split along x
  const fair = new THREE.Group(); fair.position.y = 30.5; g.add(fair);
  const halves = [];
  for (const s of [0, 1]) {
    const h = new THREE.Group(); fair.add(h);
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(fairR, fairR, 10, 40, 1, true, s * Math.PI, Math.PI), std(0xfafafa, { roughness: 0.35, side: THREE.DoubleSide })); c1.position.y = 5; h.add(c1);
    const prof = []; for (let i = 0; i <= 16; i++) { const u = i / 16; prof.push(new THREE.Vector2(fairR * Math.sqrt(1 - u * u * 0.98) * (1 - u * 0.15), u * 7)); }
    const c2 = new THREE.Mesh(new THREE.LatheGeometry(prof, 40, s * Math.PI + Math.PI / 2, Math.PI), c1.material); c2.position.y = 10; h.add(c2);
    halves.push(h);
  }
  g.fairing = fair; g.halves = halves; g.fairR = fairR;
  g.open = k => { halves[0].position.z = k * 6; halves[1].position.z = -k * 6; halves[0].rotation.x = k * 0.5; halves[1].rotation.x = -k * 0.5; };
  // cross-section ring (for 'cut-away' comparisons): shown only on demand
  g.height = 47.5;
  return shadow(g);
}

// ---------- tennis court (doubles 23.77 x 10.97, with run-off), lines along x ----------
export function tennisCourt() {
  const g = new THREE.Group();
  const tex = canvasTex(1024, 512, (c, W, H) => {
    c.fillStyle = '#3f8f52'; c.fillRect(0, 0, W, H);
    const sx = W / 36.6, sy = H / 18.3, ox = W / 2, oy = H / 2;
    c.fillStyle = '#2f6fc0'; c.fillRect(ox - 11.885 * sx, oy - 5.485 * sy, 23.77 * sx, 10.97 * sy);
    c.strokeStyle = '#ffffff'; c.lineWidth = 5;
    const R = (x0, y0, x1, y1) => c.strokeRect(ox + x0 * sx, oy + y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy);
    R(-11.885, -5.485, 11.885, 5.485); R(-11.885, -4.115, 11.885, 4.115);
    c.beginPath(); c.moveTo(ox - 6.4 * sx, oy - 4.115 * sy); c.lineTo(ox - 6.4 * sx, oy + 4.115 * sy); c.moveTo(ox + 6.4 * sx, oy - 4.115 * sy); c.lineTo(ox + 6.4 * sx, oy + 4.115 * sy);
    c.moveTo(ox - 6.4 * sx, oy); c.lineTo(ox + 6.4 * sx, oy); c.stroke();
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(36.6, 18.3), std(0xffffff, { map: tex, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  // net along z at x=0
  const netTex = canvasTex(256, 32, (c, W, H) => { c.fillStyle = 'rgba(20,20,20,0.0)'; c.clearRect(0, 0, W, H); c.strokeStyle = 'rgba(30,30,30,0.9)'; c.lineWidth = 1; for (let x = 0; x < W; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 4); });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 0.95), new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05 })); net.rotation.y = Math.PI / 2; net.position.y = 0.475; g.add(net);
  for (const s of [-1, 1]) g.add(cyl(0.05, 1.07, std(0x222222), [0, 0.535, s * 6.4]));
  return shadow(g);
}
// a tennis racket (handle along -y)
export function racket() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 28), std(0xd8262a, { roughness: 0.4 })); ring.scale.y = 1.3; ring.position.y = 0.32; g.add(ring);
  g.add(cyl(0.015, 0.3, std(0x1a1a1a), [0, 0.08, 0]));
  return shadow(g);
}

// ---------- Christmas tree with baubles and a star ----------
export function xmasTree(h = 2.2, seed = 3) {
  const g = new THREE.Group(); const lm = std(0x2f7a45, { roughness: 0.85 });
  g.add(cyl(h * 0.05, h * 0.18, std(0x6a4a30), [0, h * 0.09, 0]));
  for (let i = 0; i < 3; i++) { const rr = h * (0.34 - i * 0.08), hh = h * 0.4, y = h * (0.15 + i * 0.22); const c = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 14), lm); c.position.y = y + hh / 2; g.add(c); }
  const r = rng(seed); const cols = [0xd8262a, 0xffc83a, 0x3a8ad8, 0xffffff, 0xe85ab0];
  for (let i = 0; i < 22; i++) { const y = h * (0.2 + r() * 0.62), rad = h * (0.34 - (y / h - 0.15) * 0.36) * 0.95; const a = r() * 7; const b = new THREE.Mesh(new THREE.SphereGeometry(h * 0.028, 12, 8), std(cols[i % 5], { metalness: 0.5, roughness: 0.25 })); b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b); }
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(h * 0.06), std(0xffd34a, { emissive: 0xffb000, emissiveIntensity: 0.8, metalness: 0.4 })); st.position.y = h * 0.98; g.add(st);
  const gl = glowSprite(0xffd060, h * 0.3); gl.position.y = h * 0.98; g.add(gl);
  return shadow(g);
}
export function present(w = 0.4, color = 0xd8262a, ribbon = 0xffd34a) {
  const g = new THREE.Group();
  g.add(box(w, w * 0.8, w, std(color, { roughness: 0.6 }), [0, w * 0.4, 0]));
  g.add(box(w * 1.01, w * 0.81, w * 0.12, std(ribbon, { roughness: 0.4 }), [0, w * 0.4, 0]));
  g.add(box(w * 0.12, w * 0.81, w * 1.01, std(ribbon, { roughness: 0.4 }), [0, w * 0.4, 0]));
  return shadow(g);
}

// ---------- a faint galaxy sprite ----------
let _gal = {};
export function galaxy(size = 1, hue = 0.08, seed = 1) {
  const key = hue + ':' + seed;
  if (!_gal[key]) _gal[key] = canvasTex(256, 256, (c, W, H) => {
    const r = rng(seed); c.clearRect(0, 0, W, H);
    const core = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.18);
    core.addColorStop(0, 'rgba(255,250,230,1)'); core.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = core; c.fillRect(0, 0, W, H);
    const col = new THREE.Color().setHSL(hue, 0.8, 0.65);
    for (let i = 0; i < 1400; i++) {
      const arm = i % 2, t = r() * 3.2, a = t * 1.6 + arm * Math.PI + (r() - 0.5) * 0.5, rad = t * W * 0.13 + 4;
      c.fillStyle = `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},${0.25 * (1 - t / 3.4)})`;
      c.beginPath(); c.arc(W / 2 + Math.cos(a) * rad, H / 2 + Math.sin(a) * rad * 0.6, 1.5 + r() * 2.5, 0, 7); c.fill();
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _gal[key], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size); return s;
}

// a plain grey Moon
export function moonBall(r = 1) {
  const tex = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#b9b9b4'; c.fillRect(0, 0, W, H); const rr = rng(8); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(110,110,105,${0.2 + rr() * 0.3})`; c.beginPath(); c.arc(rr() * W, rr() * H, 4 + rr() * 22, 0, 7); c.fill(); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// a dashed line between two points (flat in its own plane)
export function dashLine(a, b, { r = 0.05, dash = 0.6, gap = 0.4, color = 0xffffff } = {}) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.9 });
  const d = b.clone().sub(a), L = d.length(), n = d.clone().normalize();
  for (let s = 0; s < L; s += dash + gap) { const e = Math.min(L, s + dash); g.add(rod(a.clone().addScaledVector(n, s), a.clone().addScaledVector(n, e), r, m)); }
  return g;
}
