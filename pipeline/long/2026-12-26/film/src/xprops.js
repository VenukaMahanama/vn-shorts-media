import * as THREE from 'three';
import { rng } from './textures.js';
import { canvasTex, glowSprite, card } from './props.js';

// ======================================================================
// 2026-12-24 props: the Santa-tracking wrong number (all procedural, generic; no logos)
// ======================================================================
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); return m; };
const cyl = (r1, r2, h, mat, p = [0, 0, 0], seg = 32) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(...p); return m; };

// a little sleigh + 8 reindeer glyph drawn in 2D (generic silhouette), centred at (x, y), width w
export function drawSleigh(g, x, y, w, col = '#ffffff', prog = 1) {
  g.save(); g.translate(x, y); g.scale(w / 300, w / 300); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  const steps = [];
  // sleigh body
  steps.push(() => { g.beginPath(); g.moveTo(40, -10); g.quadraticCurveTo(60, 30, 110, 25); g.lineTo(140, 25); g.lineTo(150, -20); g.lineTo(115, -5); g.lineTo(60, -5); g.closePath(); g.stroke(); });
  steps.push(() => { g.beginPath(); g.moveTo(30, 42); g.lineTo(150, 42); g.quadraticCurveTo(168, 42, 165, 28); g.stroke(); g.beginPath(); g.moveTo(70, 25); g.lineTo(70, 42); g.moveTo(130, 25); g.lineTo(130, 42); g.stroke(); });
  // reins + 8 reindeer in pairs
  for (let i = 0; i < 4; i++) steps.push(() => {
    const rx = -10 - i * 48;
    g.beginPath(); g.moveTo(rx + 34, 2); g.lineTo(rx + 52, 0); g.stroke();
    for (const dy of [0, -14]) {
      g.beginPath(); g.ellipse(rx + 18, dy, 16, 7, 0, 0, 6.3); g.fill();
      g.beginPath(); g.moveTo(rx + 6, dy + 4); g.lineTo(rx + 2, dy + 20); g.moveTo(rx + 30, dy + 4); g.lineTo(rx + 34, dy + 20); g.moveTo(rx + 2, dy - 2); g.lineTo(rx - 6, dy - 12); g.stroke();
      g.beginPath(); g.moveTo(rx - 6, dy - 12); g.lineTo(rx - 12, dy - 22); g.moveTo(rx - 6, dy - 12); g.lineTo(rx, dy - 24); g.stroke();
    }
  });
  const n = Math.ceil(steps.length * Math.min(1, Math.max(0, prog)));
  for (let i = 0; i < n; i++) steps[i]();
  g.restore();
}

// round radar scope: .tex.redraw(t, blip) ; blip = {x,y} in -1..1 (or null), label text near blip
export function radarScope(r = 0.6) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 512, (c, W, H, t = 0, blip = null, lab = '') => {
    c.fillStyle = '#031a0c'; c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = W / 2 - 6;
    c.strokeStyle = 'rgba(80,255,140,0.35)'; c.lineWidth = 2;
    for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(cx, cy, R * i / 4, 0, 6.3); c.stroke(); }
    c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
    // coast-ish scribbles
    c.strokeStyle = 'rgba(80,255,140,0.22)'; c.lineWidth = 3; const rr = rng(3); c.beginPath(); let px = cx - R * 0.9, py = cy + R * 0.2; c.moveTo(px, py); for (let i = 0; i < 30; i++) { px += R * 0.06; py += (rr() - 0.5) * 22; c.lineTo(px, py); } c.stroke();
    const a = t * 2.2;
    for (let k = 0; k < 40; k++) { const aa = a - k * 0.02; c.strokeStyle = `rgba(90,255,150,${0.5 * (1 - k / 40)})`; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R); c.stroke(); }
    if (blip) {
      const bx = cx + blip.x * R, by = cy + blip.y * R;
      const ang = Math.atan2(by - cy, bx - cx); let d = ((a - ang) % 6.283 + 6.283) % 6.283; const glow = 0.45 + 0.55 * Math.exp(-d * 1.2);
      c.fillStyle = `rgba(255,80,60,${glow})`; c.beginPath(); c.arc(bx, by, 13, 0, 6.3); c.fill();
      c.strokeStyle = `rgba(255,120,90,${glow})`; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 24 + 6 * Math.sin(t * 6), 0, 6.3); c.stroke();
      drawSleigh(c, bx + 36, by - 40, 110, `rgba(140,255,170,${0.9})`);
      if (lab) { c.font = '700 34px Cap, sans-serif'; c.fillStyle = '#b8ffcc'; c.fillText(lab, bx - 40, by + 58); }
    }
    // round mask
    c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(cx, cy, R + 4, 0, 6.3); c.fill(); c.globalCompositeOperation = 'source-over';
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true })); face.position.z = 0.03; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.04, 16, 64), std(0x4a5058, { metalness: 0.6, roughness: 0.35 })); rim.position.z = 0.03; g.add(rim);
  const body = cyl(r + 0.08, r + 0.12, 0.18, std(0x5a626c, { roughness: 0.5 })); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const gl = glowSprite(0x40ff90, r * 2.6); gl.material.opacity = 0.25; gl.position.z = 0.05; g.add(gl);
  g.tex = tex; g.face = face; g.R = r;
  return shadow(g);
}

