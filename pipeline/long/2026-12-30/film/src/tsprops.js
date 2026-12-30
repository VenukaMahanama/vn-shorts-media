import * as THREE from 'three';
import { rng } from './textures.js';
import { card, glowSprite, rod } from './props.js';

// ======================================================================
// 2026-12-29 props: Times Square ball drop / Greenwich time ball (all original, generic shapes)
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (r0, r1, h, mat, p = [0, 0, 0], seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(...p); return m; };
const sph = (r, mat, p = [0, 0, 0], seg = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat); m.position.set(...p); return m; };
function fib(n, i) { const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996323; return new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr); }

// today's style ball: dark core covered in round crystal discs (3 sizes), colour waves in update(t)
export function crystalBall(r = 1.9, { n = 1500, bright = 1 } = {}) {
  const g = new THREE.Group();
  g.add(sph(r * 0.96, std(0x141a33, { metalness: 0.7, roughness: 0.35 }), [0, 0, 0], 48));
  const geo = new THREE.CylinderGeometry(1, 1, 0.02, 14);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const im = new THREE.InstancedMesh(geo, mat, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), N = [];
  const sizes = [0.019, 0.038, 0.05]; // 1.5, 3, 4 inch discs in metres
  const k = r / 1.905;
  for (let i = 0; i < n; i++) {
    const p = fib(n, i); N.push(p);
    const s = sizes[i % 3] * k * 1.35;
    q.setFromUnitVectors(up, p);
    m4.compose(p.clone().multiplyScalar(r * 0.985), q, new THREE.Vector3(s, 1, s));
    im.setMatrixAt(i, m4);
    im.setColorAt(i, new THREE.Color(1, 1, 1));
  }
  g.add(im);
  const glow = glowSprite(0xbfd8ff, r * 4.2); glow.material.opacity = 0.35 * bright; g.add(glow);
  const col = new THREE.Color();
  g.update = t => {
    for (let i = 0; i < n; i++) {
      const p = N[i];
      const h = (0.55 + 0.25 * Math.sin(p.y * 3 + t * 1.3) + 0.15 * Math.sin(Math.atan2(p.z, p.x) * 2 - t * 0.9) + 1) % 1;
      const sparkle = 0.75 + 0.25 * Math.sin(i * 12.9898 + t * 6);
      col.setHSL(h, 0.75, 0.62 * sparkle);
      col.multiplyScalar(1.6 * bright);
      im.setColorAt(i, col);
    }
    im.instanceColor.needsUpdate = true;
  };
  g.update(0);
  g.radius = r;
  return g;
}

// 1907-style ball: iron frame, wooden band, 100 bulbs. lit(k) lights k of the 100 (0..1)
export function ball1907(r = 0.76) {
  const g = new THREE.Group();
  const iron = std(0x3a3430, { metalness: 0.7, roughness: 0.45 });
  const wood = std(0x8a5a32, { roughness: 0.8 });
  g.add(sph(r * 0.86, std(0x221c18, { roughness: 0.9 }), [0, 0, 0], 32));
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.025, 8, 48), iron); t.rotation.y = i / 6 * Math.PI; g.add(t); }
  for (const y of [-0.66, -0.33, 0.33, 0.66]) { const rr = Math.sqrt(1 - y * y) * r; const t = new THREE.Mesh(new THREE.TorusGeometry(rr, r * 0.025, 8, 48), iron); t.rotation.x = Math.PI / 2; t.position.y = y * r; g.add(t); }
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.07, 10, 48), wood); band.rotation.x = Math.PI / 2; g.add(band);
  const off = new THREE.MeshStandardMaterial({ color: 0x8a8a80, roughness: 0.2, metalness: 0.1 });
  const on = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.82, 0.45).multiplyScalar(2.2), toneMapped: false });
  const bulbs = [];
  for (let i = 0; i < 100; i++) { const p = fib(100, i); const b = sph(r * 0.06, off, [0, 0, 0], 10); b.position.copy(p.multiplyScalar(r * 1.02)); g.add(b); bulbs.push(b); }
  const order = bulbs.map((b, i) => [Math.sin(i * 91.7) , i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const glow = glowSprite(0xffd890, r * 4); glow.material.opacity = 0; g.add(glow);
  g.lit = k => { const m = Math.round(k * 100); order.forEach((idx, j) => { bulbs[idx].material = j < m ? on : off; }); glow.material.opacity = 0.45 * k; };
  g.lit(1);
  g.radius = r;
  return shadow(g);
}

// the red time ball (Greenwich style)
export function timeBall(r = 0.4) {
  const g = new THREE.Group();
  g.add(sph(r, std(0xd8262a, { roughness: 0.45 }), [0, 0, 0], 32));
  for (const y of [-0.45, 0.45]) { const rr = Math.sqrt(1 - y * y) * r * 1.005; const t = new THREE.Mesh(new THREE.TorusGeometry(rr, r * 0.03, 8, 40), std(0x7a1010)); t.rotation.x = Math.PI / 2; t.position.y = y * r; g.add(t); }
  return shadow(g);
}

// a mast with struts; top at y = h
export function mast(h = 4, r = 0.07, color = 0xf2efe6) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.5 });
  g.add(cyl(r * 0.8, r, h, m, [0, h / 2, 0], 12));
  g.add(cyl(r * 1.6, r * 1.6, 0.12, m, [0, h, 0], 12));
  const s = std(0x5a4a3a);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.78; g.add(rod(new THREE.Vector3(Math.cos(a) * h * 0.18, 0, Math.sin(a) * h * 0.18), new THREE.Vector3(0, h * 0.35, 0), r * 0.25, s)); }
  g.top = h;
  return shadow(g);
}

