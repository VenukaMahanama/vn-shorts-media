import * as THREE from 'three';
import { makeHuman, standArmor } from './human.js';
import { glowSprite, sparks, rippleOverlay, labTable, crookesTube, inductionCoil, blackBox, glowScreen, oilLamp, medal, card, drawXrayHand, xmasTree, curtain, confetti, canvasTex } from './props.js';
import { glowTexture, rng } from './textures.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

export const CAPTIONS = [
  [0.23, 'A faint green'],
  [1.69, 'glow'],
  [2.28, 'in a dark'],
  [3.42, 'room'],
  [4.04, 'led to the very'],
  [5.25, 'first'],
  [5.75, 'Nobel Prize in physics'],
  [8.79, 'In November 1895'],
  [11.29, 'the physicist Wilhelm'],
  [13.06, 'Röntgen'],
  [13.75, 'was testing a glass'],
  [15.47, 'tube in his'],
  [16.54, 'lab'],
  [17.03, 'He wrapped it in black'],
  [18.35, 'cardboard'],
  [18.95, 'and darkened the room'],
  [20.75, 'But nearby'],
  [21.80, 'a coated screen'],
  [23.22, 'began to glow'],
  [24.55, 'Something invisible'],
  [25.76, 'was escaping the tube'],
  [27.08, 'and passing straight'],
  [28.51, 'through the cardboard'],
  [30.06, 'He had no'],
  [30.75, 'idea what it was'],
  [31.95, 'so he called'],
  [33.07, 'it "X"'],
  [33.80, 'for unknown'],
  [34.92, 'Then'],
  [35.33, 'just before Christmas'],
  [36.75, 'his wife Bertha'],
  [37.86, 'held her hand'],
  [38.84, 'in the rays'],
  [39.76, 'The picture showed'],
  [40.73, 'her bones'],
  [41.26, 'and her wedding'],
  [42.13, 'ring'],
  [42.49, 'She reportedly said'],
  [44.04, '"I have seen'],
  [45.02, 'my death."'],
  [45.87, 'Röntgen never patented'],
  [47.43, 'his rays'],
  [48.15, 'In 1901'],
  [48.81, 'they won him'],
  [49.74, 'the first Nobel'],
  [50.79, 'Prize in physics'],
  [51.97, 'all from a glow'],
  [53.12, 'in a dark'],
  [53.86, 'room', 54.63],
  [55.0, 'X-RAYS · 1895', 59.3],
];
export const DURATION = 59.33;
export const FADES = [[20.5, 20.72, 20.8, 21.0]];
const toWorld = (obj, v) => obj.localToWorld(v.clone());
function surfaceHit(scene, target, from, to) {
  scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 10);
  const hits = rc.intersectObject(target, false);
  if (!hits.length) return { point: to.clone(), normal: from.clone().sub(to).normalize() };
  const n = hits[0].face.normal.clone().transformDirection(target.matrixWorld);
  return { point: hits[0].point, normal: n };
}
function idle(t, k = 1) { return Math.sin(t * 1.6) * 0.012 * k; }

// relaxed standing pose
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}


// ======================================================================
// 2026-12-11: "The Green Glow That Won the First Nobel Prize" (Röntgen)
// ======================================================================
const ROENTGEN = { cloth: 0x2b2e38, hair: 0x6a5a4a, beard: 0x54402e, fullBeard: true, shoes: true, collar: 0xf4f1ea, tie: 0x15151a };
const BERTHA = { shirt: false, cloth: 0x6a2a3e, hair: 0x5a3a22, beard: false, longHair: true, skirt: 0x5a2232, shoes: true, collar: 0xf4efe6 };
const TABLE_H = 0.85;
const TUBE_POS = V(-0.12, TABLE_H + 0.1125, 0.02);
const SCREEN_POS = V(0.52, TABLE_H, 0.12);

// lerp a stage between lit (0) and dark room (1)
function setDark(scene, k) {
  const u = scene.userData.sky.material.uniforms;
  if (!scene.userData.base) {
    scene.userData.base = {
      sky: ['top', 'mid', 'horizon', 'floorC'].map(n => u[n].value.clone()),
      lights: [], env: scene.environmentIntensity,
    };
    scene.traverse(o => { if (o.isLight && !o.userData.keep) scene.userData.base.lights.push([o, o.intensity]); });
  }
  const B = scene.userData.base;
  const dark = [0x04060c, 0x060912, 0x0a0f1c, 0x080b14].map(c => new THREE.Color(c));
  ['top', 'mid', 'horizon', 'floorC'].forEach((n, i) => u[n].value.copy(B.sky[i]).lerp(dark[i], k));
  for (const [l, I] of B.lights) l.intensity = I * lerp(1, 0.06, k);
  scene.environmentIntensity = B.env * lerp(1, 0.12, k);
}
function keepLights(o) { o.traverse(c => { if (c.isLight) c.userData.keep = true; }); }

