import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cloud, confetti, bundlePile, popcorn, cinema, grassWorld, house, scale as scaleProp, windStreaks, gumTree } from './props.js';
import { filmStrip, ribbon, frameCard, projector, platter, trophy, theatre, measure } from './filmprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-22: "Dune 3's IMAX Record and the 600-Pound Film Reel"
// Original cartoon characters and generic props only (no logos, no film imagery, no real people).
// 1 unit = 1 m, except the aerial "11 miles" shot.
// ======================================================================
export const CAPTIONS = [
  [0.13, 'Dune: Part Three'],
  [1.85, 'just broke'],
  [2.40, 'an IMAX record'],
  [3.57, '$31.4 million'],
  [5.85, 'on IMAX screens'],
  [7.07, 'in one weekend'],
  [8.23, 'The biggest'],
  [8.90, 'IMAX opening ever'],
  [10.00, 'in North America'],
  [11.52, 'And in 25'],
  [12.28, 'U.S. theaters'],
  [13.45, 'it isn\'t digital'],
  [14.70, 'at all'],
  [15.32, 'It plays from'],
  [16.55, 'real, giant film'],
  [18.19, 'Each IMAX frame'],
  [19.13, 'is about'],
  [19.70, '10 times bigger'],
  [20.62, 'than normal'],
  [21.30, 'movie film'],
  [22.26, 'So big'],
  [22.76, 'it runs sideways'],
  [23.75, 'through the projector'],
  [25.07, 'past a'],
  [25.60, '15,000 watt lamp'],
  [28.02, 'But the craziest'],
  [29.10, 'part is the reel'],
  [30.23, 'The film races by'],
  [31.70, 'at 5.5 feet'],
  [32.60, 'a second'],
  [33.45, 'Faster than you walk'],
  [34.88, 'So a long movie'],
  [35.95, 'needs miles of it'],
  [37.55, 'A 3-hour IMAX print'],
  [39.10, 'is about 11 miles long'],
  [40.57, 'and weighs'],
  [41.20, '600 pounds'],
  [42.37, 'on a platter'],
  [43.30, 'almost 6 feet wide'],
  [45.09, 'Miles of film'],
  [46.32, 'for one giant picture'],
  [48.25, 'That\'s how you break'],
  [49.30, 'an IMAX record', 50.35],
  [50.75, '11 MILES. 600 POUNDS.', 57.0],
];
export const DURATION = 57.0;
export const FADES = [[27.85, 27.98, 28.05, 28.2]];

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
// the projection booth: dim warm room
function booth(makeStage, shadowSize = 3) {
  const scene = makeStage({ shadowSize });
  sky(scene, 0x1c1626, 0x2a2034, 0x3a2c40, 0x1c1626); hideGround(scene); lights(scene, 0.45, 0.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x4a3a44, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ color: 0x5a4660, roughness: 0.9 })); wall.position.set(0, 4, -3); wall.receiveShadow = true; scene.add(wall);
  // small projection window glow on the wall
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: 0x9ad0ff, toneMapped: false })); win.position.set(3.2, 1.8, -2.98); scene.add(win);
  scene.userData.key.intensity = 2.0; scene.userData.key.color.set(0xffe2c0); scene.environmentIntensity = 0.6;
  return scene;
}

