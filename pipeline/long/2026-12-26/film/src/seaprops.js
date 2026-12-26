// 2026-12-26 props: ocean, generic yachts (classic 1940s cutter and a modern 100-ft racer), flying boat, radio, pier, headland, rain, map.
// All original generic designs: no real boat liveries, logos or sail numbers.
import * as THREE from 'three';
import { rng } from './textures.js';
import { canvasTex, glowSprite } from './props.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- ocean
// update(t) moves the waves; height(x, z, t) for floating things. amp scales wave height, scale scales wavelength.
export function ocean({ size = 260, seg = 170, deep = 0x0c5a96, light = 0x2aa3dc, foam = 0xf2f8ff, amp = 1, scale = 1, farColor = null } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position; const base = Float32Array.from(pos.array);
  const col = new Float32Array(pos.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  const farM = new THREE.Mesh(new THREE.RingGeometry(size * 0.45, 5000, 64, 1), new THREE.MeshStandardMaterial({ color: farColor ?? light, roughness: 0.3 }));
  farM.rotation.x = -Math.PI / 2; farM.position.y = -0.15; farM.receiveShadow = true; g.add(farM); g.far = farM;
  const WV = [[1, 0.25, 26, 0.36, 1, 0.3], [0.65, -0.75, 15, 0.22, 1.05, 1.7], [-0.25, 1, 9, 0.13, 1.2, 2.9], [0.9, 0.45, 5, 0.06, 1.4, 4.1], [0.2, -1, 3.2, 0.035, 1.6, 5.3]];
  const W = WV.map(([dx, dz, lam, a, sp, ph]) => { const l = Math.hypot(dx, dz); return { dx: dx / l, dz: dz / l, lam, a, sp, ph }; });
  g.amp = amp; g.scale_ = scale; g.cDeep = new THREE.Color(deep); g.cLight = new THREE.Color(light); g.cFoam = new THREE.Color(foam);
  g.height = (x, z, t) => {
    let y = 0;
    for (const w of W) {
      const lam = w.lam * g.scale_; if (lam < (size / seg) * 2.2 && !g.fine) continue;
      const k = 2 * Math.PI / lam, om = Math.sqrt(9.8 * k) * w.sp;
      const s = Math.sin(k * (w.dx * x + w.dz * z) - om * t + w.ph);
      y += w.a * g.amp * (s + 0.35 * (s * s - 0.5)); // slightly peaky crests
    }
    return y;
  };
  const c = new THREE.Color();
  g.update = (t) => {
    const A = pos.array, a0 = 0.6 * g.amp;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      const y = g.height(x + g.position.x, z + g.position.z, t);
      A[i * 3 + 1] = y;
      const h = y / a0;
      c.copy(g.cDeep).lerp(g.cLight, smooth((h + 1.1) / 2.2));
      if (h > 0.75) c.lerp(g.cFoam, smooth((h - 0.75) / 0.5) * 0.85);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  };
  g.update(0);
  return g;
}
// put a boat on the water: position (x, z), heading yaw, extra heel. Pitch/roll follow the waves.
export function ride(oc, boat, t, x, z, yaw = 0, heel = 0, lift = 0) {
  const L = boat.L, fx = Math.cos(yaw), fz = -Math.sin(yaw);
  const h0 = oc.height(x, z, t);
  const hb = oc.height(x + fx * L * 0.35, z + fz * L * 0.35, t), hs = oc.height(x - fx * L * 0.35, z - fz * L * 0.35, t);
  const hp = oc.height(x - fz * L * 0.12, z + fx * L * 0.12, t), hq = oc.height(x + fz * L * 0.12, z - fx * L * 0.12, t);
  boat.position.set(x, (h0 * 0.5 + (hb + hs) * 0.25) + lift, z);
  boat.rotation.set(0, yaw, 0);
  boat.inner.rotation.set(heel + Math.atan2(hq - hp, L * 0.24) * 0.6, 0, Math.atan2(hb - hs, L * 0.7));
}

// ---------------------------------------------------------------- yachts
function hullGeo(L, B, F, D, modern, colors) {
  const nu = 44, nv = 18, P = [], C = [], I = [];
  const wf = u => modern ? (0.78 + 0.22 * smooth(u / 0.45)) * (1 - Math.pow(Math.max(0, (u - 0.42) / 0.58), 2.1)) : Math.pow(Math.sin(Math.PI * (0.07 + 0.93 * u)), 0.62);
  const ff = u => modern ? F * (1 + 0.25 * u) : F * (1 + 0.55 * u * u + 0.25 * (1 - u) * (1 - u));
  const df = u => modern ? D * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * (0.15 + 0.8 * u)), 0.6)) : D * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * u)), 0.55);
  const cTop = new THREE.Color(colors.hull), cStripe = new THREE.Color(colors.stripe), cBot = new THREE.Color(colors.bottom);
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, w = wf(u) * B / 2 + 0.002, f = ff(u), d = df(u);
    for (let j = 0; j <= nv; j++) {
      const th = Math.PI * j / nv, cs = Math.cos(th), sn = Math.sin(th);
      const lat = w * Math.sign(cs) * Math.pow(Math.abs(cs), modern ? 0.55 : 0.85);
      const y = f - (f + d) * Math.pow(sn, modern ? 0.45 : 0.9);
      P.push((u - 0.5) * L, y, lat);
      const cc = y < -0.02 * L * 0 - 0.03 ? cBot : (y > f * 0.55 && y < f * 0.78 ? cStripe : cTop);
      C.push(cc.r, cc.g, cc.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  // deck
  const DP = [], DI = [];
  for (let i = 0; i <= nu; i++) { const u = i / nu, w = wf(u) * B / 2 * 0.985, f = ff(u); DP.push((u - 0.5) * L, f, -w, (u - 0.5) * L, f, w); }
  for (let i = 0; i < nu; i++) { const a = i * 2; DI.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(DP, 3)); dg.setIndex(DI); dg.computeVertexNormals();
  return { g, dg, wf, ff };
}
function sailGeo(luff0, head, clew, camber, nu = 12, nv = 8, roach = 0) {
  // luff from luff0 to head; leech from clew to head. camber along +z.
  const P = [], UV = [], I = [];
  for (let a = 0; a <= nv; a++) {
    const r = a / nv;
    const L = luff0.clone().lerp(head, r), E = clew.clone().lerp(head, r);
    E.x += roach * Math.sin(Math.PI * r) * (clew.x < luff0.x ? -1 : 1);
    const chord = L.distanceTo(E);
    for (let b = 0; b <= nu; b++) {
      const s = b / nu, p = L.clone().lerp(E, s);
      p.z += camber * chord * Math.sin(Math.PI * Math.pow(s, 0.8));
      P.push(p.x, p.y, p.z); UV.push(s, r);
    }
  }
  for (let a = 0; a < nv; a++) for (let b = 0; b < nu; b++) { const i = a * (nu + 1) + b, j = i + nu + 1; I.push(i, j, i + 1, i + 1, j, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// L metres long; bow points +x. root.inner gets pitch/roll; root.main / root.jib are the sails; root.boom pivots at the mast.
export function yacht({ L = 10.7, modern = false, hull = 0xf6f3ea, stripe = 0x1d3f72, bottom = 0xb8402e, deck = 0xc99a5c, sail = 0xfbf8ef, sailDark = null, mastH = null, side = 1, sheet = 0.18 } = {}) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const B = modern ? L * 0.21 : L * 0.29, F = modern ? L * 0.06 : L * 0.075, D = modern ? L * 0.05 : L * 0.13;
  const { g, dg, wf, ff } = hullGeo(L, B, F, D, modern, { hull, stripe, bottom });
  const hm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: modern ? 0.3 : 0.45, metalness: modern ? 0.2 : 0.0, side: THREE.DoubleSide }));
  inner.add(hm);
  inner.add(new THREE.Mesh(dg, std(deck, { roughness: 0.7 })));
  const metal = std(modern ? 0x24282e : 0xb8a27a, { roughness: modern ? 0.35 : 0.6, metalness: modern ? 0.4 : 0 });
  const mx = modern ? L * 0.08 : L * 0.08, deckY = ff(0.55);
  // cabin / coachroof
  if (modern) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(L * 0.22, F * 0.5, B * 0.5), std(0x30343a, { roughness: 0.3 })); cr.position.set(L * -0.02, deckY + F * 0.2, 0); inner.add(cr);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(L * 0.05, L * 0.2, 0.06 * L / 10), metal); fin.position.set(mx, -L * 0.12, 0); inner.add(fin);
    const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(L * 0.018, L * 0.09, 6, 12), metal); bulb.rotation.z = Math.PI / 2; bulb.position.set(mx - L * 0.02, -L * 0.22, 0); inner.add(bulb);
    for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.012, L * 0.012, L * 0.004, 16), metal); w.rotation.x = Math.PI / 2; w.position.set(-L * 0.4, deckY + L * 0.02, z * B * 0.32); inner.add(w); }
  } else {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(L * 0.28, F * 0.7, B * 0.52), std(0xa8743e, { roughness: 0.6 })); cab.position.set(-L * 0.05, deckY + F * 0.3, 0); inner.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(L * 0.3, F * 0.12, B * 0.56), std(0xf0ece0)); roof.position.set(-L * 0.05, deckY + F * 0.68, 0); inner.add(roof);
    for (let k = 0; k < 3; k++) for (const z of [-1, 1]) { const p = new THREE.Mesh(new THREE.CircleGeometry(F * 0.13, 16), std(0x2a3a4a, { roughness: 0.1, metalness: 0.5 })); p.position.set(-L * 0.15 + k * L * 0.09, deckY + F * 0.33, z * (B * 0.261 + 0.005)); p.rotation.y = z > 0 ? 0 : Math.PI; inner.add(p); }
    const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, L * 0.14, 8), std(0x7a5232)); tiller.rotation.z = Math.PI / 2 - 0.25; tiller.position.set(-L * 0.42, ff(0.05) + 0.12, 0); inner.add(tiller);
  }
  const H = (mastH ?? (modern ? 1.45 : 1.25)) * L;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.006, L * 0.009, H, 10), metal); mast.position.set(mx, deckY + H / 2, 0); inner.add(mast);
  // rigging wires
  const wireM = new THREE.LineBasicMaterial({ color: 0x3a3a3a });
  const wire = (a, b) => inner.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), wireM));
  const top = V3(mx, deckY + H, 0);
  wire(top, V3(L * 0.5, ff(1) + 0.02, 0)); wire(top, V3(-L * 0.48, ff(0) + 0.05, 0));
  for (const z of [-1, 1]) wire(V3(mx, deckY + H * 0.92, 0), V3(mx - L * 0.02, deckY, z * wf(0.58) * B / 2 * 0.95));
  // boom + mainsail (pivot at mast)
  const boom = new THREE.Group(); boom.position.set(mx, deckY + L * 0.07, 0); inner.add(boom);
  const bl = modern ? L * 0.42 : L * 0.46;
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.006, L * 0.006, bl, 8), metal); bm.rotation.z = Math.PI / 2; bm.position.x = -bl / 2; boom.add(bm);
  const sailMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, metalness: 0 });
  const mainC = sailDark ?? sail;
  const mg = sailGeo(V3(0, 0.02, 0), V3(0, H - L * 0.09, 0), V3(-bl * 0.98, 0.02, 0), 0.08 * side, 14, 10, modern ? L * 0.06 : 0);
  const main = new THREE.Mesh(mg, sailMat(mainC)); boom.add(main);
  // battens / seams for a little detail
  const seamM = new THREE.LineBasicMaterial({ color: modern ? 0x5a5f66 : 0xd8d2c0 });
  for (let k = 1; k < 5; k++) { const r = k / 5; const a = V3(0, 0.02 + r * (H - L * 0.16), 0.0), b = V3(-bl * 0.98 * (1 - r), 0.02 + r * (H - L * 0.16), 0); boom.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), seamM)); }
  boom.rotation.y = side * sheet;
  // jib
  const tack = V3(L * 0.49, ff(1) + 0.02, 0), head = V3(mx + L * 0.01, deckY + H * (modern ? 0.92 : 0.8), 0), clew = V3(mx - L * 0.06, deckY + L * 0.04, -side * B * 0.3);
  const jib = new THREE.Mesh(sailGeo(tack, head, clew, 0.07 * side * -1, 12, 8), sailMat(sailDark ? sailDark : sail)); inner.add(jib);
  shadow(root);
  // lines are not meshes; fine.
  root.inner = inner; root.main = main; root.jib = jib; root.boom = boom; root.L = L; root.deckY = deckY; root.mastTop = top; root.B = B; root.ff = ff; root.wf = wf;
  return root;
}

