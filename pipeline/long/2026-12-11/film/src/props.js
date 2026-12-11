import * as THREE from 'three';
import { materials } from './materials.js';
import { glowTexture, rng } from './textures.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...p); m.rotation.set(...r); return m;
};

// ---------- pistol (barrel along +x, muzzle at .muzzle) ----------
export function pistol() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.19, 0.036, 0.03, M.gun, [0, 0.03, 0]));
  for (let i = 0; i < 7; i++) g.add(box(0.003, 0.03, 0.031, M.gunDark, [-0.085 + i * 0.007, 0.032, 0]));
  g.add(box(0.05, 0.012, 0.031, M.gunDark, [0.02, 0.03, 0])); // ejection port
  g.add(box(0.17, 0.022, 0.026, M.gunDark, [0.005, 0.003, 0]));
  const grip = box(0.04, 0.115, 0.03, M.gunDark, [-0.065, -0.052, 0], [0, 0, 0.22]); g.add(grip);
  const tg = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 20, Math.PI), M.gunDark);
  tg.rotation.z = Math.PI; tg.position.set(-0.012, -0.008, 0); g.add(tg);
  g.add(box(0.004, 0.018, 0.006, M.gunDark, [-0.014, -0.015, 0], [0, 0, 0.3]));
  g.add(box(0.008, 0.008, 0.006, M.gunDark, [0.088, 0.052, 0]));
  g.add(box(0.012, 0.008, 0.02, M.gunDark, [-0.088, 0.052, 0]));
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), M.mouth);
  bore.rotation.z = Math.PI / 2; bore.position.set(0.0955, 0.03, 0); g.add(bore);
  g.muzzle = new THREE.Vector3(0.1, 0.03, 0);
  return shadow(g);
}

// first person arm holding the pistol (pistol frame = arm frame)
export function gunArm() {
  const M = materials();
  const g = new THREE.Group();
  const gun = pistol(); g.add(gun);
  const hand = new THREE.Group(); g.add(hand);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 24), M.skin);
  palm.scale.set(0.95, 1.1, 0.8); palm.position.set(-0.075, -0.06, 0); hand.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.035, 4, 10), M.skin);
    f.rotation.x = Math.PI / 2; f.position.set(-0.045 - i * 0.004, -0.03 - i * 0.022, 0.026); hand.add(f);
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 10), M.skin);
  th.rotation.set(0, 0, -1.2); th.position.set(-0.04, 0.0, -0.022); hand.add(th);
  const fa = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.45, 8, 20), M.skin);
  fa.rotation.z = 1.05; fa.position.set(-0.29, -0.2, 0); hand.add(fa);
  g.muzzle = gun.muzzle;
  return shadow(g);
}

// ---------- bullet (nose along +y) with mushroom morph ----------
export function bullet(scale = 1) {
  const M = materials();
  const A = [[0, 0], [0.0052, 0], [0.0057, 0.0015], [0.0057, 0.006], [0.0057, 0.0105], [0.0052, 0.0135], [0.0042, 0.016], [0.0026, 0.0178], [0, 0.0186]];
  const B = [[0, 0.001], [0.0052, 0.001], [0.006, 0.0025], [0.0068, 0.006], [0.0095, 0.0085], [0.0125, 0.0098], [0.0118, 0.0108], [0.006, 0.0112], [0, 0.0112]];
  const smoothP = (P) => { const c = new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))); return c.getPoints(28); };
  const mk = (P) => new THREE.LatheGeometry(smoothP(P), 64);
  const ga = mk(A), gb = mk(B);
  // jagged splatter on the mushroom
  const p = gb.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const rad = Math.hypot(x, z);
    if (rad > 0.0065) { const a = Math.atan2(z, x); const k = 1 + (Math.sin(a * 6) * 0.09 + Math.sin(a * 11 + 1.3) * 0.05) * ((rad - 0.0065) / 0.006); p.setX(i, x * k); p.setZ(i, z * k); }
  }
  ga.morphAttributes.position = [gb.attributes.position];
  ga.computeVertexNormals();
  const m = new THREE.Mesh(ga, M.copper.clone());
  m.material.emissive = new THREE.Color(0x7a2408);
  m.scale.setScalar(scale);
  m.morphTargetInfluences = [0];
  m.castShadow = true;
  return m;
}

