import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, card, confetti, sparks, wallClock, flatCap, cloud, starField, rod, puffs, bar } from './props.js';
import { crowd, cityBlock } from './tsprops.js';
import { screen, gem, ingot, gableHouse, flask, bucket, barrel, fire, cauldron, furnace, dish, phosBlob, tile, bone, dna, matchbox, match, table, labWall, stink, flies } from './alchprops.js';
import { rng } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

// ======================================================================
// 2026-12-30: "Harry Potter's Philosopher's Stone Was a Real Hunt"
// Trend: HBO's new Harry Potter series drew a record 46.8 million viewers in 3 days (28-29 Dec 2026).
// Angle: in 1669 Hennig Brand hunted the philosopher's stone in urine and found phosphorus.
// Original cartoon people and generic props only: no film/TV characters, designs, logos or real faces.
// ======================================================================
export const CAPTIONS = [
  [0.07, 'The new Harry'],
  [1.00, 'Potter series'],
  [1.93, 'drew 46.8 million'],
  [3.94, 'viewers in 3'],
  [5.42, 'days'],
  [6.16, 'HBO\'s biggest premiere'],
  [8.12, 'ever'],
  [8.69, 'But the Philosopher\'s'],
  [10.29, 'Stone was a real'],
  [11.53, 'hunt'],
  [12.02, 'Alchemists believed'],
  [12.93, 'it could'],
  [13.36, 'turn lead into'],
  [14.93, 'gold'],
  [15.61, 'In 1669'],
  [16.49, 'in Hamburg'],
  [17.63, 'an alchemist named'],
  [19.04, 'Hennig Brand'],
  [20.03, 'went looking for gold'],
  [21.35, 'in something yellow'],
  [22.61, 'Pee'],
  [23.55, 'He collected over'],
  [24.83, '1,000 gallons of it'],
  [26.31, 'let it rot'],
  [27.09, 'for days'],
  [27.80, 'and boiled it down'],
  [29.09, 'to a thick'],
  [29.87, 'paste'],
  [30.39, 'Then he heated'],
  [31.41, 'it'],
  [31.73, 'hotter and hotter'],
  [33.00, 'for hours'],
  [33.76, 'No gold'],
  [34.81, 'Instead'],
  [35.41, 'white drops appeared'],
  [36.72, 'that glowed in the dark!'],
  [38.36, 'He called it phosphorus'],
  [39.72, 'the light-bearer'],
  [41.03, 'the first new'],
  [41.93, 'element found since'],
  [43.18, 'ancient times'],
  [44.14, 'Why was it in pee?'],
  [45.64, 'Your body uses'],
  [46.59, 'it in your'],
  [47.30, 'bones and your'],
  [48.24, 'DNA'],
  [48.60, 'Today it\'s on the strip'],
  [49.98, 'of a matchbox'],
  [50.86, 'He hunted for a magic'],
  [52.08, 'stone'],
  [52.50, 'and found real'],
  [53.53, 'magic in a bucket'],
  [54.75, 'of pee', 55.63],
];
export const DURATION = 59.8;
export const FADES = [[8.50, 8.63, 8.75, 8.95]];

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

// lab interior: wooden floor, shelf wall, table
function labSet(scene, { wallZ = -2.2, w = 14, tableAt = [0, 0, 0], noTable = false } = {}) {
  sky(scene, ...SEP); hideGround(scene);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.85 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const wl = labWall(w, 4.5, 5); wl.position.set(0, 0, wallZ); scene.add(wl);
  let tb = null; if (!noTable) { tb = table(2.2, 1.0, 0.85); tb.position.set(...tableAt); scene.add(tb); }
  return { tb, wl, fl };
}
function darken(scene, k) { // k=1 full dark
  scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = lerp(0.75, 0.06, k); if (c.isDirectionalLight && c !== scene.userData.key) c.intensity = lerp(1.2, 0.1, k); });
  scene.userData.key.intensity = lerp(2.3, 0.05, k);
  scene.environmentIntensity = lerp(1.0, 0.05, k);
}

