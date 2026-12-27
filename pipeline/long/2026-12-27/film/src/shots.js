import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cloud, globe, starField, sunBall, grassWorld, puffs, confetti } from './props.js';
import { flame } from './rocketprops.js';
import { telescope, mirror, rocket2, tennisCourt, racket, xmasTree, present, galaxy, moonBall, dashLine, goldMat } from './webbprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-27: "Webb Telescope Was Too Big for Its Rocket, So It Folded"
// Webb's 5th launch anniversary (25 Dec 2021 -> 25 Dec 2026).
// Original cartoon characters and generic props only (no logos, no real people, no agency marks).
// 1 unit = 1 m (space map shot: 1 unit = 100,000 km).
// ======================================================================
export const CAPTIONS = [
  [0.00, '5 years ago'],
  [1.20, 'on Christmas Day'],
  [2.83, 'a telescope too'],
  [3.96, 'big for its'],
  [4.82, 'rocket blasted off'],
  [6.22, 'The James Webb'],
  [7.58, 'Space Telescope'],
  [9.11, 'Its golden mirror'],
  [10.68, 'is 6.5 metres'],
  [11.92, 'wide'],
  [12.50, 'But the rocket'],
  [13.35, 'was narrower'],
  [14.14, 'So engineers folded'],
  [15.57, 'it'],
  [15.92, 'like origami'],
  [16.94, '18 mirror pieces'],
  [18.05, 'tucked in like'],
  [19.04, 'wings'],
  [19.54, 'and a sunshield'],
  [20.43, 'the size of a tennis'],
  [21.58, 'court'],
  [21.95, 'squeezed into a tiny'],
  [23.54, 'bundle'],
  [24.19, '1.5 million km'],
  [25.92, 'away'],
  [26.67, '4 times farther'],
  [27.67, 'than the Moon'],
  [28.62, 'it had to unfold'],
  [29.93, 'itself'],
  [30.58, '344 things could'],
  [32.11, 'go wrong'],
  [33.05, 'with no backup'],
  [34.40, 'Over two weeks'],
  [35.38, 'the shield spread'],
  [36.47, 'out'],
  [36.81, 'the mirror wings'],
  [37.69, 'swung open'],
  [38.32, 'and everything worked'],
  [40.08, 'Behind the shield'],
  [42.05, 'below -220°C'],
  [43.53, 'cold enough to see'],
  [44.82, 'the first galaxies'],
  [46.18, 'And its launch'],
  [46.97, 'was so precise'],
  [47.80, 'it saved fuel'],
  [48.76, 'for about 20'],
  [49.65, 'years'],
  [50.16, 'Too big for its'],
  [50.97, 'rocket'],
  [51.40, 'so it opened'],
  [52.26, 'in space', 53.3],
  [53.6, 'FOLDED. LAUNCHED. OPENED.', 58.0],
];
export const DURATION = 58.0;
export const FADES = [[12.30, 12.45, 12.50, 12.68]];

// ---------- helpers ----------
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
function pointPose(h, t, side = 'r', extra = {}) {
  const p = side === 'r' ? { rSh: [-1.5, 0, -0.35], rEl: [-0.1, 0, 0] } : { lSh: [-1.5, 0, 0.35], lEl: [-0.1, 0, 0] };
  standPose(h, t, { ...p, ...extra });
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
function calendar(top, big, foot, col = '#d8262a') {
  return card(1.4, 1.6, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(0, 0, W, H * 0.26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.15}px Cap, sans-serif`; g.fillText(top, W / 2, H * 0.19); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.4}px Cap, sans-serif`; g.fillText(big, W / 2, H * 0.66); fitText(g, foot, W * 0.9, H * 0.1); g.fillStyle = col; g.fillText(foot, W / 2, H * 0.89); }, { frame: '#333333', px: 768, emissive: true });
}
function sky(scene, top, mid, hor, floor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }
const DAY = [0x2b78d6, 0x5b9fea, 0xbfe0fa, 0xcfe6fa];
function hideGround(scene) { scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); }
function lights(scene, hemi, rim) { scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = hemi; if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = rim; }); }
function spaceStage(makeStage, { stars = 1300 } = {}) {
  const scene = makeStage({ shadowSize: 12 });
  sky(scene, 0x02061a, 0x061030, 0x0a1636, 0x02061a); hideGround(scene); lights(scene, 0.35, 0.5);
  scene.userData.sky.add(starField(stars, 70, 3));
  scene.userData.key.intensity = 3.0; scene.environmentIntensity = 0.55;
  return scene;
}
function studio(makeStage, size = 6) {
  const scene = makeStage({ shadowSize: size });
  return scene;
}
function popIn(o, t, a, b = a + 0.3, s = 1) { o.scale.setScalar(0.001 + s * easeOut(range(t, a, b))); }