// ---------------------------------------------------------------- flying boat (generic, unmarked)
export function flyingBoat(s = 1) {
  const g = new THREE.Group(); const m = std(0x8c9aa6, { roughness: 0.45, metalness: 0.3 }), d = std(0x4a5560, { roughness: 0.5 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(1.3 * s, 15 * s, 8, 20), m); fus.rotation.z = Math.PI / 2; fus.scale.set(1, 1, 0.85); g.add(fus);
  const tailB = new THREE.Mesh(new THREE.ConeGeometry(1.1 * s, 6 * s, 16), m); tailB.rotation.z = Math.PI / 2; tailB.position.x = -10 * s; tailB.position.y = 0.5 * s; g.add(tailB);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2 * s, 0.35 * s, 32 * s), m); wing.position.set(1 * s, 2.3 * s, 0); g.add(wing);
  const pyl = new THREE.Mesh(new THREE.BoxGeometry(2.2 * s, 1.2 * s, 0.6 * s), m); pyl.position.set(1 * s, 1.6 * s, 0); g.add(pyl);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(2.5 * s, 4 * s, 0.25 * s), m); fin.position.set(-12 * s, 2.3 * s, 0); g.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(2 * s, 0.2 * s, 9 * s), m); stab.position.set(-12 * s, 1.0 * s, 0); g.add(stab);
  const props = [];
  for (const z of [-4.5, 4.5]) {
    const n = new THREE.Mesh(new THREE.CapsuleGeometry(0.55 * s, 2.6 * s, 6, 14), d); n.rotation.z = Math.PI / 2; n.position.set(2.2 * s, 2.3 * s, z * s); g.add(n);
    const p = new THREE.Mesh(new THREE.CircleGeometry(1.5 * s, 24), new THREE.MeshBasicMaterial({ color: 0x9aa4ae, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); p.rotation.y = Math.PI / 2; p.position.set(4.0 * s, 2.3 * s, z * s); g.add(p); props.push(p);
  }
  for (const z of [-13, 13]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.3 * s, 1.6 * s, 4, 10), m); f.rotation.z = Math.PI / 2; f.position.set(1 * s, 0.9 * s, z * s); g.add(f); const st = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 1.3 * s, 0.15 * s), m); st.position.set(1 * s, 1.6 * s, z * s); g.add(st); }
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.2 * s, 0.6 * s, 1.6 * s), std(0x1a2632, { roughness: 0.1, metalness: 0.6 })); win.position.set(8.3 * s, 0.85 * s, 0); g.add(win);
  g.props = props;
  return shadow(g);
}

