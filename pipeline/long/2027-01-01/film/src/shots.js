import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sparks, cloud, puffs, sunBall, palm, house, grassWorld, snowWorld, snowfall, pine, beanie, scarf, umbrella } from './props.js';
import { crowd } from './tsprops.js';
import { calPage } from './kprops.js';
import { paradeFloat, floatFrame, horse, flowerCarriage, rain, puddleDrops, topHat, orangeTree, flowerBed, materialTile, tweezers, seedMesh, roseVial, roseBloom, stormCloud, bloomMat, scatterBlooms, PAL } from './rprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2027-01-01: "The Rose Parade Was Invented to Brag About the Weather"
// Trend: a storm pushed the 2027 Rose Parade (Pasadena) off New Year's Day to Sat 2 Jan, its first weather postponement.
// Angle: the parade began in 1890 to show off Pasadena's mild winter; today every inch of a float must be natural material.
// Original cartoon people, an original float design and generic props only: no real faces, logos or known characters.
// ======================================================================
export const CAPTIONS = [
  [0.04, 'For the first'],
  [0.97, 'time'],
  [1.40, 'a storm pushed'],
  [2.39, 'the Rose Parade'],
  [3.44, 'off New Year\'s'],
  [4.57, 'Day'],
  [4.99, 'Funny'],
  [5.49, 'because the parade'],
  [6.75, 'was invented to brag'],
  [8.13, 'about the weather'],
  [9.39, 'In 1890'],
  [10.14, 'a Pasadena club'],
  [11.42, 'covered horse carriages'],
  [13.30, 'in flowers'],
  [14.28, 'One member'],
  [15.13, 'Charles Holder'],
  [16.25, 'boasted'],
  [16.91, '"In New York'],
  [18.00, 'people are buried'],
  [19.38, 'in snow'],
  [20.10, 'Here'],
  [20.56, 'our flowers are'],
  [21.67, 'blooming."'],
  [22.46, 'But the brag'],
  [23.53, 'grew into a monster'],
  [25.22, 'Today'],
  [25.70, 'every inch of every'],
  [26.96, 'float must be'],
  [27.87, 'something that grew'],
  [29.19, 'flowers'],
  [30.00, 'leaves'],
  [30.74, 'seeds or bark'],
  [32.04, 'About 18 million'],
  [33.64, 'flowers a year'],
  [35.16, 'Tiny details go'],
  [36.55, 'on seed by seed'],
  [38.02, 'Each rose rides'],
  [39.19, 'in its own'],
  [40.01, 'vial of water'],
  [41.11, 'Underneath'],
  [42.01, 'a steel frame'],
  [43.05, 'and almost a year'],
  [44.37, 'of work'],
  [45.06, 'So this year'],
  [45.89, 'the parade built'],
  [46.88, 'to show off'],
  [47.59, 'winter sunshine'],
  [48.53, 'had to wait'],
  [49.29, 'out the rain'],
  [50.17, 'Even Pasadena can\'t'],
  [51.24, 'always brag about'],
  [52.21, 'the weather', 53.23],
];
export const DURATION = 57.93;
export const FADES = [[22.2, 22.38, 22.46, 22.64]];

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
function stormStage(makeStage, size = 10) {
  const scene = makeStage({ shadowSize: size });
  sky(scene, ...STORM); lights(scene, 0.85, 0.6);
  scene.userData.key.intensity = 0.9; scene.userData.key.color.set(0xd8e0ea);
  scene.environmentIntensity = 0.7;
  return scene;
}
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

// ---------- our own characters ----------
function rosa() { return makeHuman('plain', { cloth: 0xf2c23a, skirt: 0xf2c23a, hair: 0x2a1a12, beard: false, shoes: true, longHair: true, skin: 0xc98d6a }); }
function leo() { return makeHuman('plain', { cloth: 0x2f7fd0, hair: 0x15100c, beard: false, shoes: true, skin: 0x8a5a3c }); }
function gent(c = 0x3a2a4a, hair = 0x6a4a2a) { return makeHuman('plain', { cloth: c, hair, beard: hair, shoes: true, collar: 0xffffff, tie: 0x8a1a1a, skin: 0xe8b090 }); }
function lady1890() { return makeHuman('plain', { cloth: 0xa84a6a, skirt: 0xa84a6a, hair: 0x5a3a22, beard: false, shoes: true, longHair: true, collar: 0xffffff, skin: 0xf0c09a }); }
function volunteer() { return makeHuman('plain', { cloth: 0xffffff, hair: 0x15100c, beard: false, shoes: true, longHair: true, skin: 0x9a6648, collar: 0xd8262a }); }
function welder() { return makeHuman('plain', { cloth: 0x3a4a5a, hair: 0x2a1a12, beard: 0x2a1a12, shoes: true, skin: 0xc98d6a }); }
function umbrellaIn(h, color, side = 'r') { const u = umbrella(color); u.scale.setScalar(0.5); holdIn(h, side, u, [0, -0.05, 0.03]); return u; }

