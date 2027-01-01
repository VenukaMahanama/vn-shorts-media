import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { canvasTex, card, rod } from './props.js';
import { rng } from './textures.js';

// ======================================================================
// 2027-01-01 props: flower-covered parade float, 1890 flower carriage, rain.
// All original and generic: no real float designs, logos or characters.
// ======================================================================
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

// a dense petal texture (used as the base of a flower-covered surface)
const _bm = {};
export function bloomMat(pal = ['#d8262a', '#e8404a', '#b81a24', '#ff6a6a'], seed = 1, rep = 4, key = null) {
  const k = key || pal.join() + seed + rep; if (_bm[k]) return _bm[k];
  const draw = (c, W, H) => {
    c.fillStyle = pal[0]; c.fillRect(0, 0, W, H); const r = rng(seed);
    for (let i = 0; i < 1400; i++) {
      const x = r() * W, y = r() * H, s = 6 + r() * 9; c.fillStyle = pal[Math.floor(r() * pal.length)];
      for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283 + r(); c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.55, s * 0.35, a, 0, 6.283); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(x, y, s * 0.22, 0, 6.283); c.fill();
    }
  };
  const t = canvasTex(512, 512, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  return (_bm[k] = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.85 }));
}
export const PAL = {
  rose: ['#c8102a', '#e0283c', '#a80c20', '#ff5060'],
  gold: ['#f2a10a', '#ffc21a', '#ff8a00', '#ffd84a'],
  sky: ['#2a78d0', '#3f90e8', '#1f5fb0', '#8ac4ff'],
  leaf: ['#2f7a3a', '#3f9a4a', '#25602e', '#5ab05a'],
  white: ['#f4f0e6', '#ffffff', '#e8e0d0', '#fff6e0'],
  pink: ['#f27aa8', '#ff9ac0', '#e05a8a', '#ffc0d8'],
  seed: ['#3a2416', '#5a3a22', '#2a1a10', '#7a5434'],
};

// instanced little flower heads scattered over a mesh's surface, facing out
const flowerGeo = (() => { const g = new THREE.SphereGeometry(1, 14, 9); g.scale(1, 0.42, 1); return g; })();
export function scatterBlooms(mesh, n, colors, size = 0.09, seed = 3) {
  mesh.updateMatrixWorld(true);
  const s = new MeshSurfaceSampler(mesh).build(); const r = rng(seed);
  const im = new THREE.InstancedMesh(flowerGeo, std(0xffffff, { roughness: 0.75 }), n);
  const p = V3(0, 0, 0), nr = V3(0, 0, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    s.sample(p, nr); q.setFromUnitVectors(V3(0, 1, 0), nr.normalize()); const k = size * (0.7 + r() * 0.6);
    m.compose(p.clone().addScaledVector(nr, k * 0.2), q, V3(k, k, k)); im.setMatrixAt(i, m);
    im.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]));
  }
  im.castShadow = true; im.receiveShadow = true;
  im.position.copy(mesh.position); im.quaternion.copy(mesh.quaternion); im.scale.copy(mesh.scale);
  // samples are in the mesh's local frame: copy its transform
  return im;
}
function covered(geo, pal, n, size, seed, rep = 4) {
  const m = new THREE.Mesh(geo, bloomMat(pal, seed, rep)); const g = new THREE.Group(); g.add(m);
  if (n) g.add(scatterBlooms(m, n, pal, size, seed + 7)); g.mesh = m; return g;
}

// a single rose bloom (petals round a centre), radius ~s
export function roseBloom(s = 0.3, color = 0xd0182c) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.55 }); const d = std(new THREE.Color(color).multiplyScalar(0.7), { roughness: 0.55 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(s * 0.45, 16, 12), d); core.scale.y = 1.1; core.position.y = s * 0.2; g.add(core);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283 + ring * 0.5, R = s * (0.35 + ring * 0.3);
    const p = new THREE.Mesh(new THREE.SphereGeometry(s * (0.42 + ring * 0.12), 12, 8, 0, Math.PI), m);
    p.position.set(Math.cos(a) * R, s * (0.2 - ring * 0.12), Math.sin(a) * R); p.rotation.set(0, -a + Math.PI / 2, 0.35 + ring * 0.35); p.rotateX(-Math.PI / 2 + 0.3);
    g.add(p);
  }
  return shadow(g);
}
// rose on a stem in a little glass vial of water (vial bottom at y=0)
export function roseVial(s = 1) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.32, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 0.16; g.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.04, 0.22, 20), new THREE.MeshStandardMaterial({ color: 0x7ac8f0, transparent: true, opacity: 0.55, roughness: 0.1 })); water.position.y = 0.115; g.add(water);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 20), std(0x3aa04a, { roughness: 0.5 })); cap.position.y = 0.33; g.add(cap);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), std(0x2f7a3a)); stem.position.y = 0.38; g.add(stem);
  const lf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 6), std(0x3f9a4a)); lf.scale.set(1.3, 0.2, 0.55); lf.position.set(0.07, 0.5, 0); lf.rotation.z = 0.5; g.add(lf);
  const b = roseBloom(0.11); b.position.y = 0.72; g.add(b);
  g.scale.setScalar(s); return shadow(g);
}