// ---------- sword (blade along +y, origin at grip) ----------
export function sword() {
  const M = materials();
  const g = new THREE.Group();
  const bg = new THREE.BoxGeometry(0.05, 0.85, 0.008, 1, 16, 1);
  const p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.425, t = y / 0.85;
    const w = t > 0.88 ? (1 - t) / 0.12 : 1 - t * 0.25;
    p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * (Math.abs(p.getX(i)) > 0.015 ? 0.35 : 1));
  }
  bg.translate(0, 0.425 + 0.09, 0); bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, M.steelBright));
  g.add(box(0.008, 0.6, 0.0095, M.steelDark, [0, 0.4, 0]));
  g.add(box(0.2, 0.022, 0.03, M.steelDark, [0, 0.08, 0]));
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), M.leather); g.add(gr);
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), M.steelDark); pm.position.y = -0.08; g.add(pm);
  g.tip = new THREE.Vector3(0, 0.94, 0);
  return shadow(g);
}

// ---------- heater shield (front +z) ----------
export function shield() {
  const M = materials();
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.32); s.lineTo(0.27, 0.32);
  s.bezierCurveTo(0.29, 0.0, 0.2, -0.25, 0, -0.42);
  s.bezierCurveTo(-0.2, -0.25, -0.29, 0.0, -0.27, 0.32);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 3, curveSegments: 32 });
  // curve it a bit
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 0.5); }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, M.steel));
  const pts = s.getSpacedPoints(26);
  for (const q of pts) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), M.steelDark); r.position.set(q.x * 0.9, q.y * 0.9, 0.034 - q.x * q.x * 0.45); g.add(r); }
  return shadow(g);
}

// ---------- spiked mace (handle along +y, origin at grip) ----------
export function mace() {
  const M = materials();
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 16), M.steelDark); h.position.y = 0.2; g.add(h);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16), M.leather); g.add(wrap);
  const head = new THREE.Group(); head.position.y = 0.53; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 32, 24), M.steel));
  const N = 22;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
    const dir = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 12), M.steelBright);
    c.position.copy(dir.clone().multiplyScalar(0.085));
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.add(c);
  }
  g.head = head;
  return shadow(g);
}

// ---------- arrow (points +z, tip at origin) ----------
export function arrow() {
  const M = materials();
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.74, 10), M.wood);
  sh.rotation.x = Math.PI / 2; sh.position.z = -0.42; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.055, 4), M.steelDark);
  hd.rotation.x = Math.PI / 2; hd.position.z = -0.027; g.add(hd);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.1), M.feather);
    const a = i * Math.PI * 2 / 3;
    f.rotation.set(0, 0, a); f.rotateX(Math.PI / 2); f.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.014, -0.72);
    g.add(f);
  }
  return shadow(g);
}

// ---------- bow (vertical, faces +z, grip at origin), dynamic draw ----------
export function bow() {
  const M = materials();
  const g = new THREE.Group();
  const L = 0.72;
  const limbMesh = new THREE.Mesh(new THREE.BufferGeometry(), M.woodDark); g.add(limbMesh);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), M.leather); g.add(grip);
  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6), M.string);
  const s2 = s1.clone(); g.add(s1, s2);
  const tmp = new THREE.Vector3();
  function seg(m, a, b) {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); m.scale.set(1, tmp.length(), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
  }
  g.nock = new THREE.Vector3();
  g.update = (draw) => {
    const k = 0.1 + 0.16 * draw;
    const ys = L * (1 - 0.06 * draw);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24 * 2 - 1;
      pts.push(new THREE.Vector3(0, t * ys, -k * t * t - 0.02 * Math.abs(t) ** 4 * (1 - draw)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    limbMesh.geometry.dispose();
    limbMesh.geometry = new THREE.TubeGeometry(curve, 48, 0.011, 8, false);
    const top = pts[24], bot = pts[0];
    g.nock.set(0, 0.035, -k - 0.02 - 0.58 * draw);
    seg(s1, top, g.nock); seg(s2, bot, g.nock);
  };
  g.update(0);
  return shadow(g);
}

// ---------- wooden armor stand ----------
export function stand() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.075, 1.5, 0.075, M.wood, [0, 0.75, 0]));
  g.add(box(0.4, 0.06, 0.07, M.wood, [0, 1.38, 0]));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const leg = box(0.06, 0.55, 0.06, M.wood);
    leg.position.set(Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2);
    leg.lookAt(Math.cos(a) * 2, 0.2, Math.sin(a) * 2); leg.rotateX(Math.PI / 2 - 0.65);
    g.add(leg);
    g.add(box(0.12, 0.05, 0.09, M.wood, [Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38], [0, -a, 0]));
  }
  return shadow(g);
}

