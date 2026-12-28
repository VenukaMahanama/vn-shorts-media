import * as THREE from 'three';
import { canvasTex, card } from './props.js';
import { rng } from './textures.js';

// ======================================================================
// 2026-12-28: original, generic cartoon grey wolf + howl props (no film creature designs).
// 1 unit = 1 m. A wolf stands ~0.8 m at the shoulder, faces +x.
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const sph = (r, m, p = [0, 0, 0], s = [1, 1, 1], seg = 24) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), m); o.position.set(...p); o.scale.set(...s); return o; };

function furTex(base, dark, seed) {
  const t = canvasTex(256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); const r = rng(seed); for (let i = 0; i < 1600; i++) { c.fillStyle = r() < 0.5 ? dark : 'rgba(255,255,255,0.10)'; c.fillRect(r() * W, r() * H, 1.5, 5); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}

// wolf({fur, belly, seed, eyes}) -> group. .howl(k 0..1) tilts the head up and opens the jaw,
// .look(yaw, pitch) turns the head, .walk(t, k) swings the legs, .wag(t) swings the tail.
export function wolf({ fur = 0x8a8f99, back = 0x5a5f6a, belly = 0xe9e4da, seed = 1, eyes = 0xffc23a, s = 1 } = {}) {
  const root = new THREE.Group(); const g = new THREE.Group(); g.scale.setScalar(s); root.add(g);
  const tex = furTex('#' + new THREE.Color(fur).getHexString(), 'rgba(40,40,50,0.22)', seed);
  const furM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const backM = std(back, { roughness: 0.9 }), bellyM = std(belly, { roughness: 0.9 });
  const dark = std(0x1a1a1f, { roughness: 0.4 });
  // body
  const body = new THREE.Group(); body.position.set(0, 0.62, 0); g.add(body);
  body.add(sph(0.36, furM, [0, 0, 0], [1.45, 0.78, 0.72], 28));
  body.add(sph(0.3, backM, [-0.05, 0.12, 0], [1.4, 0.45, 0.62], 24));
  body.add(sph(0.26, bellyM, [0.05, -0.12, 0], [1.3, 0.5, 0.6]));
  body.add(sph(0.27, furM, [0.36, 0.08, 0], [0.9, 1.0, 0.85])); // chest / shoulders
  body.add(sph(0.2, bellyM, [0.48, -0.02, 0], [0.6, 1.0, 0.8]));  // white chest ruff
  // legs: pivots at the hips/shoulders
  const legs = [];
  for (const [x, z] of [[0.36, 0.14], [0.36, -0.14], [-0.34, 0.15], [-0.34, -0.15]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.55, z); g.add(piv);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.32, 12), furM); up.position.y = -0.14; piv.add(up);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 12), furM); lo.position.y = -0.38; piv.add(lo);
    const paw = sph(0.06, bellyM, [0.03, -0.52, 0], [1.4, 0.7, 1.1], 14); piv.add(paw);
    legs.push(piv);
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(-0.5, 0.72, 0); g.add(tail);
  const tl = sph(0.1, furM, [-0.22, -0.12, 0], [2.6, 0.9, 0.9], 18); tl.rotation.z = 0.7; tail.add(tl);
  const tip = sph(0.07, backM, [-0.42, -0.3, 0], [1.4, 0.9, 0.9], 14); tail.add(tip);
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0.48, 0.78, 0); g.add(neck);
  neck.add(sph(0.17, furM, [0.07, 0.07, 0], [1.1, 1.25, 1.0]));
  const head = new THREE.Group(); head.position.set(0.16, 0.18, 0); neck.add(head);
  head.add(sph(0.17, furM, [0.0, 0.0, 0], [1.15, 1.0, 1.05], 26));
  head.add(sph(0.13, bellyM, [0.04, -0.07, 0], [1.1, 0.7, 1.0]));
  // cheeks
  for (const z of [0.12, -0.12]) head.add(sph(0.08, bellyM, [0.02, -0.06, z], [1, 0.9, 0.7]));
  // snout (upper) and jaw (lower, hinged)
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.22, 16), furM); snout.rotation.z = -Math.PI / 2; snout.position.set(0.2, -0.02, 0); head.add(snout);
  head.add(sph(0.075, bellyM, [0.2, -0.05, 0], [1.6, 0.55, 0.95]));
  const nose = sph(0.04, dark, [0.32, 0.0, 0], [1, 0.85, 1.1], 14); head.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0.1, -0.07, 0); head.add(jaw);
  const jm = sph(0.06, bellyM, [0.1, -0.015, 0], [1.9, 0.45, 0.85]); jaw.add(jm);
  const mouthIn = sph(0.05, std(0x7a2a30), [0.09, 0.012, 0], [1.6, 0.2, 0.7]); jaw.add(mouthIn);
  // eyes (cartoon: white + amber + pupil)
  const eyeW = std(0xffffff, { roughness: 0.3 }), eyeA = std(eyes, { roughness: 0.3 }), eyeB = std(0x111111, { roughness: 0.2 });
  const eyesG = [];
  for (const z of [0.075, -0.075]) {
    const e = sph(0.045, eyeW, [0.13, 0.05, z], [0.8, 1, 0.9], 16); head.add(e);
    const a = sph(0.03, eyeA, [0.16, 0.052, z * 1.05], [0.6, 1, 1], 12); head.add(a);
    const p = sph(0.016, eyeB, [0.178, 0.054, z * 1.08], [0.6, 1, 1], 10); head.add(p);
    const brow = sph(0.035, backM, [0.12, 0.1, z], [1.3, 0.35, 0.8], 10); head.add(brow);
    eyesG.push(e);
  }
  // ears
  for (const z of [0.09, -0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 10), backM); ear.position.set(-0.05, 0.17, z); ear.rotation.x = z > 0 ? -0.25 : 0.25; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 8), std(0xd8b0a8)); inner.position.set(-0.03, 0.16, z); inner.rotation.copy(ear.rotation); head.add(inner);
  }
  root.howl = (k, t = 0) => {
    neck.rotation.z = 0.25 + 0.6 * k;
    head.rotation.z = 0.05 + 0.42 * k;
    jaw.rotation.z = -(0.05 + 0.4 * k * (0.85 + 0.15 * Math.sin(t * 6)));
    body.rotation.z = 0.06 * k;
  };
  root.look = (yaw = 0, pitch = 0) => { head.rotation.y = yaw; neck.rotation.y = yaw * 0.4; head.rotation.x = pitch; };
  root.walk = (t, k = 1) => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * k; }); body.position.y = 0.62 + Math.abs(Math.sin(t * 7)) * 0.02 * k; };
  root.wag = (t, k = 1) => { tail.rotation.y = Math.sin(t * 9) * 0.5 * k; tail.rotation.z = 0.2 * k; };
  root.sit = (k) => { legs[2].rotation.z = 1.2 * k; legs[3].rotation.z = 1.2 * k; g.rotation.z = 0.35 * k; g.position.y = -0.12 * k; };
  root.howl(0); root.look(0, 0);
  root.head = head; root.neck = neck; root.jaw = jaw; root.nose = nose; root.tailG = tail;
  root.muzzle = () => { const p = new THREE.Vector3(); nose.getWorldPosition(p); return p; };
  return shadow(root);
}

