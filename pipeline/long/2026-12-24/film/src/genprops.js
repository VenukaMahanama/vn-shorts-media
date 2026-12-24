import * as THREE from 'three';
import { glowTexture, rng } from './textures.js';
import { canvasTex, glowSprite, card } from './props.js';

// ======================================================================
// 2026-12-23 props: the mistletoe genome record (all procedural, generic)
// ======================================================================
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); return m; };
export function rodBetween(a, b, r, mat, seg = 8) {
  const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
export const BASE_COL = { A: 0xe8463a, T: 0x3a8ae8, G: 0xf4c430, C: 0x3ab86a };

// ---------- mistletoe sprig: hangs DOWN from its origin (string + red bow at the top) ----------
export function mistletoe(s = 1, seed = 4, { bow = true, string = 0.5 } = {}) {
  const g = new THREE.Group(); const r = rng(seed);
  const stem = std(0x8aa040, { roughness: 0.7 }), leaf = std(0x9bbb3e, { roughness: 0.55 }), leaf2 = std(0x7fa636, { roughness: 0.55 });
  const berry = new THREE.MeshPhysicalMaterial({ color: 0xf6f4e6, roughness: 0.15, transmission: 0.25, thickness: 0.02, clearcoat: 1 });
  const lg = new THREE.SphereGeometry(1, 16, 10), bg = new THREE.SphereGeometry(1, 14, 10);
  const inner = new THREE.Group(); g.add(inner);
  // forking stems: each segment splits in two (mistletoe's classic Y forks)
  function grow(p, dir, len, depth) {
    const q = p.clone().add(dir.clone().multiplyScalar(len));
    inner.add(rodBetween(p, q, 0.012 * s * (0.6 + depth * 0.25), stem));
    if (depth === 0) {
      // a pair of long oval leaves and a few berries at the fork
      for (const k of [-1, 1]) {
        const lf = new THREE.Mesh(lg, r() < 0.5 ? leaf : leaf2);
        const side = V(dir.z, 0, -dir.x).normalize().multiplyScalar(k); if (side.lengthSq() < 0.01) side.set(k, 0, 0);
        const ld = dir.clone().multiplyScalar(0.7).add(side).normalize();
        lf.scale.set(0.028 * s, 0.075 * s, 0.012 * s);
        lf.position.copy(q).add(ld.clone().multiplyScalar(0.07 * s));
        lf.quaternion.setFromUnitVectors(V(0, 1, 0), ld); lf.rotateY(r() * 1.5);
        inner.add(lf);
      }
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(bg, berry); b.scale.setScalar(0.014 * s); b.position.copy(q).add(V((r() - 0.5) * 0.03 * s, (r() - 0.5) * 0.02 * s, (r() - 0.5) * 0.03 * s)); inner.add(b); }
      return;
    }
    for (const k of [-1, 1]) {
      const nd = dir.clone().applyAxisAngle(V(0, 1, 0), r() * 6.28).add(V(0, 0, 0));
      const tilt = V(Math.cos(r() * 6.28), 0, Math.sin(r() * 6.28)).multiplyScalar(0.55 + r() * 0.2);
      const d2 = dir.clone().add(tilt.multiplyScalar(k)).normalize(); void nd;
      grow(q, d2, len * 0.82, depth - 1);
    }
  }
  const top = V(0, 0, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.3; grow(top, V(Math.cos(a) * 0.5, -1, Math.sin(a) * 0.5).normalize(), 0.09 * s, 3); }
  if (bow) {
    const red = std(0xd8262a, { roughness: 0.45 });
    for (const k of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.035 * s, 0.012 * s, 8, 16), red); l.position.set(k * 0.035 * s, 0.01 * s, 0.01 * s); l.scale.set(1, 0.7, 0.5); g.add(l); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.018 * s, 12, 8), red); kn.position.set(0, 0.01 * s, 0.015 * s); g.add(kn);
    for (const k of [-1, 1]) { const t = box(0.016 * s, 0.07 * s, 0.004 * s, red, [k * 0.018 * s, -0.035 * s, 0.02 * s]); t.rotation.z = k * 0.3; g.add(t); }
  }
  if (string > 0) g.add(rodBetween(V(0, 0, 0), V(0, string, 0), 0.0025, std(0xd8262a)));
  return shadow(g);
}

