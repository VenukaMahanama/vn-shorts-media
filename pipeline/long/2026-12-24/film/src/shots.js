import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, cloud, confetti, snowWorld, snowfall, globe, starField, house, pine, beanie, scarf } from './props.js';
import { xmasRoom, xmasTree, podium } from './genprops.js';
import { radarScope, console50s, rotaryPhone, ringLines, desk, newspaper, bubble, transparentCard, plotBoard, opsRoom, tear, serviceCap, xmasHat, drawSleigh } from './xprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

// ======================================================================
// 2026-12-24: "NORAD Tracks Santa Began With a Wrong Number"
// Original cartoon characters and generic props only (no logos, no real likenesses).
// ======================================================================
export const CAPTIONS = [
  [0.14, 'Every Christmas Eve'],
  [1.60, 'NORAD'],
  [2.27, 'a military command'],
  [4.04, 'tracks Santa on radar'],
  [6.06, 'And it all'],
  [7.07, 'began with a wrong'],
  [8.76, 'number'],
  [9.52, 'In December 1955'],
  [11.48, 'a store ad'],
  [12.17, 'in a Colorado'],
  [13.03, 'newspaper'],
  [13.66, 'told kids to call'],
  [15.17, 'Santa'],
  [15.85, 'But the number'],
  [16.85, 'was printed wrong'],
  [18.15, 'A child\'s call'],
  [19.29, 'rang a secret'],
  [20.35, 'red phone'],
  [21.13, 'at the Continental'],
  [22.34, 'Air Defense Command'],
  [23.67, 'Colonel Harry Shoup'],
  [24.86, 'answered'],
  [25.49, 'A little voice'],
  [26.53, 'asked'],
  [27.06, '"Is this Santa'],
  [28.10, 'Claus?"'],
  [28.69, 'He thought it was'],
  [29.69, 'a joke'],
  [30.17, 'until the boy'],
  [31.22, 'started crying'],
  [32.42, 'So he played'],
  [33.57, 'along'],
  [34.23, 'Ho'],
  [34.65, 'ho'],
  [35.06, 'ho!'],
  [35.47, 'More kids kept'],
  [36.52, 'calling'],
  [37.17, 'so he put'],
  [37.75, 'airmen on the phones'],
  [38.97, 'and someone drew'],
  [39.97, 'a sleigh on the radar'],
  [41.25, 'board'],
  [41.70, 'In 1958'],
  [42.63, 'NORAD took over'],
  [44.30, 'and it never'],
  [45.39, 'stopped'],
  [46.17, 'Now more than'],
  [47.06, '1,000 volunteers'],
  [48.12, 'answer hundreds of thousands'],
  [50.06, 'of calls'],
  [50.77, '71 years of tracking'],
  [52.75, 'Santa'],
  [53.47, 'all from one'],
  [54.33, 'wrong number', 55.55],
  [55.85, 'ONE WRONG NUMBER, 71 YEARS OF SANTA', 59.5],
];
export const DURATION = 59.5;
export const FADES = [[15.66, 15.78, 15.84, 16.0]];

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

// ---------- today's cast (original characters) ----------
function airman(cloth = 0x3e5f86, hair = 0x2a1a12, skin = 0xd9a07a) { return makeHuman('plain', { cloth, hair, beard: false, shoes: true, collar: 0xdfe8f0, tie: 0x1a2a40, skin }); }
function colonel() { const h = makeHuman('plain', { cloth: 0x34507a, hair: 0x8a8a8a, beard: false, shoes: true, collar: 0xdfe8f0, tie: 0x1a2a40, skin: 0xe0aa86 }); return h; }
function boy() { const h = makeHuman('plain', { cloth: 0x3a8ae8, hair: 0x5a3a20, beard: false, shoes: true, skin: 0xe8b090 }); h.root.scale.setScalar(0.68); return h; }
const NIGHT = [0x0e1a3a, 0x1c2c5a, 0x3a4c80, 0x1a2440];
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
// put a handset at the ear of h (side 'r' = viewer's left when facing camera)
function phoneToEar(h, hs, k, rest, side = 'r') {
  h.root.updateMatrixWorld(true);
  const s = side === 'r' ? -1 : 1;
  const ear = h.j.head.localToWorld(V(s * 0.15, 0.0, 0.05));
  const tgt = rest.clone().lerp(ear.clone().add(V(0, -0.06, 0)), k);
  const pole = h.root.localToWorld(V(s * 0.6, 0.9, -0.2));
  const sc = h.root.scale.x; ikArm(h, side, tgt, pole, V(0, 1, 0), 0.3 * sc, 0.335 * sc);
  h.root.updateMatrixWorld(true);
  const w = h.j[side + 'Wr'].getWorldPosition(V(0, 0, 0));
  hs.position.copy(w).add(V(0, 0.04 * k, 0));
  // lying flat on the cradle at k=0, upright along the cheek at k=1
  hs.rotation.set(0, h.root.rotation.y, lerp(0, Math.PI / 2 - 0.2 * s, k));
}

