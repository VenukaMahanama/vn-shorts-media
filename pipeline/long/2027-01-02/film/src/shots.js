import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, grassWorld, pine, globe } from './props.js';
import { dashLine } from './kprops.js';
import { meteorShower, fireball, constellation, QUAD_PTS, QUAD_LINKS, KITE_PTS, KITE_LINKS, nightStars, blanket, telescope, muralQuadrant, starChart, constellationBoard, spaceRock, dustStream, hourglass } from './qprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2027-01-02: "The Meteor Shower Named After a Constellation That Vanished"
// Trend: the Quadrantid meteor shower, the first major shower of 2027, peaks around 3-4 January 2027.
// Angle: it is named after Quadrans Muralis, a constellation Lalande made in 1795 and the IAU left off its 1922 list of 88.
// Original cartoon people, stylised star figures and generic props only: no real faces, logos or known characters.
// ======================================================================
export const CAPTIONS = [
  [0.08, 'The year\'s first'],
  [1.34, 'big meteor shower'],
  [2.67, 'is named after'],
  [3.72, 'a constellation that'],
  [5.16, 'no longer exists'],
  [6.40, 'They\'re called the Quadrantids'],
  [8.24, 'and at their'],
  [9.43, 'peak'],
  [10.03, 'they can flash'],
  [11.39, '100+ meteors an hour'],
  [13.35, 'But search the sky'],
  [14.38, 'for the Quadrant'],
  [15.36, 'and you won\'t'],
  [16.40, 'find it'],
  [17.09, 'In 1795'],
  [17.92, 'French astronomer Jérôme'],
  [20.08, 'Lalande'],
  [20.83, 'drew a new'],
  [21.53, 'star pattern'],
  [22.41, 'a mural quadrant'],
  [23.76, 'a giant star-measuring'],
  [25.47, 'tool fixed to a wall'],
  [27.10, 'Later'],
  [27.56, 'meteors were seen'],
  [28.67, 'flying out of it'],
  [29.77, 'But in 1922'],
  [30.82, 'astronomers picked'],
  [32.32, '88 official constellations'],
  [34.49, 'The Quadrant didn\'t'],
  [35.72, 'make the list'],
  [36.65, 'Its stars went'],
  [37.63, 'to Boötes'],
  [38.36, 'the Herdsman'],
  [39.28, 'Yet the meteors'],
  [40.17, 'kept the name'],
  [41.00, 'Their source?'],
  [42.15, 'A 3 km'],
  [42.76, 'rock'],
  [43.22, 'that may be'],
  [44.04, 'a dead comet'],
  [44.99, 'Each January'],
  [45.88, 'Earth ploughs through'],
  [47.25, 'its dust'],
  [47.90, 'The peak lasts'],
  [48.79, 'only a few'],
  [49.46, 'hours'],
  [49.90, 'So the shooting'],
  [50.60, 'stars outlived their'],
  [51.52, 'constellation'],
  [52.18, 'but you have'],
  [52.76, 'to be quick'],
  [53.30, 'to catch them', 54.27],
];
export const DURATION = 58.97;
export const FADES = [[13.1, 13.27, 13.37, 13.55]];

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
function shrugPose(h, t, k, extra = {}) {
  standPose(h, t, { lSh: [-0.2 * k, 0, 0.16 + 0.5 * k], rSh: [-0.2 * k, 0, -0.16 - 0.5 * k], lEl: [-0.25 - 1.3 * k, 0, 0], rEl: [-0.25 - 1.3 * k, 0, 0], head: [0, 0, 0.15 * k], ...extra });
}
function sitPose(h, t, extra = {}) { standPose(h, t, { lHip: [-1.5, 0, 0.1], rHip: [-1.5, 0, -0.1], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], ...extra }); }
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
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
const STORM = [0x3e4652, 0x5a6470, 0x8a949e, 0x6a727c];
const WARM = [0x3f88d8, 0x7ab0e8, 0xffe0b0, 0xf0d8a8];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
function popIn(o, t, a, b = a + 0.3, s = 1) { o.scale.setScalar(0.001 + s * easeOut(range(t, a, b))); }
function face(o, c) { o.lookAt(c.position); }
function transparentCard(cd) { cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; }); return cd; }
function bigText(text, w, h, color = '#ffd34a') {
  return transparentCard(card(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); g.textAlign = 'center'; const f = fitText(g, text, W * 0.94, H * 0.8); g.lineJoin = 'round'; g.strokeStyle = '#1a1a1a'; g.lineWidth = f * 0.14; g.strokeText(text, W / 2, H / 2 + f * 0.36); g.fillStyle = color; g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true }));
}
function stamp(text, w = 4, h = 1.4) {
  return transparentCard(card(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = '#e8262a'; g.lineWidth = H * 0.09; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16); g.fillStyle = '#e8262a'; g.textAlign = 'center'; const f = fitText(g, text, W * 0.8, H * 0.6); g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true }));
}
function addPeople(scene, list) { return list.map(([f, x, z, ry = 0, s = 1]) => { const h = f(); h.root.position.set(x, 0, z); h.root.rotation.y = ry; h.root.scale.setScalar(s); scene.add(h.root); return h; }); }
function holdIn(h, side, obj, off = [0, -0.1, 0.03]) { h.j[side + 'Wr'].add(obj); obj.position.set(...off); return obj; }