// ---------- a round ball of mistletoe growing on a branch (seen from afar) ----------
export function mistletoeBall(R = 0.5, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed);
  const m1 = std(0x9bbb3e, { roughness: 0.7 }), m2 = std(0x7fa636, { roughness: 0.7 }), bm = std(0xf6f4e6, { roughness: 0.3 });
  const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 180; i++) { const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(R * (0.55 + r() * 0.45)); const l = new THREE.Mesh(geo, i % 2 ? m1 : m2); l.position.copy(d); l.scale.set(R * 0.1, R * 0.24, R * 0.06); l.lookAt(d.clone().multiplyScalar(3)); g.add(l); }
  for (let i = 0; i < 22; i++) { const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(R * 0.85); const b = new THREE.Mesh(geo, bm); b.position.copy(d); b.scale.setScalar(R * 0.045); g.add(b); }
  return shadow(g);
}

// ---------- a bare winter tree with branches; .tips = world-ish branch points for mistletoe ----------
export function bareTree(h = 6, seed = 5) {
  const g = new THREE.Group(); const r = rng(seed); const bark = std(0x6a5040, { roughness: 0.9 }); g.tips = [];
  function br(p, dir, len, rad, depth) {
    const q = p.clone().add(dir.clone().multiplyScalar(len)); g.add(rodBetween(p, q, rad, bark, 7));
    const j = new THREE.Mesh(new THREE.SphereGeometry(rad, 8, 6), bark); j.position.copy(q); g.add(j);
    if (depth === 0) { g.tips.push(q); return; }
    if (depth === 2) g.tips.push(q);
    const n = depth > 2 ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = r() * 6.28; const d2 = dir.clone().add(V(Math.cos(a), 0.15, Math.sin(a)).multiplyScalar(0.75)).normalize(); br(q, d2, len * 0.8, rad * 0.6, depth - 1); }
  }
  br(V(0, 0, 0), V(0, 1, 0), h * 0.3, h * 0.035, 4);
  return shadow(g);
}

// ---------- DNA double helix along +y. letters on the rungs. .spin(t) ----------
export function helix(len = 3, R = 0.35, turns = 3, seed = 2) {
  const g = new THREE.Group(); const r = rng(seed); const inner = new THREE.Group(); g.add(inner);
  const back = std(0x3d4a8a, { roughness: 0.35, metalness: 0.2 }), back2 = std(0x8a3d7a, { roughness: 0.35, metalness: 0.2 });
  for (const [ph, m] of [[0, back], [Math.PI, back2]]) {
    const pts = []; for (let i = 0; i <= 200; i++) { const u = i / 200, a = u * turns * Math.PI * 2 + ph; pts.push(V(Math.cos(a) * R, u * len, Math.sin(a) * R)); }
    inner.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, R * 0.11, 10), m));
  }
  const pairs = { A: 'T', T: 'A', G: 'C', C: 'G' }; const L = 'ATGC';
  const N = Math.round(turns * 10);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, a = u * turns * Math.PI * 2; const p1 = V(Math.cos(a) * R, u * len, Math.sin(a) * R), p2 = V(-Math.cos(a) * R, u * len, -Math.sin(a) * R), mid = p1.clone().add(p2).multiplyScalar(0.5);
    const b1 = L[Math.floor(r() * 4)], b2 = pairs[b1];
    inner.add(rodBetween(p1, mid, R * 0.07, std(BASE_COL[b1], { roughness: 0.4 })));
    inner.add(rodBetween(mid, p2, R * 0.07, std(BASE_COL[b2], { roughness: 0.4 })));
  }
  g.spin = t => { inner.rotation.y = t; };
  return shadow(g);
}

