import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cinema, popcorn, snowWorld, pine, house, starField, lantern, snowfall } from './props.js';
import { wolf, soundRings, bubble, voicePrint, moon, rock } from './wolfprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2026-12-28: "Werwulf Is Out: Do Wolves Really Howl at the Moon?"
// Trend: Robert Eggers' Werwulf opened in US cinemas on Christmas Day 2026 (~$20M opening weekend).
// Original cartoon wolves, people and props only (no film characters, creature designs, posters or logos).
// 1 unit = 1 m (distance shots are symbolic, labelled with the real figures).
// ======================================================================
export const CAPTIONS = [
  [0.21, 'Werwulf'],
  [0.90, 'a new werewolf'],
  [2.00, 'film'],
  [2.48, 'opened on Christmas'],
  [4.05, 'Day to $20'],
  [4.95, 'million'],
  [5.70, 'In stories'],
  [6.47, 'wolves howl at the full'],
  [7.94, 'moon'],
  [8.35, 'But do real'],
  [9.16, 'wolves?'],
  [9.72, 'No'],
  [10.07, 'Scientists found no'],
  [11.56, 'link'],
  [11.98, 'between howling and the moon'],
  [13.73, 'Full moon or new'],
  [14.84, 'moon'],
  [15.27, 'they howl the same'],
  [16.56, 'So why point'],
  [17.36, 'their noses at the sky?'],
  [18.78, 'Because a howl'],
  [19.70, 'aimed up carries'],
  [20.74, 'farther'],
  [21.32, 'about 10 km'],
  [22.13, 'through a forest'],
  [23.32, 'and 16 km'],
  [24.11, 'across open tundra'],
  [25.62, 'Wolves are howling'],
  [26.76, 'at each other'],
  [27.68, 'Where are you?'],
  [28.96, 'I\'m here'],
  [29.83, 'This land is ours'],
  [31.43, 'A lost wolf'],
  [32.19, 'howls'],
  [32.65, 'and its family'],
  [33.59, 'answers'],
  [34.17, 'Every wolf has'],
  [34.93, 'its own voice'],
  [35.69, 'so packmates know'],
  [36.65, 'who\'s calling'],
  [37.46, 'And when a pack'],
  [38.33, 'howls together'],
  [39.20, '2 wolves can'],
  [40.04, 'sound like 4'],
  [40.89, 'or more'],
  [41.49, 'a bluff that'],
  [42.36, 'keeps rivals away'],
  [43.60, 'So where did'],
  [44.33, 'the moon idea'],
  [45.12, 'come from?'],
  [45.75, 'Wolves howl most'],
  [46.89, 'at dusk'],
  [47.53, 'night and dawn'],
  [48.61, 'just when people'],
  [49.56, 'saw the moon'],
  [50.36, 'They\'re not singing'],
  [51.19, 'to the moon'],
  [51.74, 'They\'re calling home', 53.47],
  [53.75, 'NOT THE MOON. HOME.', 58.0],
];
export const DURATION = 58.0;
export const FADES = [[8.16, 8.28, 8.36, 8.52]];

// ---------- helpers ----------
function idle(t, k = 1) { return Math.sin(t * 1.6) * 0.012 * k; }
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
function cheerPose(h, t, k, ph = 0) {
  const w = Math.sin(t * 10 + ph) * 0.15 * k;
  h.setPose({ ...STAND, lSh: [-2.6 * k, 0, 0.3 + w], rSh: [-2.6 * k, 0, -0.3 - w], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], chest: [idle(t), 0, 0], drop: -0.03 * Math.abs(Math.sin(t * 8 + ph)) * k });
}
function pointPose(h, t, side = 'r', extra = {}) {
  const p = side === 'r' ? { rSh: [-1.5, 0, -0.35], rEl: [-0.1, 0, 0] } : { lSh: [-1.5, 0, 0.35], lEl: [-0.1, 0, 0] };
  standPose(h, t, { ...p, ...extra });
}
function holdPose(h, t, extra = {}) { standPose(h, t, { rSh: [-0.9, 0, -0.2], rEl: [-1.2, 0, 0], ...extra }); }
function sunAt(scene, c, size = 8, dir = [-3, 6, 4], far = 140) {
  const k = scene.userData.key, d = V(...dir).normalize().multiplyScalar(far * 0.45);
  k.position.copy(c).add(d); k.target.position.copy(c); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = far; sc.updateProjectionMatrix();
  k.shadow.normalBias = 0.02 * size / 3;
}
function bigCam(fov = 34) { const c = cam(fov); c.far = 4000; c.near = 0.05; return c; }
function fitText(g, text, W, maxF, weight = 700) { let f = maxF; g.font = `${weight} ${f}px Cap, sans-serif`; while (g.measureText(text).width > W && f > 8) { f *= 0.95; g.font = `${weight} ${f}px Cap, sans-serif`; } return f; }
function label(text, w, h, bg, fg) {
  return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; const f = fitText(g, text, W * 0.9, H * 0.62); g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true });
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
function skyLerp(scene, a, b, k) { const u = scene.userData.sky.material.uniforms; ['top', 'mid', 'horizon', 'floorC'].forEach((n, i) => u[n].value.setHex(a[i]).lerp(new THREE.Color(b[i]), k)); }
const NIGHT = [0x101c52, 0x24409a, 0x5d78c8, 0x1a2a5a];
const DUSK = [0x3a3f8a, 0x8a6ab0, 0xffa060, 0x3a3060];
const DAWN = [0x3a64b8, 0x9ab0e0, 0xffc0a0, 0x5a6a9a];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
// a night set: deep cartoon-blue sky with stars, cool moonlight key, snowy ground
function nightStage(makeStage, { size = 10, stars = 900, ground = true } = {}) {
  const scene = makeStage({ shadowSize: size });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.85, 1.4);
  scene.children.forEach(c => { if (c.isHemisphereLight) { c.color.set(0xa8c0ff); c.groundColor.set(0x3a4a80); } if (c.isDirectionalLight && c !== scene.userData.key) c.color.set(0x9fc0ff); });
  scene.userData.key.color.set(0xdfe8ff); scene.userData.key.intensity = 2.0;
  scene.userData.sky.add(starField(stars, 70, 3));
  scene.environmentIntensity = 0.6;
  if (ground) { const sw = snowWorld(300, 4); sw.traverse(o => { if (o.isMesh) o.material.color.set(0x9db0dc); }); scene.add(sw); }
  return scene;
}
function popIn(o, t, a, b = a + 0.3, s = 1) { o.scale.setScalar(0.001 + s * easeOut(range(t, a, b))); }
function face(o, c) { o.lookAt(c.position); }
function transparentCard(cd) { cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; }); return cd; }
function sizeArrow(w, text, hh = 0.9) {
  return transparentCard(card(w, hh, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = H * 0.06;
    const y = H * 0.72; g.beginPath(); g.moveTo(H * 0.2, y); g.lineTo(W - H * 0.2, y); g.stroke();
    for (const [x, d] of [[H * 0.1, 1], [W - H * 0.1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * H * 0.3, y - H * 0.16); g.lineTo(x + d * H * 0.3, y + H * 0.16); g.closePath(); g.fill(); }
    g.fillStyle = '#ffd34a'; g.textAlign = 'center'; g.font = `700 ${H * 0.5}px Cap, sans-serif`; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.06; g.strokeText(text, W / 2, H * 0.48); g.fillText(text, W / 2, H * 0.48);
  }, { px: 1024, emissive: true }));
}
function qmark(s = 1) { return transparentCard(card(0.6 * s, 0.8 * s, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#ffd34a'; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.06; g.textAlign = 'center'; g.font = `700 ${H * 0.9}px Cap, sans-serif`; g.strokeText('?', W / 2, H * 0.85); g.fillText('?', W / 2, H * 0.85); }, { px: 256, emissive: true })); }
function ghostify(w, col = 0xbfd8ff, op = 0.35) { w.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, toneMapped: false }); o.castShadow = false; } }); return w; }
function setOpacity(w, op) { w.traverse(o => { if (o.isMesh) o.material.opacity = op; }); w.visible = op > 0.005; }
// howl envelope: 0 -> 1 between a and a+0.35, hold, release at b
function howlK(t, a, b = 99) { return easeOut(range(t, a, a + 0.35)) * (1 - easeInOut(range(t, b, b + 0.4))); }
function forest(n, R0, R1, seed = 3, skip = null, cx = 0, cz = 0) {
  const g = new THREE.Group(); const r = rng(seed);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = R0 + r() * (R1 - R0); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (skip && skip(x, z)) continue; if (Math.abs(x - cx) < 4 && z > 2) continue; const p = pine(2.5 + r() * 2.5, true); p.position.set(x, 0, z); p.rotation.y = r() * 6; g.add(p); }
  return g;
}

