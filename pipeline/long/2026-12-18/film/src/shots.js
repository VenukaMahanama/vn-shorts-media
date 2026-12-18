import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, rippleOverlay, card, canvasTex, sandWorld, puffs, rod, earthworm, sandfish, popcorn, driveInScreen, sandBump, grassWorld, gumTree, soilBlock, bar } from './props.js';
import { rng } from './textures.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-18: "Could a Giant Worm Really Swim Through Sand?" (Dune: Part Three week)
// Original characters and generic props only: no film imagery, creature design or logos.
// ======================================================================
export const CAPTIONS = [
  [0.21, 'Dune'],
  [0.70, 'Part Three hits'],
  [1.89, 'cinemas this week'],
  [3.29, 'So could a giant'],
  [4.38, 'worm'],
  [4.74, 'really swim through'],
  [6.24, 'sand?'],
  [6.74, 'The biggest earthworms'],
  [7.99, 'live in Australia'],
  [9.04, 'The giant Gippsland'],
  [10.28, 'earthworm'],
  [10.93, 'can stretch to about'],
  [12.26, '2 metres'],
  [12.92, 'Longer than a grown-up'],
  [14.42, 'is tall'],
  [15.04, 'But a desert'],
  [15.84, 'would kill it'],
  [16.76, 'Worms breathe through'],
  [17.87, 'their skin'],
  [18.50, 'and that skin'],
  [19.68, 'must stay wet'],
  [20.94, 'Hot'],
  [21.28, 'dry sand would'],
  [22.19, 'dry it out'],
  [22.87, 'and suffocate it'],
  [24.36, 'Yet one desert'],
  [25.43, 'animal does swim'],
  [26.71, 'The Sahara\'s sandfish'],
  [28.05, 'lizard'],
  [28.51, 'tucks in its'],
  [29.23, 'legs'],
  [29.54, 'and wiggles like'],
  [30.63, 'a snake'],
  [31.24, 'It dives under'],
  [32.47, 'in half a second'],
  [33.93, 'Now picture a worm'],
  [34.97, '100 times longer'],
  [36.96, 'Its weight grows'],
  [38.03, '1,000,000 times'],
  [39.09, 'Its strength'],
  [40.53, 'only 10,000'],
  [41.87, 'It could never'],
  [42.72, 'push through sand'],
  [43.79, 'So real giant'],
  [44.78, 'worms stay small'],
  [46.03, 'wet and underground'],
  [47.74, 'Sand-swimming monsters'],
  [49.27, 'live only on the big'],
  [50.53, 'screen', 51.34],
  [51.7, 'BIGGEST REAL WORM: ~2 M', 56.04],
];
export const DURATION = 56.04;
export const FADES = [[14.84, 15.0, 15.1, 15.28]];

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
function shotHook({ makeStage }) {
  const scene = beach(makeStage, { seed: 4 }); warmSky(scene, 0.5);
  const scr = driveInScreen(14, 7); scr.position.set(0, 0, -16); scene.add(scr);
  const ns = signCard('NOW SHOWING', 5.4, 1.1, '#d8262a', '#ffffff', 82); ns.position.set(0, 1.5, -15.5); scene.add(ns);
  const a = mia(); a.root.position.set(-0.55, 0, 2); scene.add(a.root);
  const b = sam(); b.root.position.set(0.55, 0, 2.1); scene.add(b.root);
  const ta = popcorn(); scene.add(ta); const tb = popcorn(); scene.add(tb);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const turn = smooth(range(t, 1.9, 2.5));
      a.root.rotation.y = Math.PI - 0.25 + 1.0 * turn; b.root.rotation.y = Math.PI + 0.25 - 1.0 * turn;
      standPose(a, t, { neck: [-0.08, 0, 0] }); standPose(b, t + 1, { neck: [-0.08, 0, 0] });
      holdTub(a, ta, 'r', t); holdTub(b, tb, 'l', t);
      a.setMouth(0.35 * turn); b.setMouth(0.3 * Math.max(0, Math.sin(t * 9)) * turn); a.surprise(turn);
      sunAt(scene, V(0, 0, -4), 18);
      const k = easeInOut(range(t, 0, 3.29));
      placeV(c, [lerp(5.5, 3.6, k), lerp(1.9, 1.75, k), lerp(9.5, 7.2, k)], [lerp(-0.5, -0.2, k), lerp(3.6, 2.6, k), -6], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 2)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 2: something moving under the sand ============
function shotBump({ makeStage }) {
  const scene = beach(makeStage, { seed: 6 }); warmSky(scene, 0.4);
  const bump = sandBump(); scene.add(bump);
  const fur = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0xc9a870, roughness: 1 })); fur.geometry.translate(-0.5, 0, 0); fur.receiveShadow = true; scene.add(fur);
  const P = [0.2, 0.9, 1.6, 2.3, 3.0].map((t0, i) => { const p = puffs(14, { speed: 1.6, up: 0.9, size: 0.25, grow: 2, life: 1.3, seed: 3 + i }); scene.add(p); return { p, t0 }; });
  const q = signCard('?', 1.6, 2.0, '#ffc83a', '#1a1a1a', 560); q.position.set(3.2, 2.2, -2); q.rotation.y = -0.3; scene.add(q);
  const qp = post(1.4); qp.position.set(3.2, 0, -2.05); scene.add(qp);
  const X = t => -5 + 2.2 * t;
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const x = X(t);
      bump.position.set(x, -0.05, 0); fur.position.set(x - 0.6, 0.01, 0); fur.scale.x = Math.max(0.01, x + 5.6); bump.scale.set(1.5, 0.55 + 0.05 * Math.sin(t * 9), 1.05); bump.rotation.y = 0.1 * Math.sin(t * 3);
      for (const { p, t0 } of P) { p.position.set(X(t0) + 0.4, 0.1, 0); p.update(t - t0); }
      const pop = easeOut(range(t, 1.3, 1.65)); q.scale.setScalar(pop + 0.001); q.rotation.z = 0.15 * Math.sin(t * 5) * pop; qp.scale.y = pop + 0.001;
      sunAt(scene, V(x, 0, 0), 8);
      const sh = shake(t, 1.2, 4);
      placeV(c, [x * 0.5 - 1 + sh[0] * 2, 1.7 + sh[1] * 2, 7.5], [x * 0.8 + 0.6, 0.2, -0.3], 1.4);
      return { dof: { focus: c.position.distanceTo(V(x, 0.3, 0)), aperture: 0.001, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 3: the biggest earthworms live in Australia ============
function shotAustralia({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 }); scene.add(grassWorld(300));
  [[-18, -16, 7, 1], [12, -22, 8, 2], [-26, -24, 9, 3], [20, -12, 6, 4]].forEach(([x, z, h, s]) => { const tr = gumTree(h, s); tr.position.set(x, 0, z); scene.add(tr); });
  const sp = post(2.4); sp.position.set(2.6, 0, -2.2); scene.add(sp);
  const sign = signCard('AUSTRALIA', 2.4, 0.6, '#1f3a6a', '#ffffff', 96); sign.position.set(2.6, 2.1, -2.15); sign.rotation.y = -0.2; scene.add(sign);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ color: 0x24160c })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.004; scene.add(hole);
  const dirt = puffs(10, { color: 0x5a3c24, speed: 0.5, up: 1, size: 0.05, grow: 1, life: 0.8, seed: 2 }); scene.add(dirt);
  const w = earthworm(2, 0.05); scene.add(w);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const e = 0.1 + 0.95 * easeOut(range(t, 0.1, 2.2));
      w.pose(u => {
        const s = (u - 1) * 2 + e; // arc length above ground
        if (s < 0) return [0, s - 0.06, 0];
        const up = Math.min(s, 0.35), fw = Math.max(0, s - 0.35);
        return [fw * 0.9, up * 0.9 - fw * 0.55 + Math.max(0, fw * fw * 0.7), Math.sin(s * 5 - t * 3) * 0.06 * s];
      });
      dirt.position.set(0, 0.05, 0); dirt.update(t - 0.1);
      sunAt(scene, V(0, 0, 0), 5);
      const k = easeInOut(range(t, 0, 2.3));
      placeV(c, [lerp(1.6, 1.3, k), lerp(0.5, 0.65, k), lerp(2.6, 2.0, k)], [lerp(0.35, 0.45, k), lerp(0.4, 0.45, k), 0], 1.2);
      return { dof: { focus: c.position.distanceTo(V(0.3, 0.4, 0)), aperture: 0.003, maxblur: 0.01 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 4: about 2 metres (tape measure) ============
function shotTape({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 }); scene.add(grassWorld(300, 7));
  [[-4, -8, 6, 1], [6, -10, 7, 2]].forEach(([x, z, h, s]) => { const tr = gumTree(h, s); tr.position.set(x, 0, z); scene.add(tr); });
  const w = earthworm(2, 0.05); scene.add(w);
  const ttex = canvasTex(2048, 64, (g, W, H) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; for (let i = 0; i <= 200; i++) { const x = i / 200 * W; g.fillRect(x - 1, 0, 3, i % 10 ? 18 : 34); if (i % 50 === 0 && i > 0 && i < 200) { g.font = '700 30px Cap, sans-serif'; g.fillText(String(i / 100) + ' m', x + 6, 58); } } });
  const tape = new THREE.Mesh(new THREE.BoxGeometry(2, 0.006, 0.08), new THREE.MeshStandardMaterial({ map: ttex, roughness: 0.5 })); tape.geometry.translate(1, 0, 0); tape.position.set(0, 0.004, 0.17); tape.receiveShadow = true; scene.add(tape);
  const caseM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.4 })); caseM.castShadow = true; scene.add(caseM);
  const lab = signCard('2 METRES', 1.1, 0.34, '#d8262a', '#ffffff', 120); lab.position.set(2.0, 0.55, 0.2); lab.rotation.y = -0.1; scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      w.pose(u => [u * 2, 0, Math.sin(u * 8 - t * 3) * 0.025 * (0.4 + u)]);
      const k = easeInOut(range(t, 0.1, 2.9));
      tape.scale.x = 0.001 + k; caseM.position.set(2 * k + 0.08, 0.08, 0.17);
      const pop = easeOut(range(t, 3.0, 3.35)); lab.scale.setScalar(pop + 0.001);
      sunAt(scene, V(1, 0, 0), 3);
      const kc = easeInOut(range(t, 0, 3.88));
      placeV(c, [lerp(0.4, 1.9, kc), lerp(0.9, 1.1, kc), lerp(2.6, 3.0, kc)], [lerp(0.4, 1.1, kc), 0.1, 0.05], 1.6);
      return { dof: { focus: c.position.distanceTo(V(lerp(0.4, 1.1, kc), 0.05, 0)), aperture: 0.0015, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 5: longer than a grown-up is tall ============
function shotGrownup({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 }); scene.add(grassWorld(300, 9));
  const w = earthworm(2, 0.05); w.position.z = 0.45; scene.add(w);
  const p = prof(); scene.add(p.root);
  // lying on his back, head toward +x, feet at x = 0
  p.root.rotation.set(-Math.PI / 2, -Math.PI / 2, 0, 'YXZ'); p.root.position.set(0.0, 0.14, 0);
  p.root.scale.setScalar(0.85); p.root.position.y = 0.13;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      w.pose(u => [u * 2 - 0.07, 0, Math.sin(u * 8 - t * 3) * 0.02 * (0.4 + u)]);
      const look = smooth(range(t, 0.6, 1.2));
      p.setPose({ lSh: [0, 0, 0.15], rSh: [0, 0, -0.15], neck: [-0.2 * look, -0.6 * look, 0], head: [0, -0.3 * look, 0] });
      p.setMouth(0.5 * look); p.surprise(look);
      sunAt(scene, V(1, 0, 0), 3);
      const k = easeInOut(range(t, 0, 2.12));
      placeV(c, [lerp(1.0, 1.0, k), lerp(3.4, 3.0, k), lerp(2.9, 2.6, k)], [1.0, 0, 0.25], 1.5);
      return { dof: { focus: c.position.distanceTo(V(1, 0, 0.2)), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 6: but a desert would kill it ============
function shotDesert({ makeStage }) {
  const scene = beach(makeStage, { seed: 9 }); warmSky(scene, 1);
  const sun = glowSprite(0xfff0b0, 30); sun.position.set(-20, 40, -70); scene.add(sun);
  const w = earthworm(2, 0.05); scene.add(w);
  const c = cam(34); c.far = 900;
  return {
    scene, camera: c,
    update(t) {
      w.pose(u => [u * 2 - 1, 0, Math.sin(u * 7 - t * 7) * 0.12 * (0.3 + u)]);
      sunAt(scene, V(0, 0, 0), 4);
      const k = easeInOut(range(t, 0, 1.72));
      placeV(c, [lerp(-0.6, -0.3, k), lerp(0.35, 0.5, k), lerp(3.4, 2.6, k)], [0.1, lerp(0.6, 0.5, k), 0], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 0.05, 0)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.7, exposure: 1.08 };
    },
  };
}

// ============ SHOT 7: worms breathe through wet skin ============
function shotSkin({ makeStage }) {
  const scene = makeStage({ shadowSize: 1 }); scene.add(grassWorld(200, 11));
  const w = earthworm(2, 0.05); w.position.x = -1; scene.add(w);
  const dropM = new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.02, transmission: 0.6, transparent: true, opacity: 0.75, clearcoat: 1, ior: 1.33 });
  const r = rng(3); const drops = [];
  for (let i = 0; i < 22; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.006 + r() * 0.008, 16, 12), dropM); d.userData.u = 0.3 + r() * 0.6; d.userData.a = r() * Math.PI - Math.PI / 2; d.scale.y = 0.7; drops.push(d); scene.add(d); }
  // oxygen: little glowing bubbles drifting into the skin
  const ox = []; for (let i = 0; i < 16; i++) { const s = glowSprite(0x8fd8ff, 0.035); s.userData = { u: 0.35 + r() * 0.5, ph: r(), side: r() < 0.5 ? -1 : 1 }; ox.push(s); scene.add(s); }
  const lab = signCard('OXYGEN IN', 0.38, 0.11, '#1f6ab0', '#ffffff', 92); lab.position.set(-0.02, 0.17, -0.05); scene.add(lab);
  const fall = new THREE.Mesh(new THREE.SphereGeometry(0.016, 20, 14), dropM); scene.add(fall);
  const c = cam(30);
  const path = (u, t) => [u * 2 - 1, 0, Math.sin(u * 6 - t * 1.5) * 0.05];
  return {
    scene, camera: c,
    update(t) {
      w.pose(u => path(u, t));
      for (const d of drops) { const u = d.userData.u, p = path(u, t), rr = 0.05; d.position.set(p[0], rr + Math.cos(d.userData.a) * rr * 1.0, p[2] + Math.sin(d.userData.a) * rr); }
      for (const s of ox) { const { u, ph, side } = s.userData; const f = (t * 0.45 + ph) % 1; const p = path(u, t); s.position.set(p[0], 0.05 + 0.14 * (1 - f), p[2] + side * 0.12 * (1 - f)); s.material.opacity = Math.sin(Math.PI * f) * 0.9; }
      lab.visible = t < 2.0; lab.scale.setScalar(easeOut(range(t, 0.9, 1.2)) * (1 - smooth(range(t, 1.7, 1.95))) + 0.001);
      const ft = range(t, 2.0, 2.7); fall.visible = t > 2.0 && t < 2.75; fall.position.set(0.02, 0.1 + 0.55 * (1 - ft * ft), 0); fall.scale.set(1, 1.3, 1);
      sunAt(scene, V(0, 0, 0), 1.2);
      const k = easeInOut(range(t, 0, 4.18));
      placeV(c, [lerp(0.25, 0.1, k), lerp(0.22, 0.2, k), lerp(0.75, 0.55, k)], [0, 0.06, 0], 1.1);
      return { dof: { focus: c.position.distanceTo(V(0, 0.05, 0)), aperture: 0.012, maxblur: 0.012 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 8: hot dry sand dries it out ============
function shotDry({ makeStage }) {
  const scene = beach(makeStage, { seed: 12 }); warmSky(scene, 1);
  const sun = glowSprite(0xfff0b0, 34); sun.position.set(-10, 34, -70); scene.add(sun);
  const heat = glowSprite(0xff6a2a, 3.5); heat.position.set(0, 0.15, 0); heat.material.opacity = 0; scene.add(heat);
  const w = earthworm(2, 0.05); scene.add(w);
  const c = cam(34); c.far = 900;
  return {
    scene, camera: c,
    update(t) {
      const dry = smooth(range(t, 0.3, 3.0));
      w.setColor(WORMC.clone().lerp(DRYC, dry), WORMB.clone().lerp(DRYB, dry));
      w.mat.clearcoat = 1 - dry; w.mat.roughness = 0.35 + 0.55 * dry;
      const amp = 0.12 * (1 - dry);
      w.pose(u => [u * 2 - 1, 0, Math.sin(u * 7 - t * 6 * (1 - dry * 0.9)) * amp * (0.3 + u) + 0.15 * Math.sin(u * 3) * dry], 1 - 0.35 * dry);
      heat.material.opacity = 0.35 * smooth(range(t, 0.2, 1.0)) * (0.8 + 0.2 * Math.sin(t * 6));
      sunAt(scene, V(0, 0, 0), 4);
      const k = easeInOut(range(t, 0, 3.42));
      placeV(c, [lerp(1.2, 0.5, k), lerp(1.5, 0.9, k), lerp(2.6, 1.9, k)], [0.1, 0.05, 0], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 0.05, 0)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.7, exposure: 1.05 };
    },
  };
}

// ============ SHOT 9: yet one desert animal does swim (lizard runs) ============
function shotRun({ makeStage }) {
  const scene = beach(makeStage, { seed: 14 }); warmSky(scene, 0.6);
  const L = sandfish(1); scene.add(L);
  const c = cam(30); c.near = 0.01;
  return {
    scene, camera: c,
    update(t) {
      const x = -0.6 + 0.35 * t;
      L.pose(u => [x - (1 - u) * L.len, 0, Math.sin(u * 5 - t * 14) * 0.006 * (1.2 - u)], 0, t * 18);
      sunAt(scene, V(x, 0, 0), 1);
      placeV(c, [x - 0.12, 0.08, 0.42], [x + 0.02, 0.02, 0], 1.2);
      return { dof: { focus: c.position.distanceTo(V(x, 0.02, 0)), aperture: 0.02, maxblur: 0.012 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 10: sandfish tucks its legs and wiggles like a snake ============
function shotTuck({ makeStage }) {
  const scene = beach(makeStage, { seed: 14 }); warmSky(scene, 0.6);
  const sp = post(2.0); sp.position.set(1.4, 0, -2.5); scene.add(sp);
  const sign = signCard('SAHARA', 1.6, 0.5, '#e0a040', '#2a1a0a', 120); sign.position.set(1.4, 1.8, -2.45); sign.rotation.y = -0.2; scene.add(sign);
  const L = sandfish(1); scene.add(L);
  const c = cam(30); c.near = 0.01;
  return {
    scene, camera: c,
    update(t) {
      const tuck = smooth(range(t, 1.7, 2.3));
      const wig = smooth(range(t, 2.6, 3.1));
      const x = 0.05 * t * (1 - wig) + wig * (0.05 * 2.6 + 0.09 * (t - 2.6));
      L.pose(u => [x - (1 - u) * L.len, 0, Math.sin(u * 8 - t * 16) * (0.004 + 0.016 * wig) * (1.3 - u * 0.8)], tuck, t * 10 * (1 - tuck));
      sunAt(scene, V(0, 0, 0), 1);
      const k = easeInOut(range(t, 0, 4.53));
      placeV(c, [lerp(0.15, 0.1, k), lerp(0.22, 0.32, k), lerp(0.32, 0.22, k)], [x - 0.03, 0.0, 0], 1.25);
      return { dof: { focus: c.position.distanceTo(V(x - 0.04, 0.01, 0)), aperture: 0.015, maxblur: 0.01 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 11: it dives under in half a second (slow motion) ============
function shotDive({ makeStage }) {
  const scene = beach(makeStage, { seed: 15 }); warmSky(scene, 0.6);
  const L = sandfish(1); scene.add(L);
  const P = puffs(24, { speed: 0.1, up: 1.0, size: 0.0035, grow: 2, life: 1.4, seed: 7 }); scene.add(P);
  const P2 = puffs(14, { speed: 0.08, up: 1.4, size: 0.0025, grow: 1.6, life: 1.0, seed: 8, color: 0xd9bf8c }); scene.add(P2);
  const timer = card(0.26, 0.11, (g, W, H, s = 0) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23a'; g.textAlign = 'center'; g.font = '700 150px Cap, sans-serif'; g.fillText(s.toFixed(1) + ' SEC', W / 2, H * 0.74); }, { frame: '#d8262a', px: 768 });
  timer.position.set(0.3, 0.13, -0.45); timer.rotation.y = -0.15; scene.add(timer);
  const X0 = 0.02; // entry point
  const c = cam(30); c.near = 0.01;
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      // slow motion: the half-second dive spread over ~2.2 s of screen time
      const s = clamp((t - 0.25) / 2.2, 0, 1) * 0.5; // story seconds 0..0.5
      const head = -0.02 + 0.34 * (s / 0.5);
      L.pose(u => { const x = head - (1 - u) * L.len; const d = Math.max(0, x - X0); return [x, -d * 0.55, Math.sin(u * 8 - t * 6) * 0.014 * (1.3 - u * 0.8)]; }, 1, 0);
      const sv = Math.round(s * 10) / 10; if (sv !== last) { timer.tex.redraw(sv); last = sv; }
      timer.scale.setScalar(easeOut(range(t, 0.1, 0.35)) + 0.001);
      P.position.set(X0 + 0.02, 0.0, 0); P.update(t - 0.5);
      P2.position.set(X0 + 0.06, 0.0, 0); P2.update(t - 1.2);
      sunAt(scene, V(0, 0, 0), 1);
      const k = easeInOut(range(t, 0, 2.69));
      placeV(c, [lerp(-0.1, -0.04, k), lerp(0.09, 0.11, k), lerp(0.42, 0.36, k)], [0.08, 0.02, -0.05], 1.25);
      return { dof: { focus: c.position.distanceTo(V(0.03, 0.01, 0)), aperture: 0.012, maxblur: 0.01 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 12: now picture a worm 100 times longer ============
function shotHundred({ makeStage }) {
  const scene = beach(makeStage, { seed: 16, bigDune: false }); warmSky(scene, 0.6);
  const w = earthworm(2, 0.06, { n: 110 }); scene.add(w);
  const p = sam(); p.root.position.set(-0.8, 0, 1.2); p.root.rotation.y = 0.6; scene.add(p.root);
  const lab = signCard('× 100', 44, 17, '#ffc83a', '#1a1a1a', 300); lab.position.set(90, 42, -40); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = 1 + 99 * easeInOut(range(t, 0.5, 2.6));
      w.scale.setScalar(g); w.position.set(0, 0, -0.1 * g);
      w.pose(u => [u * 2, 0, Math.sin(u * 6 - t * 1.5) * 0.12]);
      const look = smooth(range(t, 0.8, 1.6));
      standPose(p, t, { neck: [-0.5 * look, -0.4 * look, 0], head: [-0.2 * look, 0, 0] }); p.setMouth(0.6 * look); p.surprise(look);
      lab.scale.setScalar(easeOut(range(t, 1.9, 2.3)) + 0.001);
      sunAt(scene, V(60 * (g / 100), 0, -10 * g / 100), 4 + g, [-2, 6, 5]);
      const k = easeInOut(range(t, 0.4, 2.9));
      placeV(c, [lerp(-2.5, -60, k), lerp(1.4, 40, k), lerp(5, 150, k)], [lerp(0.2, 95, k), lerp(0.6, 10, k), lerp(0, -10, k)], 1.3);
      return { dof: { focus: c.position.distanceTo(V(lerp(0, 95, k), 0, 0)), aperture: 0.0008 * (1 - k), maxblur: 0.005 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 13: weight x1,000,000 vs strength x10,000 ============
function shotBars({ makeStage }) {
  const scene = beach(makeStage, { seed: 18 }); warmSky(scene, 0.5);
  const wb = bar(2.2, 1, 0xd8262a); wb.position.set(-2.0, 0, 0); scene.add(wb);
  const sb = bar(2.2, 1, 0x2f7fd0); sb.position.set(2.0, 0, 0); scene.add(sb);
  const wl = signCard('WEIGHT ×1,000,000', 2.5, 0.42, '#ffffff', '#d8262a', 64); wl.position.set(-2.0, 0.45, 1.16); scene.add(wl);
  const sl = signCard('STRENGTH ×10,000', 2.5, 0.42, '#ffffff', '#2f7fd0', 64); sl.position.set(2.0, 0.45, 1.16); scene.add(sl);
  const p = prof(); p.root.position.set(0, 0, 2.4); scene.add(p.root);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const hw = 0.001 + 150 * Math.pow(range(t, 0.7, 2.2), 2.2);
      const hs = 0.001 + 1.5 * easeOut(range(t, 2.6, 3.4));
      wb.scale.y = Math.max(0.001, hw); sb.scale.y = hs;
      wl.position.y = 0.45 + Math.min(hw, 1.0); sl.position.y = 0.45 + Math.min(hs, 1.0);
      wl.scale.setScalar(easeOut(range(t, 0.6, 0.9)) + 0.001); sl.scale.setScalar(easeOut(range(t, 2.4, 2.7)) + 0.001);
      const up = smooth(range(t, 1.0, 2.0)) * (1 - smooth(range(t, 2.4, 3.0)));
      const lookR = smooth(range(t, 2.4, 3.0));
      p.root.rotation.y = lerp(-0.3, 0.3, lookR) + Math.PI;
      standPose(p, t, { neck: [-0.6 * up, 0, 0], head: [-0.3 * up, 0, 0] }); p.setMouth(0.5 * up + 0.2 * lookR); p.surprise(up);
      sunAt(scene, V(0, 0, 0), 8);
      const back = 1 - smooth(range(t, 2.3, 3.0));
      const ly = lerp(1.4, Math.min(Math.max(1.4, hw * 0.8), 14), back);
      placeV(c, [0, 1.6, 10.5 + 0.4 * Math.min(ly, 14) * back], [-0.6 * back, ly, 0], 1.55);
      return { dof: { focus: 9, aperture: 0.0002, maxblur: 0.003 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 14: it could never push through sand (red ripple, shake) ============
function shotStuck({ makeStage }) {
  const scene = beach(makeStage, { seed: 19, bigDune: false }); warmSky(scene, 0.6);
  const dm = new THREE.MeshStandardMaterial({ color: 0xe9d3a2, roughness: 0.95 });
  const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), dm); dune.scale.set(40, 22, 40); dune.position.set(60, -2, 0); dune.receiveShadow = true; dune.castShadow = true; scene.add(dune);
  const rip = rippleOverlay(dune);
  const w = earthworm(2, 0.06, { n: 110 }); w.scale.setScalar(100); w.position.set(-182, 0, 0); scene.add(w);
  const P = puffs(26, { speed: 10, up: 0.9, size: 2.2, grow: 2.2, life: 1.8, seed: 5 }); scene.add(P);
  const c = bigCam(34);
  const S = t => t < 0.6 ? t : 0.6 + (t - 0.6) * 0.55;
  return {
    scene, camera: c,
    update(t) {
      const s = S(t);
      const push = kf(s, [[0, 0], [0.55, 1], [0.75, 0.85], [1.1, 1], [1.3, 0.8]], u => u * u * (3 - 2 * u));
      const sq = 1 - 0.12 * smooth(range(s, 0.5, 0.7)) * (1 - smooth(range(s, 0.9, 1.3)));
      w.pose(u => [u * 2 * (0.97 + 0.03 * push) + 0.0, 0, Math.sin(u * 5 - t * 2) * 0.1 * (1 - u) + 0.06 * Math.sin(u * 14) * smooth(range(s, 0.55, 0.8)) * u], sq);
      w.position.x = -182 + 8 * push;
      rip.material.uniforms.uCenter.value.set(-0.93, 0.36, 0); rip.material.uniforms.uRadius.value = 0.7 * easeOut(range(s, 0.5, 1.1));
      rip.material.uniforms.uAmp.value = smooth(range(s, 0.5, 0.6)) * (1 - smooth(range(s, 1.0, 1.3))); rip.material.uniforms.uTime.value = s; rip.material.uniforms.uRings.value = 70; rip.material.uniforms.uSpot.value = 0.06;
      P.position.set(22, 3, 0); P.update((s - 0.55) / 0.6);
      sunAt(scene, V(10, 0, 0), 40, [-2, 6, 5]);
      const sh = shake(t, 6 * smooth(range(s, 0.52, 0.6)) * (1 - smooth(range(s, 0.8, 1.2))), 4);
      placeV(c, [-40 + sh[0] * 20, 22 + sh[1] * 20, 95], [8, 6, 0], 1.6);
      return { dof: { focus: 70, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 15: real giant worms stay small, wet and underground ============
function shotUnder({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 }); scene.add(grassWorld(200, 13));
  const W = 4.4, H = 2.2, D = 1.6;
  const blk = soilBlock(W, H, D); blk.position.set(0, H, 0); scene.add(blk);
  const pathXY = u => [-1.4 + u * 2.6, H - 1.1 + 0.25 * Math.sin(u * 5.5)];
  const pts = []; for (let i = 0; i <= 40; i++) { const [x, y] = pathXY(-0.08 + i / 40 * 1.16); pts.push(V(x, y, D / 2 + 0.005)); }
  const tun = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.085, 10), new THREE.MeshStandardMaterial({ color: 0x1e120a, roughness: 1 })); tun.scale.z = 1; scene.add(tun);
  const w = earthworm(2, 0.05); scene.add(w);
  const dropM = new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.02, transparent: true, opacity: 0.8, clearcoat: 1 });
  const r = rng(6); const drops = []; for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02 + r() * 0.015, 12, 10), dropM); const [x, y] = pathXY(r()); d.position.set(x + (r() - 0.5) * 0.3, y + 0.1 + r() * 0.15, D / 2 + 0.03); scene.add(d); drops.push(d); }
  const ws = glowSprite(0xbfe6ff, 0.08); scene.add(ws);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const off = 0.04 * t;
      w.pose(u => { const uu = u * 0.85 + off; const [x, y] = pathXY(uu); return [x, y - 0.03, D / 2 + 0.1]; });
      ws.position.copy(drops[(Math.floor(t * 2)) % drops.length].position); ws.material.opacity = 0.6 * Math.abs(Math.sin(t * 6));
      sunAt(scene, V(0, 0, 0), 4, [-2, 6, 6]);
      const k = easeInOut(range(t, 0, 3.95));
      placeV(c, [lerp(-1.2, 0.2, k), H + lerp(0.9, 0.1, k), lerp(6.4, 4.6, k)], [lerp(-0.2, 0, k), H + lerp(-0.5, -0.85, k), 0], 1.7);
      return { dof: { focus: c.position.distanceTo(V(0, H - 0.8, D / 2)), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 16: monsters live only on the big screen (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = beach(makeStage, { seed: 4 }); warmSky(scene, 0.9);
  const scr = driveInScreen(14, 7); scr.position.set(0, 0, -16); scene.add(scr);
  const a = mia(); a.root.position.set(-0.55, 0, 2); scene.add(a.root);
  const b = sam(); b.root.position.set(0.55, 0, 2.1); scene.add(b.root);
  const ta = popcorn(); scene.add(ta); const tb = popcorn(); scene.add(tb);
  const tiny = earthworm(2, 0.05); tiny.scale.setScalar(0.12); tiny.position.set(-0.05, 0, 3.0); scene.add(tiny);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const turn = smooth(range(t, 1.2, 1.8));
      a.root.rotation.y = Math.PI + 0.2 - (Math.PI - 0.2) * 0.35 * turn; b.root.rotation.y = Math.PI - 0.2 + (Math.PI - 0.2) * 0.35 * turn;
      const down = smooth(range(t, 2.4, 3.2));
      standPose(a, t, { neck: [-0.08 + 0.45 * down, 0, 0] }); standPose(b, t + 1, { neck: [-0.08 + 0.45 * down, 0, 0] });
      holdTub(a, ta, 'r', t); holdTub(b, tb, 'l', t);
      a.setMouth(0.3 * Math.max(0, Math.sin(t * 8)) * turn * (1 - down) + 0.4 * down); b.setMouth(0.4 * down);
      tiny.pose(u => [u * 2, 0, Math.sin(u * 7 - t * 4) * 0.1]);
      sunAt(scene, V(0, 0, -4), 18);
      const k = easeInOut(range(t, 0, 8.3));
      placeV(c, [lerp(3.4, 6.5, k), lerp(1.5, 2.6, k), lerp(8, 12, k)], [lerp(0, -0.4, k), lerp(2.4, 4.2, k), lerp(0, -6, k)], 1.35);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 2)), aperture: 0.0003, maxblur: 0.003 }, bloom: 0.35 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.29, build: shotHook },
  { start: 3.29, end: 6.74, build: shotBump },
  { start: 6.74, end: 9.04, build: shotAustralia },
  { start: 9.04, end: 12.92, build: shotTape },
  { start: 12.92, end: 15.04, build: shotGrownup },
  { start: 15.04, end: 16.76, build: shotDesert },
  { start: 16.76, end: 20.94, build: shotSkin },
  { start: 20.94, end: 24.36, build: shotDry },
  { start: 24.36, end: 26.71, build: shotRun },
  { start: 26.71, end: 31.24, build: shotTuck },
  { start: 31.24, end: 33.93, build: shotDive },
  { start: 33.93, end: 36.96, build: shotHundred },
  { start: 36.96, end: 41.87, build: shotBars },
  { start: 41.87, end: 43.79, build: shotStuck },
  { start: 43.79, end: 47.74, build: shotUnder },
  { start: 47.74, end: DURATION + 1, build: shotEnd },
];