// ---------- texture of letter tiles (A T G C) ----------
const _tileTex = {};
export function letterTex(cols = 8, rows = 8, seed = 1, grey = false) {
  const key = [cols, rows, seed, grey].join(); if (_tileTex[key]) return _tileTex[key];
  const r = rng(seed); const px = 64;
  const t = canvasTex(cols * px, rows * px, (c, W, H) => {
    c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.font = `700 ${px * 0.62}px Cap, sans-serif`;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const L = 'ATGC'[Math.floor(r() * 4)]; const col = grey ? ['#9a9aa2', '#8a8a92', '#a8a8ae', '#93939a'][Math.floor(r() * 4)] : '#' + BASE_COL[L].toString(16).padStart(6, '0');
      c.fillStyle = col; c.fillRect(x * px + 3, y * px + 3, px - 6, px - 6);
      c.fillStyle = grey ? '#5a5a62' : '#ffffff'; c.fillText(L, x * px + px / 2, y * px + px * 0.72);
    }
  });
  _tileTex[key] = t; return t;
}
// a tower of letter slabs (w x d footprint). .setHeight(h) shows slabs up to height h
export function letterTower(w = 1, d = 1, maxH = 10, slab = 0.25, seed = 1) {
  const g = new THREE.Group(); const n = Math.ceil(maxH / slab); const S = [];
  const tile = 0.125;
  const side = letterTex(Math.max(1, Math.round(w / tile)), Math.max(1, Math.round(slab / tile)), seed);
  const sideD = letterTex(Math.max(1, Math.round(d / tile)), Math.max(1, Math.round(slab / tile)), seed + 7);
  const top = std(0x2a2a2a);
  const mS = new THREE.MeshStandardMaterial({ map: side, roughness: 0.6 }), mD = new THREE.MeshStandardMaterial({ map: sideD, roughness: 0.6 });
  const mats = [mD, mD, top, top, mS, mS];
  const geo = new THREE.BoxGeometry(w, slab * 0.985, d);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mats); m.position.y = slab * (i + 0.5); m.castShadow = m.receiveShadow = true; m.rotation.y = (i % 2) * 0.0; g.add(m); S.push(m); }
  g.setHeight = h => { S.forEach((m, i) => { m.visible = slab * i < h - 1e-6; }); };
  g.setHeight(maxH); return g;
}

// ---------- an X-shaped chromosome (centromere at origin) ----------
export function chromosome(len = 1, color = 0x5ab84a, rad = 0.12) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.45 }); const bandM = std(new THREE.Color(color).multiplyScalar(0.7).getHex(), { roughness: 0.45 });
  for (const [sx, sy, l] of [[-1, 1, 1], [1, 1, 1], [-1, -1, 1.2], [1, -1, 1.2]]) {
    const L = len * 0.5 * l; const cap = new THREE.Mesh(new THREE.CapsuleGeometry(rad * len, L, 8, 16), m);
    const dir = V(sx * 0.32, sy, 0).normalize(); cap.position.copy(dir.clone().multiplyScalar(L * 0.5 + rad * len * 0.3)); cap.quaternion.setFromUnitVectors(V(0, 1, 0), dir); g.add(cap);
    for (const u of [0.3, 0.65]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(rad * len * 1.03, rad * len * 1.03, rad * len * 0.35, 16), bandM); b.position.copy(dir.clone().multiplyScalar(L * u + rad * len * 0.3)); b.quaternion.copy(cap.quaternion); g.add(b); }
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(rad * len * 1.15, 16, 12), bandM); g.add(c);
  return shadow(g);
}

// ---------- a seesaw: plank pivot at origin y = h; .tilt(a), .left/.right anchor groups ----------
export function seesaw(L = 4, h = 0.6) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.45, h, 3), std(0xd8262a, { roughness: 0.5 })); base.rotation.y = Math.PI / 6; base.rotation.z = 0; base.position.y = h / 2; base.scale.z = 0.6; g.add(base);
  const piv = new THREE.Group(); piv.position.y = h; g.add(piv);
  piv.add(box(L, 0.08, 0.6, std(0xe0a24a, { roughness: 0.7 }), [0, 0.04, 0]));
  g.left = new THREE.Group(); g.left.position.set(-L * 0.38, 0.08, 0); piv.add(g.left);
  g.right = new THREE.Group(); g.right.position.set(L * 0.38, 0.08, 0); piv.add(g.right);
  g.tilt = a => { piv.rotation.z = a; };
  return shadow(g);
}

