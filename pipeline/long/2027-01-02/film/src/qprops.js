import * as THREE from 'three';
import { card, canvasTex, glowSprite } from './props.js';
import { rng } from './textures.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ======================================================================
// 2027-01-02 props: the Quadrantid meteor shower (all original, generic)
// ======================================================================
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const UP = V3(0, 1, 0);

// thin glowing segment between a and b (additive)
function seg(color = 0x9fd0ff, r = 0.02, opacity = 0.8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.set = (a, b, rr = r, op = opacity) => {
    const d = b.clone().sub(a); const L = d.length();
    m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(rr, Math.max(L, 1e-4), rr);
    if (L > 1e-5) m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.material.opacity = op; m.visible = op > 0.002 && L > 1e-4;
  };
  return m;
}

// streak gradient: canvas top (cone apex = tail) transparent, bottom (cone base = head) bright
let _trail;
function trailTex() {
  if (_trail) return _trail;
  _trail = canvasTex(16, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(190,225,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  return _trail;
}

// meteor shower: meteors fly outward from `radiant` (world point) in the plane spanned by plane=[ax, ay].
// update(t, density 0..1). Deterministic in t.
export function meteorShower({ radiant = V3(0, 30, -60), n = 14, inner = 4, outer = 26, len = 9, life = 0.7, period = 2.2, seed = 3, width = 0.35, tint = 0xdff0ff, plane = null } = {}) {
  const g = new THREE.Group(); const r = rng(seed);
  const ax = plane ? plane[0].clone().normalize() : V3(1, 0, 0), ay = plane ? plane[1].clone().normalize() : V3(0, 1, 0);
  const geo = new THREE.ConeGeometry(1, 1, 12, 1, true); geo.translate(0, 0.5, 0);
  const M = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.MeshBasicMaterial({ map: trailTex(), color: tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const tr = new THREE.Mesh(geo, mat); tr.frustumCulled = false; g.add(tr);
    const head = glowSprite(0xffffff, width * 3.2); g.add(head);
    M.push({ tr, head, off: r() * period, L: len * (0.6 + r() * 0.8), life: life * (0.7 + r() * 0.6), w: width * (0.6 + r() * 0.8), k: r(), id: i });
  }
  const hp = new THREE.Vector3();
  g.update = (t, density = 1) => {
    for (const m of M) {
      const cyc = Math.floor((t + m.off) / period); const lt = (t + m.off) - cyc * period;
      const rr = rng(seed * 7919 + cyc * 131 + m.id * 17 + 1); rr(); rr();
      const a = rr() * Math.PI * 2; const dir = ax.clone().multiplyScalar(Math.cos(a)).addScaledVector(ay, Math.sin(a));
      const r0 = inner + rr() * (outer - inner);
      const on = m.k < density && lt < m.life && t > -5;
      m.tr.visible = m.head.visible = on;
      if (!on) continue;
      const u = lt / m.life; const fade = Math.sin(Math.PI * Math.min(1, u));
      hp.copy(radiant).addScaledVector(dir, r0 + m.L * u * 1.5);
      const tailLen = m.L * Math.min(1, 0.15 + u * 2);
      m.tr.position.copy(hp);
      m.tr.quaternion.setFromUnitVectors(UP, dir.clone().negate());
      m.tr.scale.set(m.w * 0.5, tailLen, m.w * 0.5);
      m.tr.material.opacity = fade;
      m.head.position.copy(hp); m.head.material.opacity = fade; m.head.scale.setScalar(m.w * 3.2 * (0.6 + 0.4 * fade));
    }
  };
  g.update(-10);
  return g;
}

// one big meteor / fireball along a->b during [t0, t1]
export function fireball(width = 0.8, tint = 0xffe6b0) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(1, 1, 16, 1, true); geo.translate(0, 0.5, 0);
  const tr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: trailTex(), color: tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); tr.frustumCulled = false; g.add(tr);
  const head = glowSprite(0xfff2d0, width * 4); g.add(head); const halo = glowSprite(0x9fd0ff, width * 9); halo.material.opacity = 0.5; g.add(halo);
  g.set = (a, b, u, tail = 0.5) => {
    const on = u > 0 && u < 1; tr.visible = head.visible = halo.visible = on; if (!on) return;
    const d = b.clone().sub(a); const p = a.clone().addScaledVector(d, u); const fade = Math.sin(Math.PI * u) ** 0.5;
    tr.position.copy(p); tr.quaternion.setFromUnitVectors(UP, d.clone().normalize().negate()); tr.scale.set(width * 0.45, d.length() * tail * Math.min(1, u * 3), width * 0.45);
    tr.material.opacity = fade; head.position.copy(p); halo.position.copy(p); head.material.opacity = fade; halo.material.opacity = 0.5 * fade;
  };
  g.set(V3(0, 0, 0), V3(1, 0, 0), -1);
  return g;
}

// a constellation: stars (glow sprites) + connecting lines. pts: [[x,y],...] in units; links: [[i,j],...]
// set(positions?, lineOp, starOp): positions optionally override star positions (array of Vector3)
export function constellation(pts, links, { scale = 1, color = 0x9fd0ff, star = 0xffffff, starSize = 0.9, r = 0.035 } = {}) {
  const g = new THREE.Group();
  const S = pts.map(([x, y]) => { const s = glowSprite(star, starSize); s.position.set(x * scale, y * scale, 0); g.add(s); const core = glowSprite(0xffffff, starSize * 0.35); s.add(core); core.scale.setScalar(0.35); return s; });
  const L = links.map(() => { const s = seg(color, r, 0.8); g.add(s); return s; });
  g.stars = S;
  g.set = (pos = null, lineOp = 0.8, starOp = 1, reveal = 1) => {
    S.forEach((s, i) => { if (pos) s.position.copy(pos[i]); s.material.opacity = starOp; s.children[0].material.opacity = starOp; });
    links.forEach(([i, j], k) => {
      const a = S[i].position, b = S[j].position; const u = Math.max(0, Math.min(1, reveal * links.length - k));
      L[k].set(a, a.clone().lerp(b, u), r * scale, lineOp * (u > 0 ? 1 : 0));
    });
  };
  g.set();
  return g;
}
// quarter-circle "mural quadrant" star figure (pivot at top-left, arc below-right), our own stylised pattern
export const QUAD_PTS = [[0, 0], [3.2, 0], [3.0, -1.25], [2.25, -2.25], [1.2, -3.0], [0, -3.2], [1.15, -1.1]];
export const QUAD_LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 3]];
// kite-shaped herdsman figure (generic), same 7 stars so the quadrant's stars can slide into it
export const KITE_PTS = [[0.2, 2.6], [-0.9, 1.0], [1.3, 1.1], [-0.6, -0.6], [0.9, -0.5], [0.15, -2.3], [1.9, 2.2]];
export const KITE_LINKS = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [2, 6]];

