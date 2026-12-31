import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sparks, wallClock, cloud, starField, puffs, globe, sunBall, beachWorld, palm, house, bar } from './props.js';
import { crowd, water, numerals, yearCard } from './tsprops.js';
import { islandDisc, dashLine, calPage, weekBoard, utcRuler, signpost, partyHat, pin, splitBackdrop } from './kprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2026-12-31: "The Country That Sees New Year First Once Deleted a Day"
// Trend: New Year's Eve 2026 -> Kiritimati (Kiribati, UTC+14) is the first inhabited place to welcome 2027.
// Angle: in 1995 Kiribati moved the date line around itself; its eastern islands skipped 31 Dec 1994.
// Original cartoon people and generic props only: no real faces, logos or known characters.
// ======================================================================
export const CAPTIONS = [
  [0.16, 'Every New Year'],
  [1.15, 'the first people'],
  [2.21, 'to see it'],
  [2.85, 'live on Kiritimati'],
  [4.53, 'an island in Kiribati'],
  [6.44, 'They hit midnight'],
  [8.08, '14 hours before'],
  [9.54, 'London'],
  [10.32, 'But they weren\'t'],
  [11.41, 'always first'],
  [12.32, 'The Date Line'],
  [13.27, 'used to cut'],
  [14.09, 'Kiribati in two'],
  [15.23, 'When it was'],
  [15.90, 'Monday in the west'],
  [16.98, 'it was still'],
  [17.80, 'Sunday in the east'],
  [19.04, 'Offices shared only'],
  [20.48, '4 working days'],
  [21.58, 'a week'],
  [22.20, 'So in 1995'],
  [23.38, 'Kiribati moved the line'],
  [25.74, 'And the eastern'],
  [27.07, 'islands deleted a day!'],
  [28.95, 'Friday'],
  [29.53, 'December 30'],
  [30.44, 'jumped straight to Sunday'],
  [32.33, 'January 1'],
  [33.14, 'December 31'],
  [34.63, '1994'],
  [35.38, 'never happened there'],
  [36.93, 'Their clocks leapt'],
  [38.04, 'from 10 hours'],
  [38.87, 'behind London'],
  [39.70, 'to 14 hours'],
  [40.86, 'ahead'],
  [41.58, 'They even renamed'],
  [42.55, 'an island Millennium'],
  [43.68, 'Island'],
  [44.14, 'to greet the year'],
  [45.56, '2000 first'],
  [46.54, 'The last towns'],
  [47.30, 'to see the New'],
  [48.06, 'Year'],
  [48.35, 'are about 25'],
  [49.40, 'hours behind'],
  [50.52, 'So the island'],
  [51.25, 'that\'s always first'],
  [52.27, 'to the party'],
  [52.95, 'got there by skipping'],
  [54.24, 'a day', 54.99],
];
export const DURATION = 59.69;
export const FADES = [[10.02, 10.17, 10.3, 10.48]];

