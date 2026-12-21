import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cloud, globe, starField, beachWorld, puffs, sparks } from './props.js';
import { booster, ship, stack, tower, statue, chopsticks, flame, hangars, CZ, R } from './rocketprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-21: "SpaceX Will Try to Catch a Whole Rocket Today"
// Original cartoon characters and generic props only (no logos, no real people).
// Big scenes: 1 unit = 10 m. Human scenes: 1 unit = 1 m.
// ======================================================================
export const CAPTIONS = [
  [0.16, 'Today'],
  [0.98, 'SpaceX will try'],
  [2.14, 'to catch a rocket'],
  [3.26, 'taller than the'],
  [4.05, 'Statue of Liberty'],
  [5.55, 'Both halves'],
  [6.60, 'With giant chopsticks'],
  [8.50, 'Starship is'],
  [9.40, '124 m tall'],
  [11.81, 'The statue'],
  [12.62, 'torch and all'],
  [13.39, 'is 93 m'],
  [15.00, 'Most rockets'],
  [15.71, 'fly only once'],
  [16.98, 'But SpaceX built'],
  [18.10, 'a tower with'],
  [18.83, 'two huge arms'],
  [20.60, 'First'],
  [21.11, 'the 72 m booster'],
  [22.65, 'falls back'],
  [23.71, 'about 6.5 minutes'],
  [24.98, 'after launch'],
  [26.05, 'Engines fire'],
  [26.82, 'and the arms close'],
  [28.25, 'They first did that'],
  [29.26, 'in 2024'],
  [30.85, 'Then the ship'],
  [31.46, 'circles Earth'],
  [32.23, 'for almost a day'],
  [33.70, 'glides home'],
  [34.51, 'through the heat'],
  [35.15, 'of re-entry'],
  [35.88, 'and the arms'],
  [36.53, 'catch it too'],
  [37.79, 'Last month'],
  [38.47, 'that worked'],
  [38.96, 'for the first time'],
  [39.78, 'But never both'],
  [41.06, 'on the same flight'],
  [42.48, 'If today works'],
  [43.34, 'a whole orbital'],
  [44.40, 'rocket comes home'],
  [45.38, 'for the first time'],
  [46.84, 'Catch it'],
  [47.47, 'refuel it'],
  [48.05, 'fly again'],
  [49.37, 'Chopsticks'],
  [50.04, 'for a skyscraper', 51.6],
  [51.9, '2 CATCHES. 1 FLIGHT.', 56.5],
];
export const DURATION = 56.5;
export const FADES = [[16.72, 16.88, 16.94, 17.12]];

function shk(t, a, seed = 0) { return { x: a * (Math.sin(t * 61 + seed) * 0.6 + Math.sin(t * 97 + seed * 3) * 0.4), y: a * (Math.sin(t * 73 + seed * 2) * 0.6 + Math.sin(t * 89 + seed * 5) * 0.4) }; }
function placeV(c, pos, look, vmul = 1, roll = 0) {
  if (window.VERT && vmul !== 1) pos = look.map((l, i) => l + (pos[i] - l) * vmul);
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
function cheerPose(h, t, k, ph = 0) {
  const w = Math.sin(t * 10 + ph) * 0.15 * k;
  h.setPose({ ...STAND, lSh: [-2.6 * k, 0, 0.3 + w], rSh: [-2.6 * k, 0, -0.3 - w], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], chest: [idle(t), 0, 0], drop: -0.03 * Math.abs(Math.sin(t * 8 + ph)) * k });
}
function sunAt(scene, c, size = 8, dir = [-3, 6, 4], far = 140) {
  const k = scene.userData.key, d = V(...dir).normalize().multiplyScalar(far * 0.45);
  k.position.copy(c).add(d); k.target.position.copy(c); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = far; sc.updateProjectionMatrix();
  k.shadow.normalBias = 0.02 * size / 3;
}
function bigCam(fov = 34) { const c = cam(fov); c.far = 2000; c.near = 0.05; return c; }
function label(text, w, h, bg, fg) {
  return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; let f = H * 0.62; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W * 0.9) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true });
}
function calendar(top, big, foot, col = '#d8262a') {
  return card(1.4, 1.6, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(0, 0, W, H * 0.26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.15}px Cap, sans-serif`; g.fillText(top, W / 2, H * 0.19); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.4}px Cap, sans-serif`; g.fillText(big, W / 2, H * 0.66); let ff = H * 0.1; g.font = `700 ${ff}px Cap, sans-serif`; while (g.measureText(foot).width > W * 0.9) { ff *= 0.95; g.font = `700 ${ff}px Cap, sans-serif`; } g.fillStyle = col; g.fillText(foot, W / 2, H * 0.89); }, { frame: '#333333', px: 768, emissive: true });
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
function skyMix(scene, a, b, k) { const u = scene.userData.sky.material.uniforms; ['top', 'mid', 'horizon', 'floorC'].forEach((n, i) => u[n].value.set(a[i]).lerp(new THREE.Color(b[i]), k)); }
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
const DUSK = [0x22346e, 0x6a5aa0, 0xffa068, 0xf0b890];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
function spaceStage(makeStage) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x03081c, 0x081230, 0x0c1838, 0x03081c); hideGround(scene); lights(scene, 0.15, 0.2);
  scene.userData.sky.add(starField(1100, 70, 3));
  scene.userData.key.intensity = 3.2; scene.environmentIntensity = 0.25;
  return scene;
}

