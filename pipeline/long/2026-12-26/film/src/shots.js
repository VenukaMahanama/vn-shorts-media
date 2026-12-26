import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sparks, puffs, windStreaks } from './props.js';
import { ocean, ride, yacht, flyingBoat, oldRadio, pier, headland, rain, bolt, mapBoard, cityShore, crowd, buoy, flagPole, cabinLamp } from './seaprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-26: "The First Sydney to Hobart Winner Was Feared Lost at Sea"
// Original cartoon characters and generic boats only (no real liveries, logos, sail numbers or likenesses).
// ======================================================================

export const CAPTIONS = [
  [0.24, 'In the very'],
  [1.00, 'first Sydney to Hobart'],
  [2.41, 'yacht race'],
  [3.17, 'the boat that'],
  [4.22, 'won was feared'],
  [5.34, 'lost at sea'],
  [6.32, 'The race set'],
  [6.98, 'sail again this'],
  [7.79, 'Boxing Day'],
  [8.40, 'for the 81st'],
  [9.73, 'time'],
  [10.40, 'Back in 1945'],
  [11.98, '9 yachts left'],
  [12.95, 'Sydney'],
  [13.53, 'heading 628 nautical'],
  [15.23, 'miles south to Hobart'],
  [17.09, 'But on day'],
  [18.04, 'two'],
  [18.52, 'a huge storm'],
  [19.62, 'hit'],
  [20.10, 'Every boat stopped'],
  [21.24, 'or ran for shelter'],
  [22.44, 'except one little'],
  [24.06, 'boat'],
  [24.66, 'Rani'],
  [25.26, 'Its radio was'],
  [26.11, 'broken'],
  [26.62, 'Search planes couldn\'t'],
  [27.71, 'find it'],
  [28.17, 'People feared the worst'],
  [29.93, 'Then'],
  [30.44, 'near Hobart'],
  [31.47, 'a white sail'],
  [32.46, 'appeared'],
  [33.24, 'Rani had won!'],
  [34.57, '6 days'],
  [35.60, '14 hours'],
  [36.86, 'Today'],
  [37.42, 'giant 100-foot yachts'],
  [39.05, 'race the same'],
  [40.11, 'course'],
  [40.74, 'The record?'],
  [41.54, '1 day'],
  [42.20, '9 hours'],
  [43.02, 'set by Comanche'],
  [44.41, 'in 2017'],
  [45.23, 'Almost five times'],
  [46.66, 'faster!'],
  [47.33, 'The first winner'],
  [48.15, 'vanished in a storm'],
  [49.15, 'and still got'],
  [50.09, 'there first', 51.27],
  [51.7, 'LOST AT SEA... AND STILL WON', 56.5],
];
export const DURATION = 56.5;
export const FADES = [[16.86, 16.99, 17.09, 17.24]];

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
function sitPose(h, t, extra = {}) {
  const p = { ...STAND, lHip: [-1.5, 0, 0.08], rHip: [-1.5, 0, -0.08], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], drop: -0.44, ...extra };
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
function bigCam(fov = 34) { const c = cam(fov); c.far = 6000; c.near = 0.1; return c; }
function label(text, w, h, bg, fg) {
  const c = card(w, h, (g, W, H) => { g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, H * 0.18) : g.rect(0, 0, W, H); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; let f = H * 0.62; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W * 0.88) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true });
  c.face.material.fog = false; c.face.material.transparent = true; c.face.material.depthTest = false; c.face.renderOrder = 20;
  c.traverse(o => { o.castShadow = false; }); c.userData.bill = true;
  return c;
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
const STORM = [0x252c36, 0x39434f, 0x5a6470, 0x4a525c];
const DUSK = [0x2a3a7a, 0x7a6ab0, 0xffb07a, 0xf0c0a0];
const SEPIA = [0x6a8ab0, 0x9ab4cc, 0xf0dcb8, 0xe8d6b8];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim, key = null) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); if (key != null) scene.userData.key.intensity = key; }
function pop(t, a, b = a + 0.3) { return 0.001 + easeOut(range(t, a, b)) * (1 + 0.12 * Math.sin(clamp((t - a) / (b - a)) * Math.PI)); }
function q(text = '?', s = 3) { return label(text, s, s, '#ffc83a', '#1a1a1a'); }

