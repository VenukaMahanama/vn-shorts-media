import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sandWorld, beachWorld, palm, house, cinema, popcorn, starField } from './props.js';
import { podium, magnifier } from './genprops.js';
import { desk } from './xprops.js';
import { urBoard, glowCells, UR_ROSETTES, piece, tetraDie, clayTablet, sunHat, glasses, headCloth, ziggurat, brickWall, shovel, brush, basket, displayCase, vines, glowBoard, rug } from './urprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-25: "Jumanji Is Fiction. This 4,500-Year-Old Game Is Real"
// Original cartoon characters and generic props only (no film imagery, no likenesses, no logos).
// ======================================================================
export const CAPTIONS = [
  [0.17, 'In Jumanji'],
  [1.29, 'a board game'],
  [1.98, 'won\'t let its players go'],
  [3.68, 'Jumanji: Open World'],
  [4.99, 'is now in cinemas'],
  [6.41, 'But a real one'],
  [7.24, 'held on to people'],
  [8.13, 'for over 4,000 years'],
  [10.43, 'In the 1920s'],
  [11.73, 'archaeologist Leonard Woolley'],
  [13.38, 'dug up royal tombs'],
  [14.68, 'at Ur, in Iraq'],
  [16.21, 'Inside were game boards'],
  [17.61, 'with 20 squares'],
  [18.89, 'made of wood and shell'],
  [20.33, 'about 4,500 years old'],
  [22.87, 'But nobody knew'],
  [23.63, 'how to play'],
  [24.52, 'The rules were lost'],
  [26.14, 'In the 1980s'],
  [27.50, 'Irving Finkel'],
  [28.26, 'at the British Museum'],
  [29.32, 'read an old clay tablet'],
  [31.09, 'A Babylonian scribe'],
  [32.36, 'wrote it in 177 BC'],
  [34.77, 'over 2,000 years'],
  [36.24, 'after the boards were made'],
  [38.04, 'It explained the game!'],
  [39.75, 'Each player races'],
  [40.68, '7 pieces home'],
  [42.09, 'using little pyramid-shaped dice'],
  [44.14, 'Land on a flower square'],
  [45.38, 'and you throw again'],
  [46.66, 'The craziest part?'],
  [47.88, 'A version was still played'],
  [49.06, 'in Kochi, India'],
  [50.01, 'until the 1950s'],
  [51.58, 'Jumanji is a movie'],
  [53.13, 'This game really'],
  [54.13, 'never let go', 55.1],
  [55.4, '4,500 YEARS OF GAME NIGHT', 59.5],
];
export const DURATION = 59.5;
export const FADES = [[22.6, 22.74, 22.86, 23.02]];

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
function walkPose(h, t, speed = 7, k = 1) {
  const s = Math.sin(t * speed), c2 = Math.cos(t * speed);
  h.setPose({ ...STAND, lHip: [-0.45 * s * k, 0, 0.05], rHip: [0.45 * s * k, 0, -0.05], lKn: [Math.max(0, c2) * 0.7 * k, 0, 0], rKn: [Math.max(0, -c2) * 0.7 * k, 0, 0],
    lSh: [0.4 * s * k, 0, 0.15], rSh: [-0.4 * s * k, 0, -0.15], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0], chest: [0.05, 0.08 * s, 0], drop: -0.02 * Math.abs(c2) });
}
function sunAt(scene, c, size = 8, dir = [-3, 6, 4], far = 140) {
  const k = scene.userData.key, d = V(...dir).normalize().multiplyScalar(far * 0.45);
  k.position.copy(c).add(d); k.target.position.copy(c); k.target.updateMatrixWorld();
  const sc = k.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = far; sc.updateProjectionMatrix();
  k.shadow.normalBias = 0.02 * size / 3;
}
function bigCam(fov = 34) { const c = cam(fov); c.far = 3000; c.near = 0.05; return c; }
function label(text, w, h, bg, fg) {
  return card(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; let f = H * 0.62; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(text).width > W * 0.9) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(text, W / 2, H / 2 + f * 0.36); }, { px: 1024, emissive: true });
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
function skyMix(scene, a, b, k) { const u = scene.userData.sky.material.uniforms; ['top', 'mid', 'horizon', 'floorC'].forEach((n, i) => u[n].value.set(a[i]).lerp(new THREE.Color(b[i]), k)); }
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
const DUSK = [0x22346e, 0x6a5aa0, 0xffa068, 0xf0b890];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
function pop(t, a, b = a + 0.3) { return 0.001 + easeOut(range(t, a, b)) * (1 + 0.12 * Math.sin(clamp((t - a) / (b - a)) * Math.PI)); }

// ---------- our own characters ----------
function pro() { const h = makeHuman('plain', { cloth: 0x2a8a8a, hair: 0x3a2a20, beard: 0x3a2a20, shoes: true, collar: 0xffffff, skin: 0xd9a07a }); return h; }
function kid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function mia() { return makeHuman('plain', { cloth: 0xe0503a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function sam() { return makeHuman('plain', { cloth: 0x6a4ab0, hair: 0x8a5a2a, beard: false, shoes: true, skin: 0xe8b090 }); }

function pavement(scene, size = 120, color = 0xb9b2a6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
}
function studioFloor(scene, color = 0xcfe0f2) { // soft floor that blends into the sky
  const m = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
}

function labCoat() { return makeHuman('plain', { cloth: 0xf2f4f6, hair: 0x2a1a12, beard: false, shoes: true, collar: 0x5ab0ff, skin: 0xc98d6a, longHair: true }); }
function dark(scene) { sky(scene, 0x1a2a4a, 0x2a3a5a, 0x3a4a6a, 0x1a2a4a); }

function sitPose(h, t, extra = {}) {
  const p = { ...STAND, lHip: [-1.5, 0, 0.08], rHip: [-1.5, 0, -0.08], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], drop: -0.44, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
function chair(color = 0x2a2e34) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const b = (w, hh, d, x, y, z) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); mm.position.set(x, y, z); mm.castShadow = mm.receiveShadow = true; g.add(mm); };
  b(0.46, 0.06, 0.46, 0, 0.47, 0); b(0.46, 0.5, 0.05, 0, 0.75, -0.23); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) b(0.04, 0.45, 0.04, x, 0.22, z);
  return g;
}