// ---------- effects ----------
let _glow;
export function glowSprite(color = 0xffffff, size = 1) {
  _glow = _glow || glowTexture();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

// deterministic spark burst: update(dt since burst)
export function sparks(count = 60, { speed = 2.5, spread = 1, gravity = -6, life = 0.6, color = [1, 0.75, 0.3], size = 0.02, seed = 9, dir = new THREE.Vector3(0, 0, 1) } = {}) {
  const r = rng(seed);
  _glow = _glow || glowTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: _glow, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const V = [], Lf = [];
  const d = dir.clone().normalize();
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(spread).add(d).normalize().multiplyScalar(speed * (0.3 + r() * 0.9));
    V.push(v); Lf.push(life * (0.4 + r() * 0.8));
  }
  pts.update = (t) => {
    for (let i = 0; i < count; i++) {
      const tt = Math.max(0, t), v = V[i];
      pos[i * 3] = v.x * tt; pos[i * 3 + 1] = v.y * tt + 0.5 * gravity * tt * tt; pos[i * 3 + 2] = v.z * tt;
      const a = t < 0 ? 0 : Math.max(0, 1 - tt / Lf[i]);
      col[i * 3] = color[0] * a * 3; col[i * 3 + 1] = color[1] * a * 3; col[i * 3 + 2] = color[2] * a * 3;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.update(-1);
  return pts;
}

// glowing tracer streak between two points
export function streak(color = 0xfff2dd) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const tmp = new THREE.Vector3();
  m.set = (a, b, r = 0.003, op = 0.7) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); const L = tmp.length();
    m.scale.set(r, Math.max(L, 1e-4), r);
    if (L > 1e-5) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
    m.material.opacity = op; m.visible = op > 0.001 && L > 1e-4;
  };
  return m;
}

// ---------- red impact ripple overlay ----------
const NOISE = `
float h3(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export function rippleOverlay(target) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector3() }, uRadius: { value: 0 }, uAmp: { value: 0 },
      uTime: { value: 0 }, uRings: { value: 160 }, uSpot: { value: 0.04 }, uBlot: { value: 0 }, uSpotAmp: { value: 1 },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + `
      uniform vec3 uCenter; uniform float uRadius,uAmp,uTime,uRings,uSpot,uBlot,uSpotAmp; varying vec3 vPos;
      void main(){
        float d = distance(vPos,uCenter);
        float front = 1.0 - smoothstep(uRadius*0.75, uRadius, d);
        float wob = n3(vPos*30.0)*0.012;
        float rings = pow(0.5+0.5*sin((d+wob*0.4)*uRings - uTime*9.0), 7.0);
        float fall = mix(1.0, 0.45, clamp(d/max(uRadius,1e-3),0.,1.));
        float bl = smoothstep(0.55, 0.8, n3(vPos*22.0 + vec3(0.,uTime*0.3,0.))*0.7 + n3(vPos*60.0)*0.3);
        float core = exp(-d*d/(uSpot*uSpot));
        float a = (rings*0.85*fall)*front*uAmp + bl*uBlot*front + core*uSpotAmp*uAmp;
        a = clamp(a,0.,1.);
        vec3 c = mix(vec3(0.9,0.05,0.06), vec3(1.0,0.45,0.42), core*0.6 + rings*0.25);
        gl_FragColor = vec4(c*(1.0+core*0.8), a*0.88);
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(target.geometry, mat);
  m.renderOrder = 5;
  target.add(m);
  return m;
}

// ======================================================================
// 2026-12-11 props: Röntgen's lab (all procedural)
// ======================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = (...a) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; };
  t.redraw(0);
  return t;
}