// ---------- our own characters ----------
function kid() { return makeHuman('plain', { cloth: 0xffc83a, hair: 0x15100c, beard: false, shoes: true, skin: 0x9a6648 }); }
function mia() { return makeHuman('plain', { cloth: 0xd8262a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function eng() { return makeHuman('plain', { cloth: 0xf2f2f2, hair: 0x8a8a8a, beard: 0x9a9a9a, shoes: true, collar: 0x2f6bd0, skin: 0xe8b090 }); }
function eng2() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x1a1210, beard: false, shoes: true, longHair: true, skin: 0x8a5a3c }); }

// ============ SHOT 1: five years ago, on Christmas Day ============
function shotHook({ makeStage }) {
  const scene = studio(makeStage, 4);
  const tree = xmasTree(2.3); tree.position.set(-1.3, 0, -0.6); scene.add(tree);
  const cols = [[0xd8262a, 0xffd34a], [0x2f7fd0, 0xffffff], [0x3aa860, 0xd8262a], [0xffc83a, 0x2f7fd0]];
  cols.forEach(([a, b], i) => { const p = present(0.34 + (i % 2) * 0.1, a, b); p.position.set(-1.9 + i * 0.42, 0, 0.0 + (i % 2) * 0.3); p.rotation.y = i; scene.add(p); });
  const k1 = kid(); k1.root.position.set(0.55, 0, 0.6); k1.root.scale.setScalar(0.8); scene.add(k1.root);
  const m1 = mia(); m1.root.position.set(1.35, 0, 0.2); scene.add(m1.root);
  const cal = calendar('DECEMBER', '25', '2021', '#d8262a'); scene.add(cal);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 4, [-3, 6, 5]);
      k1.root.rotation.y = -0.5; m1.root.rotation.y = -0.4;
      cheerPose(k1, t, 0.6 + 0.4 * Math.sin(t * 2), 0);
      pointPose(m1, t, 'r', { neck: [-0.2, 0, 0] });
      cal.position.set(0.9, 2.05, -0.4); popIn(cal, t, 0.25, 0.6, 0.9);
      const k = easeInOut(range(t, 0, 2.9));
      placeV(c, [lerp(1.0, 0.4, k), lerp(1.5, 1.4, k), lerp(6.4, 5.4, k)], [lerp(0.1, -0.1, k), 1.2, 0], 1.3);
      cal.lookAt(c.position);
      return { dof: { focus: 5.5, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 2: a telescope too big for its rocket blasted off ============
function shotLaunch({ makeStage }) {
  const scene = makeStage({ shadowSize: 40 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(grassWorld(500, 4));
  const pad = new THREE.Mesh(new THREE.BoxGeometry(26, 2, 20), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.8 })); pad.position.y = 1; pad.receiveShadow = true; scene.add(pad);
  const r = rocket2(); scene.add(r);
  const fl = [flame(26, 2.6), flame(30, 1.9), flame(30, 1.9)];
  fl.forEach(f => r.add(f)); fl[1].position.x = -4.3; fl[2].position.x = 4.3; fl[0].position.y = -0.6; fl[1].position.y = -0.4; fl[2].position.y = -0.4;
  const smoke = puffs(46, { color: 0xf2f0ea, speed: 22, up: 0.25, size: 5, grow: 2.2, life: 3.2, seed: 6, opacity: 0.95 }); smoke.position.y = 2; scene.add(smoke);
  const rr = rng(4); for (let i = 0; i < 6; i++) { const cl = cloud(8 + rr() * 6, i + 2); cl.position.set(-200 + i * 80 + rr() * 30, 90 + rr() * 40, -260 - rr() * 80); scene.add(cl); }
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const tl = Math.max(0, t - 0.35);
      const y = 2 + 7 * tl * tl;
      r.position.set(0, y, 0);
      fl.forEach((f, i) => f.set(easeOut(range(t, 0.05, 0.45)), t + i));
      smoke.update(t - 0.1);
      sunAt(scene, V(0, y * 0.5 + 15, 0), 45, [-4, 6, 5], 400);
      const k = easeInOut(range(t, 0, 3.4));
      placeV(c, [lerp(38, 30, k), lerp(6, 8, k), lerp(95, 84, k)], [0, lerp(26, y + 22, k), 0], 1.4);
      return { dof: { focus: 90, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 3: the James Webb Space Telescope (reveal in space) ============
function shotReveal({ makeStage }) {
  const scene = spaceStage(makeStage);
  const tel = telescope(); scene.add(tel);
  const sun = sunBall(6); sun.position.set(-160, -60, 40); scene.add(sun);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      tel.rotation.y = -0.5 + t * 0.06;
      sunAt(scene, V(0, 2, 0), 14, [-3, 2.5, 4], 120);
      const k = easeInOut(range(t, 0, 2.9));
      placeV(c, [lerp(10, 15, k), lerp(9, 7, k), lerp(26, 30, k)], [0, lerp(3.4, 2.2, k), 0], 1.5);
      return { dof: { focus: 30, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 4: its golden mirror is 6.5 m wide ============
function sizeArrow(w, text) {
  return card(w, 0.9, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = H * 0.06;
    const y = H * 0.72; g.beginPath(); g.moveTo(H * 0.2, y); g.lineTo(W - H * 0.2, y); g.stroke();
    for (const [x, d] of [[H * 0.1, 1], [W - H * 0.1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * H * 0.3, y - H * 0.16); g.lineTo(x + d * H * 0.3, y + H * 0.16); g.closePath(); g.fill(); }
    g.fillStyle = '#ffd34a'; g.textAlign = 'center'; g.font = `700 ${H * 0.5}px Cap, sans-serif`; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.06; g.strokeText(text, W / 2, H * 0.48); g.fillText(text, W / 2, H * 0.48);
  }, { px: 1024, emissive: true });
}
function transparentCard(cd) { cd.face.material.transparent = true; cd.face.material.alphaTest = 0.02; cd.traverse(o => { o.castShadow = false; }); return cd; }
function shotMirror({ makeStage }) {
  const scene = studio(makeStage, 7);
  const mir = mirror(); mir.position.set(0, 3.45, 0); scene.add(mir);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.0), new THREE.MeshStandardMaterial({ color: 0x3a3f48 })); stand.position.set(0, 0.25, -0.4); stand.castShadow = true; scene.add(stand);
  const p1 = eng(); p1.root.position.set(-4.3, 0, 1.2); scene.add(p1.root);
  const p2 = kid(); p2.root.position.set(4.1, 0, 1.3); p2.root.scale.setScalar(0.8); scene.add(p2.root);
  const arr = transparentCard(sizeArrow(6.6, '6.5 m')); scene.add(arr);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 8, [-3, 6, 6]);
      p1.root.rotation.y = 0.5; p2.root.rotation.y = -0.6;
      pointPose(p1, t, 'l', { neck: [-0.25, 0, 0] }); cheerPose(p2, t, 0.5, 1);
      arr.position.set(0, 7.25, 0.4); arr.scale.set(0.001 + easeOut(range(t, 0.9, 1.6)), 1, 1);
      const k = easeInOut(range(t, 0, 3.4));
      placeV(c, [lerp(-2, 1.5, k), lerp(2.5, 3.2, k), lerp(17, 18.5, k)], [0, 3.6, 0], 1.8);
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 5: but the rocket was narrower ============
function shotNarrow({ makeStage }) {
  const scene = studio(makeStage, 12);
  const r = rocket2(); const f = r.fairing; f.removeFromParent(); f.position.set(0, 0, 0); f.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(f);
  const mir = mirror(); mir.position.set(0, 4.3, 3.2); scene.add(mir);
  const x = label('TOO WIDE!', 3.4, 0.9, '#d8262a', '#ffffff'); scene.add(x);
  const lines = []; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 12, 0.08), new THREE.MeshBasicMaterial({ color: 0xd8262a, toneMapped: false })); m.position.set(s * 2.72, 6, 3.8); scene.add(m); lines.push(m); }
  const c = cam(16);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 4, -1), 12, [-3, 6, 6]);
      lines.forEach(m => { m.scale.y = 0.001 + easeOut(range(t, 0.15, 0.6)); });
      x.position.set(0, 9.6, 4); popIn(x, t, 0.7, 1.0); x.rotation.z = -0.05;
      mir.fold(0);
      const k = easeInOut(range(t, 0, 1.7));
      placeV(c, [lerp(1.5, 0.5, k), lerp(5.5, 5.8, k), lerp(52, 48, k)], [0, 5.6, 0], 1.6);
      x.lookAt(c.position);
      return { dof: { focus: 48, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 6: so engineers folded it, like origami ============
function shotFold({ makeStage }) {
  const scene = studio(makeStage, 7);
  const mir = mirror(); mir.position.set(0, 3.45, 0); scene.add(mir);
  const p1 = eng(); p1.root.position.set(-4.4, 0, 2.0); scene.add(p1.root);
  const p2 = eng2(); p2.root.position.set(4.2, 0, 2.2); scene.add(p2.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 8, [-3, 6, 6]);
      mir.fold(easeInOut(range(t, 0.4, 2.5)));
      p1.root.rotation.y = 0.6; p2.root.rotation.y = -0.7;
      pointPose(p1, t, 'l'); pointPose(p2, t, 'r', { neck: [-0.15, 0, 0] });
      const k = easeInOut(range(t, 0, 2.8));
      placeV(c, [lerp(9, 11, k), lerp(5, 6, k), lerp(14, 11, k)], [0, 3.2, -0.6], 1.6);
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 7: 18 mirror pieces tucked in like wings ============
function shotEighteen({ makeStage }) {
  const scene = studio(makeStage, 7);
  const mir = mirror(); mir.position.set(0, 3.45, 0); scene.add(mir);
  const mats = mir.tiles.map(tl => { const m = goldMat(); tl.material = m; return m; });
  // order: left to right, bottom to top
  const order = mir.tiles.map((tl, i) => { const p = new THREE.Vector3(); tl.getWorldPosition(p); return [p.x * 10 - p.y, i]; }).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  const counter = card(1.8, 1.2, (g, W, H, n = 0) => { g.fillStyle = '#ffd34a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${H * 0.72}px Cap, sans-serif`; g.fillText(String(n), W / 2, H * 0.78); }, { px: 512, emissive: true, frame: '#1a1a1a' });
  scene.add(counter);
  const c = cam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 8, [-3, 6, 6]);
      const n = Math.min(18, Math.floor(range(t, 0.1, 1.5) * 18 + 0.0001) + (t > 1.5 ? 1 : 0));
      const nn = Math.min(18, n);
      order.forEach((idx, j) => { const on = j < nn; mats[idx].emissive.set(on ? 0xffb020 : 0x4a2c00); mats[idx].emissiveIntensity = on ? 0.9 + 0.3 * Math.sin(t * 9 + j) : 0.55; });
      if (nn !== last) { counter.tex.redraw(nn); last = nn; }
      counter.position.set(-5.2, 6.2, 0.5); popIn(counter, t, 0.05, 0.3);
      mir.fold(easeInOut(range(t, 1.5, 2.55)));
      const k = easeInOut(range(t, 0, 2.6));
      placeV(c, [lerp(-3, -6, k), lerp(4.5, 5.5, k), lerp(14, 12, k)], [lerp(-0.6, 0, k), 3.6, 0], 1.6);
      counter.lookAt(c.position);
      return { dof: { focus: 13, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 8: a sunshield the size of a tennis court, squeezed into a tiny bundle ============
function shotCourt({ makeStage }) {
  const scene = makeStage({ shadowSize: 22 });
  const ct = tennisCourt(); scene.add(ct);
  const tel = telescope(); tel.bus.visible = false; tel.position.set(0, 0.25, 0); tel.rotation.y = Math.PI / 2; scene.add(tel);
  const ppl = [];
  const mk = [kid, mia, eng2, kid];
  const pos = [[-15, 6.5], [15.5, -6], [-14, -7], [14, 7.5]];
  pos.forEach(([x, z], i) => { const h = mk[i](); h.root.position.set(x, 0, z); scene.add(h.root); const rk = racket(); h.root.add(rk); rk.position.set(0.32, 0.9, 0.15); rk.rotation.z = -0.6; ppl.push(h); });
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0, 0), 22, [-3, 6, 4], 160);
      ppl.forEach((h, i) => { h.root.lookAt(0, 0, 0); cheerPose(h, t, i % 2 ? 0.0 : 0.4, i); });
      const sq = easeInOut(range(t, 2.5, 4.4));
      tel.set({ shield: 1 - sq, wings: 1 - sq, strut: 1 - sq, lift: 1 - sq });
      const k = easeInOut(range(t, 0, 4.65));
      placeV(c, [lerp(10, 6, k), lerp(26, 15, k), lerp(34, 22, k)], [0, lerp(0, 1.5, k), 0], 1.5);
      return { dof: { focus: 35, aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 9: 1.5 million km away, 4 times farther than the Moon ============
function shotMap({ makeStage }) {
  const scene = spaceStage(makeStage);
  // 1 unit = 100,000 km. Earth at x=-8, Moon at 3.84, L2 at 15
  const E = globe(1.0, { axis: false }); E.position.set(-8, 0, 0); scene.add(E);
  const M = moonBall(0.27); M.position.set(-8 + 3.84, 0, 0); scene.add(M);
  const tel = telescope(); tel.scale.setScalar(0.035); tel.position.set(7, 0, 0); scene.add(tel);
  const gl = glowSprite(0xffd060, 1.4); gl.position.set(7, 0.15, 0); scene.add(gl);
  const ln = dashLine(V(-7, -0.9, 0), V(7, -0.9, 0), { r: 0.04, dash: 0.4, gap: 0.3, color: 0xffd34a }); scene.add(ln);
  const ln2 = dashLine(V(-7, -0.6, 0), V(-4.16, -0.6, 0), { r: 0.03, dash: 0.25, gap: 0.2, color: 0xffffff }); scene.add(ln2);
  const lE = label('EARTH', 1.6, 0.45, '#ffffff', '#1a1a1a'); scene.add(lE);
  const lM = label('MOON', 1.3, 0.4, '#ffffff', '#1a1a1a'); scene.add(lM);
  const lD = label('1.5 MILLION KM', 3.6, 0.6, '#ffd34a', '#1a1a1a'); scene.add(lD);
  const l4 = label('4 × MOON', 2.4, 0.6, '#d8262a', '#ffffff'); scene.add(l4);
  const sun = sunBall(3); sun.position.set(-60, 2, -10); scene.add(sun);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      E.spin.rotation.y = t * 0.2;
      sunAt(scene, V(0, 0, 0), 20, [-10, 1, 2], 120);
      lE.position.set(-8, 1.5, 0); lM.position.set(-4.16, 0.75, 0);
      lD.position.set(0, -1.75, 0); popIn(lD, t, 0.3, 0.6);
      l4.position.set(4.0, 1.5, 0); popIn(l4, t, 2.5, 2.8);
      ln.children.forEach((d, i) => { d.visible = i / ln.children.length < easeInOut(range(t, 0.2, 1.8)); });
      ln2.visible = t > 2.4;
      tel.rotation.y = t * 0.4;
      const k = easeInOut(range(t, 0, 4.4));
      placeV(c, [lerp(-6, 3, k), lerp(2.5, 3, k), lerp(14, 15.5, k)], [lerp(-4, 1, k), 0, 0], 1.9);
      [lE, lM, lD, l4].forEach(o => o.lookAt(c.position));
      return { dof: { focus: 15, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// stowed telescope helper
function stowed(tel) { tel.set({ shield: 0, wings: 0, strut: 0, lift: 0 }); return tel; }

// ============ SHOT 10: it had to unfold itself (alone) ============
function shotAlone({ makeStage }) {
  const scene = spaceStage(makeStage, { stars: 1600 });
  const tel = stowed(telescope()); scene.add(tel);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      tel.rotation.set(0.15 * Math.sin(t * 0.5), 0.6 + t * 0.15, 0.08);
      tel.position.y = Math.sin(t * 0.8) * 0.2;
      sunAt(scene, V(0, 1, 0), 10, [-3, -2, 4], 100);
      const k = easeInOut(range(t, 0, 2.0));
      placeV(c, [lerp(6, 10, k), lerp(4, 6, k), lerp(20, 30, k)], [0, 3.6, 0], 1.6);
      return { dof: { focus: 20, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 11: 344 things could go wrong, with no backup ============
function shotRisk({ makeStage }) {
  const scene = spaceStage(makeStage);
  const tel = stowed(telescope()); tel.rotation.y = 0.6; scene.add(tel);
  const r = rng(12); const dots = [];
  for (let i = 0; i < 90; i++) { const d = glowSprite(0xff2a2a, 0.55); d.position.set((r() - 0.5) * 4.2, -0.5 + r() * 9, (r() - 0.5) * 4.2); scene.add(d); dots.push([d, r() * 1.4, r() * 6]); }
  const big = card(3.4, 1.7, (g, W, H) => { g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `700 ${H * 0.75}px Cap, sans-serif`; g.fillText('344', W / 2, H * 0.8); }, { px: 768, emissive: true, frame: '#ffffff' });
  scene.add(big);
  const nb = label('NO BACKUP', 3.6, 0.9, '#ffd34a', '#1a1a1a'); scene.add(nb);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 10, [-3, -2, 4], 100);
      dots.forEach(([d, a, ph]) => { const on = t > 0.1 + a * 0.6; d.visible = on; d.material.opacity = 0.55 + 0.45 * Math.sin(t * 7 + ph); });
      big.position.set(-5.4, 6.4, 1); popIn(big, t, 0.05, 0.35);
      nb.position.set(-5.4, 4.3, 1.2); popIn(nb, t, 2.5, 2.8); nb.rotation.z = 0.05;
      const ka = t > 2.5 ? 0.12 * (1 - range(t, 2.5, 3.3)) : 0; const sh = { x: ka * Math.sin(t * 61), y: ka * Math.sin(t * 73 + 1) };
      const k = easeInOut(range(t, 0, 3.8));
      placeV(c, [lerp(-2, 1, k) + sh.x, lerp(5, 5.5, k) + sh.y, lerp(23, 21, k)], [-2.0, 4.6, 0], 1.6);
      [big, nb].forEach(o => o.lookAt(c.position));
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 12: over two weeks, the shield spread out, the wings swung open ============
function shotDeploy({ makeStage }) {
  const scene = spaceStage(makeStage);
  const tel = telescope(); scene.add(tel);
  const day = card(2.6, 1.1, (g, W, H, n = 1) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6bd0'; g.fillRect(0, 0, W, H * 0.3); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.22}px Cap, sans-serif`; g.fillText('DEPLOYMENT', W / 2, H * 0.23); g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.52}px Cap, sans-serif`; g.fillText('DAY ' + n, W / 2, H * 0.83); }, { px: 768, emissive: true, frame: '#1a1a1a' });
  scene.add(day);
  const c = bigCam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const sk = easeInOut(range(t, 0.15, 2.3)), wk = easeInOut(range(t, 2.35, 3.6)), st = easeInOut(range(t, 0.0, 0.7));
      tel.set({ shield: sk, wings: wk, strut: st });
      tel.rotation.y = 0.4 + t * 0.08;
      const n = 1 + Math.round(13 * range(t, 0.1, 3.6));
      if (n !== last) { day.tex.redraw(n); last = n; }
      sunAt(scene, V(0, 2, 0), 14, [-3, 2.5, 4], 120);
      const k = easeInOut(range(t, 0, 3.92));
      const a = lerp(0.9, 0.35, k), R = lerp(24, 30, k);
      placeV(c, [Math.sin(a) * R, lerp(10, 9, k), Math.cos(a) * R], [0, 2.2, 0], 1.5);
      day.position.copy(c.position).lerp(V(0, 2.2, 0), 0.25); day.position.y += 0;
      // put the day card in the upper-left of frame
      const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
      c.updateMatrixWorld(); right.setFromMatrixColumn(c.matrixWorld, 0); up.setFromMatrixColumn(c.matrixWorld, 1);
      const fwd = V(0, 2.2, 0).sub(c.position).normalize();
      day.position.copy(c.position).addScaledVector(fwd, 12).addScaledVector(right, -4.6).addScaledVector(up, 2.0);
      popIn(day, t, 0.05, 0.3); day.quaternion.copy(c.quaternion);
      return { dof: { focus: 26, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 13: and everything worked ============
function shotWorked({ makeStage }) {
  const scene = studio(makeStage, 5);
  const scr = card(4.2, 2.4, (g, W, H) => {
    g.fillStyle = '#0a1636'; g.fillRect(0, 0, W, H);
    const s = H * 0.085, cx = W * 0.32, cy = H * 0.5;
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (d < 1 || d > 2) continue; const x = cx + 1.5 * s * q, y = cy + Math.sqrt(3) * s * (r + q / 2); g.fillStyle = '#ffc23a'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.lineTo(x + Math.cos(a) * s * 0.92, y + Math.sin(a) * s * 0.92); } g.closePath(); g.fill(); }
    g.fillStyle = '#3ad86a'; g.textAlign = 'center'; fitText(g, 'ALL OPEN!', W * 0.36, H * 0.2); g.fillText('ALL OPEN!', W * 0.75, H * 0.45);
    g.strokeStyle = '#3ad86a'; g.lineWidth = H * 0.05; g.beginPath(); g.moveTo(W * 0.66, H * 0.64); g.lineTo(W * 0.73, H * 0.74); g.lineTo(W * 0.86, H * 0.55); g.stroke();
  }, { px: 1024, emissive: true, frame: '#2a2d33' });
  scr.position.set(0, 2.1, -1.4); scene.add(scr);
  const ppl = [eng(), eng2(), kid()]; ppl[2].root.scale.setScalar(0.85);
  ppl.forEach((h, i) => { h.root.position.set(-1.5 + i * 1.5, 0, 0.6 + (i === 1 ? 0.3 : 0)); scene.add(h.root); });
  const cf = confetti(220, [5, 2.6, 2.5], 5); scene.add(cf);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 5, [-3, 6, 5]);
      ppl.forEach((h, i) => { h.root.rotation.y = (i - 1) * -0.25; cheerPose(h, t, easeOut(range(t, 0.1 + i * 0.08, 0.4)), i * 2); });
      cf.update(t);
      const k = easeInOut(range(t, 0, 1.8));
      placeV(c, [lerp(0.8, 0.3, k), lerp(1.7, 1.6, k), lerp(8.2, 7.4, k)], [0, 1.5, -0.2], 1.4);
      return { dof: { focus: 7.5, aperture: 0.001, maxblur: 0.005 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 14: behind the shield, below -220°C ============
function thermo(text, bg, fg, icon) {
  return card(2.6, 1.1, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; fitText(g, text, W * 0.56, H * 0.5); g.fillText(text, W * 0.65, H * 0.66);
    if (icon === 'sun') { g.fillStyle = '#fff2a0'; g.beginPath(); g.arc(H * 0.55, H / 2, H * 0.22, 0, 7); g.fill(); g.strokeStyle = '#fff2a0'; g.lineWidth = H * 0.05; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(H * 0.55 + Math.cos(a) * H * 0.3, H / 2 + Math.sin(a) * H * 0.3); g.lineTo(H * 0.55 + Math.cos(a) * H * 0.42, H / 2 + Math.sin(a) * H * 0.42); g.stroke(); } }
    else { g.strokeStyle = '#ffffff'; g.lineWidth = H * 0.05; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; g.beginPath(); g.moveTo(H * 0.55 - Math.cos(a) * H * 0.33, H / 2 - Math.sin(a) * H * 0.33); g.lineTo(H * 0.55 + Math.cos(a) * H * 0.33, H / 2 + Math.sin(a) * H * 0.33); g.stroke(); } }
  }, { px: 768, emissive: true, frame: '#ffffff' });
}
function shotCold({ makeStage }) {
  const scene = spaceStage(makeStage);
  const tel = telescope(); scene.add(tel);
  const hot = []; for (let i = 0; i < 7; i++) { const g = glowSprite(0xff7a20, 9); g.position.set((i - 3) * 2.2, -3.2, (i % 2 ? 3 : -3)); g.material.opacity = 0.35; scene.add(g); hot.push(g); }
  const cold = []; const r = rng(3); for (let i = 0; i < 26; i++) { const g = glowSprite(0xbfe6ff, 0.35 + r() * 0.3); g.position.set((r() - 0.5) * 9, 1 + r() * 7, (r() - 0.5) * 8); scene.add(g); cold.push([g, r() * 6]); }
  const tH = thermo('HOT SIDE', '#e85a1a', '#ffffff', 'sun'); scene.add(tH);
  const tC = thermo('-220°C', '#2f6bd0', '#ffffff', 'snow'); scene.add(tC);
  const sun = sunBall(5); sun.position.set(-40, -70, 30); scene.add(sun);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      tel.rotation.y = 0.3;
      sunAt(scene, V(0, 0, 0), 14, [-2, -4, 2], 120);
      hot.forEach((g, i) => { g.material.opacity = 0.3 + 0.1 * Math.sin(t * 3 + i); });
      cold.forEach(([g, ph]) => { g.material.opacity = 0.4 + 0.5 * Math.max(0, Math.sin(t * 2.5 + ph)); });
      tH.position.set(8.5, -1.2, 2); popIn(tH, t, 0.2, 0.5, 2.2);
      tC.position.set(-7.5, 6.2, 1); popIn(tC, t, 1.9, 2.2, 2.4);
      const k = easeInOut(range(t, 0, 3.45));
      placeV(c, [lerp(18, 20, k), lerp(1.5, 2.5, k), lerp(26, 24, k)], [0, lerp(1.6, 2.2, k), 0], 1.6);
      [tH, tC].forEach(o => o.lookAt(c.position));
      return { dof: { focus: 30, aperture: 0, maxblur: 0 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 15: cold enough to see the first galaxies ============
function shotGalaxies({ makeStage }) {
  const scene = spaceStage(makeStage, { stars: 1800 });
  const tel = telescope(); scene.add(tel);
  const gals = []; const r = rng(21);
  for (let i = 0; i < 14; i++) { const g = galaxy(6 + r() * 10, [0.06, 0.58, 0.95, 0.1][i % 4], i + 1); g.position.set((r() - 0.5) * 140, 25 + r() * 70, 120 + r() * 120); g.material.rotation = r() * 6; scene.add(g); gals.push([g, r() * 1.4]); }
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      tel.rotation.y = 0;
      sunAt(scene, V(0, 2, 0), 14, [-3, 2.5, -4], 120);
      gals.forEach(([g, d]) => { g.material.opacity = easeInOut(range(t, 0.2 + d, 1.2 + d)); });
      const k = easeInOut(range(t, 0, 2.65));
      placeV(c, [lerp(-4, -2, k), lerp(9, 11, k), lerp(-12, -6, k)], [lerp(0, 10, k), lerp(8, 40, k), lerp(10, 140, k)], 1.2);
      return { dof: { focus: 40, aperture: 0, maxblur: 0 }, bloom: 0.75 };
    },
  };
}

// ============ SHOT 16: its launch was so precise, it saved fuel for about 20 years ============
function shotFuel({ makeStage }) {
  const scene = studio(makeStage, 5);
  const face = card(3.2, 2.0, (g, W, H) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.86, R = H * 0.68;
    const seg = [['#d8262a', Math.PI, Math.PI * 1.25], ['#ffc83a', Math.PI * 1.25, Math.PI * 1.5], ['#3aa860', Math.PI * 1.5, Math.PI * 2]];
    for (const [col, a0, a1] of seg) { g.strokeStyle = col; g.lineWidth = H * 0.12; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke(); }
    g.fillStyle = '#1a1a1a'; g.font = `700 ${H * 0.13}px Cap, sans-serif`; g.textAlign = 'center';
    g.fillText('E', cx - R - H * 0.0, cy - H * 0.14); g.fillText('F', cx + R, cy - H * 0.14);
    g.font = `700 ${H * 0.1}px Cap, sans-serif`; g.fillText('FUEL', cx, cy - R * 0.45);
  }, { px: 1024, emissive: true, frame: '#2a2d33' });
  face.position.set(-1.2, 2.3, -0.5); scene.add(face);
  const needle = new THREE.Group(); const nm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.03), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); nm.position.y = 0.57; needle.add(nm);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); hub.rotation.x = Math.PI / 2; needle.add(hub);
  needle.position.set(-1.2, 2.3 - 1.0 + 2.0 * 0.14, -0.46); scene.add(needle);
  const yrs = label('≈ 20 YEARS', 2.6, 0.7, '#ffd34a', '#1a1a1a'); scene.add(yrs);
  const tel = telescope(); tel.scale.setScalar(0.09); tel.position.set(2.0, 0.45, 0.2); tel.rotation.y = -0.6; scene.add(tel);
  const p = mia(); p.root.position.set(2.0, 0, 1.4); p.root.scale.setScalar(0.9); scene.add(p.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 5, [-3, 6, 5]);
      const a = lerp(Math.PI / 2, -Math.PI / 2 + 0.12, easeOut(range(t, 0.3, 2.0))) + 0.03 * Math.sin(t * 20) * range(t, 2.0, 2.4) * (1 - range(t, 2.4, 3));
      needle.rotation.z = a;
      yrs.position.set(-1.2, 3.75, -0.3); popIn(yrs, t, 1.7, 2.0);
      p.root.rotation.y = -0.5; cheerPose(p, t, easeOut(range(t, 1.8, 2.2)) * 0.8, 0);
      const k = easeInOut(range(t, 0, 3.98));
      placeV(c, [lerp(0.6, 0.2, k), lerp(2.2, 2.3, k), lerp(9.0, 8.0, k)], [0.2, 2.0, 0], 1.6);
      return { dof: { focus: 8.5, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 17: too big for its rocket, so it opened in space (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = spaceStage(makeStage);
  const r = rocket2(); const f = r.fairing; f.removeFromParent(); scene.add(f); f.position.set(0, -3.4, 0);
  const fm = f.children[0].children[0].material; fm.transparent = true;
  const tel = telescope(); scene.add(tel);
  const glow = glowSprite(0xffd060, 6); glow.position.set(0, 4.5, 2); scene.add(glow);
  const sun = sunBall(5); sun.position.set(-150, -30, 60); scene.add(sun);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      // fairing opens and drifts away, then the telescope unfolds fast
      const o = easeOut(range(t, 0.2, 2.2));
      f.children.forEach((h, i) => { const s = i ? -1 : 1; h.position.set(s * o * 22, -o * 6, -s * o * 12 - o * 10); h.rotation.z = -s * o * 0.8; });
      fm.opacity = 1 - range(t, 0.5, 1.3); f.visible = fm.opacity > 0.01;
      const sk = easeInOut(range(t, 1.4, 3.4)), wk = easeInOut(range(t, 3.2, 4.2)), st = easeInOut(range(t, 1.2, 1.9));
      tel.set({ shield: sk, wings: wk, strut: st });
      tel.rotation.y = 0.5 + t * 0.05;
      glow.material.opacity = 0.35 * range(t, 4.0, 4.6) * (0.8 + 0.2 * Math.sin(t * 3));
      sunAt(scene, V(0, 2, 0), 16, [-3, 2.5, 4], 120);
      const k = easeInOut(range(t, 0, 7.84));
      placeV(c, [lerp(12, 20, k), lerp(8, 9, k), lerp(24, 34, k)], [0, lerp(3.5, 4.4, k), 0], 1.5);
      return { dof: { focus: 30, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 2.83, build: shotHook },
  { start: 2.83, end: 6.22, build: shotLaunch },
  { start: 6.22, end: 9.11, build: shotReveal },
  { start: 9.11, end: 12.50, build: shotMirror },
  { start: 12.50, end: 14.14, build: shotNarrow },
  { start: 14.14, end: 16.94, build: shotFold },
  { start: 16.94, end: 19.54, build: shotEighteen },
  { start: 19.54, end: 24.19, build: shotCourt },
  { start: 24.19, end: 28.62, build: shotMap },
  { start: 28.62, end: 30.58, build: shotAlone },
  { start: 30.58, end: 34.40, build: shotRisk },
  { start: 34.40, end: 38.32, build: shotDeploy },
  { start: 38.32, end: 40.08, build: shotWorked },
  { start: 40.08, end: 43.53, build: shotCold },
  { start: 43.53, end: 46.18, build: shotGalaxies },
  { start: 46.18, end: 50.16, build: shotFuel },
  { start: 50.16, end: DURATION + 1, build: shotEnd },
];