// ---------- our own characters ----------
function kid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function mia() { return makeHuman('plain', { cloth: 0xd8262a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function sci() { return makeHuman('plain', { cloth: 0xf2f2f2, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0x2f6bd0, skin: 0xe8b090 }); }
function pal() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x1a1210, beard: false, shoes: true, longHair: true, skin: 0x8a5a3c }); }
function villager() { return makeHuman('plain', { cloth: 0x7a5a3a, hair: 0x5a4030, beard: 0x5a4030, fullBeard: true, shoes: true, skin: 0xe0a882 }); }
function villager2() { return makeHuman('plain', { cloth: 0x3a6a4a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skirt: 0x5a3a2a, skin: 0xd09a78 }); }
const GREY = { fur: 0x8a8f99, back: 0x5a5f6a, belly: 0xe9e4da };
const DARKW = { fur: 0x55565e, back: 0x34353c, belly: 0xb8b4ac, seed: 3 };
const PALE = { fur: 0xc8c6c0, back: 0x9a9894, belly: 0xf6f2ea, seed: 5 };
const BROWN = { fur: 0x9a7a5a, back: 0x6a5038, belly: 0xe6d6c0, seed: 7 };

// ============ SHOT 1: Werwulf opened on Christmas Day to $20 million ============
function shotCinema({ makeStage }) {
  const scene = makeStage({ shadowSize: 9 });
  sky(scene, 0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa);
  const cn = cinema('NOW SHOWING'); cn.position.set(0, 0, -1); scene.add(cn);
  const fall = snowfall(500, [18, 9, 10], 6, 0.06); fall.position.set(0, 0, 2); scene.add(fall);
  const ppl = [[kid, -2.4, 2.2, 0.8], [mia, -1.2, 2.8, 1], [pal, 1.4, 2.6, 1], [sci, 2.6, 2.0, 1]].map(([f, x, z, s]) => { const h = f(); h.root.position.set(x, 0, z); h.root.scale.setScalar(s); scene.add(h.root); return h; });
  const pc = [popcorn(1.4), popcorn(1.4)]; ppl[0].root.add(pc[0]); pc[0].position.set(0.2, 0.62, 0.22); ppl[2].root.add(pc[1]); pc[1].position.set(0.25, 0.85, 0.22);
  const cal = label('DEC 25', 1.7, 0.75, '#d8262a', '#ffffff'); scene.add(cal);
  const money = label('$20 MILLION', 3.4, 0.95, '#ffd34a', '#1a1a1a'); scene.add(money);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 9, [-3, 6, 5]);
      fall.update(t);
      ppl.forEach((h, i) => { h.root.rotation.y = i < 2 ? 2.8 + i * 0.2 : -2.8 - (i - 2) * 0.2; });
      holdPose(ppl[0], t); standPose(ppl[1], t);
      holdPose(ppl[2], t); cheerPose(ppl[3], t, easeOut(range(t, 4.0, 4.4)) * 0.8, 1);
      cal.position.set(-3.6, 5.6, 0.8); popIn(cal, t, 2.4, 2.7);
      money.position.set(3.2, 6.0, 0.8); popIn(money, t, 4.0, 4.3); money.rotation.z = -0.04;
      const k = easeInOut(range(t, 0, 5.7));
      place(c, [lerp(1.5, 0.3, k), lerp(2.2, 2.6, k), lerp(15.5, 12.5, k)], [0, lerp(3.2, 3.6, k), 0]);
      face(cal, c); face(money, c);
      return { dof: { focus: 12, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 2: in stories, wolves howl at the full moon ============
function shotLegend({ makeStage }) {
  const scene = nightStage(makeStage, { size: 6 });
  const rk = rock(3.2, 1.6, 2.4, 0x4a5068, 3); scene.add(rk);
  const w = wolf(GREY); w.position.set(-0.3, rk.top, 0); w.rotation.y = 0.35; scene.add(w);
  const mn = moon(9); mn.position.set(10, 9, -45); scene.add(mn);
  const halo = glowSprite(0xfff0c0, 34); halo.material.opacity = 0.45; halo.position.copy(mn.position); scene.add(halo);
  scene.add(forest(30, 14, 40, 5));
  const rings = soundRings(5, 0xfff2c8); scene.add(rings);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, 0), 6, [3, 4, -5]);
      const hk = howlK(t, 0.5);
      w.howl(hk, t); w.updateMatrixWorld(true);
      rings.update(t - 0.7, w.muzzle(), V(0.4, 1, -0.6), { speed: 2.2, grow: 0.7, life: 1.8, on: 1, opacity: 0.6 });
      const k = easeInOut(range(t, 0, 2.65));
      place(c, [lerp(-3.5, -4.5, k), lerp(1.0, 0.8, k), lerp(8.5, 10, k)], [lerp(0.5, 1.5, k), lerp(2.6, 3.4, k), 0]);
      return { dof: { focus: 9, aperture: 0, maxblur: 0 }, bloom: 0.8, exposure: 1.05 };
    },
  };
}