// ============ SHOT 1: the new Harry Potter series drew 46.8 million viewers in 3 days ============
function shotScreen({ makeStage }) {
  const scene = nightStage(makeStage, { size: 14 });
  street(scene, 200, 0x2e3240);
  const city = cityBlock(30, 18, 50, 5, { night: true, skip: (x, z) => z > -12 }); scene.add(city);
  const scr = screen(12, 6.6, (g, W, H, n = 0, d = 0) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b2a6b'); gr.addColorStop(1, '#0b1238'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,230,150,' + (0.2 + 0.5 * ((i * 37) % 10) / 10) + ')'; g.beginPath(); g.arc((i * 173) % W, (i * 97) % (H * 0.5), 3 + (i % 3) * 2, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = `700 ${H * 0.1}px Cap, sans-serif`; g.fillText('NEW SERIES · VIEWERS', W / 2, H * 0.22);
    const v = Math.round(n * 46.8e6).toLocaleString('en-US');
    g.fillStyle = '#ffd34a'; g.font = `700 ${H * 0.26}px Cap, sans-serif`; g.lineWidth = H * 0.02; g.strokeStyle = '#000'; g.strokeText(v, W / 2, H * 0.58); g.fillText(v, W / 2, H * 0.58);
    if (d > 0) { g.fillStyle = '#d8262a'; const bw = W * 0.36, bh = H * 0.16; g.fillRect(W / 2 - bw / 2, H * 0.7, bw, bh); g.fillStyle = '#fff'; g.font = `700 ${H * 0.11}px Cap, sans-serif`; g.fillText('IN ' + d + ' DAY' + (d > 1 ? 'S' : ''), W / 2, H * 0.82); }
  });
  scr.position.set(0, 0, -9); scene.add(scr);
  const scrGlow = glowSprite(0x6a8aff, 18); scrGlow.position.set(0, scr.mid, -9.6); scrGlow.material.opacity = 0.35; scene.add(scrGlow);
  const cr = crowd(320, [24, 14], 8); cr.position.set(0, 0, 4); cr.rotation.y = Math.PI; scene.add(cr);
  const c = bigCam(36);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 3, -2), 18, [3, 6, 6], 200);
      const n = easeOut(range(t, 1.9, 5.2));
      const d = t < 2.0 ? 0 : t < 3.2 ? 1 : t < 4.4 ? 2 : 3;
      scr.tex.redraw(n, d);
      cr.update(t, 0.15 + 0.75 * range(t, 4.8, 5.4));
      const k = easeInOut(range(t, 0, 6.1));
      place(c, [lerp(-1.2, 1.0, k), lerp(1.9, 5.5, k), lerp(8.5, 17, k)], [0, lerp(4.6, 4.4, k), -9]);
      return { dof: { focus: 18, aperture: 0, maxblur: 0 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 2: HBO's biggest premiere ever ============
function shotRecord({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY);
  const b1 = bar(1.1, 1, 0x8a96a8); b1.position.set(-1.4, 0, 0); scene.add(b1);
  const b2 = bar(1.1, 1, 0xffc23a); b2.position.set(0.4, 0, 0); scene.add(b2);
  const l1 = label('OLD RECORD 28.8M', 2.6, 0.5, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('46.8M', 1.6, 0.6, '#d8262a', '#ffffff'); scene.add(l2);
  const p = kid(); p.root.position.set(2.3, 0, 0.6); p.root.rotation.y = -0.5; scene.add(p.root);
  const cf = confetti(260, [5, 5, 2], 3); cf.position.set(0, 0, 0.5); scene.add(cf);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 6, [-3, 6, 5]);
      const h1 = 2.88 * 0.9 * easeOut(range(t, 0.0, 0.6)), h2 = 4.68 * 0.9 * easeOut(range(t, 0.5, 1.6));
      b1.scale.y = Math.max(0.001, h1); b2.scale.y = Math.max(0.001, h2);
      l1.position.set(-1.4, h1 + 0.35, 0.6); popIn(l1, t, 0.4, 0.6);
      l2.position.set(0.4, h2 + 0.4, 0.6); popIn(l2, t, 1.5, 1.75);
      const ch = easeOut(range(t, 1.6, 1.9)); cheerPose(p, t, ch);
      cf.visible = t > 1.6; cf.update(Math.max(0, t - 1.6) * 1.4); cf.children.forEach(m => m.scale.setScalar(4));
      const k = easeInOut(range(t, 0, 2.6));
      place(c, [lerp(0.2, 0.5, k), lerp(2.4, 2.8, k), lerp(10.5, 9.6, k)], [0.3, 2.4, 0]);
      face(l1, c); face(l2, c);
      return { dof: { focus: 9.6, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 3: but the Philosopher's Stone was a real hunt ============
function shotStone({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  const L = labSet(scene, { noTable: true });
  darken(scene, 0.75);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.1, 24), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.8 })); ped.position.y = 0.55; ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  const g = gem(0.2); scene.add(g);
  const lamp = new THREE.PointLight(0xff3a3a, 6, 6, 1.5); scene.add(lamp);
  const b = brand(); b.root.position.set(1.05, 0, 0.3); b.root.rotation.y = -1.1; scene.add(b.root);
  const q = qmark(0.7); scene.add(q);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 4, [-3, 6, 5]);
      g.position.set(0, 1.45 + Math.sin(t * 2) * 0.04, 0); g.rotation.y = t * 0.8; g.glow.material.opacity = 0.5 + 0.12 * Math.sin(t * 5);
      lamp.position.set(0, 1.5, 0.3);
      standPose(b, t, { chest: [0.25, 0, 0], head: [0.2, 0.15, 0], lSh: [-0.6, 0, 0.3], lEl: [-0.8, 0, 0] });
      b.surprise(easeOut(range(t, 1.2, 1.6)));
      q.position.set(-0.7, 2.1, 0.3); popIn(q, t, 1.6, 1.9);
      const k = easeInOut(range(t, 0, 3.4));
      place(c, [lerp(-0.6, -0.2, k), lerp(1.6, 1.55, k), lerp(4.6, 3.3, k)], [0.25, 1.45, 0]);
      face(q, c);
      return { dof: { focus: lerp(4.6, 3.3, k), aperture: 0.002, maxblur: 0.008 }, bloom: 1.0 };
    },
  };
}