// observatory on a hill: brick block + domed turret; mast on the roof. g.mastTop (local y), g.mastX
export function observatory() {
  const g = new THREE.Group();
  const brick = std(0xb4643f, { roughness: 0.85 }), trim = std(0xf1e8d6, { roughness: 0.7 }), dark = std(0x24303a, { roughness: 0.4 });
  g.add(box(7, 3.2, 4, brick, [0, 1.6, 0]));
  g.add(box(7.2, 0.25, 4.2, trim, [0, 3.3, 0]));
  for (let i = 0; i < 5; i++) { g.add(box(0.7, 1.2, 0.05, dark, [-2.8 + i * 1.4, 1.8, 2.02])); g.add(box(0.85, 0.12, 0.1, trim, [-2.8 + i * 1.4, 1.15, 2.04])); }
  // turret with a dome (left)
  g.add(cyl(1.25, 1.25, 1.6, brick, [-2.6, 4.2, 0], 24));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0x6f9a8c, { metalness: 0.3, roughness: 0.5 })); dome.position.set(-2.6, 5.0, 0); g.add(dome);
  g.add(box(0.25, 0.9, 2.65, dark, [-2.6, 5.5, 0]));
  // small roof house holding the mast (right)
  g.add(box(1.6, 1.2, 1.6, brick, [1.8, 4.0, 0]));
  const m = mast(4.2, 0.08); m.position.set(1.8, 4.6, 0); g.add(m);
  g.mastX = 1.8; g.mastBase = 4.6; g.mastTop = 4.6 + 4.2;
  return shadow(g);
}

// green hill
export function hill(r = 30, h = 4, color = 0x5fae4a) {
  const geo = new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(geo, std(color, { roughness: 0.95 })); m.scale.y = h / r; m.receiveShadow = true; return m;
}