// ---------- helpers ----------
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
function shrugPose(h, t, k) {
  standPose(h, t, { lSh: [-0.2 * k, 0, 0.16 + 0.5 * k], rSh: [-0.2 * k, 0, -0.16 - 0.5 * k], lEl: [-0.25 - 1.3 * k, 0, 0], rEl: [-0.25 - 1.3 * k, 0, 0], head: [0, 0, 0.15 * k], neck: [0, 0, 0] });
}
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
const NIGHT = [0x0e1640, 0x1f3480, 0x4a5fae, 0x1a2244];
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
const SEPIA = [0x8a6a3a, 0xc8a46a, 0xf2deb0, 0xd8c090];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
function nightStage(makeStage, { size = 10, stars = 700 } = {}) {
  const scene = makeStage({ shadowSize: size });
  sky(scene, ...NIGHT); lights(scene, 0.9, 1.5);
  scene.children.forEach(c => { if (c.isHemisphereLight) { c.color.set(0xb8c8ff); c.groundColor.set(0x4a4070); } if (c.isDirectionalLight && c !== scene.userData.key) c.color.set(0xff9ad0); });
  scene.userData.key.color.set(0xffe8c8); scene.userData.key.intensity = 1.8;
  scene.userData.sky.add(starField(stars, 70, 3));
  scene.environmentIntensity = 0.6;
  return scene;
}
function street(scene, size = 200, color = 0x3a3f4e) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.005; m.receiveShadow = true; scene.add(m); hideGround(scene); return m;
}
function popIn(o, t, a, b = a + 0.3, s = 1) { o.scale.setScalar(0.001 + s * easeOut(range(t, a, b))); }
function face(o, c) { o.lookAt(c.position); }
function transparentCard(cd) { cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; }); return cd; }
function sizeArrowV(h, text, w = 1.6) {
  return transparentCard(card(w, h, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = W * 0.035;
    const x = W * 0.2; g.beginPath(); g.moveTo(x, W * 0.12); g.lineTo(x, H - W * 0.12); g.stroke();
    for (const [y, d] of [[W * 0.05, 1], [H - W * 0.05, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - W * 0.1, y + d * W * 0.18); g.lineTo(x + W * 0.1, y + d * W * 0.18); g.closePath(); g.fill(); }
    g.save(); g.translate(W * 0.62, H / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#ffd34a'; g.textAlign = 'center'; g.font = `700 ${W * 0.42}px Cap, sans-serif`; g.strokeStyle = '#1a1a1a'; g.lineWidth = W * 0.05; g.strokeText(text, 0, W * 0.14); g.fillText(text, 0, W * 0.14); g.restore();
  }, { px: 1024, emissive: true }));
}
function bigText(text, w, h, color = '#ffd34a') {
  return transparentCard(card(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); g.textAlign = 'center'; const f = fitText(g, text, W * 0.94, H * 0.8); g.lineJoin = 'round'; g.strokeStyle = '#1a1a1a'; g.lineWidth = f * 0.14; g.strokeText(text, W / 2, H / 2 + f * 0.36); g.fillStyle = color; g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true }));
}
function stamp(text, w = 4, h = 1.4) {
  return transparentCard(card(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = '#e8262a'; g.lineWidth = H * 0.09; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16); g.fillStyle = '#e8262a'; g.textAlign = 'center'; const f = fitText(g, text, W * 0.8, H * 0.6); g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true }));
}
function qmark(s = 1) { return transparentCard(card(0.6 * s, 0.8 * s, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#ffd34a'; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.06; g.textAlign = 'center'; g.font = `700 ${H * 0.9}px Cap, sans-serif`; g.strokeText('?', W / 2, H * 0.85); g.fillText('?', W / 2, H * 0.85); }, { px: 256, emissive: true })); }
function addPeople(scene, list) { return list.map(([f, x, z, ry = 0, s = 1]) => { const h = f(); h.root.position.set(x, 0, z); h.root.rotation.y = ry; h.root.scale.setScalar(s); scene.add(h.root); return h; }); }
// fireworks: a set of bursts at given times
function fireworks(scene, list) {
  const B = list.map(([t0, x, y, z, col, seed]) => { const s = sparks(260, { speed: 6, spread: 30, gravity: -1.6, life: 1.8, color: col, size: 1.1, seed, dir: V(0, 1, 0) }); s.position.set(x, y, z); scene.add(s); const gl = glowSprite(new THREE.Color(...col).getHex(), 9); gl.position.set(x, y, z); gl.material.opacity = 0; scene.add(gl); return { s, gl, t0 }; });
  return t => B.forEach(b => { b.s.update(t - b.t0); const a = t - b.t0; b.gl.material.opacity = a > 0 ? Math.max(0, 0.7 * (1 - a / 0.5)) : 0; });
}

// ---------- our own characters ----------
function kid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function mia() { return makeHuman('plain', { cloth: 0xd8262a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function sci() { return makeHuman('plain', { cloth: 0xf2f2f2, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0x2f6bd0, skin: 0xe8b090 }); }
function brand() {
  const h = makeHuman('plain', { cloth: 0x5a2a6a, skirt: 0x5a2a6a, hair: 0x8a7a6a, beard: 0x8a7a6a, fullBeard: true, shoes: true, skin: 0xe8b090 });
  const hm = new THREE.MeshStandardMaterial({ color: 0x2a1a3a, roughness: 0.9 });
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.122, 0.1, 24), hm); hat.position.set(0, 0.165, -0.01); hat.castShadow = true; h.j.head.add(hat);
  return h;
}
// hold an object upright in a hand (arm rotations sum around x)
function holdIn(h, side, obj, off = [0, -0.1, 0.03]) { h.j[side + 'Wr'].add(obj); obj.position.set(...off); return obj; }
const SEP = [0x8a6a3a, 0xc8a46a, 0xf2deb0, 0xd8c090];
const DARK = [0x05060c, 0x0a0c18, 0x121628, 0x0a0a12];
function darken(scene, k) { // k=1 full dark
  scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = lerp(0.75, 0.06, k); if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = lerp(1.2, 0.1, k); });
  scene.userData.key.intensity = lerp(2.3, 0.05, k);
  scene.environmentIntensity = lerp(1.0, 0.05, k);
}

// ---------- our own characters ----------
function tala() { return makeHuman('plain', { cloth: 0xf2603a, skirt: 0xf2603a, hair: 0x15100c, beard: false, shoes: true, longHair: true, skin: 0x8a5a3c }); }
function keni() { return makeHuman('plain', { cloth: 0x2f9ad8, hair: 0x15100c, beard: false, shoes: true, skin: 0x7a4e34 }); }
function londoner() { return makeHuman('plain', { cloth: 0x4a4f5a, hair: 0x8a5a2a, beard: false, shoes: true, collar: 0xffffff, skin: 0xf0c09a }); }
function walkPose(h, t, sp = 6.5, k = 1) { const ph = t * sp, sw = Math.sin(ph) * 0.45 * k; standPose(h, t, { lHip: [sw, 0, 0.07], rHip: [-sw, 0, -0.07], lSh: [-sw * 0.6, 0, 0.16], rSh: [sw * 0.6, 0, -0.16], drop: -Math.abs(Math.cos(ph)) * 0.02 * k }); }
function armsUp(h, t, k = 1) { standPose(h, t, { lSh: [-2.9 * k, 0, 0.12], rSh: [-2.9 * k, 0, -0.12], lEl: [-0.15, 0, 0], rEl: [-0.15, 0, 0] }); }

// open ocean map with island groups (west: 3, east: 4)
const WEST = [[-5.2, -1.4, 0.8], [-4.0, 1.4, 0.7], [-6.2, 1.0, 0.6]];
const EAST = [[3.0, -2.2, 0.6], [4.6, 0.2, 0.75], [5.6, 2.4, 0.65], [3.6, 2.9, 0.55]];
function oceanMap(scene) {
  sky(scene, ...DAY); hideGround(scene);
  const w = water(300, 0x2f8fd6); scene.add(w);
  [...WEST, ...EAST].forEach(([x, z, r], i) => { const is = islandDisc(r, { palms: 2, seed: i + 2, palmH: 1.1 }); is.position.set(x, 0, z); scene.add(is); });
  const lw = label('WEST', 1.6, 0.5, '#ffffff', '#1a1a1a'); scene.add(lw);
  const le = label('EAST', 1.6, 0.5, '#ffffff', '#1a1a1a'); scene.add(le);
  return { lw, le };
}
// a straight or bent date line on the map: k=0 straight at x=0, k=1 bent round the east group
const linePath = (k, y = 0.06) => u => { const z = lerp(-11, 9, u); const b = 1 - smooth(range(Math.abs(z - 0.4), 4.0, 6.8)); return V(7.4 * k * b, y, z); };

// ============ SHOT 1: every New Year, the first people to see it ============
function shotFirst({ makeStage }) {
  const scene = nightStage(makeStage, { size: 14, stars: 900 });
  scene.add(beachWorld(260)); hideGround(scene);
  [[-9, -4, 6, 1], [-6.5, -6, 5, 2], [8, -3, 6.5, 3], [10, -6.5, 5, 4]].forEach(([x, z, h, s]) => { const p = palm(h, s); p.position.set(x, 0, z); scene.add(p); });
  const cr = crowd(70, [14, 5], 7); cr.position.set(0, 0, -2.5); cr.rotation.y = Math.PI; scene.add(cr);
  const [a, b] = addPeople(scene, [[tala, -1.0, 1.6, Math.PI * 0.85], [keni, 0.9, 1.4, Math.PI * 1.1]]);
  partyHat(a, 0xffc83a); partyHat(b, 0x5ab0ff, '#ffffff');
  const fw = fireworks(scene, [[0.25, -6, 11, -30, [1, 0.8, 0.3], 1], [0.7, 5, 13, -32, [1, 0.35, 0.4], 2], [1.3, -1, 15, -34, [0.4, 0.8, 1], 3], [1.9, 9, 10, -28, [0.6, 1, 0.5], 4], [2.3, -10, 12, -30, [1, 0.6, 0.9], 5]]);
  const num = numerals('2027', 9, 3.2); num.position.set(0, 9.5, -26); scene.add(num);
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 12, [3, 6, 6], 120);
      fw(t); cr.update(t, 0.6 + 0.4 * range(t, 0.3, 0.8));
      cheerPose(a, t, 1, 0.3); cheerPose(b, t, 1, 1.4);
      num.scale.setScalar(0.001 + easeOut(range(t, 0.9, 1.5))); num.face.material.opacity = 1;
      const k = easeInOut(range(t, 0, 3.0));
      place(c, [lerp(0.4, -0.3, k), lerp(1.7, 2.3, k), lerp(6.5, 5.2, k)], [0, lerp(5.5, 6.8, k), -20]);
      face(num, c);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 2: live on Kiritimati, an island in Kiribati ============
function shotGlobe({ makeStage }) {
  const scene = nightStage(makeStage, { size: 4, stars: 1200 });
  hideGround(scene);
  const gb = globe(2, { axis: false, seed: 23 }); scene.add(gb);
  // a patch of open ocean + our island + pin, fixed on the globe at lat 2N, lon 0 (faces +z when spin = 0)
  const lat = 0.035, d = V(0, Math.sin(lat), Math.cos(lat));
  const sea = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), new THREE.MeshStandardMaterial({ color: 0x2f7fd6, roughness: 0.55 }));
  sea.position.copy(d).multiplyScalar(2.004); sea.lookAt(d.clone().multiplyScalar(5)); gb.spin.add(sea);
  const isl = islandDisc(0.12, { palms: 1, seed: 3, palmH: 0.2 }); isl.position.copy(d).multiplyScalar(2.0); isl.quaternion.setFromUnitVectors(V(0, 1, 0), d); gb.spin.add(isl);
  const pn = pin(0xd8262a, 0.9); pn.position.copy(d).multiplyScalar(2.02); pn.quaternion.setFromUnitVectors(V(0, 1, 0), d); gb.spin.add(pn);
  const l1 = label('KIRITIMATI', 1.5, 0.36, '#ffd34a', '#1a1a1a'); scene.add(l1);
  const l2 = label('KIRIBATI · PACIFIC OCEAN', 2.2, 0.3, '#ffffff', '#1a1a1a'); scene.add(l2);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 4, [-2, 3, 6], 40);
      gb.spin.rotation.y = lerp(-2.6, 0, easeInOut(range(t, 0, 2.2)));
      gb.tilt.rotation.x = 0.25;
      const ps = 0.001 + easeOut(range(t, 1.9, 2.3)); pn.scale.setScalar(ps * 0.9);
      const k = easeInOut(range(t, 0.6, 3.6));
      place(c, [lerp(1.5, 0.15, k), lerp(1.2, 0.9, k), lerp(8.0, 4.0, k)], [0, lerp(0.2, 0.75, k), 0]);
      l1.position.set(0.0, 1.55, 2.2); popIn(l1, t, 0.3, 0.55, 0.9);
      l2.position.set(0.0, 1.2, 2.2); popIn(l2, t, 1.68, 1.95, 0.9);
      face(l1, c); face(l2, c);
      return { dof: { focus: 6, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 3: they hit midnight 14 hours before London ============
function shotClocks({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...DAY);
  const bd = splitBackdrop(13, 6.5); bd.position.set(0, 3.0, -2.2); scene.add(bd);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const c1 = wallClock(0.75); c1.position.set(-2.2, 3.1, -1.5); scene.add(c1);
  const c2 = wallClock(0.75); c2.position.set(2.2, 3.1, -1.5); scene.add(c2);
  const n1 = label('KIRITIMATI', 1.9, 0.42, '#ffd34a', '#1a1a1a'); n1.position.set(-2.2, 2.05, -1.45); scene.add(n1);
  const n2 = label('LONDON', 1.6, 0.42, '#ffffff', '#1a1a1a'); n2.position.set(2.2, 2.05, -1.45); scene.add(n2);
  const t1 = label('MIDNIGHT', 1.3, 0.3, '#d8262a', '#ffffff'); t1.position.set(-2.2, 4.15, -1.45); scene.add(t1);
  const t2 = label('10:00 AM', 1.3, 0.3, '#2a2d33', '#ffffff'); t2.position.set(2.2, 4.15, -1.45); scene.add(t2);
  const [a, b] = addPeople(scene, [[tala, -4.2, 0.2, 0.4], [londoner, 4.2, 0.2, -0.4]]);
  partyHat(a);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); holdIn(b, 'r', cup, [0, -0.1, 0.05]);
  const big = bigText('+14 HOURS', 3.2, 0.8); big.position.set(0, 5.1, -1.2); scene.add(big);
  const cf = confetti(200, [3, 3, 1.5], 9); cf.position.set(-4.2, 0, 0.2); scene.add(cf);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, -0.5), 5, [-2, 6, 6]);
      const m = 11 + 59 / 60 + (1 / 60) * easeIn(range(t, 0, 0.35));
      c1.tex.redraw(m); c2.tex.redraw(10);
      const ch = easeOut(range(t, 0.35, 0.6)); cheerPose(a, t, ch);
      cf.visible = t > 0.35; cf.update(Math.max(0, t - 0.35) * 1.4); cf.children.forEach(q => q.scale.setScalar(4));
      standPose(b, t, { rSh: [-0.9, 0, -0.2], rEl: [-1.5, 0, 0], lSh: [-2.6 * easeOut(range(t, 2.6, 3.0)) * (1 - range(t, 3.4, 3.8)), 0, 0.2], head: [-0.15 * range(t, 2.6, 3.0), 0, 0] });
      b.setMouth(0.9 * range(t, 2.6, 2.9) * (1 - range(t, 3.4, 3.7)));
      popIn(t1, t, 0.35, 0.6); popIn(t2, t, 0.5, 0.75);
      popIn(big, t, 1.64, 1.95);
      const k = easeInOut(range(t, 0, 3.9));
      place(c, [0, lerp(2.5, 2.7, k), lerp(13.4, 12.6, k)], [0, 2.75, -1.5]);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 4: but they weren't always first ============