// ============ SHOT 1: hook. a cinema with a record marquee and a happy queue ============
function shotHook({ makeStage }) {
  const scene = makeStage({ shadowSize: 10 });
  sky(scene, ...DAY); hideGround(scene); pavement(scene);
  const cn = cinema('IMAX RECORD!'); scene.add(cn);
  const cf = confetti(260, [12, 6, 6], 4); cf.scale.setScalar(1); cf.position.set(0, 1.5, 2); scene.add(cf);
  const ppl = [kid(), mia(), sam(), pro(), mia()];
  ppl.forEach((h, i) => { h.root.position.set(-3.2 + i * 1.5, 0, 2.6 + (i % 2) * 0.5); h.root.rotation.y = 0.3 - i * 0.15; scene.add(h.root); });
  const r = rng(3); for (let i = 0; i < 5; i++) { const cl = cloud(3 + r() * 2, i + 2); cl.position.set(-40 + i * 20, 16 + r() * 6, -40 - r() * 20); scene.add(cl); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cf.update(t + 1.2);
      ppl.forEach((h, i) => { if (i % 2 === 0) cheerPose(h, t, smooth(range(t, 0.3 + i * 0.1, 0.9)), i); else standPose(h, t, { neck: [-0.25, 0, 0], rSh: [-1.0, 0, -0.2] }); h.setMouth(0.5); });
      sunAt(scene, V(0, 3, 1), 9, [-3, 6, 6], 60);
      const k = easeInOut(range(t, 0, 3.6));
      placeV(c, [lerp(-2.5, 1.2, k), lerp(1.2, 1.6, k), lerp(14, 11, k)], [0, lerp(2.4, 2.9, k), 0], 1.3);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 2: $31.4 million, a growing pile of (play) money and a stunned kid ============
function shotMoney({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const pile = bundlePile(9, 14, 70); pile.position.set(0.45, 0, 0); scene.add(pile);
  const h = kid(); h.root.position.set(-0.85, 0, 0.35); h.root.rotation.y = 0.5; scene.add(h.root);
  const pc = popcorn(1.2); scene.add(pc);
  const lab = label('$31.4 MILLION', 2.2, 0.5, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const lab2 = label('IN ONE WEEKEND', 1.7, 0.32, '#ffffff', '#1a1a1a'); scene.add(lab2);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      pile.setCount(pile.N * easeOut(range(t, 0, 2.4)));
      standPose(h, t, { lSh: [-0.7, 0, 0.25], lEl: [-1.3, 0, 0], neck: [-0.15, -0.3, 0], rSh: [-0.2, 0, -0.3] });
      h.setMouth(0.3 + 0.5 * smooth(range(t, 0.6, 1.2))); h.surprise(smooth(range(t, 0.6, 1.2)));
      h.root.updateMatrixWorld(true); const wp = h.j.lWr.getWorldPosition(V(0, 0, 0)); pc.position.copy(wp).add(V(0.0, -0.05, 0.03));
      // popcorn flies up when he gasps
      const jump = range(t, 1.0, 1.6); if (jump > 0) pc.position.y += Math.sin(jump * Math.PI) * 0.15;
      lab.position.set(0.75, 1.45, 0.4); lab.scale.setScalar(pop(t, 0.15, 0.5));
      lab2.position.set(0.45, 1.0, 0.45); lab2.scale.setScalar(pop(t, 2.3, 2.6));
      sunAt(scene, V(0, 0.6, 0), 2.5, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 4.7));
      placeV(c, [lerp(-0.4, 0.6, k), lerp(1.0, 1.2, k), lerp(4.6, 4.0, k)], [lerp(0, 0.1, k), 0.95, 0], 1.3);
      lab.lookAt(c.position); lab2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0, 0.8, 0.2)), aperture: 0.0015, maxblur: 0.006 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 3: the biggest IMAX opening ever: a giant trophy ============
function shotTrophy({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const tr = trophy(1.5); tr.position.set(0, 0.75, 0); scene.add(tr);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.64, 1.5), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.6 })); ped.position.y = 0.32; ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  const plaque = label('BIGGEST IMAX OPENING EVER', 2.0, 0.28, '#1a1a1a', '#ffc83a'); plaque.position.set(0, 2.38, 0.3); scene.add(plaque); plaque.traverse(o => { if (o.isMesh) { o.material.depthTest = false; o.renderOrder = 20; } });
  const sp = []; for (let i = 0; i < 6; i++) { const g = glowSprite(0xfff2b0, 0.5); scene.add(g); sp.push(g); }
  const a = mia(), b = sam(); a.root.position.set(-1.35, 0, 0.5); a.root.rotation.y = 0.6; b.root.position.set(1.35, 0, 0.5); b.root.rotation.y = -0.6; scene.add(a.root, b.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cheerPose(a, t, smooth(range(t, 0.2, 0.7)), 0); cheerPose(b, t, smooth(range(t, 0.4, 0.9)), 2); a.setMouth(0.6); b.setMouth(0.6);
      tr.rotation.y = t * 0.4; plaque.scale.setScalar(pop(t, 0.5, 0.85));
      sp.forEach((g, i) => { const ang = t * 1.5 + i; g.position.set(Math.cos(ang) * 0.55, 1.3 + (i % 3) * 0.45, Math.sin(ang) * 0.55); g.material.opacity = 0.5 + 0.5 * Math.sin(t * 6 + i * 2); });
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.3));
      placeV(c, [lerp(0.8, -0.4, k), lerp(0.7, 1.4, k), lerp(4.6, 5.3, k)], [0, lerp(1.25, 1.15, k), 0], 1.4); plaque.lookAt(c.position);
      return { dof: { focus: 4.5, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 4: 25 U.S. theaters show it on real 70 mm film ============
function shot25({ makeStage }) {
  const scene = makeStage({ shadowSize: 40 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(grassWorld(400, 4));
  const cols = [0x7a3fa0, 0xd8604a, 0x2f7fd0, 0x2f9a5a, 0xe0a020];
  const glows = [];
  for (let i = 0; i < 25; i++) {
    const x = (i % 5 - 2) * 11, z = (Math.floor(i / 5) - 2) * 11;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const b = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: 0.7 })); b.position.y = 1.5; b.castShadow = b.receiveShadow = true; g.add(b);
    const mq = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false })); mq.position.set(0, 2.2, 2.2); g.add(mq);
    const gl = glowSprite(0xffe08a, 4); gl.position.set(0, 4.5, 0); g.add(gl); glows.push(gl);
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.95 })); lot.rotation.x = -Math.PI / 2; lot.position.y = 0.02; lot.receiveShadow = true; g.add(lot);
    scene.add(g);
  }
  const lab = label('25 THEATERS', 30, 6.5, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const lab2 = label('REAL FILM. NOT DIGITAL.', 36, 5.5, '#ffffff', '#d8262a'); scene.add(lab2);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      glows.forEach((g, i) => { const on = range(t, 0.1 + i * 0.05, 0.3 + i * 0.05); g.material.opacity = on * (0.75 + 0.25 * Math.sin(t * 4 + i)); g.scale.setScalar(0.1 + 4 * on); });
      sunAt(scene, V(0, 0, 0), 40, [-3, 6, 5], 200);
      const k = easeInOut(range(t, 0, 3.8));
      placeV(c, [lerp(-30, 10, k), lerp(55, 42, k), lerp(70, 62, k)], [0, 0, 4], 1.3);
      lab.position.set(0, 22, 4); lab.scale.setScalar(pop(t, 0.6, 1.0)); lab.lookAt(c.position);
      lab2.position.set(0, 13, 10); lab2.scale.setScalar(pop(t, 1.95, 2.3)); lab2.lookAt(c.position);
      return { dof: { focus: 60, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 5: real, giant film: two people hold up a long glowing strip ============
function shotStrip({ makeStage }) {
  const scene = booth(makeStage, 3);
  const st = filmStrip(2.6, 0.42, 0.9); st.position.set(0, 1.55, 0.25); scene.add(st);
  const back = glowSprite(0xfff0c8, 4.5); back.position.set(0, 1.6, -1.2); scene.add(back);
  const a = pro(), b = kid(); a.root.position.set(-1.6, 0, 0.1); a.root.rotation.y = 0.5; b.root.position.set(1.6, 0, 0.1); b.root.rotation.y = -0.5; scene.add(a.root, b.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      st.scroll(t * 0.25);
      standPose(a, t, { neck: [0, 0.4, 0] }); standPose(b, t, { neck: [-0.1, -0.4, 0] });
      ikArm(a, 'l', V(-1.3, 1.62, 0.25), V(-1.0, 0.6, 1), V(0, 0, 1)); ikArm(a, 'r', V(-1.3, 1.45, 0.25), V(-1.0, 0.6, 1), V(0, 0, 1));
      ikArm(b, 'r', V(1.3, 1.62, 0.25), V(1.0, 0.6, 1), V(0, 0, 1)); ikArm(b, 'l', V(1.3, 1.45, 0.25), V(1.0, 0.6, 1), V(0, 0, 1));
      a.setMouth(0.25); b.setMouth(0.5); b.surprise(0.7);
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.9));
      placeV(c, [lerp(0.3, 0.1, k), lerp(1.5, 1.6, k), lerp(5.4, 3.2, k)], [0, 1.4, 0], 1.6);
      return { dof: { focus: c.position.distanceTo(V(0, 1.55, 0.25)), aperture: 0.002, maxblur: 0.008 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 6: each IMAX frame is about 10x a normal frame ============
function shot10x({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  // 35 mm frame ~22 x 16 mm, IMAX 15/70 frame ~70 x 52 mm, both shown 12x life size (area ratio ~10)
  const s35 = frameCard(0.264, 0.192, 0); const sI = frameCard(0.84, 0.63, 2);
  const stand = (x, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 8), new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.5, roughness: 0.4 })); m.position.set(x, h / 2, -0.05); m.castShadow = true; scene.add(m); };
  s35.position.set(-0.8, 1.2, 0); sI.position.set(0.75, 1.25, 0); scene.add(s35, sI); stand(-0.8, 1.05); stand(0.75, 0.75);
  const l1 = label('NORMAL', 0.5, 0.13, '#ffffff', '#1a1a1a'); l1.position.set(-0.8, 1.53, 0.01); scene.add(l1);
  const l2 = label('IMAX', 0.55, 0.15, '#ffc83a', '#1a1a1a'); l2.position.set(0.75, 1.98, 0.01); scene.add(l2);
  const x10 = label('10×', 0.5, 0.28, '#d8262a', '#ffffff'); scene.add(x10);
  const h = sam(); h.root.position.set(-0.05, 0, 0.45); scene.add(h.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = easeInOut(range(t, 0.4, 1.8)); sI.scale.setScalar(lerp(0.31, 1, g)); l2.position.y = lerp(1.42, 1.98, g);
      x10.position.set(-0.05, 2.25, 0.2); x10.scale.setScalar(pop(t, 1.6, 1.95));
      standPose(h, t, { rSh: [-1.2, 0.3, -0.5], rEl: [-0.3, 0, 0], neck: [-0.1, -0.5 + 0.9 * g, 0] });
      h.setMouth(0.2 + 0.4 * g); h.surprise(g);
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 4.1));
      placeV(c, [lerp(-0.4, 0.2, k), 1.4, lerp(4.1, 3.6, k)], [0, 1.4, 0], 1.5);
      x10.lookAt(c.position);
      return { dof: { focus: 3.4, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// a projector with film running sideways through it (shared by shots 7 and 8)
function projScene(makeStage) {
  const scene = booth(makeStage, 3);
  const p = projector(); scene.add(p);
  const st = filmStrip(7, 0.18, 0.75); st.position.set(0, p.gateY, p.gateZ); scene.add(st);
  const beamGlow = glowSprite(0xfff2c0, 0.6); beamGlow.position.set(0.15, 1.45, 0.86); scene.add(beamGlow);
  const h = pro(); h.root.position.set(-1.35, 0, 0.9); h.root.rotation.y = 0.9; scene.add(h.root);
  return { scene, p, st, h, beamGlow };
}
// ============ SHOT 7: it runs sideways through the projector ============
function shotSideways({ makeStage }) {
  const { scene, p, st, h } = projScene(makeStage);
  const arrow = label('→  →  →', 0.9, 0.18, '#ffc83a', '#1a1a1a'); arrow.position.set(0, 1.78, 0.5); scene.add(arrow);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      st.scroll(t * 2.2);
      standPose(h, t, { rSh: [-1.3, -0.2, -0.3], rEl: [-0.2, 0, 0], neck: [0.1, -0.5, 0] }); h.setMouth(0.3);
      arrow.scale.setScalar(pop(t, 0.5, 0.8));
      sunAt(scene, V(0, 1.2, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.8));
      placeV(c, [lerp(1.6, 0.9, k), lerp(1.7, 1.6, k), lerp(4.2, 3.1, k)], [-0.15, 1.35, 0.3], 1.4);
      return { dof: { focus: c.position.distanceTo(V(0, 1.45, 0.47)), aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
    },
  };
}
// ============ SHOT 8: past a 15,000 watt lamp ============
function shotLamp({ makeStage }) {
  const { scene, p, st, h } = projScene(makeStage);
  const blaze = glowSprite(0xffffff, 0.1); blaze.position.set(0.36, 1.5, -0.85); scene.add(blaze);
  const blaze2 = glowSprite(0xfff0b0, 0.1); blaze2.position.set(0.4, 1.5, -0.85); scene.add(blaze2);
  const lab = label('15,000 W', 0.75, 0.24, '#ffc83a', '#1a1a1a'); scene.add(lab);
  h.root.position.set(1.4, 0, -0.3); h.root.rotation.y = -1.3;
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2, metalness: 0.4 }));
  goggles.position.set(0, 0.035, 0.125); h.j.head.add(goggles);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      st.scroll(t * 2.2);
      const on = easeOut(range(t, 0.25, 0.7));
      blaze.scale.setScalar(0.1 + 1.6 * on + 0.08 * Math.sin(t * 30)); blaze2.scale.setScalar(0.1 + 3.2 * on);
      blaze2.material.opacity = 0.7;
      standPose(h, t, { lSh: [-1.6, 0, 0.5], lEl: [-1.4, 0, 0], chest: [-0.25 * on, 0, 0], neck: [-0.2 * on, 0, 0] }); h.setMouth(0.6 * on); h.surprise(on);
      lab.position.set(0.55, 2.15, -0.6); lab.scale.setScalar(pop(t, 0.6, 0.9));
      sunAt(scene, V(0, 1.2, 0), 3, [3, 5, -2], 30);
      const sh = shake(t, 0.01 * range(t, 0.25, 0.5) * (1 - range(t, 0.8, 1.2)), 3);
      placeV(c, [2.6 + (sh.x || 0), 1.65 + (sh.y || 0), 1.6], [0.25, 1.55, -0.6], 1.4);
      lab.lookAt(c.position);
      return { dof: { focus: 2.6, aperture: 0, maxblur: 0 }, bloom: 0.5 + 0.9 * on, exposure: 1.0 + 0.15 * on };
    },
  };
}

