import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cloud, confetti, snowWorld, snowfall } from './props.js';
import { mistletoe, mistletoeBall, bareTree, helix, letterTower, chromosome, seesaw, lungfish, fern, medal, podium, xmasRoom, xmasTree, tileWall, junkPile, ghostTower, magnifier, BASE_COL } from './genprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-23: "Mistletoe Just Broke a DNA World Record"
// Original cartoon characters and generic props only (no logos, no real people).
// 1 unit = 1 m (DNA towers: 0.1 m per billion letters).
// ======================================================================
export const CAPTIONS = [
  [0.15, 'The mistletoe you'],
  [1.06, 'hang at Christmas'],
  [1.97, 'just broke a world'],
  [3.53, 'record'],
  [4.24, 'for DNA'],
  [5.02, 'It has the biggest'],
  [6.30, 'genome'],
  [6.81, 'ever fully read'],
  [8.10, 'letter by letter'],
  [9.47, '94 billion letters'],
  [11.73, 'of DNA'],
  [12.74, 'You have about'],
  [13.69, '3 billion'],
  [14.41, 'That\'s 30 times'],
  [15.67, 'more than you'],
  [16.86, 'It even beat'],
  [17.64, 'the old champion'],
  [18.71, 'a lungfish'],
  [19.78, 'with 91 billion'],
  [21.26, 'But here\'s the strange'],
  [22.62, 'part'],
  [23.02, 'Mistletoe is a small'],
  [24.12, 'plant'],
  [24.47, 'that lives on tree'],
  [25.42, 'branches'],
  [25.95, 'Yet its smallest'],
  [27.22, 'chromosome alone'],
  [28.49, 'is bigger than'],
  [29.62, '3 whole human'],
  [30.68, 'genomes'],
  [31.38, 'So what does'],
  [32.13, 'it do with all'],
  [32.98, 'that DNA?'],
  [33.57, 'Almost nothing'],
  [34.97, 'Scientists at Kew'],
  [35.88, 'say only about'],
  [36.65, '1 letter in 2,000'],
  [38.21, 'is DNA it uses'],
  [39.60, 'The rest is mostly'],
  [40.91, 'junk'],
  [41.36, 'piled up over'],
  [42.34, 'time'],
  [42.80, 'And the record'],
  [43.73, 'may not last'],
  [44.61, 'A little fern'],
  [45.28, 'may hold'],
  [45.73, 'around 160 billion'],
  [47.00, 'letters'],
  [47.63, 'but nobody has'],
  [48.45, 'fully read it yet'],
  [49.48, 'So under the mistletoe'],
  [50.42, 'this Christmas'],
  [51.08, 'you\'re standing under'],
  [52.18, 'a world record', 53.30],
  [53.55, '94 BILLION LETTERS OF DNA', 58.0],
];
export const DURATION = 58.0;
export const FADES = [[21.06, 21.18, 21.26, 21.42]];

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

// ============ SHOT 1: hook. the mistletoe in the doorway gets a world-record medal ============
function shotHook({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, 0x2a1a20, 0x3a2430, 0x4a3038, 0x2a1a20); hideGround(scene); lights(scene, 0.55, 0.5);
  const room = xmasRoom(); scene.add(room);
  const tree = xmasTree(2.3); tree.position.set(-2.6, 0, -0.3); scene.add(tree);
  const ms = mistletoe(2.2, 4, { string: 0.25 }); ms.position.set(0, 2.5, -0.85); scene.add(ms);
  const md = medal(0.09, '1'); md.position.set(0, 2.32, -0.62); scene.add(md);
  const lab = label('WORLD RECORD!', 1.5, 0.3, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const a = mia(), b = sam(); a.root.position.set(-0.5, 0, 0.2); a.root.rotation.y = 0.35; b.root.position.set(0.5, 0, 0.2); b.root.rotation.y = -0.35; scene.add(a.root, b.root);
  scene.userData.key.color.set(0xffe2c0); scene.environmentIntensity = 0.7;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      room.lights.forEach((s, i) => { s.material.opacity = 0.45 + 0.35 * Math.sin(t * 3 + i * 1.7); });
      const p = smooth(range(t, 1.9, 2.4));
      standPose(a, t, { neck: [-0.45, 0.2, 0], rSh: [-0.3 - 1.8 * p, 0, -0.3], rEl: [-0.4, 0, 0] }); standPose(b, t, { neck: [-0.45, -0.2, 0], lSh: [-0.3, 0, 0.3] });
      a.setMouth(0.2 + 0.5 * p); b.setMouth(0.2 + 0.6 * p); a.surprise(p); b.surprise(p);
      ms.rotation.z = Math.sin(t * 1.8) * 0.05;
      md.scale.setScalar(pop(t, 2.0, 2.4)); md.rotation.y = Math.sin(t * 2) * 0.4;
      lab.position.set(0, 2.88, -0.55); lab.scale.setScalar(pop(t, 2.2, 2.55));
      sunAt(scene, V(0, 1.4, 0), 4, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 5));
      placeV(c, [lerp(0.6, 0.2, k), lerp(0.9, 1.15, k), lerp(5.6, 4.4, k)], [0, lerp(1.6, 2.05, k), -0.4], 1.4);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 2.2, -0.7)), aperture: 0.0012, maxblur: 0.006 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 2: the biggest genome ever fully read, letter by letter ============
