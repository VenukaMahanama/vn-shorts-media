import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, canvasTex, cloud, globe, sunBall, starField, orbitRing, snowWorld, pine, house, snowfall, beanie, scarf, flashlight, lightPatch, beam, beachWorld, palm, umbrella, stripedPole, lantern } from './props.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2026-12-20: "Winter Solstice: Why Is Earth Closer to the Sun in Winter?"
// Original cartoon characters and generic props only.
// ======================================================================
export const CAPTIONS = [
  [0.15, 'Monday is the shortest'],
  [1.56, 'day of the year'],
  [2.29, 'in the northern'],
  [2.86, 'half of the world'],
  [3.95, 'But here\'s the strange part'],
  [6.09, 'Earth is getting'],
  [6.87, 'closer to the Sun'],
  [8.74, 'On January 3'],
  [10.11, 'we reach our'],
  [10.64, 'closest point'],
  [11.86, 'about 147 million'],
  [13.95, 'km away'],
  [15.36, 'In July'],
  [15.94, 'we\'re 5 million'],
  [16.80, 'km farther'],
  [18.20, 'So why is it cold?'],
  [19.82, 'Because Earth'],
  [20.57, 'is tipped over'],
  [22.15, 'Its axis leans'],
  [23.10, 'about 23.5°'],
  [25.31, 'In December'],
  [26.23, 'the north leans'],
  [27.05, 'away from the Sun'],
  [28.44, 'Sunlight arrives'],
  [29.31, 'at a low angle'],
  [30.48, 'spreading the same'],
  [31.35, 'light over more ground'],
  [33.12, 'London gets under'],
  [34.01, '8 hours of daylight'],
  [35.61, 'At the North Pole'],
  [36.46, 'the Sun doesn\'t'],
  [37.40, 'rise at all'],
  [38.54, 'Meanwhile'],
  [39.10, 'the south leans'],
  [39.98, 'toward the Sun'],
  [40.73, 'and gets its'],
  [41.49, 'longest day'],
  [42.89, 'After Monday'],
  [43.82, 'northern days'],
  [44.48, 'grow again'],
  [45.40, 'Closest to the Sun'],
  [46.83, 'yet cold up north'],
  [48.49, 'It was never'],
  [49.11, 'the distance'],
  [50.10, 'It\'s the tilt', 51.7],
  [51.9, 'SEASONS = TILT, NOT DISTANCE', 56.5],
];
export const DURATION = 56.5;
export const FADES = [[3.78, 3.92, 3.98, 4.16]];

const TILT = 23.44 * Math.PI / 180;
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
function cheerPose(h, t, k) {
  const w = Math.sin(t * 10) * 0.15 * k;
  h.setPose({ ...STAND, lSh: [-2.6 * k, 0, 0.3 + w], rSh: [-2.6 * k, 0, -0.3 - w], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], chest: [idle(t), 0, 0], drop: -0.03 * Math.abs(Math.sin(t * 8)) * k });
}
function shiverPose(h, t, k = 1) {
  const s = Math.sin(t * 38) * 0.03 * k;
  h.setPose({ ...STAND, lSh: [-0.9 * k, 0.9 * k, 0.5 * k], rSh: [-0.9 * k, -0.9 * k, -0.5 * k], lEl: [-1.9 * k, 0, 0], rEl: [-1.9 * k, 0, 0], chest: [0.15 * k, s * 2, s], neck: [0.15 * k, 0, 0], lKn: [0.1 * k, 0, 0], rKn: [0.1 * k, 0, 0], drop: -0.02 * k });
}
function sunAt(scene, c, size = 8, dir = [-3, 6, 4]) {
  const k = scene.userData.key, d = V(...dir).normalize().multiplyScalar(60);
  k.position.copy(c).add(d); k.target.position.copy(c); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
  k.shadow.normalBias = 0.02 * size / 3;
}
function bigCam(fov = 34) { const c = cam(fov); c.far = 900; c.near = 0.05; return c; }
function label(text, w, h, bg, fg) {
  return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; let f = H * 0.62; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W * 0.9) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true });
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
function winterSky(scene, k = 0) { // k: 0 pale winter day -> 1 low golden sun
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x3f7fcf).lerp(new THREE.Color(0x34508f), k); u.mid.value.set(0x86b4e6).lerp(new THREE.Color(0x9a8ac0), k);
  u.horizon.value.set(0xd6e6f6).lerp(new THREE.Color(0xffb47a), k); u.floorC.value.set(0xe6eef8).lerp(new THREE.Color(0xf0c8a8), k);
}
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }

// ---------- our own characters ----------
function mia() { const h = makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); beanie(h, 0xd8262a); scarf(h, 0xffc83a); return h; }
function sam() { const h = makeHuman('plain', { cloth: 0xe0632a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); beanie(h, 0x2f9a5a); scarf(h, 0xffffff); return h; }
function prof() { const h = makeHuman('plain', { cloth: 0x3a8a5a, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0xffffff, skin: 0xe8b090 }); return h; }
function beachKid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: false, skin: 0x9a6648 }); }