// night-sky dome stars that follow the camera: add to scene.userData.sky
export function nightStars(n = 1600, R = 70, seed = 3) {
  const r = rng(seed); const p = [], col = [];
  for (let i = 0; i < n; i++) { const u = r() * 1.05 - 0.05, a = r() * 6.283, s = Math.sqrt(1 - u * u); p.push(Math.cos(a) * s * R, u * R, Math.sin(a) * s * R); const b = 0.5 + r() * 0.5; col.push(b, b, 0.85 + r() * 0.15); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.0, sizeAttenuation: false, vertexColors: true, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.renderOrder = -9; pts.frustumCulled = false;
  const big = []; for (let i = 0; i < 60; i++) { const u = 0.1 + r() * 0.9, a = r() * 6.283, s = Math.sqrt(1 - u * u); big.push(Math.cos(a) * s * R, u * R, Math.sin(a) * s * R); }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(big, 3));
  const p2 = new THREE.Points(g2, new THREE.PointsMaterial({ size: 3.6, sizeAttenuation: false, color: 0xffffff, toneMapped: false, transparent: true, opacity: 1, depthWrite: false }));
  p2.frustumCulled = false; pts.add(p2);
  return pts;
}

// picnic blanket
export function blanket(w = 2.2, d = 1.6) {
  const tex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#d8262a'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 8; i++) { c.fillRect(i * W / 8, 0, W / 24, H); c.fillRect(0, i * H / 8, W, H / 24); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.receiveShadow = true; return m;
}

// small telescope on a tripod; g.tube rotates (x = tilt up)
export function telescope(s = 1) {
  const g = new THREE.Group(); const leg = std(0x3a2a1a, { roughness: 0.6 }); const brass = new THREE.MeshPhysicalMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.3 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8), leg); l.position.set(Math.cos(a) * 0.18, 0.47, Math.sin(a) * 0.18); l.rotation.set(Math.sin(a) * 0.36, 0, -Math.cos(a) * 0.36); g.add(l); }
  const piv = new THREE.Group(); piv.position.y = 0.95; g.add(piv);
  const tube = new THREE.Group(); piv.add(tube);
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.8, 20), std(0x2f4a8a, { roughness: 0.35, metalness: 0.2 })); t1.rotation.x = Math.PI / 2; tube.add(t1);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 20), brass); r1.position.z = -0.4; tube.add(r1);
  const ey = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 12), brass); ey.rotation.x = Math.PI / 2; ey.position.z = 0.44; tube.add(ey);
  g.tube = tube; g.scale.setScalar(s);
  return shadow(g);
}

