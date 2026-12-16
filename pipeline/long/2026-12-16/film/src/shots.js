import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, sparks, rippleOverlay, card, canvasTex, sandWorld, wrightFlyer, launchRail, flatCap, bicycle, coin, hammer, stopwatch, jumboJet, rocket, puffs, windStreaks, shed, rod } from './props.js';
import { rng } from './textures.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-16: "The First Flight Was Shorter Than a Jumbo Jet's Wings"
// ======================================================================
export const CAPTIONS = [
  [0.19, 'The first airplane'],
  [1.61, 'flight ever'],
  [2.53, 'was shorter than'],
  [3.54, 'the wings'],
  [4.16, 'of a jumbo'],
  [5.33, 'jet'],
  [5.92, 'In December 1903'],
  [7.77, 'two bicycle makers'],
  [9.07, 'Wilbur and Orville'],
  [10.30, 'Wright'],
  [10.86, 'took their flyer'],
  [11.80, 'to the dunes'],
  [12.53, 'near Kitty Hawk'],
  [13.80, 'They flipped a coin'],
  [14.63, 'to pick the first'],
  [15.69, 'pilot'],
  [16.14, 'Wilbur won the toss'],
  [17.71, 'But his plane'],
  [18.58, 'stalled'],
  [19.10, 'and dove into'],
  [20.12, 'the sand'],
  [20.87, 'After repairs'],
  [21.81, 'it was Orville\'s'],
  [22.86, 'turn'],
  [23.27, 'On December 17'],
  [24.58, 'in a strong'],
  [25.58, 'wind'],
  [26.12, 'he flew for 12'],
  [27.19, 'seconds'],
  [27.79, 'and 120 feet'],
  [29.74, 'They flew three'],
  [30.85, 'more times'],
  [31.70, 'Wilbur\'s last flight'],
  [33.07, 'lasted 59 seconds'],
  [34.26, 'and went 852'],
  [35.90, 'feet'],
  [36.72, 'Then a gust'],
  [37.52, 'flipped the flyer'],
  [38.75, 'It never flew'],
  [39.88, 'again'],
  [40.48, 'Yet 66 years'],
  [41.68, 'later'],
  [42.36, 'Neil Armstrong carried'],
  [43.69, 'pieces of it'],
  [44.46, 'all the way'],
  [45.37, 'to the Moon'],
  [46.35, 'Not bad for a flight'],
  [47.55, 'shorter than a jumbo'],
  [48.93, 'jet\'s wings', 50.11],
  [50.6, 'FIRST FLIGHT · 1903', 55.8],
];
export const DURATION = 55.8;
export const FADES = [[17.45, 17.66, 17.74, 17.95]];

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

// ---------- the brothers ----------
const SUIT = { shoes: true, collar: 0xf4f1ea, tie: 0x15151a };
function wilbur() {
  const h = makeHuman('plain', { ...SUIT, cloth: 0x2f3238, hair: 0x4a3a2c, beard: false, skin: 0xe0a585 });
  const cap = flatCap(0x55585e); h.j.head.add(cap);
  return h;
}
function orville() {
  const h = makeHuman('plain', { ...SUIT, cloth: 0x3d3328, hair: 0x5a3a24, beard: 0x4a2e1c, tie: 0x5a1a1a });
  const P = h.parts; if (P.goat) P.goat.visible = false; if (P.stub) P.stub.visible = false; if (P.mst) P.mst.scale.set(1.5, 1.5, 1.1);
  const cap = flatCap(0x7a6247); h.j.head.add(cap);
  return h;
}
function lifesaver() {
  const h = makeHuman('plain', { shoes: true, cloth: 0x1f2b4a, hair: 0x222222, beard: 0x333333, collar: 0x1f2b4a, shirt: false });
  return h;
}
// lay a pilot prone on the lower wing of a flyer
function addPilot(fl, who) {
  const h = who === 'w' ? wilbur() : orville();
  h.root.position.copy(fl.pilotSpot); h.root.position.y += 0.15;
  h.root.rotation.x = Math.PI / 2;
  fl.add(h.root);
  h.setPose({ neck: [-0.75, 0, 0], head: [-0.35, 0, 0], lSh: [-1.35, 0, 0.25], rSh: [-1.35, 0, -0.25], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], lAn: [0.9, 0, 0], rAn: [0.9, 0, 0] });
  return h;
}
// flyer transform: nose along +x (yaw = PI/2), pitch nose-up positive
function setFly(f, x, y, z, pitch = 0, roll = 0, yaw = Math.PI / 2) { f.position.set(x, y, z); f.rotation.set(-pitch, yaw, roll, 'YXZ'); }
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