// ============ SHOT 1: every Christmas Eve, a military command tracks Santa on radar ============
function shotHook({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.5, 0.4);
  scene.add(opsRoom());
  const con = console50s(0.5); con.position.set(0.2, 0, -0.6); scene.add(con);
  const h = airman(); h.root.position.set(-1.1, 0, 0.1); h.root.rotation.y = 0.75; scene.add(h.root); serviceCap(h);
  const tr = xmasTree(1.8); tr.position.set(2.2, 0, -1.8); scene.add(tr);
  const lab = label('CHRISTMAS EVE', 1.3, 0.26, '#ffc83a', '#1a1a1a'); scene.add(lab);
  scene.userData.key.color.set(0xd8e4ff); scene.environmentIntensity = 0.6;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const bx = lerp(0.55, 0.1, range(t, 0, 6)), by = lerp(-0.5, -0.25, range(t, 0, 6));
      con.scope.tex.redraw(t, t > 0.8 ? { x: bx, y: by } : null, t > 4.0 ? 'SANTA' : '');
      con.lamps.forEach((l, i) => { l.visible = Math.sin(t * 4 + i * 1.3) > -0.3; });
      const lean = smooth(range(t, 2.0, 3.0));
      standPose(h, t, { chest: [0.25 * lean, 0, 0], neck: [0.15 + 0.2 * lean, 0, 0], rSh: [-0.9 * lean, 0, -0.2], rEl: [-0.4, 0, 0] });
      h.setMouth(0.15 + 0.5 * range(t, 4.0, 4.4)); h.surprise(range(t, 4.0, 4.4));
      lab.position.set(-0.4, 2.05, -0.6); lab.scale.setScalar(pop(t, 0.3, 0.65));
      sunAt(scene, V(0, 1.2, 0), 4, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 6.06));
      placeV(c, [lerp(-0.6, 0.15, k), lerp(1.7, 1.45, k), lerp(4.6, 1.75, k)], [lerp(-0.1, 0.2, k), lerp(1.4, 1.16, k), -0.55], 1.3);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0.2, 1.18, -0.6)), aperture: 0.0008, maxblur: 0.004 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 2: and it all began with a wrong number ============
function shotWrong({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...DAY); hideGround(scene); studioFloor(scene);
  const ph = rotaryPhone(0x1a1a1a, 5); ph.position.set(0.4, 0, -0.3); ph.rotation.y = -0.25; scene.add(ph);
  ph.handset.scale.setScalar(5); scene.add(ph.handset);
  const rl = ringLines(0.75, 0x3a3a3a); rl.position.set(0.4, 0.95, -0.1); scene.add(rl);
  const b = boy(); b.root.position.set(-1.3, 0, 0.7); b.root.rotation.y = 0.55; scene.add(b.root);
  const lab = label('WRONG NUMBER!', 1.6, 0.36, '#d8262a', '#ffffff'); scene.add(lab);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const ring = t > 0.2 ? 1 : 0; const jig = Math.sin(t * 40) * 0.04 * ring;
      ph.rotation.z = jig * 0.3; ph.updateMatrixWorld(true);
      const hsBase = ph.localToWorld(ph.cradle.clone()); ph.handset.position.copy(hsBase).add(V(0, 0.04 + Math.abs(Math.sin(t * 40)) * 0.06 * ring, 0)); ph.handset.rotation.set(0, -0.25, jig);
      ph.cord(ph.handset.localToWorld(V(-0.14, -0.02, 0)));
      rl.set(t, ring); rl.lookAt(c.position);
      standPose(b, t, { neck: [-0.35, 0.3, 0], lSh: [-0.4, 0, 0.6], rSh: [-0.4, 0, -0.6], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0] }); b.setMouth(0.6); b.surprise(1);
      lab.position.set(0.3, 1.95, 1.0); lab.scale.setScalar(pop(t, 2.7, 3.0)); lab.rotation.z = 0;
      sunAt(scene, V(0, 0.8, 0), 3, [-3, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.46));
      const sh = shake(t * 3, 1.5 * ring);
      placeV(c, [lerp(-0.5, 0.0, k) + sh[0], lerp(1.2, 1.4, k) + sh[1], lerp(5.8, 4.6, k)], [-0.1, 1.1, 0], 1.5);
      lab.lookAt(c.position); lab.rotateZ(-0.08);
      return { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0, maxblur: 0 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 3: in December 1955, a store ad in a Colorado newspaper told kids to call Santa ============
function shotPaper({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, 0x5a86c0, 0x8ab0dc, 0xdbe8f6, 0xe8f0fa); hideGround(scene);
  scene.add(snowWorld(260, 4));
  const np = newspaper(2.0, 2.6); np.scale.setScalar(1.15); np.position.set(0.5, 1.75, -0.2); np.rotation.y = -0.15; scene.add(np);
  const r = rng(6);
  [[-6, -7, 0xd8604a], [-2.5, -9, 0x5a8ad8], [3.5, -8, 0xe8b04a], [7, -7, 0x6ab86a]].forEach(([x, z, col], i) => { const hh = house(3, 3, 2.2, col, i); hh.position.set(x, 0, z); hh.rotation.y = (r() - 0.5) * 0.4; scene.add(hh); });
  for (let i = 0; i < 7; i++) { const p = pine(2 + r() * 1.5); p.position.set(-9 + i * 3 + r(), 0, -4 - r() * 3); scene.add(p); }
  const sf = snowfall(500, [12, 6, 8], 5, 0.05); sf.position.set(0, 0, 2); scene.add(sf);
  const b = boy(); b.root.position.set(-1.1, 0, 0.8); b.root.rotation.y = 0.15; scene.add(b.root); beanie(b, 0xd8262a); scarf(b, 0x2f9a5a);
  const lab = label('DECEMBER 1955', 1.3, 0.28, '#ffffff', '#1a1a1a'); scene.add(lab);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sf.update(t);
      const pt = smooth(range(t, 3.6, 4.4));
      standPose(b, t, { neck: [-0.3, -0.3, 0], rSh: [-0.3 - 1.3 * pt, 0, -0.5 * pt], rEl: [-0.3, 0, 0], lSh: [-0.2, 0, 0.2] }); b.setMouth(0.3 + 0.3 * pt);
      lab.position.set(-1.1, 1.6, 0.9); lab.scale.setScalar(pop(t, 0.2, 0.55) * (1 - smooth(range(t, 3.2, 3.5))) + 0.001);
      sunAt(scene, V(0, 1.5, 0), 6, [-3, 6, 5], 40);
      const k = easeInOut(range(t, 0.6, 6.0));
      placeV(c, [lerp(-0.6, 0.85, k), lerp(1.4, 1.75, k), lerp(6.5, 2.6, k)], [lerp(-0.2, 0.75, k), lerp(1.4, 1.6, k), -0.2], 1.3);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0.5, 1.7, -0.2)), aperture: 0.0006, maxblur: 0.004 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 4: but the number was printed wrong ============
