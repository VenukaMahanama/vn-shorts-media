import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, glowSprite } from './props.js';
import { rng } from './textures.js';

// ======================================================================
// 2026-12-25 props: the Royal Game of Ur (generic reconstruction from the
// public-domain museum object: 20 squares, rosettes, shell + lapis inlay),
// tetrahedral dice, discs, a clay tablet with wedge marks, a stepped
// mud-brick temple, hats, vines. All procedural, no logos.
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); return m; };

// --- square designs (canvas) ---
function drawRosette(c, W, H) {
  c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#1f4fa8'; c.fillRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
  c.fillStyle = '#f3ead6'; c.fillRect(W * 0.1, H * 0.1, W * 0.8, H * 0.8);
  const cx = W / 2, cy = H / 2;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    c.save(); c.translate(cx, cy); c.rotate(a);
    c.fillStyle = i % 2 ? '#2a5cc0' : '#c8322a';
    c.beginPath(); c.ellipse(0, -H * 0.2, W * 0.09, H * 0.19, 0, 0, 7); c.fill();
    c.restore();
  }
  c.fillStyle = '#c8322a'; c.beginPath(); c.arc(cx, cy, W * 0.1, 0, 7); c.fill();
  c.fillStyle = '#f7d36a'; c.beginPath(); c.arc(cx, cy, W * 0.05, 0, 7); c.fill();
}
function drawEyes(c, W, H) {
  c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#1f4fa8'; c.lineWidth = W * 0.03; c.strokeRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
  for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7], [0.5, 0.5]]) {
    c.fillStyle = '#1f2a44'; c.beginPath(); c.arc(W * x, H * y, W * 0.11, 0, 7); c.fill();
    c.fillStyle = '#f3ead6'; c.beginPath(); c.arc(W * x, H * y, W * 0.07, 0, 7); c.fill();
    c.fillStyle = '#c8322a'; c.beginPath(); c.arc(W * x, H * y, W * 0.035, 0, 7); c.fill();
  }
}
function drawDots(c, W, H) {
  c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#1f4fa8'; c.lineWidth = W * 0.03; c.strokeRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
  c.fillStyle = '#1f4fa8';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(W * (0.22 + i * 0.187), H * (0.22 + j * 0.187), W * 0.045, 0, 7); c.fill(); }
}
function drawZig(c, W, H) {
  c.fillStyle = '#1f4fa8'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f3ead6'; c.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.84);
  c.fillStyle = '#c8322a';
  for (let k = 0; k < 4; k++) { c.beginPath(); const y = H * (0.2 + k * 0.2); c.moveTo(W * 0.12, y); for (let x = 0; x <= 6; x++) c.lineTo(W * (0.12 + x * 0.127), y + (x % 2 ? H * 0.08 : 0)); c.lineTo(W * 0.88, y + H * 0.06); c.lineTo(W * 0.12, y + H * 0.06); c.fill(); }
}
const DESIGNS = { rosette: drawRosette, eyes: drawEyes, dots: drawDots, zig: drawZig };
const texCache = {};
function sqTex(kind) { return texCache[kind] || (texCache[kind] = canvasTex(256, 256, DESIGNS[kind])); }