// ---------- today's cast (original characters) ----------
function kidA() { const h = makeHuman('plain', { cloth: 0xffb02a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); h.root.scale.setScalar(0.8); return h; }
function kidB() { const h = makeHuman('plain', { cloth: 0x3aa0e8, hair: 0x6a3a1a, beard: false, shoes: true, skin: 0xe8b090, longHair: true }); h.root.scale.setScalar(0.8); return h; }
function digger() { const h = makeHuman('plain', { cloth: 0xc8b48a, hair: 0x6a4a2a, beard: false, shoes: true, collar: 0xe8dcc0, skin: 0xf0b898 }); sunHat(h); return h; }
function worker(cloth = 0xf2efe6, skin = 0xa8704a) { const h = makeHuman('plain', { cloth, hair: 0x15100c, beard: 0x15100c, shoes: true, skin }); headCloth(h, 0xf2efe6); return h; }
function curator() { const h = makeHuman('plain', { cloth: 0x6a4a3a, hair: 0xd8d8d8, beard: false, shoes: true, collar: 0xffffff, tie: 0x2a4a8a, skin: 0xf0c0a0 }); glasses(h); return h; }
function grandpa() { const h = makeHuman('plain', { cloth: 0xf6f3ea, hair: 0xd0d0d0, beard: false, shoes: true, skin: 0x8a5a3a }); return h; }
function girl() { const h = makeHuman('plain', { cloth: 0xe8407a, hair: 0x15100c, beard: false, shoes: true, skin: 0x8a5a3a, longHair: true }); h.root.scale.setScalar(0.75); return h; }
const GOLD = [0x3a6ab8, 0x7aa0d8, 0xffd8a0, 0xf0d0a0];
const SAND_DAY = [0x3f86d8, 0x7ab4ec, 0xf2e2c4, 0xe8d6b0];

function digPose(h, t, k = 1) {
  const s = Math.sin(t * 4.2);
  h.setPose({ ...STAND, chest: [0.35 + 0.18 * s * k, 0, 0], spine: [0.15, 0, 0], lSh: [-0.9 - 0.3 * s, 0, 0.25], rSh: [-0.7 - 0.3 * s, 0, -0.25], lEl: [-0.6, 0, 0], rEl: [-0.5, 0, 0], lKn: [0.3, 0, 0], rKn: [0.3, 0, 0], lHip: [-0.3, 0, 0.07], rHip: [-0.3, 0, -0.07], drop: -0.04 });
}
function scratchPose(h, t) {
  h.setPose({ ...STAND, chest: [idle(t), 0, 0], neck: [0.1, 0, 0.18], rSh: [-2.5, 0, -0.55], rEl: [-1.9 + 0.15 * Math.sin(t * 14), 0, 0], lSh: [0.1, 0, 0.5], lEl: [-1.4, 0, 0] });
}
function q(scene, x, y, z, s = 0.35) { const c = label('?', s, s, '#ffc83a', '#1a1a1a'); c.position.set(x, y, z); scene.add(c); return c; }
// a piece hop between two world points (u 0..1), arc height hgt
function hop(p, a, b, u, hgt = 0.08) { p.position.lerpVectors(a, b, smooth(u)); p.position.y += Math.sin(Math.PI * clamp(u)) * hgt; }
// tumbling dice: thrown from a to rest b over [t0, t1]
function tumble(d, t, t0, t1, a, b, seed = 0) {
  const u = range(t, t0, t1), e = easeOut(u);
  d.position.lerpVectors(a, b, e); d.position.y += Math.abs(Math.sin(u * Math.PI * 3)) * 0.12 * (1 - u);
  d.rotation.set((seed + 1) * 9 * e, (seed + 2) * 7 * e, (seed + 0.5) * 5 * e);
  d.visible = t >= t0;
}
function boardOnDesk(scene, sq = 0.1, x = 0, z = 0) {
  const dk = desk(1.3, 0.8, 0x8a5a3a); dk.position.set(x, 0, z); scene.add(dk);
  const b = urBoard(sq); b.position.set(x, dk.top, z); scene.add(b);
  return { dk, b };
}
function W(b, r, c) { b.updateMatrixWorld(true); return b.localToWorld(b.cell(r, c).pos.clone()); }

// ============ SHOT 1: in Jumanji, a board game won't let its players go ============
function shotHook({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x1a2a3a, 0x24443a, 0x3a6a4a, 0x1a2a24); hideGround(scene); lights(scene, 0.55, 0.6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  scene.add(rug(3, 2, '#2a6a3a', '#f0c040'));
  const dk = desk(1.1, 0.8, 0x7a4a2a); scene.add(dk);
  const gb = glowBoard(0.55); gb.position.set(0, dk.top, 0); scene.add(gb);
  const glow = glowSprite(0x5aff8a, 1.4); glow.position.set(0, dk.top + 0.3, 0); scene.add(glow);
  const ch = chair(0x5a3a22); ch.position.set(0, 0, 0.72); ch.rotation.y = Math.PI; scene.add(ch);
  const k = kidA(); k.root.position.set(0, 0, 0.62); k.root.rotation.y = Math.PI; scene.add(k.root);
  const vn = vines(7, 4, 0.5, 0.75); vn.position.set(0, 0, 0.62); scene.add(vn);
  const vn2 = vines(5, 9, 0.45, 0.55); vn2.position.set(0, dk.top, 0); scene.add(vn2);
  const lf = []; const r = rng(3); for (let i = 0; i < 26; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5ac85a, roughness: 0.7 })); l.scale.set(1, 0.25, 0.6); scene.add(l); lf.push({ l, a: r() * 7, rr: 0.3 + r() * 0.5, y: r() * 1.4, s: 1 + r() * 2 }); }
  scene.userData.key.color.set(0xd0ffd8); scene.environmentIntensity = 0.6;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = 0.4 + 0.6 * smooth(range(t, 0.2, 1.4)) + 0.15 * Math.sin(t * 9);
      gb.mat.emissiveIntensity = g * 0.6; glow.material.opacity = clamp(g * 0.45);
      vn.grow(smooth(range(t, 1.0, 3.2))); vn2.grow(smooth(range(t, 0.4, 2.6)));
      lf.forEach(({ l, a, rr, y, s }) => { const aa = a + t * s; l.position.set(Math.cos(aa) * rr, dk.top + 0.1 + ((y + t * 0.4) % 1.4), Math.sin(aa) * rr * 0.7); l.rotation.set(aa, aa * 0.7, 0); l.visible = t > 0.6; });
      const pull = smooth(range(t, 1.6, 2.4));
      sitPose(k, t, { chest: [-0.15 * pull + 0.25 * (1 - pull), 0, 0], lSh: [-1.0 - 1.4 * pull, 0, 0.3 + 0.3 * pull], rSh: [-1.0 - 1.4 * pull, 0, -0.3 - 0.3 * pull], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0], neck: [0.25 * (1 - pull), 0, 0] });
      k.root.position.x = Math.sin(t * 30) * 0.006 * pull;
      k.setMouth(0.15 + 0.6 * pull); k.surprise(pull);
      sunAt(scene, V(0, 0.8, 0), 3, [-2, 6, -3], 30);
      const e = easeInOut(range(t, 0, 3.7));
      const sh = shake(t * 3, 1.4 * pull);
      place(c, [lerp(2.2, 1.3, e) + sh[0], lerp(1.9, 1.5, e) + sh[1], lerp(-2.2, -1.2, e)], [0, lerp(0.95, 1.05, e), 0.35]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.0, 0.5)), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 2: Jumanji: Open World is now in cinemas ============