// ---------- a generic cartoon lungfish (eel-like body, thread fins); faces +x ----------
export function lungfish(s = 1) {
  const g = new THREE.Group(); const body = std(0x7a6a4a, { roughness: 0.55 }), belly = std(0xc8b88a, { roughness: 0.6 });
  const spots = std(0x4a3e2a, { roughness: 0.6 });
  const N = 12;
  for (let i = 0; i < N; i++) { const u = i / (N - 1); const rr = 0.16 * s * Math.sin(Math.PI * (0.15 + 0.85 * (1 - u) ** 0.8)) + 0.02 * s; const m = new THREE.Mesh(new THREE.SphereGeometry(rr, 18, 12), body); m.position.set(0.5 * s - u * 1.3 * s, 0, 0); m.scale.set(1.3, 1, 0.85); g.add(m);
    if (i % 3 === 1) { const sp = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.3, 10, 8), spots); sp.position.set(0.5 * s - u * 1.3 * s, rr * 0.75, rr * 0.35); g.add(sp); } }
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.15 * s, 18, 12), belly); bl.scale.set(2.2, 0.6, 0.8); bl.position.set(0.2 * s, -0.07 * s, 0); g.add(bl);
  // tail fin
  const tf = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.35 * s, 3), body); tf.rotation.z = Math.PI / 2; tf.scale.z = 0.2; tf.position.set(-0.9 * s, 0, 0); g.add(tf);
  // thread-like fins
  for (const [x, z] of [[0.35, 1], [0.35, -1], [-0.1, 1], [-0.1, -1]]) g.add(rodBetween(V(x * s, -0.08 * s, z * 0.08 * s), V((x - 0.25) * s, -0.2 * s, z * 0.2 * s), 0.008 * s, body));
  // eyes + smile
  const w = std(0xffffff, { roughness: 0.3 }), k = std(0x111111, { roughness: 0.2 });
  for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 14, 10), w); e.position.set(0.55 * s, 0.05 * s, z * 0.085 * s); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 10, 8), k); p.position.set(0.585 * s, 0.055 * s, z * 0.1 * s); g.add(p); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05 * s, 0.008 * s, 6, 16, Math.PI), k); mouth.position.set(0.63 * s, -0.03 * s, 0); mouth.rotation.set(Math.PI / 2, 0, Math.PI / 2 + Math.PI); mouth.rotation.order = 'YXZ'; mouth.rotation.set(0, Math.PI / 2, Math.PI); g.add(mouth);
  return shadow(g);
}

// ---------- a small potted fern (generic) ----------
export function fern(s = 1, seed = 6) {
  const g = new THREE.Group(); const r = rng(seed);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.22 * s, 20), std(0xc8643a, { roughness: 0.8 })); pot.position.y = 0.11 * s; g.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.02, 20), std(0x4a3020)); soil.position.y = 0.215 * s; g.add(soil);
  const lm = std(0x3f9a3a, { roughness: 0.6 }), lm2 = std(0x5ab04a, { roughness: 0.6 }); const lg = new THREE.SphereGeometry(1, 8, 6);
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * 6.28 + r() * 0.3; const out = V(Math.cos(a), 0, Math.sin(a)); let p = V(0, 0.22 * s, 0);
    const n = 9; let prev = p.clone();
    for (let i = 1; i <= n; i++) {
      const u = i / n; const q = V(out.x * u * 0.42 * s, 0.22 * s + (Math.sin(u * 2.2) * 0.38 - u * u * 0.12) * s, out.z * u * 0.42 * s);
      g.add(rodBetween(prev, q, 0.006 * s, lm));
      const side = V(-out.z, 0, out.x);
      for (const k of [-1, 1]) { const l = new THREE.Mesh(lg, (i + f) % 2 ? lm : lm2); const w = 0.07 * s * (1 - u * 0.7); l.scale.set(w, 0.012 * s, 0.02 * s); l.position.copy(q).add(side.clone().multiplyScalar(k * w * 0.9)); l.lookAt(q.clone().add(side.clone().multiplyScalar(k))); l.rotateY(Math.PI / 2); g.add(l); }
      prev = q;
    }
  }
  return shadow(g);
}

// ---------- a gold medal on a red ribbon (disc faces +z), origin at ribbon top ----------
export function medal(r = 0.15, text = '1') {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.85, roughness: 0.25 });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.18, 40), gold); d.rotation.x = Math.PI / 2; d.position.y = -r * 2.2; g.add(d);
  const face = card(r * 1.4, r * 1.4, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = '#b8860b'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, 7); c.fill(); c.fillStyle = '#ffe9a0'; c.textAlign = 'center'; c.font = `700 ${H * 0.62}px Cap, sans-serif`; c.fillText(text, W / 2, H * 0.72); }, { px: 256 });
  face.face.material.transparent = true; face.position.set(0, -r * 2.2, r * 0.1); g.add(face);
  const red = std(0xd8262a, { roughness: 0.6 });
  for (const k of [-1, 1]) { const b = box(r * 0.5, r * 2, 0.01, red, [k * r * 0.35, -r * 0.9, 0]); b.rotation.z = -k * 0.35; g.add(b); }
  return shadow(g);
}

