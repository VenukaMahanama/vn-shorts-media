import * as THREE from 'three';
import { glowSprite, canvasTex } from './props.js';
import { rng } from './textures.js';

// 2026-12-21: generic stainless rocket, catch tower, statue (all original, no logos)
// Scale for big scenes: 1 unit = 10 m.
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (r, h, mat, p = [0, 0, 0], rot = [0, 0, 0], seg = 32, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat); m.position.set(...p); m.rotation.set(...rot); return m; };
export const R = 0.45; // 9 m wide

let _steel;
function steelTex() {
  return canvasTex(512, 512, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#c8cdd3' : '#dfe3e8');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = rng(4); c.strokeStyle = 'rgba(120,128,138,0.55)'; c.lineWidth = 3;
    for (let y = 0; y < H; y += H / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.1})`; c.fillRect(r() * W, r() * H, 1 + r() * 30, 1); }
  });
}
export function steel() {
  if (!_steel) { const t = steelTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); _steel = std(0xffffff, { map: t, metalness: 0.75, roughness: 0.3 }); }
  return _steel;
}
const black = () => std(0x1d1f24, { roughness: 0.75 });

function engines(group, rings, y = 0, bell = 0.055) {
  const m = std(0x3a3d44, { metalness: 0.6, roughness: 0.4 });
  for (const [rad, n] of rings) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rad;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(bell * 0.45, bell, 0.14, 14, 1, true), m); b.material.side = THREE.DoubleSide;
    b.position.set(Math.cos(a) * rad, y - 0.06, Math.sin(a) * rad); group.add(b);
  }
}

// flame below y=0 pointing -y. .set(k) 0..1
export function flame(len = 2.2, w = 0.42) {
  const g = new THREE.Group();
  const mk = (r, l, col, op) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = Math.PI; m.position.y = -l / 2; return m; };
  const outer = mk(w, len, 0xff8a2a, 0.55), mid = mk(w * 0.7, len * 0.7, 0xffc65a, 0.7), core = mk(w * 0.45, len * 0.4, 0xfff4d0, 0.9);
  g.add(outer, mid, core);
  const glow = glowSprite(0xffa040, w * 6); glow.position.y = -0.2; g.add(glow);
  g.set = (k, t = 0) => { const f = 1 + 0.08 * Math.sin(t * 47) + 0.05 * Math.sin(t * 83); g.scale.set(1, Math.max(0.001, k * f), 1); g.visible = k > 0.01; glow.material.opacity = 0.8 * k; };
  return g;
}

// Super Heavy-style booster: 7.2 tall (72 m), bottom at y=0. .pinY = catch pin height
export function booster() {
  const g = new THREE.Group(); const S = steel();
  g.add(cyl(R, 7.0, S, [0, 3.5, 0], [0, 0, 0], 48));
  g.add(cyl(R * 0.98, 0.2, black(), [0, 7.1, 0], [0, 0, 0], 48)); // vented interstage ring
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(box(0.06, 0.12, 0.02, std(0xf0a040, { emissive: 0x000000 }), [Math.cos(a) * (R + 0.002), 7.1, Math.sin(a) * (R + 0.002)], [0, -a + Math.PI / 2, 0])); }
  g.add(cyl(R * 1.01, 0.5, std(0x9aa0a8, { metalness: 0.7, roughness: 0.45 }), [0, 0.25, 0], [0, 0, 0], 48)); // engine skirt
  // grid fins
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const f = new THREE.Group(); f.add(box(0.36, 0.28, 0.035, std(0x5a5f68, { metalness: 0.6, roughness: 0.5 }))); for (let k = -2; k <= 2; k++) f.add(box(0.01, 0.28, 0.04, black(), [k * 0.07, 0, 0])); f.position.set(Math.cos(a) * (R + 0.18), 6.7, Math.sin(a) * (R + 0.18)); f.rotation.y = -a + Math.PI / 2; g.add(f); }
  // catch pins (on +x/-x)
  for (const s of [1, -1]) g.add(box(0.12, 0.08, 0.1, black(), [s * (R + 0.05), 6.35, 0]));
  engines(g, [[0.09, 3], [0.24, 10], [0.38, 20]], 0, 0.05);
  g.pinY = 6.35; g.height = 7.2;
  return shadow(g);
}

// Starship-style upper stage: 5.2 tall (52 m), bottom at y=0, belly heat shield faces -z
export function ship() {
  const g = new THREE.Group(); const S = steel();
  g.add(cyl(R, 4.0, S, [0, 2.0, 0], [0, 0, 0], 48));
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(R * Math.sqrt(1 - u * u * 0.98) * (1 - u * 0.05), 4.0 + u * 1.2)); }
  const nose = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), S); g.add(nose);
  // heat shield half (belly toward -z)
  const hs = std(0x15171b, { roughness: 0.85 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.012, R * 1.012, 4.0, 48, 1, true, Math.PI / 2, Math.PI), hs); shell.position.y = 2.0; g.add(shell);
  const np = pts.map(p => new THREE.Vector2(p.x * 1.012, p.y));
  const nshell = new THREE.Mesh(new THREE.LatheGeometry(np, 48, Math.PI / 2, Math.PI), hs); g.add(nshell);
  // flaps
  for (const s of [1, -1]) {
    g.add(box(0.3, 0.9, 0.05, hs, [s * (R + 0.14), 0.75, -0.1], [0, 0, 0]));
    g.add(box(0.2, 0.55, 0.05, hs, [s * (R + 0.08), 4.35, -0.1], [0, 0, s * -0.25]));
    g.add(box(0.1, 0.07, 0.1, hs, [s * (R + 0.04), 4.0, 0.0])); // catch pins
  }
  engines(g, [[0.1, 3], [0.3, 3]], 0, 0.07);
  g.pinY = 4.0; g.height = 5.2;
  return shadow(g);
}

// a full stack (booster + ship). bottom at y=0
export function stack() {
  const g = new THREE.Group(); const b = booster(); const s = ship(); s.position.y = 7.2; g.add(b, s); g.booster = b; g.ship = s; return g;
}

// catch tower, 15 tall (150 m), base centered at (0,0,0); the vehicle sits at (0, *, CZ).
// .setArms(open 0..1, y) moves the carriage and swings the arms
export const CZ = 1.75;
export function tower(H = 15) {
  const g = new THREE.Group();
  const m = std(0x3c4048, { metalness: 0.5, roughness: 0.55 });
  const W = 1.1, h = W / 2;
  for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]]) g.add(cyl(0.05, H, m, [x, H / 2, z], [0, 0, 0], 8));
  const bar = (a, b) => { const d = b.clone().sub(a); const c = cyl(0.022, d.length(), m, [0, 0, 0], [0, 0, 0], 6); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (let y = 0; y < H; y += 0.75) {
    for (let i = 0; i < 4; i++) { const [x0, z0] = C[i], [x1, z1] = C[(i + 1) % 4]; bar(V(x0, y, z0), V(x1, y, z1)); bar(V(x0, y, z0), V(x1, y + 0.75, z1)); }
  }
  // top crane stub
  g.add(box(W * 1.2, 0.3, W * 1.2, m, [0, H + 0.15, 0]));
  g.add(box(0.12, 0.12, 2.2, m, [0, H + 0.4, 0.6]));
  // launch mount (ring on legs) in front of tower
  const mount = new THREE.Group(); const mm = std(0x6b7078, { metalness: 0.4, roughness: 0.6 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.15, 0.09, 12, 40), mm); ring.rotation.x = Math.PI / 2; ring.position.y = 2.0; mount.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mount.add(cyl(0.09, 2.0, mm, [Math.cos(a) * R * 1.3, 1.0, Math.sin(a) * R * 1.3], [0, 0, 0], 10)); }
  mount.add(cyl(R * 1.6, 0.15, std(0x8a8f96, { roughness: 0.8 }), [0, 0.07, 0], [0, 0, 0], 40));
  mount.position.set(0, 0, CZ); g.add(mount); g.mountTop = 2.0;
  // carriage + arms (pivots at front corners)
  const car = new THREE.Group(); g.add(car);
  car.add(box(W * 1.25, 0.5, W * 1.25, m, [0, 0, 0]));
  const armM = std(0x4a4f58, { metalness: 0.55, roughness: 0.5 });
  const arms = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(s * (R + 0.11), 0, h); car.add(piv);
    const a = box(0.14, 0.42, 2.6, armM, [0, 0, 1.3]); piv.add(a);
    for (let k = 0; k < 6; k++) piv.add(box(0.15, 0.03, 0.03, std(0x23262c), [0, (k % 2 ? 0.14 : -0.14), 0.3 + k * 0.42]));
    piv.add(box(0.16, 0.06, 2.6, std(0xd8a030, { roughness: 0.6 }), [0, 0.23, 1.3])); // yellow top rail
    piv.s = s; arms.push(piv);
  }
  g.setArms = (open, y) => { car.position.y = y; for (const p of arms) p.rotation.y = p.s * open * 0.75; };
  g.setArms(1, 10);
  g.arms = arms; g.carriage = car;
  return shadow(g);
}

// stepped pedestal + green copper statue built from a human (caller passes human). total height ~9.3 (93 m)
export function statue(h) {
  const g = new THREE.Group(); const stone = std(0xcdbb9a, { roughness: 0.85 }), dark = std(0xb3a07f, { roughness: 0.9 });
  g.add(box(2.6, 0.9, 2.6, dark, [0, 0.45, 0]));
  g.add(box(1.9, 1.5, 1.9, stone, [0, 1.65, 0]));
  g.add(box(1.5, 1.8, 1.5, stone, [0, 3.3, 0]));
  g.add(box(1.7, 0.2, 1.7, dark, [0, 4.3, 0]));
  g.add(box(1.3, 0.3, 1.3, stone, [0, 4.55, 0]));
  const green = std(0x6fb5a0, { roughness: 0.55, metalness: 0.15 });
  h.root.traverse(o => { if (o.isMesh) o.material = green; });
  // robe
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, 0.9, 32), green); robe.position.y = -0.42; h.j.pelvis.add(robe);
  // crown spikes
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.12, 8), green); sp.position.set(Math.sin(a) * 0.12, 0.2, Math.cos(a) * 0.1); sp.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); h.j.head.add(sp); }
  // torch in right hand
  const torch = new THREE.Group(); torch.add(cyl(0.025, 0.25, green, [0, -0.02, 0], [0, 0, 0], 12)); const cup = cyl(0.06, 0.06, green, [0, 0.12, 0], [0, 0, 0], 16, 0.03); torch.add(cup);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd060, toneMapped: false })); fl.scale.y = 1.5; fl.position.y = 0.19; torch.add(fl);
  torch.position.set(0, -0.06, 0); torch.rotation.x = Math.PI; h.j.rWr.add(torch);
  const tab = box(0.12, 0.16, 0.03, green, [0, -0.03, 0.06]); h.j.lWr.add(tab);
  h.setPose({ rSh: [Math.PI * 0.92, 0, -0.15], rEl: [0, 0, 0], lSh: [-0.9, 0, 0.25], lEl: [-1.3, 0, 0], neck: [0, 0, 0] });
  const s = 4.6 / 1.75; h.root.scale.setScalar(s); h.root.position.y = 4.7; g.add(h.root);
  return shadow(g);
}

// chopsticks (pair) for a hand; pivot at the top ends, pointing -y. .set(open 0..1)
export function chopsticks(len = 0.26) {
  const g = new THREE.Group(); const m = std(0xb8834a, { roughness: 0.6 });
  const s = [];
  for (const k of [1, -1]) { const p = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0035, len, 8), m); c.position.y = -len / 2; p.add(c); p.k = k; s.push(p); g.add(p); }
  g.set = o => { s[0].rotation.z = 0.02 + 0.12 * o; s[1].rotation.z = -0.02 - 0.12 * o; s[0].position.x = 0.006; s[1].position.x = -0.006; };
  g.set(0.5);
  return shadow(g);
}

// a small toy rocket in two pieces (booster + ship), 1 unit = 1 m
export function toyStack(sc = 0.035) {
  const st = stack(); st.scale.setScalar(sc); return st;
}

// low coast buildings, a few hangars
export function hangars(seed = 3) {
  const g = new THREE.Group(); const r = rng(seed);
  const cols = [0xe8e8e8, 0xd0d4da, 0xbfc5cc];
  for (let i = 0; i < 6; i++) { const w = 1.2 + r() * 1.6, d = 1 + r() * 1.2, h = 0.6 + r() * 1.6; g.add(box(w, h, d, std(cols[i % 3], { roughness: 0.7 }), [-9 + i * 3.2 + r(), h / 2, -6 - r() * 4])); }
  return shadow(g);
}