// ============ SHOT 4: alchemists believed it could turn lead into gold ============
function shotGold({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  const L = labSet(scene);
  const ig = ingot(1.6); ig.position.set(0, L.tb.top, 0.1); scene.add(ig);
  const g = gem(0.12); scene.add(g);
  const sp = sparks(140, { speed: 2.2, spread: 1, gravity: -2.5, life: 0.9, color: [1, 0.85, 0.3], size: 0.05, seed: 4, dir: V(0, 1, 0) }); sp.position.set(0, L.tb.top + 0.2, 0.1); scene.add(sp);
  const gl = glowSprite(0xffc23a, 2.2); gl.position.set(0, L.tb.top + 0.15, 0.1); scene.add(gl);
  const lead = label('LEAD', 0.6, 0.24, '#6a6e76', '#ffffff'); scene.add(lead);
  const gold = label('GOLD!', 0.7, 0.28, '#ffc23a', '#1a1a1a'); scene.add(gold);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      // gem floats down and taps the ingot at 1.6 s ("turn lead into"), gold by 2.9 ("gold")
      const tap = 1.6;
      const gy = L.tb.top + 0.34 + 0.9 * (1 - easeInOut(range(t, 0, tap))) + (t > tap ? 0.5 * easeOut(range(t, tap + 0.1, tap + 0.8)) : 0);
      g.position.set(0.0, gy, 0.1); g.rotation.y = t * 1.5;
      const k = easeInOut(range(t, tap, 2.95)); ig.setGold(k);
      sp.update(t - 2.85);
      gl.material.opacity = 0.9 * Math.exp(-Math.max(0, t - 2.9) * 2) * (t > 2.9 ? 1 : 0) + 0.25 * k;
      lead.position.set(-0.55, L.tb.top + 0.42, 0.2); popIn(lead, t, 0.2, 0.45); lead.visible = t < 2.9;
      gold.position.set(0.55, L.tb.top + 0.42, 0.2); popIn(gold, t, 2.9, 3.15);
      const sh = t > 2.9 && t < 3.2 ? shake(t * 40, 4) : [0, 0, 0];
      const kc = easeInOut(range(t, 0, 3.6));
      place(c, [lerp(-0.4, 0.3, kc) + sh[0] * 5, L.tb.top + lerp(0.9, 0.7, kc) + sh[1] * 5, lerp(3.4, 2.6, kc)], [0, L.tb.top + 0.35, 0]);
      face(lead, c); face(gold, c);
      return { dof: { focus: lerp(3.4, 2.6, kc), aperture: 0.002, maxblur: 0.008 }, bloom: 0.8 };
    },
  };
}