// the float: chassis skirted in roses, a giant smiling sun of marigolds, blue petal waves, big roses.
// length along x (~9), front at +x. .sun, .face parts. Height ~6.
export function paradeFloat({ blooms = true } = {}) {
  const g = new THREE.Group(); const N = blooms ? 1 : 0;
  const base = covered(new THREE.BoxGeometry(9, 1.0, 3.4), PAL.rose, 2600 * N, 0.11, 2, 6); base.position.y = 0.6; g.add(base);
  const lip = covered(new THREE.BoxGeometry(9.3, 0.25, 3.7), PAL.leaf, 900 * N, 0.09, 4, 8); lip.position.y = 1.2; g.add(lip);
  // blue petal waves along the sides
  for (const z of [-1.35, 1.35]) for (let i = 0; i < 4; i++) {
    const w = covered(new THREE.SphereGeometry(0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), PAL.sky, 220 * N, 0.08, 10 + i, 2);
    w.scale.set(1.3, 1.1, 0.7); w.position.set(-3.2 + i * 2.1, 1.3, z); g.add(w);
    const cr = covered(new THREE.TorusGeometry(0.45, 0.16, 8, 20, Math.PI), PAL.white, 90 * N, 0.06, 20 + i, 2); cr.position.set(-2.8 + i * 2.1, 1.9, z); cr.rotation.z = 0.3; g.add(cr);
  }
  // the sun
  const sun = new THREE.Group(); sun.position.set(-0.6, 4.0, 0); g.add(sun); g.sun = sun;
  const disc = covered(new THREE.SphereGeometry(1.6, 40, 28), PAL.gold, 1600 * N, 0.1, 30, 4); sun.add(disc);
  const rays = new THREE.Group(); sun.add(rays); g.rays = rays;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const rr = covered(new THREE.ConeGeometry(0.34, 1.2, 12), i % 2 ? PAL.gold : ['#ff7a00', '#ff9a1a', '#e86a00', '#ffb040'], 70 * N, 0.07, 40 + i, 1); rr.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0); rr.rotation.z = a - Math.PI / 2; rays.add(rr); }
  // face of dark seeds (front = +z)
  const seedM = bloomMat(PAL.seed, 50, 2);
  const face = new THREE.Group(); sun.add(face); g.face = face;
  for (const x of [-0.55, 0.55]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), seedM); e.scale.set(1, 1.3, 0.5); e.position.set(x, 0.35, 1.52); face.add(e); const hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xffffff, { roughness: 0.3 })); hl.position.set(x + 0.06, 0.45, 1.6); face.add(hl); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.09, 10, 24, Math.PI), seedM); smile.rotation.z = Math.PI; smile.position.set(0, -0.15, 1.5); face.add(smile); g.smile = smile;
  for (const x of [-0.95, 0.95]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), bloomMat(PAL.pink, 51, 1)); ch.scale.set(1, 0.7, 0.4); ch.position.set(x, -0.15, 1.38); face.add(ch); }
  // back face copy so it reads from behind too
  const face2 = face.clone(); face2.rotation.y = Math.PI; sun.add(face2); g.smile2 = face2.children.find(o => o.geometry && o.geometry.type === 'TorusGeometry');
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 16), bloomMat(PAL.leaf, 9, 2)); pole.position.set(-0.6, 2.2, 0); g.add(pole);
  // giant roses at the front and back
  [[3.4, 1.35, 0.9, 0.55], [3.4, 1.35, -0.9, 0.55], [3.9, 1.3, 0, 0.7], [-3.9, 1.3, 0.6, 0.5], [-3.9, 1.3, -0.6, 0.5], [1.8, 1.3, 0, 0.45]].forEach(([x, y, z, s]) => { const b = roseBloom(s); b.position.set(x, y + s * 0.2, z); g.add(b); });
  // wheels hidden by the skirt
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// bare steel frame of the same float (for the "underneath" shot)
export function floatFrame() {
  const g = new THREE.Group(); const m = std(0x8a9098, { metalness: 0.7, roughness: 0.35 }); const r = 0.045;
  const P = (x, y, z) => V3(x, y, z);
  for (const y of [0.1, 1.1]) for (const z of [-1.7, 1.7]) g.add(rod(P(-4.5, y, z), P(4.5, y, z), r, m));
  for (let x = -4.5; x <= 4.51; x += 1.5) { for (const z of [-1.7, 1.7]) g.add(rod(P(x, 0.1, z), P(x, 1.1, z), r, m)); g.add(rod(P(x, 1.1, -1.7), P(x, 1.1, 1.7), r, m)); g.add(rod(P(x, 0.1, -1.7), P(x + 0.75, 1.1, -1.7), r * 0.8, m)); }
  // sun: rings of steel + chicken-wire-like mesh
  const c = P(-0.6, 4.0, 0);
  g.add(rod(P(-0.6, 1.1, 0), c.clone().add(P(0, -1.6, 0)), 0.09, m));
  for (let i = 0; i < 6; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.035, 8, 40), m); ring.position.copy(c); ring.rotation.y = i / 6 * Math.PI; g.add(ring); }
  const eq = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.035, 8, 40), m); eq.position.copy(c); eq.rotation.x = Math.PI / 2; g.add(eq);
  const wire = new THREE.Mesh(new THREE.SphereGeometry(1.58, 18, 12), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, wireframe: true, metalness: 0.6, roughness: 0.4 })); wire.position.copy(c); g.add(wire);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(rod(c.clone().add(P(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0)), c.clone().add(P(Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0)), 0.03, m)); }
  return shadow(g);
}