// ---------- podium 1-2-3 (1 in the middle) ----------
export function podium(w = 1.1) {
  const g = new THREE.Group(); const cols = { 1: 0xffc83a, 2: 0xc8ccd4, 3: 0xd08a4a }; g.tops = {};
  for (const [n, x, h] of [[2, -w, 0.7], [1, 0, 1.0], [3, w, 0.45]]) {
    g.add(box(w * 0.98, h, w * 0.9, std(0xf4f4f4, { roughness: 0.5 }), [x, h / 2, 0]));
    const f = card(w * 0.5, w * 0.5, (c, W, H) => { c.fillStyle = '#' + cols[n].toString(16).padStart(6, '0'); c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, 7); c.fill(); c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.font = `700 ${H * 0.6}px Cap, sans-serif`; c.fillText(String(n), W / 2, H * 0.71); }, { px: 256 });
    f.face.material.transparent = true; f.position.set(x, h * 0.5, w * 0.451); g.add(f);
    g.tops[n] = V(x, h, 0);
  }
  return shadow(g);
}

// ---------- a cosy christmas room corner: wall with a doorway arch, wooden floor, string lights ----------
export function xmasRoom() {
  const g = new THREE.Group();
  const floorTex = canvasTex(512, 512, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#a8703e' : '#9a6436'; c.fillRect(0, i * H / 8, W, H / 8); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(0, i * H / 8, W, 2); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(6, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const wm = std(0x2f6b55, { roughness: 0.9 }), trim = std(0xf6efe0, { roughness: 0.6 });
  // wall with a 1.6 m wide, 2.6 m tall doorway at x = 0
  g.add(box(6, 3.4, 0.2, wm, [-3.8, 1.7, -1])); g.add(box(6, 3.4, 0.2, wm, [3.8, 1.7, -1])); g.add(box(1.6, 0.8, 0.2, wm, [0, 3.0, -1]));
  g.add(box(0.12, 2.6, 0.3, trim, [-0.86, 1.3, -1])); g.add(box(0.12, 2.6, 0.3, trim, [0.86, 1.3, -1])); g.add(box(1.84, 0.12, 0.3, trim, [0, 2.62, -1]));
  // warm back room through the doorway
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.2), new THREE.MeshBasicMaterial({ color: 0xffc88a })); back.position.set(0, 1.6, -3); g.add(back);
  // string of lights along the top of the wall
  const lights = []; const cols = [0xff5a5a, 0xffd34a, 0x5ab0ff, 0x7dff9a];
  for (let i = 0; i < 26; i++) { const x = -6 + i * 0.48, y = 3.15 - 0.12 * Math.abs(Math.sin(i * 0.9)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: cols[i % 4], toneMapped: false })); b.position.set(x, y, -0.86); g.add(b); const s = glowSprite(cols[i % 4], 0.28); s.position.copy(b.position); s.material.opacity = 0.7; g.add(s); lights.push(s); }
  g.lights = lights; g.doorTop = V(0, 2.56, -1);
  return shadow(g);
}

// ---------- a christmas tree with baubles ----------
export function xmasTree(h = 2.2) {
  const g = new THREE.Group(); const lm = std(0x2f7a4a, { roughness: 0.85 });
  g.add(box(0.12, 0.3, 0.12, std(0x6a4a30), [0, 0.15, 0]));
  for (let i = 0; i < 4; i++) { const rr = h * (0.34 - i * 0.07), hh = h * 0.34, y = h * (0.12 + i * 0.19); const c = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 14), lm); c.position.y = y + hh / 2; g.add(c); }
  const r = rng(9); const cols = [0xd8262a, 0xffc83a, 0x3a8ae8, 0xf4f4f4];
  for (let i = 0; i < 18; i++) { const y = h * (0.18 + r() * 0.68), rr = h * 0.34 * (1 - (y / h - 0.12) / 0.95) * 0.95, a = r() * 6.28; const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 * h / 2.2, 12, 8), new THREE.MeshStandardMaterial({ color: cols[i % 4], metalness: 0.6, roughness: 0.25 })); b.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); g.add(b); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 * h / 2.2), new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false })); star.position.y = h * 0.98; g.add(star);
  const sg = glowSprite(0xffd34a, 0.5); sg.position.y = h * 0.98; g.add(sg);
  return shadow(g);
}