// ---------- our own characters ----------
function kid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function mia() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function eng() { return makeHuman('plain', { cloth: 0xe0632a, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0xffffff, skin: 0xe8b090 }); }

// ---------- the launch site (big scale) ----------
function site(makeStage, { dusk = 0 } = {}) {
  const scene = makeStage({ shadowSize: 12 });
  skyMix(scene, DAY, DUSK, dusk); hideGround(scene);
  const w = beachWorld(400); scene.add(w);
  scene.add(hangars(3));
  const r = rng(7); for (let i = 0; i < 6; i++) { const cl = cloud(3 + r() * 3, i + 2); cl.position.set(-60 + i * 25 + r() * 10, 22 + r() * 14, -70 - r() * 40); scene.add(cl); }
  const tw = tower(); scene.add(tw);
  scene.userData.key.intensity = lerp(2.3, 1.7, dusk);
  return { scene, tw };
}
// global time helpers for the booster catch (shots 8-9)
const A_B = 9.0; // carriage height when catching the booster
function boosterY(T) { const e = clamp((T - 20.6) / (27.0 - 20.6)); return (A_B - 6.35) + 36 * (1 - e) ** 2.2; }

// ============ SHOT 1: hook. the launch site, full stack on the mount ============
function shotHook({ makeStage }) {
  const { scene, tw } = site(makeStage);
  const st = stack(); st.position.set(0, tw.mountTop, CZ); scene.add(st);
  tw.setArms(1, 13.6);
  const k1 = kid(); k1.root.scale.setScalar(0.1); k1.root.position.set(4.2, 0, 24.5); scene.add(k1.root);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      k1.root.rotation.y = Math.PI + 0.35;
      standPose(k1, t, { rSh: [-2.2, 0, -0.2], rEl: [-0.4, 0, 0], neck: [-0.35, 0, 0] });
      sunAt(scene, V(0, 6, CZ), 14, [-4, 6, 5]);
      const k = easeInOut(range(t, 0, 3.3));
      placeV(c, [lerp(9, 7, k), lerp(1.2, 1.8, k), lerp(32, 28, k)], [lerp(1.0, 0.4, k), lerp(6.5, 7.2, k), CZ], 1.6);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ---------- comparison stage: rocket on the ground beside the statue ----------
function compare(makeStage) {
  const scene = makeStage({ shadowSize: 10 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(beachWorld(400));
  const st = stack(); st.position.set(1.4, 0, 0); scene.add(st);
  const sh = makeHuman('plain', { beard: false, longHair: true }); const s = statue(sh); s.position.set(-2.6, 0, 0); scene.add(s);
  const r = rng(5); for (let i = 0; i < 5; i++) { const cl = cloud(3 + r() * 2, i + 4); cl.position.set(-50 + i * 25, 20 + r() * 10, -60 - r() * 30); scene.add(cl); }
  return { scene, st, s };
}
function bar(color) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, toneMapped: false })); return m; }

// ============ SHOT 2: taller than the Statue of Liberty ============
function shotVs({ makeStage }) {
  const { scene } = compare(makeStage);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 5, 0), 10, [-3, 6, 6]);
      const k = easeInOut(range(t, 0, 2.3));
      placeV(c, [lerp(-6, -2.5, k), lerp(2, 5, k), lerp(16, 24, k)], [lerp(-2.4, -0.6, k), lerp(5, 6.2, k), 0], 1.5);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 3: both halves, with giant chopsticks (human scale) ============