// the mural quadrant: a wall with a big brass quarter-circle (pivot at top-left, arc below-right) and a sighting tube
// g.arm.rotation.z swings the tube (0 = horizontal to +x, -PI/2 = straight down)
export function muralQuadrant(R = 2.4) {
  const g = new THREE.Group();
  const brick = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#b99a78'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(80,60,40,0.45)'; c.lineWidth = 3; for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = ((y / 32) % 2) * 32; x < W; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(R * 1.9, R * 1.6, 0.4), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }));
  wall.position.set(R * 0.5, -R * 0.5 + 0.1, -0.25); g.add(wall);
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xe0b45a, metalness: 1, roughness: 0.28, clearcoat: 0.5 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 12, 64, Math.PI / 2), brass); arc.rotation.z = -Math.PI / 2; g.add(arc);
  const band = new THREE.Mesh(new THREE.RingGeometry(R * 0.9, R, 64, 1, -Math.PI / 2, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf0d890, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); band.position.z = 0.01; g.add(band);
  const tm = new THREE.MeshBasicMaterial({ color: 0x3a2a10 });
  for (let i = 0; i <= 90; i += 5) { const a = -i / 180 * Math.PI; const L = i % 10 ? R * 0.04 : R * 0.08; const t = new THREE.Mesh(new THREE.PlaneGeometry(0.02, L), tm); t.position.set(Math.cos(a) * (R - L / 2 - 0.01), Math.sin(a) * (R - L / 2 - 0.01), 0.02); t.rotation.z = a + Math.PI / 2; g.add(t); }
  for (const a of [0, -Math.PI / 2, -Math.PI / 4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(R, 0.08, 0.05), brass); b.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); b.rotation.z = a; g.add(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 20), brass); hub.rotation.x = Math.PI / 2; hub.position.z = 0.06; g.add(hub);
  const arm = new THREE.Group(); arm.position.z = 0.12; g.add(arm);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, R * 1.1, 20), std(0x2a2f38, { roughness: 0.35, metalness: 0.4 })); tube.rotation.z = -Math.PI / 2; tube.position.x = R * 0.55; arm.add(tube);
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12), brass); eye.rotation.z = -Math.PI / 2; eye.position.x = R * 1.1 + 0.05; arm.add(eye);
  g.arm = arm; g.R = R;
  return shadow(g);
}

// parchment star chart; redraw(reveal 0..1) draws dots + our quadrant figure
export function starChart(w = 2.4, h = 1.7) {
  return card(w, h, (g, W, H, k = 0) => {
    g.fillStyle = '#efe0b8'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,90,50,0.35)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * W / 6, 0); g.lineTo(i * W / 6, H); g.stroke(); } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); }
    const r = rng(12); g.fillStyle = '#3a2a1a'; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 4, 0, 7); g.fill(); }
    const ox = W * 0.32, oy = H * 0.2, s = H * 0.19;
    const P = QUAD_PTS.map(([x, y]) => [ox + x * s, oy - y * s]);
    g.strokeStyle = '#1f3f8a'; g.lineWidth = 7; g.lineCap = 'round';
    QUAD_LINKS.forEach(([i, j], n) => { const u = Math.max(0, Math.min(1, k * QUAD_LINKS.length - n)); if (u <= 0) return; g.beginPath(); g.moveTo(...P[i]); g.lineTo(P[i][0] + (P[j][0] - P[i][0]) * u, P[i][1] + (P[j][1] - P[i][1]) * u); g.stroke(); });
    g.fillStyle = '#1a1a1a'; for (const [x, y] of P) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  }, { px: 1024, frame: 'wood' });
}