// ---------------------------------------------------------------- old ship radio (generic)
export function oldRadio() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.32), std(0x3a4a3a, { roughness: 0.5, metalness: 0.2 })); body.position.y = 0.19; g.add(body);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.32), std(0x22281f, { roughness: 0.4 })); face.position.set(0, 0.19, 0.161); g.add(face);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb040, emissiveIntensity: 0 })); dial.position.set(-0.14, 0.22, 0.163); g.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.07, 0.002), std(0x1a1a1a)); needle.position.set(-0.14, 0.22, 0.166); g.add(needle);
  for (const [x, y] of [[0.08, 0.14], [0.18, 0.14], [0.08, 0.27], [0.18, 0.27]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), std(0xd8d0c0, { roughness: 0.3 })); k.rotation.x = Math.PI / 2; k.position.set(x, y, 0.175); g.add(k); }
  for (let i = 0; i < 5; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.004), std(0x111111)); sl.position.set(-0.14, 0.09 + i * 0.012 - 0.03, 0.163); g.add(sl); }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 6), std(0x999999, { metalness: 0.8, roughness: 0.3 })); ant.position.set(0.25, 0.55, 0); ant.rotation.z = -0.3; g.add(ant);
  g.dial = dial; g.needle = needle;
  return shadow(g);
}