// sailing ship, bow toward +x. g.bob(t) rocks it
export function ship(s = 1, { hull = 0x7a4a2a, sail = 0xf6efdc, seed = 1 } = {}) {
  const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
  const hg = new THREE.BoxGeometry(6, 1.3, 1.9, 12, 2, 2); const p = hg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const tx = Math.max(0, (x - 1.2) / 1.8); let z = p.getZ(i) * (1 - 0.92 * tx * tx); if (y < 0) z *= 0.7; p.setZ(i, z); p.setY(i, y + (x > 2 ? (x - 2) * 0.18 : 0) + (x < -2.4 ? 0.15 : 0)); }
  hg.computeVertexNormals();
  const hm = new THREE.Mesh(hg, std(hull, { roughness: 0.75 })); hm.position.y = 0.4; inner.add(hm);
  inner.add(box(5.0, 0.12, 0.06, std(0xf3e6c8), [-0.2, 0.62, 0.96]));
  inner.add(box(5.0, 0.12, 0.06, std(0xf3e6c8), [-0.2, 0.62, -0.96]));
  inner.add(box(4.6, 0.08, 1.7, std(0xc9a26a, { roughness: 0.8 }), [-0.4, 1.02, 0]));
  inner.add(box(1.4, 0.7, 1.7, std(hull), [-2.4, 1.4, 0]));
  const sm = std(sail, { roughness: 0.9, side: THREE.DoubleSide }); const wood = std(0x5a3a22);
  for (const [x, h] of [[0.9, 4.6], [-1.0, 5.2]]) {
    inner.add(cyl(0.06, 0.08, h, wood, [x, 1.0 + h / 2, 0], 8));
    for (const [y, w, hh] of [[1.0 + h * 0.42, 2.0, h * 0.36], [1.0 + h * 0.78, 1.5, h * 0.26]]) {
      const sg = new THREE.PlaneGeometry(0.1, hh, 1, 6); sg.rotateY(Math.PI / 2);
      const pg = new THREE.PlaneGeometry(w, hh, 8, 6); const pp = pg.attributes.position;
      for (let i = 0; i < pp.count; i++) { const u = pp.getX(i) / (w / 2), v = pp.getY(i) / (hh / 2); pp.setZ(i, 0.28 * (1 - u * u) * (1 - 0.3 * v * v)); }
      pg.computeVertexNormals();
      const sl = new THREE.Mesh(pg, sm); sl.rotation.y = Math.PI / 2; sl.position.set(x + 0.12, y, 0); inner.add(sl);
      inner.add(box(0.06, 0.06, w + 0.2, wood, [x + 0.05, y + hh / 2, 0]));
    }
    const fl = box(0.02, 0.22, 0.4, std(0xd8262a), [x, 1.0 + h + 0.1, 0.2]); inner.add(fl);
  }
  inner.add(rod(new THREE.Vector3(2.9, 1.0, 0), new THREE.Vector3(4.2, 1.6, 0), 0.04, wood));
  g.scale.setScalar(s);
  g.bob = t => { inner.rotation.x = Math.sin(t * 1.1 + seed) * 0.03; inner.rotation.z = Math.sin(t * 0.8 + seed * 2) * 0.02; inner.position.y = Math.sin(t * 1.3 + seed) * 0.05; };
  g.deckY = 1.06;
  return shadow(g);
}