// ---------- night look ----------
const NIGHT = [0x040818, 0x0a1634, 0x1f3566, 0x0a1020];
const SPACE = [0x010208, 0x02040c, 0x040818, 0x010208];
function nightStage(makeStage, size = 8, { stars = true, pal = NIGHT } = {}) {
  const scene = makeStage({ shadowSize: size });
  sky(scene, ...pal); lights(scene, 0.55, 1.0);
  const k = scene.userData.key; k.intensity = 1.1; k.color.set(0xb0c4ff);
  scene.children.forEach(c => { if (c.isHemisphereLight) { c.color.set(0x6a86c8); c.groundColor.set(0x1a2238); } if (c.isDirectionalLight && c !== k) c.color.set(0x8ab0ff); });
  scene.environmentIntensity = 0.35;
  if (stars) scene.userData.sky.add(nightStars(1700, 70, 3));
  return scene;
}
function nightHill(scene, seed = 4) {
  hideGround(scene);
  const gw = grassWorld(220, seed); gw.traverse(o => { if (o.material) o.material.color && o.material.color.multiplyScalar(0.55); }); scene.add(gw);
  const r = rng(seed + 3);
  for (let i = 0; i < 10; i++) { const p = pine(3 + r() * 3, false); const a = -0.6 - r() * 2.0, d = 18 + r() * 20; p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(p); }
  return gw;
}
function pin(o, c, dist, dx = 0, dy = 0) {
  c.updateMatrixWorld(); const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
  const right = new THREE.Vector3().crossVectors(fwd, c.up).normalize(); const up = new THREE.Vector3().crossVectors(right, fwd);
  o.position.copy(c.position).addScaledVector(fwd, dist).addScaledVector(right, dx).addScaledVector(up, dy); o.quaternion.copy(c.quaternion);
}
function counterCard(w, h) {
  return transparentCard(card(w, h, (g, W, H, n = 0) => {
    g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.lineJoin = 'round';
    const big = n >= 100 ? '100+' : String(Math.floor(n)); const f = fitText(g, '100+', W * 0.6, H * 0.62);
    g.font = `700 ${f}px Cap, sans-serif`; g.strokeStyle = '#1a1a1a'; g.lineWidth = f * 0.13; g.strokeText(big, W / 2, H * 0.55); g.fillStyle = '#ffd34a'; g.fillText(big, W / 2, H * 0.55);
    const f2 = fitText(g, 'METEORS AN HOUR', W * 0.9, H * 0.2); g.lineWidth = f2 * 0.16; g.strokeText('METEORS AN HOUR', W / 2, H * 0.86); g.fillStyle = '#ffffff'; g.fillText('METEORS AN HOUR', W / 2, H * 0.86);
  }, { px: 1024, emissive: true }));
}

// ---------- our own characters ----------
function rosa() { return makeHuman('plain', { cloth: 0xf2c23a, skirt: 0xf2c23a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function leo() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x15100c, beard: false, shoes: true, skin: 0x8a5a3c }); }
function astronomer() { return makeHuman('plain', { cloth: 0x2a3f7a, hair: 0xeeeeee, beard: false, shoes: true, collar: 0xffffff, skin: 0xf0c09a }); }
// sitting on the ground, legs forward. root.y must be lowered by GROUND_SIT * scale
const GROUND_SIT = -0.78;
function groundSit(h, t, extra = {}) { standPose(h, t, { lHip: [-1.45, 0, 0.12], rHip: [-1.45, 0, -0.12], lKn: [0.35, 0, 0], rKn: [0.45, 0, 0], lSh: [0.35, 0, 0.35], rSh: [0.35, 0, -0.35], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0], ...extra }); }
function kidsOnBlanket(scene, s = 0.8) {
  scene.add(blanket(2.0, 1.5));
  const a = rosa(), b = leo();
  a.root.scale.setScalar(s); b.root.scale.setScalar(s);
  a.root.position.set(-0.42, GROUND_SIT * s, 0.1); b.root.position.set(0.42, GROUND_SIT * s, 0.1);
  scene.add(a.root, b.root);
  return [a, b];
}