// ---------- a parade street ----------
function street(scene, { wet = false, len = 160, crowds = true, seed = 3 } = {}) {
  hideGround(scene);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 14), new THREE.MeshStandardMaterial({ color: wet ? 0x3a414c : 0x55585f, roughness: wet ? 0.25 : 0.8, metalness: wet ? 0.2 : 0 }));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);
  const lineM = new THREE.MeshBasicMaterial({ color: 0xf2e6a0 });
  for (let x = -len / 2; x < len / 2; x += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.15), lineM); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, 0); scene.add(l); }
  const swM = new THREE.MeshStandardMaterial({ color: wet ? 0x7a7f88 : 0xc8c0b0, roughness: wet ? 0.35 : 0.9 });
  for (const z of [-10, 10]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 6), swM); sw.position.set(0, 0.1, z); sw.receiveShadow = true; scene.add(sw); }
  const bm = [0xf2d8b0, 0xe8b890, 0xd8e0e8, 0xf0e0c8, 0xc8a888];
  const r = rng(seed);
  for (const z of [-17, 17]) for (let x = -len / 2; x < len / 2; x += 9) { const b = house(7, 5, 4 + r() * 4, bm[Math.floor(r() * 5)], 1); b.position.set(x + r() * 2, 0.2, z); b.rotation.y = z > 0 ? Math.PI : 0; scene.add(b); }
  for (const z of [-12.5, 12.5]) for (let x = -len / 2; x < len / 2; x += 8) { const p = palm(7 + r() * 2, Math.floor(r() * 9)); p.position.set(x + 2, 0.2, z); scene.add(p); }
  const C = [];
  if (crowds) for (const z of [-8.5, 8.5]) { const c = crowd(80, [70, 2.2], seed + (z > 0 ? 1 : 2)); c.position.set(0, 0.2, z); c.rotation.y = z > 0 ? Math.PI : 0; scene.add(c); C.push(c); }
  return { road, crowds: C };
}
function umbrellasOver(crowdGroup, n, seed = 2) {
  const r = rng(seed); const cols = [0xd8262a, 0x2f7fd0, 0xffc83a, 0x3a9a5a, 0x8a4ac8, 0x2a2d33];
  const kids = crowdGroup.children.slice(0, n);
  kids.forEach((p, i) => { const u = umbrella(cols[Math.floor(r() * cols.length)]); u.scale.setScalar(0.55); u.position.set(0.15, 0.3, 0); p.add(u); });
}