// water plane
export function water(size = 200, color = 0x2f7fd0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), std(color, { roughness: 0.25, metalness: 0.1 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

function windowTex(cols, rows, { bg = '#c9b48a', win = '#2a3442', lit = 0, seed = 2, px = 256 } = {}) {
  return (g, W, H) => {
    const r = rng(seed); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = r() < lit ? '#ffd98a' : win; g.fillRect(i * cw + cw * 0.25, j * rh + rh * 0.2, cw * 0.5, rh * 0.55); }
  };
}
// narrow city tower with a flagpole on top. kind 'old' (1907 stone) or 'new' (glass with abstract colour screens)
export function tower(kind = 'new', { w = 6, d = 6, h = 28, pole = 9, seed = 3 } = {}) {
  const g = new THREE.Group();
  if (kind === 'old') {
    const side = card(w, h, windowTex(6, 22, { bg: '#d2bd92', win: '#2a3442', lit: 0.45, seed }), { px: 512 });
    for (let i = 0; i < 4; i++) { const s = side.clone(); const a = i * Math.PI / 2; s.position.set(Math.sin(a) * w / 2, h / 2, Math.cos(a) * w / 2); s.rotation.y = a; g.add(s); }
    g.add(box(w * 0.98, h, d * 0.98, std(0xc2ad84), [0, h / 2, 0]));
    g.add(box(w + 0.4, 0.5, d + 0.4, std(0xe8dcc0), [0, h + 0.25, 0]));
    g.add(box(w * 0.6, 2.4, d * 0.6, std(0xc2ad84), [0, h + 1.7, 0]));
    g.poleBase = h + 2.9;
  } else {
    g.add(box(w, h, d, std(0x2b3346, { metalness: 0.4, roughness: 0.35 }), [0, h / 2, 0]));
    const r = rng(seed);
    const cols = ['#ff4f7a', '#ffd34a', '#3ad1ff', '#7dff9a', '#b06bff', '#ff8a3a'];
    for (let i = 0; i < 7; i++) {
      const sh = 1.6 + r() * 2.4, y = 2.5 + i * 3.4; if (y > h - 3) break;
      const c1 = cols[Math.floor(r() * 6)], c2 = cols[Math.floor(r() * 6)];
      const sc = card(w * 1.04, sh, (gg, W, H) => { const gr = gg.createLinearGradient(0, 0, W, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); gg.fillStyle = gr; gg.fillRect(0, 0, W, H); gg.fillStyle = 'rgba(255,255,255,0.25)'; for (let k = 0; k < 6; k++) gg.fillRect(W * (k / 6 + 0.04), H * 0.2, W * 0.06, H * 0.6); }, { px: 256, emissive: true });
      sc.position.set(0, y, d / 2 + 0.03); g.add(sc);
      const sc2 = sc.clone(); sc2.rotation.y = Math.PI / 2; sc2.position.set(w / 2 + 0.03, y + 0.4, 0); g.add(sc2);
      const sc3 = sc.clone(); sc3.rotation.y = -Math.PI / 2; sc3.position.set(-w / 2 - 0.03, y + 0.2, 0); g.add(sc3);
    }
    g.add(box(w * 0.7, 2, d * 0.7, std(0x3a4358), [0, h + 1, 0]));
    g.poleBase = h + 2;
  }
  const pm = std(0xd8d8d8, { metalness: 0.6, roughness: 0.3 });
  g.add(cyl(0.12, 0.16, pole, pm, [0, g.poleBase + pole / 2, 0], 10));
  g.poleTop = g.poleBase + pole;
  return shadow(g);
}

// background city block of simple towers with lit windows
export function cityBlock(n = 14, R0 = 18, R1 = 40, seed = 5, { night = true, skip = null } = {}) {
  const g = new THREE.Group(); const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = R0 + r() * (R1 - R0), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (skip && skip(x, z)) continue;
    const w = 4 + r() * 5, h = 10 + r() * 26;
    const c = card(w, h, windowTex(5, Math.round(h / 2), { bg: ['#4a5470', '#5a4a60', '#3e5866'][i % 3], win: '#1a2030', lit: night ? 0.5 : 0.1, seed: i + seed }), { px: 256, emissive: night });
    const b = box(w * 0.98, h, w * 0.98, std(0x3a4258), [x, h / 2, z]); g.add(b);
    c.position.set(x, h / 2, z);
    const dir = new THREE.Vector3(-x, 0, -z).normalize(); c.position.add(dir.multiplyScalar(w / 2 + 0.03)); c.lookAt(c.position.x + dir.x, h / 2, c.position.z + dir.z);
    g.add(c);
  }
  return g;
}

// a crowd of simple bean people. update(t, cheer 0..1)
export function crowd(n = 60, area = [16, 6], seed = 4, { hats = true } = {}) {
  const g = new THREE.Group(); const r = rng(seed); const P = [];
  const coats = [0xd8262a, 0x2f7fd0, 0xffc83a, 0x3a9a5a, 0x8a4ac8, 0xf28a3a, 0x2a2d33, 0xe8e8e8];
  const skins = [0xf0c09a, 0xc98d6a, 0x9a6648, 0x6a4430, 0xe0a882];
  const capG = new THREE.CapsuleGeometry(0.2, 0.55, 4, 10), headG = new THREE.SphereGeometry(0.16, 16, 12), armG = new THREE.CapsuleGeometry(0.06, 0.4, 3, 6);
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group(); const cm = std(coats[Math.floor(r() * coats.length)], { roughness: 0.8 }), sm = std(skins[Math.floor(r() * skins.length)], { roughness: 0.7 });
    const body = new THREE.Mesh(capG, cm); body.position.y = 0.55; p.add(body);
    const head = new THREE.Mesh(headG, sm); head.position.y = 1.18; p.add(head);
    if (hats && r() < 0.4) { const hat = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 12), std(coats[Math.floor(r() * coats.length)])); hat.position.y = 1.42; p.add(hat); }
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.22, 0.9, 0); const m = new THREE.Mesh(armG, cm); m.position.y = -0.22; a.add(m); p.add(a); return a; });
    const sc = 0.85 + r() * 0.3; p.scale.setScalar(sc);
    p.position.set((r() - 0.5) * area[0], 0, (r() - 0.5) * area[1]);
    p.rotation.y = (r() - 0.5) * 0.6;
    g.add(p); P.push({ p, arms, ph: r() * 6.3, sp: 6 + r() * 4, head });
  }
  g.update = (t, cheer = 0) => {
    for (const q of P) {
      const j = Math.max(0, Math.sin(t * q.sp + q.ph)) * 0.12 * cheer;
      q.p.children[0].position.y = 0.55 + j; q.head.position.y = 1.18 + j;
      q.arms.forEach((a, k) => { a.position.y = 0.9 + j; a.rotation.z = (k ? -1 : 1) * (0.15 + 2.6 * cheer + Math.sin(t * q.sp * 0.7 + q.ph + k) * 0.25 * cheer); });
    }
  };
  g.duck = (k) => { for (const q of P) { q.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (0.15 + 2.2 * k); a.rotation.x = -1.2 * k; }); q.head.position.y = 1.18 - 0.08 * k; } };
  g.update(0, 0);
  return shadow(g);
}