// ============ SHOT 1: the year's first big meteor shower ============
function shotHill({ makeStage }) {
  const scene = nightStage(makeStage, 6); nightHill(scene);
  const [a, b] = kidsOnBlanket(scene);
  a.root.rotation.y = b.root.rotation.y = Math.PI; // facing -z, toward the sky
  const R = V(6, 26, -44);
  const ms = meteorShower({ radiant: R, n: 12, inner: 3, outer: 20, len: 8, period: 1.6, seed: 5, width: 0.4, plane: [V(1, 0, 0), V(0, 1, 0.5)] }); scene.add(ms);
  const c = bigCam(38);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 4, [3, 6, -4]);
      ms.update(t + 0.4, 0.9);
      groundSit(a, t, { head: [-0.55, 0.15, 0], chest: [-0.15, 0, 0] });
      groundSit(b, t, { head: [-0.6, -0.1, 0], chest: [-0.15, 0, 0], rSh: [-2.5 * easeOut(range(t, 1.2, 1.7)), 0, -0.25], rEl: [-0.15, 0, 0] });
      a.setMouth(0.3 + 0.3 * range(t, 1.5, 1.8)); b.setMouth(0.4 * range(t, 1.2, 1.5));
      const k = easeInOut(range(t, 0, 3.7));
      place(c, [lerp(0.9, 0.7, k), lerp(0.95, 0.9, k), lerp(2.7, 2.2, k)], [lerp(0.0, 0.1, k), lerp(1.4, 1.8, k), -5]);
      return { dof: { focus: 3, aperture: 0, maxblur: 0 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 2: named after a constellation that no longer exists ============
function shotGhost({ makeStage }) {
  const scene = nightStage(makeStage, 6); hideGround(scene);
  const con = constellation(QUAD_PTS, QUAD_LINKS, { scale: 1.6, starSize: 1.2, r: 0.03 }); con.position.set(-2.6, 2.2, -18); scene.add(con);
  const q = bigText('?', 1.2, 1.6, '#ffd34a'); scene.add(q);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const reveal = easeOut(range(t, 0, 0.9));
      const gone = easeInOut(range(t, 1.5, 2.4));
      const flick = t > 1.2 && t < 1.6 ? (Math.sin(t * 60) > 0 ? 1 : 0.2) : 1;
      con.set(null, 0.9 * (1 - gone) * flick, 1 - 0.75 * gone, reveal);
      place(c, [0, 0, lerp(0.6, 0, easeInOut(range(t, 0, 2.7)))], [0, 0.2, -18]);
      pin(q, c, 4, 0, 0.15); popIn(q, t, 1.9, 2.2);
      return { bloom: 1.0 };
    },
  };
}

// ============ SHOT 3: they're called the Quadrantids ============
function shotName({ makeStage }, variant = 0) {
  const scene = nightStage(makeStage, 6); nightHill(scene, 6 + variant);
  const R = V(-2, 22, -40);
  const ms = meteorShower({ radiant: R, n: 22, inner: 1.5, outer: 14, len: 9, period: 1.3, seed: 11 + variant, width: 0.45, plane: [V(1, 0, 0), V(0, 1, 0.45)] }); scene.add(ms);
  const glow = glowSprite(0x9fd0ff, 10); glow.position.copy(R); glow.material.opacity = 0.35; scene.add(glow);
  const title = bigText('QUADRANTIDS', 2.9, 0.62); scene.add(title);
  let kid = null;
  if (variant) { kid = rosa(); kid.root.position.set(1.2, 0, -3.2); kid.root.rotation.y = Math.PI + 0.5; scene.add(kid.root); }
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, -3), 4, [3, 6, -4]);
      ms.update(t + 3, variant ? 1 : 0.5 + 0.5 * range(t, 0, 2.5));
      const k = easeInOut(range(t, 0, 3.0));
      if (kid) { standPose(kid, t, { head: [-0.5, 0, 0], rSh: [-2.7, 0, -0.2], rEl: [-0.1, 0, 0] }); place(c, [lerp(2.6, 2.9, k), 1.0, lerp(0.6, 0.4, k)], [-0.2, 3.9, -10]); }
      else place(c, [0, 1.2, lerp(1.2, 0.4, k)], [-0.3, lerp(4.2, 4.8, k), -10]);
      pin(title, c, 3, 0, 0.5); popIn(title, t, variant ? 0.05 : 0.15, variant ? 0.35 : 0.5);
      return { bloom: 1.0 };
    },
  };
}
const shotKept = (o) => shotName(o, 1);