function seaScene(makeStage, { palette = DAY, fog = 0xbfe0fa, near = 120, far = 1400, amp = 1, scale = 1, size = 260, seg = 170, deep, light, hemi = 0.75, rim = 1.2, key = 2.3 } = {}) {
  const scene = makeStage({ shadowSize: 20 });
  sky(scene, ...palette); hideGround(scene); lights(scene, hemi, rim, key);
  scene.fog = new THREE.Fog(fog, near, far);
  const oc = ocean({ size, seg, amp, scale, deep, light, farColor: fog });
  scene.add(oc);
  return { scene, oc };
}
// our own sailors (1940s oilskins)
function souwester(h, color = 0xf2c230) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.position.y = 0.07; dome.scale.y = 0.85; h.j.head.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 24), m); brim.position.set(0, 0.07, -0.02); brim.rotation.x = -0.12; h.j.head.add(brim);
}
function sailor(cloth = 0xf2c230, skin = 0xe8b090, hair = 0x6a4a2a) { const h = makeHuman('plain', { cloth, hair, beard: false, shoes: true, skin }); souwester(h, cloth); return h; }
function crewOn(boat, list) { // [x fraction along hull, z, yaw]
  return list.map(([u, z, yaw, cloth, skin], i) => { const h = sailor(cloth, skin); h.root.position.set((u - 0.5) * boat.L, boat.ff(u), z); h.root.rotation.y = yaw; boat.inner.add(h.root); return h; });
}
function rani() { return yacht({ L: 10.7, modern: false, hull: 0xf6f3ea, stripe: 0x1d3f72, bottom: 0xb8402e, sail: 0xfbf8ef }); }
function classic(i) { const hulls = [0x2a5a8a, 0xf0ead8, 0x7a2a2a, 0x2a6a4a, 0xf6f3ea, 0x3a3a4a, 0xd8c8a0, 0x1d3f72]; return yacht({ L: 10 + (i % 3) * 1.6, modern: false, hull: hulls[i % hulls.length], stripe: 0xe8e0c8, sail: [0xfbf8ef, 0xf0e2c0, 0xfbf8ef, 0xe8dcc0][i % 4] }); }
function maxi() { return yacht({ L: 30.5, modern: true, hull: 0x2a2e36, stripe: 0xd8262a, bottom: 0x16181c, deck: 0x4a4e56, sail: 0x3a3e46, sailDark: 0x34383f }); }
function modernBoat(i) { const hulls = [0xffffff, 0x1a4a9a, 0xd8262a, 0xf0c020, 0x2a2e36, 0x3aa0d8, 0xffffff, 0x2a8a5a]; const s = [0xf6f6f0, 0x34383f, 0xf6f6f0, 0x34383f][i % 4]; return yacht({ L: 14 + (i % 3) * 5, modern: true, hull: hulls[i % hulls.length], stripe: 0x1a1a1a, bottom: 0x16181c, deck: 0xd8d8d0, sail: s, sailDark: s }); }

// ============ SHOT 1 (0-3.17): In the very first Sydney to Hobart yacht race ============
function shotHook({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: SEPIA, fog: 0xf0dcb8, amp: 1.2 });
  const b = rani(); scene.add(b);
  const crew = crewOn(b, [[0.12, 0.55, -Math.PI / 2, 0xf2c230, 0xe8b090], [0.2, -0.6, -Math.PI / 2, 0xe8e0d0, 0xc98d6a], [0.75, 0.3, 0, 0x2a4a7a, 0xf0c8a0]]);
  const others = [1, 2, 3].map(i => { const y = classic(i); scene.add(y); return y; });
  const c = bigCam(30);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const x = t * 3.2;
      ride(oc, b, t, x, 0, 0, 0.16);
      crew.forEach((h, i) => { if (i < 2) sitPose(h, t + i, { neck: [0, 0.5, 0] }); else standPose(h, t, { rSh: [-0.6, 0, -0.2] }); h.setMouth(0.1); });
      others.forEach((y, i) => ride(oc, y, t + i, -30 + i * 22 + t * 3, -60 - i * 25, 0, 0.14));
      sunAt(scene, V(x, 3, 0), 16, [-4, 6, 5], 160);
      const e = easeInOut(range(t, 0, 3.2));
      place(c, [x + lerp(30, 21, e), lerp(2.6, 3.2, e), lerp(26, 22, e)], [x - 1, lerp(6, 6.5, e), 0]);
      return { dof: { focus: c.position.distanceTo(b.position), aperture: 0.0002, maxblur: 0.004 }, bloom: 0.5, exposure: 1.02 };
    },
  };
}

// ============ SHOT 2 (3.17-6.32): the boat that won was feared lost at sea ============
function shotLost({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: STORM, fog: 0x4a525c, near: 30, far: 260, amp: 5, scale: 2.0, deep: 0x0e2a3a, light: 0x3a6a7a, hemi: 0.5, rim: 0.5, key: 0.9 });
  const b = rani(); b.main.visible = false; b.boom.visible = false; scene.add(b);
  const rn = rain(1100, [40, 22, 40]); scene.add(rn);
  const bl = bolt(V(-40, 90, -140), V(-30, 0, -140), 5); scene.add(bl);
  const qm = q('?', 4); scene.add(qm);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      ride(oc, b, t, 0, 0, 0.5, 0.25 + 0.12 * Math.sin(t * 2.3));
      const fl = t > 1.9 && t < 2.15 ? 1 : (t > 2.25 && t < 2.35 ? 0.6 : 0);
      bl.visible = fl > 0; bl.material.opacity = fl; bl.glow.material.opacity = fl * 0.7;
      sky(scene, ...(fl ? [0x8a96a8, 0xaab4c4, 0xc8d0dc, 0x8a929c] : STORM));
      qm.position.set(b.position.x, b.position.y + 18, b.position.z); qm.scale.setScalar(pop(t, 1.6, 2.0)); qm.lookAt(c.position);
      const sh = shake(t * 2, 3);
      const e = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(-26, -20, e) + sh[0] * 20, 4 + sh[1] * 20, lerp(26, 22, e)], [0, 5, 0]);
      rn.update(t, c.position);
      return { dof: { focus: 30, aperture: 0, maxblur: 0 }, bloom: fl ? 1.2 : 0.4, exposure: 0.95 + fl * 0.6 };
    },
  };
}

