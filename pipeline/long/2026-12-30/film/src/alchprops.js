import * as THREE from 'three';
import { rng } from './textures.js';
import { card, glowSprite } from './props.js';

// ======================================================================
// 2026-12-30 props: alchemist's lab, phosphorus, element tiles (all original, generic shapes;
// no film/TV designs, logos or real likenesses)
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (r0, r1, h, mat, p = [0, 0, 0], seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(...p); return m; };
const sph = (r, mat, p = [0, 0, 0], seg = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat); m.position.set(...p); return m; };
const glass = () => new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
const wood = (c = 0x8a5a32) => std(c, { roughness: 0.8 });

// a big outdoor screen on legs; draw(g,W,H,n) gets a 0..1 value
export function screen(w, h, draw) {
  const g = new THREE.Group();
  g.add(box(w + 0.4, h + 0.4, 0.3, std(0x22252c, { roughness: 0.4, metalness: 0.5 }), [0, h / 2 + 1.6, -0.16]));
  for (const s of [-1, 1]) g.add(box(0.3, 1.8, 0.3, std(0x2a2d33, { metalness: 0.5 }), [s * w * 0.35, 0.9, -0.2]));
  const c = card(w, h, draw, { px: 1024, emissive: true }); c.position.set(0, h / 2 + 1.6, 0.0); c.traverse(o => { o.castShadow = false; }); g.add(c);
  g.tex = c.tex; g.mid = h / 2 + 1.6;
  return shadow(g);
}

// a glowing red crystal (generic alchemy "stone")
export function gem(r = 0.25) {
  const g = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(r, 0); geo.scale(1, 1.35, 1);
  const m = new THREE.MeshPhysicalMaterial({ color: 0xff2a3a, emissive: 0xc00818, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1, clearcoat: 1, flatShading: true });
  const s = new THREE.Mesh(geo, m); s.castShadow = true; g.add(s);
  const gl = glowSprite(0xff3040, r * 7); gl.material.opacity = 0.55; g.add(gl);
  g.glow = gl; g.mesh = s;
  return g;
}

// metal ingot whose colour goes from lead grey (0) to gold (1)
export function ingot(s = 1) {
  const geo = new THREE.BoxGeometry(0.5 * s, 0.16 * s, 0.24 * s);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.82); p.setZ(i, p.getZ(i) * 0.75); }
  geo.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ color: 0x6a6e76, metalness: 1, roughness: 0.4, clearcoat: 0.3 });
  const mesh = new THREE.Mesh(geo, m); mesh.position.y = 0.08 * s; mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  const grey = new THREE.Color(0x6a6e76), gold = new THREE.Color(0xffc23a);
  g.setGold = k => { m.color.copy(grey).lerp(gold, k); m.roughness = 0.4 - 0.22 * k; };
  return g;
}

// tall narrow old-town house with a stepped gable facing front
export function gableHouse(w = 3, h = 6, color = 0xd8b48a, seed = 1) {
  const g = new THREE.Group(); const r = rng(seed); const d = 4;
  g.add(box(w, h, d, std(color, { roughness: 0.85 }), [0, h / 2, 0]));
  const roofM = std(0xa8462a, { roughness: 0.8 });
  const rh = w * 0.9;
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, rh); shape.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), roofM); roof.position.set(0, h, -d / 2); g.add(roof);
  // stepped front gable
  const steps = 4; for (let i = 0; i < steps; i++) { const ww = w * (1 - i / steps); g.add(box(ww, rh / steps, 0.2, std(color, { roughness: 0.85 }), [0, h + rh / steps * (i + 0.5), d / 2 + 0.05])); }
  const winM = std(0x2a3a5a, { roughness: 0.2, metalness: 0.3 }), frM = std(0xf4efe4);
  const rows = Math.floor(h / 1.6);
  for (let y = 0; y < rows; y++) for (let x = 0; x < 2; x++) {
    const px = (x - 0.5) * w * 0.45, py = 1.1 + y * 1.55;
    if (y === 0 && x === 0) { g.add(box(0.8, 1.5, 0.06, wood(0x5a3a22), [px, 0.75, d / 2 + 0.03])); continue; }
    g.add(box(0.62, 0.9, 0.05, frM, [px, py, d / 2 + 0.02])); g.add(box(0.5, 0.78, 0.06, winM, [px, py, d / 2 + 0.03]));
  }
  g.add(box(0.5, 0.6, 0.05, frM, [0, h + rh * 0.35, d / 2 + 0.17])); g.add(box(0.4, 0.5, 0.06, winM, [0, h + rh * 0.35, d / 2 + 0.18]));
  void r;
  return shadow(g);
}