// ============ SHOT 4: more than a hundred meteors an hour ============
function shotRate({ makeStage }) {
  const scene = nightStage(makeStage, 6); nightHill(scene, 8);
  const [a, b] = kidsOnBlanket(scene, 0.8);
  const R = V(0, 18, -40);
  const ms = meteorShower({ radiant: R, n: 30, inner: 2, outer: 18, len: 8, period: 1.0, seed: 21, width: 0.4, plane: [V(1, 0, 0), V(0, 1, 0.45)] }); scene.add(ms);
  const cnt = counterCard(1.7, 0.95); scene.add(cnt);
  const c = bigCam(36);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 4, [-2, 6, 5]);
      ms.update(t + 6, 0.4 + 0.6 * range(t, 0, 2.5));
      const ch = easeOut(range(t, 1.9, 2.3));
      // they stand up and cheer at the number
      for (const [h, ph, x] of [[a, 0, -0.55], [b, 1.3, 0.55]]) {
        h.root.position.set(x, lerp(GROUND_SIT * 0.8, 0, ch), 0.1);
        if (ch < 0.5) groundSit(h, t, { head: [-0.5, 0, 0] }); else cheerPose(h, t, 1, ph);
        h.setMouth(0.2 + 0.6 * ch);
      }
      const n = lerp(0, 100, easeOut(range(t, 1.9, 2.9)));
      const key = Math.floor(n); if (key !== last) { cnt.tex.redraw(n); last = key; }
      const k = easeInOut(range(t, 0, 3.9));
      place(c, [lerp(0.3, 0, k), lerp(0.9, 1.1, k), lerp(4.2, 4.9, k)], [0, lerp(1.6, 2.2, k), 0]);
      pin(cnt, c, 3, 0.72, 0.4); popIn(cnt, t, 1.85, 2.1);
      return { dof: { focus: 4.5, aperture: 0, maxblur: 0 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 5: but search the sky for the Quadrant, and you won't find it ============
function shotSearch({ makeStage }) {
  const scene = nightStage(makeStage, 5); nightHill(scene, 9);
  const b = leo(); b.root.scale.setScalar(0.8); b.root.position.set(0, 0, 0.78); b.root.rotation.y = Math.PI; scene.add(b.root);
  const tel = telescope(1.3); tel.position.set(0, 0, 0); scene.add(tel);
  const a = rosa(); a.root.scale.setScalar(0.8); a.root.position.set(1.1, 0, 0.5); a.root.rotation.y = Math.PI - 0.5; scene.add(a.root);
  const map = card(0.6, 0.45, (g, W, H) => {
    g.fillStyle = '#0f1a40'; g.fillRect(0, 0, W, H); const r = rng(4); g.fillStyle = '#fff'; for (let i = 0; i < 50; i++) { g.beginPath(); g.arc(r() * W, r() * H, 1.5 + r() * 2.5, 0, 7); g.fill(); }
    g.strokeStyle = '#ffd34a'; g.lineWidth = 6; g.setLineDash([14, 10]); g.beginPath(); g.arc(W * 0.5, H * 0.52, H * 0.3, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffd34a'; g.textAlign = 'center'; fitText(g, 'QUADRANT?', W * 0.8, H * 0.16); g.fillText('QUADRANT?', W / 2, H * 0.15);
  }, { px: 512, emissive: true });
  scene.add(map);
  const st = stamp('NOT FOUND', 2.4, 0.75); scene.add(st);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0.5, 0.8, 0), 4, [-2, 6, 5]);
      const sweep = Math.sin(t * 1.4) * 0.3;
      tel.tube.rotation.set(0.6, sweep, 0, 'YXZ');
      standPose(b, t, { chest: [0.35, 0, 0], head: [0.1, 0, 0], rSh: [-1.0, 0, -0.1], rEl: [-0.8, 0, 0], lSh: [-1.0, 0, 0.1], lEl: [-0.8, 0, 0] });
      const shrug = easeOut(range(t, 2.1, 2.5));
      if (t < 2.1) standPose(a, t, { head: [-0.3, 0, 0], lSh: [-2.0, 0, 0.2], lEl: [-0.5, 0, 0], rSh: [-2.0, 0, -0.2], rEl: [-0.5, 0, 0] });
      else shrugPose(a, t, shrug, { head: [0, 0, 0] });
      a.setMouth(0.4 * shrug);
      // map held up over her head, then lowered
      const up = 1 - shrug;
      map.position.set(1.1 + 0.18, lerp(0.95, 1.55, up), 0.5 - 0.35); map.rotation.set(0.5 * up, -0.5 + Math.PI, 0); map.visible = true;
      map.rotation.y = 0.5; map.quaternion.setFromEuler(new THREE.Euler(-0.4 * up, 0.35, 0));
      const k = easeInOut(range(t, 0, 3.7));
      place(c, [lerp(2.3, 2.0, k), lerp(1.35, 1.3, k), lerp(3.4, 3.0, k)], [0.45, 1.15, -0.3]);
      pin(st, c, 3, -0.9, 0.62); popIn(st, t, 2.05, 2.3, 0.75); st.rotateZ(0.08);
      return { dof: { focus: 3.2, aperture: 0.001, maxblur: 0.006 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 6: in 1795, French astronomer Jérôme Lalande drew a new star pattern ============
function shotLalande({ makeStage }) {
  const scene = nightStage(makeStage, 5); hideGround(scene);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const p = astronomer(); p.root.position.set(-0.75, 0, 0.15); p.root.rotation.y = 0.55; scene.add(p.root);
  const ch = starChart(2.0, 1.42); ch.position.set(0.55, 1.45, -0.2); ch.rotation.y = -0.25; ch.rotation.x = -0.08; scene.add(ch);
  const em = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.7 });
  for (const x of [-0.75, 0.75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.06), em); l.position.set(x * 1.2, -0.5, -0.15); ch.add(l); }
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.8 })); holdIn(p, 'r', quill, [0, -0.12, 0.05]);
  const lamp = glowSprite(0xffb060, 1.6); lamp.position.set(-1.6, 1.3, -0.6); scene.add(lamp);
  const pl = new THREE.PointLight(0xffa050, 6, 8, 1.5); pl.position.set(-1.6, 1.4, -0.5); scene.add(pl);
  const yr = label('1795', 0.9, 0.38, '#d8262a', '#ffffff'); scene.add(yr);
  const name = label('JÉRÔME LALANDE', 1.7, 0.3, '#ffffff', '#1a1a1a'); scene.add(name);
  const c = bigCam(34);
  let lastK = -1;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 4, [3, 7, 4]);
      const k = range(t, 3.6, 5.2); const kk = Math.round(k * 40) / 40; if (kk !== lastK) { ch.tex.redraw(kk); lastK = kk; }
      const draw = range(t, 3.5, 5.3) > 0 && range(t, 3.5, 5.3) < 1;
      standPose(p, t, { chest: [0.05, -0.2, 0], head: [0.1, -0.35, 0], rSh: [-1.5 + (draw ? Math.sin(t * 9) * 0.12 : 0), 0.3, -0.25 + (draw ? Math.cos(t * 7) * 0.1 : 0)], rEl: [-0.6, 0, 0], lSh: [0.1, 0, 0.2], lEl: [-0.4, 0, 0] });
      p.setMouth(0.15);
      const cm = easeInOut(range(t, 0, 5.3));
      place(c, [lerp(-0.2, 0.25, cm), lerp(1.55, 1.5, cm), lerp(3.6, 3.0, cm)], [lerp(-0.1, 0.25, cm), 1.35, 0]);
      pin(yr, c, 2.6, -1.05, 0.55); popIn(yr, t, 0.05, 0.3);
      pin(name, c, 2.6, -0.75, 0.2); popIn(name, t, 0.9, 1.15);
      name.visible = t < 3.6; yr.visible = t < 3.6 || true;
      return { dof: { focus: 3.1, aperture: 0.001, maxblur: 0.006 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 7: a mural quadrant, a giant star-measuring tool fixed to a wall ============
function shotQuadrant({ makeStage }) {
  const scene = nightStage(makeStage, 6); hideGround(scene);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const q = muralQuadrant(2.4); q.position.set(-1.2, 3.7, 0); scene.add(q);
  const p = astronomer(); scene.add(p.root);
  const lamp = glowSprite(0xffb060, 1.4); lamp.position.set(1.9, 1.0, 0.9); scene.add(lamp);
  const pl = new THREE.PointLight(0xffa050, 10, 10, 1.5); pl.position.set(1.9, 1.2, 1.0); scene.add(pl);
  const lab = label('MURAL QUADRANT', 1.9, 0.34, '#ffd34a', '#1a1a1a'); scene.add(lab);
  const star = glowSprite(0xffffff, 2.2); star.position.set(-9, 14, 0.6); scene.add(star);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 5, [2, 7, 6]);
      const a = lerp(-0.62, -0.74, easeInOut(range(t, 0.6, 3.2)));
      q.arm.rotation.z = a;
      const L = q.R * 1.1 + 0.1; const eye = V(-1.2 + Math.cos(a) * L, 3.7 + Math.sin(a) * L, 0.12);
      // observer stands at the eyepiece, looking up the tube
      p.root.position.set(eye.x + 0.32, 0, 0.42); p.root.rotation.y = -1.25;
      standPose(p, t, { chest: [-0.15, 0, 0], head: [-0.45, 0, 0], drop: 0, rSh: [-1.6, 0, 0.1], rEl: [-0.9, 0, 0], lSh: [-0.5, 0, 0.3], lEl: [-1.5, 0, 0] });
      const k = easeInOut(range(t, 0, 4.7));
      place(c, [lerp(1.6, 1.0, k), lerp(2.6, 2.3, k), lerp(8.6, 6.4, k)], [lerp(0.0, 0.1, k), lerp(2.6, 2.2, k), 0]);
      pin(lab, c, 3, 0, 0.55); popIn(lab, t, 0.1, 0.4);
      return { dof: { focus: lerp(8.6, 6.4, k), aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 8: later, meteors were seen flying out of it ============
function shotRadiant({ makeStage }) {
  const scene = nightStage(makeStage, 6); hideGround(scene);
  const con = constellation(QUAD_PTS, QUAD_LINKS, { scale: 2.2, starSize: 1.4, r: 0.03 }); con.position.set(-3.5, 3.5, -26); scene.add(con);
  const ctr = V(-3.5 + 1.3 * 2.2, 3.5 - 1.3 * 2.2, -26);
  const ms = meteorShower({ radiant: ctr, n: 26, inner: 1.0, outer: 6, len: 7, period: 1.1, seed: 31, width: 0.4, plane: [V(1, 0, 0), V(0, 1, 0)] }); scene.add(ms);
  const c = bigCam(38);
  return {
    scene, camera: c,
    update(t) {
      con.set(null, 0.85, 1, 1);
      ms.update(t + 2, 0.3 + 0.7 * range(t, 0.2, 1.2));
      place(c, [0, 0.4, lerp(1.5, 0, easeInOut(range(t, 0, 2.7)))], [ctr.x * 0.6, ctr.y * 0.6 + 0.6, -26]);
      return { bloom: 1.0 };
    },
  };
}

// ============ SHOT 9 + 10: 1922, 88 official constellations; the Quadrant didn't make the list ============
function boardScene(makeStage) {
  const scene = nightStage(makeStage, 6); hideGround(scene);
  const bd = constellationBoard(11, 8, 0.5, 0.38, 0.07); bd.position.set(0, 2.2, -6); scene.add(bd);
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(bd.W + 0.5, bd.H + 0.5), new THREE.MeshBasicMaterial({ color: 0x0a1230, transparent: true, opacity: 0.75 })); frame.position.set(0, 2.2, -6.02); scene.add(frame);
  return { scene, bd };
}
function shotList({ makeStage }) {
  const { scene, bd } = boardScene(makeStage);
  const yr = label('1922', 1.0, 0.42, '#d8262a', '#ffffff'); scene.add(yr);
  const n88 = bigText('88', 1.4, 1.0); scene.add(n88);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      bd.tiles.forEach((m, i) => { const col = i % 11, row = Math.floor(i / 11); const t0 = 0.5 + (col + row) * 0.09; const s = easeOut(range(t, t0, t0 + 0.35)); m.scale.setScalar(0.001 + s); m.material.opacity = s; });
      bd.quad.position.set(bd.W / 2 + 0.75, 0.2 + Math.sin(t * 2) * 0.05, 0.2); bd.quad.rotation.z = 0.12 + Math.sin(t * 1.5) * 0.05; bd.quad.scale.setScalar(1.3 * easeOut(range(t, 1.5, 1.9)) + 0.001);
      const k = easeInOut(range(t, 0, 4.7));
      place(c, [lerp(-0.6, 0.3, k), 2.2, lerp(2.4, 1.5, k)], [lerp(-0.2, 0.3, k), 2.2, -6]);
      pin(yr, c, 2.5, -1.05, 0.62); popIn(yr, t, 0.05, 0.3);
      pin(n88, c, 2.5, 1.2, 0.5); popIn(n88, t, 2.55, 2.85, 0.6);
      return { bloom: 0.6 };
    },
  };
}
function shotDropped({ makeStage }) {
  const { scene, bd } = boardScene(makeStage);
  const st = stamp('LEFT OUT', 2.0, 0.66); scene.add(st);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      bd.tiles.forEach(m => { m.scale.setScalar(1); m.material.opacity = 1; });
      // the Quadrant tile bumps against the full board, then falls away
      const bump = Math.sin(range(t, 0.1, 0.6) * Math.PI) * 0.25;
      const fall = easeIn(range(t, 0.7, 2.0));
      bd.quad.position.set(bd.W / 2 + 0.75 - bump, 0.2 - fall * 4.5, 0.2 + fall * 0.5); bd.quad.rotation.z = 0.12 + fall * 2.4; bd.quad.scale.setScalar(1.3);
      place(c, [1.6, 2.1, 0.2], [2.9, 1.6, -6]);
      pin(st, c, 2.6, -0.35, 0.5); popIn(st, t, 0.55, 0.8); st.rotateZ(-0.1);
      return { bloom: 0.6 };
    },
  };
}