// ============ SHOT 3 (6.32-10.40): The race set sail again this Boxing Day, for the 81st time ============
function shotStart({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DAY, fog: 0xbfe0fa, near: 200, far: 1600, amp: 0.7, size: 360, seg: 160 });
  const shore = cityShore(700, 6); shore.position.set(0, -1.5, -230); scene.add(shore);
  const cr = crowd(260, [300, 8], 3); cr.position.set(0, 2.5, -196); scene.add(cr);
  const fleet = []; const r = rng(9);
  for (let i = 0; i < 12; i++) { const y = modernBoat(i); scene.add(y); fleet.push({ y, x: -90 + i * 16 + (r() - 0.5) * 6, z: -40 + (i % 3) * 22 + (r() - 0.5) * 8, ph: r() * 5 }); }
  for (const x of [-110, 110]) { const bu = buoy(0xff6a1a); bu.position.set(x, 0, -10); bu.scale.setScalar(2); scene.add(bu); }
  const lab = label('81st RACE', 34, 9, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      fleet.forEach(({ y, x, z, ph }) => ride(oc, y, t + ph, x + t * 6, z, 0.25, 0.2));
      cr.update(t, 0.6);
      sunAt(scene, V(0, 0, -20), 120, [-3, 6, 5], 600);
      const e = easeInOut(range(t, 0, 4.1));
      place(c, [lerp(-60, 20, e), lerp(26, 34, e), lerp(120, 105, e)], [lerp(-20, 30, e), 6, -40]);
      lab.position.set(lerp(-20, 30, e) + 10, 42, -40); lab.scale.setScalar(pop(t, 2.05, 2.4)); lab.lookAt(c.position);
      return { dof: { focus: 140, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 4 (10.40-13.53): Back in 1945, 9 yachts left Sydney ============
function shotNine({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: SEPIA, fog: 0xf0dcb8, near: 150, far: 1200, amp: 0.9 });
  const boats = []; for (let i = 0; i < 9; i++) { const y = i === 4 ? rani() : classic(i); scene.add(y); boats.push(y); }
  const yr = label('1945', 22, 9, '#f2e8d0', '#3a2a1a'); scene.add(yr);
  const nums = boats.map((_, i) => { const l = label(String(i + 1), 4, 4, '#ffc83a', '#1a1a1a'); scene.add(l); return l; });
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      boats.forEach((y, i) => { const x = -70 + i * 17 + t * 3.5, z = -10 - Math.abs(i - 4) * 6; ride(oc, y, t + i, x, z, 0, 0.12); nums[i].position.set(x, 19, z); nums[i].scale.setScalar(pop(t, 1.6 + i * 0.1, 1.9 + i * 0.1)); nums[i].lookAt(c.position); });
      sunAt(scene, V(0, 0, -20), 90, [-3, 6, 5], 400);
      const e = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(-10, 10, e), lerp(10, 14, e), lerp(95, 88, e)], [lerp(-5, 10, e), 8, -15]);
      yr.position.set(lerp(-5, 10, e), 33, -15); yr.scale.setScalar(pop(t, 0.1, 0.45)); yr.lookAt(c.position);
      return { dof: { focus: 100, aperture: 0, maxblur: 0 }, bloom: 0.4, exposure: 1.02 };
    },
  };
}