function shotCinema({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, 0x22346e, 0x6a5aa0, 0xffa068, 0xf0b890); hideGround(scene); lights(scene, 0.6, 0.6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x8a8a92, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const cn = cinema('NOW SHOWING'); cn.position.set(0, 0, -2); scene.add(cn);
  const folk = [kidA(), kidB(), makeHuman('plain', { cloth: 0x2f9a5a, hair: 0x2a1a12, beard: false, shoes: true, skin: 0xc98d6a }), makeHuman('plain', { cloth: 0xd8262a, hair: 0x8a5a2a, beard: false, shoes: true, skin: 0xe8b090, longHair: true })];
  folk.forEach((h, i) => { scene.add(h.root); const p = popcorn(1); h.j.rWr.add(p); p.position.set(0, -0.05, 0.05); });
  const lab = label('IN CINEMAS', 1.8, 0.4, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      folk.forEach((h, i) => {
        const x = [-1.6, -0.9, 1.3, 2.0][i], z0 = [3.2, 3.6, 3.4, 3.9][i];
        h.root.position.set(x * (1 - 0.15 * t / 3), 0, z0 - t * 0.55); h.root.rotation.y = Math.PI + (x > 0 ? 0.25 : -0.25);
        walkPose(h, t + i, 6.5); h.setPose({ rSh: [-0.9, 0, -0.15], rEl: [-1.2, 0, 0] });
      });
      lab.position.set(0, 5.5, 1.0); lab.scale.setScalar(1.2 * pop(t, 1.2, 1.5));
      sunAt(scene, V(0, 1, 0), 8, [3, 6, 6], 50);
      const e = easeInOut(range(t, 0, 2.8));
      place(c, [lerp(-1.5, 0.8, e), lerp(1.6, 2.4, e), lerp(10.5, 9.0, e)], [0, lerp(3.0, 3.6, e), -2]);
      lab.lookAt(c.position);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 3: but a real one held on to people for over 4,000 years ============
function shotGiant({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...GOLD); hideGround(scene);
  scene.add(sandWorld(400, { seed: 5 }));
  const b = urBoard(0.9); scene.add(b);
  const ppl = [];
  [[0, 0, 0xf2efe6], [1, 2, 0xd8b04a], [2, 1, 0xf2efe6], [1, 5, 0x3a8ae8], [0, 6, 0xd8262a]].forEach(([r, cc, col], i) => {
    const h = makeHuman('plain', { cloth: col, hair: [0x15100c, 0x2a1a12, 0x6a3a1a][i % 3], beard: false, shoes: true, skin: [0xa8704a, 0xe8b090, 0x8a5a3a, 0xc98d6a, 0x9a6648][i] });
    h.root.position.copy(W(b, r, cc)); h.root.rotation.y = 0.6 - i * 0.3; scene.add(h.root); ppl.push(h);
  });
  const lab = label('4,000+ YEARS', 3.2, 0.8, '#ffc83a', '#1a1a1a'); scene.add(lab);
  scene.userData.key.color.set(0xffe2b0);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      ppl.forEach((h, i) => { if (i % 2) cheerPose(h, t, 0.6, i); else standPose(h, t, { neck: [-0.4, 0, 0], lSh: [-0.2, 0, 0.5], rSh: [-0.2, 0, -0.5] }); h.setMouth(0.3); h.surprise(0.6); });
      glowCells(b, (q2) => q2.rosette ? 0.25 + 0.2 * Math.sin(t * 4) : 0);
      lab.position.set(0, 2.9, -0.3); lab.scale.setScalar(pop(t, 1.75, 2.1));
      sunAt(scene, V(0, 0.5, 0), 8, [-4, 4, 5], 60);
      const e = easeInOut(range(t, 0, 4.1));
      const a = lerp(-0.7, 0.2, e), R = lerp(11, 9.5, e);
      place(c, [Math.sin(a) * R, lerp(7.5, 4.5, e), Math.cos(a) * R], [0, lerp(0.3, 1.4, e), 0]);
      lab.lookAt(c.position);
      return { dof: { focus: R, aperture: 0.0002, maxblur: 0.003 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 4: in the 1920s, archaeologist Leonard Woolley dug up royal tombs at Ur, in Iraq ============
function shotDig({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...SAND_DAY); hideGround(scene);
  scene.add(sandWorld(400, { seed: 2, bigDune: false }));
  const zg = ziggurat(1.1); zg.position.set(-14, 0, -75); zg.rotation.y = 0.3; scene.add(zg);
  // the trench: four mud-brick walls
  [[0, -1.2, 3.6, 0], [0, 1.2, 3.6, 0], [-1.8, 0, 2.4, Math.PI / 2], [1.8, 0, 2.4, Math.PI / 2]].forEach(([x, z, w, ry]) => { const wl = brickWall(w, 0.45, 0.22); wl.position.set(x, 0, z); wl.rotation.y = ry; scene.add(wl); });
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.01; pit.receiveShadow = true; scene.add(pit);
  const d = digger(); d.root.position.set(-0.4, 0, 0.2); d.root.rotation.y = 0.5; scene.add(d.root);
  const sv = shovel(); d.j.rWr.add(sv); sv.position.set(0, -0.05, 0.05); sv.rotation.set(1.4, 0, 0);
  const w1 = worker(0xf2efe6, 0xa8704a); w1.root.position.set(2.6, 0, 0.6); scene.add(w1.root);
  const bk = basket(0.16); w1.j.head.add(bk); bk.position.set(0, 0.24, 0);
  const w2 = worker(0xe8d8b8, 0x8a5a3a); w2.root.position.set(0.9, 0, -0.3); w2.root.rotation.y = -0.6; scene.add(w2.root);
  const l1 = label('1920s', 1.0, 0.36, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('UR, IRAQ', 1.4, 0.36, '#ffc83a', '#1a1a1a'); scene.add(l2);
  const dust = []; const r = rng(7); for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshStandardMaterial({ color: 0xc89a6a, roughness: 1 })); scene.add(m); dust.push({ m, ph: r(), vx: (r() - 0.5) * 0.8, vz: (r() - 0.5) * 0.6 }); }
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      digPose(d, t); d.setMouth(0.2);
      digPose(w2, t + 0.7);
      walkPose(w1, t, 6); w1.root.position.x = 2.6 - t * 0.25; w1.root.rotation.y = -Math.PI / 2; w1.setPose({ lSh: [-2.7, 0, 0.3], lEl: [-0.6, 0, 0] });
      d.root.updateMatrixWorld(true);
      dust.forEach(({ m, ph, vx, vz }) => { const u = ((t * 1.3 + ph) % 1); m.position.set(-0.1 + vx * u, 0.1 + Math.sin(u * Math.PI) * 0.5, 0.45 + vz * u); m.visible = u < 0.9; });
      l1.position.set(-1.4, 2.0, 0.4); l1.scale.setScalar(pop(t, 0.1, 0.4) * (1 - smooth(range(t, 3.6, 3.9))) + 0.001);
      l2.position.set(-0.5, 2.05, 0.4); l2.scale.setScalar(pop(t, 4.25, 4.55));
      sunAt(scene, V(0, 0.8, 0), 6, [-3, 6, 4], 40);
      const e = easeInOut(range(t, 0, 5.76));
      place(c, [lerp(1.5, 2.6, e), lerp(2.6, 2.0, e), lerp(6.5, 4.6, e)], [lerp(0.2, 0.0, e), lerp(1.4, 1.1, e), 0]);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0.0002, maxblur: 0.003 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 5: inside were game boards with 20 squares, made of wood and shell ============
function shotReveal({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  sky(scene, ...SAND_DAY); hideGround(scene);
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0xa07a50, roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.receiveShadow = true; scene.add(pit);
  const wl = brickWall(4, 0.45, 0.22); wl.position.set(0, 0, -0.7); scene.add(wl);
  const b = urBoard(0.11); b.position.set(0, 0, 0); b.rotation.y = 0.12; scene.add(b);
  const sandBits = []; const r = rng(4);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.02 + r() * 0.03, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8b07a, roughness: 1 })); m.scale.y = 0.4; const x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.36; m.position.set(x, 0.05, z); scene.add(m); sandBits.push({ m, x, z, v: r() }); }
  const br = brush(); scene.add(br);
  const cnt = card(1.0, 0.3, (g, Wd, Hd, n = 0) => { g.fillStyle = '#ffc83a'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; const tx = `${n} SQUARES`; let f = Hd * 0.6; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(tx).width > Wd * 0.88) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(tx, Wd / 2, Hd * 0.5 + f * 0.36); }, { px: 512, emissive: true }); scene.add(cnt);
  const l2 = label('WOOD + SHELL', 1.0, 0.24, '#ffffff', '#1a1a1a'); scene.add(l2);
  const c = cam(34);
  // light the squares in path order: middle row first
  const order = [...b.cells].sort((p, q2) => (p.r === 1 ? 0 : 1) - (q2.r === 1 ? 0 : 1) || p.c - q2.c);
  return {
    scene, camera: c,
    update(t) {
      const sw = Math.sin(t * 9);
      b.updateMatrixWorld(true);
      br.position.set(lerp(-0.45, 0.45, range(t, 0, 1.2)) + sw * 0.05, 0.12, 0.05); br.rotation.set(0, 0, 0.6 + sw * 0.4); br.visible = t < 1.4;
      sandBits.forEach(({ m, x, z, v }) => { const gone = range(t, (x + 0.45) / 0.9 * 1.2, (x + 0.45) / 0.9 * 1.2 + 0.3); m.position.set(x + gone * 0.6 * (v - 0.3), 0.05 + gone * 0.2, z + gone * 0.5); m.visible = gone < 1; });
      const n = Math.min(20, Math.floor(range(t, 1.3, 2.4) * 20.99));
      order.forEach((q2, i) => { q2.mat.emissiveIntensity = i < n ? 0.35 * (1 - range(t, 2.6, 3.2)) + (q2.rosette ? 0.12 : 0) : 0; });
      if (cnt.userData.n !== n) { cnt.tex.redraw(n); cnt.userData.n = n; }
      cnt.position.set(-0.05, 0.3, -0.25); cnt.scale.setScalar(0.4 * pop(t, 1.3, 1.6) * (1 - smooth(range(t, 2.55, 2.75))) + 0.001);
      l2.position.set(0.0, 0.3, -0.25); l2.scale.setScalar(0.5 * pop(t, 2.75, 3.05));
      sunAt(scene, V(0, 0, 0), 2, [-2, 6, 4], 20);
      const e = easeInOut(range(t, 0, 4.14));
      place(c, [lerp(-0.25, 0.25, e), lerp(1.15, 0.8, e), lerp(1.2, 1.15, e)], [0, 0.12, 0.02]);
      cnt.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 0.05, 0)), aperture: 0.002, maxblur: 0.006 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 6: about 4,500 years old ============
function shotAge({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  sky(scene, 0x2a1a40, 0x40306a, 0x6a5aa0, 0x2a2040); hideGround(scene); studioFloor(scene, 0x3a3460); lights(scene, 0.5, 0.6);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.8, 40), new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.5 })); pl.position.y = 0.4; pl.castShadow = pl.receiveShadow = true; scene.add(pl);
  const b = urBoard(0.13); b.position.set(0, 0.8, 0); b.rotation.y = 0.3; scene.add(b);
  const spot = glowSprite(0xfff0c0, 3); spot.position.set(0, 1.2, -0.5); spot.material.opacity = 0.35; scene.add(spot);
  const cnt = card(2.2, 0.62, (g, Wd, Hd, n = 0) => { g.fillStyle = '#ffc83a'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; const tx = `${n.toLocaleString('en-US')} YEARS`; let f = Hd * 0.6; g.font = `700 ${f}px Cap, sans-serif`; while (g.measureText(tx).width > Wd * 0.9) { f *= 0.95; g.font = `700 ${f}px Cap, sans-serif`; } g.fillText(tx, Wd / 2, Hd * 0.5 + f * 0.36); }, { px: 1024, emissive: true }); scene.add(cnt);
  const sub = label('OLD', 0.7, 0.24, '#ffffff', '#1a1a1a'); scene.add(sub);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const n = Math.round(lerp(0, 4500, easeOut(range(t, 0.1, 1.8))) / 50) * 50;
      if (cnt.userData.n !== n) { cnt.tex.redraw(n); cnt.userData.n = n; }
      glowCells(b, q2 => q2.rosette ? 0.25 : 0);
      cnt.position.set(0, 1.42, 0); cnt.scale.setScalar(0.45 * pop(t, 0.05, 0.35));
      sub.position.set(0, 1.2, 0.05); sub.scale.setScalar(0.5 * pop(t, 1.8, 2.05));
      sunAt(scene, V(0, 1, 0), 2, [-2, 6, 4], 20);
      const e = easeInOut(range(t, 0, 2.6));
      place(c, [lerp(-0.7, 0.4, e), lerp(1.5, 1.6, e), lerp(2.3, 2.0, e)], [0, 1.0, 0]);
      cnt.lookAt(c.position); sub.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 7: but nobody knew how to play. The rules were lost ============
function shotLost({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...SAND_DAY); hideGround(scene); studioFloor(scene, 0xe8d8b8);
  const { dk, b } = boardOnDesk(scene, 0.1, 0.3, 0);
  const pcs = []; const r = rng(5);
  for (let i = 0; i < 8; i++) { const p = piece(i % 2 === 0, 0.03); p.position.set(0.3 + (r() - 0.5) * 0.9, dk.top, 0.28 + r() * 0.08); scene.add(p); pcs.push(p); }
  const dice = [0, 1, 2].map(i => { const d = tetraDie(0.035); d.position.set(-0.15 + i * 0.07, dk.top + 0.02, -0.25); d.rotation.set(i, i * 2, 0); scene.add(d); return d; });
  const d = digger(); d.root.position.set(-0.75, 0, 0.35); d.root.rotation.y = 0.9; scene.add(d.root);
  const qs = [q(scene, -0.7, 2.15, 0.3), q(scene, -0.35, 2.3, 0.1, 0.28), q(scene, 0.0, 2.1, 0.2, 0.22)];
  const lab = label('RULES: LOST', 1.4, 0.34, '#d8262a', '#ffffff'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      scratchPose(d, t); d.setMouth(0.25 + 0.2 * Math.sin(t * 3)); d.surprise(0.9);
      qs.forEach((qq, i) => { qq.scale.setScalar(pop(t, 0.2 + i * 0.35, 0.5 + i * 0.35)); qq.position.y += Math.sin(t * 3 + i) * 0.0015; qq.lookAt(c.position); });
      lab.position.set(0.45, 1.55, 0.1); lab.scale.setScalar(pop(t, 1.65, 1.95));
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 4], 30);
      const e = easeInOut(range(t, 0, 3.25));
      place(c, [lerp(0.2, -0.1, e), lerp(1.7, 1.55, e), lerp(3.9, 3.3, e)], [-0.1, 1.25, 0]);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(-0.5, 1.3, 0.3)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

// a museum gallery
function gallery(scene) {
  const wm = new THREE.MeshStandardMaterial({ color: 0xa83a32, roughness: 0.9 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wm); back.position.set(0, 4, -3); back.receiveShadow = true; scene.add(back);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 5, 20), new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.6 })); col.position.set(x, 2.5, -2.7); col.castShadow = true; scene.add(col); }
  const cases = [];
  [[-2.8, -1.6], [2.8, -1.6]].forEach(([x, z], i) => {
    const dc = displayCase(0.7, 0.5, 0.5, 0.9); dc.position.set(x, 0, z); scene.add(dc);
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshStandardMaterial({ color: i ? 0xc87a4a : 0x5a7aa8, roughness: 0.6 })); v.scale.y = 1.3; v.position.set(x, 1.12, z); scene.add(v);
    cases.push(dc);
  });
  const sign = label('MUSEUM', 1.6, 0.36, '#f0e8d8', '#5a2a22'); sign.position.set(0, 3.3, -2.95); scene.add(sign);
  return cases;
}