// glass flask (round body, neck) with liquid; setLevel(0..1), setColor
export function flask(r = 0.12, liquid = 0xffd22a) {
  const g = new THREE.Group();
  const body = sph(r, glass(), [0, r, 0], 32); body.renderOrder = 2; g.add(body);
  const neck = cyl(r * 0.28, r * 0.32, r * 1.4, glass(), [0, r * 2.5, 0]); neck.renderOrder = 2; g.add(neck);
  const lm = new THREE.MeshStandardMaterial({ color: liquid, roughness: 0.15, emissive: liquid, emissiveIntensity: 0.25, transparent: true, opacity: 0.9 });
  const liq = sph(r * 0.93, lm, [0, r, 0], 32); g.add(liq);
  g.liq = lm;
  g.setLevel = k => { liq.scale.set(1, Math.max(0.05, k), 1); liq.position.y = r * (0.07 + 0.93 * Math.max(0.05, k)); };
  g.setLevel(0.75);
  return g;
}

// wooden bucket with yellow liquid
export function bucket(s = 1, liquid = 0xf2c81e) {
  const g = new THREE.Group();
  const h = 0.4 * s, r0 = 0.2 * s, r1 = 0.24 * s;
  const b = cyl(r1, r0, h, wood(0x9a6a3a), [0, h / 2, 0], 20); g.add(b);
  for (const y of [0.25, 0.75]) g.add(cyl(r0 + (r1 - r0) * y + 0.008 * s, r0 + (r1 - r0) * y + 0.008 * s, 0.03 * s, std(0x3a3a3e, { metalness: 0.7, roughness: 0.4 }), [0, h * y, 0], 20));
  const top = cyl(r1 * 0.95, r1 * 0.95, 0.01, std(liquid, { roughness: 0.15, emissive: liquid, emissiveIntensity: 0.15 }), [0, h * 0.9, 0], 20); g.add(top);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(r1 * 0.95, 0.008 * s, 6, 24, Math.PI), std(0x3a3a3e, { metalness: 0.7 })); handle.position.y = h; g.add(handle);
  g.topMesh = top;
  return shadow(g);
}

// barrel
export function barrel(s = 1) {
  const g = new THREE.Group(); const h = 0.9 * s;
  const pts = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2((0.3 + 0.06 * Math.sin(y * Math.PI)) * s, y * h)); }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), wood(0x9a6232)));
  for (const y of [0.15, 0.85]) g.add(cyl(0.335 * s, 0.335 * s, 0.05 * s, std(0x3a3a3e, { metalness: 0.7, roughness: 0.4 }), [0, h * y, 0], 24));
  g.add(cyl(0.3 * s, 0.3 * s, 0.02, std(0xe8c020, { roughness: 0.2, emissive: 0xe8c020, emissiveIntensity: 0.15 }), [0, h - 0.04 * s, 0], 24));
  return shadow(g);
}

// flames: update(t, k) flicker, k = size
export function fire(s = 1, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed); const F = [];
  const cols = [0xff4a10, 0xff8a1a, 0xffd040];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s * (1 - i / 14), 0.35 * s, 10), new THREE.MeshBasicMaterial({ color: cols[i % 3], toneMapped: false, transparent: true, opacity: 0.9 }));
    const a = r() * 6.28, d = r() * 0.12 * s; m.position.set(Math.cos(a) * d, 0.15 * s, Math.sin(a) * d); g.add(m); F.push({ m, ph: r() * 7, sp: 8 + r() * 6 });
  }
  const gl = glowSprite(0xff7a20, 1.6 * s); gl.position.y = 0.2 * s; gl.material.opacity = 0.8; g.add(gl);
  g.update = (t, k = 1) => { F.forEach(f => { const v = 0.75 + 0.35 * Math.sin(t * f.sp + f.ph); f.m.scale.set(k, v * k, k); f.m.position.y = 0.15 * s * v * k; }); gl.scale.setScalar(1.6 * s * (0.8 + 0.1 * Math.sin(t * 13)) * k); };
  g.glow = gl;
  return g;
}