// a 1950s desk console with the radar scope, knobs and lamps
export function console50s(r = 0.5) {
  const g = new THREE.Group();
  const m = std(0x6a7680, { roughness: 0.5, metalness: 0.2 });
  g.add(box(1.8, 0.8, 0.8, m, [0, 0.4, 0]));
  const top = box(1.8, 0.9, 0.3, m, [0, 1.15, -0.25]); top.rotation.x = -0.25; g.add(top);
  const sc = radarScope(r); sc.position.set(0, 1.18, -0.06); sc.rotation.x = -0.25; g.add(sc);
  const lamps = []; const cols = [0xff4a3a, 0xffd34a, 0x5aff8a];
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: cols[i % 3], toneMapped: false })); l.position.set(-0.75 + (i % 2) * 0.12, 0.95 + Math.floor(i / 2) * 0.15, -0.02); g.add(l); lamps.push(l); const l2 = l.clone(); l2.position.x *= -1; g.add(l2); lamps.push(l2); }
  for (let i = 0; i < 5; i++) { const k = cyl(0.04, 0.04, 0.04, std(0x22262a), [-0.5 + i * 0.25, 0.78, 0.3]); g.add(k); }
  g.scope = sc; g.lamps = lamps;
  return shadow(g);
}

// rotary desk phone; .handset is a separate group (place it yourself); .cord(handsetWorldPos) rebuilds the cord
export function rotaryPhone(color = 0xd8262a, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const m = std(color, { roughness: 0.25, metalness: 0.05 });
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); base.scale.set(1.15, 0.85, 1.0); g.add(base);
  g.add(cyl(0.18, 0.19, 0.03, m, [0, 0.015, 0]));
  const dialTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#f6f2e8'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 6.3); c.fill(); c.fillStyle = '#1a1a1a'; c.font = '700 22px Cap, sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 10; i++) { const a = -2.4 + i * 0.5; const x = W / 2 + Math.cos(a) * 84, y = H / 2 + Math.sin(a) * 84; c.fillText(String((i + 1) % 10), x, y + 8); } });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.075, 40), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4 })); dial.position.set(0, 0.11, 0.105); dial.rotation.x = -0.75; g.add(dial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40), std(0xcccccc, { metalness: 0.8, roughness: 0.2 })); ring.position.copy(dial.position); ring.rotation.copy(dial.rotation); g.add(ring);
  // cradle prongs
  for (const x of [-0.11, 0.11]) g.add(box(0.03, 0.05, 0.05, m, [x, 0.155, -0.02]));
  // handset (centre at origin, long axis along x)
  const hs = new THREE.Group();
  const bar = cyl(0.022, 0.022, 0.24, m); bar.rotation.z = Math.PI / 2; hs.add(bar);
  for (const x of [-0.13, 0.13]) { const cup = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 12), m); cup.scale.set(1, 0.7, 1.1); cup.position.set(x, -0.02, 0); hs.add(cup); }
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.2, 6, 12), m); grip.rotation.z = Math.PI / 2; grip.position.y = 0.005; hs.add(grip);
  g.handset = shadow(hs); g.cradle = V(0, 0.19, -0.02);
  const cordMat = std(color, { roughness: 0.4 });
  let cordMesh = null; const root = g;
  g.cord = (hsWorld) => {
    if (cordMesh) { cordMesh.geometry.dispose(); cordMesh.parent.remove(cordMesh); }
    root.updateMatrixWorld(true);
    const a = root.localToWorld(V(-0.17, 0.04, 0)); const b = hsWorld.clone();
    const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - 0.12;
    const pts = []; const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    for (let i = 0; i <= 60; i++) { const p = curve.getPoint(i / 60); const q = curve.getTangent(i / 60); const n = V(0, 1, 0).cross(q).normalize().multiplyScalar(0.012); const k = i * 1.3; p.add(n.multiplyScalar(Math.cos(k))).add(V(0, 0.012 * Math.sin(k), 0)); pts.push(p); }
    cordMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.006, 6), cordMat); cordMesh.castShadow = true;
    root.parent.add(cordMesh);
  };
  g.dial = dial;
  return shadow(g);
}