// cell grid: rows 0..2 (z), cols 0..7 (x). Outer rows only have cols 0-3 and 6-7.
export const UR_ROSETTES = [[0, 0], [2, 0], [1, 3], [0, 6], [2, 6]];
export function urBoard(sq = 0.1) {
  const g = new THREE.Group();
  const wood = std(0x3a2416, { roughness: 0.75 });
  const lapis = std(0x1f3f8a, { roughness: 0.35, metalness: 0.1 });
  const red = std(0xa8322a, { roughness: 0.5 });
  const cells = [];
  const has = (r, c) => r === 1 || c <= 3 || c >= 6;
  const cx = c => (c - 3.5) * sq, cz = r => (r - 1) * sq;
  const th = sq * 0.35;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    if (!has(r, c)) continue;
    // wooden frame per cell (so the bridge narrows)
    g.add(box(sq * 1.04, th, sq * 1.04, wood, [cx(c), th / 2, cz(r)]));
    const isRos = UR_ROSETTES.some(([a, b]) => a === r && b === c);
    const kind = isRos ? 'rosette' : (c === 4 || c === 5) ? 'zig' : ((r + c) % 2 ? 'eyes' : 'dots');
    const mat = new THREE.MeshStandardMaterial({ map: sqTex(kind), roughness: 0.45, emissive: 0xffe08a, emissiveIntensity: 0 });
    const tile = new THREE.Mesh(new THREE.BoxGeometry(sq * 0.9, sq * 0.06, sq * 0.9), mat);
    tile.position.set(cx(c), th + sq * 0.02, cz(r)); g.add(tile);
    cells.push({ r, c, mesh: tile, mat, rosette: isRos, pos: new THREE.Vector3(cx(c), th + sq * 0.05, cz(r)) });
  }
  // lapis + red edge strips along the long sides
  for (const s of [-1, 1]) {
    g.add(box(sq * 4.1, th * 0.5, sq * 0.06, lapis, [cx(1.5), th * 0.75, s * sq * 1.53]));
    g.add(box(sq * 2.1, th * 0.5, sq * 0.06, lapis, [cx(6.5), th * 0.75, s * sq * 1.53]));
    g.add(box(sq * 2.0, th * 0.4, sq * 0.06, red, [cx(4.5), th * 0.7, s * sq * 0.53]));
  }
  g.cells = cells; g.top = th + sq * 0.05; g.sq = sq;
  g.cell = (r, c) => cells.find(q => q.r === r && q.c === c);
  return shadow(g);
}
// light-up helper: k 0..1 per cell
export function glowCells(board, f) { board.cells.forEach((q, i) => { q.mat.emissiveIntensity = f(q, i); }); }

// a game piece: a flat disc, white shell with five dots, or black
export function piece(white = true, r = 0.035) {
  const top = canvasTex(128, 128, (c, W, H) => {
    c.fillStyle = white ? '#f3ead6' : '#1c1c22'; c.fillRect(0, 0, W, H);
    c.fillStyle = white ? '#1f4fa8' : '#e8e0c8';
    for (const [x, y] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) { c.beginPath(); c.arc(W * x, H * y, W * 0.07, 0, 7); c.fill(); }
  });
  const side = std(white ? 0xe8dfc8 : 0x1c1c22, { roughness: 0.4 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.45, 28), [side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.4 }), side]);
  m.position.y = r * 0.225;
  const g = new THREE.Group(); g.add(m); return shadow(g);
}

// a tetrahedral die with two white-tipped corners
export function tetraDie(s = 0.04) {
  const g = new THREE.Group();
  const geo = new THREE.TetrahedronGeometry(s, 0);
  const m = new THREE.Mesh(geo, std(0x2a2a30, { roughness: 0.35 })); g.add(m);
  const p = geo.attributes.position; const seen = [];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); if (!seen.some(u => u.distanceTo(v) < 1e-4)) seen.push(v); }
  seen.slice(0, 2).forEach(v => { const d = new THREE.Mesh(new THREE.SphereGeometry(s * 0.16, 10, 8), std(0xf3ead6, { roughness: 0.3 })); d.position.copy(v.multiplyScalar(0.9)); g.add(d); });
  return shadow(g);
}