function shotHelix({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const hx = helix(3.2, 0.38, 3.2, 3); hx.position.set(0.35, 0.05, 0); scene.add(hx);
  const ms = mistletoe(1.6, 7, { string: 0 }); ms.rotation.x = Math.PI; ms.position.set(0.35, 0.0, 0); scene.add(ms);
  const h = labCoat(); h.root.position.set(-0.75, 0, 0.45); h.root.rotation.y = 0.55; scene.add(h.root);
  const mg = magnifier(0.09); scene.add(mg);
  const lab = label('BIGGEST GENOME EVER READ', 2.0, 0.26, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const letters = []; for (let i = 0; i < 4; i++) { const L = 'GATC'[i]; const l = label(L, 0.2, 0.2, '#' + BASE_COL[L].toString(16).padStart(6, '0'), '#ffffff'); scene.add(l); letters.push(l); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = easeOut(range(t, 0, 1.6)); hx.scale.set(1, 0.001 + g, 1); hx.spin(t * 0.8);
      standPose(h, t, { neck: [-0.2, 0.35, 0] });
      ikArm(h, 'r', V(-0.38, 1.45, 0.42), V(-0.5, 0.6, 1), V(0, 0, 1)); h.root.updateMatrixWorld(true);
      const wp = h.j.rWr.getWorldPosition(V(0, 0, 0)); mg.position.copy(wp).add(V(0.03, 0.12, 0.02)); mg.rotation.set(0, -0.6, 0);
      h.setMouth(0.35); h.surprise(0.5);
      letters.forEach((l, i) => { const u = range(t, 1.2 + i * 0.6, 2.6 + i * 0.6); l.visible = u > 0 && u < 1; l.position.set(lerp(0.0, -0.9, u), lerp(1.45, 2.1, u) + i * 0.04, 0.5); l.scale.setScalar(Math.sin(u * Math.PI) * 1.2 + 0.001); });
      lab.position.set(0.3, 3.55, 0.1); lab.scale.setScalar(pop(t, 0.4, 0.75));
      sunAt(scene, V(0, 1.5, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 4.4));
      placeV(c, [lerp(-0.2, 0.6, k), lerp(1.6, 2.0, k), lerp(6.0, 5.4, k)], [0.1, 1.75, 0], 1.6);
      lab.lookAt(c.position); letters.forEach(l => l.lookAt(c.position));
      return { dof: { focus: 5.6, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 3: 94 billion letters of DNA: a letter tower rising into the sky ============
function shotTower({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const tw = letterTower(1.2, 1.2, 9.4, 0.25, 3); tw.position.set(0.3, 0, 0); scene.add(tw);
  const ms = mistletoe(2.4, 2, { string: 0 }); ms.rotation.x = Math.PI; scene.add(ms);
  const h = kid(); h.root.position.set(-1.0, 0, 1.0); h.root.rotation.y = 0.5; scene.add(h.root);
  const lab = label('94 BILLION', 2.6, 0.65, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const r = rng(5); for (let i = 0; i < 4; i++) { const cl = cloud(2 + r() * 1.5, i + 4); cl.position.set(-14 + i * 9, 9 + r() * 4, -18); scene.add(cl); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const hh = 9.4 * easeOut(range(t, 0.1, 2.0)); tw.setHeight(hh); ms.position.set(0.3, hh + 0.02, 0);
      standPose(h, t, { neck: [-0.6 * smooth(range(t, 0.2, 2.0)), 0.3, 0], lSh: [-0.5, 0, 0.3], rSh: [-0.5, 0, -0.3] }); h.setMouth(0.7); h.surprise(1);
      lab.position.set(-1.6, Math.min(4.6, Math.max(1.8, hh * 0.6)), 1.0); lab.scale.setScalar(pop(t, 0.3, 0.7));
      sunAt(scene, V(0, 4, 0), 6, [-3, 6, 5], 40);
      const k = easeInOut(range(t, 0, 3.2));
      placeV(c, [lerp(-1.5, -0.2, k), lerp(1.0, 2.4, k), lerp(5.5, 19.5, k)], [-0.3, lerp(1.6, 4.8, k), 0], 1.3);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 3, 0)), aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 4: you have about 3 billion: 30 times more (towers side by side) ============
function shotYou({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const big = letterTower(1.2, 1.2, 9.4, 0.25, 3); big.position.set(1.4, 0, 0); scene.add(big);
  const ms = mistletoe(2.4, 2, { string: 0 }); ms.rotation.x = Math.PI; ms.position.set(1.4, 9.42, 0); scene.add(ms);
  const sm = letterTower(1.2, 1.2, 0.3, 0.3, 9); sm.position.set(-0.7, 0, 0); scene.add(sm);
  const h = sam(); h.root.position.set(-0.7, 0.3, 0); h.root.rotation.y = 0.2; scene.add(h.root);
  const l1 = label('YOU: 3 BILLION', 2.6, 0.55, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('30×', 1.4, 0.7, '#d8262a', '#ffffff'); scene.add(l2);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      standPose(h, t, { neck: [-0.15 - 0.4 * smooth(range(t, 1.7, 2.4)), -0.6 * smooth(range(t, 1.7, 2.4)), 0], lSh: [-0.8, 0, 0.2], lEl: [-1.4, 0, 0] });
      h.setMouth(0.3 + 0.4 * range(t, 1.7, 2.2)); h.surprise(range(t, 1.7, 2.2));
      l1.position.set(-1.6, 2.9, 0.3); l1.scale.setScalar(pop(t, 0.15, 0.45));
      l2.position.set(0.4, 5.5, 1.0); l2.scale.setScalar(pop(t, 1.75, 2.1));
      sunAt(scene, V(0.5, 3, 0), 6, [-3, 6, 5], 40);
      const k = easeInOut(range(t, 0.9, 3.4));
      placeV(c, [lerp(-0.9, -0.2, k), lerp(1.3, 3.0, k), lerp(4.6, 13.0, k)], [lerp(-0.6, 0.2, k), lerp(1.3, 4.2, k), 0], 1.3);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 0)), aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 5: it beat the old champion, a lungfish with 91 billion ============
function shotPodium({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const pd = podium(1.1); scene.add(pd);
  const ms = mistletoe(3.4, 4, { string: 0 }); ms.rotation.x = Math.PI; ms.position.copy(pd.tops[1]); scene.add(ms);
  const fish = lungfish(0.8); fish.position.copy(pd.tops[2]).add(V(0, 0.16, 0)); fish.rotation.y = -0.5; scene.add(fish);
  const md = medal(0.15, '1'); scene.add(md);
  const cf = confetti(160, [4, 3, 2], 6); scene.add(cf);
  const l1 = label('94 BILLION', 1.0, 0.24, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('91 BILLION', 0.95, 0.22, '#ffffff', '#1a1a1a'); scene.add(l2);
  const l3 = label('LUNGFISH', 0.7, 0.16, '#c8ccd4', '#1a1a1a'); scene.add(l3);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cf.update(t + 0.4);
      const sw = 1 - range(t, 0, 1.2);
      ms.rotation.z = Math.sin(t * 2) * 0.03;
      md.position.copy(pd.tops[1]).add(V(0, 0.75 + sw * 0.6, 1.05)); md.scale.setScalar(pop(t, 0.2, 0.6)); md.rotation.z = Math.sin(t * 3) * 0.12 * sw;
      // the lungfish wriggles and sulks a little
      fish.rotation.z = Math.sin(t * 5) * 0.06; fish.position.y = pd.tops[2].y + 0.16 + Math.abs(Math.sin(t * 2.5)) * 0.04;
      l1.position.copy(pd.tops[1]).add(V(0, 1.2, 0.3)); l1.scale.setScalar(pop(t, 0.3, 0.6));
      l2.position.copy(pd.tops[2]).add(V(0, 0.75, 0.35)); l2.scale.setScalar(pop(t, 2.9, 3.2));
      l3.position.copy(pd.tops[2]).add(V(0, 0.5, 0.4)); l3.scale.setScalar(pop(t, 1.85, 2.15));
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 4.4));
      placeV(c, [lerp(-0.2, -0.9, k), lerp(1.6, 1.7, k), lerp(6.4, 5.6, k)], [lerp(-0.2, -0.4, k), 1.45, 0], 1.6);
      [l1, l2, l3].forEach(l => l.lookAt(c.position));
      return { dof: { focus: 5, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 6: but... mistletoe is a small plant that lives on tree branches ============
function shotTree({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, 0x5a86c0, 0x8ab0dc, 0xdbe8f6, 0xe8f0fa); hideGround(scene);
  scene.add(snowWorld(260, 4));
  const tr = bareTree(7, 5); scene.add(tr);
  const balls = []; [1, 4, 6, 9].forEach((i, n) => { const p = tr.tips[i % tr.tips.length]; const b = mistletoeBall(0.45 + (n % 2) * 0.15, n + 2); b.position.copy(p); scene.add(b); balls.push(b); });
  const r = rng(4); for (let i = 0; i < 8; i++) { const t2 = bareTree(5 + r() * 3, i + 10); t2.position.set(-30 + i * 8 + r() * 3, 0, -18 - r() * 12); scene.add(t2); }
  const sf = snowfall(500, [14, 9, 10], 4, 0.06); sf.position.set(0, 0, 2); scene.add(sf);
  const target = balls[0].position.clone();
  const lab = label('A SMALL PLANT', 1.1, 0.24, '#ffffff', '#1a1a1a'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sf.update(t);
      sunAt(scene, V(0, 3.5, 0), 8, [-3, 6, 5], 50);
      const k = easeInOut(range(t, 0, 4.7));
      const look = V(0, 3.4, 0).lerp(target, k);
      placeV(c, [lerp(2, target.x + 1.6, k), lerp(2.5, target.y + 0.1, k), lerp(14, target.z + 5.0, k)], [look.x, look.y, look.z], 1.3);
      lab.position.copy(target).add(V(0.0, 0.8, 0.6)); lab.scale.setScalar(pop(t, 2.2, 2.6)); lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(target), aperture: 0.0008 * k, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 7: its smallest chromosome outweighs 3 whole human genomes ============
function shotSeesaw({ makeStage }) {
  const scene = makeStage({ shadowSize: 3.5 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const ss = seesaw(4, 0.6); scene.add(ss);
  const big = chromosome(1.1, 0x6ab83a, 0.14); big.position.y = 0.75; ss.left.add(big);
  const smalls = [0, 1, 2].map(i => { const c2 = chromosome(0.5, 0x3a8ae8, 0.14); c2.position.set((i - 1) * 0.42, 0.42, 0); ss.right.add(c2); return c2; });
  const l1 = label('SMALLEST MISTLETOE CHROMOSOME', 2.3, 0.24, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('3 HUMAN GENOMES', 1.6, 0.26, '#ffffff', '#1a1a1a'); scene.add(l2);
  const h = kid(); h.root.position.set(-2.5, 0, 0.9); h.root.rotation.y = 0.6; scene.add(h.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      big.scale.setScalar(pop(t, 0.2, 0.6)); smalls.forEach((s2, i) => s2.scale.setScalar(pop(t, 2.5 + i * 0.25, 2.8 + i * 0.25)));
      const tip = easeOut(range(t, 3.4, 4.2)); const wob = Math.sin(range(t, 4.2, 5.4) * Math.PI * 3) * 0.03 * (1 - range(t, 4.2, 5.4));
      ss.tilt(lerp(-0.12, 0.2, tip) + wob);
      big.rotation.y = Math.sin(t * 0.8) * 0.35; smalls.forEach((s2, i) => { s2.rotation.y = Math.sin(t * 0.9 + i) * 0.4; });
      standPose(h, t, { neck: [0.05, 0.3 + 0.3 * tip, 0], rSh: [-1.0 * tip, 0, -0.3] }); h.setMouth(0.2 + 0.5 * tip); h.surprise(tip);
      ss.updateMatrixWorld(true);
      l1.position.copy(big.getWorldPosition(V(0, 0, 0))).add(V(0, 0.95, 0.3)); l1.scale.setScalar(pop(t, 0.8, 1.1));
      l2.position.copy(smalls[1].getWorldPosition(V(0, 0, 0))).add(V(0, 0.6, 0.3)); l2.scale.setScalar(pop(t, 3.0, 3.3));
      sunAt(scene, V(0, 1, 0), 3.5, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 5.4));
      placeV(c, [lerp(-0.9, -0.3, k), lerp(1.6, 1.8, k), lerp(6.6, 6.0, k)], [-0.5, 1.25, 0], 1.7);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: 5.2, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 8: so what does it do with all that DNA? almost nothing ============
function shotShrug({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const hx = helix(3.2, 0.38, 3.2, 3); hx.position.set(0.7, 0.05, -0.3); scene.add(hx);
  const h = labCoat(); h.root.position.set(-0.35, 0, 0.4); h.root.rotation.y = 0.2; scene.add(h.root);
  const q = label('?', 0.4, 0.5, '#d8262a', '#ffffff'); scene.add(q);
  const lab = label('ALMOST NOTHING', 1.5, 0.3, '#ffffff', '#1a1a1a'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      hx.spin(t * 0.8);
      const s = smooth(range(t, 2.1, 2.5)) * (1 - 0.3 * smooth(range(t, 3.2, 3.6)));
      standPose(h, t, { lSh: [-0.2, 0, 0.3 + 1.1 * s], rSh: [-0.2, 0, -0.3 - 1.1 * s], lEl: [-1.4 * s, 0, 0], rEl: [-1.4 * s, 0, 0], neck: [0.05, -0.25 + 0.25 * s, 0.25 * s], chest: [0, 0, 0] });
      h.setMouth(0.25 + 0.35 * s); h.surprise(0.5 + 0.5 * s);
      q.position.set(-0.35, 2.15 + Math.sin(t * 3) * 0.03, 0.4); q.scale.setScalar(pop(t, 0.3, 0.6) * (1 - range(t, 2.0, 2.2)) + 0.001);
      lab.position.set(-0.35, 2.15, 0.4); lab.scale.setScalar(pop(t, 2.2, 2.5));
      sunAt(scene, V(0, 1.2, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.6));
      placeV(c, [lerp(0.2, -0.1, k), lerp(1.5, 1.45, k), lerp(4.6, 3.7, k)], [0.0, 1.45, 0], 1.6);
      q.lookAt(c.position); lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(-0.35, 1.4, 0.4)), aperture: 0.0012, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 9: only 1 letter in 2,000 is DNA it uses: a wall of 2,000 tiles ============
function shotWall({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const w = tileWall(50, 40, 0.1, [31, 17]); w.position.set(0, 0.0, -0.5); scene.add(w);
  const h = labCoat(); h.root.position.set(-1.6, 0, 0.6); h.root.rotation.y = 0.5; scene.add(h.root);
  const lab = label('1 IN 2,000', 0.9, 0.24, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const hp = w.hiPos.clone().add(w.position);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      w.glow.material.opacity = 0.5 + 0.4 * Math.sin(t * 5); w.glow.scale.setScalar(0.3 + 0.08 * Math.sin(t * 5));
      standPose(h, t, { rSh: [-1.5, 0.4, -0.6], rEl: [-0.1, 0, 0], neck: [-0.1, 0.5, 0] }); h.setMouth(0.4);
      lab.position.copy(hp).add(V(0, 0.28, 0.1)); lab.scale.setScalar(pop(t, 1.6, 1.95));
      sunAt(scene, V(0, 2, 0), 4, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.0));
      const look = V(0, 2.0, -0.5).lerp(hp, k);
      placeV(c, [lerp(-0.6, hp.x - 0.2, k), lerp(1.7, hp.y + 0.05, k), lerp(8.2, 1.9, k)], [look.x, look.y, look.z], 1.3);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(hp), aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 10: the rest is mostly junk, piled up over time ============
function shotJunk({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const jp = junkPile(300, 1.5, 1.2, 8); jp.position.set(0.3, 0, 0); scene.add(jp);
  const h = kid(); h.root.position.set(-1.6, 0, 0.9); h.root.rotation.y = 0.6; scene.add(h.root);
  const lab = label('"JUNK" DNA', 1.2, 0.28, '#ffffff', '#1a1a1a'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      jp.update(t + 0.3);
      standPose(h, t, { lSh: [-2.2, 0, 0.4], rSh: [-2.2, 0, -0.4], lEl: [-1.6, 0, 0], rEl: [-1.6, 0, 0], neck: [-0.2, 0.3, 0] }); h.setMouth(0.6); h.surprise(1);
      lab.position.set(0.3, 2.0, 0.2); lab.scale.setScalar(pop(t, 0.6, 0.9));
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.2));
      placeV(c, [lerp(-0.6, 0.6, k), lerp(1.6, 1.9, k), lerp(5.4, 5.0, k)], [-0.1, 0.95, 0], 1.6);
      lab.lookAt(c.position);
      return { dof: { focus: 5, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 11: and the record may not last (the medal wobbles) ============
function shotWobble({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const pd = podium(1.1); scene.add(pd);
  const ms = mistletoe(3.4, 4, { string: 0 }); ms.rotation.x = Math.PI; ms.position.copy(pd.tops[1]); scene.add(ms);
  const md = medal(0.15, '1'); scene.add(md);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      md.position.copy(pd.tops[1]).add(V(0, 0.75, 1.05)); md.rotation.z = Math.sin(t * 9) * 0.25 * range(t, 0.2, 0.6); md.rotation.y = Math.sin(t * 4) * 0.2;
      ms.rotation.z = Math.sin(t * 7) * 0.05 * range(t, 0.2, 0.6);
      sunAt(scene, V(0, 1.5, 0), 3, [-3, 6, 5], 30);
      const sh = shake(t, 0.006 * range(t, 0.2, 0.4), 3);
      const k = easeInOut(range(t, 0, 1.8));
      placeV(c, [lerp(0.5, 0.25, k) + (sh.x || 0), 1.7 + (sh.y || 0), lerp(3.9, 3.2, k)], [0, 1.5, 0.6], 1.6);
      return { dof: { focus: 2.3, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 12: a little fern may hold ~160 billion, but nobody has fully read it ============
function shotFern({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.2, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); ped.position.set(0.4, 0.6, 0); ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  const fr = fern(1.2, 6); fr.position.set(0.4, 1.2, 0); scene.add(fr);
  const gt = ghostTower(1.2, 16, 1.2); gt.position.set(0.4, 0, -1.4); scene.add(gt);
  const h = labCoat(); h.root.position.set(-0.7, 0, 0.6); h.root.rotation.y = 0.6; scene.add(h.root);
  const mg = magnifier(0.09); scene.add(mg);
  const l1 = label('≈ 160 BILLION?', 2.0, 0.46, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('NOT FULLY READ YET', 1.8, 0.32, '#ffffff', '#d8262a'); scene.add(l2);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = easeOut(range(t, 1.1, 2.6)); gt.scale.set(1, 0.001 + g, 1); gt.body.material.opacity = 0.4 + 0.1 * Math.sin(t * 4);
      standPose(h, t, { neck: [-0.15 - 0.5 * g, 0.3, 0] });
      ikArm(h, 'r', V(-0.2, 1.45, 0.5), V(-0.5, 0.6, 1), V(0, 0, 1)); h.root.updateMatrixWorld(true);
      const wp = h.j.rWr.getWorldPosition(V(0, 0, 0)); mg.position.copy(wp).add(V(0.03, 0.12, 0.02)); mg.rotation.set(0, -0.8, 0);
      h.setMouth(0.3 + 0.4 * g); h.surprise(g);
      l1.position.set(0.4, lerp(2.6, 4.0, g), -0.6); l1.scale.setScalar(pop(t, 1.3, 1.7));
      l2.position.set(0.4, lerp(2.2, 3.4, g), -0.5); l2.scale.setScalar(pop(t, 3.0, 3.35));
      sunAt(scene, V(0, 3, 0), 6, [-3, 6, 5], 40);
      const k = easeInOut(range(t, 0.6, 4.6));
      placeV(c, [lerp(-0.3, 0.3, k), lerp(1.6, 1.9, k), lerp(4.0, 7.6, k)], [0.0, lerp(1.45, 2.35, k), 0], 1.3);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0.4, 1, 0)), aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 13: so under the mistletoe this Christmas... + end title ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, 0x2a1a20, 0x3a2430, 0x4a3038, 0x2a1a20); hideGround(scene); lights(scene, 0.55, 0.5);
  const room = xmasRoom(); scene.add(room);
  const tree = xmasTree(2.3); tree.position.set(-2.6, 0, -0.3); scene.add(tree);
  const ms = mistletoe(2.2, 4, { string: 0.25 }); ms.position.set(0, 2.5, -0.85); scene.add(ms);
  const md = medal(0.09, '1'); md.position.set(0, 2.32, -0.62); scene.add(md);
  const cf = confetti(260, [5, 3.5, 3], 9); cf.position.set(0, 0.2, 0); scene.add(cf);
  const a = mia(), b = sam(); a.root.position.set(-0.4, 0, -0.2); a.root.rotation.y = 0.5; b.root.position.set(0.4, 0, -0.2); b.root.rotation.y = -0.5; scene.add(a.root, b.root);
  const lab = label('94 BILLION LETTERS', 1.9, 0.36, '#ffc83a', '#1a1a1a'); scene.add(lab);
  scene.userData.key.color.set(0xffe2c0); scene.environmentIntensity = 0.7;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cf.update((t % 7) + 0.3);
      room.lights.forEach((s, i) => { s.material.opacity = 0.45 + 0.35 * Math.sin(t * 3 + i * 1.7); });
      const up = smooth(range(t, 1.0, 1.6));
      standPose(a, t, { neck: [-0.45 * up, 0.15, 0], rSh: [-0.6, 0.3, -0.5], rEl: [-0.6, 0, 0] }); standPose(b, t, { neck: [-0.45 * up, -0.15, 0], lSh: [-0.6, -0.3, 0.5], lEl: [-0.6, 0, 0] });
      const ch = smooth(range(t, 4.0, 4.5)); if (ch > 0) { cheerPose(a, t, ch, 0); cheerPose(b, t, ch, 1.5); }
      a.setMouth(0.4 + 0.3 * ch); b.setMouth(0.4 + 0.3 * ch);
      ms.rotation.z = Math.sin(t * 1.8) * 0.05; md.rotation.y = Math.sin(t * 2) * 0.4;
      lab.position.set(0, 3.0, -0.55); lab.scale.setScalar(pop(t, 4.0, 4.4));
      sunAt(scene, V(0, 1.4, 0), 4, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 8.5));
      placeV(c, [lerp(0.3, -0.4, k), lerp(1.3, 1.6, k), lerp(3.6, 6.4, k)], [0, lerp(1.9, 2.0, k), -0.5], 1.4);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 1.6, -0.3)), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.6 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.02, build: shotHook },
  { start: 5.02, end: 9.47, build: shotHelix },
  { start: 9.47, end: 12.74, build: shotTower },
  { start: 12.74, end: 16.86, build: shotYou },
  { start: 16.86, end: 21.24, build: shotPodium },
  { start: 21.24, end: 25.95, build: shotTree },
  { start: 25.95, end: 31.38, build: shotSeesaw },
  { start: 31.38, end: 34.97, build: shotShrug },
  { start: 34.97, end: 39.60, build: shotWall },
  { start: 39.60, end: 42.80, build: shotJunk },
  { start: 42.80, end: 44.61, build: shotWobble },
  { start: 44.61, end: 49.48, build: shotFern },
  { start: 49.48, end: DURATION + 1, build: shotEnd },
];