// glowing numerals card (e.g. '2027'), transparent background
export function numerals(text = '2027', w = 6, h = 2.2, color = '#ffd34a') {
  const c = card(w, h, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.font = `700 ${H * 0.9}px Cap, sans-serif`;
    g.shadowColor = color; g.shadowBlur = H * 0.12; g.fillStyle = color; g.fillText(text, W / 2, H * 0.86);
    g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.55; g.fillText(text, W / 2, H * 0.86);
  }, { px: 1024, emissive: true });
  c.face.material.transparent = true; c.traverse(o => { o.castShadow = false; });
  return c;
}

// falling ash (dark flakes) + embers. update(t since start)
export function ashFall(n = 400, area = [16, 10, 8], seed = 8) {
  const g = new THREE.Group(); const r = rng(seed);
  const geo = new THREE.PlaneGeometry(0.16, 0.12); const mat = new THREE.MeshBasicMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, mat, n); const D = [];
  for (let i = 0; i < n; i++) D.push({ x: (r() - 0.5) * area[0], y: area[1] * (0.4 + r()), z: (r() - 0.5) * area[2], v: 0.8 + r() * 0.9, ph: r() * 7, w: 2 + r() * 4 });
  g.add(im);
  const pos = new Float32Array(n * 3 / 2 | 0); const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const em = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.25, color: new THREE.Color(2.0, 0.7, 0.15), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  em.frustumCulled = false; g.add(em);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  g.update = t => {
    for (let i = 0; i < n; i++) { const d = D[i]; let y = d.y - d.v * t; y = ((y % (area[1] * 1.4)) + area[1] * 1.4) % (area[1] * 1.4); e.set(t * d.w + d.ph, t * d.w * 0.6, d.ph); q.setFromEuler(e); v.set(d.x + Math.sin(t * 1.5 + d.ph) * 0.3, y, d.z); m4.compose(v, q, one); im.setMatrixAt(i, m4); }
    im.instanceMatrix.needsUpdate = true;
    const k = pos.length / 3;
    for (let i = 0; i < k; i++) { const d = D[i]; let y = d.y + 1 - d.v * 1.3 * t; y = ((y % (area[1] * 1.4)) + area[1] * 1.4) % (area[1] * 1.4); pos[i * 3] = d.x * 0.9 + Math.sin(t * 2 + i) * 0.2; pos[i * 3 + 1] = y; pos[i * 3 + 2] = d.z; }
    eg.attributes.position.needsUpdate = true;
  };
  g.update(0);
  return g;
}

// seesaw: plank pivots around z; g.plank (rotate .z), ends at +-len/2
export function seesaw(len = 12) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.1, 1.4, 3), std(0xd8262a, { roughness: 0.5 })); base.rotation.x = Math.PI / 2; base.rotation.y = Math.PI; base.position.y = 0.7; base.scale.set(1, 1.2, 1); g.add(base);
  const plank = new THREE.Group(); plank.position.y = 1.45; g.add(plank);
  plank.add(box(len, 0.22, 1.6, std(0xe8b04a, { roughness: 0.7 }), [0, 0.11, 0]));
  g.plank = plank; g.len = len;
  return shadow(g);
}