function shotMisprint({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x5a86c0, 0x8ab0dc, 0xdbe8f6, 0xe8f0fa); hideGround(scene); scene.add(snowWorld(260, 4));
  const np = newspaper(2.0, 2.6); np.scale.setScalar(1.15); np.position.set(0.5, 1.75, -0.2); np.rotation.y = -0.15; scene.add(np);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      np.tex.redraw(easeOut(range(t, 1.0, 1.35)));
      const hit = range(t, 1.0, 1.5); const sh = shake(t * 4, 3 * (1 - hit) * (hit > 0 ? 1 : 0));
      sunAt(scene, V(0, 1.5, 0), 4, [-3, 6, 5], 40);
      np.updateMatrixWorld(true);
      const tgt = np.localToWorld(V(0.38, -0.47, 0));
      const k = easeInOut(range(t, 0, 2.3));
      const camP = np.localToWorld(V(lerp(0.15, 0.38, k), lerp(-0.3, -0.45, k), lerp(1.6, 1.15, k)));
      place(c, [camP.x + sh[0], camP.y + sh[1], camP.z], [tgt.x, tgt.y, tgt.z]);
      return { dof: { focus: c.position.distanceTo(tgt), aperture: 0, maxblur: 0 }, bloom: 0.25, vfov: 44 };
    },
  };
}