export function labTable(w = 1.5, d = 0.75, h = 0.85) {
  const M = materials(); const g = new THREE.Group();
  g.add(box(w, 0.05, d, M.wood, [0, h - 0.025, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.06, h - 0.05, 0.06, M.woodDark, [sx * (w / 2 - 0.07), (h - 0.05) / 2, sz * (d / 2 - 0.07)]));
  g.add(box(w - 0.14, 0.08, 0.03, M.woodDark, [0, h - 0.09, d / 2 - 0.07]));
  return shadow(g);
}

// Crookes / Hittorf tube along x, centre at origin. setGlow(0..1)
export function crookesTube() {
  const M = materials(); const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = i / 24; const x = -0.2 + a * 0.4; const r = 0.022 + 0.06 * Math.sin(Math.min(1, a * 1.25) * Math.PI * 0.5) * (a < 0.8 ? 1 : 1 - (a - 0.8) * 2.5); pts.push(new THREE.Vector2(Math.max(0.02, r), x)); }
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, emissive: 0x7a55ff, emissiveIntensity: 0 });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glassM); glass.rotation.z = -Math.PI / 2; g.add(glass);
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 20), M.copper); cap.rotation.z = Math.PI / 2; cap.position.x = s * 0.215; g.add(cap);
  }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 10), M.steel); pin.position.set(0.05, 0.055, 0); g.add(pin);
  const inner = glowSprite(0x9a7bff, 0.2); inner.material.opacity = 0; g.add(inner);
  const inner2 = glowSprite(0x7dffb0, 0.1); inner2.position.x = 0.12; inner2.material.opacity = 0; g.add(inner2);
  // clamp stand
  const base = box(0.16, 0.025, 0.12, M.woodDark, [0, -0.1, 0]); g.add(base);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), M.steelDark); rod.position.y = -0.05; g.add(rod);
  g.setGlow = v => { glassM.emissiveIntensity = v * 0.9; inner.material.opacity = v * 0.8; inner2.material.opacity = v * 0.7; inner.scale.setScalar(0.18 + v * 0.06); };
  g.glass = glass;
  shadow(g); glass.castShadow = false;
  return g;
}

// induction coil: wooden box + copper cylinder + two spark terminals
export function inductionCoil() {
  const M = materials(); const g = new THREE.Group();
  g.add(box(0.34, 0.08, 0.18, M.woodDark, [0, 0.04, 0]));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 32), M.copper); c.rotation.z = Math.PI / 2; c.position.y = 0.15; g.add(c);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8), M.steel); r.position.set(s * 0.12, 0.2, 0); g.add(r);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), M.steelBright); b.position.set(s * 0.12, 0.28, 0); g.add(b);
  }
  return shadow(g);
}

export function blackBox(w = 0.5, h = 0.2, d = 0.2) {
  const m = std(0x16161a, { roughness: 0.95 });
  const g = new THREE.Group();
  const b = box(w, h, d, m); g.add(b); g.mesh = b;
  // cardboard folds
  const edge = std(0x26262c, { roughness: 0.9 });
  g.add(box(w + 0.004, 0.006, d + 0.004, edge, [0, h / 2 - 0.02, 0]));
  return shadow(g);
}