// iron cauldron on a stand, with liquid; setLevel / setColor
export function cauldron(s = 1) {
  const g = new THREE.Group();
  const iron = std(0x2a2a2e, { metalness: 0.6, roughness: 0.5 });
  const geo = new THREE.SphereGeometry(0.5 * s, 32, 20, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65);
  const pot = new THREE.Mesh(geo, iron); pot.position.y = 0.75 * s; g.add(pot);
  const inner = new THREE.Mesh(geo, std(0x111114, { side: THREE.BackSide })); inner.position.y = 0.75 * s; inner.scale.setScalar(0.97); g.add(inner);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45 * s, 0.035 * s, 8, 32), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 0.75 * s + 0.5 * s * Math.cos(Math.PI * 0.35); g.add(rim);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; const l = cyl(0.03 * s, 0.03 * s, 0.6 * s, iron, [Math.cos(a) * 0.4 * s, 0.3 * s, Math.sin(a) * 0.4 * s], 8); g.add(l); }
  const lm = std(0xf2c81e, { roughness: 0.2, emissive: 0xf2c81e, emissiveIntensity: 0.2 });
  const liq = cyl(0.43 * s, 0.43 * s, 0.01, lm, [0, 1.05 * s, 0], 32); g.add(liq);
  const yTop = rim.position.y;
  g.liq = lm; g.liqMesh = liq;
  g.setLevel = k => { liq.position.y = 0.6 * s + (yTop - 0.06 * s - 0.6 * s) * k; const rr = Math.sqrt(Math.max(0.02, 1 - ((liq.position.y - 0.75 * s) / (0.5 * s)) ** 2)); liq.scale.set(rr / 0.86, 1, rr / 0.86); };
  g.setLevel(0.9); g.top = yTop;
  return shadow(g);
}

// brick furnace with a glowing mouth and a glass retort on top; heat(k) 0..1
export function furnace(s = 1) {
  const g = new THREE.Group();
  const brick = std(0x9a4a32, { roughness: 0.9 });
  g.add(box(1.2 * s, 1.0 * s, 1.0 * s, brick, [0, 0.5 * s, 0]));
  g.add(box(1.3 * s, 0.1 * s, 1.1 * s, std(0x6a3a2a), [0, 1.05 * s, 0]));
  for (let y = 0; y < 5; y++) g.add(box(1.21 * s, 0.012 * s, 1.01 * s, std(0xd8c8a8), [0, (0.2 + y * 0.2) * s, 0]));
  const mouthM = new THREE.MeshBasicMaterial({ color: 0xff6a10, toneMapped: false });
  const mouth = box(0.5 * s, 0.35 * s, 0.02, mouthM, [0, 0.35 * s, 0.505 * s]); g.add(mouth);
  const gl = glowSprite(0xff7a20, 2.2 * s); gl.position.set(0, 0.4 * s, 0.6 * s); g.add(gl);
  // retort: round body sitting on top, long neck angled down to the side
  const rm = new THREE.MeshPhysicalMaterial({ color: 0xffe8c8, roughness: 0.05, transparent: true, opacity: 0.4, clearcoat: 1, emissive: 0xff5010, emissiveIntensity: 0, depthWrite: false });
  const body = sph(0.28 * s, rm, [0, 1.38 * s, 0], 32); g.add(body);
  const paste = sph(0.2 * s, std(0x6a4a1a, { roughness: 0.6, emissive: 0xff4010, emissiveIntensity: 0 }), [0, 1.24 * s, 0], 24); paste.scale.y = 0.5; g.add(paste);
  const neck = new THREE.Group(); neck.position.set(0.18 * s, 1.5 * s, 0); neck.rotation.z = -2.0; g.add(neck);
  const nm = cyl(0.045 * s, 0.07 * s, 1.0 * s, rm, [0, 0.5 * s, 0], 16); neck.add(nm);
  const tip = new THREE.Vector3(); g.updateMatrixWorld(true);
  g.tipLocal = new THREE.Vector3(0.18 * s + Math.sin(2.0) * 1.0 * s, 1.5 * s + Math.cos(2.0) * 1.0 * s, 0);
  void tip;
  g.heat = k => { mouthM.color.setRGB(1, 0.35 + 0.4 * k, 0.05 + 0.3 * k); gl.material.opacity = 0.4 + 0.6 * k; gl.scale.setScalar((1.6 + 1.6 * k) * s); rm.emissiveIntensity = 0.5 * k; paste.material.emissiveIntensity = 1.2 * k; };
  g.heat(0.2);
  return shadow(g);
}