// ============ SHOT 8: in the 1980s, Irving Finkel at the British Museum read an old clay tablet ============
function shotMuseum({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, 0x3a2a22, 0x4a362a, 0x5a4232, 0x3a2a22); hideGround(scene); lights(scene, 0.7, 0.6);
  gallery(scene);
  const cu = curator(); cu.root.position.set(0, 0, 0); cu.root.rotation.y = 0.15; scene.add(cu.root);
  const tb = clayTablet(0.2, 0.26, 0.045); scene.add(tb);
  const mg = magnifier(0.07); scene.add(mg);
  const l1 = label('1980s', 1.0, 0.36, '#ffffff', '#1a1a1a'); scene.add(l1);
  scene.userData.key.color.set(0xffe8c8); scene.environmentIntensity = 0.8;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      standPose(cu, t, { neck: [0.35, 0, 0], chest: [0.08, 0, 0] });
      cu.root.updateMatrixWorld(true);
      const tp = cu.root.localToWorld(V(0.02, 1.32, 0.36));
      tb.position.copy(tp); tb.rotation.set(-0.55, cu.root.rotation.y, 0);
      ikArm(cu, 'l', tp.clone().add(V(0.1, -0.08, 0)), cu.root.localToWorld(V(0.6, 0.9, 0)), V(0, 1, 0));
      ikArm(cu, 'r', tp.clone().add(V(-0.1, -0.06, 0.02)), cu.root.localToWorld(V(-0.6, 0.9, 0)), V(0, 1, 0));
      const mp = tp.clone().add(V(-0.03 + 0.05 * Math.sin(t * 1.2), 0.07, 0.1));
      mg.position.copy(mp); mg.rotation.set(-0.5, 0.15, 0.4); mg.visible = t > 1.0;
      cu.setMouth(0.1 + 0.3 * range(t, 3.3, 3.7)); cu.surprise(0.4 + 0.5 * range(t, 3.3, 3.7));
      l1.position.set(-0.95, 2.05, 0.2); l1.scale.setScalar(pop(t, 0.1, 0.4) * (1 - smooth(range(t, 1.9, 2.2))) + 0.001);
      sunAt(scene, V(0, 1.2, 0), 4, [-2, 6, 5], 30);
      const e = easeInOut(range(t, 0, 4.95));
      place(c, [lerp(-0.4, 0.35, e), lerp(1.6, 1.55, e), lerp(4.2, 1.65, e)], [lerp(-0.1, 0.0, e), lerp(1.45, 1.4, e), 0.2]);
      l1.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(tp), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 9: a Babylonian scribe wrote it in 177 BC ============
function shotTablet({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5 });
  sky(scene, 0x3a2a22, 0x4a362a, 0x5a4232, 0x3a2a22); hideGround(scene); lights(scene, 0.6, 0.7);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0x1f2a4a, roughness: 0.95 })); cloth.rotation.x = -Math.PI / 2; cloth.receiveShadow = true; scene.add(cloth);
  const tb = clayTablet(0.5, 0.66, 0.08, 7); tb.position.set(0, 0.041, 0); tb.rotation.x = -Math.PI / 2; scene.add(tb);
  // the scribe's stylus (a reed)
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0xc8b070, roughness: 0.8 })); st.castShadow = true; scene.add(st);
  const stamp = card(0.7, 0.26, (g, Wd, Hd) => { g.fillStyle = '#d8262a'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `700 ${Hd * 0.66}px Cap, sans-serif`; g.fillText('177 BC', Wd / 2, Hd * 0.74); }, { px: 512, emissive: true }); scene.add(stamp);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const u = range(t, 0, 1.6);
      st.position.set(lerp(-0.15, 0.12, u), 0.2 - Math.abs(Math.sin(t * 12)) * 0.03, lerp(-0.2, 0.05, u)); st.rotation.set(0.5, 0, -0.6); st.visible = t < 1.8;
      tb.faceMat.emissiveIntensity = 0.0;
      const sk = pop(t, 1.3, 1.55);
      stamp.position.set(0.05, 0.3, 0.12); stamp.scale.setScalar(sk);
      const hit = range(t, 1.3, 1.6), sh = shake(t * 5, 3 * (hit > 0 && hit < 1 ? 1 : 0));
      sunAt(scene, V(0, 0, 0), 1.5, [-2, 6, 3], 20);
      const e = easeInOut(range(t, 0, 3.65));
      place(c, [lerp(-0.25, 0.15, e) + sh[0], lerp(0.75, 0.85, e) + sh[1], lerp(0.55, 0.75, e)], [lerp(-0.05, 0.03, e), 0.05, 0]);
      stamp.lookAt(c.position); stamp.rotateZ(-0.12);
      return { dof: { focus: c.position.distanceTo(V(0, 0.05, 0)), aperture: 0.0025, maxblur: 0.006 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 10: over 2,000 years after the boards were made ============
function shotTimeline({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a4a8a, roughness: 0.5 })); bar.position.set(0, 0.04, 0.5); bar.castShadow = bar.receiveShadow = true; scene.add(bar);
  const mkPl = x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.6, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); p.position.set(x, 0.3, 0); p.castShadow = p.receiveShadow = true; scene.add(p); };
  mkPl(-2.3); mkPl(2.3);
  const b = urBoard(0.12); b.position.set(-2.3, 0.6, 0); b.rotation.y = 0.2; scene.add(b);
  const tb = clayTablet(0.42, 0.56, 0.07); tb.position.set(2.3, 0.9, 0); tb.rotation.set(-0.2, -0.25, 0); scene.add(tb);
  const la = label('c. 2500 BC', 1.1, 0.3, '#ffffff', '#1a1a1a'); la.position.set(-2.3, 1.35, 0.2); scene.add(la);
  const lb = label('177 BC', 0.9, 0.3, '#d8262a', '#ffffff'); lb.position.set(2.3, 1.45, 0.2); scene.add(lb);
  const big = label('2,000+ YEARS LATER', 2.6, 0.5, '#ffc83a', '#1a1a1a'); big.position.set(0, 1.55, 0.4); scene.add(big);
  const mk = new THREE.Group(); const mb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false })); mk.add(mb); mk.add(glowSprite(0xffc040, 0.7)); scene.add(mk);
  const trail = []; for (let i = 0; i < 30; i++) { const s = glowSprite(0xffd070, 0.18); scene.add(s); trail.push(s); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const path = tt => V(lerp(-2.0, 2.0, smooth(range(tt, 0.2, 2.4))), 0.25 + Math.sin(Math.PI * range(tt, 0.2, 2.4)) * 0.5, 0.5);
      mk.position.copy(path(t)); trail.forEach((s, i) => { s.position.copy(path(t - (i + 1) * 0.03)); s.material.opacity = 0.6 * (1 - i / 30) * (t > 0.2 ? 1 : 0); });
      la.scale.setScalar(pop(t, 0.0, 0.25)); lb.scale.setScalar(pop(t, 2.2, 2.45)); big.scale.setScalar(pop(t, 0.9, 1.2));
      sunAt(scene, V(0, 0.6, 0), 5, [-2, 6, 5], 30);
      const e = easeInOut(range(t, 0, 3.3));
      place(c, [lerp(-0.4, 0.4, e), lerp(2.9, 2.7, e), lerp(6.4, 5.8, e)], [0, 0.85, 0]);
      la.lookAt(c.position); lb.lookAt(c.position); big.lookAt(c.position);
      return { dof: { focus: 6, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 11: it explained the game! ============
function shotEureka({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, 0x3a2a22, 0x4a362a, 0x5a4232, 0x3a2a22); hideGround(scene); lights(scene, 0.75, 0.6);
  gallery(scene);
  const cu = curator(); cu.root.position.set(0.5, 0, 0); cu.root.rotation.y = -0.3; scene.add(cu.root);
  const dk = desk(1.2, 0.7, 0x5a3a26); dk.position.set(-0.6, 0, 0.1); scene.add(dk);
  const tb = clayTablet(0.22, 0.28, 0.045); tb.position.set(-0.85, dk.top + 0.1, 0.1); tb.rotation.set(-0.35, 0.3, 0); scene.add(tb);
  const b = urBoard(0.07); b.position.set(-0.35, dk.top, 0.12); b.rotation.y = 0.2; scene.add(b);
  const gl = glowSprite(0xffc060, 1.4); gl.position.set(-0.85, dk.top + 0.12, 0.15); scene.add(gl);
  const cf = confetti(220, [3, 2.6, 2], 6); cf.position.set(0, 0.4, 0.5); scene.add(cf);
  const lab = label('THE RULES!', 1.5, 0.4, '#ffc83a', '#1a1a1a'); lab.position.set(-0.1, 2.15, 0.3); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cheerPose(cu, t, smooth(range(t, 0.0, 0.3)), 0); cu.setMouth(0.7); cu.surprise(0.2);
      cf.update(t + 0.2);
      const g = smooth(range(t, 0, 0.4)); tb.faceMat.emissiveIntensity = 0.6 * g; gl.material.opacity = 0.7 * g;
      if (tb.userData.g !== (g > 0.5)) { tb.tex.redraw(g > 0.5 ? 1 : 0); tb.userData.g = g > 0.5; }
      glowCells(b, () => 0.35 * g);
      lab.scale.setScalar(pop(t, 0.1, 0.4));
      sunAt(scene, V(0, 1, 0), 4, [-2, 6, 5], 30);
      const e = easeInOut(range(t, 0, 1.7));
      place(c, [lerp(-0.2, 0.1, e), lerp(1.5, 1.6, e), lerp(4.2, 3.8, e)], [0, 1.2, 0]);
      lab.lookAt(c.position);
      return { dof: { focus: 4, aperture: 0, maxblur: 0 }, bloom: 0.7 };
    },
  };
}

// a two-player table with the board, pieces and dice; returns handles
function playTable(scene, sq = 0.1) {
  const { dk, b } = boardOnDesk(scene, sq, 0, 0);
  const A = kidA(), B = kidB();
  const cA = chair(0x5a3a22); cA.position.set(0, 0, 0.62); cA.rotation.y = Math.PI; scene.add(cA);
  const cB = chair(0x5a3a22); cB.position.set(0, 0, -0.62); scene.add(cB);
  A.root.position.set(0, 0, 0.55); A.root.rotation.y = Math.PI; scene.add(A.root);
  B.root.position.set(0, 0, -0.55); scene.add(B.root);
  const white = [], black = [];
  for (let i = 0; i < 7; i++) {
    const w = piece(true, sq * 0.34); w.position.set(-0.42 + i * 0.075, dk.top, 0.26); scene.add(w); white.push(w);
    const k = piece(false, sq * 0.34); k.position.set(-0.42 + i * 0.075, dk.top, -0.26); scene.add(k); black.push(k);
  }
  const dice = [0, 1, 2].map(() => { const d = tetraDie(sq * 0.36); scene.add(d); return d; });
  return { dk, b, A, B, white, black, dice };
}

// ============ SHOT 12: each player races 7 pieces home, using little pyramid-shaped dice ============
function shotPlay({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  scene.add(rug(3, 2.2, '#2a4a8a', '#ffc83a'));
  const T = playTable(scene, 0.1);
  const l1 = label('7 PIECES EACH', 1.3, 0.3, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('PYRAMID DICE', 1.3, 0.3, '#ffc83a', '#1a1a1a'); scene.add(l2);
  const ring = glowSprite(0xffffff, 0.5); scene.add(ring);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const throwK = smooth(range(t, 2.0, 2.4)) * (1 - smooth(range(t, 2.6, 3.0)));
      sitPose(T.A, t, { chest: [0.3, 0, 0], lSh: [-0.8, 0, 0.2], rSh: [-0.9 - 0.6 * throwK, 0, -0.2], lEl: [-0.8, 0, 0], rEl: [-0.4, 0, 0], neck: [0.25, 0, 0] });
      sitPose(T.B, t + 1, { chest: [0.3, 0, 0], lSh: [-0.8, 0, 0.2], rSh: [-0.8, 0, -0.2], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], neck: [0.3, 0, 0] });
      T.A.setMouth(0.4); T.B.setMouth(0.2 + 0.4 * range(t, 3.0, 3.3)); T.B.surprise(range(t, 3.0, 3.3));
      // pieces wobble in (counting)
      [...T.white, ...T.black].forEach((p, i) => { p.scale.setScalar(pop(t, 0.3 + (i % 7) * 0.08, 0.5 + (i % 7) * 0.08)); });
      const top = T.dk.top;
      T.dice.forEach((d, i) => tumble(d, t, 2.35 + i * 0.05, 3.1 + i * 0.05, V(0.05, top + 0.4, 0.45), V(0.36 + i * 0.07, top + 0.02, 0.12 - i * 0.06), i));
      l1.position.set(-0.2, 1.2, 0.2); l1.scale.setScalar(0.55 * pop(t, 0.7, 1.0) * (1 - smooth(range(t, 2.1, 2.3))) + 0.001);
      l2.position.set(0.3, 1.15, 0.2); l2.scale.setScalar(0.55 * pop(t, 2.6, 2.9));
      ring.visible = false;
      sunAt(scene, V(0, 0.8, 0), 2.5, [-2, 6, 4], 25);
      const e = easeInOut(range(t, 0, 4.4));
      place(c, [lerp(1.9, 1.4, e), lerp(2.0, 1.75, e), lerp(1.4, 0.9, e)], [lerp(0, 0.1, e), 0.85, 0]);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 0.8, 0)), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 13: land on a flower square, and you throw again ============
function shotRosette({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const T = playTable(scene, 0.1);
  const p = piece(true, 0.034); scene.add(p);
  const from = W(T.b, 1, 1), to = W(T.b, 1, 3);
  const gl = glowSprite(0xffd060, 0.5); gl.position.copy(to).add(V(0, 0.02, 0)); scene.add(gl);
  const lab = label('ROLL AGAIN!', 0.28, 0.07, '#d8262a', '#ffffff'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      T.A.root.visible = false; T.B.root.visible = false;
      hop(p, from, to, range(t, 0.1, 0.55), 0.09);
      const land = range(t, 0.55, 0.7);
      p.scale.set(1 + 0.25 * Math.sin(land * Math.PI), 1 - 0.3 * Math.sin(land * Math.PI), 1 + 0.25 * Math.sin(land * Math.PI));
      const ros = T.b.cell(1, 3); const g = smooth(range(t, 0.55, 0.8));
      glowCells(T.b, q2 => q2 === ros ? 0.9 * g + 0.2 * Math.sin(t * 8) * g : 0);
      gl.material.opacity = 0.9 * g;
      const top = T.dk.top;
      T.dice.forEach((d, i) => tumble(d, t, 1.55 + i * 0.05, 2.3 + i * 0.05, V(-0.3, top + 0.3, 0.3), V(-0.15 + i * 0.06, top + 0.02, 0.17), i + 3));
      lab.position.copy(to).add(V(-0.02, 0.15, -0.06)); lab.scale.setScalar(pop(t, 1.2, 1.45));
      sunAt(scene, to, 1.5, [-2, 6, 4], 20);
      const e = easeInOut(range(t, 0, 2.5));
      place(c, [to.x + lerp(-0.35, -0.2, e), to.y + lerp(0.42, 0.33, e), to.z + lerp(0.55, 0.45, e)], [to.x - 0.03, to.y + 0.03, to.z]);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(to), aperture: 0.004, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 14: the craziest part? A version was still played in Kochi, India, until the 1950s ============
function shotKochi({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, 0x2f8ae0, 0x6ab8f0, 0xd8f0f8, 0xe8f0e0); hideGround(scene);
  scene.add(beachWorld(260));
  const r = rng(12);
  [[-6, -9, 0xe8b04a], [-2.2, -10, 0x4ab0a0], [2.4, -9.5, 0xd8604a], [6.4, -9, 0xf0e0c0]].forEach(([x, z, col], i) => { const hh = house(3, 3, 2.4, col, i); hh.position.set(x, 0, z); scene.add(hh); });
  for (let i = 0; i < 9; i++) { const pm = palm(4 + r() * 2.5, i + 2); pm.position.set(-11 + i * 2.8 + r(), 0, -5 - r() * 4); scene.add(pm); }
  const pm2 = palm(5.5, 3); pm2.position.set(-2.6, 0, -1.2); scene.add(pm2);
  // veranda platform + roof
  const pf = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 2.6), new THREE.MeshStandardMaterial({ color: 0xb07040, roughness: 0.8 })); pf.position.set(0, 0.1, 0); pf.castShadow = pf.receiveShadow = true; scene.add(pf);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.0), new THREE.MeshStandardMaterial({ color: 0xa8402a, roughness: 0.8 })); roof.position.set(0, 2.9, -0.2); roof.rotation.x = 0.12; roof.castShadow = true; scene.add(roof);
  for (const x of [-1.9, 1.9]) for (const z of [-1.1, 1.1]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0xf0e8d8 })); po.position.set(x, 1.5, z); po.castShadow = true; scene.add(po); }
  const lift = new THREE.Group(); lift.position.y = 0.2; scene.add(lift);
  lift.add(rug(2.2, 1.6, '#c8322a', '#f0c040'));
  const lt = new THREE.Group(); const tm = new THREE.MeshStandardMaterial({ color: 0x6a3a1a, roughness: 0.6 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.6), tm); top.position.y = 0.42; lt.add(top);
  for (const x of [-0.42, 0.42]) for (const z of [-0.24, 0.24]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), tm); lg.position.set(x, 0.21, z); lt.add(lg); }
  lt.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); lift.add(lt);
  const b = urBoard(0.1); b.position.set(0, 0.445, 0); lt.add(b);
  const gp = grandpa(); gp.root.position.set(-0.75, 0, 0.05); gp.root.rotation.y = Math.PI / 2; lift.add(gp.root);
  const gs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), tm); gs.position.set(-0.8, 0.15, 0.05); gs.castShadow = true; lift.add(gs);
  const gl = girl(); gl.root.position.set(0.72, 0, 0.05); gl.root.rotation.y = -Math.PI / 2; lift.add(gl.root);
  const gs2 = gs.clone(); gs2.position.set(0.78, 0.15, 0.05); lift.add(gs2);
  const pcs = [0, 1, 2].map(i => { const p = piece(i % 2 === 0, 0.034); b.add(p); return p; });
  const l1 = label('KOCHI, INDIA', 1.7, 0.4, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('1950s', 1.0, 0.36, '#ffffff', '#1a1a1a'); scene.add(l2);
  scene.userData.key.color.set(0xfff0d8);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const lowSit = (h, tt, ex) => sitPose(h, tt, { drop: -0.62, lHip: [-1.4, 0, 0.1], rHip: [-1.4, 0, -0.1], lKn: [1.6, 0, 0], rKn: [1.6, 0, 0], ...ex });
      lowSit(gp, t, { chest: [0.25, 0, 0], neck: [0.3, 0, 0], rSh: [-0.9 - 0.2 * Math.max(0, Math.sin(t * 2)), 0, 0], rEl: [-0.5, 0, 0], lSh: [-0.5, 0, 0.2], lEl: [-1.0, 0, 0] });
      lowSit(gl, t + 2, { chest: [0.25, 0, 0], neck: [0.3, 0, 0], rSh: [-0.6, 0, 0], lSh: [-0.6, 0, 0], rEl: [-1.0, 0, 0], lEl: [-1.0, 0, 0] });
      gp.setMouth(0.3 + 0.2 * Math.sin(t * 5)); gl.setMouth(0.5); gl.surprise(0.3);
      [[1, 0, 1, 2], [0, 1, 0, 3], [2, 2, 2, 0]].forEach(([r0, c0, r1, c1], i) => { const cA = b.cell(r0, c0).pos, cB = b.cell(r1, c1).pos; const u = range((t + i * 1.3) % 3, 1.0, 1.5); pcs[i].position.lerpVectors(cA, cB, smooth(u)); pcs[i].position.y += Math.sin(Math.PI * u) * 0.06; });
      
      sunAt(scene, V(0, 0.8, 0), 4, [-3, 6, 5], 40);
      const e = easeInOut(range(t, 0, 4.95));
      place(c, [lerp(-1.5, 0.3, e), lerp(3.2, 1.6, e), lerp(9.5, 3.6, e)], [lerp(-0.4, 0, e), lerp(2.0, 1.25, e), 0]);
      c.updateMatrixWorld(true);
      l1.position.copy(c.localToWorld(V(0, 0.42, -2.6))); l1.scale.setScalar(0.5 * pop(t, 2.45, 2.75)); l1.quaternion.copy(c.quaternion);
      l2.position.copy(c.localToWorld(V(0, 0.22, -2.6))); l2.scale.setScalar(0.45 * pop(t, 3.45, 3.75)); l2.quaternion.copy(c.quaternion);
      return { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0.0003, maxblur: 0.003 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 15: Jumanji is a movie ============
function shotMovie({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5 });
  sky(scene, 0x22346e, 0x6a5aa0, 0xffa068, 0xf0b890); hideGround(scene); studioFloor(scene, 0x5a4a6a); lights(scene, 0.6, 0.6);
  const dk = desk(1.4, 0.8, 0x7a4a2a); scene.add(dk);
  const pc = popcorn(2.2); pc.position.set(-0.4, dk.top, 0.05); scene.add(pc);
  const tk = card(0.34, 0.16, (g, Wd, Hd) => { g.fillStyle = '#ffc83a'; g.fillRect(0, 0, Wd, Hd); g.strokeStyle = '#1a1a1a'; g.setLineDash([8, 6]); g.lineWidth = 4; g.strokeRect(10, 10, Wd - 20, Hd - 20); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${Hd * 0.42}px Cap, sans-serif`; g.fillText('MOVIE', Wd / 2, Hd * 0.65); }, { px: 512 });
  tk.position.set(-0.05, dk.top + 0.004, 0.2); tk.rotation.set(-Math.PI / 2, 0, 0.35); scene.add(tk);
  const b = urBoard(0.07); b.position.set(0.35, dk.top, 0.0); b.rotation.y = -0.3; scene.add(b);
  const lab = label('JUST A MOVIE', 0.42, 0.1, '#ffffff', '#1a1a1a'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      lab.position.set(0.05, dk.top + 0.36, -0.05); lab.scale.setScalar(pop(t, 0.15, 0.4));
      glowCells(b, q2 => q2.rosette ? 0.2 : 0);
      sunAt(scene, V(0, dk.top, 0), 1.5, [-2, 6, 4], 20);
      const e = easeInOut(range(t, 0, 1.55));
      place(c, [lerp(-0.5, -0.2, e), dk.top + 0.45, 1.25], [lerp(-0.35, -0.1, e), dk.top + 0.15, 0]);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(-0.3, dk.top + 0.15, 0)), aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 16: this game really never let go + end title ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  sky(scene, ...GOLD); hideGround(scene);
  scene.add(sandWorld(400, { seed: 8 }));
  const zg = ziggurat(0.9); zg.position.set(8, 0, -50); zg.rotation.y = -0.3; scene.add(zg);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.75, 40), new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.8 })); pl.position.y = 0.375; pl.castShadow = pl.receiveShadow = true; scene.add(pl);
  const b = urBoard(0.15); b.position.set(0, 0.75, 0); scene.add(b);
  const pcs = [0, 1, 2, 3].map(i => { const p = piece(i % 2 === 0, 0.05); b.add(p); return p; });
  const dice = [0, 1, 2].map(i => { const d = tetraDie(0.05); d.position.set(-0.25 + i * 0.12, 0.8, 0.42); d.rotation.set(i, i * 2, 0.3); scene.add(d); return d; });
  const gl = glowSprite(0xffe0a0, 3.2); gl.position.set(0, 1.0, -0.6); gl.material.opacity = 0.35; scene.add(gl);
  scene.userData.key.color.set(0xffe0b0);
  const c = cam(34);
  const routes = [[[1, 0], [1, 3]], [[0, 3], [0, 0]], [[1, 4], [1, 7]], [[2, 1], [2, 6]]];
  return {
    scene, camera: c,
    update(t) {
      pcs.forEach((p, i) => { const [[r0, c0], [r1, c1]] = routes[i]; const ph = (t * 0.6 + i * 0.25) % 1; const A = b.cell(r0, c0).pos, B = b.cell(r1, c1).pos; p.position.lerpVectors(A, B, smooth(ph)); p.position.y += Math.abs(Math.sin(ph * Math.PI * 3)) * 0.05; });
      glowCells(b, q2 => q2.rosette ? 0.3 + 0.2 * Math.sin(t * 3 + q2.c) : 0);
      sunAt(scene, V(0, 0.8, 0), 2, [-3, 4, 5], 30);
      const a = lerp(-0.6, 0.5, easeInOut(range(t, 0, 6.4))), R = lerp(1.45, 1.9, range(t, 0, 6.4));
      place(c, [Math.sin(a) * R, lerp(1.45, 1.6, range(t, 0, 6.4)), Math.cos(a) * R], [0, lerp(0.8, 0.85, range(t, 0, 6.4)), 0]);
      return { dof: { focus: R, aperture: 0.0004, maxblur: 0.004 }, bloom: 0.55 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.63, build: shotHook },
  { start: 3.63, end: 6.36, build: shotCinema },
  { start: 6.36, end: 10.40, build: shotGiant },
  { start: 10.40, end: 16.16, build: shotDig },
  { start: 16.16, end: 20.30, build: shotReveal },
  { start: 20.30, end: 22.85, build: shotAge },
  { start: 22.85, end: 26.10, build: shotLost },
  { start: 26.10, end: 31.05, build: shotMuseum },
  { start: 31.05, end: 34.70, build: shotTablet },
  { start: 34.70, end: 38.00, build: shotTimeline },
  { start: 38.00, end: 39.70, build: shotEureka },
  { start: 39.70, end: 44.10, build: shotPlay },
  { start: 44.10, end: 46.60, build: shotRosette },
  { start: 46.60, end: 51.55, build: shotKochi },
  { start: 51.55, end: 53.10, build: shotMovie },
  { start: 53.10, end: DURATION + 1, build: shotEnd },
];