// ring "vibration" arcs around a point: .set(t, on)
export function ringLines(r = 0.3, color = 0xffffff) {
  const g = new THREE.Group(); const arcs = [];
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(r * (1 + i * 0.35), 0.012, 6, 24, 1.1), mat.clone()); a.rotation.z = s > 0 ? -0.55 : Math.PI - 0.55; g.add(a); arcs.push([a, i]); }
  g.set = (t, on) => { arcs.forEach(([a, i]) => { const f = (t * 3 + i * 0.33) % 1; a.material.opacity = on * (1 - f) * (0.9); a.scale.setScalar(1 + f * 0.25); }); };
  return g;
}

// office desk
export function desk(w = 1.4, d = 0.7, color = 0x7a5232) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.6 });
  g.add(box(w, 0.05, d, m, [0, 0.74, 0]));
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) g.add(box(0.36, 0.72, d - 0.06, m, [x, 0.36, 0]));
  g.top = 0.765;
  return shadow(g);
}

// newspaper page with a store ad; .tex.redraw(stamp) where stamp 0..1 shows a red MISPRINT stamp over the number
export function newspaper(w = 2.0, h = 2.6) {
  return card(w, h, (c, W, H, stamp = 0) => {
    c.fillStyle = '#f1ead8'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.font = `700 ${W * 0.085}px Georgia, serif`; c.fillText('The Evening News', W / 2, H * 0.075);
    c.fillRect(W * 0.05, H * 0.09, W * 0.9, 3); c.font = `400 ${W * 0.03}px Georgia, serif`; c.fillText('COLORADO  ·  DECEMBER 1955', W / 2, H * 0.115); c.fillRect(W * 0.05, H * 0.125, W * 0.9, 2);
    // filler columns
    const r = rng(8); c.fillStyle = 'rgba(30,30,30,0.55)';
    for (let col = 0; col < 3; col++) for (let i = 0; i < 46; i++) { const x = W * 0.05 + col * W * 0.31, y = H * 0.15 + i * H * 0.018; if (col > 0 && y > H * 0.2 && y < H * 0.78) continue; c.fillRect(x, y, W * (0.26 - r() * 0.06), H * 0.007); }
    // the ad box
    const ax = W * 0.36, ay = H * 0.2, aw = W * 0.59, ah = H * 0.58;
    c.fillStyle = '#fffaf0'; c.fillRect(ax, ay, aw, ah); c.strokeStyle = '#1a1a1a'; c.lineWidth = 6; c.strokeRect(ax, ay, aw, ah); c.lineWidth = 2; c.strokeRect(ax + 12, ay + 12, aw - 24, ah - 24);
    c.fillStyle = '#c0201c'; c.font = `700 ${aw * 0.14}px Georgia, serif`; c.fillText('HEY KIDS!', ax + aw / 2, ay + ah * 0.16);
    c.fillStyle = '#1a1a1a'; c.font = `700 ${aw * 0.1}px Georgia, serif`; c.fillText('Call Santa', ax + aw / 2, ay + ah * 0.3);
    c.font = `italic 400 ${aw * 0.06}px Georgia, serif`; c.fillText('on his private phone!', ax + aw / 2, ay + ah * 0.39);
    // simple bell drawing
    c.fillStyle = '#d8a020'; c.beginPath(); c.moveTo(ax + aw / 2 - 50, ay + ah * 0.62); c.quadraticCurveTo(ax + aw / 2 - 40, ay + ah * 0.45, ax + aw / 2, ay + ah * 0.45); c.quadraticCurveTo(ax + aw / 2 + 40, ay + ah * 0.45, ax + aw / 2 + 50, ay + ah * 0.62); c.closePath(); c.fill();
    c.beginPath(); c.arc(ax + aw / 2, ay + ah * 0.635, 10, 0, 6.3); c.fill();
    // the number line (no real number shown)
    c.fillStyle = '#1a1a1a'; c.font = `700 ${aw * 0.085}px Georgia, serif`; c.fillText('Dial  ☎  ■■-■■■■', ax + aw / 2, ay + ah * 0.78);
    c.font = `400 ${aw * 0.045}px Georgia, serif`; c.fillText('A DEPARTMENT STORE', ax + aw / 2, ay + ah * 0.9);
    if (stamp > 0) {
      c.save(); c.translate(ax + aw / 2, ay + ah * 0.76); c.rotate(-0.18); const s = 1 + (1 - stamp) * 1.5; c.scale(s, s); c.globalAlpha = Math.min(1, stamp * 1.5);
      c.strokeStyle = '#d8262a'; c.lineWidth = 12; c.strokeRect(-aw * 0.42, -aw * 0.1, aw * 0.84, aw * 0.2);
      c.fillStyle = '#d8262a'; c.font = `700 ${aw * 0.13}px Cap, sans-serif`; c.fillText('MISPRINT!', 0, aw * 0.05); c.restore();
    }
  }, { px: 1024 });
}