// ---------- worlds ----------
function snowTown(makeStage, shadowSize = 10, k = 0.6) {
  const scene = makeStage({ shadowSize }); winterSky(scene, k);
  scene.add(snowWorld(260, 4));
  const cols = [0xd8604a, 0x4a7fc0, 0xf0c050, 0x6aa060, 0xc06aa0];
  for (let i = 0; i < 5; i++) { const hs = house(3, 3, 2.2 + (i % 2) * 0.6, cols[i]); hs.position.set(-8 + i * 4, 0, -9 - (i % 2) * 1.5); scene.add(hs); }
  const r = rng(12); for (let i = 0; i < 14; i++) { const p = pine(2.5 + r() * 2.5); const a = (r() - 0.5) * 2.6; p.position.set(Math.sin(a) * (14 + r() * 10), 0, -Math.cos(a) * (14 + r() * 10) + 4); scene.add(p); }
  return scene;
}
function lowSun(scene, pos = [-70, 7, -130], r = 7) { const s = sunBall(r); s.position.set(...pos); scene.add(s); return s; }
function spaceStage(makeStage) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x03081c, 0x081230, 0x0c1838, 0x03081c); hideGround(scene); lights(scene, 0.1, 0.12);
  scene.userData.sky.add(starField(1100, 70, 3));
  scene.userData.key.intensity = 3.4; scene.environmentIntensity = 0.1;
  return scene;
}
// light a body from the sun position
function sunLight(scene, sunPos, target, size = 3) {
  const k = scene.userData.key; const d = target.clone().sub(sunPos).normalize();
  k.position.copy(target).addScaledVector(d, -30); k.target.position.copy(target); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix();
}
// a line whose ends can move
function seg(color = 0xffd24a, r = 0.05) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  m.set = (a, b, rr = r) => { const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(rr, Math.max(1e-4, d.length()), rr); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  return m;
}
// Earth orbit layout (cartoon scale): Sun at origin, perihelion at +x, aphelion at -x
const SUN_R = 2.6, EARTH_R = 0.75;
const ORB_A = 11, ORB_C = 1.2; // centre offset so the orbit is lopsided (exaggerated)
function orbitPos(phase) { // phase 0 = perihelion (Jan), 0.5 = aphelion (Jul)
  const a = phase * Math.PI * 2; return V(-ORB_C + Math.cos(a) * ORB_A, 0, -Math.sin(a) * ORB_A * 0.96);
}
function earthAt(e, phase, spinT) { e.position.copy(orbitPos(phase)); e.tilt.rotation.z = -TILT; e.spin.rotation.y = spinT; }

// ============ SHOT 1: hook. Snowy town, low sun, calendar "MON 21 DEC" ============
function shotHook({ makeStage }) {
  const scene = snowTown(makeStage, 10, 0.75);
  const sun = lowSun(scene, [-60, 9, -140], 8);
  const cal = card(1.3, 1.5, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H * 0.28); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.125}px Cap, sans-serif`; g.fillText('DECEMBER', W / 2, H * 0.2); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.48}px Cap, sans-serif`; g.fillText('21', W / 2, H * 0.72); g.font = `700 ${H * 0.11}px Cap, sans-serif`; g.fillStyle = '#d8262a'; g.fillText('SHORTEST DAY', W / 2, H * 0.92); }, { frame: '#333333', px: 768 });
  cal.position.set(1.6, 1.7, 0.2); cal.rotation.y = -0.35; scene.add(cal);
  const a = mia(); a.root.position.set(-0.6, 0, 1.2); scene.add(a.root);
  const b = sam(); b.root.position.set(0.4, 0, 1.6); scene.add(b.root);
  const sn = snowfall(500, [14, 7, 10], 6, 0.06); sn.position.set(0, 0, 0); scene.add(sn);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sn.update(t + 3);
      sun.position.y = 9 - 2.5 * t / 4;
      const look = smooth(range(t, 0.8, 1.6));
      a.root.rotation.y = 0.5 - 0.9 * look; b.root.rotation.y = -0.3 - 0.6 * look;
      standPose(a, t, { neck: [-0.15 * look, 0, 0], rSh: [-1.6 * look, 0, -0.3], rEl: [-0.2, 0, 0] }); a.setMouth(0.4 * look); a.surprise(look * 0.6);
      shiverPose(b, t, 0.6); b.setMouth(0.15);
      const pop = easeOut(range(t, 0.3, 0.8)); cal.scale.setScalar(0.001 + pop);
      sunAt(scene, V(0, 0, 0), 10, [-4, 3, -6]);
      const k = easeInOut(range(t, 0, 3.95));
      placeV(c, [lerp(-0.4, 0.6, k), lerp(1.5, 1.4, k), lerp(7.5, 5.6, k)], [lerp(0.2, 0.5, k), 1.5, 0], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0, 1.4, 1.2)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 2: but here's the strange part ============