// ============ SHOT 1: hook. The Flyer skims over the sand ============
function shotHookFly({ makeStage }) {
  const scene = beach(makeStage);
  const fl = wrightFlyer(); scene.add(fl); const pilot = addPilot(fl, 'o');
  const wind = windStreaks(50, [40, 5, 22], V(-1, 0, 0), { speed: 16, seed: 2 }); scene.add(wind);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const x = -4 + 3.0 * t, y = 1.1 + 0.18 * Math.sin(t * 1.3);
      setFly(fl, x, y, 0, 0.04 * Math.sin(t * 1.1 + 0.5), 0.03 * Math.sin(t * 0.9));
      fl.spin(t); wind.position.x = x; wind.update(t);
      pilot.setMouth(0);
      sunAt(scene, V(x, 0, 0), 10);
      const k = easeInOut(range(t, 0, 3.6));
      placeV(c, [x + lerp(11, 7.5, k), lerp(1.7, 2.3, k), lerp(15, 12, k)], [x + 0.8, 1.9, 0], 1.35);
      return { dof: { focus: c.position.distanceTo(V(x, 1.8, 0)), aperture: 0.0006, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 2: shorter than a jumbo jet's wings ============
function shotJet({ makeStage }) {
  const scene = beach(makeStage, { bigDune: false });
  const jet = jumboJet(); scene.add(jet);
  const fl = wrightFlyer(); fl.scale.setScalar(1); scene.add(fl);
  const ZL = 46, X0 = -32, X1 = X0 + 36.6;
  const red = new THREE.MeshBasicMaterial({ color: 0xe0302a }), wht = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dashes = [];
  for (let x = X0; x < 32; x += 1.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 1.0), x < X1 ? red : wht); m.position.set(x + 0.5, 0.05, ZL); scene.add(m); dashes.push(m); }
  const poleM = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: 0.4 });
  for (const x of [X0, 32]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 12, 12), poleM); p.position.set(x, 6, ZL - 14); p.castShadow = true; scene.add(p); }
  const endPole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 7, 12), new THREE.MeshStandardMaterial({ color: 0xe0302a })); endPole.position.set(X1, 3.5, ZL); endPole.castShadow = true; scene.add(endPole);
  const lab = signCard('120 FT', 9, 3.2, '#e0302a', '#ffffff', 150); lab.position.set(X1 - 18.3, 2.4, ZL + 1); scene.add(lab);
  const lab2 = signCard('JUMBO JET WINGS', 22, 3.0, '#ffc83a', '#1a1a1a', 72); lab2.position.set(0, 15.5, ZL - 14); scene.add(lab2);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(64, 0.35, 0.35), poleM); bar.position.set(0, 12, ZL - 14); scene.add(bar);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0.15, 2.0));
      const x = lerp(X0, X1, k);
      setFly(fl, x, 0.2 + 3.0 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0), ZL, 0.05 * Math.cos(Math.PI * k), 0, Math.PI / 2 - 0.55);
      fl.spin(t, k < 1 ? 1 : 0.2);
      dashes.forEach(d => { d.visible = d.position.x < x || d.material === wht && t > 2.0; });
      endPole.visible = t > 1.9; endPole.scale.y = easeOut(range(t, 1.9, 2.2)) + 0.001; endPole.position.y = 3.5 * endPole.scale.y;
      lab.visible = t > 1.95; lab.scale.setScalar(easeOut(range(t, 1.95, 2.25)) + 0.001);
      lab2.scale.setScalar(easeOut(range(t, 0.3, 0.7)) + 0.001);
      sunAt(scene, V(0, 0, 20), 60, [-2, 6, 5]);
      const kc = easeInOut(range(t, 0, 2.4));
      placeV(c, [lerp(-5, 0, kc), lerp(15, 13, kc), lerp(112, 102, kc)], [lerp(-3, 0, kc), 6, 14], 1.85);
      return { dof: { focus: 90, aperture: 0, maxblur: 0 }, bloom: 0.25 };
    },
  };
}

