import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, rippleOverlay, card, canvasTex, sandWorld, puffs, popcorn, grassWorld, bar, confetti, note, noteBlock, bundle, bundlePile, cinema, giraffe, mountain, cloud, scale, wallClock, NOTE_W, NOTE_H, NOTE_T } from './props.js';
import { rng } from './textures.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-19: "What Does Avengers: Doomsday's $75 Million Look Like?"
// Original characters, generic play-money notes and props only: no film imagery, characters or logos.
// ======================================================================
export const CAPTIONS = [
  [0.18, 'Avengers: Doomsday'],
  [1.70, 'made $75 million'],
  [3.97, 'in a single'],
  [4.93, 'night'],
  [5.52, 'So what does'],
  [6.28, 'that much money'],
  [7.19, 'look like?'],
  [7.84, 'On Thursday'],
  [8.83, 'the first shows'],
  [10.03, 'started at 4 p.m.'],
  [11.44, 'That set a new'],
  [12.33, 'record for previews'],
  [13.55, '$3 million more'],
  [14.71, 'than the old one'],
  [16.08, 'Let\'s pay it all'],
  [17.35, 'in $100 bills'],
  [18.47, 'That\'s 750,000 notes'],
  [21.56, 'Each one weighs'],
  [22.57, 'about a gram'],
  [23.46, 'so the pile'],
  [24.49, 'weighs ¾ of a tonne'],
  [26.23, 'A bill is only'],
  [27.57, '0.1 mm thin'],
  [28.75, 'But stacked up'],
  [30.01, 'the tower climbs'],
  [31.34, '82 metres'],
  [32.23, 'That\'s about 15 giraffes'],
  [33.96, 'standing on each'],
  [35.02, 'other\'s heads'],
  [35.97, 'Now pay in $1'],
  [37.04, 'bills instead'],
  [38.18, '75 million notes'],
  [40.28, '75 tonnes of paper'],
  [42.46, 'And the stack'],
  [43.30, 'would rise over'],
  [44.24, '8 kilometres'],
  [45.08, 'almost as high'],
  [46.06, 'as Mount Everest'],
  [47.23, 'One night at the movies'],
  [48.81, 'One mountain of money', 50.75],
  [51.0, '$75M IN $1 BILLS ≈ 8 KM TALL', 56.5],
];
export const DURATION = 56.5;
export const FADES = [[15.86, 16.02, 16.1, 16.3]];

const VERT = () => window.VERT;
// place, but in the vertical cut pull the camera back along its line of sight by vmul
function placeV(c, pos, look, vmul = 1, roll = 0) {
  if (VERT() && vmul !== 1) pos = look.map((l, i) => l + (pos[i] - l) * vmul);
  place(c, pos, look, roll);
}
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
// walk / run cycle; ph advances with distance
function walkPose(h, ph, amp = 0.5, extra = {}) {
  const s = Math.sin(ph), c2 = Math.abs(Math.cos(ph));
  h.setPose({
    lHip: [-s * amp, 0, 0.05], rHip: [s * amp, 0, -0.05],
    lKn: [Math.max(0, s) * amp * 1.4 + 0.1, 0, 0], rKn: [Math.max(0, -s) * amp * 1.4 + 0.1, 0, 0],
    lSh: [s * amp * 0.9, 0, 0.12], rSh: [-s * amp * 0.9, 0, -0.12], lEl: [-0.4 - amp * 0.6, 0, 0], rEl: [-0.4 - amp * 0.6, 0, 0],
    spine: [0.05 + amp * 0.15, 0, 0], drop: -0.02 - 0.03 * c2 * amp, ...extra,
  });
}

// sun that follows a centre (shadow camera sized to the subject)
function sunAt(scene, c, size = 8, dir = [-3, 6, 4]) {
  const k = scene.userData.key, d = V(...dir).normalize().multiplyScalar(60);
  k.position.copy(c).add(d); k.target.position.copy(c); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
  k.shadow.normalBias = 0.02 * size / 3;
}
function beach(makeStage, opts = {}) {
  const scene = makeStage({ shadowSize: 8 });
  scene.add(sandWorld(420, opts));
  return scene;
}
function bigCam(fov = 34) { const c = cam(fov); c.far = 900; c.near = 0.05; return c; }
function signCard(text, w = 1.6, h = 0.55, bg = '#f4ead2', fg = '#2a2018', font = 92) {
  return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.font = `700 ${font}px Cap, sans-serif`; g.fillText(text, W / 2, H * 0.66); }, { frame: 'wood', px: 768 });
}
function post(h = 1.6) { const M = materials(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), M.woodDark); m.position.y = h / 2; m.castShadow = true; return m; }