// a cartoon horse, facing +x, hooves at y=0. update(t, speed)
export function horse(color = 0x8a5a34) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.7 }), dk = std(0x2a1a10, { roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 16), m); body.rotation.z = Math.PI / 2; body.position.y = 1.15; g.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 12), m); neck.position.set(0.62, 1.55, 0); neck.rotation.z = -0.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(0.85, 1.85, 0); g.add(head);
  const hm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 4, 12), m); hm.rotation.z = -1.1; hm.position.set(0.12, -0.08, 0); head.add(hm);
  for (const z of [-0.09, 0.09]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0x111111, { roughness: 0.2 })); e.position.set(0.05, 0.05, z * 1.2); head.add(e); const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), m); ear.position.set(-0.04, 0.16, z); head.add(ear); }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.06), dk); mane.position.set(0.55, 1.68, 0); mane.rotation.z = -0.6; g.add(mane);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 4, 8), dk); tail.position.set(-0.85, 1.0, 0); tail.rotation.z = -0.4; g.add(tail);
  const legs = [[0.45, 0.16], [0.45, -0.16], [-0.45, 0.16], [-0.45, -0.16]].map(([x, z], i) => { const L = new THREE.Group(); L.position.set(x, 1.0, z); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.95, 10), m); l.position.y = -0.48; L.add(l); const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.1, 10), dk); hf.position.y = -0.95; L.add(hf); g.add(L); return L; });
  // a flower garland round the neck
  const gar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), bloomMat(PAL.rose, 61, 1)); gar.position.set(0.55, 1.45, 0); gar.rotation.set(0, Math.PI / 2, 0.9); g.add(gar);
  g.update = (t, sp = 1) => { legs.forEach((L, i) => { L.rotation.z = Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35 * sp; }); head.rotation.z = Math.sin(t * 3.5) * 0.06 * sp; tail.rotation.z = -0.4 + Math.sin(t * 5) * 0.15; };
  return shadow(g);
}
// an open carriage covered in flowers, facing +x
export function flowerCarriage() {
  const g = new THREE.Group();
  const body = covered(new THREE.BoxGeometry(1.8, 0.6, 1.2), PAL.pink, 500, 0.07, 70, 3); body.position.set(0, 0.95, 0); g.add(body);
  const seat = covered(new THREE.BoxGeometry(0.5, 0.7, 1.2), PAL.white, 160, 0.06, 71, 2); seat.position.set(-0.65, 1.45, 0); g.add(seat);
  const arch = covered(new THREE.TorusGeometry(0.6, 0.09, 8, 24, Math.PI), PAL.rose, 200, 0.06, 72, 2); arch.position.set(-0.2, 1.25, 0); arch.rotation.y = Math.PI / 2; g.add(arch);
  const wm = std(0x5a3a22, { roughness: 0.6 }), wy = std(0xe8b020, { roughness: 0.5 });
  const wheels = [];
  for (const [x, r] of [[0.6, 0.42], [-0.6, 0.55]]) for (const z of [-0.68, 0.68]) {
    const w = new THREE.Group(); w.position.set(x, r, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 28), wm); w.add(rim);
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, r * 2, 6), wy); s.rotation.z = i / 8 * Math.PI; w.add(s); }
    const gar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 28), bloomMat(PAL.gold, 73, 2)); w.add(gar);
    g.add(w); wheels.push([w, r]);
  }
  g.add(rod(V3(0.9, 0.9, 0.3), V3(1.7, 1.0, 0.3), 0.03, wm)); g.add(rod(V3(0.9, 0.9, -0.3), V3(1.7, 1.0, -0.3), 0.03, wm));
  g.roll = d => wheels.forEach(([w, r]) => { w.rotation.z = -d / r; });
  return shadow(g);
}
// falling rain streaks in a box; update(t)
export function rain(n = 1500, area = [20, 10, 14], seed = 5, len = 0.35, opacity = 0.55) {
  const r = rng(seed); const base = []; for (let i = 0; i < n; i++) base.push([(r() - 0.5) * area[0], r() * area[1], (r() - 0.5) * area[2], 9 + r() * 5]);
  const pos = new Float32Array(n * 6); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity, depthWrite: false }));
  ls.frustumCulled = false;
  ls.update = t => { for (let i = 0; i < n; i++) { const b = base[i]; let y = (b[1] - b[3] * t) % area[1]; if (y < 0) y += area[1]; const x = b[0] + 0.05 * y; pos.set([x, y, b[2], x - 0.02, y + len, b[2]], i * 6); } geo.attributes.position.needsUpdate = true; };
  ls.update(0); return ls;
}
// splash rings on the ground (flat, additive)
export function puddleDrops(n = 60, area = [16, 10], seed = 9) {
  const r = rng(seed); const g = new THREE.Group(); const D = [];
  const m0 = new THREE.MeshBasicMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 20), m0.clone()); m.rotation.x = -Math.PI / 2; m.position.set((r() - 0.5) * area[0], 0.02, (r() - 0.5) * area[1]); g.add(m); D.push([m, r() * 0.6, 0.5 + r() * 0.3]); }
  g.update = t => D.forEach(([m, ph, p]) => { const u = ((t + ph) % p) / p; m.scale.setScalar(0.02 + u * 0.16); m.material.opacity = 0.5 * (1 - u); });
  return g;
}
export function topHat(h, color = 0x1a1a1a) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.6 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.2, 24), m); c.position.y = 0.1; g.add(c);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), m); g.add(b);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.106, 0.04, 24), std(0x8a1a1a)); band.position.y = 0.03; g.add(band);
  g.position.set(0, 0.15, -0.01); g.rotation.x = -0.08; h.j.head.add(shadow(g)); return g;
}
export function orangeTree(h = 3, seed = 2) {
  const g = new THREE.Group(); const r = rng(seed);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.05, h * 0.07, h * 0.45, 10), std(0x7a5234)); tr.position.y = h * 0.22; g.add(tr);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(h * 0.36, 2), std(0x2f8a3a, { roughness: 0.9 })); crown.position.y = h * 0.66; g.add(crown);
  const om = std(0xff8a10, { roughness: 0.5 });
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, b = r() * 1.2 - 0.3, R = h * 0.36; const o = new THREE.Mesh(new THREE.SphereGeometry(h * 0.045, 10, 8), om); o.position.set(Math.cos(a) * Math.cos(b) * R, h * 0.66 + Math.sin(b) * R, Math.sin(a) * Math.cos(b) * R); g.add(o); }
  return shadow(g);
}
// a growing garden bed of flowers; grow(k 0..1) pops them up in sequence
export function flowerBed(n = 80, area = [6, 3], seed = 4, pals = [PAL.rose, PAL.gold, PAL.pink, PAL.white]) {
  const r = rng(seed); const g = new THREE.Group(); const F = [];
  const stemM = std(0x3a8a3a);
  for (let i = 0; i < n; i++) {
    const f = new THREE.Group(); const hgt = 0.3 + r() * 0.35;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, hgt, 6), stemM); st.position.y = hgt / 2; f.add(st);
    const pal = pals[Math.floor(r() * pals.length)];
    const hd = r() < 0.5 ? roseBloom(0.07, new THREE.Color(pal[0]).getHex()) : (() => { const d = new THREE.Group(); const pm = std(new THREE.Color(pal[1]).getHex(), { roughness: 0.6 }); for (let p = 0; p < 7; p++) { const a = p / 7 * 6.283; const pe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), pm); pe.scale.set(1.5, 0.3, 0.7); pe.position.set(Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055); pe.rotation.y = -a; d.add(pe); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0x5a3a1a)); c.position.y = 0.01; d.add(c); d.rotation.x = 0.4; return d; })();
    hd.position.y = hgt; f.add(hd);
    f.position.set((r() - 0.5) * area[0], 0, (r() - 0.5) * area[1]); f.rotation.y = r() * 6;
    g.add(f); F.push([f, r()]);
  }
  g.grow = k => F.forEach(([f, d]) => { const u = Math.min(1, Math.max(0, (k - d * 0.6) / 0.4)); const e = 1 - (1 - u) ** 3; f.scale.setScalar(0.001 + e); });
  g.grow(1); return shadow(g);
}
// a square sample tile of one natural material with a label under it
export function materialTile(kind, w = 1.3) {
  const pal = { flowers: PAL.rose, leaves: PAL.leaf, seeds: ['#c8a060', '#e0c080', '#8a6a3a', '#f0e0b0'], bark: ['#5a3a22', '#7a5234', '#4a2c18', '#9a7050'] }[kind];
  const tex = canvasTex(512, 512, (c, W, H) => {
    const r = rng(kind.length * 7);
    c.fillStyle = pal[0]; c.fillRect(0, 0, W, H);
    if (kind === 'flowers') { for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, s = 18 + r() * 16; c.fillStyle = pal[i % 4]; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.5, s * 0.32, a, 0, 6.283); c.fill(); } c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(x, y, s * 0.2, 0, 6.283); c.fill(); } }
    if (kind === 'leaves') { for (let i = 0; i < 180; i++) { const x = r() * W, y = r() * H, s = 30 + r() * 24, a = r() * 6.283; c.fillStyle = pal[i % 4]; c.beginPath(); c.ellipse(x, y, s, s * 0.42, a, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.stroke(); } }
    if (kind === 'seeds') { for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, s = 5 + r() * 4; c.fillStyle = pal[i % 4]; c.beginPath(); c.ellipse(x, y, s, s * 0.62, r() * 6.283, 0, 6.283); c.fill(); } }
    if (kind === 'bark') { for (let i = 0; i < 90; i++) { const x = r() * W; c.strokeStyle = pal[i % 4]; c.lineWidth = 6 + r() * 14; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= H; y += 24) c.lineTo(x + Math.sin(y * 0.03 + i) * 10, y); c.stroke(); } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(20,10,5,0.35)'; c.fillRect(r() * W, r() * H, 30 + r() * 40, 4); } }
  });
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.BoxGeometry(w, w, 0.12), [std(0xe8dcc0), std(0xe8dcc0), std(0xe8dcc0), std(0xe8dcc0), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 3, roughness: 0.85 }), std(0xe8dcc0)]);
  g.add(t);
  const lab = card(w, w * 0.28, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.font = `700 ${H * 0.62}px Cap, sans-serif`; c.fillText(kind.toUpperCase(), W / 2, H * 0.73); }, { px: 512, emissive: true });
  lab.position.set(0, -w * 0.5 - w * 0.2, 0.07); g.add(lab);
  return shadow(g);
}
// tweezers: tips at local (0,0,0), handle up +y
export function tweezers(len = 0.35) {
  const g = new THREE.Group(); const m = std(0xd0d4da, { metalness: 0.85, roughness: 0.25 });
  g.arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.y = len; const b = new THREE.Mesh(new THREE.BoxGeometry(0.018, len, 0.006), m); b.position.set(0, -len / 2, 0); a.add(b); a.rotation.z = s * 0.06; g.add(a); return a; });
  g.pinch = k => g.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.06 * (1 - k); });
  return shadow(g);
}
export function seedMesh(s = 0.03, color = 0x3a2416) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), std(color, { roughness: 0.6 })); m.scale.set(1, 0.6, 0.6); m.castShadow = true; return m; }
// storm cloud (dark)
export function stormCloud(s = 1, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed); const m = new THREE.MeshStandardMaterial({ color: 0x5a6270, roughness: 1, emissive: 0x20242c, emissiveIntensity: 0.4 });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(s * (0.55 + r() * 0.5), 18, 12), m); b.position.set((i - 4) * s * 0.55, r() * s * 0.35, (r() - 0.5) * s * 0.7); b.scale.y = 0.72; g.add(b); }
  return g;
}
// welding glow + sparks point (use props.sparks for the sparks)