// ============ SHOT 1: a storm pushed the Rose Parade off New Year's Day ============
function shotStorm({ makeStage }) {
  const scene = stormStage(makeStage, 14);
  const { crowds } = street(scene, { wet: true });
  crowds.forEach(c => umbrellasOver(c, 30));
  const fl = paradeFloat(); fl.position.set(1.5, 0, 0); fl.rotation.y = -0.15; scene.add(fl);
  const cl = stormCloud(4, 5); cl.position.set(0, 16, -8); scene.add(cl);
  const cl2 = stormCloud(3.5, 8); cl2.position.set(-14, 15, -14); scene.add(cl2);
  const rn = rain(2600, [36, 16, 26], 5); rn.position.set(0, 0, 0); scene.add(rn);
  const pd = puddleDrops(80, [24, 12]); scene.add(pd);
  const flash = glowSprite(0xffffff, 60); flash.position.set(-10, 18, -30); flash.material.opacity = 0; scene.add(flash);
  const st = stamp('POSTPONED', 4.6, 1.2); scene.add(st);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(1, 2, 0), 12, [-3, 8, 5], 120);
      rn.update(t); pd.update(t); crowds.forEach(cr => cr.update(t, 0));
      flash.material.opacity = t > 1.3 && t < 1.55 ? 0.8 * (1 - range(t, 1.3, 1.55)) : 0;
      lights(scene, 0.85 + (t > 1.3 && t < 1.5 ? 1.2 : 0), 0.6);
      const k = easeInOut(range(t, 0, 5));
      place(c, [lerp(-9.5, -8, k), lerp(3.0, 2.6, k), lerp(7.2, 6.6, k)], [1, lerp(3.0, 2.9, k), 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      st.position.copy(c.position).addScaledVector(fwd, 6).add(V(0, 0.55, 0)); st.quaternion.copy(c.quaternion); st.rotateZ(0.1);
      popIn(st, t, 3.44, 3.7);
      return { dof: { focus: 13, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 2: funny, because the parade was invented to brag about the weather ============
function sunnyPoster(w = 3.2, h = 2.2) {
  return card(w, h, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3f9ae8'); gr.addColorStop(1, '#bfe6ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(W * 0.26, H * 0.36, H * 0.17, 0, 6.283); g.fill();
    g.strokeStyle = '#ffd34a'; g.lineWidth = H * 0.025; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(W * 0.26 + Math.cos(a) * H * 0.21, H * 0.36 + Math.sin(a) * H * 0.21); g.lineTo(W * 0.26 + Math.cos(a) * H * 0.29, H * 0.36 + Math.sin(a) * H * 0.29); g.stroke(); }
    const cols = ['#d8262a', '#ff5a8a', '#ffd34a', '#ffffff', '#ff8a10'];
    for (let i = 0; i < 60; i++) { const x = (i * 97) % W, y = H * 0.8 + ((i * 37) % (H * 0.18)); g.fillStyle = cols[i % 5]; g.beginPath(); g.arc(x, y, H * 0.03, 0, 6.283); g.fill(); }
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.02; g.textAlign = 'center';
    let f = fitText(g, 'SUNNY WINTERS!', W * 0.5, H * 0.16); g.strokeText('SUNNY WINTERS!', W * 0.7, H * 0.38); g.fillText('SUNNY WINTERS!', W * 0.7, H * 0.38);
    f = fitText(g, 'FLOWERS ALL YEAR', W * 0.5, H * 0.1); g.strokeText('FLOWERS ALL YEAR', W * 0.7, H * 0.55); g.fillText('FLOWERS ALL YEAR', W * 0.7, H * 0.55);
    g.strokeStyle = '#ffffff'; g.lineWidth = H * 0.04; g.strokeRect(0, 0, W, H);
  }, { px: 1024, frame: '#8a5a34' });
}
function shotBrag({ makeStage }) {
  const scene = stormStage(makeStage, 6);
  street(scene, { wet: true, crowds: false, seed: 7 });
  const p = leo(); p.root.position.set(1.4, 0.2, -9.3); p.root.rotation.y = -0.35; scene.add(p.root);
  const u = umbrellaIn(p, 0xd8262a, 'l');
  const post = sunnyPoster(3.4, 2.3); post.position.set(-1.2, 2.2, -11); scene.add(post);
  const legs = new THREE.Group(); const lm = new THREE.MeshStandardMaterial({ color: 0x5a3a22 });
  for (const x of [-2.5, 0.1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), lm); l.position.set(x, 1.1, -11.1); legs.add(l); } scene.add(legs);
  const rn = rain(1800, [14, 8, 8], 6); rn.position.set(0, 0, -9); scene.add(rn);
  const pd = puddleDrops(50, [10, 6], 4); pd.position.set(0, 0.2, -9); scene.add(pd);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, -10), 6, [-3, 8, 5]);
      rn.update(t); pd.update(t);
      const sh = easeOut(range(t, 0.05, 0.35)) * (1 - easeIn(range(t, 1.6, 2.0)));
      if (t < 2.0) shrugPose(p, t, sh, { lSh: [-1.0, 0, 0.2], lEl: [-1.4, 0, 0] });
      else standPose(p, t, { lSh: [-1.0, 0, 0.2], lEl: [-1.4, 0, 0], head: [0.05, 0.45 * easeInOut(range(t, 2.0, 2.5)), 0], rSh: [-1.4 * easeOut(range(t, 2.2, 2.6)), 0, -0.4], rEl: [-0.1, 0, 0] });
      p.setMouth(0.5 * Math.max(0, Math.sin(t * 9)) * range(t, 0, 0.2) * (1 - range(t, 0.8, 1)));
      const k = easeInOut(range(t, 0, 4.4));
      place(c, [lerp(2.8, 1.6, k), lerp(1.9, 2.0, k), lerp(-3.2, -4.6, k)], [lerp(0.6, -0.2, k), 1.9, -10.2]);
      return { dof: { focus: 5.5, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 3: in 1890 a Pasadena club covered horse carriages in flowers ============
function shotCarriage({ makeStage }) {
  const scene = makeStage({ shadowSize: 7 });
  sky(scene, ...WARM); hideGround(scene);
  scene.add(grassWorld(220, 6));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 4.5), new THREE.MeshStandardMaterial({ color: 0xd8c090, roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; scene.add(road);
  const r = rng(4);
  for (let i = 0; i < 14; i++) { const o = orangeTree(2.6 + r(), i + 1); o.position.set(-30 + i * 4.6 + r(), 0, -5 - r() * 3); scene.add(o); }
  for (let i = 0; i < 5; i++) { const p = palm(7, i + 3); p.position.set(-24 + i * 12, 0, -10); scene.add(p); }
  const mts = new THREE.Mesh(new THREE.ConeGeometry(30, 14, 7), new THREE.MeshStandardMaterial({ color: 0x8a9ab8, roughness: 1 })); mts.position.set(10, 0, -90); scene.add(mts);
  const mts2 = mts.clone(); mts2.position.set(-35, 0, -100); mts2.scale.set(1.3, 0.8, 1); scene.add(mts2);
  const rig = new THREE.Group(); scene.add(rig);
  const hs = horse(0x8a5a34); hs.position.set(2.0, 0, 0); rig.add(hs);
  const car = flowerCarriage(); car.position.set(0, 0, 0); rig.add(car);
  const a = gent(0x2a2a3a, 0x3a2a1a); a.root.position.set(-0.05, 0.32, 0.22); a.root.rotation.y = Math.PI / 2; rig.add(a.root); topHat(a);
  const b = lady1890(); b.root.position.set(-0.05, 0.32, -0.25); b.root.rotation.y = Math.PI / 2; rig.add(b.root);
  const yr = label('1890', 1.5, 0.6, '#d8262a', '#ffffff'); scene.add(yr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      const x = lerp(-5, 1.2, t / 4.9);
      rig.position.set(x, 0, 0.4);
      sunAt(scene, V(x, 1, 0), 7, [-3, 7, 5]);
      hs.update(t, 1); car.roll(x);
      sitPose(a, t, { rSh: [-2.0 - 0.3 * Math.sin(t * 5), 0, -0.5], rEl: [-0.3, 0, 0], head: [0, 0.3, 0] });
      sitPose(b, t, { lSh: [-0.4, 0, 0.2], lEl: [-1.2, 0, 0], head: [0, 0.35, 0] });
      a.setMouth(0.5); b.setMouth(0.4);
      const k = easeInOut(range(t, 0, 4.9));
      place(c, [x + lerp(3.5, 2.6, k), lerp(1.9, 1.8, k), lerp(6.8, 6.0, k)], [x + 0.5, 1.4, 0]);
      yr.position.set(x + 1.2, 3.1, 0.4); popIn(yr, t, 0.02, 0.3); face(yr, c);
      return { dof: { focus: 6.2, aperture: 0.0006, maxblur: 0.004 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 4: one member, Charles Holder, boasted ============
function shotBoast({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...WARM); hideGround(scene);
  scene.add(grassWorld(200, 8));
  [[-4, -4], [4.2, -4.5], [-1, -6.5], [2, -7]].forEach(([x, z], i) => { const o = orangeTree(3, i + 7); o.position.set(x, 0, z); scene.add(o); });
  const tb = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0xf6f0e0, roughness: 0.8 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 32), wm); top.position.y = 0.78; tb.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.78, 12), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); leg.position.y = 0.39; tb.add(leg);
  const vase = roseBloom(0.14); vase.position.set(0, 0.92, 0); tb.add(vase);
  for (const [x, z] of [[0.3, 0.2], [-0.25, 0.3], [0.1, -0.35]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff8a10 })); o.position.set(x, 0.85, z); tb.add(o); }
  tb.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); tb.position.set(0, 0, -0.4); scene.add(tb);
  const [a, b, s] = addPeople(scene, [[() => gent(0x4a3a2a, 0x2a1a10), -1.1, -0.9, 0.9], [() => gent(0x2a3a4a, 0x8a8a8a), 1.1, -0.9, -0.9], [() => gent(0x5a2a3a, 0x5a3a1a), 0, 0.55, 0]]);
  topHat(a); topHat(b); topHat(s, 0x2a2a2a);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 4, [-3, 7, 5]);
      const k1 = easeOut(range(t, 1.0, 1.5));
      standPose(s, t, { chest: [-0.12 * k1, 0, 0], head: [-0.12 * k1, 0, 0], rSh: [-2.5 * k1, 0, -0.35], rEl: [-0.2, 0, 0], lSh: [0.2, 0, 0.45 * k1 + 0.16], lEl: [-1.9 * k1, 0, 0] });
      s.setMouth(0.6 * Math.max(0, Math.sin(t * 10)) * range(t, 1.2, 1.4));
      s.root.rotation.y = lerp(0, -0.1, k1);
      standPose(a, t, { head: [0, -0.4, 0] }); standPose(b, t, { head: [0, 0.4, 0], rSh: [-0.6, 0, -0.2], rEl: [-1.4, 0, 0] });
      a.setMouth(0.15); b.setMouth(0.15);
      const k = easeInOut(range(t, 0, 2.7));
      place(c, [lerp(0.5, 0.2, k), lerp(1.7, 1.75, k), lerp(4.8, 4.0, k)], [0, 1.45, -0.2]);
      return { dof: { focus: 4.4, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 5: "In New York, people are buried in snow." ============
function shotSnow({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, 0x8a9ab0, 0xb8c4d4, 0xe4eaf2, 0xeef2f8); hideGround(scene); lights(scene, 1.1, 0.6);
  scene.add(snowWorld(220, 5));
  const r = rng(3);
  for (let i = 0; i < 6; i++) { const hs = house(3.4, 3, 3 + r() * 3, [0xa84a3a, 0x7a5a4a, 0x8a3a2a][i % 3], i); hs.position.set(-10 + i * 4, 0, -7 - r() * 2); scene.add(hs); const sn = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 3.1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); sn.position.set(hs.position.x, 0.2, hs.position.z); scene.add(sn); }
  for (let i = 0; i < 5; i++) { const p = pine(2.5 + r(), true); p.position.set(-7 + i * 3.5 + r(), 0, -3.5 - r()); scene.add(p); }
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 })); mound.scale.set(1.2, 1.0, 1.1); mound.receiveShadow = mound.castShadow = true; scene.add(mound);
  const p = leo(); p.root.position.set(0, -0.35, 0.1); scene.add(p.root); beanie(p); scarf(p);
  const shovel = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: 0x8a5a34 });
  const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), sm); hdl.position.y = 0.7; shovel.add(hdl);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.04), new THREE.MeshStandardMaterial({ color: 0xd8262a, metalness: 0.4, roughness: 0.4 })); bl.position.y = 1.5; shovel.add(bl);
  shovel.position.set(0.9, 0.6, 0.3); shovel.rotation.z = 0.3; shovel.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(shovel);
  const sf = snowfall(900, [14, 7, 8], 6, 0.07); sf.position.set(0, 0, -1); scene.add(sf);
  const sign = label('NEW YORK', 1.5, 0.45, '#2a2d33', '#ffffff'); sign.position.set(-1.7, 1.7, -0.8); scene.add(sign);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0x5a5a5a })); post.position.set(-1.7, 0.85, -0.85); scene.add(post);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 5, [-3, 7, 5]);
      sf.update(t);
      const chat = Math.sin(t * 40) * 0.015;
      standPose(p, t, { head: [0, chat * 6, 0], lSh: [-0.5, 0, 0.5], rSh: [-0.5, 0, -0.5] });
      p.setMouth(0.3 + 0.2 * Math.abs(Math.sin(t * 30))); p.surprise(0.6);
      p.root.position.y = -0.35 - 0.15 * easeIn(range(t, 1.1, 1.9));
      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(0.6, 0.2, k), lerp(1.4, 1.2, k), lerp(4.8, 3.8, k)], [0, 0.95, 0]);
      return { dof: { focus: lerp(4.8, 3.8, k), aperture: 0.0015, maxblur: 0.007 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 6: "Here, our flowers are blooming." ============
function shotBloom({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...DAY); hideGround(scene);
  scene.add(grassWorld(220, 3));
  const bed = flowerBed(160, [7, 3.2], 5); bed.position.set(0, 0, 0.6); scene.add(bed);
  [[-3.5, -2.5], [3.4, -2.8], [0.5, -4.5]].forEach(([x, z], i) => { const o = orangeTree(3.2, i + 3); o.position.set(x, 0, z); scene.add(o); });
  [[-6, -6], [6.5, -7]].forEach(([x, z], i) => { const p = palm(7, i + 4); p.position.set(x, 0, z); scene.add(p); });
  const sn = sunBall(2.5); sn.position.set(-10, 14, -40); scene.add(sn);
  const p = rosa(); p.root.position.set(0.2, 0, -0.9); scene.add(p.root);
  const sign = label('PASADENA', 1.6, 0.45, '#ffd34a', '#1a1a1a'); sign.position.set(2.3, 1.6, -1.2); scene.add(sign);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x5a5a5a })); post.position.set(2.3, 0.8, -1.25); scene.add(post);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.5, 0), 5, [-3, 7, 5]);
      bed.grow(range(t, 0.3, 1.7));
      const k1 = easeOut(range(t, 0.4, 0.9));
      standPose(p, t, { lSh: [-2.9 * k1, 0, 0.5 * k1 + 0.16], rSh: [-2.9 * k1, 0, -0.5 * k1 - 0.16], lEl: [-1.9 * k1, 0, 0], rEl: [-1.9 * k1, 0, 0], head: [-0.15 * k1, 0, 0.1 * Math.sin(t * 2)] });
      p.setMouth(0.55);
      const k = easeInOut(range(t, 0, 2.4));
      place(c, [lerp(-0.8, 0.3, k), lerp(1.3, 1.5, k), lerp(5.2, 4.8, k)], [0.2, 1.0, 0]);
      return { dof: { focus: 5, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 7: but the brag grew into a monster ============
function shotMonster({ makeStage }) {
  const scene = makeStage({ shadowSize: 14 });
  sky(scene, ...DAY);
  const { crowds } = street(scene, { seed: 11 });
  const fl = paradeFloat(); scene.add(fl); fl.scale.setScalar(1.15);
  const [kid] = addPeople(scene, [[leo, 6.2, 5.0, -2.2]]);
  const c = bigCam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = lerp(-4, 0.5, t / 2.8);
      fl.position.set(x, 0, 0); fl.rays.rotation.z = t * 0.25;
      sunAt(scene, V(x, 2, 0), 14, [-3, 8, 5], 140);
      crowds.forEach(cr => cr.update(t, 0.8));
      standPose(kid, t, { head: [-0.5, 0.3, 0], lSh: [-0.5, 0, 0.5], rSh: [-0.5, 0, -0.5] }); kid.surprise(1); kid.setMouth(0.9);
      const sh = shake(t * 30, 2);
      const k = easeInOut(range(t, 0, 2.8));
      place(c, [lerp(10, 9.2, k) + sh[0] * 4, lerp(0.45, 0.55, k) + sh[1] * 4, lerp(6.6, 6.2, k)], [x + 0.2, lerp(2.9, 3.3, k), 0]);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 8: today every inch of every float must be something that grew ============
function shotInch({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY);
  street(scene, { crowds: false, seed: 13 });
  const fl = paradeFloat(); scene.add(fl);
  const txt = bigText('EVERY INCH', 3, 0.7); scene.add(txt);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 7, [-3, 8, 6]);
      fl.rays.rotation.z = 0.7 + t * 0.2;
      const k = easeInOut(range(t, 0, 3.97));
      // glide along the rose skirt, then tilt up to the marigold sun
      const px = lerp(3.2, -0.2, k), py = lerp(1.0, 2.9, easeInOut(range(t, 1.6, 3.97))), pz = lerp(3.9, 5.2, easeInOut(range(t, 1.6, 3.97)));
      place(c, [px, py, pz], [px - 0.6, lerp(0.75, 3.6, easeInOut(range(t, 1.6, 3.97))), 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      txt.position.copy(c.position).addScaledVector(fwd, 2.5).add(V(0, 0.36, 0)); txt.quaternion.copy(c.quaternion);
      popIn(txt, t, 0.48, 0.75, 0.55); txt.visible = t < 2.6;
      return { dof: { focus: lerp(2.2, 5.2, k), aperture: 0.001, maxblur: 0.006 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 9: flowers, leaves, seeds or bark ============
function shotTiles({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  sky(scene, ...DAY);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshStandardMaterial({ color: 0x5a8ad0, roughness: 0.9 })); wl.position.set(0, 4, -1.2); wl.receiveShadow = true; scene.add(wl);
  const T = ['flowers', 'leaves', 'seeds', 'bark'].map((k, i) => { const m = materialTile(k, 1.25); m.position.set(-2.4 + i * 1.6, 2.3, -1.0); scene.add(m); return m; });
  const times = [0.02, 0.81, 1.6, 2.25];
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, -1), 4, [-2, 6, 6]);
      T.forEach((m, i) => { popIn(m, t, times[i], times[i] + 0.3); m.rotation.y = 0.08 * Math.sin(t * 1.5 + i); });
      const k = easeInOut(range(t, 0, 2.85));
      place(c, [lerp(-0.3, 0.3, k), 2.1, lerp(7.2, 6.6, k)], [0, 2.1, -1]);
      return { dof: { focus: 7, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 10: about 18 million flowers a year ============
function shotMillion({ makeStage }) {
  const scene = makeStage({ shadowSize: 10 });
  sky(scene, ...DAY); hideGround(scene);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const pileG = new THREE.Group(); scene.add(pileG);
  const mix = [...PAL.rose, ...PAL.gold, ...PAL.pink, ...PAL.white];
  const pm = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), bloomMat(mix, 80, 8, 'mix')); pm.scale.y = 0.55; pileG.add(pm);
  pileG.add(scatterBlooms(pm, 5000, mix, 0.13, 81));
  pileG.traverse(o => { if (o.isMesh) o.receiveShadow = o.castShadow = true; });
  // falling blooms
  const r = rng(9); const F = [];
  const fgeo = new THREE.SphereGeometry(0.12, 8, 5); fgeo.scale(1, 0.45, 1);
  const im = new THREE.InstancedMesh(fgeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 500); const col = new THREE.Color();
  for (let i = 0; i < 500; i++) { F.push([(r() - 0.5) * 9, 4 + r() * 12, (r() - 0.5) * 6, 3 + r() * 2, r() * 6]); im.setColorAt(i, col.set(mix[i % mix.length])); }
  im.frustumCulled = false; scene.add(im);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = rosa(); p.root.position.set(5.6, 0, 2.2); p.root.rotation.y = -0.7; scene.add(p.root);
  const num = bigText('18,000,000', 4.6, 1.0); scene.add(num);
  const sub = bigText('FLOWERS A YEAR', 3.2, 0.5, '#ffffff'); scene.add(sub);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 10, [-3, 8, 5]);
      pileG.scale.set(1, 0.6 + 0.4 * easeOut(range(t, 0, 3)), 1);
      for (let i = 0; i < 500; i++) { const f = F[i]; let y = (f[1] - f[3] * t); const span = 16; y = ((y % span) + span) % span; const yy = y + 1.5; e.set(t * 2 + f[4], f[4], t); q.setFromEuler(e); m4.compose(V(f[0], yy, f[2]), q, V(1, 1, 1)); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true;
      standPose(p, t, { head: [-0.4, -0.3, 0], lSh: [-2.8, 0, 0.4], rSh: [-2.8, 0, -0.4] }); p.surprise(1); p.setMouth(0.9);
      const k = easeInOut(range(t, 0, 3.1));
      place(c, [lerp(6, 4, k), lerp(4.5, 5.5, k), lerp(14, 15.5, k)], [0.8, 3.2, 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      num.position.copy(c.position).addScaledVector(fwd, 6).add(V(0, 1.05, 0)); num.quaternion.copy(c.quaternion); popIn(num, t, 0.1, 0.4, 0.75);
      sub.position.copy(c.position).addScaledVector(fwd, 6).add(V(0, 0.45, 0)); sub.quaternion.copy(c.quaternion); popIn(sub, t, 1.6, 1.9, 0.75);
      return { dof: { focus: 14, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 11: tiny details go on seed by seed ============
function shotSeeds({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.2 });
  sky(scene, ...DAY); hideGround(scene);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 0.1), bloomMat(PAL.gold, 90, 3)); panel.position.set(0, 1.2, 0); panel.receiveShadow = true; scene.add(panel);
  // a seed spiral that fills in; a tweezers trip places the newest seed
  const N = 160, seeds = [];
  for (let i = 0; i < N; i++) { const a = i * 2.399, rr = 0.03 * Math.sqrt(i) * 1.6; const s = seedMesh(0.022, i % 3 ? 0x3a2416 : 0x5a3a22); s.position.set(0.1 + Math.cos(a) * rr, 1.25 + Math.sin(a) * rr, 0.06); s.rotation.z = a; scene.add(s); seeds.push(s); }
  const tw = tweezers(0.32); scene.add(tw);
  const held = seedMesh(0.022); scene.add(held);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); bowl.position.set(0.85, 0.55, 0.45); scene.add(bowl);
  const pile = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, 6.283, 0, 1.2), bloomMat(PAL.seed, 91, 1)); pile.position.set(0.85, 0.57, 0.45); pile.scale.y = 0.5; scene.add(pile);
  const v = volunteer(); v.root.position.set(1.0, -0.15, 1.1); v.root.rotation.y = -2.5; scene.add(v.root);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.2, 0), 1.2, [-2, 5, 6], 30);
      const n = Math.floor(lerp(40, N - 1, range(t, 0, 2.86)));
      seeds.forEach((s, i) => { s.visible = i < n; });
      // tweezers: bowl -> target, repeating every 0.7 s
      const cyc = (t % 0.7) / 0.7; const tgt = seeds[n].position;
      const A = V(0.85, 0.62, 0.45), B = V(tgt.x, tgt.y, 0.1);
      const u = smooth(range(cyc, 0.15, 0.75)); const P = A.clone().lerp(B, u); P.z += Math.sin(u * Math.PI) * 0.2; P.y += Math.sin(u * Math.PI) * 0.15;
      tw.position.copy(P); tw.rotation.set(-0.5, 0, 0.5);
      tw.pinch(cyc > 0.1 && cyc < 0.78 ? 1 : 0);
      held.position.copy(P); held.visible = cyc > 0.1 && cyc < 0.78;
      standPose(v, t, { head: [0.3, 0, 0], rSh: [-1.2, 0, -0.2], rEl: [-1.0, 0, 0] });
      const k = easeInOut(range(t, 0, 2.86));
      place(c, [lerp(0.55, 0.35, k), lerp(1.45, 1.38, k), lerp(1.45, 1.15, k)], [0.12, 1.2, 0]);
      return { dof: { focus: lerp(1.35, 1.1, k), aperture: 0.004, maxblur: 0.01 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 12: each rose rides in its own vial of water ============
function shotVial({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5 });
  sky(scene, ...DAY); hideGround(scene);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(3, 0.5, 1.6), new THREE.MeshStandardMaterial({ color: 0x3a8a3a, roughness: 0.9 })); bed.position.set(0, 0.55, 0); bed.receiveShadow = true; scene.add(bed);
  const V0 = [];
  for (let i = 0; i < 24; i++) { const x = -1.3 + (i % 8) * 0.34, z = -0.55 + Math.floor(i / 8) * 0.42; if (i === 12) continue; const v = roseVial(1); v.position.set(x + (Math.floor(i / 8) % 2) * 0.12, 0.55, z); v.rotation.y = i; scene.add(v); }
  const hero = roseVial(1); scene.add(hero);
  const txt = bigText('ROSE IN WATER', 2.0, 0.42, '#ffffff'); scene.add(txt);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 1.6, [-2, 5, 6], 30);
      const d = easeInOut(range(t, 0.2, 1.6));
      const hx = -1.3 + 4 * 0.34 + 0.12, hz = -0.55 + 0.42;
      hero.position.set(hx, lerp(1.6, 0.55, d), hz); hero.rotation.set(0, 0.4, 0.15 * (1 - d));
      const k = easeInOut(range(t, 0, 3.1));
      place(c, [lerp(hx + 0.9, hx + 0.55, k), lerp(1.55, 1.3, k), lerp(hz + 1.9, hz + 1.5, k)], [hx, lerp(1.3, 1.05, k), hz]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      txt.position.copy(c.position).addScaledVector(fwd, 1.4).add(V(0, 0.3, 0)); txt.quaternion.copy(c.quaternion); popIn(txt, t, 2.0, 2.3, 0.5);
      return { dof: { focus: lerp(2.1, 1.6, k), aperture: 0.003, maxblur: 0.01 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 13: underneath, a steel frame and almost a year of work ============
function monthCard(w = 1.6, h = 0.9) {
  const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return card(w, h, (g, W, H, i = 0) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H * 0.3); g.fillStyle = '#ffffff'; g.textAlign = 'center'; let f = fitText(g, 'BUILDING', W * 0.8, H * 0.2); g.fillText('BUILDING', W / 2, H * 0.15 + f * 0.36); g.fillStyle = '#1a1a1a'; f = fitText(g, M[i], W * 0.8, H * 0.5); g.fillText(M[i], W / 2, H * 0.66 + f * 0.3); }, { px: 512, emissive: true, frame: '#2a2d33' });
}
function shotFrame({ makeStage }) {
  const scene = makeStage({ shadowSize: 8 });
  sky(scene, 0x4a5a70, 0x6a7a90, 0xa8b4c4, 0x8a94a0); lights(scene, 0.9, 1.0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x6a6e76, roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); hideGround(scene);
  const fr = floatFrame(); scene.add(fr);
  const w = welder(); w.root.position.set(1.6, 0, 2.3); w.root.rotation.y = Math.PI + 0.3; scene.add(w.root);
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.4 })); mask.position.set(0, 0.02, 0.13); w.j.head.add(mask);
  const sp = sparks(140, { speed: 2.2, spread: 1.4, gravity: -6, life: 0.5, color: [1, 0.8, 0.35], size: 0.05, seed: 4, dir: V(0, 1, 0.3) }); sp.position.set(1.5, 1.1, 1.75); scene.add(sp);
  const gl = glowSprite(0xaad8ff, 1.2); gl.position.set(1.5, 1.1, 1.75); scene.add(gl);
  const mc = monthCard(1.5, 0.85); scene.add(mc);
  const yr = bigText('ALMOST A YEAR', 3.0, 0.6); scene.add(yr);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 8, [-3, 8, 5]);
      sp.update((t % 0.5)); gl.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(t * 37));
      standPose(w, t, { rSh: [-1.3, 0, -0.1], rEl: [-0.6, 0, 0], lSh: [-1.0, 0, 0.3], lEl: [-0.9, 0, 0], chest: [0.2, 0, 0], head: [0.35, 0, 0] });
      const m = Math.min(10, Math.floor(lerp(0, 11, range(t, 1.9, 3.5))));
      mc.tex.redraw(m);
      const k = easeInOut(range(t, 0, 3.95));
      place(c, [lerp(6.5, 7.5, k), lerp(2.6, 3.4, k), lerp(8.5, 9.5, k)], [0, 2.3, 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd); const rt = new THREE.Vector3().crossVectors(fwd, c.up).normalize();
      mc.position.copy(c.position).addScaledVector(fwd, 5).addScaledVector(rt, -1.75).add(V(0, 0.9, 0)); mc.quaternion.copy(c.quaternion); popIn(mc, t, 1.9, 2.15, 1);
      yr.position.copy(c.position).addScaledVector(fwd, 5).addScaledVector(rt, 0.9).add(V(0, 0.95, 0)); yr.quaternion.copy(c.quaternion); popIn(yr, t, 1.94, 2.25, 0.9);
      return { dof: { focus: 11, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 14: so this year, the parade built to show off winter sunshine had to wait out the rain ============
function shotWait({ makeStage }) {
  const scene = stormStage(makeStage, 12);
  const { crowds } = street(scene, { wet: true, seed: 17 });
  crowds.forEach(c => umbrellasOver(c, 50, 5));
  const fl = paradeFloat(); fl.position.set(-1, 0, -1); scene.add(fl);
  const rn = rain(2400, [30, 14, 22], 8); scene.add(rn);
  const pd = puddleDrops(70, [22, 12], 7); scene.add(pd);
  const [a, b] = addPeople(scene, [[rosa, 4.2, 4.0, -0.5], [leo, 5.2, 4.3, -0.7]]);
  umbrellaIn(a, 0xffc83a, 'r');
  const j1 = calPage('FRIDAY', '1', 'JAN 2027', 1.2, 1.4); scene.add(j1);
  const j2 = calPage('SATURDAY', '2', 'JAN 2027', 1.2, 1.4, '#2f7fd0'); scene.add(j2);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 12, [-3, 8, 5], 120);
      rn.update(t); pd.update(t); crowds.forEach(cr => cr.update(t, 0));
      fl.rays.rotation.z = 0.2;
      standPose(a, t, { rSh: [-1.0, 0, -0.2], rEl: [-1.3, 0, 0], head: [-0.2, 0.2, 0] });
      shrugPose(b, t, easeOut(range(t, 3.5, 3.9)));
      a.setMouth(0.1); b.setMouth(0.3 * range(t, 3.5, 3.9));
      const k = easeInOut(range(t, 0, 5.1));
      place(c, [lerp(10, 9, k), lerp(2.2, 2.6, k), lerp(7.2, 6.8, k)], [1.2, 2.6, 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd); const rt = new THREE.Vector3().crossVectors(fwd, c.up).normalize();
      j1.position.copy(c.position).addScaledVector(fwd, 5).addScaledVector(rt, 1.05).add(V(0, 0.6, 0)); j1.quaternion.copy(c.quaternion);
      popIn(j1, t, 3.47, 3.72, 0.9); j1.tex.redraw(easeOut(range(t, 3.9, 4.2)));
      j2.position.copy(c.position).addScaledVector(fwd, 4.9).addScaledVector(rt, lerp(4, 1.85, easeOut(range(t, 4.25, 4.6)))).add(V(0, 0.55, 0)); j2.quaternion.copy(c.quaternion); j2.rotateZ(-0.08);
      j2.visible = t > 4.25;
      return { dof: { focus: 12, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 15: even Pasadena can't always brag about the weather (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = stormStage(makeStage, 8);
  const { crowds } = street(scene, { wet: true, seed: 19 });
  crowds.forEach(c => umbrellasOver(c, 50, 9));
  const fl = paradeFloat(); fl.position.set(0, 0, 0); scene.add(fl);
  const cl = stormCloud(1.6, 3); cl.position.set(-0.6, 8.6, 0); scene.add(cl);
  const rn = rain(900, [4.2, 8, 3], 11, 0.3, 0.7); rn.position.set(-0.6, 0.5, 0); scene.add(rn);
  const rn2 = rain(1500, [30, 14, 20], 12, 0.35, 0.4); scene.add(rn2);
  const title = bigText('RAIN ON THE PARADE!', 4.6, 0.8); scene.add(title);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 3, 0), 8, [-3, 8, 5], 100);
      rn.update(t); rn2.update(t); crowds.forEach(cr => cr.update(t, 0));
      fl.rays.rotation.z = 0.1;
      const fr = easeInOut(range(t, 0.6, 1.1));
      fl.smile.rotation.z = lerp(Math.PI, 0, fr); fl.smile.position.y = lerp(-0.15, -0.6, fr);
      cl.position.x = -0.6 + Math.sin(t * 0.8) * 0.15;
      const k1 = easeInOut(range(t, 0, 3.3)), k2 = easeInOut(range(t, 3.3, 7.7));
      place(c, [lerp(1.2, 0.6, k1) + 2 * k2, lerp(4.2, 4.3, k1) + 0.6 * k2, lerp(7.5, 6.6, k1) + 6 * k2], [-0.6, lerp(4.3, 4.6, k1) + 0.2 * k2, 0]);
      const fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
      title.position.copy(c.position).addScaledVector(fwd, 3).add(V(0, 0.62, 0)); popIn(title, t, 3.4, 3.75, 0.55); title.quaternion.copy(c.quaternion);
      return { dof: { focus: lerp(7, 6.2, k1) + 6 * k2, aperture: 0, maxblur: 0 }, bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.99, build: shotStorm },
  { start: 4.99, end: 9.39, build: shotBrag },
  { start: 9.39, end: 14.28, build: shotCarriage },
  { start: 14.28, end: 16.91, build: shotBoast },
  { start: 16.91, end: 20.10, build: shotSnow },
  { start: 20.10, end: 22.46, build: shotBloom },
  { start: 22.46, end: 25.22, build: shotMonster },
  { start: 25.22, end: 29.19, build: shotInch },
  { start: 29.19, end: 32.04, build: shotTiles },
  { start: 32.04, end: 35.16, build: shotMillion },
  { start: 35.16, end: 38.02, build: shotSeeds },
  { start: 38.02, end: 41.11, build: shotVial },
  { start: 41.11, end: 45.06, build: shotFrame },
  { start: 45.06, end: 50.17, build: shotWait },
  { start: 50.17, end: DURATION + 1, build: shotEnd },
];