function shotStrange({ makeStage }) {
  const scene = snowTown(makeStage, 4, 0.5);
  const p = prof(); beanie(p, 0x5a3a8a); scarf(p, 0xd8262a); scene.add(p.root);
  const g = globe(0.22); scene.add(g);
  const q = label('?', 0.7, 0.9, '#ffc83a', '#1a1a1a'); q.position.set(0.9, 2.15, -0.3); q.rotation.y = -0.3; scene.add(q);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      p.root.rotation.y = 0.35;
      standPose(p, t, { rSh: [-1.3, 0, -0.25], rEl: [-0.7, 0, 0], neck: [-0.1, 0.25, 0], lSh: [-2.4, 0, 0.5], lEl: [-1.8, 0, 0] });
      p.setMouth(0.25 + 0.2 * Math.sin(t * 7)); p.surprise(0.7);
      p.root.updateMatrixWorld(true);
      g.position.copy(p.root.localToWorld(V(-0.14, 1.28, 0.42))); g.tilt.rotation.z = -TILT; g.spin.rotation.y = t * 1.5;
      const pop = easeOut(range(t, 0.3, 0.65)); q.scale.setScalar(pop + 0.001); q.rotation.z = 0.12 * Math.sin(t * 5);
      sunAt(scene, V(0, 1, 0), 3);
      const k = easeInOut(range(t, 0, 2.14));
      placeV(c, [lerp(0.6, 0.3, k), lerp(1.65, 1.7, k), lerp(4.2, 3.5, k)], [0.2, 1.55, 0], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 1.6, 0.3)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 3: Earth is getting closer to the Sun ============
function shotApproach({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); scene.add(sun);
  const ring = orbitRing(ORB_A, ORB_A * 0.96, -ORB_C, 0x9ab8ff); scene.add(ring);
  const e = globe(EARTH_R); scene.add(e);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const ph = lerp(-0.12, -0.03, easeInOut(range(t, 0, 2.65)));
      earthAt(e, ph, t * 0.8);
      sunLight(scene, V(0, 0, 0), e.position, 2);
      const ep = e.position;
      const k = easeInOut(range(t, 0, 2.65));
      placeV(c, [ep.x + lerp(4.5, 3.6, k), lerp(1.8, 1.4, k), ep.z + lerp(6.5, 5.0, k)], [lerp(ep.x - 2.5, ep.x - 3.2, k), 0, ep.z * 0.6], 1.4);
      return { dof: { focus: 8, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 4: on January 3, our closest point ============
function shotJan3({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); scene.add(sun);
  const ring = orbitRing(ORB_A, ORB_A * 0.96, -ORB_C, 0x9ab8ff); scene.add(ring);
  const e = globe(EARTH_R); scene.add(e);
  const cal = card(1.4, 1.6, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6bd0'; g.fillRect(0, 0, W, H * 0.28); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.17}px Cap, sans-serif`; g.fillText('JANUARY', W / 2, H * 0.2); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.55}px Cap, sans-serif`; g.fillText('3', W / 2, H * 0.8); }, { frame: '#333333', px: 768, emissive: true });
  scene.add(cal);
  const tag = label('CLOSEST POINT', 2.6, 0.55, '#ffc83a', '#1a1a1a'); scene.add(tag);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(EARTH_R * 1.35, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false })); scene.add(mark);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const ph = lerp(-0.03, 0, easeOut(range(t, 0, 1.8)));
      earthAt(e, ph, 1.6 + t * 0.8);
      sunLight(scene, V(0, 0, 0), e.position, 2);
      const P = orbitPos(0);
      mark.position.copy(P); mark.rotation.x = Math.PI / 2; mark.scale.setScalar(0.001 + easeOut(range(t, 1.6, 2.0)));
      cal.position.set(P.x + 0.6, 1.2, P.z + 1.3); cal.scale.setScalar(0.001 + easeOut(range(t, 0.1, 0.5)));
      tag.position.set(P.x - 2.2, -0.75, P.z + 1.2); tag.scale.setScalar(0.001 + easeOut(range(t, 1.9, 2.2)));
      const k = easeInOut(range(t, 0, 3.12));
      placeV(c, [P.x + lerp(2.5, 3.5, k), lerp(0.9, 1.4, k), P.z + lerp(7.5, 8.5, k)], [P.x - 1.6, 0.2, 0], 1.4);
      cal.lookAt(c.position); tag.lookAt(c.position);
      return { dof: { focus: 8, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 5: about 147 million km away ============
function shot147({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); scene.add(sun);
  const e = globe(EARTH_R); scene.add(e);
  const ln = seg(0xffc83a, 0.045); scene.add(ln);
  const tk1 = seg(0xffc83a, 0.045), tk2 = seg(0xffc83a, 0.045); scene.add(tk1, tk2);
  const lab = label('147 MILLION KM', 4.6, 0.85, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const cnt = card(3.6, 0.7, (g, W, H, v = 0) => { g.fillStyle = '#10251a'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; g.textAlign = 'center'; g.font = `700 ${H * 0.6}px Cap, sans-serif`; g.fillText(Math.round(v).toLocaleString('en-US') + ' km', W / 2, H * 0.74); }, { emissive: true, frame: '#333333', px: 1024 });
  scene.add(cnt);
  const c = bigCam(34); let last = -1;
  return {
    scene, camera: c,
    update(t) {
      earthAt(e, 0, 3 + t * 0.6);
      sunLight(scene, V(0, 0, 0), e.position, 2);
      const P = e.position.clone(); const y = -1.3;
      const a = V(SUN_R * 0.2, y, 0), bEnd = V(P.x, y, P.z);
      const g = easeInOut(range(t, 0.1, 1.9));
      ln.set(a, a.clone().lerp(bEnd, g));
      tk1.set(V(a.x, y - 0.3, 0), V(a.x, y + 0.3, 0)); tk2.set(V(bEnd.x, y - 0.3, bEnd.z), V(bEnd.x, y + 0.3, bEnd.z)); tk2.visible = g > 0.98;
      const v = Math.round(147104592 * g / 100000) * 100000; if (v !== last) { cnt.tex.redraw(v); last = v; }
      cnt.position.set(P.x * 0.5, y - 0.75, 0.3);
      lab.position.set(P.x * 0.5, y + 0.75, 0.3); lab.scale.setScalar(0.001 + easeOut(range(t, 1.9, 2.25)));
      const k = easeInOut(range(t, 0, 3.5));
      placeV(c, [P.x * 0.5 + lerp(-0.5, 0.5, k), lerp(1.2, 1.6, k), lerp(15.5, 14.5, k)], [P.x * 0.5, -0.2, 0], 1.0);
      cnt.lookAt(c.position); lab.lookAt(c.position);
      return { dof: { focus: 14, aperture: 0, maxblur: 0 }, bloom: 0.7, vfov: 62 };
    },
  };
}

// ============ SHOT 6: in July, 5 million km farther ============
function shotJuly({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); scene.add(sun);
  const ring = orbitRing(ORB_A, ORB_A * 0.96, -ORB_C, 0x9ab8ff); scene.add(ring);
  const e = globe(EARTH_R); scene.add(e);
  const ghost = globe(EARTH_R, { axis: false }); ghost.ball.material = new THREE.MeshBasicMaterial({ color: 0x6a8ac8, transparent: true, opacity: 0.35 }); earthAt(ghost, 0, 0); scene.add(ghost);
  const lJan = label('JAN: 147 M KM', 5.6, 1.05, '#ffffff', '#1a1a1a'); scene.add(lJan);
  const lJul = label('JULY: 152 M KM', 5.6, 1.05, '#ffc83a', '#1a1a1a'); scene.add(lJul);
  const lDiff = label('+5 MILLION KM', 5.6, 1.1, '#d8262a', '#ffffff'); scene.add(lDiff);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const ph = lerp(0, 0.5, easeInOut(range(t, 0.0, 1.6)));
      earthAt(e, ph, t * 2);
      sunLight(scene, V(0, 0, 0), e.position, 2);
      const J = orbitPos(0), A = orbitPos(0.5);
      lJan.position.set(J.x - 1.5, 2.2, J.z); lJan.scale.setScalar(0.001 + easeOut(range(t, 0.1, 0.4)));
      lJul.position.set(A.x + 1.8, 2.2, A.z); lJul.scale.setScalar(0.001 + easeOut(range(t, 1.5, 1.8)));
      lDiff.position.set(A.x + 1.8, -2.2, A.z); lDiff.scale.setScalar(0.001 + easeOut(range(t, 1.9, 2.2)));
      const k = easeInOut(range(t, 0, 2.84));
      placeV(c, [lerp(0.5, -0.5, k), lerp(19, 18, k), lerp(25, 23.5, k)], [-1.0, -2.2, 0], 1.0);
      for (const l of [lJan, lJul, lDiff]) l.lookAt(c.position);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.7, vfov: 70 };
    },
  };
}

// ============ SHOT 7: so why is it cold? (shivering in the snow) ============
function shotCold({ makeStage }) {
  const scene = snowTown(makeStage, 4, 0.2);
  const s = sam(); s.root.position.set(0, 0, 0); scene.add(s.root);
  const sn = snowfall(700, [8, 5, 6], 9, 0.05); scene.add(sn);
  const q = label('BRRR!', 1.2, 0.45, '#ffffff', '#2f6bd0'); q.position.set(0.85, 2.1, 0); scene.add(q);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sn.update(t * 1.6 + 2);
      s.root.rotation.y = 0.15;
      shiverPose(s, t, 1); s.setMouth(0.25 + 0.15 * Math.abs(Math.sin(t * 30))); s.surprise(0.8);
      q.scale.setScalar(0.001 + easeOut(range(t, 0.4, 0.7))); q.rotation.z = 0.08 * Math.sin(t * 20);
      sunAt(scene, V(0, 1, 0), 3);
      const sh = shake(t, 0.6, 3);
      const k = easeInOut(range(t, 0, 1.62));
      placeV(c, [lerp(0.4, 0.25, k) + sh[0] * 0.02, 1.6 + sh[1] * 0.02, lerp(3.4, 2.7, k)], [0.15, 1.5, 0], 1.3);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 0)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 8: because Earth is tipped over / axis leans 23.5° (studio sky) ============
function shotTilt({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 }); hideGround(scene);
  const e = globe(1.2); e.position.set(0, 1.9, 0); scene.add(e);
  const vt = new THREE.Group(); scene.add(vt);
  const dm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), dm); d.position.set(0, 1.9 - 1.75 + i * 0.3, 0); vt.add(d); }
  // arc between upright and tilted axis
  const arcPts = []; for (let i = 0; i <= 30; i++) { const a = -TILT * i / 30; arcPts.push(V(Math.sin(-a) * 1.55, 1.9 + Math.cos(a) * 1.55, 0)); }
  const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 40, 0.025, 8), new THREE.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false })); scene.add(arc);
  const lab = label('23.5°', 1.3, 0.6, '#ffc83a', '#1a1a1a'); lab.position.set(1.35, 3.5, 0.1); scene.add(lab);
  const s = sunBall(0.7); s.position.set(-9, 3.2, -6); scene.add(s);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const tip = easeOut(range(t, 0.85, 1.6)); const wob = Math.sin(clamp((t - 1.6) / 0.6) * Math.PI * 2) * 0.05 * (1 - range(t, 1.6, 2.2));
      e.tilt.rotation.z = -TILT * tip - wob; e.spin.rotation.y = t * 0.9;
      vt.visible = t > 2.1; vt.children.forEach((d, i) => d.visible = t > 2.1 + i * 0.03);
      const ar = easeOut(range(t, 2.6, 3.4)); arc.geometry.setDrawRange(0, Math.floor(ar * arc.geometry.index.count / 3) * 3); arc.visible = ar > 0;
      lab.scale.setScalar(0.001 + easeOut(range(t, 3.3, 3.6)));
      sunAt(scene, V(0, 1.9, 0), 3, [-5, 2, 3]);
      const k = easeInOut(range(t, 0, 5.49));
      placeV(c, [lerp(1.5, 0.4, k), lerp(2.6, 2.4, k), lerp(7.5, 6.6, k)], [0.1, 2.15, 0], 1.25);
      return { dof: { focus: c.position.distanceTo(e.position), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 9: in December, the north leans away from the Sun ============
function shotNorthAway({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); sun.position.set(-6.5, 0, 0); scene.add(sun);
  const e = globe(1.4); e.position.set(1.8, 0, 0); scene.add(e);
  const ln = label('NORTH', 1.3, 0.45, '#ffffff', '#1a1a1a'); scene.add(ln);
  const away = label('LEANS AWAY', 2.0, 0.45, '#d8262a', '#ffffff'); scene.add(away);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      e.tilt.rotation.z = -TILT; e.spin.rotation.y = t * 0.7;
      sunLight(scene, sun.position, e.position, 3);
      const top = V(1.8 + Math.sin(TILT) * 1.4 * 1.4, Math.cos(TILT) * 1.4 * 1.4, 0);
      ln.position.copy(top).add(V(-0.4, 0.45, 0)); ln.scale.setScalar(0.001 + easeOut(range(t, 0.4, 0.7)));
      away.position.copy(top).add(V(-1.6, -0.2, 0)); away.scale.setScalar(0.001 + easeOut(range(t, 1.5, 1.8)));
      const k = easeInOut(range(t, 0, 3.13));
      placeV(c, [lerp(-1.2, -0.6, k), lerp(0.8, 1.2, k), lerp(11.5, 10.2, k)], [lerp(-1.8, -1.2, k), 0.3, 0], 1.6);
      ln.lookAt(c.position); away.lookAt(c.position);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 10: low angle spreads the same light over more ground (flashlights) ============
function shotFlashlight({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 }); hideGround(scene); lights(scene, 0.35, 0.3);
  sky(scene, 0x0e1a3a, 0x1a2c58, 0x2a3c6a, 0x0e1a3a);
  const TY = 0.75;
  const gt = canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#1d2a44'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 3; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * W / 16, 0); g.lineTo(i * W / 16, H); g.stroke(); g.beginPath(); g.moveTo(0, i * H / 16); g.lineTo(W, i * H / 16); g.stroke(); } });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 2), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.7 })); tb.position.y = TY - 0.03; tb.receiveShadow = true; scene.add(tb);
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(2, 1);
  const H0 = 0.75;
  const fA = flashlight(), fB = flashlight(); scene.add(fA, fB);
  const pA = lightPatch(0.2), pB = lightPatch(0.2); scene.add(pA, pB);
  const bA = beam(), bB = beam(); scene.add(bA, bB);
  const lA = label('HIGH SUN', 1.0, 0.3, '#ffc83a', '#1a1a1a'), lB = label('LOW SUN', 1.0, 0.3, '#d8262a', '#ffffff'); scene.add(lA, lB);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const xa = -1.15, xb = 0.0;
      // A: straight down; B: tilts to 62° from vertical
      const th = 1.08 * easeInOut(range(t, 0.7, 1.9));
      const lensA = V(xa, TY + H0, 0); fA.position.copy(lensA).add(V(0, 0.066, 0)); fA.rotation.set(0, 0, 0);
      fB.rotation.set(0, 0, th); const lensB = V(xb, TY + H0, 0); fB.position.copy(lensB).add(V(-Math.sin(th) * 0.066, Math.cos(th) * 0.066, 0));
      const cA = V(xa, TY + 0.002, 0), cB = V(xb + H0 * Math.tan(th), TY + 0.003, 0);
      pA.position.copy(cA); pA.scale.set(1, 1, 1); pA.material.opacity = 1;
      const st = 1 / Math.cos(th); pB.position.copy(cB); pB.scale.set(st, 1, 1); pB.material.opacity = 1 / st;
      bA.aim(lensA, cA, 0.17); bB.aim(lensB, cB, 0.17);
      lA.position.set(xa, TY + 0.06, 0.55); lB.position.set(xb + 0.75, TY + 0.06, 0.55);
      lA.scale.setScalar(0.001 + easeOut(range(t, 2.1, 2.35))); lB.scale.setScalar(0.001 + easeOut(range(t, 2.3, 2.55)));
      sunAt(scene, V(0, TY, 0), 2, [-2, 6, 4]);
      const k = easeInOut(range(t, 0, 4.68));
      placeV(c, [lerp(-0.35, -0.1, k), lerp(1.75, 1.95, k), lerp(4.3, 3.9, k)], [lerp(-0.3, -0.1, k), TY + 0.42, 0], 1.45);
      lA.lookAt(c.position); lB.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, TY, 0)), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.6, vfov: 60 };
    },
  };
}