// shallow dish of water
export function dish(r = 0.3) {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10; pts.push(new THREE.Vector2(r * (0.6 + 0.4 * Math.sin(a * Math.PI / 2)), r * 0.35 * a)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), std(0xe8e4dc, { roughness: 0.3, side: THREE.DoubleSide })); g.add(bowl);
  const w = cyl(r * 0.95, r * 0.95, 0.005, new THREE.MeshPhysicalMaterial({ color: 0x7ab8e0, roughness: 0.05, transparent: true, opacity: 0.6 }), [0, r * 0.28, 0], 32); g.add(w);
  g.waterY = r * 0.28;
  return shadow(g);
}

// glowing phosphorus blob (pale green-white); glow(k)
export function phosBlob(r = 0.05, seed = 1) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(r, 16, 12); const p = geo.attributes.position; const rr = rng(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.8 + rr() * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ color: 0xd8ffd0, toneMapped: false, transparent: true });
  const s = new THREE.Mesh(geo, m); g.add(s);
  const gl = glowSprite(0x7aff8a, r * 14); gl.material.opacity = 0.8; g.add(gl);
  g.glow = k => { m.opacity = 0.5 + 0.5 * k; m.color.setRGB(0.55 + 0.35 * k, 0.7 + 0.3 * k, 0.6 + 0.2 * k); gl.material.opacity = 0.9 * k; };
  return g;
}

// element tile (generic periodic-table style square)
export function tile(sym, num, name, bg = '#2f7fd0', fg = '#ffffff', size = 1) {
  return card(size, size, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = W * 0.04; g.strokeRect(0, 0, W, H);
    g.fillStyle = fg; g.textAlign = 'left'; g.font = `700 ${W * 0.16}px Cap, sans-serif`; g.fillText(String(num), W * 0.08, H * 0.2);
    g.textAlign = 'center'; g.font = `700 ${W * 0.46}px Cap, sans-serif`; g.fillText(sym, W / 2, H * 0.66);
    g.font = `700 ${W * 0.12}px Cap, sans-serif`; g.fillText(name.toUpperCase(), W / 2, H * 0.88);
  }, { px: 512, emissive: true });
}

// cartoon bone
export function bone(len = 1, r = 0.08) {
  const g = new THREE.Group(); const m = std(0xf6f0e0, { roughness: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m); shaft.rotation.z = Math.PI / 2; g.add(shaft);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(sph(r * 1.5, m, [sx * len / 2, sy * r * 1.1, 0], 20));
  return shadow(g);
}

// DNA double helix; spin with rotation.y
export function dna(h = 2, r = 0.32, turns = 2) {
  const g = new THREE.Group(); const n = 26;
  const a = std(0x2f7fd0, { roughness: 0.3 }), b = std(0xff5a5a, { roughness: 0.3 }), rung = [std(0xffd34a), std(0x7ad86a)];
  for (let i = 0; i < n; i++) {
    const y = (i / (n - 1) - 0.5) * h, an = i / (n - 1) * turns * Math.PI * 2;
    const p1 = new THREE.Vector3(Math.cos(an) * r, y, Math.sin(an) * r), p2 = p1.clone().multiply(new THREE.Vector3(-1, 1, -1));
    g.add(sph(0.06, a, p1.toArray(), 14)); g.add(sph(0.06, b, p2.toArray(), 14));
    const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, r * 2, 8), rung[i % 2]); rd.position.set(0, y, 0); rd.rotation.z = Math.PI / 2; rd.rotation.y = -an; g.add(rd);
  }
  return shadow(g);
}

// matchbox (generic, no brand) with red-brown striking strips on its long sides
export function matchbox(s = 1) {
  const g = new THREE.Group();
  const L = 1.0 * s, Wd = 0.7 * s, Hh = 0.3 * s;
  g.add(box(L, Hh, Wd, std(0x2f6bd0, { roughness: 0.7 }), [0, Hh / 2, 0]));
  const lab = card(L * 0.8, Wd * 0.7, (gg, W, H) => { gg.fillStyle = '#ffd34a'; gg.fillRect(0, 0, W, H); gg.fillStyle = '#d8262a'; gg.beginPath(); gg.arc(W / 2, H / 2, H * 0.32, 0, 7); gg.fill(); gg.fillStyle = '#ffd34a'; gg.beginPath(); gg.moveTo(W / 2, H * 0.24); gg.quadraticCurveTo(W * 0.6, H * 0.5, W / 2, H * 0.76); gg.quadraticCurveTo(W * 0.4, H * 0.5, W / 2, H * 0.24); gg.fill(); }, { px: 256 });
  lab.rotation.x = -Math.PI / 2; lab.position.y = Hh + 0.002; g.add(lab);
  const strip = std(0x6a2a1e, { roughness: 1 });
  for (const sz of [-1, 1]) g.add(box(L * 0.92, Hh * 0.8, 0.006, strip, [0, Hh / 2, sz * (Wd / 2 + 0.003)]));
  g.L = L; g.Wd = Wd; g.Hh = Hh;
  return shadow(g);
}
export function match(len = 0.6) {
  const g = new THREE.Group();
  g.add(box(0.04, len, 0.04, std(0xe8c890, { roughness: 0.8 }), [0, len / 2, 0]));
  const head = sph(0.045, std(0xd8262a, { roughness: 0.6 }), [0, len, 0], 16); head.scale.y = 1.4; g.add(head);
  const f = fire(0.6, 9); f.position.y = len; g.add(f); g.flame = f;
  g.tipY = len;
  return shadow(g);
}