// 88 little constellation tiles on a board; g.tiles[i] (Mesh), g.quad = the tile that gets dropped
export function constellationBoard(cols = 11, rows = 8, tw = 0.5, th = 0.38, gap = 0.08) {
  const g = new THREE.Group(); const tiles = [];
  const mk = (seed, quad) => canvasTex(128, 96, (c, W, H) => {
    c.fillStyle = quad ? '#1a2a5a' : '#13204a'; c.fillRect(0, 0, W, H);
    c.strokeStyle = quad ? '#ffd34a' : '#8fc4ff'; c.lineWidth = 4; c.strokeRect(3, 3, W - 6, H - 6);
    const r = rng(seed); const P = []; const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) P.push([16 + r() * (W - 32), 16 + r() * (H - 32)]);
    if (quad) { P.length = 0; for (const [x, y] of QUAD_PTS.slice(0, 6)) P.push([30 + x * 20, 14 - y * 20]); }
    c.strokeStyle = quad ? '#ffd34a' : '#9fd0ff'; c.lineWidth = 3; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); if (quad) c.closePath(); c.stroke();
    c.fillStyle = '#ffffff'; for (const p of P) { c.beginPath(); c.arc(p[0], p[1], 5, 0, 7); c.fill(); }
  });
  const geo = new THREE.PlaneGeometry(tw, th);
  const W = cols * (tw + gap) - gap, H = rows * (th + gap) - gap;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i; const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: mk(k + 5, false), toneMapped: false, transparent: true }));
    m.position.set(-W / 2 + tw / 2 + i * (tw + gap), H / 2 - th / 2 - j * (th + gap), 0); m.userData.home = m.position.clone(); g.add(m); tiles.push(m);
  }
  const q = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: mk(1, true), toneMapped: false, transparent: true })); g.add(q);
  g.tiles = tiles; g.quad = q; g.W = W; g.H = H;
  return g;
}

// lumpy dark space rock (about 3 km; cartoon scale)
export function spaceRock(r = 1, seed = 7) {
  let geo = new THREE.IcosahedronGeometry(r, 5); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo); const p = geo.attributes.position; const rr = rng(seed);
  const bumps = []; for (let i = 0; i < 14; i++) bumps.push([V3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), 0.15 + rr() * 0.35, (rr() - 0.5) * 0.3]);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let d = 1;
    for (const [c, w, a] of bumps) { const x = n.dot(c); if (x > 1 - w) d += a * ((x - (1 - w)) / w) ** 2 * (a < 0 ? 1.6 : 1); }
    d += Math.sin(n.x * 9) * Math.sin(n.y * 7) * Math.sin(n.z * 8) * 0.04;
    v.copy(n).multiplyScalar(r * d); v.x *= 1.35; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5a5550, roughness: 0.95, flatShading: false }));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// dust cloud of glowing points along a tube (x from -len/2..len/2), drifting with offset
export function dustStream(n = 1500, len = 40, rad = 2.5, seed = 9, color = 0xcfc0a8, size = 0.08) {
  const r = rng(seed); const base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * rad; base[i * 3] = (r() - 0.5) * len; base[i * 3 + 1] = Math.sin(a) * d * 0.5; base[i * 3 + 2] = Math.cos(a) * d; }
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = canvasTex(64, 64, (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.9 }));
  pts.frustumCulled = false;
  pts.update = (shift = 0) => { for (let i = 0; i < n; i++) { let x = base[i * 3] + shift; x = ((x + len / 2) % len + len) % len - len / 2; pos[i * 3] = x; pos[i * 3 + 1] = base[i * 3 + 1]; pos[i * 3 + 2] = base[i * 3 + 2]; } geo.attributes.position.needsUpdate = true; };
  pts.update(0); return pts;
}

// hourglass; .set(k) 0..1 sand drained from top to bottom
export function hourglass(h = 1.2) {
  const g = new THREE.Group(); const wood = std(0x7a4a2a, { roughness: 0.6 });
  for (const y of [0, h]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.36, h * 0.36, h * 0.07, 32), wood); d.position.y = y; g.add(d); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const p = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.025, h * 0.025, h, 10), wood); p.position.set(Math.cos(a) * h * 0.3, h / 2, Math.sin(a) * h * 0.3); g.add(p); }
  const pts = []; for (let i = 0; i <= 20; i++) { const y = i / 20; const w = 0.03 + 0.24 * Math.abs(Math.sin((y - 0.5) * Math.PI)) ** 0.8; pts.push(new THREE.Vector2(w * h, y * h * 0.92 + h * 0.04)); }
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); g.add(glass);
  const sm = std(0xf2c46a, { roughness: 0.9 });
  const top = new THREE.Mesh(new THREE.ConeGeometry(h * 0.2, h * 0.3, 32), sm); top.rotation.x = Math.PI; g.add(top);
  const bot = new THREE.Mesh(new THREE.ConeGeometry(h * 0.24, h * 0.3, 32), sm); g.add(bot);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.008, h * 0.008, h * 0.42, 6), sm); stream.position.y = h * 0.3; g.add(stream);
  g.set = k => {
    const a = Math.max(0.02, 1 - k), b = Math.max(0.02, k);
    top.scale.set(a ** 0.5, a, a ** 0.5); top.position.y = h * 0.5 + h * 0.15 * a + 0.01;
    bot.scale.set(b ** 0.4, b, b ** 0.4); bot.position.y = h * 0.05 + h * 0.15 * b;
    stream.visible = k < 0.98;
  };
  g.set(0);
  return shadow(g);
}