// speech bubble card: text, w, h
export function bubble(text, w = 1.6, h = 0.55, { bg = '#ffffff', fg = '#1a1a1a', tail = 'left' } = {}) {
  return card(w, h, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const r = H * 0.3, bh = H * 0.78;
    c.fillStyle = bg; c.strokeStyle = '#1a1a1a'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(r + 4, 4); c.lineTo(W - r - 4, 4); c.quadraticCurveTo(W - 4, 4, W - 4, r); c.lineTo(W - 4, bh - r); c.quadraticCurveTo(W - 4, bh, W - r, bh);
    const tx = tail === 'left' ? W * 0.22 : W * 0.78;
    c.lineTo(tx + 30, bh); c.lineTo(tx + (tail === 'left' ? -20 : 40), H - 4); c.lineTo(tx - 10, bh);
    c.lineTo(r, bh); c.quadraticCurveTo(4, bh, 4, bh - r); c.lineTo(4, r); c.quadraticCurveTo(4, 4, r + 4, 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = fg; c.textAlign = 'center'; let f = bh * 0.5; c.font = `700 ${f}px Cap, sans-serif`; while (c.measureText(text).width > W * 0.86) { f *= 0.95; c.font = `700 ${f}px Cap, sans-serif`; }
    c.fillText(text, W / 2, bh / 2 + f * 0.36);
  }, { px: 1024, emissive: true });
}
// make a card transparent where the canvas is clear
export function transparentCard(cd) { cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; }); return cd; }