// ---------------------------------------------------------------- pier
export function pier(len = 24, w = 3.2) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 1024, (c, W, H) => { c.fillStyle = '#9a7448'; c.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 40; i++) { const y = i * H / 40; c.fillStyle = `rgba(60,40,20,${0.25 + r() * 0.2})`; c.fillRect(0, y, W, 3); for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,25,10' : '200,170,120'},0.15)`; c.fillRect(r() * W, y + r() * H / 40, 30 + r() * 60, 2); } } });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, len), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); deck.position.y = 1.2; g.add(deck);
  const pm = std(0x6a4a2a, { roughness: 0.9 });
  for (let z = -len / 2 + 0.5; z <= len / 2; z += 3) for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.4, 10), pm); p.position.set(x, 0, z); g.add(p); }
  for (let z = -len / 2 + 2; z <= len / 2; z += 5) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.35, 12), std(0x2a2a2a, { roughness: 0.4 })); b.position.set(w / 2 - 0.3, 1.47, z); g.add(b); }
  g.top = 1.3;
  return shadow(g);
}

// ---------------------------------------------------------------- headland / hills
export function headland(w = 120, h = 22, d = 50, seed = 2, color = 0x5a8a4a) {
  const g = new THREE.Group(); const r = rng(seed);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), m); const sx = w * (0.18 + r() * 0.14); s.scale.set(sx, h * (0.6 + r() * 0.5), d * (0.4 + r() * 0.3)); s.position.set((i - 2.5) * w * 0.15, -h * 0.25, (r() - 0.5) * d * 0.3); g.add(s); }
  const cliff = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1, flatShading: true });
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cliff); c.scale.set(w * 0.5, h * 0.35, d * 0.45); c.position.y = -h * 0.12; g.add(c);
  return shadow(g);
}