function shotChop({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.9), new THREE.MeshStandardMaterial({ color: 0xd8604a, roughness: 0.7 })); table.position.set(0, 0.74, 0.35); table.castShadow = table.receiveShadow = true; scene.add(table);
  for (const [x, z] of [[-0.7, 0], [0.7, 0], [-0.7, 0.7], [0.7, 0.7]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), new THREE.MeshStandardMaterial({ color: 0x8a5a3a })); l.position.set(x, 0.36, z); l.castShadow = true; scene.add(l); }
  const sc = 0.045;
  const tb = booster(); tb.scale.setScalar(sc); tb.position.set(-0.05, 0.77, 0.45); scene.add(tb);
  const ts = ship(); ts.scale.setScalar(sc); scene.add(ts);
  const h = kid(); h.root.position.set(0.05, 0, -0.25); scene.add(h.root);
  const ch = chopsticks(0.3); scene.add(ch);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      // ship: first sits on the booster, then is lifted up and to the side
      const lift = easeInOut(range(t, 0.6, 2.2));
      const sp = V(lerp(-0.05, 0.32, lift), 0.77 + 7.2 * sc + lift * 0.28, lerp(0.45, 0.42, lift));
      ts.position.copy(sp); ts.rotation.z = -0.25 * lift;
      // chopstick tips grip the ship at mid height
      const tip = sp.clone().add(V(0.01, 2.4 * sc, 0.0));
      const top = tip.clone().add(V(0.12, 0.2, -0.12));
      standPose(h, t, { lSh: [-0.6, 0, 0.3], lEl: [-1.4, 0, 0], neck: [0.25, -0.1, 0], chest: [0.12, 0, 0] });
      ikArm(h, 'r', top, V(0.6, 0.6, -0.8), V(0, 0, 1));
      h.root.updateMatrixWorld(true); const wp = h.j.rWr.getWorldPosition(V(0, 0, 0));
      ch.position.copy(wp);
      ch.quaternion.setFromUnitVectors(V(0, -1, 0), tip.clone().sub(wp).normalize());
      ch.scale.setScalar(tip.distanceTo(wp) / 0.3);
      ch.set(lerp(0.5, 0.05, smooth(range(t, 0.2, 0.6))));
      h.setMouth(0.3 + 0.4 * lift); h.surprise(0.5 * lift);
      sunAt(scene, V(0, 1, 0.3), 2, [-3, 6, 4], 30);
      const k = easeInOut(range(t, 0, 2.95));
      placeV(c, [lerp(1.1, 0.8, k), lerp(1.45, 1.5, k), lerp(2.9, 2.6, k)], [0.1, 1.2, 0.2], 1.25);
      return { dof: { focus: c.position.distanceTo(V(0.1, 1.0, 0.4)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 4: Starship is 124 m tall (tilt up with a growing bar) ============
function shot124({ makeStage }) {
  const { scene } = compare(makeStage);
  const b = bar(0xffc83a); scene.add(b);
  const tick = bar(0xffc83a); scene.add(tick);
  const lab = label('124 m', 3.2, 1.25, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 5, 0), 10, [-3, 6, 6]);
      const g = easeInOut(range(t, 0.2, 2.2)); const hgt = 12.4 * g;
      b.scale.set(0.08, Math.max(0.001, hgt), 0.08); b.position.set(2.4, hgt / 2, 0.3);
      tick.scale.set(1.4, 0.07, 0.07); tick.position.set(1.9, hgt, 0.3);
      lab.position.set(4.4, hgt + 0.2, 0.4); lab.scale.setScalar(0.001 + easeOut(range(t, 1.9, 2.3)));
      const k = easeInOut(range(t, 0, 3.3));
      placeV(c, [lerp(6, 7.5, k), lerp(1.2, 9, k), lerp(14, 20, k)], [1.8, lerp(2.5, 9.5, k), 0], 1.4);
      lab.lookAt(c.position);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 5: the statue, torch and all, is 93 m ============
function shot93({ makeStage }) {
  const { scene } = compare(makeStage);
  const b1 = bar(0xffc83a); b1.scale.set(0.08, 12.4, 0.08); b1.position.set(2.4, 6.2, 0.3); scene.add(b1);
  const t1 = bar(0xffc83a); t1.scale.set(1.4, 0.07, 0.07); t1.position.set(1.9, 12.4, 0.3); scene.add(t1);
  const l1 = label('124 m', 3.2, 1.25, '#ffc83a', '#1a1a1a'); l1.position.set(4.4, 12.6, 0.4); scene.add(l1);
  const b2 = bar(0xffffff); scene.add(b2);
  const t2 = bar(0xffffff); scene.add(t2);
  const l2 = label('93 m', 2.9, 1.25, '#ffffff', '#1a1a1a'); scene.add(l2);
  const gap = bar(0xd8262a); scene.add(gap);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 5, 0), 10, [-3, 6, 6]);
      const g = easeInOut(range(t, 0.2, 1.6)); const hgt = 9.3 * g;
      b2.scale.set(0.08, Math.max(0.001, hgt), 0.08); b2.position.set(-4.4, hgt / 2, 0.3);
      t2.scale.set(5.6, 0.06, 0.06); t2.position.set(-1.6, hgt, 0.3); t2.visible = g > 0.02;
      l2.position.set(-6.2, hgt + 0.2, 0.4); l2.scale.setScalar(0.001 + easeOut(range(t, 1.5, 1.9)));
      const gk = easeOut(range(t, 2.0, 2.6)); gap.scale.set(0.12, Math.max(0.001, 3.1 * gk), 0.12); gap.position.set(1.2 + 0.0, 9.3 + 1.55 * gk, 0.9); gap.visible = gk > 0.01;
      const k = easeInOut(range(t, 0, 3.2));
      placeV(c, [lerp(-1, -0.6, k), lerp(7, 7.5, k), lerp(26, 24, k)], [-0.6, 6.4, 0], 1.6);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: 25, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 6: most rockets fly only once (a spent stage falls into the sea) ============
function shotOnce({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 }); sky(scene, ...DAY); hideGround(scene);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(600, 64), new THREE.MeshStandardMaterial({ color: 0x2a98cf, roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  const stg = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 }), bm = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4, 32), wm); stg.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.4, 32), bm); band.position.y = 1.2; stg.add(band);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.4), bm); const a = i * Math.PI / 2; f.position.set(Math.cos(a) * 0.35, -1.7, Math.sin(a) * 0.35); f.rotation.y = -a; stg.add(f); }
  stg.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(stg);
  const sp = puffs(40, { color: 0xffffff, speed: 5, up: 2.2, size: 0.6, grow: 2.5, life: 1.4, seed: 4 }); scene.add(sp);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const tImp = 1.05; const e = clamp(t / tImp);
      stg.position.set(lerp(-3, 0, e), lerp(14, 1.2, e * e), 0); stg.rotation.set(0.3, 0, lerp(0.9, 1.35, e) + t * 0.4);
      if (t > tImp) { stg.position.y = 1.2 - (t - tImp) * 1.6; stg.position.x = (t - tImp) * 0.6; }
      stg.visible = stg.position.y > -2.5;
      sp.position.set(0, 0, 0); sp.update(t - tImp);
      sunAt(scene, V(0, 2, 0), 8, [-3, 6, 4]);
      const s = shk(t - tImp, 0.12 * (1 - range(t, tImp, tImp + 0.5)) * (t > tImp ? 1 : 0), 3);
      placeV(c, [7 + s.x, 2.4 + s.y, 14], [0, lerp(4, 1.8, smooth(range(t, 0, 1.1))), 0], 1.4);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 7: but SpaceX built a tower with two huge arms ============