// simple wooden table
export function table(w = 2, d = 1, h = 0.8) {
  const g = new THREE.Group(); const m = wood(0x7a4a28);
  g.add(box(w, 0.08, d, m, [0, h - 0.04, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.08, h - 0.08, 0.08, m, [sx * (w / 2 - 0.08), (h - 0.08) / 2, sz * (d / 2 - 0.08)]));
  g.top = h;
  return shadow(g);
}

// a wall of shelves with jars/books (lab backdrop)
export function labWall(w = 8, h = 4, seed = 5) {
  const g = new THREE.Group(); const r = rng(seed);
  g.add(box(w, h, 0.2, std(0x7a6a5a, { roughness: 0.95 }), [0, h / 2, -0.1]));
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * w, y = r() * h; g.add(box(0.5 + r() * 0.4, 0.25 + r() * 0.1, 0.02, std(0x6a5a4a, { roughness: 1 }), [x, y, 0.01])); }
  const cols = [0x3a9a5a, 0x2f7fd0, 0xd8262a, 0xffc83a, 0x8a4ac8, 0xf28a3a];
  for (const sy of [1.5, 2.5, 3.4]) {
    if (sy > h - 0.2) continue;
    g.add(box(w * 0.8, 0.06, 0.35, wood(0x6a4022), [0, sy, 0.18]));
    let x = -w * 0.38; while (x < w * 0.38) {
      const k = r(); const c = cols[Math.floor(r() * cols.length)];
      if (k < 0.5) { const jh = 0.2 + r() * 0.2; g.add(cyl(0.08, 0.08, jh, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.75 }), [x, sy + 0.03 + jh / 2, 0.2], 14)); x += 0.22; }
      else { const bh = 0.26 + r() * 0.08; g.add(box(0.07, bh, 0.24, std(c, { roughness: 0.8 }), [x, sy + 0.03 + bh / 2, 0.18])); x += 0.09; }
      if (r() < 0.12) x += 0.3;
    }
  }
  return shadow(g);
}

// green stink waves (wavy ribbons rising); update(t)
export function stink(n = 6, seed = 2) {
  const g = new THREE.Group(); const r = rng(seed); const P = [];
  for (let i = 0; i < n; i++) {
    const pts = []; for (let k = 0; k <= 16; k++) pts.push(new THREE.Vector3(Math.sin(k * 0.9) * 0.08, k * 0.05, 0));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.018, 6), new THREE.MeshBasicMaterial({ color: 0x8ad84a, transparent: true, opacity: 0.85, toneMapped: false }));
    tube.position.set((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.3); g.add(tube); P.push({ tube, ph: r() * 3, x: tube.position.x });
  }
  g.update = t => { P.forEach(p => { const a = ((t * 0.6 + p.ph) % 1.6) / 1.6; p.tube.position.y = a * 0.8; p.tube.material.opacity = Math.sin(a * Math.PI) * 0.9; p.tube.position.x = p.x + Math.sin(t * 2 + p.ph) * 0.05; }); };
  return g;
}

// a fly (dot with wings) buzzing; update(t)
export function flies(n = 5, rad = 0.4, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed); const P = [];
  for (let i = 0; i < n; i++) { const f = new THREE.Group(); f.add(sph(0.025, std(0x111111), [0, 0, 0], 10)); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.025, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); w.position.set(s * 0.025, 0.015, 0); w.rotation.x = -1.2; f.add(w); } g.add(f); P.push({ f, a: r() * 6, b: r() * 6, sp: 2 + r() * 2 }); }
  g.update = t => P.forEach(p => p.f.position.set(Math.cos(t * p.sp + p.a) * rad, Math.sin(t * p.sp * 1.7 + p.b) * rad * 0.4, Math.sin(t * p.sp + p.a) * rad));
  return g;
}