// expanding sound rings: rings travel from origin along dir, growing and fading.
// update(t, origin, dir, {speed, spread, life}) ; colour per ring set.
export function soundRings(n = 6, color = 0xffffff, { tube = 0.03 } = {}) {
  const g = new THREE.Group(); const rings = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 8, 64), m); r.castShadow = false; g.add(r); rings.push(r);
  }
  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  g.update = (t, origin, dir, { speed = 2, grow = 1, life = 2, r0 = 0.08, on = 1, opacity = 0.85 } = {}) => {
    const d = dir.clone().normalize(); q.setFromUnitVectors(Z, d);
    rings.forEach((r, i) => {
      const ph = ((t / life) + i / n) % 1; const age = ph * life;
      const born = t - age >= -1e-6; // only rings born after the howl started
      r.visible = on > 0 && born && t > 0;
      r.position.copy(origin).addScaledVector(d, age * speed);
      r.quaternion.copy(q);
      r.scale.setScalar(r0 + age * grow);
      r.material.opacity = opacity * on * Math.min(1, ph * 8) * (1 - ph);
    });
  };
  g.rings = rings;
  return g;
}

// a speech bubble card (white rounded bubble with a tail, dark text)
export function bubble(text, w = 2.4, h = 0.9, { tail = 'left', bg = '#ffffff', fg = '#1a1a1a' } = {}) {
  const cd = card(w, h * 1.3, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const bh = H / 1.3, r = bh * 0.3;
    c.fillStyle = bg; c.strokeStyle = '#1a1a1a'; c.lineWidth = bh * 0.05;
    c.beginPath(); c.moveTo(r, 4); c.lineTo(W - r, 4); c.quadraticCurveTo(W - 4, 4, W - 4, r); c.lineTo(W - 4, bh - r); c.quadraticCurveTo(W - 4, bh - 4, W - r, bh - 4);
    const tx = tail === 'left' ? W * 0.25 : W * 0.75;
    c.lineTo(tx + bh * 0.15, bh - 4); c.lineTo(tx + (tail === 'left' ? -bh * 0.25 : bh * 0.25), H - 4); c.lineTo(tx - bh * 0.15, bh - 4);
    c.lineTo(r, bh - 4); c.quadraticCurveTo(4, bh - 4, 4, bh - r); c.lineTo(4, r); c.quadraticCurveTo(4, 4, r, 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = fg; c.textAlign = 'center'; let f = bh * 0.5; c.font = `700 ${f}px Cap, sans-serif`; while (c.measureText(text).width > W * 0.88 && f > 8) { f *= 0.94; c.font = `700 ${f}px Cap, sans-serif`; }
    c.fillText(text, W / 2, bh / 2 + f * 0.36);
  }, { px: 1024, emissive: true });
  cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; });
  return cd;
}