function shotBack({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x5a6a8a, 0x8a9ab8, 0xc8d0e0, 0xc8d0e0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const p = keni(); p.root.position.set(0.55, 0, 0); p.root.rotation.y = -0.6; scene.add(p.root);
  const yc = yearCard(1.3, 1.0); yc.position.set(-0.55, 1.55, 0); scene.add(yc);
  const q = qmark(0.5); q.position.set(0.95, 2.05, 0.1); scene.add(q);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      const y = Math.round(lerp(2027, 1994, easeInOut(range(t, 0.15, 1.1))));
      yc.tex.redraw(y);
      yc.rotation.y = 0.25 + 0.05 * Math.sin(t * 2);
      standPose(p, t, { head: [0.1, -0.35, 0], rSh: [-0.4, 0, -0.3], rEl: [-1.9, 0, 0] });
      p.surprise(easeOut(range(t, 1.2, 1.5))); p.setMouth(0.3 * range(t, 1.2, 1.5));
      popIn(q, t, 1.3, 1.55);
      const k = easeInOut(range(t, 0, 2.1));
      place(c, [lerp(-0.2, 0, k), 1.6, lerp(4.4, 3.6, k)], [0, 1.55, 0]);
      face(q, c);
      return { dof: { focus: lerp(4.4, 3.6, k), aperture: 0.002, maxblur: 0.008 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 5: the Date Line used to cut Kiribati in two ============
function shotSplit({ makeStage }) {
  const scene = makeStage({ shadowSize: 10 });
  const { lw, le } = oceanMap(scene);
  const ln = dashLine(46, 0.09); scene.add(ln);
  const tag = label('DATE LINE', 1.9, 0.48, '#d8262a', '#ffffff'); scene.add(tag);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 10, [-3, 7, 4], 80);
      const drop = easeIn(range(t, 0.75, 1.0));
      ln.set(linePath(0, lerp(7, 0.06, drop)), 1); ln.visible = t > 0.75;
      const sh = t > 1.0 && t < 1.3 ? shake(t * 40, 3) : [0, 0, 0];
      tag.position.set(0, 1.0, -6.5); popIn(tag, t, 1.05, 1.3);
      lw.position.set(-5, 1.6, -1.4); le.position.set(4.6, 1.6, -1.4); popIn(lw, t, 1.8, 2.05); popIn(le, t, 1.95, 2.2);
      const k = easeInOut(range(t, 0, 2.9));
      place(c, [lerp(-1.2, 0, k) + sh[0] * 6, lerp(13.5, 12.5, k) + sh[1] * 6, lerp(10, 9, k)], [0, 0, -0.6]);
      face(tag, c); face(lw, c); face(le, c);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 6: when it was Monday in the west, it was still Sunday in the east ============
function shotDays({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(water(300, 0x2f8fd6));
  const i1 = islandDisc(1.6, { palms: 0, seed: 5 }); i1.position.set(-2.6, 0, -0.6); scene.add(i1);
  [[-3.7, -1.5, 2.8, 5], [3.8, -1.6, 2.6, 9]].forEach(([x, z, h, s]) => { const pm = palm(h, s); pm.position.set(x, 0.15, z); scene.add(pm); });
  const i2 = islandDisc(1.6, { palms: 0, seed: 9 }); i2.position.set(2.6, 0, -0.6); scene.add(i2);
  const ln = dashLine(30, 0.05); ln.set(u => V(0, 0.05, lerp(-14, -1.0, u))); scene.add(ln);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.2), new THREE.MeshBasicMaterial({ color: 0xe8262a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  wall.rotation.y = Math.PI / 2; wall.position.set(0, 1.6, -5); scene.add(wall);
  const a = tala(); a.root.position.set(-2.5, 0.22, -0.4); a.root.rotation.y = 0.35; scene.add(a.root);
  const b = keni(); b.root.position.set(2.5, 0.22, -0.4); b.root.rotation.y = -0.35; scene.add(b.root);
  const mon = calPage('MONDAY', 'MON', 'WEST', 1.25, 1.0); scene.add(mon);
  const sun = calPage('SUNDAY', 'SUN', 'EAST', 1.25, 1.0, '#2f7fd0'); scene.add(sun);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, -0.5), 6, [-3, 6, 5]);
      const k1 = easeOut(range(t, 0.67, 0.95)), k2 = easeOut(range(t, 2.57, 2.85));
      armsUp(a, t, k1); armsUp(b, t, k2);
      a.setMouth(0.5 * k1); b.setMouth(0.5 * k2);
      mon.position.set(-2.4, 2.95, -0.3); mon.rotation.y = 0.25; popIn(mon, t, 0.67, 0.95);
      sun.position.set(2.4, 2.95, -0.3); sun.rotation.y = -0.25; popIn(sun, t, 2.57, 2.85);
      const k = easeInOut(range(t, 0, 3.8));
      place(c, [lerp(-0.6, 0.6, k), lerp(2.6, 2.5, k), lerp(10.2, 9.4, k)], [0, 2.0, -0.6]);
      return { dof: { focus: 9.5, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 7: offices shared only 4 working days a week ============
function shotWeek({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xb8a48a, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshStandardMaterial({ color: 0xf2e6c8, roughness: 0.9 })); wl.position.set(0, 4, -1.2); wl.receiveShadow = true; scene.add(wl);
  const wb = weekBoard(4.6, 2.2); wb.position.set(-0.5, 2.45, -1.1); scene.add(wb);
  const p = keni(); p.root.position.set(2.45, 0, -0.4); p.root.rotation.y = -0.5; scene.add(p.root);
  const four = bigText('4 DAYS', 1.7, 0.6); four.position.set(-0.3, 3.95, -0.9); scene.add(four);
  const desk = new THREE.Group(); const dm = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.8 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.6), dm); top.position.y = 0.75; desk.add(top);
  for (const [x, z] of [[-0.6, -0.25], [0.6, -0.25], [-0.6, 0.25], [0.6, 0.25]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), dm); l.position.set(x, 0.375, z); desk.add(l); }
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.4 })); phone.position.set(-0.3, 0.82, 0); desk.add(phone);
  desk.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  desk.position.set(2.6, 0, 0.3); scene.add(desk);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, -0.5), 4, [-3, 6, 5]);
      wb.tex.redraw(easeOut(range(t, 1.3, 1.7)));
      pointPose(p, t, 'r', { head: [0, -0.25, 0] });
      p.setMouth(0.4 * Math.max(0, Math.sin(t * 9)) * range(t, 0.2, 0.4));
      popIn(four, t, 1.44, 1.75);
      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(0.6, 0.2, k), lerp(2.7, 2.6, k), lerp(8.4, 7.4, k)], [0.2, 2.6, -1]);
      return { dof: { focus: 8, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 8: so in 1995, Kiribati moved the line ============
function shotMove({ makeStage }) {
  const scene = makeStage({ shadowSize: 10 });
  const { lw, le } = oceanMap(scene);
  const ln = dashLine(60, 0.09); scene.add(ln);
  const yr = label('1995', 1.6, 0.6, '#d8262a', '#ffffff'); scene.add(yr);
  const arrowM = new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false });
  const arr = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 16), arrowM); arr.rotation.z = -Math.PI / 2; scene.add(arr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 10, [-3, 7, 4], 80);
      const k = easeInOut(range(t, 1.2, 3.0));
      ln.set(linePath(k), 1);
      arr.position.set(lerp(1.2, 8.4, k), 0.6, 0.4); arr.visible = t > 1.0 && t < 3.3; arr.scale.setScalar(0.001 + easeOut(range(t, 1.0, 1.25)));
      yr.position.set(-2.8, 1.8, -4); popIn(yr, t, 0.05, 0.35);
      lw.position.set(-5, 1.6, -1.4); le.position.set(4.6, 1.6, -1.4); lw.scale.setScalar(1); le.scale.setScalar(1);
      const kc = easeInOut(range(t, 0, 3.5));
      place(c, [lerp(0.5, 1.5, kc), lerp(13, 14, kc), lerp(9, 9.5, kc)], [lerp(0.5, 1.6, kc), 0, -0.6]);
      face(yr, c); face(lw, c); face(le, c);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 9: and the eastern islands deleted a day! ============