// a clay tablet with rows of cuneiform-like wedges (generic, not a real text)
export function clayTablet(w = 0.3, h = 0.4, d = 0.06, seed = 3) {
  const draw = (c, W, H, glow = 0) => {
    c.fillStyle = '#b88a5a'; c.fillRect(0, 0, W, H);
    const r = rng(seed);
    for (let i = 0; i < 2500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,60,30,0.12)' : 'rgba(255,230,190,0.12)'; c.fillRect(r() * W, r() * H, 3, 3); }
    const rows = 13;
    for (let k = 0; k < rows; k++) {
      const y = H * (0.07 + k * 0.067);
      c.fillStyle = 'rgba(80,50,25,0.5)'; c.fillRect(W * 0.05, y + H * 0.05, W * 0.9, 2);
      let x = W * 0.07;
      while (x < W * 0.9) {
        const n = 1 + Math.floor(r() * 3);
        for (let q = 0; q < n && x < W * 0.92; q++) {
          const vert = r() < 0.5, sz = W * (0.022 + r() * 0.012);
          c.fillStyle = glow ? `rgba(255,${200 + 40 * glow},120,${0.6 + 0.4 * glow})` : 'rgba(70,42,20,0.85)';
          c.beginPath();
          if (vert) { c.moveTo(x, y); c.lineTo(x + sz, y); c.lineTo(x + sz / 2, y + sz * 1.6); }
          else { c.moveTo(x, y + sz * 0.4); c.lineTo(x + sz * 1.6, y + sz * 0.1); c.lineTo(x + sz * 1.6, y + sz * 0.7); }
          c.fill(); x += sz * (vert ? 1.2 : 1.9);
        }
        x += W * 0.03;
      }
    }
  };
  const tex = canvasTex(512, Math.round(512 * h / w), draw);
  const clay = std(0xb88a5a, { roughness: 0.95 });
  const face = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 3, roughness: 0.9, emissive: 0xffb050, emissiveIntensity: 0, emissiveMap: tex });
  const geo = new RoundedBoxGeometry(w, h, d, 4, d * 0.4);
  const m = new THREE.Mesh(geo, clay);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.92), face); f.position.z = d / 2 + 0.0015;
  const g = new THREE.Group(); g.add(m); g.add(f); g.tex = tex; g.faceMat = face;
  // one broken corner
  const chip = new THREE.Mesh(new THREE.TetrahedronGeometry(w * 0.16, 0), std(0x8a5f3a, { roughness: 1 })); chip.position.set(w * 0.5, h * 0.5, 0); g.add(chip);
  return shadow(g);
}

// a sun hat for the 1920s archaeologist (generic pith-style helmet)
export function sunHat(h, color = 0xe8dcb8) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.85 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.set(1, 0.9, 1.12); g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.012, 32), m); brim.scale.z = 1.15; g.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.025, 32, 1, true), std(0x6a4a2a)); band.position.y = 0.015; band.scale.z = 1.12; g.add(band);
  g.position.set(0, 0.17, 0.0); g.rotation.x = -0.12; h.j.head.add(shadow(g)); return g;
}
export function glasses(h, color = 0x222222) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.3, metalness: 0.4 });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 8, 24), m); r.position.set(s * 0.036, 0.11, 0.098); g.add(r); }
  const br = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.03, 6), m); br.rotation.z = Math.PI / 2; br.position.set(0, 0.113, 0.1); g.add(br);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.09, 6), m); a.rotation.x = Math.PI / 2; a.position.set(s * 0.06, 0.112, 0.055); g.add(a); }
  h.j.head.add(g); return g;
}
export function headCloth(h, color = 0xf2efe6) { // simple head wrap
  const g = new THREE.Group(); const m = std(color, { roughness: 0.95 });
  const w = new THREE.Mesh(new THREE.SphereGeometry(0.118, 24, 12, 0, Math.PI * 2, 0, 1.5), m); w.scale.set(0.95, 0.95, 1.05); w.position.set(0, 0.1, -0.01); w.rotation.x = -0.3; g.add(w);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 28), m); band.rotation.x = Math.PI / 2 - 0.3; band.position.set(0, 0.15, -0.005); g.add(band);
  h.j.head.add(shadow(g)); return g;
}