// ============ SHOT 5: in 1669, in Hamburg, an alchemist named Hennig Brand ============
function shotHamburg({ makeStage }) {
  const scene = makeStage({ shadowSize: 10 });
  sky(scene, ...DAY); hideGround(scene);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x9a8a78, roughness: 0.95 })); st.rotation.x = -Math.PI / 2; st.receiveShadow = true; scene.add(st);
  const cols = [0xd8b48a, 0xc87a5a, 0xe8d8b8, 0xa8c0a0, 0xd89a6a, 0xf0e0c0, 0xb8a0c8];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const w = 3 + (i % 3) * 0.4, h = 6 + ((i * 7 + (s > 0 ? 3 : 0)) % 4);
    const hs = gableHouse(w, h, cols[(i + (s > 0 ? 3 : 0)) % cols.length], i);
    hs.position.set(s * 5.2, 0, -i * 3.6 + 4); hs.rotation.y = -s * Math.PI / 2; scene.add(hs);
  }
  [[-14, 22, -60, 5], [16, 24, -66, 6]].forEach(([x, y, z, s2], i) => { const cl = cloud(s2, i + 3); cl.position.set(x, y, z); scene.add(cl); });
  const b = brand(); scene.add(b.root);
  const yr = label('1669', 1.7, 0.7, '#d8262a', '#ffffff'); scene.add(yr);
  const city = label('HAMBURG', 2.6, 0.62, '#ffffff', '#1a1a1a'); scene.add(city);
  const nm = label('HENNIG BRAND', 1.5, 0.3, '#ffd34a', '#1a1a1a'); scene.add(nm);
  const c = bigCam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, -4), 12, [-3, 6, 5], 120);
      const wz = lerp(-6, -1.5, range(t, 0, 3.0));
      b.root.position.set(0, 0, wz);
      const ph = t * 6.5 * (t < 3.0 ? 1 : 0), sw = Math.sin(ph) * 0.45;
      standPose(b, t, { lHip: [sw, 0, 0.07], rHip: [-sw, 0, -0.07], lSh: [-sw * 0.6, 0, 0.16], rSh: [sw * 0.6, 0, -0.16], drop: -Math.abs(Math.cos(ph)) * 0.02 });
      if (t > 3.2) standPose(b, t, { rSh: [-0.5, 0, -0.5], rEl: [-1.4, 0, 0] }); // a little wave
      yr.position.set(-1.6, 4.8, -8); popIn(yr, t, 0.05, 0.3);
      city.position.set(1.2, 4.6, -8); popIn(city, t, 0.9, 1.15);
      nm.position.set(0, 2.1, wz + 0.2); popIn(nm, t, 3.4, 3.65);
      const k = easeInOut(range(t, 0, 4.4));
      place(c, [lerp(0.5, 0.4, k), lerp(3.2, 1.7, k), lerp(9, 2.8, k)], [0, lerp(3.5, 1.45, k), lerp(-8, -1.5, k)]);
      face(yr, c); face(city, c); face(nm, c);
      return { dof: { focus: lerp(12, 4.3, k), aperture: 0, maxblur: 0 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 6: went looking for gold in something yellow... pee ============
function shotYellow({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  const L = labSet(scene, { tableAt: [0, 0, 0.6] });
  const b = brand(); b.root.position.set(0, 0, -0.2); scene.add(b.root);
  const fk = flask(0.1); holdIn(b, 'r', fk, [0, -0.1, 0.03]);
  const glint = glowSprite(0xffe070, 0.8); scene.add(glint);
  const sp = sparks(40, { speed: 0.6, spread: 1, gravity: 0, life: 1.2, color: [1, 0.9, 0.4], size: 0.03, seed: 2, dir: V(0, 1, 0) }); scene.add(sp);
  const bk = bucket(1); bk.position.set(0.7, L.tb.top, 0.6); scene.add(bk);
  const c = cam(30);
  const wp = new THREE.Vector3();
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.4, 0), 3, [-3, 6, 5]);
      const up = easeOut(range(t, 0.1, 0.7));
      standPose(b, t, { rSh: [-1.0 * up, 0, -0.35 * up - 0.16 * (1 - up)], rEl: [-0.25 - 1.45 * up, 0, 0], head: [-0.05, -0.25 * up, 0], chest: [0, -0.15, 0] });
      fk.rotation.set((1.0 * up + 0.25 + 1.45 * up) * 0.98, 0, 0);
      fk.rotation.z = Math.sin(t * 3) * 0.15;
      b.scene = scene; scene.updateMatrixWorld(true);
      fk.getWorldPosition(wp); glint.position.copy(wp).add(V(0.05, 0.12, 0.08));
      glint.material.opacity = 0.7 * (0.5 + 0.5 * Math.sin(t * 7)) * range(t, 0.6, 1.0);
      sp.position.copy(wp).add(V(0, 0.1, 0)); sp.update(t - 1.0);
      const pee = t > 2.58;
      b.setMouth(pee ? 0.8 : 0.2); b.surprise(pee ? 0.9 : 0);
      const k = easeInOut(range(t, 0, 2.5));
      if (!pee) place(c, [lerp(1.6, 1.1, k), lerp(1.55, 1.6, k), lerp(3.6, 2.9, k)], [0, 1.45, 0]);
      else { const z = easeOut(range(t, 2.58, 2.8)); place(c, [lerp(1.1, 0.55, z), 1.6, lerp(2.9, 1.25, z)], [lerp(0, 0.1, z), lerp(1.45, 1.55, z), 0]); }
      return { dof: { focus: pee ? 1.3 : 3, aperture: 0.002, maxblur: 0.008 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 7: he collected over 1,000 gallons of it, let it rot for days ============
function shotBarrels({ makeStage }) {
  const scene = makeStage({ shadowSize: 6 });
  sky(scene, ...DAY); hideGround(scene);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x7ab858, roughness: 0.95 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; scene.add(gnd);
  const hs = gableHouse(4, 6, 0xd8b48a, 2); hs.position.set(-1, 0, -6); scene.add(hs);
  const B = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const br = barrel(1); br.position.set((i - 2.5) * 0.85 + (r % 2) * 0.2, 0, -r * 0.85 - 0.4); scene.add(br); B.push(br); }
  const S = B.filter((_, i) => i % 3 === 0).map((br, i) => { const s = stink(3, i + 1); s.position.copy(br.position).add(V(0, 0.95, 0)); scene.add(s); return s; });
  const fl = flies(8, 1.2, 5); fl.position.set(0, 1.6, -1.2); scene.add(fl);
  const b = brand(); b.root.position.set(3.4, 0, 0.6); b.root.rotation.y = -0.6; scene.add(b.root);
  const gal = bigText('1,000+ GALLONS', 3.6, 0.8); scene.add(gal);
  const day = card(1.2, 0.5, (g, W, H, n = 1) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8262a'; g.fillRect(0, 0, W, H * 0.28); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `700 ${H * 0.5}px Cap, sans-serif`; g.fillText('DAY ' + n, W / 2, H * 0.85); }, { px: 512, emissive: true }); scene.add(day);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const sunA = t > 2.76 ? (t - 2.76) * 4 : 0;
      sunAt(scene, V(0, 0.5, -1), 6, [-3 * Math.cos(sunA), 6, 5 * Math.sin(sunA) + 1], 120);
      B.forEach((br, i) => { const a = 0.15 + i * 0.075; br.scale.setScalar(0.001 + easeOut(range(t, a, a + 0.25))); });
      gal.position.set(0, 2.5, -1); popIn(gal, t, 1.25, 1.5);
      const rot = t > 2.76;
      S.forEach(s => { s.visible = rot; s.update(t); }); fl.visible = rot; fl.update(t);
      day.position.set(-2.4, 1.9, 0.2); popIn(day, t, 2.8, 3.0); day.tex.redraw(1 + Math.min(4, Math.floor(Math.max(0, t - 2.8) / 0.3)));
      if (rot) { standPose(b, t, { rSh: [-1.6, 0, -0.1], rEl: [-1.9, 0, 0], head: [0.1, 0.3, 0] }); b.surprise(1); b.setMouth(0.4); }
      else { pointPose(b, t, 'r', { head: [0, 0.3, 0] }); b.surprise(0); b.setMouth(0.1); }
      const k = easeInOut(range(t, 0, 4.2));
      place(c, [lerp(-0.5, 0.8, k), lerp(2.6, 2.2, k), lerp(8.5, 7.0, k)], [0.4, 1.2, -1]);
      face(gal, c); face(day, c);
      return { dof: { focus: 7.5, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 8: and boiled it down to a thick paste ============
function shotBoil({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  labSet(scene, { noTable: true });
  const cd = cauldron(1); scene.add(cd);
  const f = fire(1.2, 4); f.position.set(0, 0.02, 0); scene.add(f);
  const steam = [0, 0.6, 1.2, 1.8].map((o, i) => { const p = puffs(8, { color: 0xffffff, speed: 0.4, up: 2.5, size: 0.05, grow: 1.8, life: 1.4, seed: 10 + i, opacity: 0.4 }); p.position.set(0, cd.top, 0); scene.add(p); return [p, o]; });
  const b = brand(); b.root.position.set(0.95, 0, -0.2); b.root.rotation.y = -1.3; scene.add(b.root);
  const paddle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x7a4a28 })); scene.add(paddle);
  const yel = new THREE.Color(0xf2c81e), brn = new THREE.Color(0x6a4a1a);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      f.update(t, 1);
      const k = easeInOut(range(t, 0.2, 2.4));
      cd.setLevel(lerp(0.9, 0.35, k)); cd.liq.color.copy(yel).lerp(brn, k); cd.liq.emissive.copy(cd.liq.color); cd.liq.emissiveIntensity = 0.2 * (1 - k);
      steam.forEach(([p, o]) => p.update(((t + o) % 2.4) - 0.2));
      const a = t * 3;
      paddle.position.set(Math.cos(a) * 0.15, cd.top + 0.25, Math.sin(a) * 0.15); paddle.rotation.set(Math.sin(a) * 0.3, 0, 0.5 + Math.cos(a) * 0.1);
      standPose(b, t, { rSh: [-0.9, 0, -0.3 + Math.sin(a) * 0.1], rEl: [-0.6, 0, 0], lSh: [-0.9, 0, 0.3], lEl: [-0.7, 0, 0], chest: [0.15, 0, 0], head: [0.25, 0, 0] });
      const kc = easeInOut(range(t, 0, 2.6));
      place(c, [lerp(-0.9, -0.5, kc), lerp(2.0, 1.85, kc), lerp(2.6, 2.1, kc)], [0.1, 0.95, 0]);
      return { dof: { focus: 2.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 9: then he heated it, hotter and hotter, for hours ============
function shotHeat({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  labSet(scene, { noTable: true });
  const fu = furnace(1); scene.add(fu);
  const ds = dish(0.22); ds.position.set(fu.tipLocal.x + 0.05, 0, 0); scene.add(ds);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, fu.tipLocal.y - 0.15, 16), new THREE.MeshStandardMaterial({ color: 0x6a4022 })); stool.position.set(fu.tipLocal.x + 0.05, (fu.tipLocal.y - 0.15) / 2, 0); stool.castShadow = true; scene.add(stool);
  ds.position.y = fu.tipLocal.y - 0.15;
  const clk = wallClock(0.35); clk.position.set(-1.1, 2.4, -2.0); scene.add(clk);
  const meter = card(0.22, 0.85, (g, W, H, k = 0) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#ddd'; g.fillRect(W * 0.3, H * 0.06, W * 0.4, H * 0.8); const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#ffd34a'); gr.addColorStop(1, '#e8262a'); g.fillStyle = gr; g.fillRect(W * 0.3, H * 0.86 - H * 0.8 * k, W * 0.4, H * 0.8 * k); g.beginPath(); g.arc(W / 2, H * 0.9, W * 0.3, 0, 7); g.fillStyle = '#e8262a'; g.fill(); }, { px: 256, emissive: true }); scene.add(meter);
  const b = brand(); b.root.position.set(-1.1, 0, 0.5); b.root.rotation.y = 0.9; scene.add(b.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      const k = easeIn(range(t, 0.1, 3.2)) * 0.8 + 0.2 * range(t, 0, 3.3);
      fu.heat(k);
      clk.tex.redraw(9 + easeIn(range(t, 1.9, 3.35)) * 6);
      meter.position.set(-0.45, 1.75, 0.2); meter.tex.redraw(k); popIn(meter, t, 1.2, 1.45);
      const pump = Math.sin(t * 9) * 0.25 * range(t, 0.2, 0.5);
      standPose(b, t, { rSh: [-0.9 + pump, 0, -0.2], rEl: [-0.6, 0, 0], lSh: [-0.9 + pump, 0, 0.2], lEl: [-0.6, 0, 0], head: [0, 0, 0] });
      b.surprise(0.4 * k); b.setMouth(0.3 * k);
      const sh = shake(t * 30, 2 * k);
      const kc = easeInOut(range(t, 0, 3.4));
      place(c, [lerp(0.3, 0.6, kc) + sh[0] * 3, lerp(1.7, 1.5, kc) + sh[1] * 3, lerp(4.4, 3.5, kc)], [0, 1.15, 0]);
      face(meter, c);
      return { dof: { focus: 3.8, aperture: 0, maxblur: 0 }, bloom: 0.6 + 0.6 * k };
    },
  };
}

// ============ SHOT 10: no gold ============
function shotNoGold({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  const L = labSet(scene, { tableAt: [0, 0, 0.55] });
  const b = brand(); b.root.position.set(0, 0, -0.15); scene.add(b.root);
  const ds = dish(0.2); ds.position.set(0, L.tb.top, 0.6); scene.add(ds);
  const x = transparentCard(card(0.6, 0.6, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = '#e8262a'; g.lineWidth = W * 0.14; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.15, H * 0.15); g.lineTo(W * 0.85, H * 0.85); g.moveTo(W * 0.85, H * 0.15); g.lineTo(W * 0.15, H * 0.85); g.stroke(); }, { px: 256, emissive: true })); scene.add(x);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      shrugPose(b, t, easeOut(range(t, 0.05, 0.35))); b.setMouth(0.15);
      x.position.set(0, L.tb.top + 0.3, 0.75); popIn(x, t, 0.15, 0.35);
      place(c, [0.2, 1.4, lerp(2.7, 2.5, t)], [0, 1.25, 0.2]);
      face(x, c);
      return { dof: { focus: 2.4, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 11: instead, white drops appeared that glowed in the dark! ============
function shotGlow({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  labSet(scene, { noTable: true });
  sky(scene, ...DARK);
  const fu = furnace(1); scene.add(fu);
  const tip = fu.tipLocal;
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, tip.y - 0.15, 16), new THREE.MeshStandardMaterial({ color: 0x6a4022 })); stool.position.set(tip.x + 0.05, (tip.y - 0.15) / 2, 0); scene.add(stool);
  const ds = dish(0.22); ds.position.set(tip.x + 0.05, tip.y - 0.15, 0); scene.add(ds);
  const blobs = [0, 1, 2, 3].map(i => { const bl = phosBlob(0.035, i + 1); bl.position.set(tip.x + 0.05 + [0, 0.07, -0.06, 0.03][i], tip.y - 0.15 + ds.waterY - 0.01, [0, 0.05, 0.04, -0.07][i]); scene.add(bl); return bl; });
  const drop = phosBlob(0.025, 9); scene.add(drop);
  const green = new THREE.PointLight(0x7aff8a, 0, 5, 1.6); green.position.set(tip.x + 0.05, tip.y + 0.15, 0.2); scene.add(green);
  const b = brand(); b.root.position.set(tip.x + 0.75, 0, 0.55); b.root.rotation.y = -2.0; scene.add(b.root);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      const dk = easeInOut(range(t, 0, 0.7));
      darken(scene, dk); fu.heat(1 - 0.85 * dk);
      // a drop every 0.6 s from 0.6 s on; blobs appear one by one
      const per = 0.6, t0 = 0.6, n = Math.floor((t - t0) / per);
      const ph = ((t - t0) % per + per) % per;
      drop.visible = t > t0; drop.position.set(tip.x + 0.02, tip.y - 0.02 - easeIn(ph / per) * (0.17 - ds.waterY + 0.02), 0); drop.glow(0.7);
      blobs.forEach((bl, i) => { const on = n > i; bl.visible = on; bl.glow(on ? Math.min(1, 0.4 + 0.3 * (t - t0 - (i + 1) * per) + 0.3 * range(t, 1.9, 2.5)) : 0); });
      const glowK = range(t, 0.9, 2.5);
      green.intensity = 0.4 + 3.5 * glowK;
      standPose(b, t, { chest: [0.2, 0, 0], head: [0.35, 0, 0], lSh: [-0.5, 0, 0.5], lEl: [-1.4, 0, 0], rSh: [-0.5, 0, -0.5], rEl: [-1.4, 0, 0] });
      b.surprise(easeOut(range(t, 1.9, 2.2))); b.setMouth(0.9 * easeOut(range(t, 1.9, 2.2)));
      const k = easeInOut(range(t, 0, 3.55));
      place(c, [tip.x + lerp(-0.5, -0.3, k), lerp(1.5, 1.4, k), lerp(2.5, 1.85, k)], [tip.x + 0.1, 1.1, 0]);
      return { dof: { focus: lerp(2.3, 1.8, k), aperture: 0.002, maxblur: 0.008 }, bloom: 0.9, exposure: lerp(1, 1.15, dk) };
    },
  };
}

// ============ SHOT 12: he called it phosphorus, the light-bearer ============
function shotName({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 });
  labSet(scene, { noTable: true });
  sky(scene, ...DARK); darken(scene, 1);
  const b = brand(); b.root.position.set(0.6, 0, 0); b.root.rotation.y = -0.25; scene.add(b.root);
  const jar = flask(0.11, 0xb8ffb0); jar.liq.emissive.set(0x7aff8a); jar.liq.emissiveIntensity = 2.2; holdIn(b, 'r', jar, [0, -0.1, 0.03]);
  const jg = glowSprite(0x7aff8a, 1.3); scene.add(jg);
  const pl = new THREE.PointLight(0x7aff8a, 6, 6, 1.5); scene.add(pl);
  const t1 = bigText('PHOSPHORUS', 2.3, 0.5, '#b8ffb0'); scene.add(t1);
  const t2 = bigText('= LIGHT-BEARER', 2.0, 0.36, '#ffffff'); scene.add(t2);
  const c = cam(32); const wp = new THREE.Vector3();
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 3, [-3, 6, 5]);
      const up = easeOut(range(t, 0.0, 0.5));
      standPose(b, t, { rSh: [-2.7 * up, 0, -0.2], rEl: [-0.2, 0, 0], head: [-0.25 * up, -0.1, 0], lSh: [-0.2, 0, 0.5], lEl: [-0.4, 0, 0] });
      jar.rotation.set(2.9 * up, 0, 0);
      b.surprise(0.6); b.setMouth(0.6);
      scene.updateMatrixWorld(true); jar.getWorldPosition(wp);
      jg.position.copy(wp).add(V(0, 0.05, 0.05)); jg.scale.setScalar(1.2 + 0.1 * Math.sin(t * 6)); pl.position.copy(wp).add(V(0, 0.1, 0.3));
      t1.position.set(-1.0, 2.3, 0.2); popIn(t1, t, 0.3, 0.55);
      t2.position.set(-1.0, 1.85, 0.2); popIn(t2, t, 1.36, 1.6);
      const k = easeInOut(range(t, 0, 2.7));
      place(c, [lerp(-0.3, -0.1, k), lerp(1.6, 1.75, k), lerp(5.0, 4.5, k)], [-0.1, 1.8, 0]);
      face(t1, c); face(t2, c);
      return { dof: { focus: 4.2, aperture: 0, maxblur: 0 }, bloom: 1.4, exposure: 1.3 };
    },
  };
}

// ============ SHOT 13: the first new element found since ancient times ============
function shotTiles({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...DAY);
  const old = [['Au', 79, 'Gold'], ['Ag', 47, 'Silver'], ['Cu', 29, 'Copper'], ['Fe', 26, 'Iron'], ['Pb', 82, 'Lead'], ['Sn', 50, 'Tin'], ['Hg', 80, 'Mercury'], ['S', 16, 'Sulfur'], ['C', 6, 'Carbon']];
  const T = old.map(([s, n, nm], i) => { const tl = tile(s, n, nm, '#b8925a', '#ffffff', 0.8); tl.position.set(-2.6 + (i % 5) * 0.9, 2.6 - Math.floor(i / 5) * 0.9, 0); scene.add(tl); return tl; });
  const hdr = label('KNOWN SINCE ANCIENT TIMES', 4.2, 0.4, '#5a3a1a', '#ffffff'); hdr.position.set(-0.8, 3.35, 0); scene.add(hdr);
  const P = tile('P', 15, 'Phosphorus', '#2fb85a', '#ffffff', 0.8); scene.add(P);
  const pg = glowSprite(0x7aff8a, 2.2); scene.add(pg);
  const yr = label('1669', 0.8, 0.32, '#d8262a', '#ffffff'); scene.add(yr);
  const p = sci(); p.root.position.set(2.4, 0, 0.6); p.root.rotation.y = -0.6; scene.add(p.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 2, 0), 5, [-3, 6, 5]);
      T.forEach((tl, i) => popIn(tl, t, 0.02 * i, 0.02 * i + 0.25));
      const fk = easeOut(range(t, 0.4, 1.3));
      const px = lerp(4.5, 1.1, fk), py = lerp(4.0, 1.7, fk);
      P.position.set(px, py, 0.05); P.rotation.z = (1 - fk) * 1.2; P.scale.setScalar(lerp(1.6, 1.15, fk));
      pg.position.set(px, py, -0.05); pg.material.opacity = 0.7 + 0.2 * Math.sin(t * 6);
      yr.position.set(1.1, 1.05, 0.1); popIn(yr, t, 1.4, 1.6);
      pointPose(p, t, 'l', { head: [0, -0.3, 0] }); p.surprise(0.5);
      const sh = t > 1.3 && t < 1.55 ? shake(t * 40, 4) : [0, 0, 0];
      const k = easeInOut(range(t, 0, 3.1));
      place(c, [lerp(-0.2, 0.2, k) + sh[0] * 5, lerp(2.2, 2.1, k) + sh[1] * 5, lerp(7.6, 6.6, k)], [0.1, 2.05, 0]);
      return { dof: { focus: 6.6, aperture: 0, maxblur: 0 }, bloom: 0.6 };
    },
  };
}