// ---------------------------------------------------------------- rain (follows camera). update(t, camPos)
export function rain(n = 900, area = [30, 18, 30], { speed = 22, len = 0.9, opacity = 0.45, slant = 0.35, seed = 7 } = {}) {
  const r = rng(seed), P = new Float32Array(n * 6), base = [];
  for (let i = 0; i < n; i++) base.push([(r() - 0.5) * area[0], r(), (r() - 0.5) * area[2], 0.7 + r() * 0.6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xdfe8f2, transparent: true, opacity, depthWrite: false }));
  ls.frustumCulled = false;
  ls.update = (t, cp) => {
    for (let i = 0; i < n; i++) {
      const [x, y0, z, s] = base[i]; const f = ((y0 - t * speed * s / area[1]) % 1 + 1) % 1;
      const y = cp.y - area[1] * 0.5 + f * area[1];
      const X = cp.x + x + slant * (y - cp.y), Z = cp.z + z;
      P.set([X, y, Z, X + slant * len, y + len, Z], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return ls;
}
// lightning bolt (jagged emissive tube) from top to bottom
export function bolt(top, bottom, seed = 3) {
  const r = rng(seed), pts = [];
  for (let i = 0; i <= 14; i++) { const p = top.clone().lerp(bottom, i / 14); if (i > 0 && i < 14) { p.x += (r() - 0.5) * 8; p.z += (r() - 0.5) * 4; } pts.push(p); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 60, 0.35, 5, false);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false, transparent: true, opacity: 1 }));
  const glow = glowSprite(0xb8c8ff, 40); glow.position.copy(top.clone().lerp(bottom, 0.4)); m.add(glow); m.glow = glow;
  return m;
}