// pose helpers
function handsOn(h, l, r, pole = 0.6) {
  h.root.updateMatrixWorld(true);
  if (l) ikArm(h, 'l', l, h.root.localToWorld(V(pole, 0.9, -0.5)), V(0, 0, 1));
  if (r) ikArm(h, 'r', r, h.root.localToWorld(V(-pole, 0.9, -0.5)), V(0, 0, 1));
}
function blink(t, seed = 0) { const p = (t + seed) % 3.7; return p < 0.12 ? 1 : 0; }

// the whole lab: table, tube, coil, lamp, screen and Röntgen behind the table
function lab(makeStage, { sun = 2.3, shadowSize = 2.2, sunDir = [-2.5, 6, 4], screen = true, boxed = false } = {}) {
  const scene = makeStage({ shadowSize, sunDir, sun });
  const table = labTable(); scene.add(table);
  const tube = crookesTube(); tube.position.copy(TUBE_POS); scene.add(tube);
  const coil = inductionCoil(); coil.position.set(-0.55, TABLE_H, -0.12); coil.rotation.y = 0.3; scene.add(coil);
  const lamp = oilLamp(); lamp.position.set(0.25, TABLE_H, -0.24); scene.add(lamp);
  const scr = glowScreen(); scr.position.copy(SCREEN_POS); scr.rotation.y = -0.55; if (screen) scene.add(scr);
  keepLights(scr);
  const bx = blackBox(); bx.position.set(TUBE_POS.x, TUBE_POS.y - 0.0, TUBE_POS.z); bx.visible = boxed; scene.add(bx);
  const man = makeHuman('plain', ROENTGEN); man.root.position.set(-0.1, 0, -0.68); scene.add(man.root);
  // wires from coil to tube ends
  const wireM = new THREE.MeshStandardMaterial({ color: 0x8a3a20, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const a = coil.localToWorld(V(s * 0.12, 0.28, 0)), b = TUBE_POS.clone().add(V(s * 0.235, 0, 0));
    const mid = a.clone().lerp(b, 0.5).add(V(0, 0.12, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.updateMatrixWorld(true);
    const w = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.004, 6), wireM); w.castShadow = true; scene.add(w);
  }
  return { scene, table, tube, coil, lamp, scr, bx, man };
}

// ============ SHOT 1: hook. A dark room, a green glow ============
function shotHook({ makeStage }) {
  const L = lab(makeStage, { boxed: true });
  const { scene, tube, scr, man, lamp } = L;
  setDark(scene, 1); lamp.setOn(0); tube.setGlow(0.0);
  man.root.position.set(0.15, 0, -0.62); man.root.rotation.y = 0.35;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = 0.55 + 0.45 * smooth(range(t, 0.1, 1.6)) + Math.sin(t * 7) * 0.03;
      scr.setGlow(g);
      standPose(man, t, { neck: [0.1, 0.45, 0], head: [0.05, 0.15, 0] });
      handsOn(man, V(0.45, TABLE_H + 0.04, -0.32), V(-0.05, TABLE_H + 0.04, -0.3));
      man.setMouth(0.15 * smooth(range(t, 1.2, 2)));
      const k = easeInOut(range(t, 0, 4.04));
      const sc = scr.localToWorld(scr.center.clone());
      place(c, [lerp(1.4, 0.95, k), lerp(1.35, 1.22, k), lerp(2.1, 1.25, k)], [lerp(0.25, 0.42, k), lerp(1.15, 1.08, k), sc.z - 0.1]);
      return { dof: { focus: c.position.distanceTo(sc), aperture: 0.004, maxblur: 0.01 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 2: the first Nobel Prize (gold medal) ============
function shotMedal({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  const m = medal(0.3); m.position.set(0, 1.4, 0); scene.add(m);
  const sp = sparks(90, { speed: 0.35, spread: 2, gravity: 0, life: 2.5, size: 0.03, seed: 8, dir: V(0, 0.3, 1), color: [1, 0.85, 0.4] });
  sp.position.set(0, 1.4, 0.05); scene.add(sp);
  const glints = [0, 1, 2].map(i => { const g = glowSprite(0xfff2c0, 0.15); scene.add(g); return g; });
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      m.rotation.y = lerp(-1.4, 0.18, easeOut(range(t, 0, 2.2))) + Math.sin(t * 0.8) * 0.06;
      m.rotation.z = Math.sin(t * 0.6) * 0.04;
      m.position.y = 1.4 + Math.sin(t * 1.2) * 0.015;
      sp.update(((t + 0.6) % 2.4));
      glints.forEach((g, i) => { const a = t * 0.9 + i * 2.1; g.position.set(Math.cos(a) * 0.28, 1.4 + Math.sin(a) * 0.28, 0.05); g.material.opacity = 0.5 + 0.5 * Math.sin(t * 4 + i); });
      const k = easeInOut(range(t, 0, 4.75));
      place(c, [lerp(0.25, 0.08, k), lerp(1.55, 1.48, k), lerp(1.75, 1.35, k)], [0, 1.47, 0]);
      return { dof: { focus: c.position.distanceTo(m.position), aperture: 0.006, maxblur: 0.01 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 3: November 1895, the physicist in his lab ============
function shotLab({ makeStage }) {
  const L = lab(makeStage);
  const { scene, tube, scr, man, lamp } = L;
  lamp.setOn(0.8);
  const cal = card(0.42, 0.52, (g, W, H) => {
    g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b5302a'; g.fillRect(0, 0, W, H * 0.24);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 64px Cap, sans-serif'; g.fillText('NOVEMBER', W / 2, H * 0.17);
    g.fillStyle = '#222'; g.font = '700 150px Cap, sans-serif'; g.fillText('1895', W / 2, H * 0.62);
    g.fillStyle = '#555'; g.font = '700 46px Cap, sans-serif'; g.fillText('WÜRZBURG', W / 2, H * 0.86);
  }, { frame: 'wood' });
  cal.position.set(0.95, 1.45, -1.0); cal.rotation.y = -0.35; scene.add(cal);
  const easel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), materials().woodDark); easel.position.set(0.95, 0.6, -1.03); easel.castShadow = true; scene.add(easel);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      tube.setGlow(0);
      // he reaches to adjust the tube, then looks up
      const reach = smooth(range(t, 0.6, 1.8)) * (1 - smooth(range(t, 3.4, 4.4)));
      standPose(man, t, { spine: [0.12 * reach, 0, 0], neck: [0.25 * reach + 0.05, -0.1, 0], head: [0.1, 0, 0] });
      man.setMouth(0);
      handsOn(man, V(0.2, TABLE_H + 0.04, -0.3), tube.position.clone().add(V(-0.12 + 0.04 * Math.sin(t * 2) * reach, 0.07 * reach + 0.02, -0.05 * (1 - reach) - 0.06)).lerp(V(-0.35, TABLE_H + 0.04, -0.3), 1 - reach));
      const k = easeInOut(range(t, 0, 4.96));
      place(c, [lerp(-0.9, -0.45, k), lerp(1.5, 1.42, k), lerp(2.6, 2.25, k)], [lerp(0.05, 0.12, k), 1.12, -0.2]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.2, -0.3)), aperture: 0.0018, maxblur: 0.006 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 4: testing the glass tube (it glows) ============
function shotTube({ makeStage }) {
  const L = lab(makeStage, { shadowSize: 1.4 });
  const { scene, tube, coil, man, lamp } = L;
  lamp.setOn(0.8);
  const zap = [0, 1, 2].map(i => { const s = sparks(25, { speed: 0.25, spread: 1.5, gravity: 0, life: 0.25, size: 0.012, seed: 30 + i, color: [0.6, 0.7, 1] }); s.position.copy(coil.localToWorld(V(0, 0.28, 0))); scene.add(s); return s; });
  scene.updateMatrixWorld(true);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      const on = smooth(range(t, 0.5, 1.2));
      tube.setGlow(on * (0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 13)));
      zap.forEach((s, i) => s.update(on > 0.1 ? (t * 3 + i * 0.33) % 1 * 0.3 : -1));
      standPose(man, t, { spine: [0.22, 0, 0], neck: [0.35, -0.15, 0], head: [0.1, -0.1, 0] });
      man.setMouth(0.25 * on);
      handsOn(man, V(0.12, TABLE_H + 0.04, -0.28), V(-0.42, TABLE_H + 0.04, -0.25));
      const k = easeInOut(range(t, 0, 3.28));
      place(c, [lerp(0.2, 0.08, k), lerp(1.3, 1.22, k), lerp(1.15, 0.9, k)], [TUBE_POS.x - 0.05, TUBE_POS.y + 0.12, TUBE_POS.z - 0.2]);
      return { dof: { focus: c.position.distanceTo(TUBE_POS), aperture: 0.012, maxblur: 0.012 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 5: he wraps it in black cardboard ============
function shotBox({ makeStage }) {
  const L = lab(makeStage, { shadowSize: 1.6, boxed: true });
  const { scene, tube, bx, man, lamp } = L;
  lamp.setOn(0.8);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const d = easeInOut(range(t, 0.1, 1.3));
      bx.position.y = TUBE_POS.y + lerp(0.42, 0, d);
      tube.setGlow(0.9);
      standPose(man, t, { spine: [0.18, 0, 0], neck: [0.3, 0, 0], head: [0.1, 0, 0] });
      man.setMouth(0);
      scene.updateMatrixWorld(true);
      const yT = bx.position.y + 0.02;
      handsOn(man, V(TUBE_POS.x + 0.24, yT, TUBE_POS.z - 0.04), V(TUBE_POS.x - 0.24, yT, TUBE_POS.z - 0.04));
      const k = easeInOut(range(t, 0, 1.92));
      place(c, [lerp(0.55, 0.45, k), lerp(1.45, 1.38, k), lerp(1.4, 1.2, k)], [TUBE_POS.x, 1.12, -0.15]);
      return { dof: { focus: c.position.distanceTo(TUBE_POS), aperture: 0.004, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 6: and darkened the room ============
function shotDarken({ makeStage }) {
  const L = lab(makeStage, { boxed: true });
  const { scene, tube, man, lamp, scr } = L;
  keepLights(lamp);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      const off = smooth(range(t, 0.5, 1.5));
      lamp.setOn(0.9 * (1 - off));
      setDark(scene, off);
      scr.setGlow(0);
      standPose(man, t, { spine: [0.1, 0, 0], neck: [0.2, -0.3, 0], head: [0.1, -0.15, 0] });
      handsOn(man, lamp.position.clone().add(V(0.03, 0.12 - 0.03 * off, 0.02)), V(-0.4, TABLE_H + 0.04, -0.3));
      const k = easeInOut(range(t, 0, 1.8));
      place(c, [lerp(-0.6, -0.5, k), lerp(1.4, 1.45, k), lerp(1.8, 1.7, k)], [0.08, 1.15, -0.3]);
      return { dof: { focus: 2.0, aperture: 0.002, maxblur: 0.006 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 7: But nearby, a coated screen began to glow ============
function shotScreenGlow({ makeStage }) {
  const L = lab(makeStage, { boxed: true });
  const { scene, man, lamp, scr } = L;
  setDark(scene, 1); lamp.setOn(0);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const g = smooth(range(t, 0.9, 2.6));
      scr.setGlow(g * (0.9 + 0.1 * Math.sin(t * 9)));
      const turn = smooth(range(t, 1.6, 2.4));
      standPose(man, t, { neck: [0.05, lerp(0, 0.65, turn), 0], head: [0.0, lerp(0, 0.25, turn), 0], chest: [0, 0.15 * turn, 0] });
      man.setMouth(0.55 * smooth(range(t, 2.4, 2.9)));
      handsOn(man, V(0.25, TABLE_H + 0.04, -0.3), V(-0.42, TABLE_H + 0.04, -0.3));
      const k = easeInOut(range(t, 0, 3.8));
      const sc = scr.localToWorld(scr.center.clone());
      // start on him in the dark, pan to the glowing screen
      place(c, [lerp(0.0, 0.25, k), lerp(1.45, 1.3, k), lerp(1.7, 1.45, k)], [lerp(-0.1, sc.x - 0.1, smooth(range(t, 0.6, 2.4))), lerp(1.4, 1.15, k), -0.2]);
      return { dof: { focus: c.position.distanceTo(sc), aperture: 0.003, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 8: something invisible passes through the cardboard ============
function rayStream(n, from, to, spreadAng, seed = 4) {
  const r = rng(seed);
  const tex = glowTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.022, map: tex, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  pts.frustumCulled = false;
  const axis = to.clone().sub(from); const L = axis.length(); axis.normalize();
  const up = V(0, 1, 0), side = new THREE.Vector3().crossVectors(axis, up).normalize(), up2 = new THREE.Vector3().crossVectors(side, axis);
  const P = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * spreadAng; P.push({ d: axis.clone().addScaledVector(side, Math.cos(a) * rr).addScaledVector(up2, Math.sin(a) * rr).normalize(), ph: r(), sp: 0.85 + r() * 0.3 }); }
  pts.update = (t, speed = 0.35, amt = 1) => {
    for (let i = 0; i < n; i++) {
      const q = P[i]; const f = ((t * speed * q.sp / L) + q.ph) % 1; const d = f * L * 1.08;
      const p = from.clone().addScaledVector(q.d, d);
      pos.set([p.x, p.y, p.z], i * 3);
      const a = amt * Math.min(1, f * 8) * Math.min(1, (1 - f) * 6) * 1.6;
      col.set([0.55 * a, 0.7 * a, 1.0 * a], i * 3);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return pts;
}
function shotRays({ makeStage }) {
  const L = lab(makeStage, { boxed: true });
  const { scene, man, lamp, scr, bx, tube } = L;
  setDark(scene, 1); lamp.setOn(0);
  // see-through cardboard for this shot only
  bx.mesh.material = bx.mesh.material.clone(); bx.mesh.material.transparent = true; bx.mesh.material.opacity = 0.62; bx.mesh.material.depthWrite = false;
  bx.traverse(o => { if (o.isMesh) o.castShadow = false; });
  scene.updateMatrixWorld(true);
  const sc = scr.localToWorld(scr.center.clone());
  const rays = rayStream(420, TUBE_POS.clone().add(V(0.05, 0.02, 0)), sc, 0.1, 6); scene.add(rays);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.068, 48), new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  scene.add(ring);
  const dir = sc.clone().sub(TUBE_POS).normalize();
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      tube.setGlow(0.9 + 0.1 * Math.sin(t * 29));
      rays.update(t, 0.16, smooth(range(t, 0, 0.6)));
      scr.setGlow(0.95 + 0.05 * Math.sin(t * 9));
      // a ring wave that passes through the box wall (slow motion)
      const f = (t * 0.32) % 1;
      ring.position.copy(TUBE_POS).addScaledVector(dir, f * TUBE_POS.distanceTo(sc));
      ring.lookAt(sc); ring.scale.setScalar(1 + f * 1.6); ring.material.opacity = 0.7 * Math.sin(f * Math.PI);
      standPose(man, t, { neck: [0.1, 0.6, 0], head: [0, 0.25, 0], chest: [0, 0.15, 0] });
      man.setMouth(0.4);
      handsOn(man, V(0.25, TABLE_H + 0.04, -0.3), V(-0.42, TABLE_H + 0.04, -0.3));
      // ride along the rays, from the box to the screen
      const k = easeInOut(range(t, 0, 5.5));
      const p = TUBE_POS.clone().lerp(sc, lerp(0.15, 0.7, k));
      const s = shake(t, 0.6, 3);
      place(c, [p.x - 0.12 + s[0], p.y + 0.16 + s[1], p.z + lerp(0.75, 0.55, k)], [p.x + 0.12, p.y + 0.02, p.z - 0.05]);
      return { dof: { focus: c.position.distanceTo(p), aperture: 0.004, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 9: he called it X, for unknown ============
function shotChalk({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5, sunDir: [-3, 6, 4] });
  const draw = (g, W, H, k = 0) => {
    g.fillStyle = '#23332b'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect((i * 131) % W, (i * 71) % H, 120, 40); }
    g.strokeStyle = '#f4f4ee'; g.lineCap = 'round'; g.lineWidth = 26;
    const s1 = clamp(k * 3), s2 = clamp(k * 3 - 1), s3 = clamp(k * 3 - 2);
    const x0 = W * 0.32, y0 = H * 0.18, x1 = W * 0.62, y1 = H * 0.82;
    if (s1 > 0) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(lerp(x0, x1, s1), lerp(y0, y1, s1)); g.stroke(); }
    if (s2 > 0) { g.beginPath(); g.moveTo(x1, y0); g.lineTo(lerp(x1, x0, s2), lerp(y0, y1, s2)); g.stroke(); }
    if (s3 > 0) { g.globalAlpha = s3; g.fillStyle = '#f4f4ee'; g.font = '700 150px Cap, sans-serif'; g.fillText('= ?', W * 0.68, H * 0.62); g.globalAlpha = 1; }
  };
  const board = card(1.5, 0.95, draw, { frame: 'wood', px: 768 });
  board.position.set(0.1, 1.45, 0); scene.add(board);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 0.05), materials().woodDark); leg.position.set(0.1 + s * 0.7, 0.97, -0.04); leg.castShadow = true; scene.add(leg); }
  const man = makeHuman('plain', ROENTGEN); man.root.position.set(-0.95, 0, 0.45); man.root.rotation.y = 0.55; scene.add(man.root);
  const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), new THREE.MeshStandardMaterial({ color: 0xffffff })); scene.add(chalk);
  const c = cam(36);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const k = range(t, 0.2, 3.6);
      const kk = Math.round(k * 60) / 60; if (kk !== last) { board.tex.redraw(kk); last = kk; }
      // which stroke is being drawn -> where the chalk is
      const W = 1.5, H = 0.95, bx = board.position.x - W / 2, by = board.position.y + H / 2;
      const s1 = clamp(k * 3), s2 = clamp(k * 3 - 1), s3 = clamp(k * 3 - 2);
      let u, v;
      if (k * 3 < 1) { u = lerp(0.32, 0.62, s1); v = lerp(0.18, 0.82, s1); } else if (k * 3 < 2) { u = lerp(0.62, 0.32, s2); v = lerp(0.18, 0.82, s2); } else { u = lerp(0.7, 0.88, s3); v = 0.55 + 0.05 * Math.sin(s3 * 12); }
      const scratch = smooth(range(t, 3.7, 4.2));
      const P = V(bx + u * W, by - v * H, 0.06).lerp(V(-0.6, 1.25, 0.75), scratch);
      standPose(man, t, { chest: [0, 0.25, 0], neck: [0, 0.25 * (1 - scratch), 0], head: [0.05, 0.2 - 0.3 * scratch, 0.15 * scratch] });
      man.root.updateMatrixWorld(true);
      ikArm(man, 'r', P.clone(), man.root.localToWorld(V(-0.8, 1.0, -0.4)), V(0, 0, -1));
      const head = man.j.head.getWorldPosition(V(0, 0, 0));
      if (scratch > 0) ikArm(man, 'l', head.clone().add(V(0.05, 0.12 + 0.02 * Math.sin(t * 25), -0.03)), man.root.localToWorld(V(0.8, 1.7, 0.0)), V(0, 1, 0));
      man.setMouth(0.15 + 0.25 * scratch);
      scene.updateMatrixWorld(true);
      chalk.position.copy(man.j.rWr.localToWorld(V(0, -0.1, 0.04))); chalk.visible = scratch < 0.5;
      const kc = easeInOut(range(t, 0, 4.86));
      place(c, [lerp(-0.6, -0.4, kc), lerp(1.5, 1.45, kc), lerp(3.2, 2.9, kc)], [-0.15, 1.35, 0]);
      return { dof: { focus: 2.9, aperture: 0.0015, maxblur: 0.005 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 10: just before Christmas, Bertha holds her hand in the rays ============
function shotBertha({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5, sunDir: [-2, 6, 4] });
  const table = labTable(1.2, 0.7); scene.add(table);
  const plate = card(0.3, 0.24, (g, W, H) => { g.fillStyle = '#2b2620'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a7350'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }, { px: 256 });
  plate.rotation.x = -Math.PI / 2; plate.position.set(-0.05, TABLE_H + 0.006, 0.05); scene.add(plate);
  const tube = crookesTube(); tube.position.set(-0.05, TABLE_H + 0.5, 0.05); scene.add(tube);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8), materials().steelDark); pole.position.set(-0.05, TABLE_H + 0.15, -0.2); scene.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 8), materials().steelDark); arm.rotation.x = Math.PI / 2; arm.position.set(-0.05, TABLE_H + 0.4, -0.08); scene.add(arm);
  const tree = xmasTree(1.5); tree.position.set(-1.25, 0, -0.9); scene.add(tree);
  const wife = makeHuman('plain', BERTHA); wife.root.position.set(-0.3, 0, -0.55); wife.root.rotation.y = 0.15; scene.add(wife.root);
  const man = makeHuman('plain', ROENTGEN); man.root.position.set(0.55, 0, -0.45); man.root.rotation.y = -0.5; scene.add(man.root);
  const snow = confetti(120, [5, 3, 1.2], 9); snow.children.forEach(m => { m.material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); m.scale.setScalar(0.6); }); snow.position.set(0, 0, -1.6); scene.add(snow);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      snow.update(t + 1);
      const reach = easeInOut(range(t, 1.4, 2.6));
      tube.setGlow(smooth(range(t, 2.8, 3.4)) * (0.85 + 0.1 * Math.sin(t * 27)));
      standPose(wife, t + 1, { spine: [0.12 * reach, 0, 0], neck: [0.2 + 0.2 * reach, 0, 0], head: [0.05, 0, 0] });
      wife.root.updateMatrixWorld(true);
      const rest = wife.root.localToWorld(V(-0.25, 0.85, 0.05));
      ikArm(wife, 'r', rest.lerp(V(-0.05, TABLE_H + 0.05, 0.03), reach), wife.root.localToWorld(V(-0.7, 1.0, -0.5)), V(0, -1, 0.2));
      wife.setMouth(0.1 + 0.15 * Math.max(0, Math.sin(t * 6)) * (1 - reach));
      standPose(man, t, { neck: [0.15, 0.25, 0], head: [0.1, 0.1, 0] });
      handsOn(man, V(0.3, TABLE_H + 0.04, -0.15), null);
      man.setMouth(0.2 * Math.max(0, Math.sin(t * 5)) * (1 - reach));
      const k = easeInOut(range(t, 0, 4.84));
      place(c, [lerp(0.7, 0.45, k), lerp(1.55, 1.5, k), lerp(2.6, 2.15, k)], [lerp(-0.2, -0.1, k), 1.15, -0.2]);
      return { dof: { focus: c.position.distanceTo(V(-0.1, 1.1, -0.2)), aperture: 0.0018, maxblur: 0.006 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 11: the picture: bones and a wedding ring ============
function shotXray({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  setDark(scene, 0.9);
  const img = card(0.6, 0.78, (g, W, H, k) => drawXrayHand(g, W, H, k), { emissive: true, frame: 0x3a2e22, px: 600 });
  img.position.set(0, 1.4, 0); scene.add(img);
  const ringGlow = glowSprite(0xffffff, 0.08); scene.add(ringGlow);
  const c = cam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const k = Math.round(smooth(range(t, 0.1, 1.0)) * 30) / 30; if (k !== last) { img.tex.redraw(k); last = k; }
      img.rotation.y = lerp(-0.25, 0.05, easeOut(range(t, 0, 2.7)));
      scene.updateMatrixWorld(true);
      // ring position on the drawing (see drawXrayHand): fingers[3] -> approx uv
      const ringW = img.face.localToWorld(V(0.0686, 0.0936, 0.01));
      ringGlow.position.copy(ringW); ringGlow.material.opacity = smooth(range(t, 1.3, 1.8)) * (0.6 + 0.4 * Math.sin(t * 5));
      const kk = easeInOut(range(t, 0, 2.73));
      const p = V(0, 1.4, 0).lerp(ringW, smooth(range(t, 1.2, 2.7)) * 0.8);
      place(c, [lerp(0.15, p.x + 0.05, kk), lerp(1.4, p.y + 0.02, kk), lerp(1.55, 0.75, kk)], [p.x, p.y, 0]);
      return { dof: { focus: c.position.distanceTo(p), aperture: 0.002, maxblur: 0.006 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 12: "I have seen my death." ============
function shotShock({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [-2, 5, 5] });
  const wife = makeHuman('plain', BERTHA); scene.add(wife.root);
  const tree = xmasTree(1.5); tree.position.set(1.0, 0, -1.6); scene.add(tree);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      const shock = smooth(range(t, 1.2, 1.7));
      const tr = Math.sin(t * 21) * 0.01 * shock;
      standPose(wife, t, { spine: [-0.06 * shock, 0, 0], neck: [-0.12 * shock + tr, -0.1, 0], head: [-0.08 * shock, -0.05, tr] });
      wife.root.updateMatrixWorld(true);
      // hand comes up to her mouth
      ikArm(wife, 'l', wife.root.localToWorld(V(0.02, 1.55, 0.2)).lerp(wife.root.localToWorld(V(0.25, 0.85, 0.05)), 1 - shock), wife.root.localToWorld(V(0.6, 1.0, -0.3)), V(0, 1, 0));
      wife.setMouth(0.25 + 0.6 * shock); wife.surprise(shock);
      const k = easeInOut(range(t, 0, 3.38));
      const s = shake(t, 0.4 + 1.2 * shock, 5);
      place(c, [lerp(-0.25, -0.12, k) + s[0], lerp(1.68, 1.66, k) + s[1], lerp(1.15, 0.78, k)], [0.0, 1.6, 0]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.62, 0.1)), aperture: 0.005, maxblur: 0.01 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 13: Röntgen never patented his rays ============
function shotPatent({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-2, 6, 4] });
  const table = labTable(1.2, 0.7); scene.add(table);
  const doc = card(0.36, 0.48, (g, W, H, k = 0) => {
    g.fillStyle = '#f2ead6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a2a2a'; g.textAlign = 'center'; g.font = '700 70px Cap, sans-serif'; g.fillText('PATENT', W / 2, 110);
    g.font = '700 30px Cap, sans-serif'; g.fillText('X-RAY APPARATUS', W / 2, 160);
    g.fillStyle = '#9a9286'; for (let i = 0; i < 9; i++) g.fillRect(60, 210 + i * 38, W - 120 - (i % 3) * 40, 10);
    if (k > 0) { g.strokeStyle = '#d42a24'; g.lineWidth = 34; g.lineCap = 'round'; const a = clamp(k * 2), b = clamp(k * 2 - 1);
      g.beginPath(); g.moveTo(50, 60); g.lineTo(lerp(50, W - 50, a), lerp(60, H - 60, a)); g.stroke();
      if (b > 0) { g.beginPath(); g.moveTo(W - 50, 60); g.lineTo(lerp(W - 50, 50, b), lerp(60, H - 60, b)); g.stroke(); } }
  }, { px: 512 });
  doc.rotation.x = -Math.PI / 2 + 0.25; doc.position.set(-0.05, TABLE_H + 0.06, -0.05); scene.add(doc);
  const man = makeHuman('plain', ROENTGEN); man.root.position.set(0, 0, -0.62); scene.add(man.root);
  const c = cam(34);
  let last = -1;
  return {
    scene, camera: c,
    update(t) {
      const k = Math.round(range(t, 0.4, 1.3) * 30) / 30; if (k !== last) { doc.tex.redraw(k); last = k; }
      const no = Math.sin(t * 7) * 0.35 * smooth(range(t, 0.3, 0.6)) * (1 - smooth(range(t, 1.8, 2.2)));
      standPose(man, t, { neck: [0.12, no, 0], head: [0.05, no * 0.5, 0] });
      man.setMouth(0.2);
      man.root.updateMatrixWorld(true);
      const push = easeOut(range(t, 0.2, 0.9));
      ikArm(man, 'r', V(-0.25, 1.15, 0.0).lerp(V(-0.2, 1.05, -0.15), push), man.root.localToWorld(V(-0.8, 1.0, -0.4)), V(0, 1, 0.3));
      handsOn(man, V(0.3, TABLE_H + 0.04, -0.3), null);
      const kk = easeInOut(range(t, 0, 2.28));
      place(c, [lerp(0.4, 0.3, kk), lerp(1.5, 1.48, kk), lerp(1.95, 1.7, kk)], [0, 1.22, -0.25]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.2, -0.2)), aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 14: 1901: the first Nobel Prize in physics ============
function shotPrize({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const cur = curtain(8, 4); cur.position.z = -1.4; scene.add(cur);
  const banner = card(1.4, 0.36, (g, W, H) => { g.fillStyle = '#1c3f8a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd34a'; g.textAlign = 'center'; g.font = '700 92px Cap, sans-serif'; g.fillText('NOBEL PRIZE 1901', W / 2, H * 0.68); }, { px: 1024 });
  banner.position.set(0.55, 2.55, -1.3); scene.add(banner);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.6 })); pod.position.y = 0.06; pod.receiveShadow = pod.castShadow = true; scene.add(pod);
  const man = makeHuman('plain', ROENTGEN); man.root.position.set(0, 0.12, 0); scene.add(man.root);
  const md = medal(0.13); scene.add(md);
  const conf = confetti(200, [3, 3, 1.5], 12); scene.add(conf);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      conf.update(t);
      const up = easeOut(range(t, 0.3, 1.2));
      standPose(man, t, { neck: [-0.05, 0, 0], head: [-0.05, 0, 0] });
      man.setMouth(0.35 * up);
      man.root.updateMatrixWorld(true);
      const H = man.root.localToWorld(V(-0.3, 1.25, 0.25)).lerp(man.root.localToWorld(V(-0.32, 1.95, 0.12)), up);
      ikArm(man, 'r', H, man.root.localToWorld(V(-0.9, 1.2, -0.3)), V(0, 0, 1));
      handsOn(man, null, null);
      man.root.updateMatrixWorld(true);
      md.position.copy(man.j.rWr.localToWorld(V(0, -0.06, 0.07))).add(V(0, 0.1, 0)); md.rotation.y = Math.sin(t * 1.5) * 0.25;
      const k = easeInOut(range(t, 0, 3.82));
      place(c, [lerp(0.4, 0.25, k), lerp(1.3, 1.45, k), lerp(3.4, 2.9, k)], [0, 1.5, 0]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.5, 0)), aperture: 0.0015, maxblur: 0.005 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 15: all from a glow in a dark room (+ end title) ============
function shotEnd({ makeStage }) {
  const L = lab(makeStage, { boxed: true });
  const { scene, man, lamp, scr, tube } = L;
  setDark(scene, 1); lamp.setOn(0); tube.setGlow(0.6);
  scene.updateMatrixWorld(true);
  const sc = scr.localToWorld(scr.center.clone());
  const rays = rayStream(260, TUBE_POS.clone(), sc, 0.1, 9); scene.add(rays);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      scr.setGlow(0.95 + 0.05 * Math.sin(t * 8));
      rays.update(t, 0.2, 0.6);
      standPose(man, t, { neck: [0.1, 0.6, 0], head: [0, 0.25, 0], chest: [0, 0.15, 0] });
      man.setMouth(0.1);
      handsOn(man, V(0.25, TABLE_H + 0.04, -0.3), V(-0.42, TABLE_H + 0.04, -0.3));
      const k = easeInOut(range(t, 0, 5.5));
      place(c, [lerp(0.75, 0.2, k), lerp(1.2, 1.7, k), lerp(0.95, 3.0, k)], [lerp(sc.x, 0.15, k), lerp(sc.y, 1.15, k), -0.2]);
      return { dof: { focus: c.position.distanceTo(sc), aperture: lerp(0.004, 0.0015, k), maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.04, build: shotHook },
  { start: 4.04, end: 8.79, build: shotMedal },
  { start: 8.79, end: 13.75, build: shotLab },
  { start: 13.75, end: 17.03, build: shotTube },
  { start: 17.03, end: 18.95, build: shotBox },
  { start: 18.95, end: 20.75, build: shotDarken },
  { start: 20.75, end: 24.55, build: shotScreenGlow },
  { start: 24.55, end: 30.06, build: shotRays },
  { start: 30.06, end: 34.92, build: shotChalk },
  { start: 34.92, end: 39.76, build: shotBertha },
  { start: 39.76, end: 42.49, build: shotXray },
  { start: 42.49, end: 45.87, build: shotShock },
  { start: 45.87, end: 48.15, build: shotPatent },
  { start: 48.15, end: 51.97, build: shotPrize },
  { start: 51.97, end: DURATION + 1, build: shotEnd },
];