function shotTower({ makeStage }) {
  const { scene, tw } = site(makeStage);
  const e1 = eng(); e1.root.scale.setScalar(0.1); e1.root.position.set(1.6, 0, 5.2); scene.add(e1.root);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      tw.setArms(lerp(0, 1, easeInOut(range(t, 1.6, 3.2))), lerp(4, 11, easeInOut(range(t, 0.2, 2.6))));
      e1.root.rotation.y = -0.3; standPose(e1, t, { rSh: [-2.5, 0, -0.3], rEl: [-0.2, 0, 0], neck: [-0.4, 0, 0] }); e1.setMouth(0.4);
      sunAt(scene, V(0, 7, 1), 12, [-4, 6, 5]);
      const k = easeInOut(range(t, 0, 3.6));
      placeV(c, [lerp(8, 10, k), lerp(1.5, 7, k), lerp(14, 15, k)], [0, lerp(5, 9, k), CZ], 1.5);
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 8: the 72 m booster falls back (~6.5 min after launch) ============
function shotFall({ makeStage }) {
  const { scene, tw } = site(makeStage);
  const b = booster(); scene.add(b);
  const fl = flame(2.0, 0.22); b.add(fl);
  const tag = label('6.5 MIN', 3.0, 1.1, '#ffc83a', '#1a1a1a'); scene.add(tag);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t, T) {
      const y = boosterY(T); b.position.set(0, y, CZ); b.rotation.z = 0.35 * (1 - smooth(range(T, 20.6, 24.8)));
      fl.set(smooth(range(T, 24.2, 24.6)), T);
      tw.setArms(1, A_B);
      tag.position.set(-2.8, y + 4.8, CZ + 1); tag.scale.setScalar(0.001 + easeOut(range(T, 23.7, 24.1)) * (1 - range(T, 25.5, 25.7)));
      sunAt(scene, V(0, y * 0.5 + 3, CZ), 14 + y * 0.3, [-4, 6, 5], 260);
      const f = smooth(range(T, 20.6, 26.05));
      const look = V(0, y + 3.6, CZ);
      placeV(c, [lerp(5, 9, f), lerp(y - 3, Math.max(4, y + 1), f), CZ + lerp(14, 20, f)], [look.x, look.y, look.z], 1.4);
      tag.lookAt(c.position);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.5 + 0.5 * fl.scale.y };
    },
  };
}