// glass plotting board with a map grid; .tex.redraw(prog) draws the sleigh progressively
export function plotBoard(w = 3.2, h = 1.9) {
  const g = new THREE.Group();
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, W, H, prog = 0) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(160,210,255,0.14)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(190,230,255,0.45)'; c.lineWidth = 2;
    for (let x = 0; x < W; x += W / 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y < H; y += H / 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // rough continents in white grease pencil
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 4; const r = rng(12);
    for (const [x0, y0, n] of [[0.08, 0.3, 26], [0.45, 0.25, 30], [0.6, 0.6, 18]]) { c.beginPath(); let x = x0 * W, y = y0 * H; c.moveTo(x, y); for (let i = 0; i < n; i++) { x += W * 0.012 + r() * 8; y += (r() - 0.45) * 26; c.lineTo(x, y); } c.stroke(); }
    // a dashed track and the sleigh
    c.setLineDash([16, 14]); c.strokeStyle = 'rgba(255,90,70,0.9)'; c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.1, H * 0.12);
    const ex = W * (0.1 + 0.45 * Math.min(1, prog * 1.3)), ey = H * (0.12 + 0.3 * Math.min(1, prog * 1.3)); c.quadraticCurveTo(W * 0.3, H * 0.1, ex, ey); c.stroke(); c.setLineDash([]);
    drawSleigh(c, W * 0.62, H * 0.48, W * 0.3, '#ff5a46', (prog - 0.15) / 0.85);
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = '700 40px Cap, sans-serif'; c.fillText('NORTH POLE', W * 0.04, H * 0.08);
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); g.add(glass);
  const fm = std(0x3a4048, { metalness: 0.5, roughness: 0.4 });
  g.add(box(w + 0.1, 0.06, 0.06, fm, [0, h / 2, 0])); g.add(box(w + 0.1, 0.06, 0.06, fm, [0, -h / 2, 0]));
  g.add(box(0.06, h, 0.06, fm, [-w / 2, 0, 0])); g.add(box(0.06, h, 0.06, fm, [w / 2, 0, 0]));
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) g.add(box(0.06, 1.0, 0.06, fm, [x, -h / 2 - 0.5, 0]));
  g.tex = tex;
  return g;
}

// a dark-blue operations room: floor, back wall, ceiling lamps
export function opsRoom(wall = 0x2a3a52, floor = 0x4a525c) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std(floor, { roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), std(wall, { roughness: 0.9 })); wl.position.set(0, 4, -3); wl.receiveShadow = true; g.add(wl);
  // wall stripes
  g.add(box(40, 0.08, 0.02, std(0x8aa0c0, { roughness: 0.5 }), [0, 1.0, -2.98]));
  return g;
}

// tear drop
export function tear() { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshStandardMaterial({ color: 0x8ad0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9 })); m.scale.set(1, 1.4, 1); return m; }

// a garrison/peaked service cap for a makeHuman
export function serviceCap(h, color = 0x2c4466) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.7 });
  const crown = cyl(0.135, 0.12, 0.07, m, [0, 0.0, 0]); crown.scale.z = 1.1; g.add(crown);
  const top = cyl(0.15, 0.135, 0.03, m, [0, 0.045, -0.01]); top.scale.z = 1.12; g.add(top);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), std(0x111111, { roughness: 0.3 })); brim.position.set(0, -0.03, 0.1); brim.scale.set(1.4, 1, 0.9); g.add(brim);
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), std(0xe8c04a, { metalness: 0.9, roughness: 0.2 })); badge.position.set(0, 0.0, 0.15); g.add(badge);
  g.position.set(0, 0.16, 0.0); h.j.head.add(shadow(g)); return g;
}
// red Christmas hat with white trim (generic)
export function xmasHat(h) {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.3, 24), std(0xd8262a, { roughness: 0.9 })); cone.position.set(0, 0.17, -0.03); cone.rotation.x = -0.5; g.add(cone);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 10, 32), std(0xffffff, { roughness: 1 })); band.rotation.x = Math.PI / 2 - 0.1; band.position.y = 0.04; g.add(band);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), std(0xffffff, { roughness: 1 })); pom.position.set(0, 0.26, -0.15); g.add(pom);
  g.position.set(0, 0.13, -0.005); h.j.head.add(shadow(g)); return g;
}
