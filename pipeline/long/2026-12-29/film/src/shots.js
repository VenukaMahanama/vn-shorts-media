import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sparks, wallClock, flatCap, cloud, starField, rod } from './props.js';
import { crystalBall, ball1907, timeBall, mast, observatory, hill, ship, water, tower, cityBlock, crowd, numerals, ashFall, seesaw, seaMap, yearCard, dialCard } from './tsprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2026-12-29: "Times Square Ball Drop: Why Drop a Ball at New Year?"
// Trend: Times Square readies its New Year's Eve ball (2027 numerals raised, ABC7 NY 26 Dec 2026;
// 2027 Waterford crystal designs unveiled, Times Square Alliance 27 Dec 2026).
// Original cartoon people, buildings, ships and balls only: no logos, real faces or real brand marks.
// 1 unit = 1 m (city scale is symbolic).
// ======================================================================
export const CAPTIONS = [
  [0.17, 'Why does New'],
  [1.01, 'York drop a glowing'],
  [2.28, 'ball'],
  [2.64, 'to start the New'],
  [3.63, 'Year?'],
  [4.01, 'Blame sailors'],
  [5.86, 'Times Square\'s crystal'],
  [7.37, 'ball is 12.5'],
  [8.26, 'feet wide'],
  [8.95, 'and weighs over'],
  [10.60, '12,000 pounds'],
  [12.15, 'But the idea'],
  [13.34, 'is almost 200'],
  [14.62, 'years old'],
  [15.64, 'In 1833'],
  [16.37, 'Greenwich Observatory'],
  [18.06, 'in England put'],
  [19.16, 'a red ball'],
  [19.99, 'on a pole'],
  [20.82, 'Every day it climbed'],
  [22.01, 'up'],
  [22.28, 'and at exactly'],
  [23.58, '1 o\'clock'],
  [24.55, 'it dropped'],
  [25.61, 'Ships on the river'],
  [26.50, 'watched it'],
  [27.03, 'and set their'],
  [27.80, 'clocks'],
  [28.27, 'because at sea'],
  [29.37, 'an exact clock'],
  [30.41, 'tells sailors where'],
  [31.83, 'they are'],
  [32.57, 'Then New York'],
  [33.42, 'banned the New'],
  [34.33, 'Year fireworks'],
  [35.24, 'after hot ash'],
  [36.16, 'fell on the crowds'],
  [37.46, 'So in 1907'],
  [38.42, 'they lowered a ball'],
  [39.98, 'instead'],
  [40.72, 'iron and wood'],
  [42.10, '700 pounds'],
  [43.23, 'with 100 light'],
  [44.60, 'bulbs'],
  [45.28, 'Today\'s ball is about'],
  [47.03, '17 times heavier'],
  [48.48, 'with 5,280 crystals'],
  [51.56, 'So at midnight'],
  [52.51, 'the whole world'],
  [53.46, 'watches'],
  [53.96, 'a sailor\'s clock', 55.39],
  [55.70, 'IT STARTED AT SEA', 59.5],
];
export const DURATION = 59.5;
export const FADES = [[11.95, 12.1, 12.2, 12.4]];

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
function pal() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x1a1210, beard: false, shoes: true, longHair: true, skin: 0x8a5a3c }); }
function sailor() { const h = makeHuman('plain', { cloth: 0x24407a, hair: 0x3a2a1a, beard: 0x3a2a1a, fullBeard: true, shoes: true, collar: 0xffffff, skin: 0xe0a882 }); const c = flatCap(0x1d2e55); h.j.head.add(c); return h; }
function sailor2() { const h = makeHuman('plain', { cloth: 0xf2f2f2, hair: 0x15100c, beard: false, shoes: true, collar: 0x24407a, skin: 0x9a6648 }); const c = flatCap(0xf2f2f2); h.j.head.add(c); return h; }
function oldNY() { return makeHuman('plain', { cloth: 0x3a3030, hair: 0x5a4030, beard: 0x5a4030, shoes: true, collar: 0xffffff, tie: 0x8a1a1a, skin: 0xe8b090 }); }