// ============ SHOT 9: But the craziest part is the reel: a tower of platters ============
function shotReel({ makeStage }) {
  const scene = booth(makeStage, 3);
  const tower = new THREE.Group(); scene.add(tower);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 14), new THREE.MeshStandardMaterial({ color: 0x2a2e34, metalness: 0.5, roughness: 0.4 })); post.position.y = 1.15; post.castShadow = true; tower.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 24), post.material); base.position.y = 0.025; tower.add(base);
  const plats = [0.45, 1.15, 1.85].map((y, i) => { const p = platter(0.86, { stand: false, packH: i === 1 ? 0.12 : 0.07 }); p.position.y = y; tower.add(p); return p; });
  const h = kid(); h.root.position.set(1.35, 0, 0.6); h.root.rotation.y = -0.8; scene.add(h.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      plats.forEach((p, i) => { p.rotation.y = -t * (i === 1 ? 1.2 : 0.2); });
      standPose(h, t, { neck: [-0.35, 0, 0], lSh: [-0.4, 0, 0.3] }); h.setMouth(0.6); h.surprise(1);
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 4], 30);
      const k = easeInOut(range(t, 0, 2.2));
      placeV(c, [lerp(-1.6, -0.8, k), lerp(0.35, 0.55, k), lerp(4.2, 3.0, k)], [0.2, lerp(1.0, 1.25, k), 0], 1.5);
      return { dof: { focus: 3.2, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 10: the film races by at 5.5 ft a second, faster than you walk ============
function shotRace({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene, 0xd6e6f4);
  const st = filmStrip(40, 0.5, 0.7); st.position.set(0, 1.25, -0.6); scene.add(st);
  for (let i = -10; i <= 10; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.6, roughness: 0.3 })); p.position.set(i * 2, 0.5, -0.6); p.castShadow = true; scene.add(p); }
  const ws = windStreaks(30, [16, 1.2, 0.6], V(-1, 0, 0), { speed: 10, len: 1.4, opacity: 0.6 }); ws.position.set(0, 0.7, -0.2); scene.add(ws);
  const h = mia(); scene.add(h.root);
  const lab = label('5.5 FT / SECOND', 1.3, 0.28, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = cam(34);
  const WALK = 1.0; // m/s for the walker (~3.3 ft/s); film 1.68 m/s (5.5 ft/s)
  return {
    scene, camera: c,
    update(t) {
      const x = -1 + WALK * t; h.root.position.set(x, 0, 0.1); h.root.rotation.y = Math.PI / 2;
      walkPose(h, t, 6.5); h.setMouth(0.3 + 0.3 * range(t, 2.5, 3.2)); h.surprise(range(t, 2.5, 3.2));
      st.scroll(-1.68 * t / 0.5); // frames moved = distance / frame length (0.5 m per frame)
      ws.position.x = x; ws.update(t);
      lab.position.set(x + 0.6, 1.8, -0.55); lab.scale.setScalar(pop(t, 0.8, 1.1));
      sunAt(scene, V(x, 1, 0), 4, [-3, 6, 5], 30);
      placeV(c, [x + 0.9, 1.25, 3.4], [x + 0.25, 1.05, -0.2], 1.5);
      lab.lookAt(c.position);
      return { dof: { focus: 3.3, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.35 };
    },
  };
}

// ---------- the landscape with film running out of a cinema (shots 11-12) ----------
function filmWorld(makeStage, shadowSize, rw = 1.6) {
  const scene = makeStage({ shadowSize });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(grassWorld(1500, 6));
  const cn = cinema('NOW SHOWING'); scene.add(cn);
  const r = rng(12); const pts = [V(0, 0, 0.8), V(0, 0, 8), V(6, 0, 24), V(-10, 0, 50), V(14, 0, 90), V(-20, 0, 140), V(30, 0, 210), V(-15, 0, 300), V(40, 0, 420), V(0, 0, 560), V(60, 0, 720), V(10, 0, 900)];
  const rb = ribbon(pts, rw, { glow: 0.55, samples: 1600 }); scene.add(rb);
  for (let i = 0; i < 60; i++) { const ang = r() * 6.28, d = 20 + r() * 600; const hx = Math.cos(ang) * d, hz = Math.abs(Math.sin(ang) * d) + 10; const hs = house(4, 4, 3, [0xd8604a, 0x2f7fd0, 0xe0a020, 0xffffff][i % 4], i); hs.position.set(hx + (hx > 0 ? 12 : -12), 0, hz); hs.rotation.y = r() * 3; scene.add(hs); }
  for (let i = 0; i < 70; i++) { const tr = gumTree(6 + r() * 4, i); tr.position.set((r() - 0.5) * 500, 0, r() * 700); if (Math.abs(tr.position.x) > 12) scene.add(tr); }
  for (let i = 0; i < 8; i++) { const cl = cloud(8 + r() * 6, i + 3); cl.position.set(-300 + i * 90, 70 + r() * 40, 500 + r() * 300); scene.add(cl); }
  return { scene, rb };
}
// ============ SHOT 11: so a long movie needs miles of it ============
function shotMiles({ makeStage }) {
  const { scene, rb } = filmWorld(makeStage, 30);
  const h = pro(); h.root.position.set(2.2, 0, 4); h.root.rotation.y = 0.4; scene.add(h.root);
  const c = bigCam(38);
  return {
    scene, camera: c,
    update(t) {
      rb.scroll(t * 2);
      standPose(h, t, { neck: [-0.1, 0.3, 0], rSh: [-1.4, 0.4, -0.3] }); h.setMouth(0.4);
      sunAt(scene, V(0, 0, 10), 30, [-3, 6, 5], 150);
      const k = easeInOut(range(t, 0, 2.7));
      placeV(c, [lerp(3.5, 9, k), lerp(2.0, 16, k), lerp(1.6, 1.0, k)], [lerp(0, -1, k), lerp(1.0, 0, k), lerp(14, 60, k)], 1.3);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}
// ============ SHOT 12: a 3-hour IMAX print is about 11 miles long ============
function shot11({ makeStage }) {
  const { scene, rb } = filmWorld(makeStage, 200, 7);
  const lab = label('≈ 11 MILES', 260, 65, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const lab2 = label('(17.7 KM)', 150, 36, '#ffffff', '#1a1a1a'); scene.add(lab2);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      rb.scroll(t * 2);
      sunAt(scene, V(0, 0, 300), 400, [-3, 6, 5], 1500);
      const k = easeInOut(range(t, 0, 3.0));
      placeV(c, [lerp(-60, -120, k), lerp(70, 240, k), lerp(-40, -110, k)], [lerp(5, 10, k), 0, lerp(180, 360, k)], 1.2);
      lab.position.set(0, 110, 380); lab.scale.setScalar(pop(t, 1.4, 1.8)); lab.lookAt(c.position);
      lab2.position.set(0, 50, 385); lab2.scale.setScalar(pop(t, 1.8, 2.1)); lab2.lookAt(c.position);
      return { dof: { focus: 200, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 13: and weighs 600 pounds ============
function shot600({ makeStage }) {
  const scene = booth(makeStage, 3);
  const sc = scaleProp('big'); sc.position.set(0, 0, 0); scene.add(sc);
  const pl = platter(0.86, { stand: false, packH: 0.12 }); pl.position.set(0, sc.top, 0.1); scene.add(pl);
  const a = pro(), b = kid(); a.root.position.set(-1.45, 0, 0.5); a.root.rotation.y = 0.7; b.root.position.set(1.4, 0, 0.6); b.root.rotation.y = -0.7; scene.add(a.root, b.root);
  const lab = label('600 POUNDS', 1.3, 0.3, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const lab2 = label('≈ 272 KG', 0.9, 0.24, '#ffffff', '#1a1a1a'); scene.add(lab2);
  const c = cam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const v = Math.round(600 * easeOut(range(t, 0.1, 1.1)));
      if (v !== last) { sc.display.tex.redraw(`${v} LB`); last = v; }
      const drop = 1 - easeIn(range(t, 0, 0.12)); pl.position.y = sc.top + 0.4 * drop;
      standPose(a, t, { lSh: [-0.9, 0, 0.6], rSh: [-0.9, 0, -0.6], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], neck: [0.2, 0.4, 0] }); a.setMouth(0.5); a.surprise(0.8);
      standPose(b, t, { lSh: [-2.4, 0, 0.5], rSh: [-2.4, 0, -0.5], lEl: [-1.8, 0, 0], rEl: [-1.8, 0, 0], neck: [0.2, -0.4, 0] }); b.setMouth(0.8); b.surprise(1);
      lab.position.set(0, 2.3, 0); lab.scale.setScalar(pop(t, 0.6, 0.9)); lab2.position.set(0, 1.98, 0.02); lab2.scale.setScalar(pop(t, 0.9, 1.15));
      sunAt(scene, V(0, 0.8, 0), 3, [-2, 6, 5], 30);
      const sh = shake(t, 0.012 * range(t, 0.1, 0.15) * (1 - range(t, 0.2, 0.5)), 5);
      const k = easeInOut(range(t, 0, 1.8));
      placeV(c, [lerp(0.4, 0.2, k) + (sh.x || 0), 1.5 + (sh.y || 0), lerp(4.9, 4.5, k)], [0, 1.3, 0], 1.5);
      lab.lookAt(c.position); lab2.lookAt(c.position);
      return { dof: { focus: 4.3, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 14: on a platter almost 6 feet wide (stood on edge beside a person) ============
function shot6ft({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const pl = platter(0.86, { stand: false, packH: 0.1 }); pl.rotation.x = Math.PI / 2; pl.position.set(0.55, 0.88, 0); scene.add(pl);
  const h = pro(); h.root.position.set(-0.75, 0, 0.1); h.root.rotation.y = 0.35; scene.add(h.root);
  const m = measure(1.73); m.position.set(0.55, 1.95, 0.1); scene.add(m);
  const lab = label('68 INCHES ≈ 6 FT', 1.3, 0.24, '#ffc83a', '#1a1a1a'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      pl.rotation.z = 0; pl.children.forEach(() => {}); pl.pack.rotation.y = t * 0.6;
      standPose(h, t, { rSh: [-1.5, 0.2, -0.7], rEl: [-0.1, 0, 0], neck: [0, -0.4, 0] }); h.setMouth(0.4);
      m.scale.x = 0.001 + easeOut(range(t, 0.2, 0.9));
      lab.position.set(0.55, 2.22, 0.12); lab.scale.setScalar(pop(t, 0.8, 1.1));
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.7));
      placeV(c, [lerp(0.6, -0.2, k), lerp(1.3, 1.4, k), lerp(4.9, 5.2, k)], [0.05, 1.15, 0], 1.6);
      lab.lookAt(c.position);
      return { dof: { focus: 5, aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 15: miles of film, for one giant picture (inside the theatre) ============
function shotTheatre({ makeStage }) {
  const scene = makeStage({ shadowSize: 20 });
  sky(scene, 0x120a18, 0x120a18, 0x120a18, 0x120a18); hideGround(scene); lights(scene, 0.35, 0.3);
  const th = theatre(); scene.add(th);
  const bm = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
  bm.geometry.translate(0, -0.5, 0); scene.add(bm);
  const apex = V(0, 11.5, 28.5), tgt = V(0, 8.3, -0.3); const d = tgt.clone().sub(apex); bm.position.copy(apex); bm.scale.set(11, d.length(), 8); bm.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
  const pg = glowSprite(0xfff2c8, 2.5); pg.position.copy(apex); scene.add(pg);
  scene.userData.key.intensity = 0.6; scene.environmentIntensity = 0.3;
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      bm.material.opacity = 0.07 + 0.015 * Math.sin(t * 9);
      sunAt(scene, V(0, 4, 12), 20, [0, 3, 6], 80);
      const k = easeInOut(range(t, 0, 3.2));
      placeV(c, [lerp(1.5, 0.5, k), lerp(5.2, 4.2, k), lerp(27, 20, k)], [0, lerp(7.0, 7.8, k), 0], 1.2);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 16: that's how you break an IMAX record (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 12 });
  skyMix(scene, DAY, DUSK, 0.85); hideGround(scene); pavement(scene, 200, 0x8a8278);
  const cn = cinema('IMAX RECORD!'); scene.add(cn);
  const rb = ribbon([V(-30, 0, 9), V(-12, 0, 7), V(0, 0, 6.2), V(12, 0, 7), V(30, 0, 9)], 1.2, { glow: 0.9 }); scene.add(rb);
  const cf = confetti(300, [14, 7, 7], 8); cf.position.set(0, 1.5, 3); scene.add(cf);
  const ppl = [kid(), mia(), sam(), pro()]; ppl.forEach((h, i) => { h.root.position.set(-2.4 + i * 1.6, 0, 3.4); h.root.rotation.y = 0.15 - i * 0.1; scene.add(h.root); });
  const fw = []; for (let i = 0; i < 5; i++) { const g = glowSprite([0xff6a6a, 0xffd34a, 0x7de0ff, 0x7dff9a, 0xff9ad0][i], 3); scene.add(g); fw.push(g); }
  scene.userData.key.intensity = 1.6;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cf.update((t % 6) + 0.5); rb.scroll(t * 1.5);
      ppl.forEach((h, i) => { cheerPose(h, t, 1, i * 1.3); h.setMouth(0.6); });
      fw.forEach((g, i) => { const ph = (t * 0.7 + i * 0.37) % 1; g.position.set(-8 + i * 4, 9 + ph * 4, -6); g.scale.setScalar(1 + ph * 5); g.material.opacity = (1 - ph) * 0.9; });
      sunAt(scene, V(0, 3, 2), 12, [-5, 3, 6], 60);
      const k = easeInOut(range(t, 0, 8.7));
      placeV(c, [lerp(0.5, -1, k), lerp(1.4, 2.6, k), lerp(11, 19, k)], [0, lerp(2.4, 3.2, k), 0], 1.5);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.57, build: shotHook },
  { start: 3.57, end: 8.23, build: shotMoney },
  { start: 8.23, end: 11.52, build: shotTrophy },
  { start: 11.52, end: 15.32, build: shot25 },
  { start: 15.32, end: 18.19, build: shotStrip },
  { start: 18.19, end: 22.26, build: shot10x },
  { start: 22.26, end: 25.07, build: shotSideways },
  { start: 25.07, end: 28.02, build: shotLamp },
  { start: 28.02, end: 30.23, build: shotReel },
  { start: 30.23, end: 34.88, build: shotRace },
  { start: 34.88, end: 37.55, build: shotMiles },
  { start: 37.55, end: 40.57, build: shot11 },
  { start: 40.57, end: 42.37, build: shot600 },
  { start: 42.37, end: 45.09, build: shot6ft },
  { start: 45.09, end: 48.25, build: shotTheatre },
  { start: 48.25, end: DURATION + 1, build: shotEnd },
];