// ============ SHOT 11: London gets under 8 hours of daylight ============
function shotLondon({ makeStage }) {
  const scene = snowTown(makeStage, 10, 0.85);
  const sun = lowSun(scene, [-10, 4, -140], 7);
  const dial = card(2.2, 2.4, (g, W, H, f = 1) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f3a6a'; g.fillRect(0, 0, W, H * 0.18);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.1}px Cap, sans-serif`; g.fillText('LONDON', W / 2, H * 0.13);
    const cx = W / 2, cy = H * 0.56, R = W * 0.36;
    g.fillStyle = '#26324a'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // daylight 08:04 -> 15:53, 0h at the bottom, noon at top
    const ang = h => Math.PI / 2 + h / 24 * Math.PI * 2;
    const h0 = 8.07, h1 = h0 + 7.83 * f;
    g.fillStyle = '#ffc83a'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, ang(h0), ang(h1)); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, R * 0.55, 0, 7); g.fill();
    g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.085}px Cap, sans-serif`; g.fillText('7 H 50', cx, cy + H * 0.02); g.font = `700 ${H * 0.05}px Cap, sans-serif`; g.fillText('DAYLIGHT', cx, cy + H * 0.08);
    g.fillStyle = '#ffffff'; g.font = `700 ${H * 0.045}px Cap, sans-serif`; g.fillText('NIGHT', cx, cy + R * 0.8);
  }, { frame: '#333333', px: 768 });
  dial.position.set(1.7, 1.9, 0); dial.rotation.y = -0.3; scene.add(dial);
  const a = mia(); a.root.position.set(-0.7, 0, 0.9); scene.add(a.root);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      dial.tex.redraw(easeInOut(range(t, 0.3, 1.6)));
      dial.scale.setScalar(0.001 + easeOut(range(t, 0, 0.35)));
      a.root.rotation.y = 0.6; standPose(a, t, { lSh: [-1.4, 0, 0.3], lEl: [-0.3, 0, 0], neck: [0, 0.4, 0] }); a.setMouth(0.3 + 0.2 * Math.sin(t * 8)); a.surprise(0.4);
      sun.position.x = -10 + 6 * t / 2.5; sun.position.y = 4 + Math.sin(t / 2.5 * Math.PI) * 1.5;
      sunAt(scene, V(0, 0, 0), 8, [-1, 2, -6]);
      const k = easeInOut(range(t, 0, 2.49));
      placeV(c, [lerp(0.0, 0.6, k), lerp(1.6, 1.7, k), lerp(6.8, 6.0, k)], [0.6, 1.6, 0], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0.6, 1.6, 0)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 12: at the North Pole the Sun doesn't rise at all ============
function shotPole({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 }); sky(scene, 0x050b22, 0x0d1a3e, 0x24345e, 0x0d1a3e);
  scene.add(snowWorld(260, 7)); scene.userData.sky.add(starField(900, 70, 8));
  lights(scene, 0.15, 0.25); scene.environmentIntensity = 0.25; scene.userData.key.intensity = 0.6; scene.userData.key.color.set(0x9ab8ff);
  const pole = stripedPole(2.4); pole.position.set(0.6, 0, -0.4); scene.add(pole);
  const sign = label('NORTH POLE', 1.2, 0.3, '#ffffff', '#1a1a1a'); sign.position.set(0.6, 1.8, -0.3); scene.add(sign);
  const p = sam(); p.root.position.set(-0.5, 0, 0.6); scene.add(p.root);
  const lan = lantern(); scene.add(lan);
  const glowH = glowSprite(0x6a8acc, 60); glowH.position.set(0, -14, -120); glowH.material.opacity = 0.35; scene.add(glowH);
  const nr = label('NO SUNRISE', 1.6, 0.42, '#d8262a', '#ffffff'); nr.position.set(-1.4, 2.3, -1.2); scene.add(nr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      p.root.rotation.y = 0.5 - 0.9 * smooth(range(t, 0.4, 1.4));
      standPose(p, t, { rSh: [-0.75, 0, -0.3], rEl: [-0.2, 0, 0], neck: [-0.05, -0.2, 0] }); p.setMouth(0.15); p.surprise(0.5);
      p.root.updateMatrixWorld(true); lan.position.copy(p.root.localToWorld(V(-0.3, 0.72, 0.3)));
      nr.scale.setScalar(0.001 + easeOut(range(t, 1.6, 1.9)));
      sunAt(scene, V(0, 1, 0), 4, [3, 5, 4]);
      const k = easeInOut(range(t, 0, 2.93));
      placeV(c, [lerp(1.8, 0.8, k), lerp(1.3, 1.6, k), lerp(5.5, 5.6, k)], [-0.2, lerp(1.2, 1.6, k), -1], 1.45);
      return { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0.0006, maxblur: 0.004 }, bloom: 0.7, exposure: 1.1 };
    },
  };
}

// ============ SHOT 13: meanwhile the south leans toward the Sun ============
function shotSouth({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); sun.position.set(-6.5, 0, 0); scene.add(sun);
  const e = globe(1.4); e.position.set(1.8, 0, 0); scene.add(e);
  const ls = label('SOUTH', 1.3, 0.45, '#ffc83a', '#1a1a1a'); scene.add(ls);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      e.tilt.rotation.z = -TILT; e.spin.rotation.y = 2 + t * 0.7;
      sunLight(scene, sun.position, e.position, 3);
      const bot = V(1.8 - Math.sin(TILT) * 1.4 * 1.2, -Math.cos(TILT) * 1.4 * 1.2, 0);
      ls.position.copy(bot).add(V(-0.9, -0.2, 0.6)); ls.scale.setScalar(0.001 + easeOut(range(t, 0.6, 0.9)));
      const k = easeInOut(range(t, 0, 2.19));
      placeV(c, [lerp(1.5, 0.5, k), lerp(-2.6, -3.2, k), lerp(8.8, 8.2, k)], [lerp(-0.5, -0.9, k), -0.5, 0], 1.6);
      ls.lookAt(c.position);
      return { dof: { focus: 9, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 14: and gets its longest day (beach) ============
function shotBeach({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 }); scene.add(beachWorld(260));
  sky(scene, 0x1f6fd6, 0x4aa0f0, 0xa8dcff, 0xf0e0b0);
  const s = sunBall(5); s.position.set(-20, 60, -110); scene.add(s);
  const p1 = palm(5, 3); p1.position.set(-3.2, 0, -2.5); scene.add(p1);
  const u = umbrella(0xd8262a); u.position.set(2.2, 0, -1); scene.add(u);
  const k1 = beachKid(); k1.root.position.set(-0.4, 0, 0.6); scene.add(k1.root);
  const k2 = makeHuman('plain', { cloth: 0x2fbfa0, hair: 0x6a3a1a, beard: false, longHair: true, skin: 0xe0a880 }); k2.root.position.set(0.6, 0, 0.3); scene.add(k2.root);
  const sg = label('LONGEST DAY', 1.8, 0.45, '#ffc83a', '#1a1a1a'); sg.position.set(-1.6, 2.4, -0.4); sg.rotation.y = 0.2; scene.add(sg);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      cheerPose(k1, t, smooth(range(t, 0.2, 0.6))); k1.setMouth(0.6); k1.root.rotation.y = 0.2;
      standPose(k2, t, { rSh: [-2.7, 0, -0.2], rEl: [-0.4, 0, 0], neck: [-0.3, 0, 0] }); k2.setMouth(0.4); k2.root.rotation.y = -0.3;
      sg.scale.setScalar(0.001 + easeOut(range(t, 0.5, 0.8)));
      sunAt(scene, V(0, 0, 0), 6, [-1, 8, 2]);
      const k = easeInOut(range(t, 0, 2.16));
      placeV(c, [lerp(0.2, 0.6, k), lerp(1.0, 1.2, k), lerp(5.8, 5.2, k)], [0.3, lerp(1.6, 1.8, k), 0], 1.45);
      return { dof: { focus: c.position.distanceTo(V(0, 1.2, 0.4)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 15: after Monday, northern days grow again (sun climbs, calendar 22) ============
function shotGrow({ makeStage }) {
  const scene = snowTown(makeStage, 10, 0.6);
  const sun = lowSun(scene, [-30, 3, -140], 8);
  const cal = card(1.2, 1.4, (g, W, H, d = 21) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H * 0.28); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.125}px Cap, sans-serif`; g.fillText('DECEMBER', W / 2, H * 0.2); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.5}px Cap, sans-serif`; g.fillText(String(d), W / 2, H * 0.78); }, { frame: '#333333', px: 768 });
  cal.position.set(-1.6, 1.8, 0); cal.rotation.y = 0.35; scene.add(cal);
  const up = label('DAYS GROW LONGER', 2.6, 0.45, '#ffc83a', '#1a1a1a'); up.position.set(1.4, 2.6, -0.5); up.rotation.y = -0.2; scene.add(up);
  const a = mia(); a.root.position.set(0.3, 0, 0.8); scene.add(a.root);
  const b = sam(); b.root.position.set(1.2, 0, 0.5); scene.add(b.root);
  const c = bigCam(34); let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const d = 21 + Math.min(10, Math.floor(Math.max(0, t - 0.3) * 4.5)); if (d !== last) { cal.tex.redraw(d); last = d; }
      const g = easeInOut(range(t, 0.2, 2.5)); sun.position.set(-30 + 25 * g, 3 + 11 * g, -140);
      winterSky(scene, 0.6 - 0.5 * g);
      up.scale.setScalar(0.001 + easeOut(range(t, 1.0, 1.3)));
      const ch = smooth(range(t, 0.9, 1.4));
      cheerPose(a, t, ch); a.setMouth(0.6 * ch); a.root.rotation.y = -0.2;
      standPose(b, t, { neck: [-0.3 * ch, 0, 0] }); b.setMouth(0.4 * ch); b.root.rotation.y = -0.5; b.surprise(ch * 0.4);
      sunAt(scene, V(0, 0, 0), 8, [-2, 3 + 3 * g, -6]);
      const k = easeInOut(range(t, 0, 2.51));
      placeV(c, [lerp(-0.2, 0.2, k), lerp(1.3, 1.6, k), lerp(6.4, 5.8, k)], [0, lerp(1.6, 2.2, k), 0], 1.5);
      return { dof: { focus: c.position.distanceTo(V(0.5, 1.4, 0.6)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 16: closest to the Sun, yet cold up north; it was never the distance ============
function shotWide({ makeStage }) {
  const scene = spaceStage(makeStage);
  const sun = sunBall(SUN_R); scene.add(sun);
  const ring = orbitRing(ORB_A, ORB_A * 0.96, -ORB_C, 0x9ab8ff); scene.add(ring);
  const e = globe(EARTH_R * 1.4); scene.add(e);
  const l1 = label('CLOSEST', 1.8, 0.45, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('NORTH LEANS AWAY', 2.8, 0.45, '#d8262a', '#ffffff'); scene.add(l2);
  const snowCap = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.4 * 1.01, 48, 24, 0, Math.PI * 2, 0, 0.75), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0 }));
  e.tilt.add(snowCap);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      earthAt(e, 0, t * 0.6);
      sunLight(scene, V(0, 0, 0), e.position, 3);
      snowCap.material.opacity = 0.75 * smooth(range(t, 1.3, 2.2));
      const P = e.position;
      l1.position.set(P.x - 1.9, 0.9, P.z + 0.4); l1.scale.setScalar(0.001 + easeOut(range(t, 0.2, 0.5)));
      l2.position.set(P.x + 0.6, 2.0, P.z + 0.4); l2.scale.setScalar(0.001 + easeOut(range(t, 1.5, 1.8)));
      const k = easeInOut(range(t, 0, 4.7));
      placeV(c, [P.x + lerp(1.5, 2.5, k), lerp(0.8, 3.5, k), lerp(6, 13, k)], [lerp(P.x - 1.0, P.x - 3.5, k), lerp(0.2, -0.3, k), 0], 1.5);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 17: it's the tilt (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 }); hideGround(scene);
  const e = globe(1.25); e.position.set(0.9, 1.95, 0); scene.add(e);
  const s = sunBall(0.9); s.position.set(-5.2, 2.3, -3); scene.add(s);
  const arcPts = []; for (let i = 0; i <= 30; i++) { const a = TILT * i / 30; arcPts.push(V(0.9 + Math.sin(a) * 1.65, 1.95 + Math.cos(a) * 1.65, 0)); }
  const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 40, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false })); scene.add(arc);
  const vt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.6, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); vt.position.set(0.9, 1.95, 0); scene.add(vt);
  const lab = label('TILT', 1.2, 0.5, '#ffc83a', '#1a1a1a'); lab.position.set(2.1, 3.55, 0.1); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      e.tilt.rotation.z = -TILT; e.spin.rotation.y = t * 0.8;
      lab.scale.setScalar(0.001 + easeOut(range(t, 0.2, 0.5)));
      sunAt(scene, V(0.9, 1.95, 0), 3, [-5, 1, 3]);
      const k = easeInOut(range(t, 0, 6.4));
      placeV(c, [lerp(0.6, -0.6, k), lerp(2.3, 2.6, k), lerp(7.2, 8.6, k)], [lerp(0.6, -0.3, k), lerp(2.2, 2.4, k), 0], 1.35);
      return { dof: { focus: c.position.distanceTo(e.position), aperture: 0.0006, maxblur: 0.003 }, bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.95, build: shotHook },
  { start: 3.95, end: 6.09, build: shotStrange },
  { start: 6.09, end: 8.74, build: shotApproach },
  { start: 8.74, end: 11.86, build: shotJan3 },
  { start: 11.86, end: 15.36, build: shot147 },
  { start: 15.36, end: 18.20, build: shotJuly },
  { start: 18.20, end: 19.82, build: shotCold },
  { start: 19.82, end: 25.31, build: shotTilt },
  { start: 25.31, end: 28.44, build: shotNorthAway },
  { start: 28.44, end: 33.12, build: shotFlashlight },
  { start: 33.12, end: 35.61, build: shotLondon },
  { start: 35.61, end: 38.54, build: shotPole },
  { start: 38.54, end: 40.73, build: shotSouth },
  { start: 40.73, end: 42.89, build: shotBeach },
  { start: 42.89, end: 45.40, build: shotGrow },
  { start: 45.40, end: 50.10, build: shotWide },
  { start: 50.10, end: DURATION + 1, build: shotEnd },
];