// ============ SHOT 14: why was it in pee? your body uses it in your bones and your DNA ============
function shotBody({ makeStage }) {
  const scene = makeStage({ shadowSize: 5 });
  sky(scene, ...DAY);
  const p = kid(); p.root.position.set(0, 0, 0); scene.add(p.root);
  const q = qmark(0.6); scene.add(q);
  const bn = bone(0.9, 0.08); scene.add(bn);
  const dn = dna(1.6, 0.25, 1.6); scene.add(dn);
  const l1 = label('BONES', 1.0, 0.32, '#ffffff', '#1a1a1a'); scene.add(l1);
  const l2 = label('DNA', 0.8, 0.32, '#ffffff', '#1a1a1a'); scene.add(l2);
  const pP = [0, 1].map(() => { const tl = tile('P', 15, 'Phosphorus', '#2fb85a', '#ffffff', 0.34); scene.add(tl); return tl; });
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1.5, 0), 5, [-3, 6, 5]);
      if (t < 1.5) shrugPose(p, t, easeOut(range(t, 0.1, 0.4))); else standPose(p, t, { lSh: [-0.6, 0, 0.6], lEl: [-0.4, 0, 0], rSh: [-0.6, 0, -0.6], rEl: [-0.4, 0, 0] });
      q.position.set(0.35, 2.1, 0.2); popIn(q, t, 0.2, 0.45); q.visible = t < 1.5;
      bn.position.set(-1.35, 1.35, 0.2); bn.rotation.z = 0.3 + Math.sin(t * 2) * 0.05; popIn(bn, t, 2.9, 3.15);
      dn.position.set(1.35, 1.35, 0.2); dn.rotation.y = t * 1.5; popIn(dn, t, 3.7, 3.95);
      l1.position.set(-1.35, 0.6, 0.4); popIn(l1, t, 3.0, 3.2);
      l2.position.set(1.35, 0.35, 0.4); popIn(l2, t, 3.8, 4.0);
      pP[0].position.set(-1.35, 2.05, 0.3); popIn(pP[0], t, 3.2, 3.4);
      pP[1].position.set(1.35, 2.35, 0.3); popIn(pP[1], t, 4.0, 4.2);
      const k = easeInOut(range(t, 0, 4.4));
      place(c, [lerp(0.3, 0, k), lerp(1.5, 1.45, k), lerp(4.3, 5.0, k)], [0, 1.35, 0]);
      [q, l1, l2, ...pP].forEach(o => face(o, c));
      return { dof: { focus: 4.6, aperture: 0, maxblur: 0 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 15: today it's on the strip of a matchbox ============
function shotMatch({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  sky(scene, ...DAY);
  const mb = matchbox(1); mb.rotation.y = 0; scene.add(mb);
  const m = match(0.75); scene.add(m);
  const sp = sparks(120, { speed: 2.5, spread: 1, gravity: -4, life: 0.7, color: [1, 0.7, 0.25], size: 0.04, seed: 7, dir: V(0, 0.5, 1) }); scene.add(sp);
  const lab = label('PHOSPHORUS STRIP', 1.0, 0.2, '#2fb85a', '#ffffff'); scene.add(lab);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 0.2, 0), 2, [-3, 6, 5]);
      // strike: head drags along the front strip from x=-0.4 to 0.45 between 0.7 and 1.1 (slow-mo), then lifts
      const zf = mb.Wd / 2 + 0.05;
      const sk = range(t, 0.7, 1.1);
      const hx = lerp(-0.45, 0.5, easeIn(sk)) + (t > 1.1 ? (t - 1.1) * 0.25 : 0);
      const hy = t < 1.1 ? mb.Hh * 0.55 : mb.Hh * 0.55 + easeOut(range(t, 1.1, 1.8)) * 0.35;
      m.position.set(hx, hy, zf); m.rotation.set(0.15, 0, t < 1.1 ? 2.2 : lerp(2.2, 0.6, easeOut(range(t, 1.1, 1.8))));
      // keep the head at (hx,hy): match origin is at the tail end, so offset by the length along its axis
      const a = m.rotation.z; m.position.set(hx + Math.sin(a) * m.tipY, hy - Math.cos(a) * m.tipY, zf);
      const lit = t > 1.0; m.flame.visible = lit; m.flame.update(t, lit ? easeOut(range(t, 1.0, 1.3)) * 1.2 : 0);
      sp.position.set(hx, hy, zf); sp.update(t - 0.95);
      lab.position.set(0, mb.Hh + 0.3, -0.1); popIn(lab, t, 0.2, 0.45);
      const k = easeInOut(range(t, 0, 2.3));
      place(c, [lerp(-0.6, 0.2, k), lerp(0.75, 0.6, k), lerp(2.3, 1.9, k)], [0, 0.22, 0.2]);
      face(lab, c);
      return { dof: { focus: 1.9, aperture: 0.002, maxblur: 0.008 }, bloom: 0.9 };
    },
  };
}