// ============ SHOT 11: its stars went to Boötes, the Herdsman ============
function shotBootes({ makeStage }) {
  const scene = nightStage(makeStage, 6); hideGround(scene);
  const con = constellation(QUAD_PTS, QUAD_LINKS, { scale: 1.5, starSize: 1.2, r: 0.03, color: 0xffd34a }); con.position.set(-2.6, 2.6, -16); scene.add(con);
  const kite = constellation(KITE_PTS, KITE_LINKS, { scale: 1.5, starSize: 1.2, r: 0.03, color: 0x9fd0ff }); kite.position.set(-2.6, 2.6, -16); scene.add(kite);
  // the 7 quadrant stars slide to the right into the kite figure
  const off = V(4.6, -2.0, 0);
  const lab = label('BOÖTES', 1.2, 0.34, '#2f7fd0', '#ffffff'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0.2, 1.6));
      const pos = QUAD_PTS.map(([x, y], i) => V(x * 1.5, y * 1.5, 0).lerp(V(KITE_PTS[i][0] * 1.5, KITE_PTS[i][1] * 1.5, 0).add(off), k));
      con.set(pos, 0.9 * (1 - range(t, 0.1, 0.6)), 1 - k, 1);
      kite.position.set(-2.6, 2.6, -16); kite.set(QUAD_PTS.map((p, i) => V(KITE_PTS[i][0] * 1.5, KITE_PTS[i][1] * 1.5, 0).add(off)), 0.9, k, range(t, 1.4, 2.3));
      place(c, [0.6, 1.0, 0], [0.9, 1.0, -16]);
      pin(lab, c, 3, -0.95, 0.5); popIn(lab, t, 1.6, 1.85);
      return { bloom: 1.0 };
    },
  };
}