function shotDelete({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(beachWorld(200));
  [[-4, -4, 4.5, 2], [4.5, -5, 5, 6]].forEach(([x, z, h, s]) => { const p = palm(h, s); p.position.set(x, 0, z); scene.add(p); });
  const easel = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.85 });
  for (const x of [-0.7, 0.7]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), wm); l.position.set(x, 1.3, -0.1); easel.add(l); }
  easel.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(easel);
  const back = calPage('SUNDAY', '1', 'JAN 1995', 1.5, 1.75, '#2f7fd0'); back.position.set(0, 1.75, -0.04); scene.add(back);
  const pg = calPage('SATURDAY', '31', 'DEC 1994', 1.5, 1.75); scene.add(pg);
  const st = stamp('DELETED!', 2.2, 0.72); scene.add(st);
  const [a, b] = addPeople(scene, [[tala, -1.55, 0.4, 0.5], [keni, 1.55, 0.4, -0.5]]);
  const pf = puffs(18, { color: 0xffffff, speed: 1.6, size: 0.18, life: 1.2, seed: 3 }); pf.position.set(0, 1.75, 0.1); scene.add(pf);
  const c = cam(34);
  const T = 1.33;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.2, 0), 4, [-3, 6, 5]);
      // slow motion after the hit: page time runs at 35%
      const tt = t < T ? 0 : (t - T) * 0.35;
      pg.position.set(0 + tt * 5.5, 1.75 + tt * 4 + tt * tt * 2, 0.02 + tt * 1.5); pg.rotation.set(-tt * 2.5, tt * 1.6, tt * 3.2); pg.visible = tt < 1.6;
      pf.update(t - T);
      st.position.set(-0.2, 2.8, 1.1); popIn(st, t, T + 0.05, T + 0.3); st.rotation.z = -0.12;
      const s1 = easeOut(range(t, T, T + 0.25));
      standPose(a, t, { lSh: [-1.3 * s1, 0, 0.4 * s1 + 0.16], rSh: [-1.3 * s1, 0, -0.4 * s1 - 0.16], lEl: [-1.6 * s1, 0, 0], rEl: [-1.6 * s1, 0, 0], head: [-0.15 * s1, 0, 0] });
      standPose(b, t, { lSh: [-2.6 * s1, 0, 0.3], rSh: [-2.6 * s1, 0, -0.3], head: [-0.2 * s1, 0, 0] });
      a.surprise(s1); b.surprise(s1); a.setMouth(0.9 * s1); b.setMouth(0.9 * s1);
      const sh = t > T && t < T + 0.35 ? shake(t * 40, 3) : [0, 0, 0];
      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(-0.3, 0.2, k) + sh[0] * 3, lerp(1.8, 1.9, k) + sh[1] * 3, lerp(6.2, 5.6, k)], [0, 1.85, 0]);
      return { dof: { focus: 5.8, aperture: 0.001, maxblur: 0.006 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 10: Friday December 30 jumped straight to Sunday January 1 ============
function block(pg, h = 0.7) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7 })); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
  pg.position.set(0, h + 0.85, -0.55); g.add(pg); g.h = h; g.pg = pg; return g;
}
function shotJump({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(beachWorld(200));
  [[-6, -5, 5, 2], [6, -6, 5.5, 5]].forEach(([x, z, h, s]) => { const p = palm(h, s); p.position.set(x, 0, z); scene.add(p); });
  const b1 = block(calPage('FRIDAY', '30', 'DEC 1994', 1.3, 1.5)); b1.position.set(-2.4, 0, 0); scene.add(b1);
  const p2 = calPage('SATURDAY', '31', 'DEC 1994', 1.3, 1.5); const b2 = block(p2); b2.position.set(0, 0, 0); scene.add(b2);
  const b3 = block(calPage('SUNDAY', '1', 'JAN 1995', 1.3, 1.5, '#2f7fd0')); b3.position.set(2.4, 0, 0); scene.add(b3);
  const p = keni(); scene.add(p.root);
  const c = cam(34);
  const J0 = 1.45, J1 = 2.45;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 6, [-3, 6, 5]);
      const g = easeOut(range(t, 0.5, 1.0)); p2.tex.redraw(g); b2.position.y = -0.35 * g;
      const u = range(t, J0, J1), e = smooth(u);
      const x = lerp(-2.4, 2.4, e), y = 0.7 + Math.sin(Math.PI * u) * 1.6;
      p.root.position.set(x, y, 0.25); p.root.rotation.y = Math.PI / 2 * (u > 0 && u < 1 ? 1 : 0.35);
      if (u > 0 && u < 1) standPose(p, t, { lHip: [-1.0, 0, 0.07], rHip: [-0.3, 0, -0.07], lKn: [1.4, 0, 0], rKn: [0.6, 0, 0], lSh: [-2.6, 0, 0.3], rSh: [-2.6, 0, -0.3] });
      else if (t >= J1) cheerPose(p, t, easeOut(range(t, J1, J1 + 0.3)));
      else { const crouch = range(t, J0 - 0.35, J0); standPose(p, t, { lHip: [-0.6 * crouch, 0, 0.07], rHip: [-0.6 * crouch, 0, -0.07], lKn: [1.0 * crouch, 0, 0], rKn: [1.0 * crouch, 0, 0], drop: -0.12 * crouch, lSh: [0.6 * crouch, 0, 0.16], rSh: [0.6 * crouch, 0, -0.16] }); }
      p.setMouth(t >= J1 ? 0.8 : 0.2);
      const k = easeInOut(range(t, 0, 4.2));
      place(c, [lerp(-1.2, 1.0, k), lerp(2.3, 2.2, k), lerp(8.6, 8.2, k)], [lerp(-0.8, 0.8, k), 1.6, 0]);
      return { dof: { focus: 8.4, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 11: December 31, 1994, never happened there ============
function shotNever({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x5a6a8a, 0x8a9ab8, 0xc8d0e0, 0xc8d0e0); hideGround(scene);
  scene.add(beachWorld(200));
  const pg = calPage('SATURDAY', '31', 'DEC 1994', 1.5, 1.75); pg.position.set(0, 1.75, 0); scene.add(pg);
  const pf = puffs(30, { color: 0xd8dce4, speed: 1.4, size: 0.22, life: 1.6, seed: 8 }); pf.position.set(0, 1.75, 0.1); scene.add(pf);
  const yr = bigText('1994', 1.6, 0.55, '#ffffff'); yr.position.set(0, 3.0, 0.1); scene.add(yr);
  const gh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.75), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, wireframe: false, depthWrite: false })); gh.position.set(0, 1.5, 0.01); scene.add(gh);
  const c = cam(34);
  const P = 2.25;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      pg.tex.redraw(easeOut(range(t, 0.3, 0.8)));
      const s = 1 - easeIn(range(t, P, P + 0.35)); pg.scale.setScalar(0.001 + s); pg.rotation.y = 0.15 * Math.sin(t * 1.5);
      pf.update(t - P - 0.25);
      popIn(yr, t, 1.49, 1.75); yr.visible = t < P + 1.2;
      const k = easeInOut(range(t, 0, 3.8));
      place(c, [0.2, 2.1, lerp(5.0, 4.2, k)], [0, 2.2, 0]);
      return { dof: { focus: 4.3, aperture: 0.002, maxblur: 0.008 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 12: their clocks leapt from 10 hours behind London to 14 hours ahead ============
function shotLeap({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...DAY);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const ru = utcRuler(10.4); scene.add(ru);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 28), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.4 })); plat.castShadow = true; scene.add(plat);
  const p = tala(); scene.add(p.root);
  const lond = londoner(); lond.root.position.set(ru.xAt(0), 1.2, -0.25); lond.root.scale.setScalar(0.8); scene.add(lond.root);
  const m1 = label('−10 H', 1.1, 0.42, '#2a2d33', '#ffffff'); scene.add(m1);
  const m2 = label('+14 H', 1.1, 0.42, '#ffd34a', '#1a1a1a'); scene.add(m2);
  const st = sparks(120, { speed: 2, spread: 1, gravity: -3, life: 0.7, color: [1, 0.85, 0.3], size: 0.06, seed: 6, dir: V(0, 1, 0) }); scene.add(st);
  const c = bigCam(34);
  const S0 = 2.55, S1 = 3.5;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 7, [-3, 6, 5]);
      const e = easeInOut(range(t, S0, S1)); const h = lerp(-10, 14, e); const x = ru.xAt(h);
      plat.position.set(x, 1.27, 0.15); p.root.position.set(x, 1.34, 0.15); p.root.rotation.y = e > 0 && e < 1 ? Math.PI / 2 * 0.6 : 0;
      if (e > 0 && e < 1) standPose(p, t, { lSh: [-1.5, 0, 0.9], rSh: [-1.5, 0, -0.9], chest: [-0.2, 0, 0] });
      else if (t >= S1) cheerPose(p, t, easeOut(range(t, S1, S1 + 0.3)));
      else standPose(p, t);
      p.setMouth(t >= S1 ? 0.8 : 0.1);
      standPose(lond, t, { head: [0, 0.6 * e - 0.3, 0] });
      m1.position.set(ru.xAt(-10), 3.45, 0.1); popIn(m1, t, 1.1, 1.35); m1.visible = t < S0 + 0.2;
      m2.position.set(ru.xAt(14) - 0.2, 3.45, 0.1); popIn(m2, t, 2.85, 3.1);
      st.position.set(ru.xAt(14), 1.4, 0.15); st.update(t - S1);
      const k = easeInOut(range(t, 0, 4.6)), fx = lerp(ru.xAt(-10) + 2.2, ru.xAt(14) - 2.2, easeInOut(range(t, S0 - 0.3, S1 + 0.4)));
      place(c, [fx, 2.2, 7.6 - 0.4 * k], [fx, 1.6, 0]);
      face(m1, c); face(m2, c);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 13: they even renamed an island Millennium Island, to greet the year 2000 first ============