// ---------------------------------------------------------------- map board (south-east Australia, simplified)
const LAND = [[153.6, -28.2], [153.1, -31.0], [152.5, -32.4], [151.3, -33.6], [151.25, -33.85], [151.0, -34.4], [150.7, -35.1], [150.2, -35.8], [150.0, -36.6], [149.95, -37.5], [148.3, -37.8], [147.0, -38.2], [146.3, -39.1], [145.6, -38.6], [144.9, -38.3], [144.3, -38.3], [143.5, -38.8], [142.0, -38.4], [140.9, -38.0], [139.5, -37.0], [139.0, -36.0], [140.0, -27.0]];
const TAS = [[144.7, -40.7], [146.35, -41.15], [147.5, -40.95], [148.3, -40.95], [148.35, -41.4], [148.3, -42.1], [148.05, -42.6], [147.95, -43.15], [147.4, -43.25], [146.85, -43.6], [146.1, -43.5], [145.3, -42.2], [144.75, -41.3]];
export const ROUTE = [[151.3, -33.85], [151.55, -34.4], [150.95, -35.6], [150.4, -36.6], [150.3, -37.6], [149.4, -38.8], [148.75, -40.4], [148.6, -41.5], [148.4, -42.4], [148.15, -43.2], [147.65, -43.3], [147.45, -43.0], [147.35, -42.88]];
export function mapBoard(w = 6, h = 7.5) {
  const lon0 = 141.0, lon1 = 154.0, lat0 = -27.5, lat1 = -44.2;
  const state = {};
  const toXY = ([lo, la], W, H) => [(lo - lon0) / (lon1 - lon0) * W, (la - lat0) / (lat1 - lat0) * H];
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, W, H, prog = 0) => {
    const sea = c.createLinearGradient(0, 0, W, H); sea.addColorStop(0, '#3a9ad8'); sea.addColorStop(1, '#2a7ec4'); c.fillStyle = sea; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo(i * W / 8, H); c.stroke(); c.beginPath(); c.moveTo(0, i * H / 8); c.lineTo(W, i * H / 8); c.stroke(); }
    for (const poly of [LAND, TAS]) { c.beginPath(); poly.forEach((p, i) => { const [x, y] = toXY(p, W, H); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = '#8cc46a'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#f2e2b0'; c.stroke(); }
    // route
    const pts = ROUTE.map(p => toXY(p, W, H)); let total = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
    let rem = total * prog; c.setLineDash([22, 14]); c.lineWidth = 10; c.strokeStyle = '#ffd23a'; c.lineCap = 'round'; c.beginPath(); c.moveTo(...pts[0]);
    let tip = pts[0];
    for (let i = 1; i < pts.length && rem > 0; i++) { const k = Math.min(1, rem / seg[i - 1]); tip = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; c.lineTo(...tip); rem -= seg[i - 1]; }
    c.stroke(); c.setLineDash([]);
    for (const [p, name, dx, al] of [[ROUTE[0], 'SYDNEY', -24, 'right'], [ROUTE[ROUTE.length - 1], 'HOBART', -24, 'right']]) { const [x, y] = toXY(p, W, H); c.fillStyle = '#d8262a'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.font = '800 54px Cap, sans-serif'; c.textAlign = al; c.lineWidth = 10; c.strokeStyle = 'rgba(20,30,40,0.8)'; c.strokeText(name, x + dx, y + 18); c.fillStyle = '#fff'; c.fillText(name, x + dx, y + 18); }
    state.tip = tip;
  });
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); face.rotation.x = -Math.PI / 2; face.position.y = 0.06; face.receiveShadow = true; g.add(face);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.1, h + 0.3), std(0x7a5232, { roughness: 0.7 })); frame.position.y = 0.0; g.add(frame);
  g.tex = tex; g.w = w; g.h = h;
  // world point on the board for (lon, lat)
  g.at = (p) => { const [x, y] = toXY(p, w, h); return V3(x - w / 2, 0.08, y - h / 2); };
  g.routeAt = (prog) => {
    const pts = ROUTE.map(p => g.at(p)); let total = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); total += l; }
    let rem = total * prog; for (let i = 1; i < pts.length; i++) { if (rem <= seg[i - 1]) { const k = rem / seg[i - 1]; return { p: pts[i - 1].clone().lerp(pts[i], k), dir: pts[i].clone().sub(pts[i - 1]).normalize() }; } rem -= seg[i - 1]; }
    return { p: pts[pts.length - 1], dir: pts[pts.length - 1].clone().sub(pts[pts.length - 2]).normalize() };
  };
  return shadow(g);
}