// ============ SHOT 13: their source? a 3 km rock that may be a dead comet ============
function shotRock({ makeStage }) {
  const scene = nightStage(makeStage, 4, { pal: SPACE }); hideGround(scene);
  lights(scene, 0.15, 0.5); scene.userData.key.intensity = 3.0; scene.userData.key.color.set(0xfff2e0);
  const rock = spaceRock(1.0, 7); scene.add(rock);
  const dust = dustStream(700, 14, 0.9, 5, 0xb8aa98, 0.06); dust.position.set(-7.5, 0, 0); scene.add(dust);
  const bar = dashLine(18, 0.02, 0xffd34a); scene.add(bar);
  const km = bigText('3 KM', 1.0, 0.42, '#ffd34a'); scene.add(km);
  const nm = label('2003 EH1', 1.3, 0.3, '#ffffff', '#1a1a1a'); scene.add(nm);
  const dead = bigText('DEAD COMET?', 1.6, 0.4, '#ffffff'); scene.add(dead);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 3, [6, 3, 2], 40);
      rock.rotation.set(0.3, t * 0.25, 0.2);
      dust.update(-t * 0.5);
      bar.set(u => V(-1.35 + 2.7 * u, 1.3, 0), easeOut(range(t, 1.0, 1.6)));
      km.position.set(0, 1.62, 0); popIn(km, t, 1.3, 1.6, 1);
      const k = easeInOut(range(t, 0, 4));
      place(c, [lerp(0.6, 0.2, k), lerp(0.6, 0.5, k), lerp(5.6, 5.0, k)], [0.0, 0.55, 0]); km.quaternion.copy(c.quaternion);
      pin(nm, c, 2.6, -0.95, 0.3); popIn(nm, t, 1.4, 1.65);
      pin(dead, c, 2.6, 0.62, -0.2); popIn(dead, t, 2.2, 2.5, 0.8);
      return { bloom: 0.6 };
    },
  };
}