// ============ SHOT 3: but do real wolves? ============
function shotQuestion({ makeStage }) {
  const scene = nightStage(makeStage, { size: 3 });
  const w = wolf(GREY); w.rotation.y = -Math.PI / 2 + 0.5; scene.add(w);
  const q = qmark(1); scene.add(q);
  const mn = moon(5); mn.position.set(-14, 10, -40); scene.add(mn);
  scene.add(forest(24, 10, 30, 8));
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-2, 5, 4]);
      w.howl(0); w.look(0, 0.35 * easeInOut(range(t, 0.15, 0.6)));
      q.position.set(0.65, 1.75, 0.3); popIn(q, t, 0.5, 0.8);
      const k = easeInOut(range(t, 0, 1.4));
      place(c, [lerp(0.8, 0.6, k), 1.25, lerp(3.6, 3.1, k)], [0.15, 1.05, 0]);
      face(q, c);
      return { dof: { focus: 3.2, aperture: 0.002, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 4: no. scientists found no link between howling and the moon ============
function phaseIcon(g, x, y, r, ph) {
  g.fillStyle = '#2a3150'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#fff2c8';
  if (ph === 1) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  else if (ph === 0.5) { g.fillRect(x, y - r, r, 2 * r); }
  else if (ph === 0.25) { g.beginPath(); g.ellipse(x + r * 0.55, y, r * 0.5, r, 0, 0, 7); g.fill(); }
  g.restore(); g.strokeStyle = '#1a1a1a'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
}
function shotNoLink({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  const chart = card(5.2, 3.2, (g, W, H, k = 1) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${H * 0.09}px Cap, sans-serif`; g.fillText('HOWLS PER NIGHT', W / 2, H * 0.12);
    const phases = [0, 0.25, 0.5, 1];
    phases.forEach((p, i) => {
      const x = W * (0.2 + i * 0.2), bw = W * 0.12, bh = H * 0.5 * k * (0.96 + 0.04 * Math.sin(i * 2.1));
      g.fillStyle = '#2f7fd0'; g.fillRect(x - bw / 2, H * 0.74 - bh, bw, bh);
      phaseIcon(g, x, H * 0.86, H * 0.065, p);
    });
    g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.012; g.beginPath(); g.moveTo(W * 0.08, H * 0.74); g.lineTo(W * 0.92, H * 0.74); g.stroke();
  }, { px: 1024, emissive: true, frame: '#2a2d33' });
  chart.position.set(-0.9, 2.6, -0.6); scene.add(chart); chart.face.position.z = 0.03; chart.face.material.polygonOffset = true; chart.face.material.polygonOffsetFactor = -2;
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: 0x2a2d33 })); legs.position.set(-0.9, 0.5, -0.65); scene.add(legs);
  const p = sci(); p.root.position.set(2.5, 0, 0.6); scene.add(p.root);
  const stamp = label('NO LINK', 2.8, 0.9, '#d8262a', '#ffffff'); scene.add(stamp);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, 0), 6, [-3, 6, 5]);
      chart.tex.redraw(easeOut(range(t, 0.1, 1.2)));
      p.root.rotation.y = -0.7; pointPose(p, t, 'r', { neck: [0, 0, 0] });
      stamp.position.set(-0.9, 2.65, -0.2); stamp.rotation.z = -0.12;
      popIn(stamp, t, 1.8, 2.05, 1.0);
      const k = easeInOut(range(t, 0, 4.0));
      place(c, [lerp(0.8, 0.4, k), lerp(2.3, 2.4, k), lerp(9.5, 8.6, k)], [0.3, 2.25, 0]);
      return { dof: { focus: 8.8, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 5: full moon or new moon, they howl the same ============
function shotPhases({ makeStage }) {
  const scene = nightStage(makeStage, { size: 9 });
  const L = [], R = [];
  const rkL = rock(2.4, 1.0, 2, 0x4a5068, 2); rkL.position.set(-3.2, 0, 0); scene.add(rkL);
  const rkR = rock(2.4, 1.0, 2, 0x4a5068, 6); rkR.position.set(3.2, 0, 0); scene.add(rkR);
  const wL = wolf(GREY); wL.position.set(-3.4, rkL.top, 0); wL.rotation.y = -0.3; scene.add(wL);
  const wR = wolf(PALE); wR.position.set(3.0, rkR.top, 0); wR.rotation.y = -0.3; scene.add(wR);
  const mF = moon(1.3, 1); mF.position.set(-3.2, 6.2, -3); scene.add(mF);
  const gF = glowSprite(0xfff0c0, 6); gF.material.opacity = 0.4; gF.position.copy(mF.position); scene.add(gF);
  const mN = moon(1.3, 0); mN.position.set(3.2, 6.2, -3); scene.add(mN);
  const lF = label('FULL MOON', 2.4, 0.55, '#ffd34a', '#1a1a1a'); scene.add(lF);
  const lN = label('NEW MOON', 2.4, 0.55, '#ffffff', '#1a1a1a'); scene.add(lN);
  const rL = soundRings(5, 0xfff2c8), rR = soundRings(5, 0xfff2c8); scene.add(rL, rR);
  scene.add(forest(30, 16, 40, 11));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 9, [-2, 6, 5]);
      const hk = howlK(t, 0.6);
      wL.howl(hk, t); wR.howl(hk, t + 0.5); scene.updateMatrixWorld(true);
      rL.update(t - 0.8, wL.muzzle(), V(0.3, 1, 0.2), { speed: 1.6, grow: 0.6, life: 1.6, opacity: 0.6 });
      rR.update(t - 0.8, wR.muzzle(), V(0.3, 1, 0.2), { speed: 1.6, grow: 0.6, life: 1.6, opacity: 0.6 });
      lF.position.set(-3.2, 4.4, -2.6); lN.position.set(3.2, 4.4, -2.6); popIn(lF, t, 0.05, 0.3); popIn(lN, t, 1.05, 1.3);
      const k = easeInOut(range(t, 0, 2.83));
      place(c, [0, lerp(2.4, 2.6, k), lerp(12, 11, k)], [0, 2.9, 0]);
      face(lF, c); face(lN, c);
      return { dof: { focus: 14, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 6: so why point their noses at the sky? ============
function shotNose({ makeStage }) {
  const scene = nightStage(makeStage, { size: 3 });
  const w = wolf(GREY); w.rotation.y = -0.45; scene.add(w);
  const q = qmark(0.8); scene.add(q);
  scene.add(forest(24, 9, 30, 13));
  const mn = moon(4); mn.position.set(14, 14, -36); scene.add(mn);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-2, 5, 5]);
      const k = easeInOut(range(t, 0.4, 1.5));
      w.howl(k * 0.95, t); w.jaw.rotation.z = -0.05; // nose up, mouth still closed
      q.position.set(0.9, 2.0, 0.2); popIn(q, t, 1.4, 1.7);
      place(c, [lerp(0.2, 0.0, k), lerp(0.9, 0.75, k), 3.3], [0.45, lerp(1.05, 1.3, k), 0]);
      face(q, c);
      return { dof: { focus: 3.3, aperture: 0.002, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 7: because a howl aimed up carries farther ============
function shotCarry({ makeStage }) {
  const scene = nightStage(makeStage, { size: 7 });
  const rk = rock(2.6, 1.3, 2.2, 0x4a5068, 4); scene.add(rk);
  const w = wolf(GREY); w.position.set(0, rk.top, 0); w.rotation.y = -0.4; scene.add(w);
  scene.add(forest(60, 6, 40, 17, (x, z) => z > 0 && x > -2));
  const rings = soundRings(7, 0xffe08a, { tube: 0.05 }); scene.add(rings);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 7, [-2, 6, 5]);
      w.howl(howlK(t, 0.0), t); w.updateMatrixWorld(true);
      rings.update(t + 0.6, w.muzzle(), V(0.25, 1, 0.15), { speed: 2.6, grow: 1.1, life: 2.0, opacity: 0.7 });
      const k = easeInOut(range(t, 0, 2.54));
      place(c, [lerp(3.0, 6.5, k), lerp(1.8, 3.5, k), lerp(5.0, 10.5, k)], [0, lerp(2.2, 3.6, k), 0]);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOTS 8-9: ~10 km through a forest / 16 km across open tundra ============
function rangeShot(makeStage, { trees, reach, text }) {
  const scene = nightStage(makeStage, { size: 30 });
  if (trees) scene.add(forest(420, 2.5, 60, 21, (x, z) => Math.hypot(x + 18, z) < 2.5));
  const rk = rock(2, 1.0, 1.8, 0x4a5068, 5); rk.position.set(-18, 0, 0); scene.add(rk);
  const w = wolf(GREY); w.scale.setScalar(1.6); w.position.set(-18, rk.top, 0); w.rotation.y = 0.2; scene.add(w);
  // a flat ring of sound spreading over the land
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
  wave.rotation.x = -Math.PI / 2; wave.position.set(-18, 0.6, 0); scene.add(wave);
  const wave2 = wave.clone(); wave2.material = wave.material.clone(); scene.add(wave2);
  const arr = sizeArrow(reach, text, 4.5); scene.add(arr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 32, [-2, 6, 5], 200);
      w.howl(howlK(t, 0.0), t);
      const r1 = 1 + reach * easeOut(range(t, 0.1, 1.9));
      wave.scale.set(r1, r1, 1); wave.material.opacity = 0.85 * (1 - 0.5 * range(t, 1.6, 2.0));
      const r2 = 1 + reach * 0.6 * easeOut(range(t, 0.6, 2.0)); wave2.scale.set(r2, r2, 1); wave2.material.opacity = 0.5;
      const ak = 0.001 + easeOut(range(t, 0.1, 1.9)); arr.scale.set(ak, 1, 1); arr.position.set(-18 + reach * ak / 2, 3.5, 3);
      const k = easeInOut(range(t, 0, 2.3));
      place(c, [lerp(-4, -2, k), lerp(30, 32, k), lerp(44, 42, k)], [lerp(-4, -2, k), 0, 0]);
      arr.quaternion.copy(c.quaternion);
      return { dof: { focus: 50, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}
function shotForest({ makeStage }) { return rangeShot(makeStage, { trees: true, reach: 22, text: '≈ 10 KM' }); }
function shotTundra({ makeStage }) { return rangeShot(makeStage, { trees: false, reach: 35, text: '16 KM' }); }

// ============ SHOT 10: wolves are howling at each other ============
function twoHills(scene) {
  const a = rock(3, 1.5, 2.4, 0x4a5068, 7); a.position.set(-5, 0, 0); scene.add(a);
  const b = rock(3, 1.3, 2.4, 0x4a5068, 9); b.position.set(5, 0, -1); scene.add(b);
  return [a, b];
}
function shotEachOther({ makeStage }) {
  const scene = nightStage(makeStage, { size: 9 });
  const [a, b] = twoHills(scene);
  const w1 = wolf(GREY); w1.position.set(-5.2, a.top, 0); w1.rotation.y = -0.1; scene.add(w1);
  const w2 = wolf(DARKW); w2.position.set(5.2, b.top, -1); w2.rotation.y = Math.PI + 0.1; scene.add(w2);
  const r1 = soundRings(5, 0xffe08a), r2 = soundRings(5, 0x9fe0ff); scene.add(r1, r2);
  scene.add(forest(40, 14, 40, 23));
  const mn = moon(3); mn.position.set(0, 16, -40); scene.add(mn);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 9, [-2, 6, 5]);
      w1.howl(howlK(t, 0.0, 1.0), t); w2.howl(howlK(t, 0.9), t); scene.updateMatrixWorld(true);
      r1.update(t + 0.5, w1.muzzle(), V(1, 0.25, -0.05), { speed: 4.5, grow: 0.5, life: 2.0, on: 1 - range(t, 1.2, 1.5), opacity: 0.7 });
      r2.update(t - 1.0, w2.muzzle(), V(-1, 0.25, 0.05), { speed: 4.5, grow: 0.5, life: 2.0, opacity: 0.7 });
      const k = easeInOut(range(t, 0, 2.06));
      place(c, [lerp(-1, 1, k), lerp(2.8, 3.0, k), lerp(16, 15, k)], [0, 2.4, 0]);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 11: where are you? I'm here. this land is ours. ============
function shotTalk({ makeStage }) {
  const scene = nightStage(makeStage, { size: 9 });
  const [a, b] = twoHills(scene);
  const w1 = wolf(GREY); w1.position.set(-5.2, a.top, 0); w1.rotation.y = -0.1; scene.add(w1);
  const w2 = wolf(DARKW); w2.position.set(5.2, b.top, -1); w2.rotation.y = Math.PI + 0.1; scene.add(w2);
  const pack = [PALE, BROWN].map((o, i) => { const w = wolf(o); w.position.set(6.6 + i * 0.9, 0, 0.6 + i * 0.9); w.rotation.y = Math.PI + 0.3; scene.add(w); return w; });
  const b1 = bubble('WHERE ARE YOU?', 2.8, 0.8, { tail: 'left' }); scene.add(b1);
  const b2 = bubble("I'M HERE!", 2.2, 0.8, { tail: 'right' }); scene.add(b2);
  const b3 = bubble('THIS LAND IS OURS!', 3.4, 0.8, { tail: 'right', bg: '#ffd34a' }); scene.add(b3);
  scene.add(forest(40, 14, 40, 23));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 9, [-2, 6, 5]);
      w1.howl(howlK(t, 0.0, 1.1), t); w2.howl(howlK(t, 1.25, 2.0), t);
      pack.forEach((w, i) => w.howl(howlK(t, 2.15 + i * 0.1), t + i));
      w2.howl(Math.max(howlK(t, 1.25, 2.0), howlK(t, 2.15)), t);
      b1.position.set(-4.0, 3.6, 0.2); popIn(b1, t, 0.05, 0.3); b1.visible = t < 1.25;
      b2.position.set(4.2, 3.4, -0.6); popIn(b2, t, 1.28, 1.55); b2.visible = t > 1.2 && t < 2.15;
      b3.position.set(4.6, 3.6, -0.4); popIn(b3, t, 2.15, 2.45);
      const k = easeInOut(range(t, 0, 3.75));
      place(c, [lerp(-2.5, 1.5, k), lerp(2.4, 2.6, k), lerp(13, 12.5, k)], [lerp(-1, 1.2, k), 2.3, 0]);
      [b1, b2, b3].forEach(x => face(x, c));
      return { dof: { focus: 12, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 12: a lost wolf howls, and its family answers ============
function shotLost({ makeStage }) {
  const scene = nightStage(makeStage, { size: 12 });
  scene.add(forest(120, 3, 40, 29, (x, z) => (z > -3 && x > -11 && x < 11)));
  const lone = wolf(PALE); lone.position.set(-6, 0, 0); lone.rotation.y = 0.0; scene.add(lone);
  const fam = [GREY, DARKW, BROWN].map((o, i) => { const w = wolf(o); w.position.set(5.5 + (i % 2) * 0.9, 0, -0.9 + i * 0.9); w.rotation.y = Math.PI - 0.2 + i * 0.1; scene.add(w); return w; });
  const pup = wolf({ ...PALE, s: 0.55, seed: 9 }); pup.position.set(5.2, 0, 1.3); pup.rotation.y = Math.PI - 0.3; scene.add(pup);
  const r1 = soundRings(5, 0xffe08a), r2 = soundRings(6, 0x9fe0ff); scene.add(r1, r2);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 12, [-2, 6, 5]);
      lone.howl(howlK(t, 0.1, 1.2), t);
      fam.forEach((w, i) => w.howl(howlK(t, 1.3 + i * 0.12), t + i)); pup.howl(howlK(t, 1.5), t * 1.4);
      scene.updateMatrixWorld(true);
      r1.update(t - 0.2, lone.muzzle(), V(1, 0.4, 0), { speed: 5, grow: 0.5, life: 1.6, on: 1 - range(t, 1.4, 1.7), opacity: 0.7 });
      r2.update(t - 1.5, fam[0].muzzle(), V(-1, 0.4, 0), { speed: 5, grow: 0.5, life: 1.6, opacity: 0.7 });
      const k = easeInOut(range(t, 0.6, 2.2));
      place(c, [lerp(-5, 3.5, k), lerp(1.6, 1.8, k), lerp(6.5, 7.5, k)], [lerp(-6, 5, k), 1.0, 0]);
      return { dof: { focus: 7, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 13: every wolf has its own voice, so packmates know who's calling ============
function shotVoices({ makeStage }) {
  const scene = nightStage(makeStage, { size: 6 });
  sky(scene, 0x24409a, 0x4a6ac0, 0x8aa4e0, 0x2a3a6a);
  const cols = ['#ffd34a', '#7de0ff', '#ff8a7a'];
  const ws = [GREY, DARKW, PALE].map((o, i) => { const w = wolf(o); w.position.set(-2.4 + i * 2.4, 0, -0.6); w.rotation.y = -Math.PI / 2 + 0.25 * (1 - i); scene.add(w); return w; });
  const vp = ws.map((w, i) => { const v = voicePrint(i * 7 + 2, cols[i], 1.7, 0.7); scene.add(v); return v; });
  const pup = wolf({ ...BROWN, s: 0.55, seed: 11 }); pup.position.set(0.6, 0, 1.6); pup.rotation.y = -Math.PI / 2; scene.add(pup);
  const tick = label('MUM!', 1.2, 0.5, '#ffffff', '#1a1a1a'); scene.add(tick);
  scene.add(forest(30, 9, 30, 31));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 6, [-2, 6, 5]);
      ws.forEach((w, i) => { w.howl(howlK(t, 0.1 + i * 0.45, 0.9 + i * 0.45 + (i === 1 ? 2 : 0)), t + i); });
      vp.forEach((v, i) => { v.position.set(-2.4 + i * 2.4 + 0.4, 2.35, -0.6); popIn(v, t, 0.15 + i * 0.45, 0.4 + i * 0.45); });
      // the pup turns to the middle wolf when it calls
      pup.look(lerp(-0.6, 0.0, easeInOut(range(t, 1.9, 2.3))), 0); pup.wag(t, range(t, 2.0, 2.4));
      tick.position.set(0.6, 1.25, 1.6); popIn(tick, t, 2.4, 2.7);
      const k = easeInOut(range(t, 0, 3.29));
      place(c, [lerp(0.6, 0.2, k), lerp(1.9, 2.0, k), lerp(8.5, 7.6, k)], [0.1, 1.45, 0]);
      vp.forEach(v => face(v, c)); face(tick, c);
      return { dof: { focus: 7.5, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 14: when a pack howls together, 2 wolves can sound like 4 or more ============
function shotBluff({ makeStage }) {
  const scene = nightStage(makeStage, { size: 8 });
  const rk = rock(5, 1.2, 3, 0x4a5068, 12); scene.add(rk);
  const real = [GREY, DARKW].map((o, i) => { const w = wolf(o); w.position.set(-0.6 + i * 1.2, rk.top, 0.3 - i * 0.2); w.rotation.y = -Math.PI / 2 + 0.6 - i * 1.2; scene.add(w); return w; });
  const ghostPos = [[-2.2, -0.6, 0.9], [2.1, -0.7, -0.9], [-1.4, -1.6, 0.4], [1.3, -1.7, -0.5], [0, -2.4, 0]];
  const ghosts = ghostPos.map(([x, z, ry], i) => { const w = ghostify(wolf({ seed: 20 + i })); w.position.set(x, rk.top - 0.05, z); w.rotation.y = -Math.PI / 2 + ry; scene.add(w); return w; });
  const two = label('REAL: 2', 1.8, 0.6, '#ffffff', '#1a1a1a'); scene.add(two);
  const four = label('SOUNDS LIKE: 4+', 3.0, 0.6, '#ffd34a', '#1a1a1a'); scene.add(four);
  const rings = real.map(() => soundRings(5, 0xffe08a)); rings.forEach(r => scene.add(r));
  const mn = moon(4); mn.position.set(-12, 15, -40); scene.add(mn);
  scene.add(forest(40, 12, 40, 33));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 8, [-2, 6, 5]);
      real.forEach((w, i) => w.howl(howlK(t, 0.5 + i * 0.15), t * (1 + i * 0.3)));
      ghosts.forEach((w, i) => { const o = 0.32 * easeInOut(range(t, 1.9 + i * 0.25, 2.4 + i * 0.25)); setOpacity(w, o); w.howl(1, t * (1.1 + i * 0.13) + i); });
      scene.updateMatrixWorld(true);
      rings.forEach((r, i) => r.update(t - 0.7 - i * 0.2, real[i].muzzle(), V(0.2 * (i ? 1 : -1), 1, 0.4), { speed: 1.8, grow: 0.8, life: 1.6, opacity: 0.6 }));
      two.position.set(-2.8, 3.3, 0.5); popIn(two, t, 1.75, 2.0);
      four.position.set(2.6, 3.3, 0.5); popIn(four, t, 2.6, 2.9);
      const k = easeInOut(range(t, 0, 4.03));
      place(c, [lerp(0, 0.5, k), lerp(2.2, 2.6, k), lerp(9.0, 10.5, k)], [0, lerp(2.0, 2.1, k), 0]);
      face(two, c); face(four, c);
      return { dof: { focus: 9.5, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 15: a bluff that keeps rivals away ============
function shotRival({ makeStage }) {
  const scene = nightStage(makeStage, { size: 10 });
  const rk = rock(5, 1.2, 3, 0x4a5068, 12); rk.position.set(0, 0, -14); scene.add(rk);
  const pack = [];
  [[-0.6, 0], [0.6, -0.2]].forEach(([x, z], i) => { const w = wolf(i ? DARKW : GREY); w.position.set(x, rk.top, -14 + z); w.rotation.y = -Math.PI / 2 + (i ? -0.4 : 0.4); scene.add(w); pack.push(w); });
  [[-2.2, 0.4], [2.1, -0.5], [-1.3, -0.8], [1.3, -1.0]].forEach(([x, z], i) => { const w = ghostify(wolf({ seed: 30 + i })); w.position.set(x, rk.top - 0.05, -14 + z); w.rotation.y = -Math.PI / 2; setOpacity(w, 0.3); scene.add(w); pack.push(w); });
  const rival = wolf(BROWN); rival.position.set(1.2, 0, 2); scene.add(rival);
  const rings = soundRings(6, 0xffe08a); scene.add(rings);
  scene.add(forest(50, 18, 45, 37));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, -5), 14, [-2, 6, 5]);
      pack.forEach((w, i) => w.howl(1, t * (1 + i * 0.1) + i));
      // rival listens (facing the pack), then turns and trots away to the right
      const turn = easeInOut(range(t, 0.7, 1.3));
      rival.rotation.y = lerp(Math.PI / 2, -0.3, turn);
      const go = Math.max(0, t - 1.1);
      rival.position.set(1.2 + go * 1.6, 0, 2 + go * 0.5);
      rival.walk(t, range(t, 1.0, 1.3)); rival.tailG.rotation.z = -0.5 * turn;
      rival.look(0, 0);
      scene.updateMatrixWorld(true);
      rings.update(t + 1, pack[0].muzzle(), V(0.1, 0.25, 1), { speed: 7, grow: 0.9, life: 2.2, opacity: 0.55 });
      const k = easeInOut(range(t, 0, 2.11));
      place(c, [lerp(-1.5, -0.5, k), 1.4, lerp(6.5, 7.5, k)], [lerp(0.6, 1.6, k), 1.2, lerp(-4, -2, k)]);
      return { dof: { focus: 6, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 16: so where did the moon idea come from? ============
function shotVillage({ makeStage }) {
  const scene = nightStage(makeStage, { size: 8 });
  const h = house(3.4, 3, 2.4, 0x9a6a4a, 2); h.position.set(-2.2, 0, -1.2); scene.add(h);
  const v1 = villager(); v1.root.position.set(0.6, 0, 1.0); scene.add(v1.root);
  const v2 = villager2(); v2.root.position.set(1.6, 0, 0.7); scene.add(v2.root);
  const ln = lantern(); v1.root.add(ln); ln.position.set(0.32, 0.55, 0.2); ln.scale.setScalar(1.3);
  const lamp = new THREE.PointLight(0xffb050, 3, 6, 1.5); lamp.position.set(0.9, 1.0, 1.4); scene.add(lamp);
  const mn = moon(2.4); mn.position.set(4.5, 9.5, -14); scene.add(mn);
  const halo = glowSprite(0xfff0c0, 10); halo.material.opacity = 0.4; halo.position.copy(mn.position); scene.add(halo);
  const q = qmark(1.0); scene.add(q);
  scene.add(forest(40, 9, 35, 41));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 8, [3, 6, 5]);
      v1.root.rotation.y = 0.3; v2.root.rotation.y = -0.2;
      holdPose(v1, t, { neck: [-0.35 * easeInOut(range(t, 0.2, 0.8)), 0, 0], head: [-0.2, 0, 0] });
      standPose(v2, t, { neck: [-0.4 * easeInOut(range(t, 0.4, 1.0)), 0, 0], head: [-0.2, 0, 0], lSh: [-1.6 * easeOut(range(t, 0.9, 1.3)), 0, 0.5], lEl: [-0.1, 0, 0] });
      q.position.set(2.3, 3.0, 0.5); popIn(q, t, 1.0, 1.3);
      const k = easeInOut(range(t, 0, 2.15));
      place(c, [lerp(-0.5, 0.5, k), lerp(1.4, 1.3, k), lerp(7.5, 6.8, k)], [1.2, lerp(1.9, 2.6, k), 0]);
      face(q, c);
      return { dof: { focus: 7, aperture: 0, maxblur: 0 }, bloom: 0.75 };
    },
  };
}

// ============ SHOT 17: wolves howl most at dusk, night and dawn, just when people saw the moon ============
function shotCycle({ makeStage }) {
  const scene = nightStage(makeStage, { size: 12, stars: 700 });
  const stars = scene.userData.sky.children[0];
  const hill = rock(4, 2.2, 3, 0x4a5068, 14); hill.position.set(-5, 0, -4); scene.add(hill);
  const w = wolf(GREY); w.scale.setScalar(1.3); w.position.set(-5, hill.top, -4); w.rotation.y = -0.2; scene.add(w);
  const h = house(3.2, 3, 2.3, 0x9a6a4a, 3); h.position.set(4.6, 0, -1.5); scene.add(h);
  const v1 = villager2(); v1.root.position.set(3.6, 0, 0.8); scene.add(v1.root);
  const mn = moon(2.2); scene.add(mn);
  const halo = glowSprite(0xfff0c0, 9); halo.material.opacity = 0.4; scene.add(halo);
  const sunG = glowSprite(0xffa050, 6); sunG.material.opacity = 0.6; scene.add(sunG);
  const tags = [label('DUSK', 1.8, 0.6, '#ff9a4a', '#1a1a1a'), label('NIGHT', 1.8, 0.6, '#2f4fb0', '#ffffff'), label('DAWN', 1.8, 0.6, '#ffc0a0', '#1a1a1a')];
  tags.forEach(x => scene.add(x));
  const rings = soundRings(5, 0xffe08a); scene.add(rings);
  scene.add(forest(40, 12, 40, 43));
  const c = cam(34);
  const key = scene.userData.key;
  return {
    scene, camera: c,
    update(t) {
      // sky: dusk -> night -> dawn
      const a = range(t, 0.9, 1.6), b = range(t, 2.4, 3.2);
      if (t < 1.6) skyLerp(scene, DUSK, NIGHT, easeInOut(a)); else skyLerp(scene, NIGHT, DAWN, easeInOut(b));
      stars.material.opacity = 0.9 * (t < 1.6 ? easeInOut(a) : 1 - easeInOut(b));
      key.color.setHex(0xffc890).lerp(new THREE.Color(0xdfe8ff), easeInOut(a)).lerp(new THREE.Color(0xffd8c0), easeInOut(b));
      sunAt(scene, V(0, 1, 0), 12, [-2, 6, 5]);
      // moon arcs across the sky
      const mk = range(t, 0, 4.6);
      mn.position.set(lerp(-6, 8, mk), 7 + Math.sin(mk * Math.PI) * 4, -16); halo.position.copy(mn.position);
      sunG.position.set(t < 2.3 ? -14 : 14, lerp(1.0, -3, a) + (t < 2.3 ? 0 : lerp(-3, 1.0, b)), -30);
      w.howl(howlK(t, 0.2, 4.0), t); w.updateMatrixWorld(true);
      rings.update(t - 0.4, w.muzzle(), V(0.3, 1, 0.3), { speed: 1.8, grow: 0.7, life: 1.6, opacity: 0.55 });
      tags.forEach((x, i) => { x.position.set(-1.5, 4.8, -1); x.visible = (i === 0 && t < 1.78) || (i === 1 && t >= 1.78 && t < 2.45) || (i === 2 && t >= 2.45); popIn(x, t, [1.14, 1.78, 2.45][i], [1.14, 1.78, 2.45][i] + 0.25); });
      v1.root.rotation.y = -0.6;
      standPose(v1, t, { neck: [-0.5 * easeInOut(range(t, 2.8, 3.3)), 0, 0], head: [-0.25 * easeInOut(range(t, 2.8, 3.3)), 0, 0], rSh: [-1.7 * easeOut(range(t, 3.4, 3.8)), 0, -0.3], rEl: [-0.1, 0, 0] });
      const k = easeInOut(range(t, 0, 4.61));
      place(c, [lerp(0, 0.6, k), lerp(2.0, 2.3, k), lerp(15, 13.5, k)], [0, lerp(3.2, 3.8, k), -3]);
      tags.forEach(x => face(x, c));
      return { dof: { focus: 14, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 18: not singing to the moon. they're calling home. (+ end title) ============
function shotHome({ makeStage }) {
  const scene = nightStage(makeStage, { size: 10 });
  const rk = rock(3, 1.8, 2.4, 0x4a5068, 3); rk.position.set(-2.5, 0, -2); scene.add(rk);
  const w = wolf(GREY); w.position.set(-2.7, rk.top, -2); w.rotation.y = -0.6; scene.add(w);
  const mn = moon(7); mn.position.set(-8, 9.5, -48); scene.add(mn);
  const halo = glowSprite(0xfff0c0, 28); halo.material.opacity = 0.45; halo.position.copy(mn.position); scene.add(halo);
  // the family by a den below
  const den = rock(2.6, 1.1, 2, 0x3e4458, 18); den.position.set(3.4, 0, -0.6); scene.add(den);
  const denHole = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: 0x0a0e1a })); denHole.position.set(3.0, 0.4, 0.35); denHole.rotation.y = -0.3; scene.add(denHole);
  const fam = [DARKW, PALE].map((o, i) => { const f = wolf(o); f.position.set(1.6 + i * 1.0, 0, 0.4 + i * 0.4); f.rotation.y = Math.PI * 0.75 - i * 0.2; scene.add(f); return f; });
  const pups = [0, 1, 2].map(i => { const p = wolf({ ...[BROWN, GREY, PALE][i], s: 0.5, seed: 40 + i }); p.position.set(2.6 + i * 0.55, 0, 1.2 + (i % 2) * 0.3); p.rotation.y = Math.PI * 0.8; scene.add(p); return p; });
  const r1 = soundRings(5, 0xffe08a), r2 = soundRings(5, 0x9fe0ff); scene.add(r1, r2);
  scene.add(forest(50, 12, 40, 47, (x, z) => z > -4 || Math.abs(x + 2.5) < 4));
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 10, [-2, 6, 5]);
      w.howl(howlK(t, 0.1), t);
      // "not to the moon": the howl is aimed toward the family, then they answer
      fam.forEach((f, i) => f.howl(howlK(t, 1.6 + i * 0.15), t + i));
      pups.forEach((p, i) => { p.howl(howlK(t, 1.8 + i * 0.12), t * 1.5 + i); p.wag(t, 1); });
      scene.updateMatrixWorld(true);
      r1.update(t - 0.3, w.muzzle(), V(1, 0.15, 0.6), { speed: 3, grow: 0.5, life: 1.8, opacity: 0.65 });
      r2.update(t - 1.8, fam[0].muzzle(), V(-1, 0.6, -0.8), { speed: 2.5, grow: 0.5, life: 1.8, opacity: 0.6 });
      const k1 = easeInOut(range(t, 0, 1.4)), k2 = easeInOut(range(t, 1.3, 3.2)), k3 = easeInOut(range(t, 3.2, 7.6));
      const pos = [lerp(lerp(-5, -1, k1), 2, k2) + 1.5 * k3, lerp(lerp(1.2, 2.0, k1), 3.4, k2) + 1.2 * k3, lerp(lerp(4.5, 6, k1), 10, k2) + 3.0 * k3];
      const look = [lerp(-2.6, 0.5, k2), lerp(lerp(3.6, 3.0, k1), 1.2, k2) + 0.9 * k3, lerp(-2, -0.5, k2)];
      place(c, pos, look);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.75 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.70, build: shotCinema },
  { start: 5.70, end: 8.35, build: shotLegend },
  { start: 8.35, end: 9.72, build: shotQuestion },
  { start: 9.72, end: 13.73, build: shotNoLink },
  { start: 13.73, end: 16.56, build: shotPhases },
  { start: 16.56, end: 18.78, build: shotNose },
  { start: 18.78, end: 21.32, build: shotCarry },
  { start: 21.32, end: 23.32, build: shotForest },
  { start: 23.32, end: 25.62, build: shotTundra },
  { start: 25.62, end: 27.68, build: shotEachOther },
  { start: 27.68, end: 31.43, build: shotTalk },
  { start: 31.43, end: 34.17, build: shotLost },
  { start: 34.17, end: 37.46, build: shotVoices },
  { start: 37.46, end: 41.49, build: shotBluff },
  { start: 41.49, end: 43.60, build: shotRival },
  { start: 43.60, end: 45.75, build: shotVillage },
  { start: 45.75, end: 50.36, build: shotCycle },
  { start: 50.36, end: DURATION + 1, build: shotHome },
];
