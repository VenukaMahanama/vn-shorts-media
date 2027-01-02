import * as THREE from 'three';
import { card, palm, canvasTex } from './props.js';
import { rng } from './textures.js';

// ======================================================================
// 2026-12-31 props: Kiribati and the date line (all original, generic)
// ======================================================================
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

function fit(g, text, W, maxF) { let f = maxF; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W && f > 8) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } return f; }

// small tropical island: flattened sand dome, a green patch and a few palms
export function islandDisc(r = 1, { palms = 2, seed = 1, palmH = 1.2 } = {}) {
  const g = new THREE.Group(); const rr = rng(seed);
  const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0xf2dca0, { roughness: 0.95 }));
  sand.scale.set(r, r * 0.16, r); g.add(sand);
  const reef = new THREE.Mesh(new THREE.RingGeometry(r * 1.0, r * 1.35, 48), new THREE.MeshBasicMaterial({ color: 0x6fd8e8, transparent: true, opacity: 0.55, depthWrite: false }));
  reef.rotation.x = -Math.PI / 2; reef.position.y = 0.01; g.add(reef);
  const gr = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x5fae4a, { roughness: 0.9 }));
  gr.scale.set(r * 0.55, r * 0.17, r * 0.5); gr.position.set(r * 0.1, 0.01, -r * 0.1); g.add(gr);
  for (let i = 0; i < palms; i++) { const a = rr() * 6.28, d = r * (0.15 + rr() * 0.35); const p = palm(palmH * (0.8 + rr() * 0.4), seed + i); p.scale.setScalar(palmH / 5 * 1.0); p.position.set(Math.cos(a) * d, r * 0.1, Math.sin(a) * d); p.rotation.y = rr() * 6; g.add(p); }
  g.top = r * 0.16;
  return shadow(g);
}

// dashed line made of N short bars. set(fn) places them on a path fn(u)->Vector3, u in 0..1
export function dashLine(N = 40, r = 0.06, color = 0xe8262a) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 8);
  const bars = []; for (let i = 0; i < N; i++) { const b = new THREE.Mesh(geo, m); g.add(b); bars.push(b); }
  const up = V3(0, 1, 0);
  g.set = (fn, reveal = 1) => {
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 0.55) / N; const b = bars[i];
      b.visible = u0 <= reveal;
      const a = fn(u0), c = fn(u1); const d = c.clone().sub(a); const L = d.length();
      b.position.copy(a).add(c).multiplyScalar(0.5); b.scale.set(r, Math.max(1e-4, L), r);
      b.quaternion.setFromUnitVectors(up, d.normalize());
    }
  };
  return g;
}

// calendar page: weekday header, big number, month/year line. redraw(grey 0..1)
export function calPage(day, num, mon, w = 1.2, h = 1.4, head = '#d8262a') {
  return card(w, h, (g, W, H, grey = 0) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
    g.fillStyle = head; g.fillRect(0, 0, W, H * 0.24);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; let f = fit(g, day, W * 0.86, H * 0.16); g.fillText(day, W / 2, H * 0.12 + f * 0.36);
    g.fillStyle = '#1a1a1a'; f = fit(g, num, W * 0.8, H * 0.46); g.fillText(num, W / 2, H * 0.62);
    g.fillStyle = '#3a3f4e'; f = fit(g, mon, W * 0.86, H * 0.13); g.fillText(mon, W / 2, H * 0.86);
    if (grey > 0) { g.fillStyle = `rgba(120,124,132,${0.6 * grey})`; g.fillRect(0, 0, W, H); g.strokeStyle = `rgba(232,38,42,${grey})`; g.lineWidth = W * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.15, H * 0.15); g.lineTo(W * 0.85, H * 0.85); g.moveTo(W * 0.85, H * 0.15); g.lineTo(W * 0.15, H * 0.85); g.stroke(); }
  }, { px: 512, emissive: true, frame: '#2a2d33' });
}

// week board: two rows (WEST / EAST one day behind); working days green; redraw(k) highlights the 4 shared days
export function weekBoard(w = 5, h = 2.4) {
  const WD = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  return card(w, h, (g, W, H, k = 0) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
    const x0 = W * 0.2, cw = (W * 0.77) / 7, rh = H * 0.3;
    const rows = [['WEST', 0, H * 0.14], ['EAST', 6, H * 0.56]];
    for (const [name, sh, y] of rows) {
      g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; fit(g, name, W * 0.15, rh * 0.42); g.fillText(name, W * 0.1, y + rh * 0.62);
      for (let i = 0; i < 7; i++) {
        const d = (i + sh) % 7; const work = d < 5; const shared = i >= 1 && i <= 4;
        g.fillStyle = work ? (shared && k > 0 ? `rgb(${Math.round(76 + 179 * k)},${Math.round(175 + 36 * k)},${Math.round(80 - 6 * k)})` : '#4caf50') : '#b8bcc4';
        g.fillRect(x0 + i * cw + cw * 0.06, y, cw * 0.88, rh);
        g.fillStyle = '#ffffff'; fit(g, WD[d], cw * 0.8, rh * 0.38); g.fillText(WD[d], x0 + i * cw + cw / 2, y + rh * 0.63);
      }
    }
    if (k > 0) { g.strokeStyle = `rgba(232,38,42,${k})`; g.lineWidth = W * 0.012; g.strokeRect(x0 + cw * 1, H * 0.1, cw * 4, H * 0.8); }
  }, { px: 1024, emissive: true, frame: '#2a2d33' });
}