// ---------- wall of 2,000 grey letter tiles with ONE bright tile ----------
export function tileWall(cols = 50, rows = 40, tile = 0.1, hi = [31, 17]) {
  const r = rng(21); const px = 40;
  const tex = canvasTex(cols * px, rows * px, (c, W, H) => {
    c.fillStyle = '#2a2a30'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.font = `700 ${px * 0.6}px Cap, sans-serif`;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = x === hi[0] && y === hi[1]; const L = 'ATGC'[Math.floor(r() * 4)];
      c.fillStyle = on ? '#ffd23a' : ['#8e8e96', '#9a9aa2', '#84848c'][Math.floor(r() * 3)]; c.fillRect(x * px + 2, y * px + 2, px - 4, px - 4);
      c.fillStyle = on ? '#1a1a1a' : '#62626a'; c.fillText(L, x * px + px / 2, y * px + px * 0.72);
    }
  });
  tex.anisotropy = 8;
  const g = new THREE.Group(); const W = cols * tile, H = rows * tile;
  const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.05), [std(0x2a2a30), std(0x2a2a30), std(0x2a2a30), std(0x2a2a30), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), std(0x2a2a30)]);
  m.position.y = H / 2; m.castShadow = m.receiveShadow = true; g.add(m);
  g.hiPos = V(-W / 2 + (hi[0] + 0.5) * tile, H - (hi[1] + 0.5) * tile, 0.03); g.W = W; g.H = H;
  const glow = glowSprite(0xffd23a, tile * 3); glow.position.copy(g.hiPos).add(V(0, 0, 0.02)); g.add(glow); g.glow = glow;
  return g;
}

// ---------- falling letter blocks that pile up into a heap (deterministic in t) ----------
export function junkPile(n = 260, R = 1.6, Hh = 1.1, seed = 8) {
  const g = new THREE.Group(); const r = rng(seed); const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  const mats = 'ATGC'.split('').map((L, i) => { const t = canvasTex(64, 64, (c, W, H) => { c.fillStyle = ['#9a9aa2', '#8a8a92', '#a8a8ae', '#93939a'][i]; c.fillRect(0, 0, W, H); c.strokeStyle = '#55555c'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.fillStyle = '#4a4a52'; c.textAlign = 'center'; c.font = '700 40px Cap, sans-serif'; c.fillText(L, W / 2, H * 0.72); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }); });
  const B = [];
  for (let i = 0; i < n; i++) {
    const u = i / n; // later blocks land higher
    const rad = R * Math.sqrt(r()) * (1 - u * 0.75); const a = r() * 6.28; const yRest = 0.08 + Hh * u * (1 - rad / R) + r() * 0.04;
    const m = new THREE.Mesh(geo, mats[i % 4]); m.castShadow = m.receiveShadow = true; g.add(m);
    B.push({ m, x: Math.cos(a) * rad, z: Math.sin(a) * rad, y: yRest, t0: u * 2.2 + r() * 0.15, rot: [r() * 6, r() * 6, r() * 6], spin: r() * 8 });
  }
  g.update = t => { for (const b of B) { const dt = t - b.t0; if (dt < 0) { b.m.visible = false; continue; } b.m.visible = true; const fall = Math.max(0, 3 - 0.5 * 14 * dt * dt); b.m.position.set(b.x, b.y + fall, b.z); const k = fall > 0 ? dt : Math.sqrt(3 / 7); b.m.rotation.set(b.rot[0] + b.spin * k, b.rot[1] + b.spin * k * 0.6, b.rot[2]); } };
  g.update(0); return g;
}

// ---------- a big translucent "ghost" tower with a question mark (estimated, not yet read) ----------
export function ghostTower(w = 1, h = 8, d = 1) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.28, roughness: 0.2, depthWrite: false }));
  m.position.y = h / 2; g.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); e.position.y = h / 2; g.add(e);
  for (let i = 1; i < 8; i++) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); l.rotation.x = -Math.PI / 2; l.position.y = h * i / 8; g.add(l); }
  g.body = m; return g;
}

// ---------- a magnifying glass (handle along -y), lens faces +z ----------
export function magnifier(r = 0.09) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 10, 32), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.5, roughness: 0.3 })); g.add(rim);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, transmission: 0.8, roughness: 0.05, transparent: true, opacity: 0.45 })); g.add(lens);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.15, r * 1.8, 10), std(0x8a4a2a)); h.position.y = -r * 1.9; g.add(h);
  return shadow(g);
}