// fluorescent screen on a little stand, facing +z. setGlow(0..1)
export function glowScreen(w = 0.24, h = 0.17) {
  const M = materials(); const g = new THREE.Group();
  const tex = canvasTex(256, 192, (c, W, H) => { c.fillStyle = '#e8e4c8'; c.fillRect(0, 0, W, H); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(160,170,120,${0.08 + (i % 7) * 0.02})`; c.fillRect((i * 97) % W, (i * 57) % H, 2, 2); } });
  const fm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0x5cff8a, emissiveIntensity: 0 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm); face.position.set(0, 0.16 + h / 2, 0.006); g.add(face);
  g.add(box(w + 0.03, h + 0.03, 0.01, M.woodDark, [0, 0.16 + h / 2, 0]));
  g.add(box(0.02, 0.16, 0.02, M.woodDark, [0, 0.08, -0.01]));
  g.add(box(0.14, 0.02, 0.1, M.woodDark, [0, 0.01, -0.01]));
  const glow = glowSprite(0x6dff9a, 0.6); glow.position.set(0, 0.16 + h / 2, 0.03); glow.material.opacity = 0; g.add(glow);
  const light = new THREE.PointLight(0x6dff9a, 0, 3, 1.5); light.position.set(0, 0.16 + h / 2, 0.15); g.add(light);
  g.center = new THREE.Vector3(0, 0.16 + h / 2, 0.01);
  g.setGlow = v => { fm.emissiveIntensity = v * 0.9; glow.material.opacity = v * 0.22; glow.scale.setScalar(0.3 + v * 0.15); light.intensity = v * 2.0; };
  shadow(g); return g;
}

// oil lamp: brass base, chimney, flame. setOn(0..1)
export function oilLamp() {
  const g = new THREE.Group();
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8963a, metalness: 1, roughness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.03, 24), brass); base.position.y = 0.015; g.add(base);
  const font = new THREE.Mesh(new THREE.SphereGeometry(0.065, 24, 16), brass); font.scale.y = 0.7; font.position.y = 0.08; g.add(font);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.16, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  chim.position.y = 0.2; g.add(chim);
  const flame = glowSprite(0xffb050, 0.12); flame.position.y = 0.16; g.add(flame);
  const flame2 = glowSprite(0xfff0c0, 0.05); flame2.position.y = 0.155; g.add(flame2);
  const light = new THREE.PointLight(0xffb060, 1.5, 4, 1.5); light.position.y = 0.2; g.add(light);
  g.setOn = v => { flame.material.opacity = v; flame2.material.opacity = v; flame.scale.setScalar(0.04 + 0.1 * v); light.intensity = 1.6 * v; };
  shadow(g); chim.castShadow = false; return g;
}

// gold Nobel-style medal (generic design, no likeness): radius r, faces ±z
export function medal(r = 0.3) {
  const tex = canvasTex(512, 512, (c, W) => {
    const g = c.createRadialGradient(W / 2, W / 2, 40, W / 2, W / 2, W / 2); g.addColorStop(0, '#fff4c0'); g.addColorStop(1, '#c8902c');
    c.fillStyle = g; c.fillRect(0, 0, W, W);
    c.strokeStyle = '#8a5a14'; c.lineWidth = 10; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 22, 0, 7); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 70, 0, 7); c.stroke();
    // laurel
    c.fillStyle = '#9a6a1c';
    for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const a = Math.PI / 2 + s * (0.5 + i * 0.12); const x = W / 2 + Math.cos(a) * (W / 2 - 100), y = W / 2 + Math.sin(a) * (W / 2 - 100); c.save(); c.translate(x, y); c.rotate(a + s * 0.6); c.beginPath(); c.ellipse(0, 0, 16, 7, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#7a4c10'; c.textAlign = 'center'; c.font = '700 58px Cap, sans-serif'; c.fillText('PHYSICS', W / 2, W / 2 - 4); c.font = '700 74px Cap, sans-serif'; c.fillText('1901', W / 2, W / 2 + 78);
    c.font = '700 34px Cap, sans-serif'; c.fillText('★', W / 2, W / 2 - 92);
  });
  tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2;
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xffd27a, map: tex, bumpMap: tex, bumpScale: 3, metalness: 1, roughness: 0.25, clearcoat: 0.6 });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0xe0a83c, metalness: 1, roughness: 0.3 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.12, 64), [edge, gold, gold]);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(m);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.5, r * 1.6), std(0x1f4fa8, { side: THREE.DoubleSide }));
  ribbon.position.set(0, r * 1.6, -0.01); g.add(ribbon);
  return shadow(g);
}

// a flat card with drawn content (sign, calendar, document, chalkboard)
export function card(w, h, draw, { frame = null, emissive = false, px = 512 } = {}) {
  const tex = canvasTex(px, Math.round(px * h / w), draw);
  const mat = emissive ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); face.position.z = 0.004; g.add(face);
  if (frame) { const M = materials(); g.add(box(w + 0.06, h + 0.06, 0.02, frame === 'wood' ? M.woodDark : std(frame), [0, 0, -0.008])); }
  g.tex = tex; g.face = face;
  return shadow(g);
}

// X-ray of a hand (bones + ring) drawn on a canvas, bright on dark. reveal(0..1)
export function drawXrayHand(c, W, H, k = 1) {
  c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
  const cx = W / 2, by = H * 0.95; const s = H / 1000;
  c.save(); c.translate(cx, 0); c.scale(s, s);
  // soft flesh
  c.globalAlpha = 0.35 * k; c.fillStyle = '#6b7f99';
  c.beginPath(); c.ellipse(0, 650, 230, 260, 0, 0, 7); c.fill();
  const fingers = [[-170, 430, -0.32, 3, 150], [-85, 330, -0.1, 3, 250], [0, 310, 0, 3, 270], [85, 330, 0.1, 3, 250], [160, 400, 0.25, 3, 200]];
  const thumb = [-240, 640, -0.85, 2, 170];
  for (const [x, y, a, n, L] of [...fingers.slice(1), thumb, fingers[0]]) { c.save(); c.translate(x, y + 120); c.rotate(a); c.beginPath(); c.ellipse(0, -L / 2, 44, L / 2 + 40, 0, 0, 7); c.fill(); c.restore(); }
  c.fillRect(-150, 800, 300, 260);
  // bones
  c.globalAlpha = k; c.fillStyle = '#e8f2ff'; c.shadowColor = '#9fd0ff'; c.shadowBlur = 18;
  const bone = (x, y, w, h, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fill(); c.restore(); };
  const fl = [fingers[1], fingers[2], fingers[3], fingers[4], fingers[0]];
  const meta = [[-50, 590, -0.06], [0, 580, 0], [55, 590, 0.07], [115, 610, 0.16], [-130, 640, -0.2]];
  for (let f = 0; f < 5; f++) {
    const [mx, my, ma] = meta[f]; bone(mx, my, 17, 95, ma);
    const [x, y, a, n, L] = fl[f]; const seg = L / n;
    for (let i = 0; i < n; i++) { const d = 120 + seg * (i + 0.5); bone(x + Math.sin(a) * (d - 120) * 1.2, y + 120 - Math.cos(a) * (d - 120) * 1.15 + 20, 14 - i * 2, seg / 2 - 10, a); }
  }
  { const [x, y, a, n, L] = thumb; bone(-185, 700, 18, 70, -0.7); for (let i = 0; i < n; i++) bone(x - 30 - i * 70 * Math.sin(-a), y + 40 - i * 70 * Math.cos(a) - 30, 15, 38, a); }
  for (let i = 0; i < 8; i++) bone(-70 + (i % 4) * 46, 740 + Math.floor(i / 4) * 44, 22, 20, 0);
  bone(-55, 930, 26, 130, 0.03); bone(50, 930, 22, 130, -0.03);
  // wedding ring on the ring finger (4th: fingers[3])
  c.shadowBlur = 30; c.shadowColor = '#ffffff';
  { const [x, y, a] = fingers[3]; c.save(); c.translate(x + Math.sin(a) * 30, y + 120 - 70); c.rotate(a); c.fillStyle = '#ffffff'; c.fillRect(-32, -13, 64, 26); c.restore(); }
  c.restore();
}

export function xmasTree(hgt = 1.4) {
  const g = new THREE.Group();
  const gm = std(0x1f6b3a, { roughness: 0.8 });
  for (let i = 0; i < 4; i++) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.1, hgt * 0.38, 20), gm); cn.position.y = 0.25 + i * hgt * 0.2; g.add(cn); }
  g.add(box(0.08, 0.2, 0.08, materials().woodDark, [0, 0.1, 0]));
  const r = rng(7);
  const cols = [0xd8342c, 0xf2c14e, 0x3a7bd5, 0xeeeeee];
  for (let i = 0; i < 18; i++) { const y = 0.3 + r() * hgt * 0.65; const rad = (0.5 - (y - 0.25) / hgt * 0.42) * 0.85; const a = r() * 7; const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), std(cols[i % 4], { roughness: 0.25, metalness: 0.4 })); b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b); }
  const star = glowSprite(0xffe08a, 0.25); star.position.y = 0.3 + hgt * 0.75; g.add(star);
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), std(0xffd04a, { emissive: 0xffb020, emissiveIntensity: 0.8 })); st.position.y = star.position.y; g.add(st);
  return shadow(g);
}

// red stage curtain (folds), width w height h, facing +z
export function curtain(w = 8, h = 4) {
  const geo = new THREE.PlaneGeometry(w, h, 160, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.06 + Math.sin(p.getX(i) * 3.1) * 0.04);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x8a1020, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff6070) }));
  m.position.y = h / 2; m.receiveShadow = true;
  return m;
}

// deterministic falling confetti: update(t)
export function confetti(n = 160, area = [3, 2.5, 1.5], seed = 5) {
  const r = rng(seed); const g = new THREE.Group();
  const cols = [0xffd34a, 0xff5a5a, 0x5ab0ff, 0x7dff9a, 0xffffff];
  const geo = new THREE.PlaneGeometry(0.03, 0.018);
  const P = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i % 5], side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));
    P.push({ m, x: (r() - 0.5) * area[0], y: area[1] + r() * 2.5, z: (r() - 0.5) * area[2], v: 0.45 + r() * 0.35, w: r() * 6, ph: r() * 7 }); g.add(m);
  }
  g.update = t => { for (const q of P) { const y = q.y - q.v * t; q.m.visible = y > 0.02; q.m.position.set(q.x + Math.sin(t * 1.7 + q.ph) * 0.08, y, q.z); q.m.rotation.set(t * q.w + q.ph, t * q.w * 0.7, q.ph); } };
  g.update(0);
  return g;
}