// ============ SHOT 14: each January, Earth ploughs through its dust ============
function shotDust({ makeStage }) {
  const scene = nightStage(makeStage, 4, { pal: SPACE }); hideGround(scene);
  lights(scene, 0.3, 0.6); scene.userData.key.intensity = 3.0; scene.userData.key.color.set(0xfff2e0);
  const e = globe(1.5, { axis: false }); scene.add(e);
  const atm = glowSprite(0x6ab0ff, 4.4); atm.material.opacity = 0.45; scene.add(atm);
  const dust = dustStream(2600, 40, 2.6, 8, 0xd8c8b0, 0.07); scene.add(dust);
  const fl = []; const r = rng(3);
  for (let i = 0; i < 28; i++) { const s = glowSprite(0xfff0c0, 0.25); const a = r() * 6.283, b = (r() - 0.5) * 2.6; s.userData = { a, b, ph: r() * 6 }; scene.add(s); fl.push(s); }
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 3, [5, 2, 4], 40);
      e.spin.rotation.y = t * 0.3; e.tilt.rotation.z = 0.41;
      dust.update(t * 4.5);
      // sparks on the leading (right) side where dust hits the air
      fl.forEach(s => { const { a, b, ph } = s.userData; const lit = Math.max(0, Math.sin(t * 9 + ph * 3)) ** 6; s.position.set(1.55 * Math.cos(b * 0.6), 1.55 * Math.sin(b * 0.6) * Math.cos(a) * 0.9, 1.55 * Math.sin(a) * 0.5 + 0.6); s.material.opacity = lit; });
      const k = easeInOut(range(t, 0, 2.9));
      place(c, [lerp(-1.0, -0.4, k), lerp(0.8, 0.5, k), lerp(7.2, 6.2, k)], [0.3, 0, 0]);
      return { bloom: 0.9 };
    },
  };
}