// ============ SHOT 3: December 1903, two bicycle makers ============
function shotShop({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-3, 6, 5] });
  const brick = canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#9a4a34'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9b89a'; for (let y = 0; y < H; y += 32) { g.fillRect(0, y, W, 4); for (let x = (y / 32) % 2 ? 0 : 32; x < W; x += 64) g.fillRect(x, y, 4, 32); } const r = rng(3); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,20,10' : '200,120,90'},0.15)`; g.fillRect(r() * W, r() * H, 30, 10); } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.3), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 })); wall.position.set(0, 2.5, -1.2); wall.receiveShadow = true; scene.add(wall);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 4), new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 0.9 })); walk.position.set(0, 0.04, 0.8); walk.receiveShadow = true; scene.add(walk);
  // shop window + door
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshPhysicalMaterial({ color: 0x2a3a4a, roughness: 0.05, metalness: 0.3, clearcoat: 1 })); win.position.set(-2.3, 1.6, -1.04); scene.add(win);
  const win2 = win.clone(); win2.position.x = 2.3; scene.add(win2);
  const M = materials();
  for (const x of [-2.3, 2.3]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.05), M.woodDark); fr.position.set(x, 1.6, -1.07); scene.add(fr); }
  const sign = signCard('WRIGHT CYCLE CO.', 3.6, 0.6, '#1f3a2a', '#f2d27a', 66); sign.position.set(0, 3.05, -1.0); scene.add(sign);
  const cal = card(0.62, 0.72, (g, W, H) => {
    g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, W, H); g.fillStyle = '#b5302a'; g.fillRect(0, 0, W, H * 0.26);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 70px Cap, sans-serif'; g.fillText('DECEMBER', W / 2, H * 0.18);
    g.fillStyle = '#222'; g.font = '700 170px Cap, sans-serif'; g.fillText('1903', W / 2, H * 0.66);
    g.fillStyle = '#555'; g.font = '700 44px Cap, sans-serif'; g.fillText('DAYTON, OHIO', W / 2, H * 0.88);
  }, { frame: 'wood' });
  cal.position.set(0, 2.25, -1.0); scene.add(cal);
  const bike = bicycle(); bike.rotation.y = Math.PI / 2; bike.position.set(0, 0.08, 0.3); scene.add(bike);
  const bike2 = bicycle(); bike2.rotation.y = Math.PI / 2 + 0.25; bike2.position.set(-2.4, 0.08, -0.6); scene.add(bike2);
  const w = wilbur(); w.root.position.set(-0.85, 0.08, 0.35); w.root.rotation.y = 0.35; scene.add(w.root);
  const o = orville(); o.root.position.set(0.85, 0.08, 0.35); o.root.rotation.y = -0.35; scene.add(o.root);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      standPose(w, t, { neck: [0.02, 0.15, 0], head: [0, 0.1, 0] });
      standPose(o, t + 1, { neck: [0.02, -0.15, 0], head: [0, -0.1, 0] });
      w.root.updateMatrixWorld(true); o.root.updateMatrixWorld(true);
      ikArm(w, 'l', V(-0.27, 1.05, 0.68), w.root.localToWorld(V(0.7, 0.9, -0.4)), V(0, 0, 1));
      ikArm(o, 'r', V(0.25, 1.05, 0.68), o.root.localToWorld(V(-0.7, 0.9, -0.4)), V(0, 0, 1));
      const talk = t > 3.1 ? 1 : 0;
      w.setMouth(0.25 * Math.max(0, Math.sin(t * 9)) * talk); o.setMouth(0.3 * smooth(range(t, 3.6, 4.0)));
      const k = easeInOut(range(t, 0, 4.94));
      placeV(c, [lerp(0.5, 0.15, k), lerp(1.75, 1.7, k), lerp(5.6, 4.6, k)], [0, lerp(1.9, 1.8, k), 0], 1.45);
      return { dof: { focus: c.position.distanceTo(V(0, 1.6, 0.35)), aperture: 0.0012, maxblur: 0.005 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 4: to the dunes near Kitty Hawk ============
function shotCamp({ makeStage }) {
  const scene = beach(makeStage, { seed: 5 });
  const rail = launchRail(); rail.rotation.y = Math.PI / 2; rail.position.set(-2, 0, 0); scene.add(rail);
  const fl = wrightFlyer(); setFly(fl, -1.2, 0.12, 0); scene.add(fl);
  const hut = shed(); hut.position.set(-9, 0, -9); hut.rotation.y = 0.4; scene.add(hut);
  const hut2 = shed(4, 3.5, 2.3); hut2.position.set(-15, 0, -6); hut2.rotation.y = 0.2; scene.add(hut2);
  const sp = post(2.2); sp.position.set(7.5, 0, 6.5); scene.add(sp);
  const sign = signCard('KITTY HAWK', 1.9, 0.5, '#f4ead2', '#2a2018', 100); sign.position.set(7.5, 2.0, 6.55); sign.rotation.y = -0.25; scene.add(sign);
  const w = wilbur(); scene.add(w.root); const o = orville(); scene.add(o.root);
  const wind = windStreaks(30, [40, 4, 20], V(-1, 0, 0), { speed: 12, seed: 7, opacity: 0.4 }); wind.position.set(0, 0, 2); scene.add(wind);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      wind.update(t);
      const d = 1.1 * t;
      w.root.position.set(2.0 + d, 0, 4.6); w.root.rotation.y = Math.PI / 2 - 0.15; walkPose(w, d * 4.2, 0.35);
      o.root.position.set(3.0 + d, 0, 5.4); o.root.rotation.y = Math.PI / 2 - 0.15; walkPose(o, d * 4.2 + 1.7, 0.35, { neck: [0, -0.4, 0] });
      o.setMouth(0.25 * Math.max(0, Math.sin(t * 8)));
      fl.spin(0, 0);
      sunAt(scene, V(2, 0, 2), 14);
      const k = easeInOut(range(t, 0, 2.94));
      placeV(c, [lerp(13, 11, k), lerp(2.2, 2.8, k), lerp(19, 16, k)], [lerp(2.5, 3.5, k), 1.5, 1.5], 1.5);
      return { dof: { focus: c.position.distanceTo(V(3.5, 1.4, 4.5)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 5: they flipped a coin ============
function shotCoin({ makeStage }) {
  const scene = beach(makeStage, { seed: 5 });
  const fl = wrightFlyer(); setFly(fl, -4, 0.12, -9, 0, 0, Math.PI / 2 + 0.3); scene.add(fl);
  const w = wilbur(); w.root.position.set(-0.5, 0, 0); w.root.rotation.y = 0.95; scene.add(w.root);
  const o = orville(); o.root.position.set(0.5, 0, 0); o.root.rotation.y = -0.95; scene.add(o.root);
  const cn = coin(0.06); scene.add(cn);
  const glint = glowSprite(0xffffff, 0.12); scene.add(glint);
  const c = cam(34);
  const A = V(0.17, 1.12, 0.15), B = V(-0.17, 1.12, 0.15);
  return {
    scene, camera: c,
    update(t) {
      // slow-motion arc 0.3 .. 2.3
      const u = range(t, 0.3, 2.3);
      const p = A.clone().lerp(B, u); p.y += 0.95 * 4 * u * (1 - u);
      cn.position.copy(t < 0.3 ? A : t > 2.3 ? B : p);
      cn.rotation.set(t < 2.3 ? t * 11 : 0, 0.3, 0); if (t >= 2.3) cn.rotation.set(-Math.PI / 2 + 0.25, 0, 0);
      glint.position.copy(cn.position).add(V(0.02, 0.03, 0.04)); glint.material.opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 11));
      const flick = smooth(range(t, 0.05, 0.3));
      const cheer = easeOut(range(t, 2.45, 2.9));
      standPose(o, t, { neck: [-0.1 - 0.35 * Math.sin(Math.PI * u), -0.2, 0], head: [-0.1, 0, 0] });
      standPose(w, t + 2, { neck: [-0.1 - 0.35 * Math.sin(Math.PI * u) - 0.1 * cheer, 0.2, 0], head: [-0.05, 0, 0] });
      o.root.updateMatrixWorld(true); w.root.updateMatrixWorld(true);
      ikArm(o, 'r', A.clone().add(V(0.02, -0.07 + 0.05 * flick, 0)), o.root.localToWorld(V(-0.7, 0.9, -0.4)), V(0, 1, 0));
      const catchP = B.clone().add(V(-0.02, -0.07, 0));
      const wHand = t < 2.45 ? w.root.localToWorld(V(-0.26, 0.86, 0.12)).lerp(catchP, smooth(range(t, 1.4, 2.2))) : catchP.clone().lerp(w.root.localToWorld(V(-0.3, 1.95, 0.15)), cheer);
      ikArm(w, 'r', wHand, w.root.localToWorld(V(-0.8, 0.9, -0.4)), V(0, 1, 0));
      if (t >= 2.45) { w.root.updateMatrixWorld(true); cn.position.copy(w.j.rWr.localToWorld(V(0, -0.09, 0.07))); }
      w.setMouth(0.15 + 0.6 * cheer); o.setMouth(0.1); o.surprise(0); w.surprise(0);
      sunAt(scene, V(0, 0, 0), 4);
      const k = easeInOut(range(t, 0, 3.9));
      placeV(c, [lerp(0.15, 0.05, k), lerp(1.5, 1.6, k), lerp(2.6, 2.2, k)], [0, lerp(1.45, 1.6, k) + 0.15 * Math.sin(Math.PI * u), 0], 1.35);
      return { dof: { focus: c.position.distanceTo(cn.position), aperture: 0.004, maxblur: 0.008 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 6: but his plane stalled and dove into the sand ============
function shotStall({ makeStage }) {
  const scene = beach(makeStage, { seed: 8 });
  const rail = launchRail(); rail.rotation.y = Math.PI / 2; rail.position.set(-2, 0, 0); scene.add(rail);
  const fl = wrightFlyer(); scene.add(fl); const pilot = addPilot(fl, 'w');
  const sand = puffs(40, { speed: 5, up: 0.8, size: 0.6, grow: 2.2, life: 2.0, seed: 3 }); scene.add(sand);
  const sand2 = puffs(25, { speed: 3, up: 1.4, size: 0.35, grow: 1.5, life: 1.4, seed: 9, color: 0xd9bf8c }); scene.add(sand2);
  const o = orville(); o.root.position.set(1, 0, 6.5); o.root.rotation.y = 0.3; scene.add(o.root);
  const c = bigCam(34);
  // slow-motion time remap: real 0..3.16 -> story time
  const S = t => t < 1.2 ? t : 1.2 + (t - 1.2) * 0.55;
  const IMP = 2.25; // story time of impact
  return {
    scene, camera: c,
    update(t) {
      const s = S(t);
      const x = kf(s, [[0, -1], [0.7, 2.2], [1.3, 6.0], [1.7, 8.5], [IMP, 10.5], [3, 10.6]], t => t);
      const y = kf(s, [[0, 0.12], [0.7, 0.2], [1.3, 2.6], [1.7, 3.3], [2.0, 2.4], [IMP, 0.15], [3, 0.12]]);
      const pitch = kf(s, [[0, 0], [0.7, 0.05], [1.2, 0.42], [1.55, 0.5], [1.9, -0.25], [IMP, -0.42], [IMP + 0.12, -0.2], [3, -0.18]]);
      setFly(fl, x, y, 0, pitch, s > IMP ? 0.06 : 0);
      fl.spin(t, s < IMP ? 1 : Math.max(0, 1 - (s - IMP) * 3));
      sand.position.set(x + 3.2, 0.2, 0); sand.update((s - IMP) / 0.55);
      sand2.position.set(x + 0.5, 0.1, 0); sand2.update((s - IMP - 0.03) / 0.55);
      const hit = smooth(range(s, IMP, IMP + 0.2));
      standPose(o, t, { neck: [0.05, -0.2, 0] });
      o.root.updateMatrixWorld(true);
      if (hit > 0) { const hd = o.j.head.getWorldPosition(V(0, 0, 0)); ikArm(o, 'l', hd.clone().add(V(0.12, 0.12, 0.02)).lerp(o.root.localToWorld(V(0.25, 0.85, 0.05)), 1 - hit), o.root.localToWorld(V(0.8, 1.6, 0)), V(0, 1, 0)); ikArm(o, 'r', hd.clone().add(V(-0.12, 0.12, 0.02)).lerp(o.root.localToWorld(V(-0.25, 0.85, 0.05)), 1 - hit), o.root.localToWorld(V(-0.8, 1.6, 0)), V(0, 1, 0)); }
      o.setMouth(0.7 * hit); o.surprise(hit);
      pilot.setMouth(0.5 * smooth(range(s, 1.5, 1.8)));
      sunAt(scene, V(x, 0, 2), 12);
      const sh = shake(t, 6 * Math.exp(-Math.max(0, s - IMP) * 4) * (s > IMP ? 1 : 0), 3);
      const k = easeInOut(range(t, 0, 3.2));
      placeV(c, [lerp(5, 9, k) + sh[0] * 8, lerp(2.0, 2.4, k) + sh[1] * 8, lerp(19, 17, k)], [lerp(2, x * 0.9, smooth(range(t, 0, 1.5))), 1.3 + 0.75 * y, 0], 1.5);
      return { dof: { focus: c.position.distanceTo(V(x, 1.5, 0)), aperture: 0.0005, maxblur: 0.005 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 7: after repairs, Orville's turn ============
function shotRepair({ makeStage }) {
  const scene = beach(makeStage, { seed: 5 });
  const fl = wrightFlyer(); setFly(fl, 0, 0.12, 0); scene.add(fl);
  const o = orville(); o.root.position.set(4.25, 0, 1.0); o.root.rotation.y = -2.6; scene.add(o.root);
  const w = wilbur(); w.root.position.set(2.6, 0, 2.1); w.root.rotation.y = 2.6; scene.add(w.root);
  const hm = hammer(); scene.add(hm);
  const chips = puffs(12, { speed: 0.6, up: 1, size: 0.02, grow: 1, life: 0.5, seed: 4, color: 0xc89a5a }); scene.add(chips);
  const c = cam(34);
  const TARGET = V(3.45, 0.95, 0.62);
  return {
    scene, camera: c,
    update(t) {
      // three taps, then he turns to us with a grin
      const tap = t < 1.6 ? Math.abs(Math.sin(t * Math.PI * 1.9)) : 0;
      const turn = smooth(range(t, 1.5, 2.1));
      o.root.rotation.y = lerp(-2.6, -0.6, turn);
      standPose(o, t, { spine: [0.25 * (1 - turn), 0, 0], neck: [0.3 * (1 - turn), 0, 0], head: [0.05, 0, 0] });
      o.root.updateMatrixWorld(true);
      const hammerAt = TARGET.clone().add(V(0, 0.12 + 0.18 * tap, 0));
      const hand = hammerAt.clone().lerp(o.root.localToWorld(V(-0.28, 1.55, 0.25)), turn);
      ikArm(o, 'r', hand, o.root.localToWorld(V(-0.8, 0.9, -0.5)), V(0, 1, 0));
      if (turn > 0.5) { ikArm(o, 'l', o.root.localToWorld(V(0.05, 1.3, 0.2)), o.root.localToWorld(V(0.7, 1.0, 0)), V(-1, 0, 0)); }
      o.root.updateMatrixWorld(true);
      hm.position.copy(o.j.rWr.localToWorld(V(0, -0.1, 0.03))); hm.quaternion.copy(o.j.rWr.getWorldQuaternion(new THREE.Quaternion())); hm.rotateX(-Math.PI / 2); hm.translateY(-0.12);
      chips.position.copy(TARGET); chips.update(t < 1.6 ? ((t * 1.9) % 1) * 0.6 - 0.05 : -1);
      o.setMouth(0.45 * turn);
      standPose(w, t + 1, { spine: [0.15, 0, 0], neck: [0.25, 0, 0] });
      w.root.updateMatrixWorld(true);
      ikArm(w, 'l', V(3.1, 1.25, 0.95), w.root.localToWorld(V(0.7, 0.9, -0.4)), V(0, 1, 0));
      ikArm(w, 'r', V(2.9, 1.25, 0.95), w.root.localToWorld(V(-0.7, 0.9, -0.4)), V(0, 1, 0));
      sunAt(scene, V(3, 0, 1), 5);
      const k = easeInOut(range(t, 0, 2.4));
      placeV(c, [lerp(6.4, 6.0, k), lerp(1.7, 1.65, k), lerp(4.6, 4.0, k)], [lerp(3.6, 3.9, k), 1.35, lerp(0.9, 1.0, k)], 1.3);
      return { dof: { focus: c.position.distanceTo(o.root.position) + 0.2, aperture: 0.002, maxblur: 0.007 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 8: December 17. 12 seconds, 120 feet (the long shot) ============
function shotFirstFlight({ makeStage }) {
  const scene = beach(makeStage, { seed: 11 });
  const rail = launchRail(); rail.rotation.y = Math.PI / 2; rail.position.set(-2, 0, 0); scene.add(rail);
  const fl = wrightFlyer(); scene.add(fl); const pilot = addPilot(fl, 'o');
  const w = wilbur(); scene.add(w.root);
  const wind = windStreaks(70, [50, 5, 26], V(-1, 0, 0), { speed: 18, seed: 5 }); scene.add(wind);
  const stake = post(2.4); scene.add(stake);
  const flag = signCard('120 FT', 1.5, 0.6, '#e0302a', '#ffffff', 110); scene.add(flag);
  const LAND = 22.5;
  stake.position.set(LAND, 0, 5.2); flag.position.set(LAND, 2.1, 5.25);
  const tripod = new THREE.Group(); { const M = materials(); for (let i = 0; i < 3; i++) { const a = i * 2.1; tripod.add(rod(V(0, 1.3, 0), V(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35), 0.02, M.woodDark)); } const bx = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a1e16 })); bx.position.y = 1.42; tripod.add(bx); }
  tripod.position.set(-4, 0, 9); tripod.rotation.y = -0.6; tripod.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(tripod);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      // rolls along the rail 0.4..1.9, lifts off, flies low and lands at the stake ~6.2
      const x = kf(t, [[0, -1], [0.4, -1], [1.9, 4.5], [6.25, LAND - 2.5], [6.5, LAND - 2.2]], u => u * u * (3 - 2 * u) * 0.5 + u * 0.5);
      const air = smooth(range(t, 1.8, 2.6)) * (1 - smooth(range(t, 5.6, 6.25)));
      const y = 0.12 + air * (2.4 + 0.5 * Math.sin(t * 2.2));
      const pitch = 0.12 * smooth(range(t, 1.6, 2.2)) * (1 - smooth(range(t, 2.6, 3.2))) + 0.06 * Math.sin(t * 2.2 + 1) * air - 0.06 * smooth(range(t, 5.5, 6.0)) * (1 - smooth(range(t, 6.1, 6.4)));
      setFly(fl, x, y, 0, pitch, 0.04 * Math.sin(t * 1.7) * air);
      fl.spin(t);
      // Wilbur runs at the right wingtip, falls behind after lift-off
      const wx = kf(t, [[0, -1.6], [0.4, -1.6], [1.9, 3.8], [3.4, 8.0], [5, 10.4], [6.5, 11.2]], u => u);
      w.root.position.set(wx, 0, 6.6); w.root.rotation.y = Math.PI / 2;
      const runAmp = 0.6 * smooth(range(t, 0.4, 0.8)) * (1 - smooth(range(t, 4.8, 5.6)));
      walkPose(w, wx * 3.4, runAmp, { neck: [-0.1, -0.5 * (1 - runAmp), 0] });
      if (t > 4.8) { w.root.updateMatrixWorld(true); const up = smooth(range(t, 5.0, 5.5)); ikArm(w, 'r', w.root.localToWorld(V(-0.3, lerp(0.9, 1.95, up), 0.15)), w.root.localToWorld(V(-0.8, 1.0, -0.4)), V(0, 1, 0)); }
      w.setMouth(0.2 + 0.5 * smooth(range(t, 2.0, 2.4)));
      pilot.setMouth(0);
      wind.position.x = x; wind.update(t);
      const pop = easeOut(range(t, 4.5, 4.9));
      stake.scale.y = pop + 0.001; stake.position.y = 0; flag.visible = pop > 0.01; flag.scale.setScalar(pop + 0.001);
      sunAt(scene, V(x, 0, 2), 12);
      const k = easeInOut(range(t, 0, 6.47));
      const cx = lerp(x, LAND - 6, smooth(range(t, 4.0, 6.4)));
      placeV(c, [cx + lerp(9, 7, k), lerp(1.6, 2.4, k), lerp(15.5, 17, k)], [cx + 1.2, 1.7, 1.5], 1.4);
      return { dof: { focus: c.position.distanceTo(V(x, 1.5, 2)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 9: three more flights (flags) ============
function shotFour({ makeStage }) {
  const scene = beach(makeStage, { seed: 13 });
  const rail = launchRail(); rail.rotation.y = Math.PI / 2; rail.position.set(-2, 0, 0); scene.add(rail);
  const fl = wrightFlyer(); setFly(fl, -1, 0.12, 0); scene.add(fl);
  const D = [[36.6, '1', -3], [53.3, '2', 2.5], [61, '3', -1], [259.7, '4', 0]];
  const flags = D.map(([x, n, z]) => {
    const g = new THREE.Group(); g.position.set(x + 4, 0, z);
    const big = x > 100 ? 4 : 1.6;
    const p = post(4.2 * big); g.add(p);
    const s = signCard(n, 2.4 * big, 1.8 * big, n === '4' ? '#ffc83a' : '#e0302a', n === '4' ? '#1a1a1a' : '#ffffff', 300);
    s.position.set(0, 3.4 * big, 0.05); g.rotation.y = -1.25; g.add(s); scene.add(g); return g;
  });
  const c = bigCam(26);
  return {
    scene, camera: c,
    update(t) {
      fl.spin(0, 0);
      flags.forEach((g, i) => { const k = easeOut(range(t, 0.15 + i * 0.35, 0.45 + i * 0.35)); g.scale.setScalar(k + 0.001); });
      sunAt(scene, V(30, 0, 0), 40);
      const k = easeInOut(range(t, 0, 1.96));
      placeV(c, [lerp(-6, -4, k), lerp(4, 4.5, k), lerp(14, 12, k)], [lerp(40, 120, k), lerp(4, 9, k), -1], 1.25);
      return { dof: { focus: 60, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 10: Wilbur's last flight: 59 seconds, 852 feet ============
function shotWatch({ makeStage }) {
  const scene = beach(makeStage, { seed: 13 });
  const fl = wrightFlyer(); scene.add(fl); addPilot(fl, 'w');
  const sw = stopwatch(0.09); scene.add(sw);
  const o = orville(); o.root.position.set(0.55, 0, -0.25); o.root.rotation.y = -0.75; scene.add(o.root);
  const far = post(6); far.position.set(-32, 0, -70); scene.add(far);
  const fs = signCard('852 FT', 7, 2.6, '#ffc83a', '#1a1a1a', 130); fs.position.set(-32, 5.2, -69.9); scene.add(fs);
  const c = cam(32); c.far = 900;
  let last = -1;
  const W0 = V(0.02, 1.48, 0.05);
  return {
    scene, camera: c,
    update(t) {
      const sec = 59 * easeOut(range(t, 0.05, 2.45));
      const sq = Math.floor(sec); if (sq !== last) { sw.tex.redraw(sq + (sec >= 58.999 ? 0 : 0)); last = sq; }
      sw.position.copy(W0).add(V(0, 0.005 * Math.sin(t * 2), 0)); sw.rotation.set(0.05, 0.25, 0);
      standPose(o, t, { neck: [0.25, 0.3, 0], head: [0.1, 0.1, 0] });
      o.root.updateMatrixWorld(true);
      ikArm(o, 'r', W0.clone().add(V(0.07, -0.08, -0.03)), o.root.localToWorld(V(-0.8, 0.8, -0.4)), V(0, 1, 0));
      o.setMouth(0.12 * Math.max(0, Math.sin(t * 10)) * (t < 2.4 ? 1 : 0) + 0.35 * smooth(range(t, 2.5, 2.9)));
      // the flyer far behind, flying toward the 852 ft sign
      const fx = lerp(-4, -27, range(t, 0, 4.6)), fy = 0.12 + 2.6 * (1 - smooth(range(t, 3.6, 4.6)));
      setFly(fl, fx, fy, -62, 0, 0, -Math.PI / 2 - 0.2 + Math.PI); fl.rotation.y = -Math.PI / 2 - 0.25 + Math.PI * 0; fl.spin(t, t < 4.6 ? 1 : 0.1);
      fl.rotation.set(-0.02, -Math.PI / 2 - 0.25, 0, 'YXZ');
      sunAt(scene, V(0, 0, -10), 70);
      const rack = smooth(range(t, 2.7, 3.3));
      const k = easeInOut(range(t, 0, 5.02));
      placeV(c, [lerp(0.05, 0.1, k), lerp(1.5, 1.52, k), lerp(0.6, 0.48, k)], [lerp(0.02, -0.06, rack), lerp(1.48, 1.5, rack), 0], 1.15);
      const focus = lerp(c.position.distanceTo(W0), c.position.distanceTo(V(fx, 2, -62)), rack);
      return { dof: { focus, aperture: lerp(0.006, 0.0002, rack), maxblur: 0.012 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 11: a gust flipped the flyer ============
function shotGust({ makeStage }) {
  const scene = beach(makeStage, { seed: 17 });
  const fl = wrightFlyer(); scene.add(fl);
  // invisible disc for the red force ripple on the upper wing
  let wing = null; fl.traverse(m => { if (!wing && m.isMesh && m.geometry.type === 'BoxGeometry' && m.geometry.parameters.width > 12 && m.position.y > 2) wing = m; });
  const rip = rippleOverlay(wing);
  const w = wilbur(); w.root.position.set(4.6, 0, 7.2); w.root.rotation.y = -0.4; scene.add(w.root);
  const o = orville(); o.root.position.set(1.0, 0, 7.8); o.root.rotation.y = -0.1; scene.add(o.root);
  const ls = lifesaver(); ls.root.position.set(-2.6, 0, 7.0); ls.root.rotation.y = 0.4; scene.add(ls.root);
  const wind = windStreaks(90, [44, 6, 26], V(-1, 0, 0), { speed: 26, seed: 9, opacity: 0.6 }); scene.add(wind);
  const sand = puffs(30, { speed: 4, up: 0.5, size: 0.5, grow: 2, life: 1.8, seed: 6 }); scene.add(sand);
  const c = bigCam(34);
  const S = t => t < 0.9 ? t : 0.9 + (t - 0.9) * 0.6; // slow motion through the tumble
  return {
    scene, camera: c,
    update(t) {
      const s = S(t);
      const th = kf(s, [[0, 0], [0.75, 0], [1.25, 0.6], [1.75, 1.9], [2.15, Math.PI - 0.22], [2.4, Math.PI - 0.32]], u => u * u * (3 - 2 * u));
      const lift = Math.sin(Math.PI * range(s, 0.75, 2.15)) * 1.4;
      // rotate about the rear (x = -3), nose up and over backwards
      const R = 3.0;
      const x = -3 + R * Math.cos(th) - 0.0, y = 0.12 + R * Math.sin(th) * 0.9 + lift;
      setFly(fl, x, Math.max(0.12, y), 0, th, 0.18 * Math.sin(th));
      fl.spin(0, 0);
      rip.material.uniforms.uCenter.value.set(0, 0, 0.9); rip.material.uniforms.uRadius.value = 8 * easeOut(range(s, 0.6, 1.3));
      rip.material.uniforms.uAmp.value = smooth(range(s, 0.6, 0.75)) * (1 - smooth(range(s, 1.2, 1.6))); rip.material.uniforms.uTime.value = s; rip.material.uniforms.uRings.value = 4;
      wind.update(t); wind.children.forEach(m => m.material.opacity = 0.25 + 0.45 * smooth(range(s, 0.4, 0.8)));
      sand.position.set(-3, 0.2, 0); sand.update((s - 2.15) / 0.6);
      const shock = smooth(range(s, 0.9, 1.3));
      for (const [h, side] of [[w, 1], [o, -1], [ls, 1]]) {
        standPose(h, t + side, { spine: [-0.08 * shock, 0, 0], neck: [-0.15 * shock, 0, 0] });
        h.root.updateMatrixWorld(true);
        if (shock > 0) { ikArm(h, 'l', h.root.localToWorld(V(0.3, lerp(0.85, 1.75, shock), lerp(0.05, 0.45, shock))), h.root.localToWorld(V(0.8, 1.0, -0.3)), V(0, 1, 0)); ikArm(h, 'r', h.root.localToWorld(V(-0.3, lerp(0.85, 1.75, shock), lerp(0.05, 0.45, shock))), h.root.localToWorld(V(-0.8, 1.0, -0.3)), V(0, 1, 0)); }
        h.setMouth(0.7 * shock); h.surprise(shock);
      }
      sunAt(scene, V(0, 0, 2), 12);
      const sh = shake(t, 4 * smooth(range(s, 1.0, 1.2)) * (1 - smooth(range(s, 1.8, 2.6))) + 3 * Math.exp(-Math.max(0, s - 2.15) * 5) * (s > 2.15 ? 1 : 0), 5);
      const k = easeInOut(range(t, 0, 3.76));
      placeV(c, [lerp(3, 1, k) + sh[0] * 10, lerp(2.6, 3.0, k) + sh[1] * 10, lerp(22, 19, k)], [lerp(0, -1.5, k), 2.0, 2], 1.4);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 2)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 12: 66 years later (a rocket) ============
function shotRocket({ makeStage }) {
  const scene = makeStage({ shadowSize: 30 });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(300, 48), new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.95 })); pad.rotation.x = -Math.PI / 2; pad.receiveShadow = true; scene.add(pad);
  const r = rocket(1); scene.add(r);
  const tower = new THREE.Group(); { const red = new THREE.MeshStandardMaterial({ color: 0xb8452e, roughness: 0.6 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 42, 0.4), red); p.position.set(x * 1.6, 21, z * 1.6); tower.add(p); } for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6), red); b.position.y = 1 + i * 3; tower.add(b); } }
  tower.position.set(-9, 0, -2); tower.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(tower);
  const flame = glowSprite(0xffb050, 10); scene.add(flame);
  const flame2 = glowSprite(0xffffff, 5); scene.add(flame2);
  const smoke = puffs(60, { color: 0xf2f0ec, speed: 16, up: 0.25, size: 3, grow: 2.4, life: 2.4, seed: 2, opacity: 0.95 }); scene.add(smoke);
  const yr = signCard('1969', 6, 2.6, '#1f3a6a', '#ffffff', 220); yr.position.set(14, 9, 8); yr.rotation.y = -0.5; scene.add(yr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const y = 0.7 * Math.max(0, t - 0.2) ** 2 * 1.6;
      r.position.y = y;
      flame.position.set(0, y - 2, 0); flame.scale.setScalar(10 + Math.sin(t * 40) * 0.8); flame2.position.set(0, y - 1.2, 0);
      smoke.position.set(0, 0.5, 0); smoke.update(t + 0.3);
      yr.scale.setScalar(easeOut(range(t, 0.1, 0.4)) + 0.001);
      sunAt(scene, V(0, 0, 0), 30, [-3, 5, 4]);
      const sh = shake(t, 3, 2);
      placeV(c, [24 + sh[0] * 30, 4 + sh[1] * 30, 62], [0, lerp(16, 24, smooth(range(t, 0, 1.9))), 0], 1.25);
      return { dof: { focus: 60, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 13: Armstrong carried pieces of it to the Moon ============
function shotMoon({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 3, 3], sun: 3.2 });
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x000000); u.mid.value.set(0x020308); u.horizon.value.set(0x05070c); u.floorC.value.set(0x3a3a3c);
  scene.environmentIntensity = 0.35;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.15; });
  const moonTex = canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#8e8e8c'; g.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,40,40,0.15)' : 'rgba(230,230,230,0.12)'; g.fillRect(r() * W, r() * H, 3, 3); } for (let i = 0; i < 30; i++) { const x = r() * W, y = r() * H, R = 6 + r() * 30; g.strokeStyle = 'rgba(50,50,50,0.35)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); } });
  moonTex.wrapS = moonTex.wrapT = THREE.RepeatWrapping; moonTex.repeat.set(30, 30);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshStandardMaterial({ map: moonTex, roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; scene.add(gnd);
  const r = rng(9);
  for (let i = 0; i < 18; i++) { const cr = new THREE.Mesh(new THREE.TorusGeometry(1, 0.25, 8, 32), new THREE.MeshStandardMaterial({ color: 0x8a8a88, roughness: 1 })); const s = 0.6 + r() * 3; cr.scale.set(s, s, s * 0.35); cr.rotation.x = -Math.PI / 2; cr.position.set((r() - 0.5) * 60, 0, -4 - r() * 40); cr.receiveShadow = true; scene.add(cr); }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(6, 48, 32), new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (g, W, H) => { g.fillStyle = '#1e5bb8'; g.fillRect(0, 0, W, H); const q = rng(4); g.fillStyle = '#3f8a3c'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(q() * W, H * 0.2 + q() * H * 0.6, 20 + q() * 50, 12 + q() * 30, q() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(q() * W, q() * H, 20 + q() * 40, 4 + q() * 8, 0, 0, 7); g.fill(); } }) }));
  earth.position.set(-14, 26, -90); scene.add(earth);
  const eg = glowSprite(0x6fa8ff, 20); eg.position.copy(earth.position); eg.material.opacity = 0.35; scene.add(eg);
  // lunar module (simple)
  const lm = new THREE.Group(); { const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8a640, metalness: 1, roughness: 0.35 }); const grey = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.5 }); const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.4, 8), gold); base.position.y = 1.6; lm.add(base); const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.0), grey); top.position.y = 3.1; lm.add(top); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; lm.add(rod(V(Math.cos(a) * 1.4, 1.4, Math.sin(a) * 1.4), V(Math.cos(a) * 2.6, 0.1, Math.sin(a) * 2.6), 0.06, grey)); } }
  lm.position.set(4.5, 0, -7); lm.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(lm);
  // astronaut
  const a = makeHuman('plain', { cloth: 0xeeeeee, skin: 0xe8e8e8, shoes: true, beard: false });
  a.root.position.set(0, 0, 0); a.root.rotation.y = 0.25; scene.add(a.root);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.19, 32, 24), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 })); helm.position.set(0, 0.09, -0.01); a.j.head.add(helm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.193, 32, 24, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.18, Math.PI * 0.55), new THREE.MeshPhysicalMaterial({ color: 0xd8a03a, metalness: 1, roughness: 0.08, clearcoat: 1 })); visor.position.copy(helm.position); visor.rotation.y = 0; a.j.head.add(visor);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.22), new THREE.MeshStandardMaterial({ color: 0xe4e4e4, roughness: 0.5 })); pack.position.set(0, 0.25, -0.2); a.j.chest.add(pack);
  a.root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  // the relics: a square of wing muslin and a sliver of propeller wood
  const relic = new THREE.Group();
  const mus = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshStandardMaterial({ color: 0xeee4c8, roughness: 0.9, side: THREE.DoubleSide })); relic.add(mus);
  const wood = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.015), new THREE.MeshStandardMaterial({ color: 0xb88a52, roughness: 0.6 })); wood.position.set(0.01, -0.095, 0.01); relic.add(wood);
  scene.add(relic);
  const rg = glowSprite(0xfff0c0, 0.35); scene.add(rg);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const up = easeInOut(range(t, 0.9, 2.0));
      standPose(a, t * 0.6, { neck: [0.1 + 0.25 * up, -0.1, 0], head: [0.05, 0, 0] });
      a.root.updateMatrixWorld(true);
      const H = a.root.localToWorld(V(-0.22, 0.95, 0.2)).lerp(a.root.localToWorld(V(-0.12, 1.12, 0.5)), up);
      ikArm(a, 'r', H, a.root.localToWorld(V(-0.8, 0.9, -0.3)), V(0, 1, 0));
      a.root.updateMatrixWorld(true);
      relic.position.copy(a.j.rWr.localToWorld(V(0, -0.1, 0.06))).add(V(0, 0.08, 0.02)); relic.rotation.set(-0.15, 0.25, 0.05);
      relic.visible = t > 0.6; relic.scale.setScalar(smooth(range(t, 0.6, 1.0)) + 0.001);
      rg.position.copy(relic.position); rg.material.opacity = smooth(range(t, 1.3, 2.0)) * (0.55 + 0.15 * Math.sin(t * 4));
      const k = easeInOut(range(t, 0, 3.99));
      const tgt = relic.position.clone();
      const look = V(0, 1.45, 0).lerp(tgt, smooth(range(t, 1.0, 2.6)) * 0.6);
      placeV(c, [lerp(1.0, 0.45, k), lerp(1.5, 1.45, k), lerp(4.2, 2.1, k)], [look.x, look.y, look.z], 1.2);
      return { dof: { focus: c.position.distanceTo(look), aperture: 0.002 * k, maxblur: 0.006 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 14: not bad for a flight shorter than a jumbo jet's wings (+ title) ============
function shotEnd({ makeStage }) {
  const scene = beach(makeStage, { seed: 21 });
  const fl = wrightFlyer(); scene.add(fl); addPilot(fl, 'o');
  const jet = jumboJet(); scene.add(jet);
  const rail = launchRail(); rail.rotation.y = Math.PI / 2; rail.position.set(-14, 0, 0); scene.add(rail);
  const wind = windStreaks(40, [40, 5, 20], V(-1, 0, 0), { speed: 14, seed: 3, opacity: 0.4 }); scene.add(wind);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const x = -9 + 3.0 * t, y = 2.2 + 0.25 * Math.sin(t * 1.2);
      setFly(fl, x, y, 0, 0.04 * Math.sin(t), 0.03 * Math.sin(t * 0.8));
      fl.spin(t); wind.position.x = x; wind.update(t);
      // the jet passes high overhead, same direction
      jet.position.set(-150 + 26 * t, 52, -140); jet.rotation.set(0, Math.PI / 2, 0);
      sunAt(scene, V(x, 0, 0), 12);
      const k = easeInOut(range(t, 0, 9.4));
      placeV(c, [x + lerp(6, 3, k), lerp(1.4, 1.1, k), lerp(17, 24, k)], [x + lerp(1, 3, k), lerp(3.2, 6.5, k), 0], 1.15);
      return { dof: { focus: c.position.distanceTo(V(x, y, 0)), aperture: 0.0003, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.54, build: shotHookFly },
  { start: 3.54, end: 5.92, build: shotJet },
  { start: 5.92, end: 10.86, build: shotShop },
  { start: 10.86, end: 13.80, build: shotCamp },
  { start: 13.80, end: 17.71, build: shotCoin },
  { start: 17.71, end: 20.87, build: shotStall },
  { start: 20.87, end: 23.27, build: shotRepair },
  { start: 23.27, end: 29.74, build: shotFirstFlight },
  { start: 29.74, end: 31.70, build: shotFour },
  { start: 31.70, end: 36.72, build: shotWatch },
  { start: 36.72, end: 40.48, build: shotGust },
  { start: 40.48, end: 42.36, build: shotRocket },
  { start: 42.36, end: 46.35, build: shotMoon },
  { start: 46.35, end: DURATION + 1, build: shotEnd },
];