// ---------- our own cartoon viewers ----------
function mia() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function sam() { return makeHuman('plain', { cloth: 0xe0632a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function prof() { return makeHuman('plain', { cloth: 0x3a8a5a, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0xffffff, skin: 0xe8b090 }); }
function holdTub(h, tub, side = 'l', t = 0) {
  h.root.updateMatrixWorld(true);
  const sx = side === 'l' ? 0.16 : -0.16;
  ikArm(h, side, h.root.localToWorld(V(sx, 1.0, 0.26)), h.root.localToWorld(V(sx * 5, 0.9, -0.4)), V(0, 1, 0));
  h.root.updateMatrixWorld(true);
  tub.position.copy(h.root.localToWorld(V(sx * 0.8, 0.86, 0.3)));
  tub.rotation.y = h.root.rotation.y;
}
function warmSky(scene, k = 1) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x2b78d6).lerp(new THREE.Color(0x3a6fc8), k); u.mid.value.set(0x5b9fea).lerp(new THREE.Color(0x8fb4e0), k);
  u.horizon.value.set(0x92c3f2).lerp(new THREE.Color(0xf6d6a0), k); u.floorC.value.set(0xa9cdf1).lerp(new THREE.Color(0xf0d4a0), k);
}
const WORMC = new THREE.Color(0xd9707a), WORMB = new THREE.Color(0xc2505c), DRYC = new THREE.Color(0x7a5a48), DRYB = new THREE.Color(0x5a3e30);

// ============ SHOT 1: hook. A drive-in screen in the desert ============

// ---------- helpers for today ----------
function plaza(makeStage, shadowSize = 8) {
  const scene = makeStage({ shadowSize });
  const tex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#c9c2b4'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(90,80,70,0.35)'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo(i * W / 8, H); c.stroke(); c.beginPath(); c.moveTo(0, i * H / 8); c.lineTo(W, i * H / 8); c.stroke(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(240, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  return scene;
}
function duskSky(scene, k = 1) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x2b78d6).lerp(new THREE.Color(0x1d2a6a), k); u.mid.value.set(0x5b9fea).lerp(new THREE.Color(0x6a4a9a), k);
  u.horizon.value.set(0x92c3f2).lerp(new THREE.Color(0xff9a5a), k); u.floorC.value.set(0xa9cdf1).lerp(new THREE.Color(0xd08a6a), k);
}
function popLabel(text, w, h, bg, fg, font, frame = true) { if (frame) return signCard(text, w, h, bg, fg, font); return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; let f = H * 0.62; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W * 0.9) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true }); }
function rainNotes(scene, n, area, seed, num = '100', s = 1) {
  const r = rng(seed); const N = [];
  for (let i = 0; i < n; i++) { const m = note(num, s); m.userData = { x: (r() - 0.5) * area[0], y: area[1] * (0.4 + r()), z: (r() - 0.5) * area[2], v: 0.5 + r() * 0.5, w: 1 + r() * 3, ph: r() * 7 }; scene.add(m); N.push(m); }
  return t => { for (const m of N) { const q = m.userData; const y = q.y - q.v * t; m.visible = y > 0.02; m.position.set(q.x + Math.sin(t * 1.3 + q.ph) * 0.3, Math.max(0.01, y), q.z + Math.cos(t * 1.1 + q.ph) * 0.2); m.rotation.set(Math.sin(t * q.w + q.ph) * 0.9, t * 0.8 + q.ph, Math.cos(t * q.w * 0.7) * 0.6); } };
}
function cheerPose(h, t, k) {
  const w = Math.sin(t * 10) * 0.15 * k;
  h.setPose({ ...STAND, lSh: [-2.6 * k, 0, 0.3 + w], rSh: [-2.6 * k, 0, -0.3 - w], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], chest: [idle(t), 0, 0], drop: -0.03 * Math.abs(Math.sin(t * 8)) * k });
}