// ============ SHOT 5 (13.53-17.09): heading 628 nautical miles south to Hobart ============
function shotMap({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, 0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa); hideGround(scene);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: 0xcfe0f2, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const mb = mapBoard(6, 7.7); scene.add(mb);
  const toy = yacht({ L: 0.45, modern: false }); toy.scale.setScalar(1); scene.add(toy);
  const nm = label('628 nm', 2.2, 0.75, '#ffc83a', '#1a1a1a'); scene.add(nm);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const prog = easeInOut(range(t, 0.2, 3.3));
      mb.tex.redraw(prog);
      const { p, dir } = mb.routeAt(prog);
      toy.position.copy(p); toy.rotation.y = Math.atan2(-dir.z, dir.x); toy.inner.rotation.set(0.12 + Math.sin(t * 6) * 0.05, 0, Math.sin(t * 5) * 0.04);
      nm.position.set(2.0, 1.2, 0.4); nm.scale.setScalar(pop(t, 1.65, 2.0)); nm.lookAt(c.position);
      sunAt(scene, V(0, 0, 0), 6, [-3, 7, 4], 30);
      const e = easeInOut(range(t, 0, 3.6));
      place(c, [lerp(0.1, -0.1, e), lerp(12.6, 12.0, e), lerp(5.6, 5.2, e)], [lerp(-0.1, -0.2, e), 0, lerp(1.0, 1.2, e)]);
      return { dof: { focus: c.position.distanceTo(V(0.8, 0, -0.5)), aperture: 0.0006, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 6 (17.09-20.10): But on day two, a huge storm hit ============
function shotStorm({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: STORM, fog: 0x4a525c, near: 40, far: 320, amp: 6, scale: 2.4, deep: 0x0c2632, light: 0x3a6a78, hemi: 0.5, rim: 0.5, key: 0.9 });
  const boats = [0, 1, 2, 3].map(i => { const y = i === 1 ? rani() : classic(i + 2); y.main.visible = i === 1 ? false : true; scene.add(y); return y; });
  const rn = rain(1300, [50, 24, 50], { speed: 28, slant: 0.6 }); scene.add(rn);
  const bl = bolt(V(30, 110, -160), V(18, 0, -160), 9); scene.add(bl);
  const bl2 = bolt(V(-60, 110, -200), V(-50, 0, -200), 2); scene.add(bl2);
  const c = bigCam(36);
  const TL = 1.45; // lightning on "a huge storm"
  return {
    scene, camera: c,
    update(t) {
      // slow motion after the strike
      const tt = t < TL ? t : TL + (t - TL) * 0.45;
      const k = smooth(range(t, 0, 1.2));
      oc.amp = lerp(2.5, 6.5, k);
      oc.update(tt);
      boats.forEach((y, i) => ride(oc, y, tt, -30 + i * 20, -10 - (i % 2) * 18, 0.3, 0.3 + 0.15 * Math.sin(tt * 2 + i)));
      const fl = (t > TL && t < TL + 0.25) ? 1 : (t > TL + 0.35 && t < TL + 0.45 ? 0.6 : 0);
      const fl2 = (t > 0.5 && t < 0.62) ? 0.7 : 0;
      bl.visible = fl > 0; bl.material.opacity = fl; bl.glow.material.opacity = fl * 0.7;
      bl2.visible = fl2 > 0; bl2.material.opacity = fl2; bl2.glow.material.opacity = fl2 * 0.6;
      const F = Math.max(fl, fl2);
      sky(scene, ...(F ? [0x8a96a8, 0xaab4c4, 0xc8d0dc, 0x8a929c] : STORM));
      const sh = shake(t * 3, t > TL ? 4 * Math.exp(-(t - TL) * 1.5) + 1 : 1);
      place(c, [lerp(-8, -2, smooth(range(t, 0, 3))) + sh[0] * 30, 3.5 + sh[1] * 30, 48], [-5, 6, -12]);
      rn.update(tt, c.position);
      return { dof: { focus: 55, aperture: 0, maxblur: 0 }, bloom: F ? 1.3 : 0.4, exposure: 0.95 + F * 0.6 };
    },
  };
}

// ============ SHOT 7 (20.10-25.26): Every boat stopped or ran for shelter, except one little boat: Rani ============
function shotShelter({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: STORM, fog: 0x4a525c, near: 40, far: 340, amp: 4.5, scale: 2.2, deep: 0x0c2632, light: 0x3a6a78, hemi: 0.55, rim: 0.5, key: 1.0 });
  const hl = headland(120, 26, 50, 3, 0x3f5a42); hl.position.set(120, 0, -170); scene.add(hl);
  const others = [0, 1, 2, 3].map(i => { const y = classic(i + 4); y.main.visible = false; y.boom.visible = false; y.jib.scale.set(1, 0.5, 1); scene.add(y); return y; });
  const b = rani(); b.main.scale.set(1, 0.6, 1); scene.add(b);
  const rn = rain(1100, [50, 24, 50], { speed: 26, slant: 0.5 }); scene.add(rn);
  const nm = label('RANI', 9, 3.2, '#ffffff', '#1d3f72'); scene.add(nm);
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      others.forEach((y, i) => {
        const turn = smooth(range(t, 0.3 + i * 0.25, 1.8 + i * 0.25));
        const yaw = lerp(-0.2, 0.9, turn);
        const x0 = 0 + i * 16, z0 = -30 - i * 10;
        const d = t * 2.5 * turn;
        ride(oc, y, t + i, x0 + Math.cos(yaw) * d, z0 - Math.sin(yaw) * d, yaw, 0.2);
      });
      const bx = -10 - t * 4, bz = 12 + t * 1.2;
      ride(oc, b, t, bx, bz, Math.PI - 0.3, -0.3 + 0.1 * Math.sin(t * 2.5));
      nm.position.set(bx, b.position.y + 14.5, bz); nm.scale.setScalar(pop(t, 4.5, 4.8)); nm.lookAt(c.position);
      const k = easeInOut(range(t, 1.8, 3.8));
      const look = V(lerp(20, bx, k), lerp(5, 6, k), lerp(-30, bz, k));
      const sh = shake(t * 2, 2);
      place(c, [lerp(-30, bx + 22, k) + sh[0] * 15, lerp(10, 5, k) + sh[1] * 15, lerp(60, bz + 30, k)], [look.x, look.y, look.z]);
      rn.update(t, c.position);
      return { dof: { focus: 40, aperture: 0, maxblur: 0 }, bloom: 0.4, exposure: 0.98 };
    },
  };
}