// UTC ruler on a long block: -12..+14, LONDON at 0. xAt(h) gives the local x of hour h
export function utcRuler(len = 10.4) {
  const g = new THREE.Group(); const span = 26, xAt = h => (h + 12) / span * len - len / 2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 1.2, 0.9), std(0x2a2d33, { roughness: 0.5 })); base.position.y = 0.6; g.add(base);
  const face = card(len + 0.6, 0.9, (c, W, H) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
    const px = h => (xAt(h) + (len + 0.6) / 2) / (len + 0.6) * W;
    for (let h = -12; h <= 14; h++) { c.fillStyle = h === 0 ? '#d8262a' : '#1a1a1a'; const big = h % 2 === 0; c.fillRect(px(h) - W * 0.0015, 0, W * 0.003, H * (big ? 0.4 : 0.22)); if (big) { c.font = `700 ${H * 0.24}px Cap, sans-serif`; c.fillText((h > 0 ? '+' : '') + h, px(h), H * 0.72); } }
    c.fillStyle = '#d8262a'; c.font = `700 ${H * 0.16}px Cap, sans-serif`; c.fillText('LONDON', px(0), H * 0.95);
  }, { px: 2048, emissive: true });
  face.position.set(0, 0.75, 0.455); g.add(face); g.top = 1.2;
  g.xAt = xAt; g.len = len;
  return shadow(g);
}

// signpost with a board (two-line text)
export function signpost(l1, l2, w = 1.6, h = 0.7) {
  const g = new THREE.Group(); const wood = std(0x8a5a34, { roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.6, 0.09), wood); post.position.y = 0.8; g.add(post);
  const bd = card(w, h, (c, W, H) => { c.fillStyle = '#c8955a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#6a4024'; c.lineWidth = H * 0.06; c.strokeRect(0, 0, W, H); c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; let f = fit(c, l1, W * 0.88, H * 0.36); c.fillText(l1, W / 2, H * 0.44); f = fit(c, l2, W * 0.88, H * 0.36); c.fillText(l2, W / 2, H * 0.86); }, { px: 512 });
  bd.position.set(0, 1.45, 0.06); g.add(bd); g.board = bd;
  return shadow(g);
}

// party hat on a makeHuman head
export function partyHat(h, color = 0xffc83a, stripe = '#d8262a') {
  const tex = canvasTex(128, 128, (c, W, H) => { c.fillStyle = '#' + new THREE.Color(color).getHexString(); c.fillRect(0, 0, W, H); c.fillStyle = stripe; for (let i = 0; i < 6; i++) c.fillRect(0, i * H / 6, W, H / 14); });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  cone.position.set(0, 0.23, 0); cone.rotation.z = 0.15;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), std(0xffffff)); pom.position.y = 0.11; cone.add(pom);
  h.j.head.add(shadow(cone)); return cone;
}

// map pin
export function pin(color = 0xd8262a, s = 1) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.35 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 20, 14), m); head.position.y = 0.42 * s; g.add(head);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06 * s, 0.32 * s, 14), m); tip.rotation.x = Math.PI; tip.position.y = 0.17 * s; g.add(tip);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 12, 8), std(0xffffff)); dot.position.set(0, 0.45 * s, 0.1 * s); g.add(dot);
  return shadow(g);
}

// split backdrop: left half night (stars, moon), right half day (sun)
export function splitBackdrop(w = 12, h = 6) {
  return card(w, h, (c, W, H) => {
    let gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0c1442'); gr.addColorStop(1, '#2a3f8a'); c.fillStyle = gr; c.fillRect(0, 0, W / 2, H);
    const r = rng(4); c.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { c.beginPath(); c.arc(r() * W / 2, r() * H * 0.7, 1 + r() * 2.5, 0, 7); c.fill(); }
    c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(W * 0.1, H * 0.16, H * 0.07, 0, 7); c.fill(); c.fillStyle = '#16205a'; c.beginPath(); c.arc(W * 0.115, H * 0.15, H * 0.06, 0, 7); c.fill();
    gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a8ae0'); gr.addColorStop(1, '#bfe0fa'); c.fillStyle = gr; c.fillRect(W / 2, 0, W / 2, H);
    c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(W * 0.9, H * 0.16, H * 0.08, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(W / 2 - W * 0.003, 0, W * 0.006, H);
  }, { px: 2048, emissive: true });
}