// ============ SHOT 1: hook. Cinema premiere night, notes raining down ============
function shotHook({ makeStage }) {
  const scene = plaza(makeStage, 12); duskSky(scene, 0.55);
  const cin = cinema('PREMIERE TONIGHT'); cin.position.set(0, 0, -6); scene.add(cin);
  const a = mia(); a.root.position.set(-1.0, 0, 1.8); scene.add(a.root);
  const b = sam(); b.root.position.set(0.1, 0, 2.2); scene.add(b.root);
  const p = prof(); p.root.position.set(1.2, 0, 1.6); scene.add(p.root);
  const ta = popcorn(); scene.add(ta);
  const rain = rainNotes(scene, 70, [9, 7, 6], 4, '100', 2.2);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      rain(t + 1.5);
      const look = smooth(range(t, 1.0, 1.8));
      a.root.rotation.y = 0.3; b.root.rotation.y = -0.1; p.root.rotation.y = -0.4;
      standPose(a, t, { neck: [-0.6 * look, 0, 0] }); holdTub(a, ta, 'r', t); a.setMouth(0.5 * look); a.surprise(look);
      cheerPose(b, t, smooth(range(t, 1.6, 2.2))); b.setMouth(0.6 * look);
      standPose(p, t + 1, { neck: [-0.5 * look, 0, 0], lSh: [-1.2 * look, 0, 0.3], lEl: [-0.8 * look, 0, 0] }); p.setMouth(0.4 * look); p.surprise(look);
      sunAt(scene, V(0, 0, -2), 12);
      const k = easeInOut(range(t, 0, 5.52));
      placeV(c, [lerp(-2.2, 0.8, k), lerp(1.3, 1.6, k), lerp(9.5, 7.4, k)], [lerp(-0.2, 0.2, k), lerp(2.6, 2.0, k), -1], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0, 1.4, 2)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 2: so what does that much money look like? ============
function shotQuestion({ makeStage }) {
  const scene = plaza(makeStage, 4); duskSky(scene, 0.3);
  const p = prof(); scene.add(p.root);
  const n = note('100', 3); scene.add(n);
  const q = signCard('?', 0.9, 1.1, '#ffc83a', '#1a1a1a', 560); q.position.set(0.95, 2.1, -0.4); q.rotation.y = -0.3; scene.add(q);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      p.root.rotation.y = 0.35;
      const lift = easeOut(range(t, 0.1, 0.8));
      standPose(p, t, { rSh: [-1.3, 0, -0.25], rEl: [-0.6, 0, 0], neck: [-0.15, 0.25, 0], lSh: [-2.4, 0, 0.5], lEl: [-1.8, 0, 0] });
      p.setMouth(0.25 + 0.2 * Math.sin(t * 7)); p.surprise(0.6);
      n.position.set(-0.05, 1.55 + 0.35 * lift + 0.04 * Math.sin(t * 3), 0.55); n.rotation.set(0.4, t * 1.6, 0.2);
      const pop = easeOut(range(t, 0.4, 0.75)); q.scale.setScalar(pop + 0.001); q.rotation.z = 0.12 * Math.sin(t * 5);
      sunAt(scene, V(0, 1, 0), 3);
      const k = easeInOut(range(t, 0, 2.32));
      placeV(c, [lerp(0.6, 0.3, k), lerp(1.7, 1.75, k), lerp(4.4, 3.7, k)], [0.2, 1.6, 0], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 1.6, 0.3)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 3: Thursday, first shows at 4 p.m. (clock, queue, sky to dusk) ============
function shotClock({ makeStage }) {
  const scene = plaza(makeStage, 10);
  const cin = cinema('FIRST SHOWS 4 PM'); cin.position.set(0, 0, -6); scene.add(cin);
  const clk = wallClock(0.75); clk.position.set(0, 6.25, -5.94); scene.add(clk);
  const day = signCard('THURSDAY', 2.4, 0.5, '#1f3a6a', '#ffffff', 96); day.position.set(-3.6, 5.6, -5.9); scene.add(day);
  const Q = [mia(), sam(), prof(), mia(), sam()]; Q.forEach((h, i) => { h.root.position.set(-0.4 + i * 0.25, 0, -4.6 + i * 0.85); h.root.rotation.y = Math.PI + 0.1; scene.add(h.root); });
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const hrs = 3.6 + 0.4 * easeOut(range(t, 0.2, 1.8)) + 4.5 * easeIn(range(t, 2.2, 3.6));
      clk.tex.redraw(hrs);
      duskSky(scene, smooth(range(t, 2.0, 3.6)) * 0.8);
      Q.forEach((h, i) => { const ph = t * 6 + i * 2; const step = 0.25 * easeInOut(range(t, 1.9, 3.4)); h.root.position.z = -4.6 + i * 0.85 - step * 2; walkPose(h, ph * smooth(range(t, 1.9, 2.2)) * (1 - smooth(range(t, 3.2, 3.5))), 0.25); });
      sunAt(scene, V(0, 0, -3), 10);
      const k = easeInOut(range(t, 0, 3.6));
      placeV(c, [lerp(1.5, 3.2, k), lerp(3.2, 2.2, k), lerp(6.5, 8.5, k)], [lerp(0, -0.4, k), lerp(5.6, 3.6, k), -5], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0, 4, -5)), aperture: 0.0003, maxblur: 0.004 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 4: a new preview record, $3 million more (bars + confetti) ============
function shotRecord({ makeStage }) {
  const scene = plaza(makeStage, 6); duskSky(scene, 0.25);
  const ob = bar(1.3, 1, 0x8a96a6); ob.position.set(-1.1, 0, 0); scene.add(ob);
  const nb = bar(1.3, 1, 0xf2b52a); nb.position.set(1.1, 0, 0); scene.add(nb);
  const ol = popLabel('OLD RECORD $72M', 1.9, 0.36, '#ffffff', '#4a5666', 60); ol.position.set(-1.1, 0.4, 0.7); scene.add(ol);
  const nl = popLabel('NEW RECORD $75M', 1.9, 0.36, '#d8262a', '#ffffff', 60); nl.position.set(1.1, 0.4, 0.7); scene.add(nl);
  const gap = popLabel('+ $3M', 1.0, 0.4, '#ffc83a', '#1a1a1a', 120); gap.position.set(2.55, 3.9, 0.5); scene.add(gap);
  const s = sam(); s.root.position.set(2.6, 0, 1.6); s.root.rotation.y = -0.5; scene.add(s.root);
  const cf = confetti(220, [5, 4.5, 2], 6); cf.position.set(0.5, 0, 0.5); scene.add(cf);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const ho = 0.001 + 3.6 * easeOut(range(t, 0.2, 1.2));
      const hn = 0.001 + 3.75 * easeOut(range(t, 0.9, 2.1));
      ob.scale.y = ho; nb.scale.y = hn; ol.position.y = ho + 0.3; nl.position.y = hn + 0.3;
      ol.scale.setScalar(easeOut(range(t, 0.6, 0.9)) + 0.001); nl.scale.setScalar(easeOut(range(t, 1.6, 1.9)) + 0.001);
      gap.scale.setScalar(easeOut(range(t, 2.3, 2.6)) + 0.001); gap.position.y = 4.3;
      cf.update(Math.max(0, t - 1.9) * 1.2);
      const ch = smooth(range(t, 1.9, 2.3)); cheerPose(s, t, ch); s.setMouth(0.7 * ch); s.surprise(ch * 0.5);
      sunAt(scene, V(0, 1, 0), 6);
      const k = easeInOut(range(t, 0, 4.64));
      placeV(c, [lerp(-1.0, 0.6, k), lerp(2.0, 2.6, k), lerp(11.5, 10.6, k)], [0.5, lerp(2.1, 2.5, k), 0], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0.4, 2, 0)), aperture: 0.0003, maxblur: 0.004 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 5: let's pay it all in $100 bills (macro on one note) ============
function shotHundredNote({ makeStage }) {
  const scene = plaza(makeStage, 1); duskSky(scene, 0.15);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.6 })); tb.position.y = 0.75; tb.receiveShadow = true; scene.add(tb);
  const n = note('100', 1); scene.add(n);
  const pile = []; for (let i = 0; i < 6; i++) { const m = note('100', 1); scene.add(m); pile.push(m); }
  const c = cam(30); c.near = 0.01;
  return {
    scene, camera: c,
    update(t) {
      const land = easeOut(range(t, 0, 0.9));
      n.position.set(0, 0.776 + 0.25 * (1 - land), 0); n.rotation.set(0.6 * (1 - land), 0.3 + 0.8 * (1 - land), 0);
      pile.forEach((m, i) => { const ld = easeOut(range(t, 0.9 + i * 0.18, 1.3 + i * 0.18)); m.visible = t > 0.9 + i * 0.18; m.position.set(0.02 * Math.sin(i * 2), 0.777 + 0.0007 * (i + 1) + 0.2 * (1 - ld), 0.01 * Math.cos(i * 3)); m.rotation.set(0, 0.3 + 0.12 * Math.sin(i * 1.7) + (1 - ld) * 0.8, 0); });
      sunAt(scene, V(0, 0.8, 0), 1);
      const k = easeInOut(range(t, 0, 2.39));
      placeV(c, [lerp(0.05, 0.12, k), lerp(1.02, 0.95, k), lerp(0.26, 0.3, k)], [0, 0.776, 0], 1.2);
      return { dof: { focus: c.position.distanceTo(V(0, 0.776, 0)), aperture: 0.012, maxblur: 0.01 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 6: that's 750,000 notes (bundles fill a pallet; counter) ============
function shotPallet({ makeStage }) {
  const scene = plaza(makeStage, 2.5); duskSky(scene, 0.15);
  const pal = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.9), new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.8 })); pal.position.y = 0.07; pal.castShadow = pal.receiveShadow = true; scene.add(pal);
  const pile = bundlePile(7, 12, 90, '100'); pile.position.y = 0.14; scene.add(pile);
  const cnt = card(1.8, 0.45, (c, W, H, v = 0) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd23a'; c.textAlign = 'center'; c.font = `700 ${H * 0.5}px Cap, sans-serif`; c.fillText(Math.round(v).toLocaleString('en-US') + ' NOTES', W / 2, H * 0.74); }, { frame: '#d8262a', px: 1024 });
  cnt.position.set(0.1, 1.45, -0.7); scene.add(cnt);
  const m = mia(); m.root.position.set(-1.25, 0, 0.5); m.root.rotation.y = 0.9; scene.add(m.root);
  const c = cam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const f = easeInOut(range(t, 0.1, 2.6));
      pile.setCount(pile.N * f);
      const v = Math.min(750000, Math.round(f * 750000 / 10000) * 10000); if (v !== last) { cnt.tex.redraw(v); last = v; }
      const wow = smooth(range(t, 1.2, 1.8)); standPose(m, t, { neck: [-0.2 * wow, 0, 0], lSh: [-0.5 * wow, 0, 0.4], rSh: [-0.5 * wow, 0, -0.4] }); m.setMouth(0.6 * wow); m.surprise(wow);
      sunAt(scene, V(0, 0.5, 0), 2.5);
      const k = easeInOut(range(t, 0, 3.09));
      placeV(c, [lerp(1.8, 2.4, k), lerp(1.3, 1.7, k), lerp(3.4, 4.0, k)], [-0.15, lerp(0.75, 0.9, k), 0], 1.35);
      return { dof: { focus: c.position.distanceTo(V(0, 0.6, 0)), aperture: 0.0012, maxblur: 0.005 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 7: each one weighs about a gram (kitchen scale) ============
function shotGram({ makeStage }) {
  const scene = plaza(makeStage, 0.6); duskSky(scene, 0.15);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0xf0efe8, roughness: 0.5 })); tb.position.y = 0.75; tb.receiveShadow = true; scene.add(tb);
  const sc = scale('kitchen'); sc.position.y = 0.775; scene.add(sc);
  const n = note('100', 1); scene.add(n);
  const c = cam(30); c.near = 0.01;
  let last = '';
  return {
    scene, camera: c,
    update(t) {
      const land = easeIn(range(t, 0.1, 0.8)); const y = 0.775 + sc.top + 0.0004;
      n.position.set(0, y + 0.22 * (1 - land) , 0.0); n.rotation.set(0.5 * (1 - land) * Math.sin(t * 4), 0.4 + 0.5 * (1 - land), 0.3 * (1 - land));
      const txt = t < 0.8 ? '0 g' : t < 1.0 ? '0.6 g' : '1 g'; if (txt !== last) { sc.display.tex.redraw(txt); last = txt; }
      sunAt(scene, V(0, 0.8, 0), 0.6);
      const k = easeInOut(range(t, 0, 1.9));
      placeV(c, [lerp(0.1, 0.06, k), lerp(0.98, 0.92, k), lerp(0.42, 0.34, k)], [0, 0.8, 0.02], 1.15);
      return { dof: { focus: c.position.distanceTo(V(0, 0.8, 0.05)), aperture: 0.01, maxblur: 0.008 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 8: the pile weighs 3/4 of a tonne (platform scale) ============
function shotTonne({ makeStage }) {
  const scene = plaza(makeStage, 3); duskSky(scene, 0.15);
  const sc = scale('platform'); scene.add(sc);
  const blk = noteBlock(1.09, 0.98, 0.79, { num: '100' }); scene.add(blk);
  const s = sam(); s.root.position.set(-1.25, 0, 0.1); s.root.rotation.y = Math.PI / 2; scene.add(s.root);
  const c = cam(34);
  let last = '';
  return {
    scene, camera: c,
    update(t) {
      const drop = easeIn(range(t, 0, 0.6)); const bump = Math.sin(clamp((t - 0.6) / 0.25, 0, 1) * Math.PI) * 0.03;
      blk.position.set(0, sc.top + 1.2 * (1 - drop) - bump, 0);
      const v = t < 0.6 ? 0 : Math.round(750 * easeOut(range(t, 0.6, 1.4)));
      const txt = v + ' kg'; if (txt !== last) { sc.display.tex.redraw(txt); last = txt; }
      const push = smooth(range(t, 1.2, 1.6));
      s.root.position.x = -1.05 + 0.18 * push;
      s.setPose({ ...STAND, spine: [0.35 * push, 0, 0], lSh: [-1.4 * push, 0, 0.1], rSh: [-1.4 * push, 0, -0.1], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], lHip: [-0.5 * push, 0, 0.05], lKn: [0.4 * push, 0, 0], rHip: [0.3 * push, 0, -0.05], drop: -0.06 * push });
      s.setMouth(0.5 * push + 0.1 * Math.sin(t * 20) * push); s.surprise(push);
      const sh = shake(t, 2 * Math.max(0, 1 - Math.abs(t - 0.65) / 0.25), 4);
      sunAt(scene, V(0, 0.5, 0), 3);
      const k = easeInOut(range(t, 0, 2.77));
      placeV(c, [lerp(1.4, 2.0, k) + sh[0], lerp(1.3, 1.6, k) + sh[1], lerp(3.8, 4.4, k)], [-0.1, 0.8, 0], 1.45);
      return { dof: { focus: c.position.distanceTo(V(0, 0.7, 0)), aperture: 0.001, maxblur: 0.005 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 9: a bill is only 0.1 mm thin (edge-on macro, everything drawn 10x so the edge reads) ============
function shotThin({ makeStage }) {
  const scene = plaza(makeStage, 1); duskSky(scene, 0.1);
  const TY = 0.75;
  const tb = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 3), new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.4 })); tb.position.y = TY - 0.025; tb.receiveShadow = true; scene.add(tb);
  const n = note('100', 10); n.face.scale.set(1, 1 / 6, 1); n.position.set(0, TY + 0.0006, 0); scene.add(n); // 1.09 mm thick at 10x
  const edgeZ = NOTE_H * 10 / 2;
  // ruler standing just in front of the edge: ticks every 0.1 mm (real) = 1 mm here
  const rt = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#f7f3e3'; c.fillRect(0, 0, W, H); c.fillStyle = '#1a1a1a'; for (let i = 0; i <= 10; i++) { const y = H - 20 - i * (H - 40) / 10; c.fillRect(0, y - 2, i % 5 ? 120 : 220, 4); } c.font = '700 44px Cap, sans-serif'; c.fillText('0', 240, H - 6); c.fillText('1 mm', 240, 44); });
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(0.0055, 0.011 * 1.0), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.6 }));
  ruler.position.set(-0.0045, TY + 0.0055 - 0.0011, edgeZ + 0.0004); scene.add(ruler);
  const lab = card(0.006, 0.0022, (g, W, H) => { g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.6}px Cap, sans-serif`; g.fillText('0.1 mm', W / 2, H * 0.72); }, { px: 512 }); lab.position.set(0.0055, TY + 0.0042, edgeZ + 0.0005); scene.add(lab);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.0005, 0.0016, 12), new THREE.MeshBasicMaterial({ color: 0xd8262a })); arrow.rotation.z = Math.PI; arrow.position.set(0.0055, TY + 0.0022, edgeZ + 0.0006); scene.add(arrow);
  const c = cam(30); c.near = 0.0005; c.far = 400;
  return {
    scene, camera: c,
    update(t) {
      const pop = easeOut(range(t, 1.3, 1.6)); lab.scale.setScalar(pop + 0.0001); arrow.scale.setScalar(pop + 0.0001);
      sunAt(scene, V(0, TY, 0), 1);
      const k = easeInOut(range(t, 0, 1.6));
      const d = lerp(0.9, 0.028, k);
      placeV(c, [lerp(0.3, 0.003, k), TY + lerp(0.55, 0.0035, k), edgeZ + d], [lerp(0, 0.001, k), TY + lerp(0, 0.0028, k), lerp(0, edgeZ, k)], 1.1);
      return { dof: { focus: c.position.distanceTo(V(0, TY, edgeZ)), aperture: 0.0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 10: stacked up, the tower climbs 82 metres ============
const TOWER_H = 81.9, TOWER_W = NOTE_W * 8, TOWER_D = NOTE_H * 12; // footprint drawn wider so the tower reads on screen
function shotTower({ makeStage }) {
  const scene = plaza(makeStage, 20); duskSky(scene, 0.2);
  const tw = noteBlock(TOWER_W, 1, TOWER_D, { num: '100', lineScale: 0.05 }); scene.add(tw);
  const m = mia(); m.root.position.set(-0.9, 0, 0.8); m.root.rotation.y = 0.5; scene.add(m.root);
  const lab = popLabel('82 m', 16, 6, '#ffc83a', '#1a1a1a', 300, false); scene.add(lab);
  const cl = cloud(6, 4); cl.position.set(-25, 60, -40); scene.add(cl);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const S = t < 0.4 ? 0 : (t - 0.4) * 0.55 + 0;
      const g = easeInOut(range(t, 0.2, 2.6));
      const h = 0.4 + (TOWER_H - 0.4) * g; tw.scale.y = h; tw.block.material.forEach(mm => { if (mm.map && mm.map.repeat && mm !== tw.block.material[2]) mm.map.repeat.y = h * 4; });
      const look = smooth(range(t, 0.6, 2.4));
      standPose(m, t, { neck: [-0.7 * look, 0, 0], head: [-0.3 * look, 0, 0] }); m.setMouth(0.6 * look); m.surprise(look);
      lab.position.set(11, Math.max(4, h - 5), 0); lab.scale.setScalar(easeOut(range(t, 2.2, 2.5)) + 0.001);
      sunAt(scene, V(0, h / 2, 0), Math.max(5, h * 0.6));
      const k = easeInOut(range(t, 0, 3.48));
      placeV(c, [lerp(1.2, 30, k), lerp(1.0, 12, k), lerp(5.0, 150, k)], [lerp(-0.3, 3, k), lerp(1.4, 42, k), 0], 1.25);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, lerp(1, 40, k), 0)), aperture: 0.0004 * (1 - k), maxblur: 0.004 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 11: about 15 giraffes standing on each other's heads ============
function shotGiraffes({ makeStage }) {
  const scene = makeStage({ shadowSize: 40 }); scene.add(grassWorld(300, 6)); duskSky(scene, 0.2);
  const tw = noteBlock(TOWER_W, TOWER_H, TOWER_D, { num: '100', lineScale: 0.05 }); tw.position.x = 3.2; scene.add(tw);
  const G = []; for (let i = 0; i < 15; i++) { const gg = giraffe(i + 1); gg.rotation.y = i % 2 ? Math.PI : 0; scene.add(gg); G.push(gg); }
  const cnt = popLabel('15 GIRAFFES', 22, 6, '#ffc83a', '#1a1a1a', 220, false); scene.add(cnt);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      G.forEach((gg, i) => {
        const t0 = -0.2 + i * 0.12; const k = easeOut(range(t, t0, t0 + 0.3));
        gg.visible = t > t0;
        // each stands on the head of the one below: head top ~5.45 m, offset head x
        const off = i % 2 ? -1.62 : 1.62;
        gg.position.set(-1.2 + (i % 2 ? 1.62 : 0), i * 5.45 + 2.0 * (1 - k), 0);
        gg.head.rotation.z = 0.08 * Math.sin(t * 2 + i);
      });
      cnt.position.set(-15, 72, 0); cnt.scale.setScalar(easeOut(range(t, 2.4, 2.7)) + 0.001);
      sunAt(scene, V(0, 41, 0), 50, [-2, 6, 5]);
      const k = easeInOut(range(t, 0, 3.74));
      const ky = easeInOut(range(t, 0.2, 2.6)), kb = easeInOut(range(t, 2.4, 3.74));
      placeV(c, [lerp(9, 40, kb), lerp(4, 30, ky) + lerp(0, 15, kb), lerp(24, 160, kb)], [0.5, lerp(5, 78, ky) - lerp(0, 36, kb), 0], 1.25);
      cnt.lookAt(c.position);
      return { dof: { focus: 120, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 12: now pay in $1 bills instead (note flips from 100 to 1) ============
function shotOneNote({ makeStage }) {
  const scene = plaza(makeStage, 1); duskSky(scene, 0.15);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.6 })); tb.position.y = 0.75; tb.receiveShadow = true; scene.add(tb);
  const n100 = note('100', 1); scene.add(n100); const n1 = note('1', 1); scene.add(n1);
  
  const c = cam(30); c.near = 0.01;
  return {
    scene, camera: c,
    update(t) {
      const f = smooth(range(t, 0.4, 1.0));
      const y = 0.776 + 0.12 * Math.sin(f * Math.PI);
      n100.visible = f < 0.5; n1.visible = f >= 0.5;
      for (const n of [n100, n1]) { n.position.set(0, y, 0); n.rotation.set(0, 0.2, f * Math.PI + (f >= 0.5 ? Math.PI : 0)); }
      
      sunAt(scene, V(0, 0.8, 0), 1.2);
      const k = easeInOut(range(t, 0, 2.21));
      placeV(c, [lerp(0.1, 0.06, k), lerp(0.98, 0.96, k), lerp(0.3, 0.36, k)], [0, 0.79, -0.01], 1.2);
      return { dof: { focus: c.position.distanceTo(V(0, 0.8, 0)), aperture: 0.004, maxblur: 0.008 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 13: 75 million notes (a 4.4 m cube builds up) ============
const CUBE = 4.4; // 75,000,000 notes = 750,000 bundles × 1.13e-4 m3 ≈ 85 m3 ≈ a 4.4 m cube
function shotCube({ makeStage }) {
  const scene = plaza(makeStage, 6); duskSky(scene, 0.25);
  const blk = noteBlock(CUBE, 1, CUBE, { num: '1', lineScale: 0.2 }); scene.add(blk);
  const s = sam(); s.root.position.set(-3.4, 0, 2.2); s.root.rotation.y = 0.7; scene.add(s.root);
  const cnt = card(4.2, 0.8, (c, W, H, v = 0) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, W, H); c.fillStyle = '#7dff9a'; c.textAlign = 'center'; c.font = `700 ${H * 0.62}px Cap, sans-serif`; c.fillText(Math.round(v).toLocaleString('en-US'), W / 2, H * 0.74); }, { frame: '#2f6b3a', px: 1024 });
  scene.add(cnt);
  const c = bigCam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const f = easeInOut(range(t, 0.05, 1.8));
      const h = 0.02 + (CUBE - 0.02) * f; blk.scale.y = h;
      cnt.position.set(0, h + 0.8, 0.6);
      const v = Math.round(f * 75000000 / 100000) * 100000; if (v !== last) { cnt.tex.redraw(v); last = v; }
      const wow = smooth(range(t, 0.8, 1.4)); standPose(s, t, { neck: [-0.4 * wow, 0, 0], lSh: [-0.4, 0, 0.5 * wow], rSh: [-0.4, 0, -0.5 * wow] }); s.setMouth(0.7 * wow); s.surprise(wow);
      sunAt(scene, V(0, 2, 0), 6);
      const k = easeInOut(range(t, 0, 2.1));
      placeV(c, [lerp(5, 7, k), lerp(2.0, 3.6, k), lerp(11, 13, k)], [-0.5, lerp(1.5, 2.6, k), 0], 1.45);
      return { dof: { focus: c.position.distanceTo(V(0, 2, 0)), aperture: 0.0003, maxblur: 0.003 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 14: 75 tonnes of paper (cube slams onto a giant scale: ripple + shake, slow-mo) ============
function shotSlam({ makeStage }) {
  const scene = plaza(makeStage, 8); duskSky(scene, 0.25);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(7, 0.35, 7), new THREE.MeshStandardMaterial({ color: 0x5b6670, roughness: 0.35, metalness: 0.5 })); pad.position.y = 0.175; pad.receiveShadow = pad.castShadow = true; scene.add(pad);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.36; scene.add(disc);
  const rip = rippleOverlay(pad);
  const disp = card(3.2, 1.1, (c, W, H, txt = '0 t') => { c.fillStyle = '#10251a'; c.fillRect(0, 0, W, H); c.fillStyle = '#7dff9a'; c.textAlign = 'center'; c.font = `700 ${H * 0.7}px Cap, sans-serif`; c.fillText(txt, W / 2, H * 0.76); }, { emissive: true, frame: '#333333', px: 768 });
  disp.position.set(-4.6, 3.0, 1.5); disp.rotation.y = 0.5; scene.add(disp);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 0.2), new THREE.MeshStandardMaterial({ color: 0x5b6670, metalness: 0.4 })); stand.position.set(-4.6, 1.25, 1.4); scene.add(stand);
  const blk = noteBlock(CUBE, CUBE, CUBE, { num: '1', lineScale: 0.2 }); scene.add(blk);
  const P = puffs(30, { color: 0xdcd6c8, speed: 4, up: 0.4, size: 0.6, grow: 2.4, life: 1.6, seed: 7 }); scene.add(P);
  const s = sam(); s.root.position.set(5.2, 0, 3.0); s.root.rotation.y = -0.8; scene.add(s.root);
  const c = bigCam(34);
  // slow motion around the impact
  const S = t => t < 0.5 ? t : t < 1.5 ? 0.5 + (t - 0.5) * 0.35 : 0.85 + (t - 1.5);
  let last = '';
  return {
    scene, camera: c,
    update(t) {
      const s_ = S(t);
      const fall = clamp(s_ / 0.55, 0, 1); const yb = 0.35 + 9 * (1 - fall * fall);
      const sq = 1 - 0.06 * Math.sin(clamp((s_ - 0.55) / 0.2, 0, 1) * Math.PI);
      blk.position.y = yb; blk.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      const imp = s_ >= 0.55;
      const u = rip.material.uniforms; u.uCenter.value.set(0, 0, 0); u.uRadius.value = 0.9 * easeOut(range(s_, 0.55, 1.0)); u.uAmp.value = smooth(range(s_, 0.55, 0.6)) * (1 - smooth(range(s_, 0.9, 1.2))); u.uTime.value = s_; u.uRings.value = 40; u.uSpot.value = 0.1;
      P.position.set(0, 0.4, 0); P.update((s_ - 0.55) * 1.6);
      const txt = imp ? Math.round(75 * easeOut(range(s_, 0.55, 0.95))) + ' t' : '0 t'; if (txt !== last) { disp.tex.redraw(txt); last = txt; }
      const jump = smooth(range(s_, 0.56, 0.7)) * (1 - smooth(range(s_, 0.8, 1.0)));
      s.root.position.y = 0.35 * jump; standPose(s, t, { lSh: [-2.2 * jump, 0, 0.4], rSh: [-2.2 * jump, 0, -0.4], lKn: [0.6 * jump, 0, 0], rKn: [0.6 * jump, 0, 0] }); s.setMouth(0.8 * smooth(range(s_, 0.55, 0.65))); s.surprise(smooth(range(s_, 0.55, 0.65)));
      const sh = shake(t, 5 * smooth(range(s_, 0.55, 0.58)) * (1 - smooth(range(s_, 0.7, 0.95))), 4);
      sunAt(scene, V(0, 2, 0), 9);
      const k = easeInOut(range(t, 0, 2.18));
      placeV(c, [lerp(6, 8, k) + sh[0] * 3, lerp(3.4, 4.2, k) + sh[1] * 3, lerp(17, 19, k)], [-0.3, 2.6, 0], 1.45);
      return { dof: { focus: 16, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 15: the stack rises over 8 km, almost as high as Mount Everest ============
const STACK_KM = 8191, EVEREST = 8849;
function shotEverest({ makeStage }) {
  const scene = makeStage({ shadowSize: 6000 }); duskSky(scene, 0.15);
  const gtex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#7a8a5a'; c.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 2000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,70,40,0.25)' : 'rgba(160,170,120,0.2)'; c.fillRect(r() * W, r() * H, 3, 3); } });
  gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(200, 200);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(60000, 64), new THREE.MeshStandardMaterial({ map: gtex, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const mt = mountain(EVEREST, 8000, 3); mt.position.set(13000, 0, -6000); scene.add(mt);
  [[-14000, -20000, 6000, 4], [26000, -22000, 7000, 5], [4000, -28000, 6500, 6]].forEach(([x, z, h, s]) => { const m = mountain(h, 7000, s); m.position.set(x, 0, z); scene.add(m); });
  // the stack: real height, drawn 120 m wide so it can be seen from kilometres away
  const st = noteBlock(300, STACK_KM, 150, { num: '1', lineScale: 0.0005 }); scene.add(st);
  const C = []; for (let i = 0; i < 8; i++) { const cl = cloud(500 + i * 60, 10 + i); cl.position.set(-3000 + i * 1600, 2600 + (i % 3) * 700, -800 + (i % 2) * 1600); scene.add(cl); C.push(cl); }
  const l1 = popLabel('$1 BILLS: 8.2 KM', 6000, 1300, '#2f6b3a', '#ffffff', 130, false); scene.add(l1);
  const l2 = popLabel('EVEREST: 8.85 KM', 6000, 1300, '#ffffff', '#1a1a1a', 130, false); scene.add(l2);
  const c = bigCam(34); c.near = 300; c.far = 90000;
  return {
    scene, camera: c,
    update(t) {
      const g = easeInOut(range(t, 0.1, 2.6));
      const h = 2 + (STACK_KM - 2) * g; st.scale.y = h / STACK_KM;
      l1.position.set(-1500, h + 1200, 0); l1.scale.setScalar(easeOut(range(t, 2.4, 2.75)) + 0.001);
      l2.position.set(13000, EVEREST + 1300, -6000); l2.scale.setScalar(easeOut(range(t, 3.1, 3.45)) + 0.001);
      sunAt(scene, V(3000, 3000, -1000), 9000, [-2, 5, 5]);
      const k = easeInOut(range(t, 0, 4.77));
      placeV(c, [lerp(-1500, -6000, k), lerp(500, 4200, k), lerp(4000, 34000, k)], [lerp(0, 6000, k), lerp(1500, 4800, k), lerp(0, -2500, k)], 1.3);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: 1000, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 16: one night at the movies, one mountain of money (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = plaza(makeStage, 14); duskSky(scene, 0.85);
  const cin = cinema('PREMIERE TONIGHT'); cin.position.set(0, 0, -6); scene.add(cin);
  // a heap of notes behind the cinema, shaped like a hill
  const tex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#bfe0a8'; c.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 900; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 3); c.fillStyle = r() < 0.5 ? '#9fcf8a' : '#d9ecc9'; c.fillRect(-14, -6, 28, 12); c.strokeStyle = '#2f6b3a'; c.lineWidth = 1.5; c.strokeRect(-14, -6, 28, 12); c.restore(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8); const heap = mountain(24, 24, 5); heap.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }); heap.position.set(2, 0, -32); heap.receiveShadow = true; scene.add(heap);
  const glow = glowSprite(0xffe08a, 28); glow.position.set(2, 14, -34); glow.material.opacity = 0.35; scene.add(glow);
  const a = mia(); a.root.position.set(-0.8, 0, 1.0); scene.add(a.root);
  const b = sam(); b.root.position.set(0.3, 0, 1.3); scene.add(b.root);
  const p = prof(); p.root.position.set(1.3, 0, 0.9); scene.add(p.root);
  const ta = popcorn(); scene.add(ta); const tb = popcorn(); scene.add(tb);
  const rain = rainNotes(scene, 40, [10, 8, 6], 8, '1', 2.2);
  const c = bigCam(34); c.far = 900;
  return {
    scene, camera: c,
    update(t) {
      rain(t);
      const walk = 1 - smooth(range(t, 1.6, 2.0));
      [a, b, p].forEach((h, i) => { h.root.position.z = [1.0, 1.3, 0.9][i] + 0.6 * Math.min(t, 1.8); h.root.rotation.y = 0; });
      walkPose(a, t * 7 * walk, 0.4 * walk); walkPose(b, t * 7 * walk + 1.5, 0.4 * walk);
      if (walk <= 0) { const lk = smooth(range(t, 2.0, 2.8)); a.root.rotation.y = Math.PI * 0.85 * lk; b.root.rotation.y = -Math.PI * 0.85 * lk; standPose(a, t, { neck: [-0.4 * lk, 0, 0] }); standPose(b, t, { neck: [-0.4 * lk, 0, 0] }); a.surprise(lk); b.surprise(lk); a.setMouth(0.6 * lk); b.setMouth(0.5 * lk); }
      holdTub(a, ta, 'r', t); holdTub(b, tb, 'l', t);
      const pl = smooth(range(t, 2.4, 3.2)); standPose(p, t, { lSh: [-2.5 * pl, 0, 0.3], lEl: [-0.3, 0, 0], neck: [-0.2 * pl, 0, 0] }); p.root.rotation.y = Math.PI * 0.8 * pl; p.setMouth(0.4 * pl);
      sunAt(scene, V(0, 0, -6), 16);
      const k = easeInOut(range(t, 0, 9.27));
      placeV(c, [lerp(2.0, 5.0, k), lerp(1.4, 3.0, k), lerp(6.5, 13, k)], [lerp(0.2, 0.8, k), lerp(1.4, 6.5, k), lerp(0, -12, k)], 1.4);
      return { dof: { focus: c.position.distanceTo(V(0, 1.4, 2)), aperture: 0.0002, maxblur: 0.003 }, bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.52, build: shotHook },
  { start: 5.52, end: 7.84, build: shotQuestion },
  { start: 7.84, end: 11.44, build: shotClock },
  { start: 11.44, end: 16.08, build: shotRecord },
  { start: 16.08, end: 18.47, build: shotHundredNote },
  { start: 18.47, end: 21.56, build: shotPallet },
  { start: 21.56, end: 23.46, build: shotGram },
  { start: 23.46, end: 26.23, build: shotTonne },
  { start: 26.23, end: 28.75, build: shotThin },
  { start: 28.75, end: 32.23, build: shotTower },
  { start: 32.23, end: 35.97, build: shotGiraffes },
  { start: 35.97, end: 38.18, build: shotOneNote },
  { start: 38.18, end: 40.28, build: shotCube },
  { start: 40.28, end: 42.46, build: shotSlam },
  { start: 42.46, end: 47.23, build: shotEverest },
  { start: 47.23, end: DURATION + 1, build: shotEnd },
];