// stepped mud-brick temple (generic ziggurat silhouette)
export function ziggurat(s = 1) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#c8955a'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(90,55,25,0.45)'; c.lineWidth = 2; for (let y = 0; y < H; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y / 12) % 2 ? 0 : 12; x < W; x += 24) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.stroke(); } } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 2);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  [[20, 6, 15], [14, 4, 10], [8, 3, 6]].reduce((y, [w, h, d]) => { g.add(box(w * s, h * s, d * s, m, [0, (y + h / 2) * s, 0])); return y + h; }, 0);
  // front stair
  g.add(box(2.2 * s, 9 * s, 10 * s, m, [0, 3.5 * s, 9 * s])); g.children[g.children.length - 1].rotation.x = -0.75;
  return shadow(g);
}
// mud-brick wall segment (dig site)
export function brickWall(w = 2, h = 0.5, d = 0.25) {
  const tex = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#b98454'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(80,50,20,0.5)'; c.lineWidth = 2; for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y / 16) % 2 ? 0 : 16; x < W; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(w / 1, 1);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m); return shadow(g);
}
export function shovel() {
  const g = new THREE.Group();
  g.add(box(0.03, 0.9, 0.03, std(0x8a5a2a), [0, 0.45, 0]));
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.015), std(0x8a8f96, { metalness: 0.8, roughness: 0.35 })); b.position.y = -0.1; g.add(b);
  return shadow(g);
}
export function brush() {
  const g = new THREE.Group();
  g.add(box(0.02, 0.14, 0.02, std(0xb07a3a), [0, 0.07, 0]));
  g.add(box(0.05, 0.05, 0.025, std(0xe0c890, { roughness: 1 }), [0, -0.02, 0]));
  return shadow(g);
}
export function basket(r = 0.18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, r * 0.9, 20, 1, true), std(0xc8a060, { roughness: 1, side: THREE.DoubleSide }));
  m.position.y = r * 0.45; const sand = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 20, 10, 0, 7, 0, Math.PI / 2), std(0xe0c08a, { roughness: 1 })); sand.scale.y = 0.4; sand.position.y = r * 0.8;
  const g = new THREE.Group(); g.add(m, sand); return shadow(g);
}
// glass display case on a plinth (museum)
export function displayCase(w = 0.8, d = 0.6, h = 0.5, ph = 0.9) {
  const g = new THREE.Group();
  g.add(box(w + 0.06, ph, d + 0.06, std(0x5a3a26, { roughness: 0.5 }), [0, ph / 2, 0]));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transmission: 0.9, roughness: 0.02, transparent: true, opacity: 0.18 }));
  glass.position.y = ph + h / 2; g.add(glass); g.top = ph;
  return shadow(g);
}
// curling vines that grow (k 0..1) up from a point
export function vines(n = 6, seed = 4, R = 0.45, H = 1.1) {
  const g = new THREE.Group(); const r = rng(seed); const m = std(0x2f8a3a, { roughness: 0.7 }); const lm = std(0x4ab84a, { roughness: 0.7 });
  const list = [];
  for (let i = 0; i < n; i++) {
    const a0 = r() * Math.PI * 2, tw = (r() < 0.5 ? 1 : -1) * (2 + r() * 2), rr = R * (0.6 + r() * 0.6), hh = H * (0.6 + r() * 0.6);
    const pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push(new THREE.Vector3(Math.cos(a0 + tw * u) * rr * (0.3 + u), hh * u, Math.sin(a0 + tw * u) * rr * (0.3 + u))); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 80, 0.018, 6, false);
    const mesh = new THREE.Mesh(geo, m); g.add(mesh);
    const leaves = []; for (let k = 1; k < 7; k++) { const u = k / 7; const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6), lm); l.scale.set(1, 0.25, 0.55); l.position.copy(curve.getPoint(u)); l.rotation.set(r() * 3, r() * 3, 0); g.add(l); leaves.push({ l, u }); }
    list.push({ mesh, leaves, total: geo.index.count });
  }
  g.grow = k => list.forEach(({ mesh, leaves, total }) => { mesh.geometry.setDrawRange(0, Math.floor(total * k / 3) * 3); leaves.forEach(({ l, u }) => { l.visible = u < k; }); });
  g.grow(0);
  return shadow(g);
}
// a plain modern checkered game board that glows (hook; generic)
export function glowBoard(s = 0.6) {
  const tex = canvasTex(256, 256, (c, W, H) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#1f6a3a' : '#e8d9a8'; c.fillRect(i * W / 8, j * H / 8, W / 8, H / 8); } });
  const g = new THREE.Group();
  g.add(box(s * 1.08, s * 0.06, s * 1.08, std(0x5a3a20), [0, s * 0.03, 0]));
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0x3aff6a, emissiveIntensity: 0, emissiveMap: tex });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat); top.rotation.x = -Math.PI / 2; top.position.y = s * 0.061; g.add(top);
  g.mat = mat; return shadow(g);
}
export function rug(w = 2, d = 1.4, c1 = '#b8322a', c2 = '#f0c040') {
  const tex = canvasTex(256, 180, (c, W, H) => { c.fillStyle = c1; c.fillRect(0, 0, W, H); c.strokeStyle = c2; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52); for (let i = 0; i < 6; i++) { c.fillStyle = c2; c.beginPath(); c.arc(W * (0.2 + i * 0.12), H / 2, 6, 0, 7); c.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.receiveShadow = true; return m;
}
export { glowSprite };