// the modern square: tower + ball on its pole + city + crowd
function modernSquare(scene, { ballY = null } = {}) {
  street(scene, 220, 0x2e3240);
  const tw = tower('new', { w: 6, d: 6, h: 18, pole: 8, seed: 7 }); tw.position.set(0, 0, -14); scene.add(tw);
  const city = cityBlock(30, 20, 50, 9, { night: true, skip: (x, z) => z > -8 || Math.abs(x) < 7 }); scene.add(city);
  for (const [x, z, ry, sd] of [[-20, -4, 1.57, 2], [20, -4, -1.57, 5]]) { const t2 = tower('new', { w: 6, d: 14, h: 9 + sd, pole: 0.1, seed: 11 + sd }); t2.position.set(x, 0, z); t2.rotation.y = ry; scene.add(t2); }
  const ball = crystalBall(1.9); scene.add(ball);
  const cr = crowd(260, [26, 14], 4); cr.position.set(0, 0, 3); cr.rotation.y = Math.PI; scene.add(cr);
  const n27 = numerals('2027', 8, 3); n27.position.set(0, tw.poleBase - 2.5, -14 + 3.05); scene.add(n27);
  return { tw, ball, cr, n27, top: -14 };
}

// ============ SHOT 1: why does New York drop a glowing ball to start the New Year? ============
function shotHook({ makeStage }) {
  const scene = nightStage(makeStage, { size: 20 });
  const S = modernSquare(scene);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 10, -8), 24, [3, 6, 6], 200);
      S.ball.update(t); S.ball.position.set(0, S.tw.poleTop - 0.4, -14);
      S.cr.update(t, 0.25); S.n27.visible = false;
      const k = easeInOut(range(t, 0, 4.0));
      place(c, [lerp(-1.5, 2, k), lerp(1.7, 6, k), lerp(9, 42, k)], [0, lerp(24, 15, k), -14]);
      return { dof: { focus: 25, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 2: blame sailors ============
function shotSailor({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(water(300, 0x2f86d6));
  const sh = ship(1.1, { seed: 2 }); sh.position.set(0, -0.3, 0); sh.rotation.y = 0.3; scene.add(sh);
  const s = sailor(); s.root.position.set(0.6, sh.deckY * 1.1 - 0.3, 0.2); s.root.rotation.y = 0.4; scene.add(s.root);
  const q = qmark(0.9); scene.add(q);
  [[-12, 9, -30, 3], [14, 11, -36, 4]].forEach(([x, y, z, s2], i) => { const cl = cloud(s2, i + 3); cl.position.set(x, y, z); scene.add(cl); });
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 6, [-3, 6, 5]);
      sh.bob(t);
      shrugPose(s, t, easeOut(range(t, 0.15, 0.5)));
      s.surprise && s.surprise(0.6);
      q.position.set(1.45, 3.05, 0.9); popIn(q, t, 0.4, 0.7);
      const k = easeInOut(range(t, 0, 1.85));
      place(c, [lerp(3.8, 3.4, k), 2.6, lerp(6.0, 5.3, k)], [0.9, 2.25, 0]);
      face(q, c);
      return { dof: { focus: 5.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 3: crystal ball is 12.5 feet wide ============
function shotSize({ makeStage }) {
  const scene = nightStage(makeStage, { size: 6 });
  street(scene, 120, 0x2e3240);
  const city = cityBlock(20, 14, 40, 21, { night: true, skip: (x, z) => z > -5 }); scene.add(city);
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 40), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.4, metalness: 0.4 })); stage.position.set(0, 0.2, 0); stage.receiveShadow = true; scene.add(stage);
  const ball = crystalBall(1.905); ball.position.set(0, 0.4 + 1.905, 0); scene.add(ball);
  const ppl = addPeople(scene, [[kid, 3.2, 0.9, -0.5], [mia, -3.4, 1.0, 0.5]]);
  const arr = sizeArrowV(3.81, '12.5 FT', 1.5); scene.add(arr);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 6, [-3, 6, 5]);
      ball.update(t + 4); ball.rotation.y = t * 0.15;
      pointPose(ppl[0], t, 'l', { head: [-0.3, 0, 0] }); standPose(ppl[1], t, { head: [-0.35, 0, 0] });
      arr.position.set(2.25, 0.4 + 1.905, 0.6); popIn(arr, t, 1.45, 1.8);
      const k = easeInOut(range(t, 0, 3.1));
      place(c, [lerp(-1.0, 0.6, k), lerp(1.6, 2.2, k), lerp(11.5, 10.0, k)], [0.3, 2.2, 0]);
      arr.lookAt(c.position.x, arr.position.y, c.position.z);
      return { dof: { focus: 10, aperture: 0, maxblur: 0 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 4: and weighs over 12,000 pounds ============
function shotWeight({ makeStage }) {
  const scene = nightStage(makeStage, { size: 7 });
  street(scene, 120, 0x2e3240);
  const city = cityBlock(20, 14, 40, 23, { night: true, skip: (x, z) => z > -5 }); scene.add(city);
  const plat = new THREE.Group(); scene.add(plat);
  const pm = new THREE.MeshStandardMaterial({ color: 0x8a96a8, metalness: 0.7, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 5), pm); base.position.y = 0.25; base.castShadow = base.receiveShadow = true; scene.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 4.6), new THREE.MeshStandardMaterial({ color: 0xd8dde4, metalness: 0.6, roughness: 0.3 })); top.position.y = 0.59; top.receiveShadow = true; plat.add(top);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.0, 0.4), pm); post.position.set(4.0, 1.5, 0.6); post.castShadow = true; scene.add(post);
  const dial = dialCard(1.15); dial.position.set(4.0, 3.6, 0.85); scene.add(dial);
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.3, 40), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.4 })); housing.rotation.x = Math.PI / 2; housing.position.set(4.0, 3.6, 0.65); scene.add(housing);
  const ball = crystalBall(1.905); scene.add(ball);
  const lb = bigText('OVER 12,000 LB', 5.2, 1.1); scene.add(lb);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(1, 2, 0), 7, [-3, 6, 5]);
      ball.update(t + 8);
      const land = 0.35; // ball lands on the scale
      const yb = 0.68 + 1.905 + 7 * (1 - easeIn(range(t, 0, land)));
      const sq = t > land ? Math.exp(-(t - land) * 5) * Math.sin((t - land) * 22) * 0.06 : 0;
      ball.position.set(0, yb - Math.abs(sq), 0);
      plat.position.y = -0.08 * range(t, land - 0.02, land + 0.05) - Math.abs(sq) * 0.5;
      const nk = easeOut(range(t, land, 1.65)) + (t > land ? Math.exp(-(t - 1.65) * 3) * Math.sin((t - 1.65) * 14) * 0.03 * (t > 1.65 ? 1 : 0) : 0);
      dial.tex.redraw(clamp(nk, 0, 1.02));
      lb.position.set(-0.5, 5.4, 0.6); popIn(lb, t, 1.65, 1.95);
      const sh = t > land && t < land + 0.5 ? shake(t * 40, 12 * (1 - (t - land) / 0.5)) : [0, 0, 0];
      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(1.0, 1.6, k) + sh[0] * 10, lerp(2.4, 2.8, k) + sh[1] * 10, lerp(12.5, 11.5, k)], [1.2, 2.6, 0]);
      face(lb, c);
      return { dof: { focus: 11.5, aperture: 0, maxblur: 0 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 5: but the idea is almost 200 years old ============
function shotYears({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...SEPIA);
  const yc = yearCard(4.2, 3.1); yc.position.set(-0.8, 2.6, 0); scene.add(yc);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.1, 0.15), new THREE.MeshStandardMaterial({ color: 0x2a2d33 })); legs.position.set(-0.8, 0.55, -0.05); scene.add(legs);
  const p = sci(); p.root.position.set(2.4, 0, 0.8); p.root.rotation.y = -0.7; scene.add(p.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, 0), 5, [-3, 6, 5]);
      const k = easeInOut(range(t, 0.9, 3.0));
      const y = Math.round(lerp(2026, 1833, k));
      yc.tex.redraw(y);
      yc.rotation.z = Math.sin(t * 30) * 0.01 * (k > 0 && k < 1 ? 1 : 0);
      pointPose(p, t, 'r', { head: [0, 0.3, 0] }); p.surprise && p.surprise(easeOut(range(t, 2.6, 3.0)));
      const kc = easeInOut(range(t, 0, 3.5));
      place(c, [lerp(1.0, 0.8, kc), lerp(2.2, 2.4, kc), lerp(10.5, 9.2, kc)], [0.7, 2.1, 0]);
      return { dof: { focus: 8.5, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// Greenwich hill set
function greenwichSet(scene, { river = true } = {}) {
  hideGround(scene);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x6cbf52, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hl = hill(26, 5); scene.add(hl);
  const obs = observatory(); obs.position.set(0, 4.9, -2); scene.add(obs);
  const tb = timeBall(0.55); scene.add(tb);
  const r = rng(12);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 9 + r() * 14; const tr = new THREE.Group(); const tm = new THREE.Mesh(new THREE.SphereGeometry(1 + r() * 0.8, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.9 })); tm.position.y = 2.2; tr.add(tm); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); tk.position.y = 0.8; tr.add(tk); const x = Math.cos(a) * d, z = Math.sin(a) * d; const yy = 5 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (26 * 26))); tr.position.set(x, yy - 0.2, z); tr.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); if (Math.abs(x) < 5 && z > -1) continue; scene.add(tr); }
  if (river) { const w = water(400, 0x3a8fd8); w.position.set(0, 0.05, 60); w.scale.set(1, 0.12, 1); scene.add(w); }
  const mastX = obs.position.x + obs.mastX, base = obs.position.y + obs.mastBase, top = obs.position.y + obs.mastTop;
  return { obs, tb, mastX, base, top, z: obs.position.z };
}