// a waveform card (a wolf's "voice print"): shape seed gives a different curve
export function voicePrint(seed = 1, col = '#ffd34a', w = 1.6, h = 0.7) {
  const cd = card(w, h, (c, W, H) => {
    c.fillStyle = 'rgba(16,24,48,0.88)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = col; c.lineWidth = H * 0.06; c.lineCap = 'round'; c.beginPath();
    const r = rng(seed); const f1 = 1 + r() * 3, f2 = 4 + r() * 6, a1 = 0.2 + r() * 0.3, base = 0.3 + r() * 0.4;
    for (let x = 0; x <= W; x += 3) { const u = x / W; const env = Math.sin(u * Math.PI); const y = H * (0.5 - (base - 0.5) * 0.3) - env * H * (a1 * Math.sin(u * f1 * 6.28) + 0.12 * Math.sin(u * f2 * 6.28)) ; if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
  }, { px: 512, emissive: true, frame: col });
  cd.traverse(o => { o.castShadow = false; });
  return cd;
}

// a glowing cartoon moon disc (billboard-like sphere) with craters; phase 1 = full, 0 = new (dark)
export function moon(r = 3, phase = 1) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#fff6d8'; c.fillRect(0, 0, W, H); const rr = rng(8); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(200,190,160,${0.25 + rr() * 0.3})`; c.beginPath(); c.arc(rr() * W, rr() * H, 4 + rr() * 18, 0, 7); c.fill(); } });
  const full = phase > 0.5;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), full ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: 0x2a3150, roughness: 1, emissive: 0x141a30 }));
  m.rotation.y = -Math.PI / 2; g.add(m);
  if (!full) { const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: 0x9fb0e0, transparent: true, opacity: 0.6, toneMapped: false })); g.add(rim); g.rim = rim; }
  g.ball = m; g.userData.bill = true;
  return g;
}

// a small rocky outcrop to stand a wolf on (top at y = h)
export function rock(w = 2, h = 1, d = 1.6, color = 0x6a6f7c, seed = 2) {
  color = 0x7c8296; const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position; const r = rng(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.9 + r() * 0.18; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  m.scale.set(w / 2, h, d / 2); m.position.y = 0; m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.top = h * 0.92; return g;
}