// map card: sea with coasts, dotted course and an X
export function seaMap(w = 4, h = 2.8) {
  return card(w, h, (g, W, H, k = 1) => {
    g.fillStyle = '#f1e2bd'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9cc9e6'; g.fillRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9);
    g.strokeStyle = 'rgba(40,70,110,0.35)'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(W * 0.04, H * (0.05 + i * 0.15)); g.lineTo(W * 0.96, H * (0.05 + i * 0.15)); g.stroke(); g.beginPath(); g.moveTo(W * (0.04 + i * 0.153), H * 0.05); g.lineTo(W * (0.04 + i * 0.153), H * 0.95); g.stroke(); }
    g.fillStyle = '#d8c48a'; g.strokeStyle = '#6a5a3a'; g.lineWidth = 3;
    const blob = (cx, cy, rr, s) => { const r = rng(s); g.beginPath(); for (let a = 0; a <= 6.3; a += 0.3) { const q = rr * (0.7 + r() * 0.5); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8); } g.closePath(); g.fill(); g.stroke(); };
    blob(W * 0.15, H * 0.3, H * 0.2, 3); blob(W * 0.85, H * 0.72, H * 0.22, 5);
    g.setLineDash([10, 10]); g.strokeStyle = '#d8262a'; g.lineWidth = 5; g.beginPath();
    const P = t => [W * (0.24 + 0.5 * t), H * (0.38 + 0.3 * t * t)];
    g.moveTo(...P(0)); for (let t = 0; t <= k; t += 0.02) g.lineTo(...P(t)); g.stroke(); g.setLineDash([]);
    const [x, y] = P(k); g.strokeStyle = '#d8262a'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 16, y - 16); g.lineTo(x + 16, y + 16); g.moveTo(x + 16, y - 16); g.lineTo(x - 16, y + 16); g.stroke();
    g.strokeStyle = '#6a5a3a'; g.lineWidth = 6; g.strokeRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9);
  }, { px: 1024, emissive: true, frame: 'wood' });
}

// big year card (calendar page). redraw(year)
export function yearCard(w = 4, h = 3) {
  return card(w, h, (g, W, H, y = 2026) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H * 0.24);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#7a1010'; g.beginPath(); g.arc(W * (0.15 + i * 0.14), H * 0.06, H * 0.03, 0, 7); g.fill(); }
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${H * 0.52}px Cap, sans-serif`; g.fillText(String(Math.round(y)), W / 2, H * 0.8);
  }, { px: 1024, emissive: true, frame: '#2a2d33' });
}

// platform scale with a dial; redraw(k) sets needle 0..1 and readout
export function dialCard(r = 1.2) {
  const c = card(r * 2, r * 2, (g, W, H, k = 0) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.48, 0, 7); g.fill(); g.lineWidth = W * 0.04; g.strokeStyle = '#1a1a1a'; g.stroke();
    for (let i = 0; i <= 12; i++) { const a = -2.4 + i / 12 * 4.8; g.lineWidth = W * 0.012; g.beginPath(); g.moveTo(W / 2 + Math.sin(a) * W * 0.36, H / 2 - Math.cos(a) * W * 0.36); g.lineTo(W / 2 + Math.sin(a) * W * 0.43, H / 2 - Math.cos(a) * W * 0.43); g.stroke(); }
    g.fillStyle = '#d8262a'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.42, -Math.PI / 2 + 2.4 * 0.75 - 0.0, -Math.PI / 2 + 2.4, false); g.arc(W / 2, H / 2, W * 0.36, -Math.PI / 2 + 2.4, -Math.PI / 2 + 1.8, true); g.fill();
    const a = -2.4 + 4.8 * k; g.strokeStyle = '#d8262a'; g.lineWidth = W * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(a) * W * 0.4, H / 2 - Math.cos(a) * W * 0.4); g.stroke();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.04, 0, 7); g.fill();
    g.textAlign = 'center'; g.font = `700 ${H * 0.11}px Cap, sans-serif`; g.fillText((Math.round(k * 12350 / 50) * 50).toLocaleString('en-US') + ' LB', W / 2, H * 0.78);
  }, { px: 512, emissive: true });
  c.face.material.transparent = true; return c;
}