// ============ SHOT 16: he hunted for a magic stone, and found real magic in a bucket of pee (+ end title) ============
function shotEnd({ makeStage }) {
  const scene = makeStage({ shadowSize: 4 });
  const L = labSet(scene, { tableAt: [0, 0, 0.3] });
  const g = gem(0.12); scene.add(g);
  const b = brand(); b.root.position.set(0.35, 0, -0.45); b.root.rotation.y = -0.2; scene.add(b.root);
  const bk = bucket(1.1); bk.position.set(-0.45, L.tb.top, 0.4); scene.add(bk);
  const jar = flask(0.12, 0xb8ffb0); jar.liq.emissive.set(0x7aff8a); jar.liq.emissiveIntensity = 0; jar.position.set(0.35, L.tb.top, 0.45); scene.add(jar);
  const jg = glowSprite(0x7aff8a, 1.2); scene.add(jg);
  const bg = glowSprite(0x7aff8a, 0.9); scene.add(bg);
  const pl = new THREE.PointLight(0x7aff8a, 0, 6, 1.5); scene.add(pl);
  const rl = new THREE.PointLight(0xff3a3a, 3, 4, 1.5); scene.add(rl);
  const title = bigText('LIGHT FROM PEE', 1.9, 0.4, '#ffd34a'); scene.add(title);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      sunAt(scene, V(0, 1, 0), 4, [-3, 6, 5]);
      const dk = easeInOut(range(t, 1.3, 2.0));
      darken(scene, 0.35 + 0.6 * dk); if (dk > 0.5) sky(scene, ...DARK);
      // magic stone floats, then dims and drops
      const gd = easeIn(range(t, 1.3, 1.8));
      g.position.set(-1.0, L.tb.top + 0.35 + 0.05 * Math.sin(t * 2) - 0.27 * gd, 0.45); g.rotation.y = t; g.glow.material.opacity = 0.5 * (1 - gd); g.mesh.material.emissiveIntensity = 0.9 * (1 - gd) + 0.05; rl.intensity = 3 * (1 - gd);
      const gk = easeOut(range(t, 1.6, 2.6));
      jar.liq.emissiveIntensity = 2.2 * gk; jg.position.set(0.35, L.tb.top + 0.15, 0.5); jg.material.opacity = 0.7 * gk; jg.scale.setScalar(1.1 + 0.1 * Math.sin(t * 5));
      bg.position.set(-0.45, L.tb.top + 0.5, 0.45); bg.material.opacity = 0.4 * gk; bk.topMesh.material.emissive.set(0x7aff8a); bk.topMesh.material.emissiveIntensity = 0.7 * gk; bk.topMesh.material.color.set(0xc8ff90);
      pl.position.set(0, L.tb.top + 0.6, 0.9); pl.intensity = 2.5 * gk;
      standPose(b, t, { lSh: [-0.8 * gk, 0, 0.6 * gk + 0.16], lEl: [-0.6 * gk, 0, 0], rSh: [-0.8 * gk, 0, -0.6 * gk - 0.16], rEl: [-0.6 * gk, 0, 0], head: [0.25, 0, 0] });
      b.surprise(gk); b.setMouth(0.7 * gk);
      title.position.set(0, 1.64, 0.5); popIn(title, t, 5.09, 5.4);
      const k1 = easeInOut(range(t, 0, 4.7)), k2 = easeInOut(range(t, 5.0, 8.9));
      place(c, [lerp(-0.8, 0.1, k1), lerp(1.5, 1.45, k1) + 0.35 * k2, lerp(2.6, 2.3, k1) + 1.4 * k2], [lerp(-0.6, 0, k1), lerp(1.05, 1.2, k1) + 0.45 * k2, 0.3]);
      face(title, c);
      return { dof: { focus: lerp(2.4, 2.1, k1) + 1.4 * k2, aperture: 0.002 * (1 - k2), maxblur: 0.008 }, bloom: 0.8, exposure: 1.05 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 6.16, build: shotScreen },
  { start: 6.16, end: 8.69, build: shotRecord },
  { start: 8.69, end: 12.02, build: shotStone },
  { start: 12.02, end: 15.61, build: shotGold },
  { start: 15.61, end: 20.03, build: shotHamburg },
  { start: 20.03, end: 23.55, build: shotYellow },
  { start: 23.55, end: 27.80, build: shotBarrels },
  { start: 27.80, end: 30.39, build: shotBoil },
  { start: 30.39, end: 33.76, build: shotHeat },
  { start: 33.76, end: 34.81, build: shotNoGold },
  { start: 34.81, end: 38.36, build: shotGlow },
  { start: 38.36, end: 41.03, build: shotName },
  { start: 41.03, end: 44.14, build: shotTiles },
  { start: 44.14, end: 48.60, build: shotBody },
  { start: 48.60, end: 50.86, build: shotMatch },
  { start: 50.86, end: DURATION + 1, build: shotEnd },
];