// ============ SHOT 9: engines fire, and the arms close (slow motion catch) ============
function shotCatch({ makeStage }) {
  const { scene, tw } = site(makeStage);
  const b = booster(); scene.add(b);
  const fl = flame(2.0, 0.22); b.add(fl);
  const sk = [1, -1].map((s, i) => { const p = sparks(70, { speed: 2.2, spread: 1.2, gravity: -3, life: 0.8, size: 0.06, seed: 3 + i, dir: V(s, 0.3, 0) }); scene.add(p); return p; });
  const c = bigCam(34);
  const TC = 27.0;
  return {
    scene, camera: c,
    update(t, T) {
      // slow motion between 26.6 and 27.6
      const y = boosterY(T); b.position.set(0, y, CZ);
      fl.set(1 - smooth(range(T, 27.05, 27.4)), T);
      const close = easeInOut(range(T, 26.2, 27.0));
      tw.setArms(lerp(1, 0.02, close), A_B);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; sk[i].position.set(s * (R + 0.15), A_B + 0.1, CZ); sk[i].update?.(T - TC); }
      sunAt(scene, V(0, 8, CZ), 8, [-4, 6, 5]);
      const s = shk(T - TC, 0.06 * (T > TC ? 1 - range(T, TC, TC + 0.6) : 0), 7);
      const k = easeInOut(range(t, 0, 2.2));
      placeV(c, [lerp(5.5, 4.6, k) + s.x, lerp(7.8, 8.3, k) + s.y, CZ + lerp(7, 5.6, k)], [0, lerp(8.4, 8.9, k), CZ], 1.3);
      return { dof: { focus: 7, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 10: they first did that in 2024 (human scale, cheering) ============
function shot2024({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  const cal = calendar('OCTOBER', '2024', 'FIRST BOOSTER CATCH'); cal.position.set(0, 2.85, -0.8); scene.add(cal);
  const hs = [kid(), mia(), eng()]; const xs = [-1.2, 0.0, 1.25];
  hs.forEach((h, i) => { h.root.position.set(xs[i], 0, 0.3 + (i % 2) * 0.25); h.root.rotation.y = -xs[i] * 0.25; scene.add(h.root); });
  const cf = sparks(90, { speed: 2.4, spread: 1.6, gravity: -2.5, life: 1.6, size: 0.04, seed: 9, color: [1, 0.85, 0.3], dir: V(0, 1, 0) }); cf.position.set(0, 2.4, -0.4); scene.add(cf);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cal.scale.setScalar(0.001 + easeOut(range(t, 0.1, 0.45)));
      hs.forEach((h, i) => { cheerPose(h, t, smooth(range(t, 0.2 + i * 0.1, 0.6 + i * 0.1)), i * 1.7); h.setMouth(0.7); });
      cf.update?.(t - 0.9);
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 4], 30);
      const k = easeInOut(range(t, 0, 2.6));
      placeV(c, [lerp(-0.6, 0.5, k), lerp(1.6, 1.7, k), lerp(7.0, 6.4, k)], [0, 1.9, 0], 1.6);
      return { dof: { focus: c.position.distanceTo(V(0, 1.4, 0.3)), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 11: the ship circles Earth for almost a day ============
function shotOrbit({ makeStage }) {
  const scene = spaceStage(makeStage);
  const e = globe(2.2, { axis: false }); scene.add(e);
  const s = ship(); s.scale.setScalar(0.12); scene.add(s);
  const tag = label('~22 HOURS', 2.0, 0.6, '#ffc83a', '#1a1a1a'); scene.add(tag);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      e.spin.rotation.y = t * 0.15;
      const a = 0.4 + t * 0.55, rr = 2.75;
      const P = V(Math.cos(a) * rr, 0.25, -Math.sin(a) * rr); s.position.copy(P);
      const tan = V(-Math.sin(a), 0, -Math.cos(a)); s.quaternion.setFromUnitVectors(V(0, 1, 0), tan);
      const k1 = scene.userData.key; k1.position.set(-20, 6, 14); k1.target.position.set(0, 0, 0); k1.target.updateMatrixWorld();
      tag.position.set(P.x + 0.2, 1.0, P.z); tag.scale.setScalar(0.001 + easeOut(range(t, 1.3, 1.6)));
      const k = easeInOut(range(t, 0, 2.85));
      const n = P.clone().setY(0).normalize(); placeV(c, [P.x + n.x * 2.2 + 0.6, lerp(1.0, 0.8, k), P.z + n.z * 2.2 + 0.9], [P.x * 0.7, 0.05, P.z * 0.7], 1.3);
      tag.lookAt(c.position);
      return { dof: { focus: 6, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 12: glides home through the heat of re-entry ============
function shotReentry({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 }); hideGround(scene);
  sky(scene, 0x0a1030, 0x30306a, 0xff8a4a, 0x401c30); lights(scene, 0.35, 0.4);
  const s = ship(); s.rotation.x = -Math.PI / 2; scene.add(s); // belly (-z in ship frame) faces down, nose to -z
  const gl = [];
  for (let i = 0; i < 7; i++) { const g = glowSprite(i % 2 ? 0xff6a2a : 0xffb060, 2.2 + (i % 3) * 0.6); g.position.set(0, -0.55, -0.4 - i * 0.7); scene.add(g); gl.push(g); }
  const pl = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pl.scale.set(0.9, 0.35, 3.2); pl.position.set(0, -0.6, -2.4); scene.add(pl);
  const sk = sparks(120, { speed: 6, spread: 0.6, gravity: 0, life: 0.7, size: 0.05, seed: 6, color: [1, 0.6, 0.25], dir: V(0, 0.4, 1) });
  scene.add(sk);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      s.position.set(0, Math.sin(t * 9) * 0.02, 0);
      gl.forEach((g, i) => { g.material.opacity = 0.55 + 0.25 * Math.sin(t * 30 + i * 2); });
      pl.material.opacity = 0.4 + 0.1 * Math.sin(t * 40);
      sk.position.set(0, -0.5, -2.0); sk.update?.((t * 1.4) % 0.7);
      scene.userData.key.position.set(-4, 6, 5); scene.userData.key.intensity = 1.6;
      const k = easeInOut(range(t, 0, 2.2));
      placeV(c, [lerp(7, 6.2, k), lerp(-0.6, 0.4, k), lerp(-1.5, 0.6, k)], [0, -0.2, -2.6], 1.3);
      return { dof: { focus: 7, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 13: and the arms catch it too ============
const A_S = 11.0;
function shotShipCatch({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.25 });
  const s = ship(); scene.add(s);
  const fl = flame(1.3, 0.2); s.add(fl);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const e = clamp(t / 1.0);
      s.position.set(0, (A_S - 4.0) + 6 * (1 - e) ** 2, CZ);
      fl.set(1 - smooth(range(t, 1.05, 1.3)), t);
      tw.setArms(lerp(1, 0.02, easeInOut(range(t, 0.35, 1.0))), A_S);
      sunAt(scene, V(0, 10, CZ), 8, [-4, 5, 6]);
      const sh = shk(t - 1.0, 0.05 * (t > 1 ? 1 - range(t, 1, 1.5) : 0), 2);
      placeV(c, [6.5 + sh.x, 9.5 + sh.y, CZ + 7.5], [0, 11.2, CZ], 1.3);
      return { dof: { focus: 9, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 14: last month, that worked for the first time ============
function shotNov({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.35 });
  const s = ship(); s.position.set(0, A_S - 4.0, CZ); scene.add(s);
  tw.setArms(0.02, A_S);
  const cal = calendar('NOVEMBER', '2026', 'FIRST SHIP CATCH', '#2f6bd0'); cal.scale.setScalar(2.2); scene.add(cal);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 8, CZ), 10, [-4, 5, 6]);
      cal.position.set(-4.2, 9.4, CZ + 2); cal.scale.setScalar(0.001 + 2.2 * easeOut(range(t, 0.1, 0.45)));
      const k = easeInOut(range(t, 0, 2.0));
      placeV(c, [lerp(3, 1, k), lerp(8, 9, k), CZ + lerp(17, 16, k)], [-1.4, 9.8, CZ], 1.5);
      cal.lookAt(c.position);
      return { dof: { focus: 16, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 15: but never both on the same flight ============
function shotNever({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.45 });
  const b = booster(); scene.add(b);
  const s = ship(); s.position.set(-3.5, 12, CZ + 0.5); s.rotation.z = 0.25; scene.add(s);
  const lb = label('BOOSTER', 3.6, 1.0, '#ffffff', '#1a1a1a'); scene.add(lb);
  const ls = label('SHIP', 2.4, 1.0, '#ffffff', '#1a1a1a'); scene.add(ls);
  const q = label('SAME FLIGHT?', 6.0, 1.3, '#d8262a', '#ffffff'); scene.add(q);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      b.position.set(0, A_B - 6.35, CZ); tw.setArms(0.02, A_B);
      s.position.y = 12 + Math.sin(t * 1.5) * 0.15;
      lb.position.set(3.2, 6.5, CZ + 1); lb.scale.setScalar(0.001 + easeOut(range(t, 0.2, 0.5)));
      ls.position.set(-5.5, 13.5, CZ + 0.6); ls.scale.setScalar(0.001 + easeOut(range(t, 0.5, 0.8)));
      q.position.set(-1.0, 15.0, CZ + 3); q.scale.setScalar(0.001 + easeOut(range(t, 1.3, 1.6))); q.rotation.z = 0.05 * Math.sin(t * 4);
      sunAt(scene, V(-1, 8, CZ), 13, [-4, 5, 6]);
      const k = easeInOut(range(t, 0, 2.7));
      placeV(c, [lerp(2, 1, k), lerp(9, 10, k), CZ + lerp(25, 27, k)], [-1, 10.5, CZ], 1.6);
      [lb, ls, q].forEach(x => x.lookAt(c.position));
      return { dof: { focus: 25, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 16: if today works, a whole rocket comes home ============
const A_W = 13.6;
function shotWhole({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.6 });
  const b = booster(); b.position.set(0, tw.mountTop, CZ); scene.add(b);
  const s = ship(); scene.add(s);
  const fl = flame(1.3, 0.2); s.add(fl);
  const k1 = kid(), k2 = mia(); [k1, k2].forEach((h, i) => { h.root.scale.setScalar(0.1); h.root.position.set(2.4 + i * 0.25, 0, 14 + i * 0.2); h.root.rotation.y = Math.PI + 0.3; scene.add(h.root); });
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const e = clamp(t / 2.0);
      s.position.set(0, (A_W - 4.0) + 9 * (1 - e) ** 2, CZ);
      fl.set(1 - smooth(range(t, 2.05, 2.3)), t);
      tw.setArms(lerp(1, 0.02, easeInOut(range(t, 1.3, 2.0))), A_W);
      [k1, k2].forEach((h, i) => cheerPose(h, t, smooth(range(t, 2.1, 2.5)), i * 2));
      sunAt(scene, V(0, 7, CZ), 15, [-4, 4, 6]);
      const k = easeInOut(range(t, 0, 4.36));
      placeV(c, [lerp(4.5, 7.5, k), lerp(1.0, 3.0, k), CZ + lerp(16, 19, k)], [lerp(1.2, 0.5, k), lerp(9, 7.6, k), CZ], 1.6);
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 17: catch it, refuel it, fly again ============
function shotAgain({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.15 });
  const st = stack(); scene.add(st);
  const fl = flame(5, 0.7); st.add(fl);
  const vent = puffs(30, { color: 0xffffff, speed: 1.0, up: 0.4, size: 0.4, grow: 2, life: 1.2, seed: 8, opacity: 0.8 }); scene.add(vent);
  const smoke = puffs(60, { color: 0xf2efe8, speed: 6, up: 0.15, size: 1.2, grow: 3, life: 2.2, seed: 2 }); scene.add(smoke);
  const fuel = label('FUEL', 1.3, 0.5, '#2f6bd0', '#ffffff'); scene.add(fuel);
  const c = bigCam(34);
  const TL = 1.25;
  return {
    scene, camera: c,
    update(t) {
      const up = t > TL ? 0.9 * (t - TL) ** 2 : 0;
      st.position.set(0, tw.mountTop + up, CZ);
      tw.setArms(1, 13.6);
      fl.set(smooth(range(t, TL - 0.25, TL)), t);
      vent.position.set(0.5, 9.5, CZ); vent.update(((t) % 1.2));
      vent.visible = t < TL;
      smoke.position.set(0, 0.3, CZ); smoke.update(t - TL + 0.1);
      fuel.position.set(2.2, 6.0, CZ + 1); fuel.scale.setScalar(0.001 + easeOut(range(t, 0.55, 0.85)) * (1 - range(t, 1.2, 1.35)));
      sunAt(scene, V(0, 7, CZ), 14, [-4, 6, 5]);
      const sh = shk(t - TL, 0.08 * (t > TL ? 1 : 0), 4);
      placeV(c, [8 + sh.x, 3 + sh.y, CZ + 18], [0, lerp(7, 9, smooth(range(t, TL, 2.5))), CZ], 1.6);
      fuel.lookAt(c.position);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.4 + 0.6 * fl.scale.y };
    },
  };
}

// ============ SHOT 18: chopsticks, for a skyscraper (+ end title) ============
function shotEnd({ makeStage }) {
  const { scene, tw } = site(makeStage, { dusk: 0.85 });
  const b = booster(); b.position.set(0, tw.mountTop, CZ); scene.add(b);
  const s = ship(); s.position.set(0, A_W - 4.0, CZ); scene.add(s);
  tw.setArms(0.02, A_W);
  const lamps = []; for (let i = 0; i < 5; i++) { const g = glowSprite(0xfff0c0, 0.8); g.position.set(0.6, 2 + i * 3, 0.6); scene.add(g); lamps.push(g); }
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 7, CZ), 15, [-5, 3, 6]);
      lamps.forEach((g, i) => { g.material.opacity = 0.6 + 0.3 * Math.sin(t * 3 + i); });
      const k = easeInOut(range(t, 0, 7.1));
      placeV(c, [lerp(3.5, -6, k), lerp(11, 6, k), CZ + lerp(9, 26, k)], [0, lerp(11.5, 7.5, k), CZ], 1.6);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.26, build: shotHook },
  { start: 3.26, end: 5.55, build: shotVs },
  { start: 5.55, end: 8.50, build: shotChop },
  { start: 8.50, end: 11.81, build: shot124 },
  { start: 11.81, end: 15.00, build: shot93 },
  { start: 15.00, end: 16.94, build: shotOnce },
  { start: 16.94, end: 20.60, build: shotTower },
  { start: 20.60, end: 26.05, build: shotFall },
  { start: 26.05, end: 28.25, build: shotCatch },
  { start: 28.25, end: 30.85, build: shot2024 },
  { start: 30.85, end: 33.70, build: shotOrbit },
  { start: 33.70, end: 35.88, build: shotReentry },
  { start: 35.88, end: 37.79, build: shotShipCatch },
  { start: 37.79, end: 39.78, build: shotNov },
  { start: 39.78, end: 42.48, build: shotNever },
  { start: 42.48, end: 46.84, build: shotWhole },
  { start: 46.84, end: 49.37, build: shotAgain },
  { start: 49.37, end: DURATION + 1, build: shotEnd },
];