// ============ SHOT 5: a child's call rang a secret red phone ============
function shotDial({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x2a1a20, 0x3a2430, 0x4a3038, 0x2a1a20); hideGround(scene); lights(scene, 0.55, 0.5);
  const room = xmasRoom(); scene.add(room);
  const tree = xmasTree(2.3); tree.position.set(-2.0, 0, -0.4); scene.add(tree);
  const tb = desk(0.8, 0.5, 0x8a5a3a); tb.scale.set(1, 0.8, 1); tb.position.set(0.5, 0, 0); scene.add(tb);
  const ph = rotaryPhone(0x1a1a1a, 1); ph.position.set(0.55, 0.62, 0.05); ph.rotation.y = -0.4; scene.add(ph); scene.add(ph.handset);
  const b = boy(); b.root.position.set(0.0, 0, 0.45); b.root.rotation.y = 0.9; scene.add(b.root);
  const lab = label('"CALL SANTA!"', 1.0, 0.24, '#ffffff', '#c0201c'); scene.add(lab);
  scene.userData.key.color.set(0xffe2c0); scene.environmentIntensity = 0.7;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      room.lights.forEach((s, i) => { s.material.opacity = 0.45 + 0.35 * Math.sin(t * 3 + i * 1.7); });
      ph.dial.rotation.z = Math.max(0, Math.sin(clamp(t / 1.4) * Math.PI * 3)) * 1.2;
      standPose(b, t, { neck: [0.25, 0.1, 0] }); b.setMouth(0.2 + 0.3 * range(t, 1.4, 1.8)); b.surprise(0.3);
      ph.updateMatrixWorld(true);
      const rest = ph.localToWorld(ph.cradle.clone());
      phoneToEar(b, ph.handset, smooth(range(t, 0.2, 0.8)), rest, 'r');
      // left hand dials
      ikArm(b, 'l', ph.localToWorld(V(0.02, 0.13, 0.12)).add(V(0, 0.02 * Math.sin(t * 9), 0)), b.root.localToWorld(V(0.5, 0.6, 0)), V(0, 1, 0), 0.3 * 0.68, 0.335 * 0.68);
      ph.handset.scale.setScalar(1);
      ph.cord(ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      lab.position.set(0.1, 1.55, 0.3); lab.scale.setScalar(pop(t, 0.5, 0.8));
      sunAt(scene, V(0.3, 0.8, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.2));
      placeV(c, [lerp(1.9, 1.6, k), lerp(1.2, 1.05, k), lerp(2.6, 2.1, k)], [0.2, 0.85, 0.1], 1.4);
      lab.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(0.1, 0.9, 0.4)), aperture: 0.001, maxblur: 0.006 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 6: red phone rings at the Continental Air Defense Command ============
function shotRedPhone({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.5, 0.45);
  scene.add(opsRoom());
  const sign = label('CONTINENTAL AIR DEFENSE COMMAND', 3.0, 0.32, '#1a2a44', '#e8eef8'); sign.position.set(0, 2.5, -2.95); scene.add(sign);
  const con = console50s(0.45); con.position.set(-1.9, 0, -1.9); scene.add(con);
  const dk = desk(1.6, 0.8, 0x5a4030); scene.add(dk);
  const ph = rotaryPhone(0xd8262a, 1.4); ph.position.set(0.1, dk.top, 0.05); ph.rotation.y = -0.2; scene.add(ph); ph.handset.scale.setScalar(1.4); scene.add(ph.handset);
  const ph2 = rotaryPhone(0x1a1a1a, 1.2); ph2.position.set(-0.55, dk.top, -0.1); ph2.rotation.y = 0.2; scene.add(ph2); ph2.handset.scale.setScalar(1.2); scene.add(ph2.handset);
  ph2.updateMatrixWorld(true); ph2.handset.position.copy(ph2.localToWorld(ph2.cradle.clone())).add(V(0, 0.02, 0)); ph2.handset.rotation.y = 0.2; ph2.cord(ph2.handset.localToWorld(V(-0.13, -0.02, 0)));
  const rl = ringLines(0.32, 0xffe0a0); scene.add(rl);
  const ts = label('TOP SECRET LINE', 0.7, 0.13, '#d8262a', '#ffffff'); ts.position.set(0.25, dk.top + 0.004, 0.33); ts.rotation.x = -Math.PI / 2 + 0.0; scene.add(ts);
  const glow = glowSprite(0xff3a2a, 1.6); scene.add(glow);
  scene.userData.key.color.set(0xd8e4ff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      con.scope.tex.redraw(t + 20, null, '');
      const ring = (t % 1.3) < 0.8 ? 1 : 0; const jig = Math.sin(t * 46) * 0.05 * ring;
      ph.rotation.z = jig * 0.25; ph.updateMatrixWorld(true);
      ph.handset.position.copy(ph.localToWorld(ph.cradle.clone())).add(V(0, 0.03 + Math.abs(Math.sin(t * 46)) * 0.05 * ring, 0)); ph.handset.rotation.set(0, -0.2, jig);
      ph.cord(ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      rl.position.copy(ph.position).add(V(0, 0.32, 0)); rl.set(t, ring); rl.lookAt(c.position);
      glow.position.copy(ph.position).add(V(0, 0.2, 0)); glow.material.opacity = 0.25 + 0.3 * ring;
      sunAt(scene, V(0, 0.8, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.32));
      const sh = shake(t * 3, 1.2 * ring);
      placeV(c, [lerp(0.9, 0.5, k) + sh[0], lerp(1.15, 1.6, k) + sh[1], lerp(1.3, 3.6, k)], [lerp(0.1, 0, k), lerp(0.95, 1.5, k), lerp(0.05, -1, k)], 1.3);
      return { dof: { focus: c.position.distanceTo(ph.position), aperture: 0.0009 * (1 - k), maxblur: 0.005 }, bloom: 0.6 };
    },
  };
}

// a colonel at his desk with the red phone (shared by several shots)
function colonelDesk(scene, { hat = false } = {}) {
  scene.add(opsRoom());
  const sign = label('CONTINENTAL AIR DEFENSE COMMAND', 3.0, 0.32, '#1a2a44', '#e8eef8'); sign.position.set(0, 2.5, -2.95); scene.add(sign);
  const con = console50s(0.45); con.position.set(-1.9, 0, -1.9); scene.add(con);
  const dk = desk(1.6, 0.8, 0x5a4030); scene.add(dk);
  const ch = chair(); ch.position.set(-0.05, 0, -0.75); scene.add(ch);
  const h = colonel(); h.root.position.set(-0.05, 0, -0.68); scene.add(h.root);
  const cap = serviceCap(h);
  const ph = rotaryPhone(0xd8262a, 1.4); ph.position.set(0.3, dk.top, 0.0); ph.rotation.y = -0.2; scene.add(ph); ph.handset.scale.setScalar(1.4); scene.add(ph.handset);
  const lamp = glowSprite(0xffd8a0, 1.0); lamp.material.opacity = 0.3; lamp.position.set(-1.0, 1.1, -0.2); scene.add(lamp);
  return { con, dk, h, ph, cap };
}

// ============ SHOT 7: Colonel Harry Shoup answered. "Is this Santa Claus?" ============
function shotAnswer({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.55, 0.45);
  const S = colonelDesk(scene);
  const bb = transparentCard(bubble('IS THIS SANTA CLAUS?', 1.4, 0.5, { tail: 'right' })); scene.add(bb);
  const nm = label('COL. HARRY SHOUP', 1.1, 0.2, '#ffc83a', '#1a1a1a'); scene.add(nm);
  const rl = ringLines(0.32, 0xffe0a0); scene.add(rl);
  scene.userData.key.color.set(0xd8e4ff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      S.con.scope.tex.redraw(t + 30, null, '');
      const lift = smooth(range(t, 0.7, 1.4));
      const ring = t < 0.7 ? 1 : 0; const jig = Math.sin(t * 46) * 0.05 * ring;
      sitPose(S.h, t, { neck: [0.1 - 0.1 * lift, 0.0, 0.12 * lift], chest: [0.12, 0, 0] });
      S.h.setMouth(0.1 + (t > 1.4 && t < 2.6 ? 0.4 * Math.abs(Math.sin(t * 9)) : 0)); S.h.surprise(range(t, 3.3, 3.7));
      S.ph.updateMatrixWorld(true);
      const rest = S.ph.localToWorld(S.ph.cradle.clone()).add(V(0, Math.abs(Math.sin(t * 46)) * 0.04 * ring, 0));
      phoneToEar(S.h, S.ph.handset, lift, rest, 'l');
      S.ph.handset.rotation.z += jig;
      S.ph.cord(S.ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      rl.position.copy(S.ph.position).add(V(0, 0.3, 0)); rl.set(t, ring); rl.lookAt(c.position);
      nm.position.set(-0.75, 1.75, -0.4); nm.scale.setScalar(pop(t, 0.2, 0.5) * (1 - smooth(range(t, 3.1, 3.3))) + 0.001);
      bb.position.set(0.55, 1.85, -0.5); bb.scale.setScalar(pop(t, 3.35, 3.7));
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 5.0));
      placeV(c, [lerp(0.4, 0.25, k), lerp(1.4, 1.38, k), lerp(3.2, 2.3, k)], [0.05, lerp(1.15, 1.35, k), -0.5], 1.3);
      nm.lookAt(c.position); bb.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(-0.05, 1.3, -0.6)), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 8: he thought it was a joke ============
function shotJoke({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.55, 0.45);
  const S = colonelDesk(scene);
  const bb = transparentCard(bubble('A JOKE?', 0.8, 0.42, { tail: 'left' })); scene.add(bb);
  scene.userData.key.color.set(0xd8e4ff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      S.con.scope.tex.redraw(t + 40, null, '');
      const sm = smooth(range(t, 0.2, 0.6));
      sitPose(S.h, t, { neck: [0.0, 0.25 * sm, 0.15 - 0.25 * sm], chest: [0.1, 0, 0], rSh: [-0.2, 0, -0.5], rEl: [-1.2, 0, 0] });
      S.h.setMouth(0.15 + 0.15 * sm); S.h.surprise(-0.4 * sm);
      S.ph.updateMatrixWorld(true);
      phoneToEar(S.h, S.ph.handset, 1, S.ph.localToWorld(S.ph.cradle.clone()), 'l');
      S.ph.cord(S.ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      bb.position.set(-0.55, 1.7, -0.45); bb.scale.setScalar(0.8 * pop(t, 0.6, 0.9));
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 1.5));
      placeV(c, [lerp(-0.5, -0.45, k), 1.42, lerp(1.7, 1.55, k)], [-0.1, 1.38, -0.6], 1.2);
      bb.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(V(-0.05, 1.35, -0.6)), aperture: 0.0012, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 9: until the boy started crying ============
function shotCry({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x2a1a20, 0x3a2430, 0x4a3038, 0x2a1a20); hideGround(scene); lights(scene, 0.55, 0.5);
  const room = xmasRoom(); scene.add(room);
  const tree = xmasTree(2.3); tree.position.set(-2.0, 0, -0.4); scene.add(tree);
  const tb = desk(0.8, 0.5, 0x8a5a3a); tb.scale.set(1, 0.8, 1); tb.position.set(0.5, 0, 0); scene.add(tb);
  const ph = rotaryPhone(0x1a1a1a, 1); ph.position.set(0.55, 0.62, 0.05); ph.rotation.y = -0.4; scene.add(ph); scene.add(ph.handset);
  const b = boy(); b.root.position.set(0.0, 0, 0.45); b.root.rotation.y = 0.75; scene.add(b.root);
  const tears = []; for (let i = 0; i < 6; i++) { const tt = tear(); scene.add(tt); tears.push(tt); }
  scene.userData.key.color.set(0xffe2c0); scene.environmentIntensity = 0.7;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      room.lights.forEach((s, i) => { s.material.opacity = 0.45 + 0.35 * Math.sin(t * 3 + i * 1.7); });
      const sob = Math.abs(Math.sin(t * 7));
      standPose(b, t, { neck: [0.2 + 0.05 * sob, 0.15, 0], chest: [0.08 * sob, 0, 0] }); b.setMouth(0.5 + 0.3 * sob); b.surprise(1);
      ph.updateMatrixWorld(true);
      phoneToEar(b, ph.handset, 1, ph.localToWorld(ph.cradle.clone()), 'r');
      ph.cord(ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      b.root.updateMatrixWorld(true);
      tears.forEach((tt, i) => { const s = i % 2 ? 1 : -1; const f = ((t * 0.9 + i * 0.37) % 1); const p = b.j.head.localToWorld(V(s * 0.06, 0.03 - f * 0.12, 0.125 + f * 0.02)); tt.position.copy(p); tt.scale.setScalar(0.68 * (0.6 + 0.6 * Math.sin(f * Math.PI))); tt.visible = t > 0.3; });
      sunAt(scene, V(0.3, 0.8, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.25));
      const hp = b.j.head.getWorldPosition(V(0, 0, 0));
      placeV(c, [hp.x + lerp(0.9, 0.75, k), hp.y + 0.05, hp.z + lerp(1.3, 1.05, k)], [hp.x, hp.y - 0.05, hp.z], 1.3);
      return { dof: { focus: c.position.distanceTo(hp), aperture: 0.0015, maxblur: 0.008 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 10: so he played along. Ho, ho, ho! ============
function shotHoHo({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.55, 0.45);
  const S = colonelDesk(scene);
  const hat = xmasHat(S.h); S.cap.visible = false;
  const hos = [[1.15, 0.6, 1.98, 0x0], [1.81, 0.95, 2.12, 0], [2.64, 1.25, 1.86, 0]].map(([t0, x, y]) => { const l = label('HO!', 0.5, 0.26, '#d8262a', '#ffffff'); scene.add(l); return { l, t0, x, y }; });
  const cf = confetti(120, [3, 2, 1.5], 3); cf.position.set(0, 1.0, -0.4); scene.add(cf);
  scene.userData.key.color.set(0xffe8d0);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      S.con.scope.tex.redraw(t + 50, null, '');
      cf.update(t + 0.2);
      hat.scale.setScalar(pop(t, 0.15, 0.45));
      const laugh = Math.abs(Math.sin(t * 8)) * smooth(range(t, 1.0, 1.3));
      sitPose(S.h, t, { neck: [-0.15 - 0.1 * laugh, -0.1, 0.12], chest: [-0.12 - 0.08 * laugh, 0, 0], rSh: [0.1, 0, -0.45], rEl: [-1.6, 0, 0] });
      S.h.setMouth(0.3 + 0.6 * laugh); S.h.surprise(0.3);
      S.ph.updateMatrixWorld(true);
      phoneToEar(S.h, S.ph.handset, 1, S.ph.localToWorld(S.ph.cradle.clone()), 'l');
      S.ph.cord(S.ph.handset.localToWorld(V(-0.13, -0.02, 0)));
      hos.forEach(({ l, t0, x, y }) => { l.position.set(x - 0.9, y, -0.4); l.scale.setScalar(pop(t, t0, t0 + 0.25)); l.lookAt(c.position); });
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 3.05));
      placeV(c, [lerp(0.3, 0.1, k), lerp(1.45, 1.5, k), lerp(2.9, 2.5, k)], [0.0, 1.45, -0.6], 1.3);
      hos.forEach(({ l }) => l.lookAt(c.position));
      return { dof: { focus: c.position.distanceTo(V(-0.05, 1.35, -0.6)), aperture: 0.0008, maxblur: 0.005 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 11: more kids kept calling, so he put airmen on the phones ============
function shotAirmen({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.6, 0.45);
  scene.add(opsRoom());
  const cols = [0x3e5f86, 0x4a6a8e, 0x3a5a7a, 0x46668a];
  const skins = [0xd9a07a, 0x9a6648, 0xe8b090, 0xc98d6a];
  const hairs = [0x2a1a12, 0x15100c, 0x8a5a2a, 0x3a2a20];
  const seats = []; const rl = [];
  for (let i = 0; i < 4; i++) {
    const x = -2.4 + i * 1.6;
    const dk = desk(1.2, 0.7, 0x5a4030); dk.position.set(x, 0, 0); scene.add(dk);
    const ch = chair(); ch.position.set(x - 0.05, 0, -0.7); scene.add(ch);
    const h = airman(cols[i], hairs[i], skins[i]); h.root.position.set(x - 0.05, 0, -0.63); scene.add(h.root); serviceCap(h);
    const ph = rotaryPhone(i % 2 ? 0x1a1a1a : 0xd8262a, 1.3); ph.position.set(x + 0.3, dk.top, 0); ph.rotation.y = -0.2; scene.add(ph); ph.handset.scale.setScalar(1.3); scene.add(ph.handset);
    const r = ringLines(0.3, 0xffe0a0); scene.add(r); rl.push(r);
    seats.push({ h, ph, t0: 0.3 + i * 0.55 });
  }
  const lab = label('MORE CALLS!', 1.2, 0.26, '#ffc83a', '#1a1a1a'); scene.add(lab);
  scene.userData.key.color.set(0xd8e4ff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      seats.forEach(({ h, ph, t0 }, i) => {
        const ringing = t < t0 + 0.4 ? 1 : 0; const lift = smooth(range(t, t0 + 0.4, t0 + 0.9));
        sitPose(h, t + i, { neck: [0.05, 0.0, 0.1 * lift], chest: [0.1, 0, 0] });
        h.setMouth(lift > 0.9 ? 0.3 * Math.abs(Math.sin(t * 8 + i)) : 0.1);
        ph.updateMatrixWorld(true);
        const rest = ph.localToWorld(ph.cradle.clone()).add(V(0, Math.abs(Math.sin(t * 46)) * 0.04 * ringing, 0));
        phoneToEar(h, ph.handset, lift, rest, 'l');
        ph.cord(ph.handset.localToWorld(V(-0.13, -0.02, 0)));
        rl[i].position.copy(ph.position).add(V(0, 0.3, 0)); rl[i].set(t, ringing); rl[i].lookAt(c.position);
      });
      lab.position.set(0, 2.15, -1.2); lab.scale.setScalar(pop(t, 0.2, 0.5));
      sunAt(scene, V(0, 1, 0), 5, [-2, 6, 5], 40);
      const k = easeInOut(range(t, 0, 3.5));
      placeV(c, [lerp(-2.6, 1.6, k), 1.8, lerp(3.4, 3.6, k)], [lerp(-1.8, 0.8, k), 1.2, -0.5], 1.5);
      lab.lookAt(c.position);
      return { dof: { focus: 3.2, aperture: 0.0005, maxblur: 0.004 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 12: and someone drew a sleigh on the radar board ============
function shotBoard({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.55, 0.45);
  scene.add(opsRoom());
  const pb = plotBoard(3.2, 1.9); pb.position.set(0, 1.95, -0.8); scene.add(pb);
  const h = airman(0x4a6a8e, 0x15100c, 0x9a6648); h.root.position.set(1.05, 0, -0.35); h.root.rotation.y = -2.6; scene.add(h.root); serviceCap(h);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xd8262a })); scene.add(pen);
  scene.userData.key.color.set(0xd8e4ff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const prog = range(t, 0.2, 2.4);
      pb.tex.redraw(prog);
      standPose(h, t, { neck: [0.0, 0.0, 0] });
      // hand follows the sleigh drawing
      const W = 3.2, H = 1.9; const u = 0.62 - 0.32 * prog, vv = 0.48;
      const hp = V(-W / 2 + u * W + 0.25, 1.95 + H / 2 - vv * H + 0.05 * Math.sin(t * 14), -0.76);
      ikArm(h, 'l', hp, V(1.6, 0.8, 0.2), V(0, 0, -1));
      h.root.updateMatrixWorld(true);
      pen.position.copy(h.j.lWr.getWorldPosition(V(0, 0, 0))).add(V(0, 0, -0.04)); pen.rotation.x = Math.PI / 2;
      sunAt(scene, V(0, 1.5, 0), 4, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 2.73));
      placeV(c, [lerp(-0.6, -0.3, k), lerp(1.8, 1.9, k), lerp(3.9, 3.3, k)], [lerp(0.1, 0.2, k), 1.8, -0.8], 1.6);
      return { dof: { focus: c.position.distanceTo(V(0.2, 1.9, -0.8)), aperture: 0.0005, maxblur: 0.004 }, bloom: 0.55 };
    },
  };
}

// ============ SHOT 13: in 1958 NORAD took over, and it never stopped ============
function shotYears({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x050a1c, 0x0c1634, 0x1c2a58, 0x050a1c); hideGround(scene); lights(scene, 0.35, 0.3);
  scene.userData.sky.add(starField(900, 70, 5));
  const gb = globe(1.2, { axis: false }); gb.position.set(-0.7, 1.4, 0); gb.tilt.rotation.z = 0.35; scene.add(gb);
  const blip = new THREE.Group(); const bd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4a3a, toneMapped: false })); blip.add(bd); const bg = glowSprite(0xff5a3a, 0.6); blip.add(bg); scene.add(blip);
  const trail = []; for (let i = 0; i < 40; i++) { const s = glowSprite(0xffb070, 0.12); scene.add(s); trail.push(s); }
  const yr = card(1.5, 0.62, (g, W, H, y = 1958) => { g.fillStyle = '#ffc83a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${H * 0.72}px Cap, sans-serif`; g.fillText(String(y), W / 2, H * 0.76); }, { px: 512, emissive: true });
  yr.position.set(1.35, 1.75, 0.2); scene.add(yr);
  const nl = label('NORAD TAKES OVER', 1.5, 0.22, '#ffffff', '#1a1a1a'); nl.position.set(1.35, 1.25, 0.2); scene.add(nl);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      gb.spin.rotation.y = t * 0.5;
      const orbit = (tt) => { const a = tt * 2.2; return V(-0.7 + Math.cos(a) * 1.45, 1.4 + Math.sin(a * 0.5) * 0.35 + 0.1, Math.sin(a) * 1.45); };
      blip.position.copy(orbit(t)); bg.material.opacity = 0.7 + 0.3 * Math.sin(t * 10);
      trail.forEach((s, i) => { s.position.copy(orbit(t - (i + 1) * 0.025)); s.material.opacity = 0.7 * (1 - i / 40); });
      const y = Math.round(lerp(1958, 2026, easeIn(range(t, 1.7, 4.2))));
      if (yr.userData.y !== y) { yr.tex.redraw(y); yr.userData.y = y; }
      yr.scale.setScalar(pop(t, 0.1, 0.4)); nl.scale.setScalar(pop(t, 0.9, 1.2));
      sunAt(scene, V(0, 1.4, 0), 3, [-3, 4, 5], 30);
      const k = easeInOut(range(t, 0, 4.47));
      placeV(c, [lerp(0.6, 0.35, k), lerp(1.8, 1.6, k), lerp(5.8, 5.0, k)], [0.3, 1.5, 0], 1.6);
      yr.lookAt(c.position); nl.lookAt(c.position);
      return { dof: { focus: 5, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 14: now more than 1,000 volunteers answer hundreds of thousands of calls ============
function shotHall({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.65, 0.45);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x5a626c, roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const r = rng(11); const people = [];
  const cloths = [0x3e5f86, 0xd8262a, 0x2f9a5a, 0x6a4ab0, 0xe8b04a, 0x34507a, 0xf2f4f6];
  const skins = [0xd9a07a, 0x9a6648, 0xe8b090, 0xc98d6a, 0x7a4a30];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const x = -4 + i * 2, z = -row * 2.2;
    const dk = desk(1.6, 0.7, 0xe8e2d4); dk.position.set(x, 0, z); scene.add(dk);
    for (const dx of [-0.4, 0.4]) {
      const h = makeHuman('plain', { cloth: cloths[Math.floor(r() * cloths.length)], hair: [0x2a1a12, 0x15100c, 0x8a5a2a, 0xc8a060][Math.floor(r() * 4)], beard: false, shoes: true, skin: skins[Math.floor(r() * skins.length)], longHair: r() < 0.4 });
      h.root.position.set(x + dx, 0, z - 0.62); scene.add(h.root);
      if (r() < 0.5) xmasHat(h);
      const ph = rotaryPhone(r() < 0.5 ? 0xd8262a : 0x1a1a1a, 1.2); ph.position.set(x + dx + 0.25, dk.top, z); ph.handset.scale.setScalar(1.2); scene.add(ph); scene.add(ph.handset);
      people.push({ h, ph, ph0: r() * 6 });
    }
  }
  const l1 = label('1,000+ VOLUNTEERS', 2.2, 0.36, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('100,000s OF CALLS', 2.2, 0.36, '#ffffff', '#d8262a'); scene.add(l2);
  const tr = xmasTree(3.2); tr.position.set(6.5, 0, -2.5); scene.add(tr);
  const cords = [];
  scene.userData.key.color.set(0xe8eeff);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      people.forEach(({ h, ph, ph0 }, i) => {
        sitPose(h, t + ph0, { neck: [0.05, 0.0, 0.1], chest: [0.1, 0, 0] });
        h.setMouth(0.15 + 0.3 * Math.abs(Math.sin(t * 7 + ph0)));
        ph.updateMatrixWorld(true);
        phoneToEar(h, ph.handset, 1, ph.localToWorld(ph.cradle.clone()), 'l');
        if (!ph.userData.c) { ph.cord(ph.handset.localToWorld(V(-0.13, -0.02, 0))); ph.userData.c = 1; }
      });
      sunAt(scene, V(0, 1, -2), 8, [-2, 6, 5], 50);
      const k = easeInOut(range(t, 0, 4.6));
      placeV(c, [lerp(-1.0, 0.6, k), lerp(1.6, 4.2, k), lerp(3.2, 6.6, k)], [lerp(-0.6, 0, k), lerp(1.2, 0.9, k), lerp(-1, -2.4, k)], 1.5);
      c.updateMatrixWorld(true);
      l1.position.copy(c.localToWorld(V(-0.3, 0.5, -2.5))); l1.scale.setScalar(0.45 * pop(t, 0.9, 1.2));
      l2.position.copy(c.localToWorld(V(0.3, 0.28, -2.5))); l2.scale.setScalar(0.45 * pop(t, 2.0, 2.3));
      l1.quaternion.copy(c.quaternion); l2.quaternion.copy(c.quaternion);
      return { dof: { focus: c.position.distanceTo(V(0, 1, -1)), aperture: 0, maxblur: 0 }, bloom: 0.45 };
    },
  };
}

// ============ SHOT 15: 71 years of tracking Santa, all from one wrong number ============
function shotTrophy({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  sky(scene, 0x2a1a40, 0x40306a, 0x6a5aa0, 0x2a2040); hideGround(scene); studioFloor(scene, 0x3a3460); lights(scene, 0.5, 0.5);
  const pd = podium(1.1); scene.add(pd);
  const ph = rotaryPhone(0xd8262a, 2.2); ph.position.copy(pd.tops[1]); scene.add(ph); ph.handset.scale.setScalar(2.2); scene.add(ph.handset);
  ph.updateMatrixWorld(true); ph.handset.position.copy(ph.localToWorld(ph.cradle.clone())).add(V(0, 0.04, 0)); ph.cord(ph.handset.localToWorld(V(-0.14, -0.02, 0)));
  const sc = radarScope(0.35); sc.position.copy(pd.tops[2]).add(V(0, 0.45, 0)); scene.add(sc);
  const tr = xmasTree(1.0); tr.position.copy(pd.tops[3]); scene.add(tr);
  const cf = confetti(260, [5, 3.5, 3], 9); cf.position.set(0, 0.6, 0); scene.add(cf);
  const l1 = label('71 YEARS', 1.6, 0.5, '#ffc83a', '#1a1a1a'); scene.add(l1);
  const l2 = label('1 WRONG NUMBER', 1.6, 0.3, '#d8262a', '#ffffff'); scene.add(l2);
  const spot = glowSprite(0xfff0c0, 3); spot.position.copy(pd.tops[1]).add(V(0, 0.4, -0.3)); spot.material.opacity = 0.35; scene.add(spot);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cf.update((t % 6) + 0.3);
      sc.tex.redraw(t, { x: 0.3, y: -0.3 }, '');
      ph.rotation.y = Math.sin(t * 0.8) * 0.3; ph.updateMatrixWorld(true);
      ph.handset.position.copy(ph.localToWorld(ph.cradle.clone())).add(V(0, 0.04, 0)); ph.handset.rotation.y = ph.rotation.y;
      l1.position.copy(pd.tops[1]).add(V(0, 1.35, 0.2)); l1.scale.setScalar(pop(t, 0.2, 0.55));
      l2.position.copy(pd.tops[1]).add(V(0, 0.95, 0.4)); l2.scale.setScalar(pop(t, 2.7, 3.0));
      sunAt(scene, V(0, 1, 0), 3, [-2, 6, 5], 30);
      const k = easeInOut(range(t, 0, 5.03));
      placeV(c, [lerp(-0.4, 0.3, k), lerp(1.5, 1.6, k), lerp(5.6, 4.8, k)], [0, 1.25, 0], 1.6);
      l1.lookAt(c.position); l2.lookAt(c.position);
      return { dof: { focus: c.position.distanceTo(pd.tops[1]), aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 16: end title: a snowy town at night, a red blip crosses the sky ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...NIGHT); hideGround(scene); lights(scene, 0.45, 0.4);
  scene.userData.sky.add(starField(700, 70, 7));
  scene.add(snowWorld(260, 4));
  const r = rng(9);
  [[-4.5, -5, 0xd8604a], [-1.0, -7, 0x5a8ad8], [2.8, -6, 0xe8b04a], [6.2, -5.5, 0x6ab86a]].forEach(([x, z, col], i) => { const hh = house(3, 3, 2.2, col, i); hh.position.set(x, 0, z); hh.rotation.y = (r() - 0.5) * 0.4; scene.add(hh); });
  for (let i = 0; i < 8; i++) { const p = pine(2 + r() * 1.5); p.position.set(-10 + i * 3 + r(), 0, -2.5 - r() * 3); scene.add(p); }
  const sf = snowfall(500, [12, 6, 8], 8, 0.05); sf.position.set(0, 0, 1); scene.add(sf);
  const b = boy(); b.root.position.set(-0.6, 0, 1.2); b.root.rotation.y = 2.6; scene.add(b.root); beanie(b, 0xd8262a); scarf(b, 0x2f9a5a);
  const blip = new THREE.Group(); const bd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4a3a, toneMapped: false })); blip.add(bd); const bg = glowSprite(0xff5a3a, 1.6); blip.add(bg); scene.add(blip);
  const trail = []; for (let i = 0; i < 50; i++) { const s = glowSprite(0xffd090, 0.35); scene.add(s); trail.push(s); }
  scene.userData.key.color.set(0xb8c8ff); scene.environmentIntensity = 0.5;
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sf.update(t);
      const path = tt => V(lerp(-9, 9, tt / 4.5), 5.2 + Math.sin(tt * 0.9) * 0.5, -9);
      blip.position.copy(path(t)); bg.material.opacity = 0.7 + 0.3 * Math.sin(t * 9);
      trail.forEach((s, i) => { s.position.copy(path(t - (i + 1) * 0.04)); s.material.opacity = 0.6 * (1 - i / 50); });
      const lookUp = smooth(range(t, 0.3, 1.2));
      standPose(b, t, { neck: [-0.5 * lookUp, 0.2 - 0.3 * range(t, 0, 4), 0], rSh: [-2.2 * smooth(range(t, 1.2, 1.8)), 0, -0.3], rEl: [-0.2, 0, 0] }); b.setMouth(0.5); b.surprise(1);
      sunAt(scene, V(0, 1, 0), 6, [-3, 6, 5], 40);
      const k = easeInOut(range(t, 0, 4.2));
      placeV(c, [lerp(0.6, 1.2, k), lerp(0.9, 1.1, k), lerp(4.6, 5.4, k)], [lerp(-0.4, -0.1, k), lerp(1.4, 2.4, k), -2], 1.3);
      return { dof: { focus: c.position.distanceTo(V(-0.6, 0.8, 1.2)), aperture: 0.0004, maxblur: 0.004 }, bloom: 0.7 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 6.06, build: shotHook },
  { start: 6.06, end: 9.52, build: shotWrong },
  { start: 9.52, end: 15.81, build: shotPaper },
  { start: 15.81, end: 18.15, build: shotMisprint },
  { start: 18.15, end: 20.35, build: shotDial },
  { start: 20.35, end: 23.67, build: shotRedPhone },
  { start: 23.67, end: 28.69, build: shotAnswer },
  { start: 28.69, end: 30.17, build: shotJoke },
  { start: 30.17, end: 32.42, build: shotCry },
  { start: 32.42, end: 35.47, build: shotHoHo },
  { start: 35.47, end: 38.97, build: shotAirmen },
  { start: 38.97, end: 41.70, build: shotBoard },
  { start: 41.70, end: 46.17, build: shotYears },
  { start: 46.17, end: 50.77, build: shotHall },
  { start: 50.77, end: 55.80, build: shotTrophy },
  { start: 55.80, end: DURATION + 1, build: shotEnd },
];