// ============ SHOT 8 (25.26-26.62): Its radio was broken ============
function shotRadio({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  sky(scene, 0x2a2018, 0x2a2018, 0x2a2018, 0x2a2018); hideGround(scene); lights(scene, 0.35, 0.3, 0.6);
  const room = new THREE.Group(); scene.add(room);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.75 });
  const wall = (w, h, p, r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), wood); m.position.set(...p); m.rotation.set(...r); m.receiveShadow = true; room.add(m); };
  wall(4, 2.4, [0, 1.2, -0.8], [0, 0, 0]); wall(3, 2.4, [-1.4, 1.2, 0.5], [0, Math.PI / 2, 0]); wall(3, 2.4, [1.4, 1.2, 0.5], [0, Math.PI / 2, 0]);
  const flo = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 3), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 })); flo.position.set(0, 0, 0.5); flo.receiveShadow = true; room.add(flo);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.5), wood); shelf.position.set(0.2, 0.95, -0.52); shelf.castShadow = shelf.receiveShadow = true; room.add(shelf);
  const rd = oldRadio(); rd.position.set(0.3, 0.98, -0.55); room.add(rd);
  const sp = sparks(90, { speed: 1.2, spread: 1.2, gravity: -3, life: 0.6, size: 0.012, dir: V(0, 0.5, 1).normalize(), seed: 4 }); sp.position.set(0.3, 1.2, -0.38); room.add(sp);
  const smoke = puffs(10, { color: 0x6a6a6a, speed: 0.2, up: 1.2, size: 0.05, grow: 2.5, life: 1.2, seed: 2, opacity: 0.6 }); smoke.position.set(0.3, 1.36, -0.5); room.add(smoke);
  const lamp = cabinLamp(); lamp.position.set(-0.5, 2.3, 0.0); room.add(lamp);
  const man = sailor(0xf2c230, 0xe8b090); man.root.position.set(-0.35, 0, 0.1); man.root.rotation.y = 0.45; room.add(man.root);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      room.rotation.z = Math.sin(t * 1.8) * 0.07; room.rotation.x = Math.sin(t * 1.3) * 0.03;
      lamp.rotation.z = -room.rotation.z * 2.2;
      const tap = Math.max(0, Math.sin(t * 16)) * (t < 0.9 ? 1 : 0);
      standPose(man, t, { neck: [0.25, 0.3, 0], rSh: [-1.25, 0.2, -0.1], rEl: [-0.7 - 0.35 * tap, 0, 0], lSh: [0.1, 0, 0.3], lEl: [-0.6, 0, 0], chest: [0.12, 0.2, 0] });
      man.setMouth(t > 0.6 ? 0.55 : 0.15); man.surprise(t > 0.6 ? 1 : 0.3);
      rd.dial.material.emissiveIntensity = t < 0.5 ? (Math.sin(t * 50) > 0 ? 1.2 : 0.1) : 0;
      sp.update(t - 0.45); smoke.update(t - 0.5);
      scene.updateMatrixWorld(true);
      sunAt(scene, V(0, 1, 0), 2.5, [-1, 5, 3], 20);
      const e = easeInOut(range(t, 0, 1.4));
      place(c, [lerp(1.0, 0.85, e), lerp(1.55, 1.5, e), lerp(1.75, 1.45, e)], [0.05, 1.2, -0.4], Math.sin(t * 1.8) * 0.04);
      return { dof: { focus: c.position.distanceTo(V(0.15, 1.25, -0.3)), aperture: 0.002, maxblur: 0.006 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 9 (26.62-28.17): Search planes couldn't find it ============
function shotPlane({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: [0x4a5868, 0x6a7888, 0x8a96a2, 0x6a7480], fog: 0x7a8692, near: 60, far: 600, amp: 3.5, scale: 2.2, deep: 0x123444, light: 0x4a7a88, hemi: 0.6, rim: 0.6, key: 1.2 });
  const pl = flyingBoat(1); scene.add(pl);
  const qm = q('?', 8); scene.add(qm);
  const c = bigCam(38);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const x = -40 + t * 45;
      pl.position.set(x, 40 + Math.sin(t) * 1, -20); pl.rotation.set(0.08 * Math.sin(t * 1.5), 0, 0.03);
      pl.props.forEach(p => { p.rotation.x = t * 60; });
      qm.position.set(x + 50, 20, -40); qm.scale.setScalar(pop(t, 0.9, 1.2)); qm.lookAt(c.position);
      sunAt(scene, V(x, 30, -20), 40, [-2, 6, 3], 300);
      place(c, [x - 70, 30, 60], [x + 20, 18, -30]);
      return { dof: { focus: 90, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 10 (28.17-29.93): People feared the worst ============
function shotWorry({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: [0x1e2838, 0x34404e, 0x56606a, 0x3a424c], fog: 0x3a424c, near: 30, far: 260, amp: 1.6, deep: 0x0e2632, light: 0x2e5868, hemi: 0.5, rim: 0.6, key: 0.8 });
  const pr = pier(30, 3.4); pr.rotation.y = Math.PI / 2; pr.position.set(0, 0, 0); scene.add(pr);
  const folk = [
    makeHuman('plain', { cloth: 0x7a3a2a, hair: 0x2a1a12, beard: false, shoes: true, skin: 0xe8b090, longHair: true, skirt: 0x3a3a4a }),
    makeHuman('plain', { cloth: 0x2a3a5a, hair: 0x8a6a4a, beard: 0x8a6a4a, shoes: true, skin: 0xc98d6a, collar: 0xe8e0d0 }),
    makeHuman('plain', { cloth: 0x5a6a3a, hair: 0x15100c, beard: false, shoes: true, skin: 0x8a5a3a }),
  ];
  folk.forEach((h, i) => { h.root.position.set(-1.2 + i * 1.1, pr.top, 0.6 - (i % 2) * 0.5); h.root.rotation.y = Math.PI + (i - 1) * 0.15; scene.add(h.root); });
  const rn = rain(700, [16, 10, 16], { speed: 18, opacity: 0.35 }); scene.add(rn);
  const lamp = cabinLamp(); lamp.position.set(2.2, pr.top + 2.6, 0.4); scene.add(lamp);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); post.position.set(2.2, pr.top + 1.2, 0.4); scene.add(post);
  const c = cam(32); c.far = 3000;
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      folk.forEach((h, i) => { standPose(h, t + i, i === 0 ? { lSh: [-1.6, 0, 0.2], lEl: [-2.2, 0, 0], rSh: [-1.5, 0, -0.2], rEl: [-2.1, 0, 0], neck: [0.1, 0, 0] } : (i === 1 ? { rSh: [-2.4, 0, -0.3], rEl: [-1.6, 0, 0], neck: [-0.05, 0, 0] } : { lSh: [0.1, 0, 0.3], neck: [0.2, 0, 0.1] })); h.setMouth(0.25); h.surprise(0.9); });
      sunAt(scene, V(0, 2, 0), 5, [2, 6, -4], 40);
      const e = easeInOut(range(t, 0, 1.8));
      place(c, [lerp(-0.6, 0.2, e), pr.top + 1.6, -4.2], [lerp(-0.2, 0.1, e), pr.top + 1.45, 0]);
      rn.update(t, c.position);
      return { dof: { focus: 4.3, aperture: 0.002, maxblur: 0.006 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 11 (29.93-33.24): Then, near Hobart, a white sail appeared ============
function shotDawn({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DUSK, fog: 0xf0c0a0, near: 200, far: 1400, amp: 0.6, deep: 0x2a4a7a, light: 0x8a8ab8, hemi: 0.7, rim: 1.0, key: 2.0 });
  const hl = headland(120, 30, 50, 5, 0x4a6a4a); hl.position.set(75, 0, -170); scene.add(hl);
  const b = rani(); scene.add(b);
  const sun = glowSprite(0xffd8a0, 120); sun.material.fog = false; sun.position.set(-200, 25, -600); sun.material.opacity = 0.8; scene.add(sun);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false, fog: false })); disc.position.set(-200, 22, -605); scene.add(disc);
  scene.userData.key.color.set(0xffd0a0);
  const c = bigCam(20);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const bx = lerp(8, -32, smooth(range(t, 0.2, 3.3)));
      ride(oc, b, t, bx, -165, Math.PI, -0.1);
      disc.lookAt(c.position);
      sunAt(scene, V(bx, 0, -165), 20, [-6, 3, -4], 300);
      const e = easeInOut(range(t, 0, 3.3));
      place(c, [lerp(10, 2, e), 3, lerp(40, 20, e)], [lerp(5, -18, e), 7, -165]);
      return { dof: { focus: 190, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 12 (33.24-36.86): Rani had won! 6 days, 14 hours ============
function shotWin({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DAY, fog: 0xbfe0fa, near: 120, far: 1200, amp: 0.4, hemi: 0.8, key: 2.3 });
  const pr = pier(40, 4); pr.rotation.y = Math.PI / 2; pr.position.set(0, 0, -6); scene.add(pr);
  const cr = crowd(70, [26, 2.5], 8); cr.position.set(2, pr.top, -6.6); scene.add(cr);
  const folk = [
    makeHuman('plain', { cloth: 0xe0503a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a, skirt: 0xf0e8d8 }),
    makeHuman('plain', { cloth: 0x2a6a9a, hair: 0x3a2a20, beard: 0x3a2a20, shoes: true, collar: 0xffffff, skin: 0xd9a07a }),
    makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }),
  ];
  folk.forEach((h, i) => { h.root.position.set(-6 + i * 1.3, pr.top, -4.6); scene.add(h.root); });
  const b = rani(); scene.add(b);
  const crew = crewOn(b, [[0.15, 0.5, Math.PI / 2, 0xf2c230, 0xe8b090], [0.3, -0.5, Math.PI / 2, 0xe8e0d0, 0xc98d6a]]);
  const conf = confetti(260, [16, 9, 6], 7); conf.position.set(-4, pr.top + 2, -2); scene.add(conf);
  const lab = label('6 DAYS 14 HRS', 11, 2.6, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const bx = lerp(-2, -6, easeOut(range(t, 0, 3.6)));
      ride(oc, b, t, bx, 3.2, Math.PI, 0.04);
      crew.forEach((h, i) => { cheerPose(h, t, 1, i * 2); h.setMouth(0.7); });
      folk.forEach((h, i) => { cheerPose(h, t, 1, i * 1.7); h.root.rotation.y = 0.2 - i * 0.1; h.setMouth(0.7); });
      cr.update(t, 1);
      if (conf.update) conf.update(t);
      lab.position.set(-3, 9.5, -2); lab.scale.setScalar(pop(t, 1.3, 1.6)); lab.lookAt(c.position);
      sunAt(scene, V(-4, 1, 0), 14, [-3, 6, 5], 100);
      const e = easeInOut(range(t, 0, 3.6));
      place(c, [lerp(10, 6, e), lerp(5, 6.5, e), lerp(22, 19, e)], [-4, lerp(3.5, 5, e), -2]);
      return { dof: { focus: 22, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 13 (36.86-40.74): Today, giant 100-foot yachts race the same course ============
function shotSize({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DAY, fog: 0xbfe0fa, near: 200, far: 1500, amp: 0.8 });
  const r = rani(); scene.add(r);
  const m = maxi(); scene.add(m);
  const crewR = crewOn(r, [[0.15, 0.5, -Math.PI / 2, 0xf2c230, 0xe8b090]]);
  const crewM = crewOn(m, [[0.12, 1.2, -Math.PI / 2, 0xd8262a, 0xc98d6a], [0.18, -1.2, -Math.PI / 2, 0x2a2e36, 0xe8b090], [0.6, 0.8, 0, 0xd8262a, 0x8a5a3a]]);
  const lr = label('35 FT', 14, 4.6, '#ffffff', '#1d3f72'); scene.add(lr);
  const lm = label('100 FT', 20, 6.5, '#ffc83a', '#1a1a1a'); scene.add(lm);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const x = t * 3;
      ride(oc, r, t, x + 12, 8, 0, 0.1); ride(oc, m, t + 1, x - 8, -14, 0, 0.1);
      crewR.concat(crewM).forEach((h, i) => { sitPose(h, t + i, { neck: [0, 0.4, 0] }); });
      lr.position.set(x + 12, 22, 8); lr.scale.setScalar(pop(t, 0.5, 0.8)); lr.lookAt(c.position);
      lm.position.set(x - 8, 51, -14); lm.scale.setScalar(pop(t, 0.7, 1.0)); lm.lookAt(c.position);
      sunAt(scene, V(x, 0, -4), 40, [-3, 6, 5], 200);
      const e = easeInOut(range(t, 0, 3.9));
      place(c, [x + lerp(8, 2, e), lerp(9, 11, e), lerp(84, 78, e)], [x + 2, lerp(19, 22, e), -6]);
      return { dof: { focus: 80, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 14 (40.74-45.23): The record? 1 day, 9 hours, set by Comanche in 2017 ============
function shotRecord({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DAY, fog: 0xbfe0fa, near: 200, far: 1500, amp: 1.4, scale: 1.3, size: 320, seg: 170 });
  const m = maxi(); scene.add(m);
  const crew = crewOn(m, [[0.1, 1.3, -Math.PI / 2, 0xd8262a, 0xc98d6a], [0.16, 1.3, -Math.PI / 2, 0x2a2e36, 0xe8b090], [0.22, 1.3, -Math.PI / 2, 0xd8262a, 0x8a5a3a]]);
  const spray = [0, 1, 2, 3, 4].map(i => { const p = puffs(14, { color: 0xffffff, speed: 6, up: 0.8, size: 0.35, grow: 2.2, life: 0.8, seed: 3 + i, opacity: 0.8 }); scene.add(p); return p; });
  const ws = windStreaks(50, [80, 14, 40], V(-1, 0, 0), { speed: 60, len: 6, opacity: 0.5 }); scene.add(ws);
  const c = bigCam(34); scene.add(c);
  const l1 = label('1 DAY 9 HRS', 5.2, 1.3, '#ffc83a', '#1a1a1a'); c.add(l1); l1.position.set(2.6, 2.4, -12);
  const l2 = label('2017', 2.4, 0.9, '#ffffff', '#1a1a1a'); c.add(l2); l2.position.set(2.6, 1.1, -12);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const x = -60 + t * 16;
      ride(oc, m, t, x, 0, 0, 0.32 + 0.04 * Math.sin(t * 2));
      crew.forEach((h, i) => { sitPose(h, t + i, { neck: [0, 0.3, 0], lSh: [-0.6, 0, 0.3], rSh: [-0.6, 0, -0.3] }); });
      spray.forEach((p, i) => { const ph = (t + i * 0.25) % 1.25; p.position.set(x + 12 - ph * 16 * 0.3, 0.8, -3.2); p.update(ph); });
      ws.position.set(x, 0, 0); ws.update(t);
      l1.scale.setScalar(pop(t, 0.8, 1.1)); l2.scale.setScalar(pop(t, 3.67, 3.95));
      sunAt(scene, V(x, 0, 0), 40, [-3, 6, 5], 200);
      const e = easeInOut(range(t, 0, 4.5));
      place(c, [x + lerp(30, 10, e), lerp(4, 7, e), lerp(-55, -60, e)], [x - lerp(2, 8, e), 16, 0]);
      return { dof: { focus: 60, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 15 (45.23-47.33): Almost five times faster! ============
function shotRace({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DAY, fog: 0xbfe0fa, near: 300, far: 1600, amp: 0.35, size: 360, seg: 150 });
  const m = maxi(); scene.add(m);
  const r = rani(); scene.add(r);
  const fp = [flagPole(14), flagPole(14)]; fp[0].position.set(70, 0, -40); fp[1].position.set(70, 0, 30); fp.forEach(f => scene.add(f));
  for (let z = -40; z <= 30; z += 10) { const bu = buoy(0xff3a2a); bu.position.set(70, 0, z); bu.scale.setScalar(1.6); scene.add(bu); }
  const lab = label('ALMOST 5x FASTER', 110, 19, '#ffc83a', '#1a1a1a'); scene.add(lab);
  oc.far.material.color.set(0x3a98d4); oc.cDeep.set(0x2a86c4); oc.cLight.set(0x3a98d4); oc.cFoam.set(0x6ab4e0);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const pm = easeInOut(range(t, 0.1, 1.5)) * 0.92 + 0.08 * range(t, 1.5, 2.1);
      const xm = lerp(-80, 75, pm), xr = lerp(-80, -80 + 155 / 4.8, pm);
      ride(oc, m, t, xm, -18, 0, 0.25); ride(oc, r, t, xr, 16, 0, 0.12);
      fp.forEach(f => { f.flag.rotation.y = Math.sin(t * 8) * 0.2; });
      lab.position.set(0, 48, -20); lab.scale.setScalar(pop(t, 1.35, 1.65)); lab.lookAt(c.position);
      sunAt(scene, V(0, 0, 0), 110, [-3, 6, 5], 500);
      place(c, [0, 95, 170], [0, 8, -5]);
      return { dof: { focus: 190, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 16 (47.33-end): The first winner vanished in a storm, and still got there first ============
function shotEnd({ makeStage }) {
  const { scene, oc } = seaScene(makeStage, { palette: DUSK, fog: 0xf0c0a0, near: 150, far: 1400, amp: 0.7, deep: 0x2a3a6a, light: 0x9a8ab0, hemi: 0.7, rim: 1.1, key: 2.1 });
  const b = rani(); scene.add(b);
  const crew = crewOn(b, [[0.12, 0.55, -Math.PI / 2, 0xf2c230, 0xe8b090], [0.2, -0.6, -Math.PI / 2, 0xe8e0d0, 0xc98d6a]]);
  const sun = glowSprite(0xffc890, 160); sun.material.fog = false; sun.position.set(300, 30, -700); sun.material.opacity = 0.85; scene.add(sun);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(20, 32), new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false, fog: false })); disc.position.set(300, 26, -705); scene.add(disc);
  scene.userData.key.color.set(0xffc8a0);
  const c = bigCam(32);
  return {
    scene, camera: c,
    update(t) {
      oc.update(t);
      const x = t * 2.6;
      ride(oc, b, t, x, 0, 0.35, 0.12);
      crew.forEach((h, i) => { sitPose(h, t + i, { neck: [0, 0.5, 0], rSh: i ? [-0.3, 0, -0.2] : [-2.6, 0, -0.3] }); h.setMouth(0.4); });
      disc.lookAt(c.position);
      sunAt(scene, V(x, 0, 0), 16, [6, 3, -6], 160);
      const a = lerp(-0.6, 0.35, easeInOut(range(t, 0, 9.2)));
      const R = lerp(30, 42, smooth(range(t, 0, 9)));
      place(c, [x + Math.sin(a) * R, lerp(3, 7, smooth(range(t, 3, 9))), Math.cos(a) * R], [x + 3, 6.5, -2]);
      return { dof: { focus: R, aperture: 0, maxblur: 0 }, bloom: 0.75 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.17, build: shotHook },
  { start: 3.17, end: 6.32, build: shotLost },
  { start: 6.32, end: 10.40, build: shotStart },
  { start: 10.40, end: 13.53, build: shotNine },
  { start: 13.53, end: 17.09, build: shotMap },
  { start: 17.09, end: 20.10, build: shotStorm },
  { start: 20.10, end: 25.26, build: shotShelter },
  { start: 25.26, end: 26.62, build: shotRadio },
  { start: 26.62, end: 28.17, build: shotPlane },
  { start: 28.17, end: 29.93, build: shotWorry },
  { start: 29.93, end: 33.24, build: shotDawn },
  { start: 33.24, end: 36.86, build: shotWin },
  { start: 36.86, end: 40.74, build: shotSize },
  { start: 40.74, end: 45.23, build: shotRecord },
  { start: 45.23, end: 47.33, build: shotRace },
  { start: 47.33, end: DURATION + 1, build: shotEnd },
];