// ============ SHOT 15: the peak lasts only a few hours ============
function shotHours({ makeStage }) {
  const scene = nightStage(makeStage, 3); nightHill(scene, 12);
  scene.add(blanket(2.0, 1.5));
  const hg = hourglass(0.6); hg.position.set(0, 0.01, 0); scene.add(hg);
  const R = V(1, 12, -30);
  const ms = meteorShower({ radiant: R, n: 14, inner: 2, outer: 12, len: 6, period: 1.1, seed: 41, width: 0.35, plane: [V(1, 0, 0), V(0, 1, 0.4)] }); scene.add(ms);
  const lab = bigText('A FEW HOURS', 2.2, 0.5); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.3, 0), 2, [-2, 6, 5]);
      hg.set(easeInOut(range(t, 0.1, 1.9)));
      ms.update(t + 1, 1);
      const k = easeInOut(range(t, 0, 2.0));
      place(c, [lerp(0.5, 0.35, k), lerp(0.5, 0.45, k), lerp(2.0, 1.7, k)], [0, 0.42, 0]);
      pin(lab, c, 2.6, 0, 0.55); popIn(lab, t, 0.0, 0.25);
      return { dof: { focus: 1.8, aperture: 0.002, maxblur: 0.008 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 16: so the shooting stars outlived their constellation ============
function shotCatch({ makeStage }) {
  const scene = nightStage(makeStage, 6); nightHill(scene, 14);
  const [a, b] = kidsOnBlanket(scene, 0.8);
  const fb = fireball(0.9); scene.add(fb);
  const ms = meteorShower({ radiant: V(-3, 20, -40), n: 14, inner: 3, outer: 18, len: 8, period: 1.5, seed: 51, width: 0.4, plane: [V(1, 0, 0), V(0, 1, 0.45)] }); scene.add(ms);
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 4, [-2, 6, 5]);
      ms.update(t + 9, 0.8);
      const u = range(t, 0.5, 1.9);
      fb.set(V(-16, 16, -30), V(14, 7, -30), u, 0.45);
      const flash = Math.sin(Math.PI * u) * (u > 0 && u < 1 ? 1 : 0);
      lights(scene, 0.55 + flash * 0.8, 1.0);
      const ch = easeOut(range(t, 1.2, 1.6));
      for (const [h, ph, x, s] of [[a, 0, -0.5, 1], [b, 1.3, 0.5, -1]]) {
        h.root.position.set(x, lerp(GROUND_SIT * 0.8, 0, ch), 0.1);
        if (ch < 0.5) groundSit(h, t, { head: [-0.6, s * 0.3, 0] }); else cheerPose(h, t, 1, ph);
        h.setMouth(0.2 + 0.6 * ch);
      }
      const k = easeInOut(range(t, 0, 4.4));
      place(c, [lerp(0.2, 0.6, k), lerp(0.8, 1.2, k), lerp(3.6, 6.5, k)], [0, lerp(1.9, 3.0, k), 0]);
      return { bloom: 1.0 };
    },
  };
}

// ============ SHOT 17: but you have to be quick to catch them (end title) ============
function shotEnd({ makeStage }) {
  const scene = nightStage(makeStage, 6); nightHill(scene, 16);
  const [a, b] = kidsOnBlanket(scene, 0.8);
  a.root.rotation.y = b.root.rotation.y = Math.PI;
  const R = V(2, 22, -40);
  const ms = meteorShower({ radiant: R, n: 26, inner: 2, outer: 20, len: 9, period: 1.2, seed: 61, width: 0.45, plane: [V(1, 0, 0), V(0, 1, 0.45)] }); scene.add(ms);
  const title = bigText('QUICK, LOOK UP!', 3.0, 0.62); scene.add(title);
  const c = bigCam(38);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 4, [3, 6, -4]);
      ms.update(t + 4, 1);
      groundSit(a, t, { head: [-0.6, 0.1, 0], chest: [-0.15, 0, 0], lSh: [-2.6, 0, 0.3], lEl: [-0.1, 0, 0] });
      groundSit(b, t, { head: [-0.6, -0.1, 0], chest: [-0.15, 0, 0], rSh: [-2.6, 0, -0.3], rEl: [-0.1, 0, 0] });
      const k = easeInOut(range(t, 0, 4.7));
      place(c, [lerp(1.2, 0.5, k), lerp(0.8, 1.0, k), lerp(3.0, 4.4, k)], [0.2, lerp(2.0, 2.6, k), -6]);
      pin(title, c, 3, 0, 0.5); popIn(title, t, 0.0, 0.35);
      return { bloom: 1.0 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.72, build: shotHill },
  { start: 3.72, end: 6.40, build: shotGhost },
  { start: 6.40, end: 9.43, build: shotName },
  { start: 9.43, end: 13.35, build: shotRate },
  { start: 13.35, end: 17.09, build: shotSearch },
  { start: 17.09, end: 22.41, build: shotLalande },
  { start: 22.41, end: 27.10, build: shotQuadrant },
  { start: 27.10, end: 29.77, build: shotRadiant },
  { start: 29.77, end: 34.49, build: shotList },
  { start: 34.49, end: 36.65, build: shotDropped },
  { start: 36.65, end: 39.28, build: shotBootes },
  { start: 39.28, end: 41.00, build: shotKept },
  { start: 41.00, end: 44.99, build: shotRock },
  { start: 44.99, end: 47.90, build: shotDust },
  { start: 47.90, end: 49.90, build: shotHours },
  { start: 49.90, end: 54.27, build: shotCatch },
  { start: 54.27, end: DURATION + 1, build: shotEnd },
];