function shotMillennium({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, 0x3a4a8a, 0xd87a6a, 0xffc07a, 0xffd8a0); hideGround(scene);
  scene.add(water(300, 0x3a78b8));
  const is = islandDisc(3.2, { palms: 0, seed: 12 }); scene.add(is);
  [[-2.2, -1.2, 3.4, 12], [2.4, -1.6, 3.0, 13], [-0.4, -2.4, 3.8, 14]].forEach(([x, z, h, s]) => { const pm = palm(h, s); pm.position.set(x, 0.3, z); scene.add(pm); });
  const sn = sunBall(3); sn.position.set(6, 0, -60); scene.add(sn);
  const sp = signpost('MILLENNIUM', 'ISLAND', 1.7, 0.75); sp.position.set(0.3, 0.45, 0.9); scene.add(sp);
  const p = keni(); p.root.position.set(-0.75, 0.45, 1.0); p.root.rotation.y = 0.4; scene.add(p.root);
  const y2k = numerals('2000', 5, 1.8, '#ffd34a'); y2k.position.set(3, 7.5, -40); scene.add(y2k);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 5, [2, 3, -6], 60);
      scene.userData.key.color.set(0xffc890);
      sn.position.y = lerp(-1.5, 3.5, easeOut(range(t, 0, 4.5)));
      const r = easeOut(range(t, 0.9, 1.4)); sp.position.y = lerp(-1.4, 0.45, r);
      if (t < 2.2) standPose(p, t, { rSh: [-1.6, 0, -0.5], rEl: [-0.3, 0, 0], head: [0.1, -0.3, 0] }); else cheerPose(p, t, easeOut(range(t, 2.2, 2.5)));
      p.setMouth(t > 2.2 ? 0.7 : 0.2);
      popIn(y2k, t, 3.98, 4.3, 1); face(y2k, c);
      const k = easeInOut(range(t, 0, 5));
      place(c, [lerp(-2.2, 1.6, k), lerp(2.0, 2.2, k), lerp(7.2, 6.6, k)], [0.6, lerp(1.6, 2.4, k), -6]);
      return { dof: { focus: 6.8, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 14: the last towns to see the New Year are about 25 hours behind ============
function shotLast({ makeStage }) {
  const scene = nightStage(makeStage, { size: 10, stars: 800 });
  hideGround(scene); scene.add(water(300, 0x1a3a6a));
  const i1 = islandDisc(1.5, { palms: 2, seed: 4, palmH: 2.2 }); i1.position.set(-5, 0, -1); scene.add(i1);
  const i2 = islandDisc(1.6, { palms: 1, seed: 7, palmH: 2.0 }); i2.position.set(5, 0, -1); scene.add(i2);
  const hs = house(1.4, 1.2, 1.1, 0x5a8ad8, 2); hs.position.set(5.3, 0.2, -1.3); scene.add(hs);
  const f1 = label('FIRST', 1.4, 0.45, '#ffd34a', '#1a1a1a'); f1.position.set(-5, 3.1, -1); scene.add(f1);
  const f2 = label('LAST', 1.4, 0.45, '#d8262a', '#ffffff'); f2.position.set(5, 3.1, -1); scene.add(f2);
  const fw = fireworks(scene, [[0.1, -5.5, 6, -3, [1, 0.8, 0.3], 1], [0.8, -4.2, 7, -3.5, [1, 0.4, 0.5], 2], [3.0, 5, 6.5, -3, [0.5, 0.8, 1], 3]]);
  fw(0);
  const tr = bar(0.3, 1, 0xffd34a); tr.rotation.z = -Math.PI / 2; scene.add(tr);
  const hrs = bigText('≈ 25 HOURS', 3.2, 0.75); hrs.position.set(0, 2.4, -1); scene.add(hrs);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, -1), 10, [3, 6, 6], 80);
      fw(t);
      popIn(f1, t, 0.1, 0.35); popIn(f2, t, 0.9, 1.15);
      const k1 = easeInOut(range(t, 0.3, 2.6));
      tr.position.set(-3.6, 1.0, -1); tr.scale.set(1, Math.max(0.001, 7.2 * k1), 1);
      popIn(hrs, t, 1.81, 2.1);
      const k = easeInOut(range(t, 0, 4));
      place(c, [lerp(-0.8, 0.6, k), lerp(3.2, 3.0, k), lerp(13, 12, k)], [0, 2.0, -1]);
      face(f1, c); face(f2, c); face(hrs, c);
      return { dof: { focus: 12, aperture: 0, maxblur: 0 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 15: so the island that's always first to the party got there by skipping a day (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = nightStage(makeStage, { size: 12, stars: 900 });
  scene.add(beachWorld(260)); hideGround(scene);
  [[-7, -4, 6, 1], [-5, -7, 5, 2], [7, -3.5, 6.5, 3], [9, -7, 5, 4]].forEach(([x, z, h, s]) => { const p = palm(h, s); p.position.set(x, 0, z); scene.add(p); });
  const cr = crowd(60, [13, 4], 11); cr.position.set(0, 0, -3.2); scene.add(cr);
  const [a, b] = addPeople(scene, [[tala, -0.8, 0, 0.25], [keni, 0.8, 0, -0.25]]);
  partyHat(a); partyHat(b, 0x5ab0ff, '#ffffff');
  const list = []; const cols = [[1, 0.8, 0.3], [1, 0.35, 0.4], [0.4, 0.8, 1], [0.6, 1, 0.5], [1, 0.6, 0.9]];
  for (let i = 0; i < 16; i++) list.push([0.2 + i * 0.6, -10 + ((i * 7) % 20), 10 + (i % 4) * 1.6, -24 - (i % 3) * 3, cols[i % 5], i + 1]);
  const fw = fireworks(scene, list);
  const cf = confetti(300, [6, 4, 3], 12); cf.position.set(0, 0, 0.5); scene.add(cf);
  const title = bigText('THEY SKIPPED A DAY!', 4.6, 0.8); scene.add(title);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 10, [3, 6, 6], 100);
      fw(t); cr.update(t, 1);
      cheerPose(a, t, 1, 0.2); cheerPose(b, t, 1, 1.7); a.setMouth(0.6 + 0.3 * Math.sin(t * 7)); b.setMouth(0.6 + 0.3 * Math.sin(t * 6 + 1));
      cf.update(t * 0.9); cf.children.forEach(q => q.scale.setScalar(4));
      const k1 = easeInOut(range(t, 0, 4.4)), k2 = easeInOut(range(t, 4.4, 9.2));
      place(c, [lerp(-0.4, 0.3, k1), lerp(1.5, 1.7, k1) + 1.2 * k2, lerp(4.4, 3.8, k1) + 3.6 * k2], [0, lerp(1.4, 1.6, k1) + 2.2 * k2, -2]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      title.position.copy(c.position).addScaledVector(fwd, 3).add(V(0, 0.62, 0)); popIn(title, t, 4.6, 4.95, 0.55); title.quaternion.copy(c.quaternion);
      return { dof: { focus: lerp(4, 3.6, k1) + 3.6 * k2, aperture: 0.001 * (1 - k2), maxblur: 0.006 }, bloom: 1.0 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 2.85, build: shotFirst },
  { start: 2.85, end: 6.44, build: shotGlobe },
  { start: 6.44, end: 10.3, build: shotClocks },
  { start: 10.3, end: 12.32, build: shotBack },
  { start: 12.32, end: 15.23, build: shotSplit },
  { start: 15.23, end: 19.04, build: shotDays },
  { start: 19.04, end: 22.20, build: shotWeek },
  { start: 22.20, end: 25.74, build: shotMove },
  { start: 25.74, end: 28.95, build: shotDelete },
  { start: 28.95, end: 33.14, build: shotJump },
  { start: 33.14, end: 36.93, build: shotNever },
  { start: 36.93, end: 41.58, build: shotLeap },
  { start: 41.58, end: 46.54, build: shotMillennium },
  { start: 46.54, end: 50.52, build: shotLast },
  { start: 50.52, end: DURATION + 1, build: shotEnd },
];