// ---------------------------------------------------------------- shore, buoys, crowd
export function cityShore(len = 400, seed = 4) {
  const g = new THREE.Group(); const r = rng(seed);
  const land = new THREE.Mesh(new THREE.BoxGeometry(len, 4, 60), std(0x6a9a5a, { roughness: 0.95 })); land.position.y = 0.5; g.add(land);
  const cols = [0xe8e2d6, 0xc8d4e0, 0xd8c8b0, 0xa8b8c8, 0xf0e8d8, 0x8a9aaa];
  for (let i = 0; i < 60; i++) { const hh = 8 + r() * (r() < 0.2 ? 60 : 25), ww = 6 + r() * 10; const b = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 6 + r() * 10), std(cols[i % cols.length], { roughness: 0.6 })); b.position.set((r() - 0.5) * len * 0.9, 2.5 + hh / 2, -8 - r() * 22); g.add(b); }
  for (let i = 0; i < 40; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + r() * 2, 1), std(0x3f8a4a, { roughness: 0.9, flatShading: true })); t.position.set((r() - 0.5) * len * 0.95, 4 + r(), 8 + r() * 14); g.add(t); }
  return shadow(g);
}
export function crowd(n = 120, area = [40, 6], seed = 5) {
  const g = new THREE.Group(); const r = rng(seed);
  const cols = [0xd8262a, 0xffc83a, 0x2a7ad8, 0x3aa85a, 0xffffff, 0xe86a2a, 0x8a4ab0, 0x1a1a1a];
  const skin = [0xf0c8a0, 0xc98d6a, 0x8a5a3a, 0xe8b090];
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.7, 4, 8), std(cols[Math.floor(r() * cols.length)])); b.position.y = 0.6; p.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), std(skin[Math.floor(r() * skin.length)])); hd.position.y = 1.35; p.add(hd);
    p.position.set((r() - 0.5) * area[0], 0, (r() - 0.5) * area[1]); p.userData.ph = r() * 7; g.add(p);
  }
  g.update = (t, k = 1) => g.children.forEach(p => { p.position.y = Math.abs(Math.sin(t * 8 + p.userData.ph)) * 0.25 * k; });
  return shadow(g);
}
export function buoy(color = 0xff6a1a) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 1.8, 16), std(color, { roughness: 0.4 })); b.position.y = 0.6; g.add(b);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), std(color, { roughness: 0.4 })); top.position.y = 1.5; g.add(top);
  return shadow(g);
}
export function flagPole(h = 6, color = '#d8262a') {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, h, 8), std(0xeeeeee, { metalness: 0.5, roughness: 0.3 })); p.position.y = h / 2; g.add(p);
  const tex = canvasTex(128, 96, (c, W, H) => { const s = 16; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { c.fillStyle = ((x + y) / s) % 2 ? '#111' : '#fff'; c.fillRect(x, y, s, s); } });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.4, 8, 2), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(1, h - 0.8, 0); g.add(f);
  g.flag = f;
  return shadow(g);
}
// swinging cabin lantern
export function cabinLamp() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 12), new THREE.MeshBasicMaterial({ color: 0xffd080, toneMapped: false })); glass.position.y = -0.25; g.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 12), std(0x3a3a3a)); cap.position.y = -0.13; g.add(cap);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 4), std(0x222222)); wire.position.y = -0.06; g.add(wire);
  const gl = glowSprite(0xffb050, 0.9); gl.position.y = -0.25; gl.material.opacity = 0.6; g.add(gl);
  const light = new THREE.PointLight(0xffb060, 3, 4); light.position.y = -0.25; g.add(light);
  return g;
}