// ============ SHOT 6: in 1833, Greenwich Observatory in England put a red ball on a pole ============
function shotGreenwich({ makeStage }) {
  const scene = makeStage({ shadowSize: 12 });
  sky(scene, ...DAY);
  const G = greenwichSet(scene);
  const yr = label('1833', 2.2, 0.9, '#d8262a', '#ffffff'); scene.add(yr);
  const en = label('GREENWICH, ENGLAND', 5.2, 0.8, '#ffffff', '#1a1a1a'); scene.add(en);
  [[-16, 16, -40, 4], [18, 18, -44, 5], [4, 20, -50, 3]].forEach(([x, y, z, s2], i) => { const cl = cloud(s2, i + 7); cl.position.set(x, y, z); scene.add(cl); });
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 6, -2), 12, [-3, 6, 5], 160);
      G.tb.position.set(G.mastX, lerp(G.base + 0.6, G.top - 2.0, 1), G.z);
      yr.position.set(-4.5, 13.5, 0); popIn(yr, t, 0.1, 0.4);
      en.position.set(-1, 12.1, 0); popIn(en, t, 0.8, 1.1);
      const ring = 1 + 0.15 * Math.sin(t * 8) * range(t, 3.4, 3.6) * (1 - range(t, 4.9, 5.2));
      G.tb.scale.setScalar(ring);
      const k = easeInOut(range(t, 0, 5.2));
      place(c, [lerp(-8, 3, k), lerp(6, 9, k), lerp(26, 15, k)], [lerp(0, 1.5, k), lerp(8, 9.5, k), -2]);
      face(yr, c); face(en, c);
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 7: every day it climbed up, and at exactly 1 o'clock, it dropped ============
function shotDrop({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...DAY);
  const G = greenwichSet(scene, { river: false });
  const clk = wallClock(1.1); scene.add(clk);
  const one = label('1:00', 1.6, 0.7, '#d8262a', '#ffffff'); scene.add(one);
  const trail = []; for (let i = 0; i < 5; i++) { const s = timeBall(0.55); s.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.25 - i * 0.04; o.castShadow = false; } }); scene.add(s); trail.push(s); }
  const c = bigCam(32);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(G.mastX, G.top - 2, G.z), 6, [-3, 6, 5], 120);
      const lo = G.base + 0.7, mid = (G.base + G.top) / 2, hi = G.top - 0.6;
      // halfway at "climbed", to the top at "up", drop at 3.73 (24.55 s)
      const tDrop = 3.73;
      let y = lerp(lo, mid, easeInOut(range(t, 0.0, 0.9)));
      y = lerp(y, hi, easeInOut(range(t, 1.0, 1.6)));
      const fall = range(t, tDrop, tDrop + 0.45);
      y = lerp(y, lo, easeIn(fall));
      const bounce = t > tDrop + 0.45 ? Math.abs(Math.sin((t - tDrop - 0.45) * 14)) * Math.exp(-(t - tDrop - 0.45) * 6) * 0.15 : 0;
      G.tb.position.set(G.mastX, y + bounce, G.z);
      trail.forEach((s, i) => { const tt = t - (i + 1) * 0.04; const f2 = range(tt, tDrop, tDrop + 0.45); s.visible = fall > 0 && fall < 1; s.position.set(G.mastX, lerp(hi, lo, easeIn(f2)), G.z); });
      // clock: 12:58 -> 1:00 tick at 3.6
      const mins = t < 3.6 ? 58 + Math.min(1, t / 3.0) : 60;
      clk.tex.redraw(12 + mins / 60);
      clk.position.set(G.mastX - 3.2, G.top - 2.4, G.z + 1.5);
      one.position.set(G.mastX - 3.2, G.top - 0.55, G.z + 1.5); popIn(one, t, 3.6, 3.85);
      const sh = t > tDrop + 0.45 && t < tDrop + 0.8 ? shake(t * 50, 8) : [0, 0, 0];
      const k = easeInOut(range(t, 0, 4.8));
      place(c, [G.mastX + lerp(-1.5, -0.8, k) + sh[0] * 10, G.base + lerp(1.8, 2.6, k) + sh[1] * 10, G.z + lerp(11.5, 10.5, k)], [G.mastX - 1.2, G.base + 2.6, G.z]);
      face(clk, c); face(one, c);
      return { dof: { focus: 10.5, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 8: ships on the river watched it and set their clocks ============
function shotShips({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(water(400, 0x2f86d6));
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: 0x6cbf52, roughness: 0.95 })); bank.rotation.x = -Math.PI / 2; bank.position.set(0, 0.06, -125); bank.receiveShadow = true; scene.add(bank);
  const hl = hill(30, 7); hl.position.set(-4, 0, -55); scene.add(hl);
  const obs = observatory(); obs.position.set(-4, 6.9, -57); scene.add(obs);
  const tb = timeBall(0.55); tb.position.set(-4 + obs.mastX, 6.9 + obs.mastTop - 0.6, -57); tb.scale.setScalar(1.4); scene.add(tb);
  const tbGlow = glowSprite(0xff6a5a, 4); tbGlow.position.copy(tb.position); scene.add(tbGlow);
  const s1 = ship(1, { seed: 1 }); s1.position.set(0, -0.3, 0); s1.rotation.y = 0.15; scene.add(s1);
  const s2 = ship(0.9, { seed: 4, hull: 0x5a3a2a }); s2.position.set(-14, -0.3, -16); s2.rotation.y = -0.3; scene.add(s2);
  const s3 = ship(0.9, { seed: 6, hull: 0x2a4a6a }); s3.position.set(12, -0.3, -22); s3.rotation.y = 2.9; scene.add(s3);
  const sl = sailor(); sl.root.position.set(2.1, 0.78, 0.15); sl.root.rotation.y = Math.PI + 0.55; scene.add(sl.root);
  const scope = new THREE.Group(); const brass = new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.3 });
  const sc1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.55, 12), brass); sc1.rotation.x = Math.PI / 2; scope.add(sc1); sl.j.head.add(scope); scope.position.set(0.05, 0.1, 0.38);
  const clk = wallClock(0.38); scene.add(clk);
  const c = bigCam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 8, [-3, 6, 5], 120);
      s1.bob(t); s2.bob(t + 2); s3.bob(t + 4);
      const k2 = range(t, 1.42, 1.6);
      standPose(sl, t, { rSh: [-1.6, 0.0, -0.1], rEl: [-1.4, 0, 0], lSh: [-1.4, 0, 0.3], lEl: [-1.2, 0, 0], head: [-0.15, 0.2, 0] });
      // clock hands spin to 1:00 on "set their clocks"
      const hr = lerp(10.4, 13, easeInOut(range(t, 1.5, 2.4)));
      clk.tex.redraw(hr); clk.position.set(3.0, 2.75, 0.6); popIn(clk, t, 1.35, 1.6);
      tb.position.y = 6.9 + obs.mastTop - 0.6 - 3.0 * easeIn(range(t, 0.6, 0.9)); tbGlow.position.copy(tb.position);
      const k = easeInOut(range(t, 0, 2.66));
      place(c, [lerp(3.4, 3.0, k), lerp(2.45, 2.6, k), lerp(4.4, 3.8, k)], [lerp(-2.5, -1.2, k), lerp(5.5, 4.0, k), lerp(-57, -30, k)]);
      face(clk, c);
      return { dof: { focus: 6, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 9: because at sea, an exact clock tells sailors where they are ============
function shotSea({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(water(500, 0x1f6fc0));
  const s1 = ship(1.1, { seed: 3 }); s1.position.set(-3.5, -0.3, -2); s1.rotation.y = 0.2; scene.add(s1);
  const mp = seaMap(4.2, 2.9); scene.add(mp);
  const clk = wallClock(0.8); scene.add(clk);
  const plus = transparentCard(card(1.0, 0.6, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#ffd34a'; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.07; g.beginPath(); g.moveTo(W * 0.08, H * 0.36); g.lineTo(W * 0.6, H * 0.36); g.lineTo(W * 0.6, H * 0.12); g.lineTo(W * 0.94, H * 0.5); g.lineTo(W * 0.6, H * 0.88); g.lineTo(W * 0.6, H * 0.64); g.lineTo(W * 0.08, H * 0.64); g.closePath(); g.stroke(); g.fill(); }, { px: 256, emissive: true })); scene.add(plus);
  [[-18, 10, -50, 5], [16, 12, -46, 4]].forEach(([x, y, z, s2], i) => { const cl = cloud(s2, i + 9); cl.position.set(x, y, z); scene.add(cl); });
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(-2, 1, 0), 8, [-3, 6, 5], 120);
      s1.bob(t); s1.position.x = -3.5 + t * 0.4;
      clk.tex.redraw(13 + t * 0.6); clk.position.set(1.0, 3.1, 1.6); popIn(clk, t, 0.9, 1.2);
      plus.position.set(2.15, 3.1, 1.6); popIn(plus, t, 1.6, 1.8);
      mp.tex.redraw(easeInOut(range(t, 2.2, 3.8))); mp.position.set(4.6, 3.1, 1.0); popIn(mp, t, 1.9, 2.2);
      const k = easeInOut(range(t, 0, 4.3));
      place(c, [lerp(0.5, 1.2, k), lerp(2.8, 3.1, k), lerp(13, 11.5, k)], [lerp(0.5, 1.4, k), 2.6, 0]);
      face(clk, c); face(mp, c); face(plus, c);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// old square (1900s): stone tower, low buildings, crowd in coats and hats
function oldSquare(scene) {
  street(scene, 220, 0x4a4440);
  const tw = tower('old', { w: 7, d: 7, h: 18, pole: 7, seed: 4 }); tw.position.set(0, 0, -14); scene.add(tw);
  const r = rng(31);
  for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (9 + r() * 14), z = -30 + r() * 30, h = 6 + r() * 10, w = 5 + r() * 4; const b = tower('old', { w, d: w, h, pole: 0.01, seed: 40 + i }); b.position.set(x, 0, z); scene.add(b); }
  const cr = crowd(220, [24, 12], 14, { hats: true }); cr.position.set(0, 0, 4); cr.rotation.y = Math.PI; scene.add(cr);
  return { tw, cr };
}

// ============ SHOT 10: then New York banned the New Year fireworks after hot ash fell on the crowds ============
function shotFireworks({ makeStage }) {
  const scene = nightStage(makeStage, { size: 16 });
  const O = oldSquare(scene);
  const c0 = 0; void c0;
  const fw = fireworks(scene, [[0.0, -8, 26, -12, [1, 0.5, 0.3], 1], [0.4, 8, 29, -14, [0.4, 0.8, 1], 2], [0.9, -2, 31, -16, [1, 0.9, 0.3], 3], [1.4, 10, 25, -12, [0.6, 1, 0.5], 4], [1.9, -10, 30, -14, [1, 0.4, 0.8], 5], [2.4, 4, 27, -12, [1, 0.8, 0.4], 6]]);
  const ban = stamp('BANNED', 9, 3); scene.add(ban);
  const ash = ashFall(700, [22, 12, 14], 8); ash.position.set(0, 0, 6); scene.add(ash);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 10, -8), 22, [3, 6, 6], 200);
      fw(t);
      const ashOn = t > 2.4; ash.visible = ashOn; ash.update(t - 2.4 + 6);
      if (t < 2.6) O.cr.update(t, 0.6 * (1 - range(t, 0.8, 1.0)) + 0.0); else O.cr.duck(easeOut(range(t, 2.7, 3.2)));
      ban.position.set(0, 14, 0); const kb = range(t, 0.85, 1.05); ban.scale.setScalar(kb > 0 && t < 2.6 ? lerp(2.2, 1, easeOut(kb)) : 0.001); ban.rotation.z = -0.12;
      const k1 = easeInOut(range(t, 0, 2.6)), k2 = easeInOut(range(t, 2.6, 4.9));
      place(c, [lerp(-4, 0, k1) + 1.5 * k2, lerp(3, 4, k1) - 1.5 * k2, lerp(32, 36, k1) - 14 * k2], [0, lerp(20, 18, k1) - 13 * k2, lerp(-10, -10, k1) + 8 * k2]);
      ban.lookAt(c.position);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 11: so in 1907, they lowered a ball instead ============
function shotFirstDrop({ makeStage }) {
  const scene = nightStage(makeStage, { size: 16 });
  const O = oldSquare(scene);
  const b = ball1907(0.9); scene.add(b);
  const yr = label('1907', 2.6, 1.1, '#d8262a', '#ffffff'); scene.add(yr);
  const n08 = numerals('1908', 6, 2.2); n08.position.set(0, 18 - 2.0, -14 + 3.6); scene.add(n08);
  const c = bigCam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 20, -14), 10, [3, 6, 6], 200);
      const top = O.tw.poleTop - 0.9, bot = O.tw.poleBase + 0.9;
      const y = lerp(top, bot, smooth(range(t, 0.6, 2.9)));
      b.position.set(0, y, -14); b.rotation.y = t * 0.3; b.lit(1);
      n08.visible = t > 2.95;
      O.cr.update(t, easeOut(range(t, 2.9, 3.1)));
      yr.position.set(-6, 27, -12); popIn(yr, t, 0.05, 0.35);
      const k = easeInOut(range(t, 0, 3.3));
      place(c, [lerp(-3, -1.5, k), lerp(11, 12, k), lerp(14, 19, k)], [0, lerp(24, 21, k), -14]);
      face(yr, c);
      return { dof: { focus: 24, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 12: iron and wood, 700 pounds, with 100 light bulbs ============
function shotOldBall({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...SEPIA);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 32), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.7 })); plinth.position.y = 0.45; plinth.castShadow = plinth.receiveShadow = true; scene.add(plinth);
  const b = ball1907(0.76); b.position.set(0, 0.9 + 0.8, 0); scene.add(b);
  const p = oldNY(); p.root.position.set(1.9, 0, 0.5); p.root.rotation.y = -0.5; scene.add(p.root);
  const l1 = label('IRON + WOOD', 3.0, 0.7, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('700 LB', 2.0, 0.8, '#ffd34a', '#1a1a1a'); scene.add(l2);
  const cnt = card(2.6, 0.8, (g, W, H, n = 0) => { g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.56}px Cap, sans-serif`; g.fillText(`${Math.round(n)} BULBS`, W / 2, H * 0.7); }, { px: 512, emissive: true }); scene.add(cnt);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, 0), 5, [-3, 6, 5]);
      const kb = easeInOut(range(t, 2.5, 3.9));
      b.lit(kb); b.rotation.y = t * 0.25;
      pointPose(p, t, 'r', { head: [0, 0.2, 0] });
      l1.position.set(-1.75, 2.9, 0.3); popIn(l1, t, 0.05, 0.35);
      l2.position.set(-1.9, 1.95, 0.3); popIn(l2, t, 1.38, 1.65);
      cnt.tex.redraw(kb * 100); cnt.position.set(1.2, 3.25, 0.1); popIn(cnt, t, 2.45, 2.7);
      const k = easeInOut(range(t, 0, 4.6));
      place(c, [lerp(-0.4, 0.3, k), lerp(2.0, 2.1, k), lerp(8.4, 7.6, k)], [0, 2.0, 0]);
      face(l1, c); face(l2, c); face(cnt, c);
      return { dof: { focus: 6.6, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 13: today's ball is about 17 times heavier, with 5,280 crystals ============
function shotSeesaw({ makeStage }) {
  const scene = nightStage(makeStage, { size: 9 });
  street(scene, 120, 0x2e3240);
  const city = cityBlock(22, 16, 44, 33, { night: true, skip: (x, z) => z > -6 }); scene.add(city);
  const ss = seesaw(12); scene.add(ss);
  const old = ball1907(0.76); scene.add(old);
  const big = crystalBall(1.905); scene.add(big);
  const x17 = bigText('17x HEAVIER', 5.6, 1.2); scene.add(x17);
  const cr = bigText('5,280 CRYSTALS', 5.6, 1.1, '#ffffff'); scene.add(cr);
  const lo = label('1907', 1.4, 0.6, '#d8262a', '#ffffff'), ln = label('TODAY', 1.8, 0.6, '#2f7fd0', '#ffffff'); scene.add(lo, ln);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 9, [-3, 6, 5]);
      big.update(t + 12); old.lit(1);
      // big ball lands on the right end at 0.7 s, plank tips, old ball pops up
      const land = 0.7;
      const maxA = Math.atan2(1.45 - 0.11, 6) * 0.98;
      const tip = t < land ? maxA : lerp(maxA, -maxA, easeIn(range(t, land, land + 0.22)));
      const wob = t > land + 0.22 ? Math.sin((t - land - 0.22) * 18) * Math.exp(-(t - land - 0.22) * 6) * 0.03 : 0;
      ss.plank.rotation.z = tip + wob;
      const endPos = (s, r) => { const a = ss.plank.rotation.z; const x = s * 6 * Math.cos(a) * 0.92 - Math.sin(a) * (0.22 + r), y = 1.45 + s * 6 * Math.sin(a) * 0.92 + Math.cos(a) * (0.22 + r); return [x, y]; };
      const [ox, oy] = endPos(-1, 0.76);
      const fly = t > land + 0.15 ? Math.max(0, Math.sin(range(t, land + 0.15, land + 1.2) * Math.PI)) * 1.8 : 0;
      old.position.set(ox, oy + fly, 0); old.rotation.z = fly * 0.8;
      const [bx, by] = endPos(1, 1.905);
      const drop = t < land ? 8 * (1 - easeIn(range(t, 0, land))) : 0;
      big.position.set(bx, by + drop, 0);
      x17.position.set(0, 7.4, 0); popIn(x17, t, 1.75, 2.05);
      cr.position.set(bx - 0.2, 5.0, 0.8); popIn(cr, t, 3.2, 3.5); x17.visible = t < 3.2;
      lo.position.set(ox, oy + fly - 1.4, 1.0); ln.position.set(bx, 0.9, 2.2);
      const sh = t > land && t < land + 0.5 ? shake(t * 40, 10 * (1 - (t - land) / 0.5)) : [0, 0, 0];
      const k1 = easeInOut(range(t, 0, 3.0)), k2 = easeInOut(range(t, 3.1, 6.3));
      place(c, [3.4 * k2 + sh[0] * 10, lerp(3.2, 3.6, k1) + sh[1] * 10, lerp(17, 16, k1) - 5.5 * k2], [4.4 * k2, lerp(3.4, 3.8, k1) + 0.2 * k2, 0]);
      face(x17, c); face(cr, c); face(lo, c); face(ln, c);
      return { dof: { focus: 16 - 5 * k2, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 14: so at midnight, the whole world watches a sailor's clock (+ end title) ============
function shotMidnight({ makeStage }) {
  const scene = nightStage(makeStage, { size: 20 });
  const S = modernSquare(scene);
  const fw = fireworks(scene, [[2.5, -10, 30, -24, [1, 0.5, 0.3], 11], [2.8, 10, 32, -26, [0.4, 0.8, 1], 12], [3.3, -3, 36, -28, [1, 0.9, 0.3], 13], [3.9, -14, 27, -22, [0.6, 1, 0.5], 14], [4.5, 13, 34, -24, [1, 0.4, 0.8], 15], [5.1, -6, 33, -26, [1, 0.8, 0.4], 16], [5.7, 7, 29, -22, [0.5, 0.9, 1], 17], [6.3, -11, 35, -24, [1, 0.6, 0.9], 18], [6.9, 4, 31, -26, [1, 0.9, 0.5], 19], [7.4, 12, 28, -22, [0.6, 0.9, 1], 20]]);
  const cf = confetti(700, [26, 14, 14], 21); cf.position.set(0, 0, 2); cf.scale.setScalar(1); scene.add(cf);
  // the ghost of the red time ball rising beside the crystal ball at the end
  const tb = timeBall(1.0); scene.add(tb); tb.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.castShadow = false; } });
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 10, -8), 24, [3, 6, 6], 200);
      S.ball.update(t + 20);
      const top = S.tw.poleTop - 0.4, bot = S.tw.poleBase + 0.4;
      const y = lerp(top, bot, smooth(range(t, 0.0, 2.45)));
      S.ball.position.set(0, y, -14);
      S.n27.visible = t > 2.45; S.n27.scale.setScalar(t > 2.45 ? 1 + 0.15 * Math.exp(-(t - 2.45) * 6) : 1);
      S.cr.update(t, t < 2.45 ? 0.2 : easeOut(range(t, 2.45, 2.7)));
      fw(t);
      cf.visible = t > 2.45; cf.update(Math.max(0, t - 2.45) * 1.6);
      cf.children.forEach(m => { m.scale.setScalar(5); });
      tb.visible = false;
      const k1 = easeInOut(range(t, 0, 2.6)), k2 = easeInOut(range(t, 2.6, 7.9));
      place(c, [lerp(3, 1, k1) - 1 * k2, lerp(3, 8, k1) + 2 * k2, lerp(16, 36, k1) + 8 * k2], [0, lerp(22, 15, k1) - 1 * k2, -14]);
      return { dof: { focus: 30, aperture: 0, maxblur: 0 }, bloom: 1.0 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.01, build: shotHook },
  { start: 4.01, end: 5.86, build: shotSailor },
  { start: 5.86, end: 8.95, build: shotSize },
  { start: 8.95, end: 12.15, build: shotWeight },
  { start: 12.15, end: 15.64, build: shotYears },
  { start: 15.64, end: 20.82, build: shotGreenwich },
  { start: 20.82, end: 25.61, build: shotDrop },
  { start: 25.61, end: 28.27, build: shotShips },
  { start: 28.27, end: 32.57, build: shotSea },
  { start: 32.57, end: 37.46, build: shotFireworks },
  { start: 37.46, end: 40.72, build: shotFirstDrop },
  { start: 40.72, end: 45.28, build: shotOldBall },
  { start: 45.28, end: 51.56, build: shotSeesaw },
  { start: 51.56, end: DURATION + 1, build: shotMidnight },
];
