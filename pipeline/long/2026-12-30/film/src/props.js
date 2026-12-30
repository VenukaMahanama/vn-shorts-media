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
// shared helpers (from the 2026-12-11 film)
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
// a flat card with drawn content (sign, calendar, document)
export function card(w, h, draw, { frame = null, emissive = false, px = 512 } = {}) {
  const tex = canvasTex(px, Math.round(px * h / w), draw);
  const mat = emissive ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); face.position.z = 0.004; g.add(face);
  if (frame) { const M = materials(); g.add(box(w + 0.06, h + 0.06, 0.02, frame === 'wood' ? M.woodDark : std(frame), [0, 0, -0.008])); }
  g.tex = tex; g.face = face;
  return shadow(g);
}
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

// ======================================================================
// 2026-12-16 props: the Wright brothers' first flight (all procedural)
// ======================================================================
const cyl = (r, h, mat, p = [0, 0, 0], rot = [0, 0, 0], seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(...p); m.rotation.set(...rot); return m; };
// a thin rod between two points
export function rod(a, b, r, mat) {
  const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
let _sandTex;
function sandTex() {
  if (_sandTex) return _sandTex;
  const t = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#e6cf9c'; g.fillRect(0, 0, W, H);
    const r = rng(11);
    for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(170,130,80,0.10)' : 'rgba(255,248,225,0.13)'; g.fillRect(r() * W, r() * H, 2, 2); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(180,140,90,0.10)'; g.lineWidth = 3; g.beginPath(); const y = r() * H; g.moveTo(0, y); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 6); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60);
  return (_sandTex = t);
}
// sandy ground with dunes and dune grass. size = half-width
export function sandWorld(size = 400, { seed = 3, bigDune = true } = {}) {
  const g = new THREE.Group();
  const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, map: sandTex(), roughness: 0.95 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(size, 64), sm); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const dm = new THREE.MeshStandardMaterial({ color: 0xe9d3a2, roughness: 0.95 });
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 45 + r() * 160, R = 8 + r() * 22;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dm);
    m.scale.set(R, R * (0.12 + r() * 0.12), R * (0.6 + r() * 0.5)); m.position.set(Math.cos(a) * d, -0.2, Math.sin(a) * d); m.rotation.y = r() * 3;
    m.receiveShadow = true; m.castShadow = true; g.add(m);
  }
  if (bigDune) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), dm); m.scale.set(60, 26, 40); m.position.set(-30, -1, -170); m.receiveShadow = true; g.add(m); }
  // grass tufts
  const gm = new THREE.MeshStandardMaterial({ color: 0x9a9a4a, roughness: 0.9 });
  const gm2 = new THREE.MeshStandardMaterial({ color: 0x7d8a3e, roughness: 0.9 });
  const blade = new THREE.ConeGeometry(0.035, 0.5, 4);
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2, d = 9 + r() * 70;
    const tuft = new THREE.Group(); tuft.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(blade, k % 2 ? gm : gm2); b.position.set((r() - 0.5) * 0.25, 0.22, (r() - 0.5) * 0.25); b.rotation.set((r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7); b.scale.y = 0.6 + r() * 0.8; b.castShadow = true; tuft.add(b); }
    g.add(tuft);
  }
  return g;
}

// the 1903 Wright Flyer. Local: nose toward +z, span along x, skids on y=0. 12.3 m span.
export function wrightFlyer() {
  const M = materials();
  const g = new THREE.Group();
  const fab = new THREE.MeshStandardMaterial({ color: 0xeee4c8, roughness: 0.85, side: THREE.DoubleSide });
  const spruce = new THREE.MeshStandardMaterial({ color: 0xb88a52, roughness: 0.6 });
  const wireM = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.5, metalness: 0.5 });
  const SPAN = 12.3, CH = 1.98, Y0 = 0.62, Y1 = 2.42;
  for (const y of [Y0, Y1]) {
    // slightly cambered wing from a bent box
    const geo = new THREE.BoxGeometry(SPAN, 0.04, CH, 24, 1, 8);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); p.setY(i, p.getY(i) + 0.09 * (1 - (2 * z / CH) ** 2) - 0.0025 * x * x * 0 ); }
    geo.computeVertexNormals();
    const w = new THREE.Mesh(geo, fab); w.position.y = y; g.add(w);
    // ribs
    for (let i = 0; i <= 18; i++) g.add(box(0.025, 0.05, CH + 0.02, spruce, [-SPAN / 2 + i * SPAN / 18, y + 0.05, 0]));
    g.add(box(SPAN, 0.05, 0.05, spruce, [0, y + 0.02, CH / 2])); g.add(box(SPAN, 0.04, 0.04, spruce, [0, y + 0.02, -CH / 2]));
  }
  for (const x of [-5.6, -4.2, -2.8, -1.4, -0.5, 0.5, 1.4, 2.8, 4.2, 5.6]) for (const z of [0.88, -0.88]) g.add(cyl(0.022, Y1 - Y0, spruce, [x, (Y0 + Y1) / 2, z]));
  // cross wires
  for (let i = 0; i < 8; i++) { const x0 = [-5.6, -4.2, -2.8, -1.4, 1.4, 2.8, 4.2][i % 7], x1 = x0 + (x0 < 0 ? 1.4 : -1.4); g.add(rod(V3(x0, Y0, 0.88), V3(x1, Y1, 0.88), 0.006, wireM)); }
  // skids
  for (const x of [-0.45, 0.45]) {
    g.add(box(0.06, 0.08, 4.2, spruce, [x, 0.06, 0.9]));
    g.add(rod(V3(x, 0.06, 3.0), V3(x, 0.4, 3.35), 0.03, spruce));
    for (const z of [-0.8, 0.8]) g.add(cyl(0.025, Y0, spruce, [x, Y0 / 2, z]));
  }
  // canard elevator in front
  const elev = new THREE.Group(); elev.position.set(0, 1.25, 3.45); g.add(elev);
  for (const y of [-0.32, 0.32]) { const e = box(4.0, 0.03, 0.8, fab, [0, y, 0]); elev.add(e); elev.add(box(4.0, 0.035, 0.035, spruce, [0, y, 0.4])); }
  for (const x of [-1.9, 0, 1.9]) elev.add(cyl(0.018, 0.64, spruce, [x, 0, 0]));
  for (const x of [-0.45, 0.45]) { g.add(rod(V3(x, Y0, 0.99), V3(x, 0.93, 3.35), 0.022, spruce)); g.add(rod(V3(x, Y1, 0.99), V3(x, 1.57, 3.35), 0.022, spruce)); }
  // twin rudder at the back
  const rud = new THREE.Group(); rud.position.set(0, 1.5, -3.0); g.add(rud);
  for (const x of [-0.32, 0.32]) rud.add(box(0.03, 1.75, 0.55, fab, [x, 0, 0]));
  for (const x of [-0.6, 0.6]) { g.add(rod(V3(x, Y0, -0.99), V3(0, 0.7, -2.75), 0.018, spruce)); g.add(rod(V3(x, Y1, -0.99), V3(0, 2.3, -2.75), 0.018, spruce)); }
  // engine + radiator
  g.add(box(0.55, 0.38, 0.62, M.gunDark, [0.35, Y0 + 0.28, -0.1]));
  g.add(box(0.08, 0.6, 0.35, M.copper, [0.75, Y0 + 0.5, 0.2]));
  // two pusher propellers behind the wings
  const props = [];
  for (const s of [-1, 1]) {
    const pr = new THREE.Group(); pr.position.set(s * 2.45, 1.52, -1.25); g.add(pr);
    for (const k of [0, 1]) { const b = box(0.2, 1.3, 0.04, spruce, [0, k ? -0.65 : 0.65, 0], [0, 0.35, 0]); pr.add(b); }
    pr.add(cyl(0.05, 0.12, M.gunDark, [0, 0, 0], [Math.PI / 2, 0, 0]));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ color: 0xc8a070, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    pr.add(disc); pr.disc = disc;
    props.push(pr);
    g.add(rod(V3(0.35, Y0 + 0.3, -0.4), V3(s * 2.45, 1.52, -1.2), 0.012, M.gunDark)); // chain drive
  }
  shadow(g);
  props.forEach(p => { p.disc.castShadow = false; });
  g.props = props;
  g.spin = (t, rate = 1) => { for (const [i, p] of props.entries()) { p.rotation.z = (i ? -1 : 1) * t * 40 * rate; p.disc.material.opacity = 0.22 * Math.min(1, rate); } };
  g.elev = elev; g.rudder = rud;
  g.pilotSpot = V3(-0.35, Y0 + 0.16, -0.95); // feet of a prone pilot
  return g;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// 60 ft wooden launching rail ("Grand Junction Railroad"), along +z from z=0
export function launchRail(len = 18.3) {
  const M = materials(); const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x6d6d70, metalness: 0.7, roughness: 0.4 });
  g.add(box(0.1, 0.1, len, M.wood, [0, 0.05, len / 2]));
  g.add(box(0.03, 0.03, len, iron, [0, 0.115, len / 2]));
  return shadow(g);
}

// flat cap; add to a human's head (human.j.head)
export function flatCap(color = 0x6b5a45) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.9 });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
  crown.scale.set(0.98, 0.55, 1.1); crown.position.set(0, 0.165, 0.0); crown.rotation.x = 0.12; g.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), m);
  brim.position.set(0, 0.166, 0.085); brim.scale.set(1.3, 1, 0.9); g.add(brim);
  return shadow(g);
}

export function bicycle() {
  const g = new THREE.Group();
  const red = std(0x1d2a40, { metalness: 0.5, roughness: 0.35 }), tire = std(0x1a1a1a, { roughness: 0.9 }), steel = std(0xc8c8c8, { metalness: 1, roughness: 0.3 });
  for (const z of [-0.52, 0.52]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 10, 40), tire); w.position.set(0, 0.36, z); w.rotation.y = Math.PI / 2; g.add(w);
    for (let i = 0; i < 12; i++) { const s = cyl(0.003, 0.66, steel, [0, 0.36, z], [i * Math.PI / 12, 0, 0], 4); g.add(s); }
    g.add(cyl(0.03, 0.08, steel, [0, 0.36, z], [0, 0, Math.PI / 2]));
  }
  const P = (y, z) => V3(0, y, z);
  const bb = P(0.34, -0.02), seat = P(0.82, -0.18), head = P(0.85, 0.42);
  g.add(rod(bb, seat, 0.018, red)); g.add(rod(seat, head, 0.018, red)); g.add(rod(bb, head, 0.02, red));
  g.add(rod(bb, P(0.36, -0.52), 0.014, red)); g.add(rod(seat, P(0.36, -0.52), 0.014, red));
  g.add(rod(head, P(0.36, 0.52), 0.016, red));
  g.add(rod(P(0.96, 0.4), head, 0.016, steel));
  const bar = cyl(0.014, 0.5, steel, [0, 0.97, 0.38], [0, 0, Math.PI / 2]); g.add(bar);
  const sd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 8), std(0x3a2618)); sd.scale.set(0.8, 0.35, 1.5); sd.position.set(0, 0.86, -0.2); g.add(sd);
  g.add(cyl(0.06, 0.02, steel, [0, 0.34, -0.02], [0, 0, Math.PI / 2], 20));
  return shadow(g);
}

// a coin: face along +z
export function coin(r = 0.12) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xd8d8dc, metalness: 1, roughness: 0.25, clearcoat: 0.5 });
  const tex = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#9a9aa0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8e8ee'; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, H / 2, W * 0.42, 0, 7); g.stroke(); g.fillStyle = '#eeeef2'; g.font = '700 70px Cap, sans-serif'; g.textAlign = 'center'; g.fillText('1903', W / 2, H * 0.62); });
  const fm = new THREE.MeshPhysicalMaterial({ map: tex, metalness: 1, roughness: 0.3, clearcoat: 0.5 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.12, 48), [m, fm, fm]);
  c.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(c); return shadow(g);
}

export function hammer() {
  const M = materials(); const g = new THREE.Group();
  g.add(box(0.03, 0.32, 0.03, M.wood, [0, 0.16, 0]));
  g.add(box(0.12, 0.045, 0.045, M.steelDark, [0.01, 0.33, 0]));
  return shadow(g);
}

// pocket stopwatch facing +z; redraw(seconds)
export function stopwatch(r = 0.2) {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.25, clearcoat: 0.6 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.1, r * 0.3, 48), gold); body.rotation.x = Math.PI / 2; g.add(body);
  const crown = cyl(r * 0.12, r * 0.25, gold, [0, r * 1.22, 0], [0, 0, 0], 16); g.add(crown);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.05, 8, 24), gold); ring.position.y = r * 1.45; g.add(ring);
  const tex = canvasTex(512, 512, (c, W, H, s = 0) => {
    c.fillStyle = '#f6f1e4'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 6;
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; const L = i % 5 ? 18 : 40; c.beginPath(); c.moveTo(W / 2 + Math.sin(a) * (W * 0.46), H / 2 - Math.cos(a) * (W * 0.46)); c.lineTo(W / 2 + Math.sin(a) * (W * 0.46 - L), H / 2 - Math.cos(a) * (W * 0.46 - L)); c.stroke(); }
    c.fillStyle = '#222'; c.font = '700 54px Cap, sans-serif'; c.textAlign = 'center';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i === 0 ? 60 : i * 5), W / 2 + Math.sin(a) * W * 0.32, H / 2 - Math.cos(a) * W * 0.32 + 18); }
    c.fillStyle = '#c0281f'; c.font = '700 64px Cap, sans-serif'; c.fillText(String(Math.floor(s)).padStart(2, '0') + 's', W / 2, H * 0.72);
    const a = s / 60 * Math.PI * 2; c.strokeStyle = '#c0281f'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(W / 2 - Math.sin(a) * 40, H / 2 + Math.cos(a) * 40); c.lineTo(W / 2 + Math.sin(a) * W * 0.4, H / 2 - Math.cos(a) * W * 0.4); c.stroke();
    c.fillStyle = '#222'; c.beginPath(); c.arc(W / 2, H / 2, 16, 0, 7); c.fill();
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })); face.position.z = r * 0.151; g.add(face);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, 0.5), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0, transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1 }));
  glass.rotation.x = Math.PI / 2; glass.scale.y = 0.25; glass.position.z = r * 0.15; g.add(glass);
  g.tex = tex;
  return shadow(g);
}

// a stylised jumbo jet (64 m span). Nose toward +z, ground at y=0.
export function jumboJet() {
  const g = new THREE.Group();
  const white = std(0xf4f6f8, { roughness: 0.35, metalness: 0.1 }), blue = std(0x1f4fa8, { roughness: 0.4 }), grey = std(0x9aa3ad, { roughness: 0.4, metalness: 0.4 }), dark = std(0x22262c, { roughness: 0.5 });
  const Y = 5.2;
  const fus = cyl(3.2, 56, white, [0, Y, 0], [Math.PI / 2, 0, 0], 40); g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(3.2, 40, 20), white); nose.scale.set(1, 1, 2.2); nose.position.set(0, Y, 28); g.add(nose);
  const hump = new THREE.Mesh(new THREE.CapsuleGeometry(2.1, 12, 8, 24), white); hump.rotation.x = Math.PI / 2; hump.position.set(0, Y + 2.1, 22); g.add(hump);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.6, 14, 40), white); tail.rotation.x = -Math.PI / 2; tail.position.set(0, Y + 0.9, -35); g.add(tail);
  // windows + stripe
  g.add(box(6.5, 0.4, 50, blue, [0, Y - 0.2, 2])); // reads as a belly stripe from the side
  // wings (swept), from a shape in the x-z plane
  const sh = new THREE.Shape([[2.5, 9], [32, -10], [32, -13.5], [2.5, -5]].map(([x, z]) => new THREE.Vector2(x, z)));
  for (const s of [-1, 1]) {
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false });
    const w = new THREE.Mesh(geo, white); w.rotation.x = Math.PI / 2; w.position.y = Y - 1.2; if (s < 0) w.scale.x = -1; g.add(w);
    for (const d of [10, 20]) { const zz = 9 - (d - 2.5) * (19 / 29.5) + 1.5; const e = cyl(1.3, 5, grey, [s * d, Y - 3.0, zz], [Math.PI / 2, 0, 0], 24); g.add(e); g.add(new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), dark).translateX(s * d).translateY(Y - 3.0).translateZ(zz + 2.55)); }
    const st = new THREE.Shape([[1.5, -26], [11, -34], [11, -36.5], [1.5, -31.5]].map(([x, z]) => new THREE.Vector2(x, z)));
    const sg = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.4, bevelEnabled: false }), white); sg.rotation.x = Math.PI / 2; sg.position.y = Y + 1.0; if (s < 0) sg.scale.x = -1; g.add(sg);
  }
  const fin = new THREE.Shape([[-27, 0], [-40, 13], [-43.5, 13], [-41, 0]].map(([z, y]) => new THREE.Vector2(z, y)));
  const fg = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.5, bevelEnabled: false }), blue); fg.rotation.y = -Math.PI / 2; fg.position.set(-0.25, Y + 2.0, 0); g.add(fg);
  // gear
  for (const [x, z] of [[0, 24], [-3, -2], [3, -2], [-1.5, -5], [1.5, -5]]) { g.add(cyl(0.25, Y - 1.5, grey, [x, (Y - 1.5) / 2 + 0.6, z])); g.add(cyl(0.65, 0.5, dark, [x, 0.65, z], [0, 0, Math.PI / 2], 20)); }
  return shadow(g);
}

// a white rocket, ground at y=0, height ~ 30 (scaled by s)
export function rocket(s = 1) {
  const g = new THREE.Group();
  const white = std(0xf2f2f2, { roughness: 0.4 }), black = std(0x1a1a1a, { roughness: 0.5 });
  const segs = [[5, 10, white], [5, 2, black], [4.2, 9, white], [3.3, 6, white]];
  let y = 0;
  for (const [r, h, m] of segs) { g.add(cyl(r * 0.5, h, m, [0, y + h / 2, 0], [0, 0, 0], 32)); y += h; }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 4.5, 32), white); cone.position.y = y + 2.25; g.add(cone);
  g.add(cyl(0.12, 3, white, [0, y + 5.5, 0]));
  for (let i = 0; i < 4; i++) { const f = box(0.25, 3.5, 2.2, black, [Math.cos(i * Math.PI / 2) * 2.8, 1.6, Math.sin(i * Math.PI / 2) * 2.8], [0, -i * Math.PI / 2, 0]); f.rotation.y = -i * Math.PI / 2 + Math.PI / 2; g.add(f); }
  for (let i = 0; i < 5; i++) g.add(cyl(0.7, 1.2, black, [i === 4 ? 0 : Math.cos(i * Math.PI / 2 + 0.78) * 1.5, -0.5, i === 4 ? 0 : Math.sin(i * Math.PI / 2 + 0.78) * 1.5], [0, 0, 0], 16));
  g.scale.setScalar(s);
  return shadow(g);
}

// deterministic soft puffs (smoke / sand). update(t): t since burst
export function puffs(n = 30, { color = 0xe8d3a6, speed = 2, up = 1, size = 0.5, grow = 2, life = 1.6, seed = 5, opacity = 0.9 } = {}) {
  const r = rng(seed); const g = new THREE.Group();
  const P = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity, depthWrite: false }));
    const a = r() * Math.PI * 2, e = r();
    P.push({ m, v: V3(Math.cos(a) * (0.4 + e), up * (0.3 + r() * 0.9), Math.sin(a) * (0.4 + e)).multiplyScalar(speed * (0.5 + r() * 0.7)), s: size * (0.6 + r() * 0.8), L: life * (0.6 + r() * 0.6) });
    g.add(m);
  }
  g.update = t => {
    for (const q of P) {
      const tt = Math.max(0, t), k = Math.min(1, tt / q.L);
      const drag = (1 - Math.exp(-tt * 2.2)) / 2.2;
      q.m.position.copy(q.v).multiplyScalar(drag);
      q.m.scale.setScalar(q.s * (0.3 + grow * Math.sqrt(k)) * (t < 0 ? 0 : 1));
      q.m.material.opacity = opacity * (1 - k);
      q.m.visible = t >= 0 && k < 1;
    }
  };
  g.update(-1);
  return g;
}

// wind streaks blowing along dir through a box. update(t)
export function windStreaks(n = 40, area = [30, 4, 16], dir = V3(-1, 0, 0), { speed = 14, len = 2.5, seed = 4, opacity = 0.55 } = {}) {
  const r = rng(seed); const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false });
  const geo = new THREE.CylinderGeometry(0.02, 0.02, 1, 4); geo.rotateZ(Math.PI / 2);
  const P = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.scale.x = len * (0.5 + r()); P.push({ m, y: 0.3 + r() * area[1], z: (r() - 0.5) * area[2], ph: r(), sp: 0.7 + r() * 0.6 }); g.add(m); }
  g.update = t => { for (const q of P) { const f = (q.ph + t * speed * q.sp / area[0]) % 1; q.m.position.set((0.5 - f) * area[0] * Math.sign(-dir.x || 1), q.y + Math.sin(t * 3 + q.ph * 9) * 0.1, q.z); q.m.visible = f > 0.05 && f < 0.95; } };
  return g;
}

// a simple wooden camp shed
export function shed(w = 5, d = 4, h = 2.6) {
  const M = materials(); const g = new THREE.Group();
  const wall = std(0x9a7a52, { roughness: 0.85 });
  g.add(box(w, h, d, wall, [0, h / 2, 0]));
  for (let i = 0; i < 12; i++) g.add(box(0.04, h, 0.02, M.woodDark, [-w / 2 + (i + 0.5) * w / 12, h / 2, d / 2 + 0.01]));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.72, 1.3, 4, 1), std(0x5a4a3a)); roof.rotation.y = Math.PI / 4; roof.scale.set(w / d * 1.0, 1, 1); roof.position.y = h + 0.6;
  const rf = box(w + 0.4, 0.12, d * 0.62, std(0x5a4636), [0, h + 0.45, d * 0.25], [0.42, 0, 0]); g.add(rf);
  const rb = box(w + 0.4, 0.12, d * 0.62, std(0x5a4636), [0, h + 0.45, -d * 0.25], [-0.42, 0, 0]); g.add(rb);
  g.add(box(1.0, 1.9, 0.05, M.woodDark, [w * 0.25, 0.95, d / 2 + 0.03]));
  return shadow(g);
}

// ======================================================================
// 2026-12-18 props: giant worms and the sandfish (all procedural, original designs)
// ======================================================================
// an earthworm made of overlapping segments. Local: head toward +x, lies on y=0.
// w.pose(fn) places it: fn(u) -> [x, y, z] for u in 0..1 (0 = tail, 1 = head).
export function earthworm(len = 2, r = 0.04, { n = 90, color = 0xd9707a, band = 0xc2505c, wet = 1 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: wet, clearcoatRoughness: 0.15, sheen: 0.3 });
  const mat2 = new THREE.MeshPhysicalMaterial({ color: band, roughness: 0.4, clearcoat: wet, clearcoatRoughness: 0.2 });
  const geo = new THREE.SphereGeometry(1, 20, 12);
  const S = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const clit = u > 0.68 && u < 0.78;
    const m = new THREE.Mesh(geo, clit ? mat2 : (i % 2 ? mat : mat));
    let rr = r * (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5 + 0.0)) * (u > 0.93 ? 1 - (u - 0.93) * 6 : 1);
    if (clit) rr *= 1.12;
    m.userData.r = rr; S.push(m); g.add(m);
  }
  // segment ring lines (thin dark tori every few segments)
  const ringM = new THREE.MeshStandardMaterial({ color: 0x9a3c48, roughness: 0.6 });
  const R = [];
  for (let i = 3; i < n - 2; i += 3) { const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 20), ringM); t.userData.i = i; R.push(t); g.add(t); }
  g.mat = mat; g.mat2 = mat2; g.len = len; g.r = r;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  g.pose = (fn, squash = 1) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1); const p = fn(u); const m = S[i];
      m.position.set(p[0], p[1] + m.userData.r * squash, p[2]);
      m.scale.set(m.userData.r * 1.25, m.userData.r * squash, m.userData.r);
    }
    for (const t of R) {
      const i = t.userData.i; const a = S[i - 1].position, b = S[i + 1].position;
      tmp.subVectors(b, a).normalize();
      t.position.copy(S[i].position); t.quaternion.setFromUnitVectors(tmp2.set(0, 0, 1), tmp);
      t.scale.setScalar(S[i].userData.r * Math.min(1, squash) * 1.02); t.scale.z = S[i].userData.r;
    }
  };
  g.setColor = (c, c2) => { mat.color.set(c); mat2.color.set(c2 ?? c); ringM.color.set(c2 ?? c).multiplyScalar(0.75); };
  g.straight = (k = 0, t = 0, amp = 0.04) => g.pose(u => [u * len, 0, Math.sin(u * 9 - t * 4) * amp * (0.3 + u)]);
  g.straight();
  return shadow(g);
}

// the sandfish lizard (cartoon): ~10 cm body scaled by s. Head toward +x.
export function sandfish(s = 1) {
  const g = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color: 0xe8c066, roughness: 0.35, clearcoat: 0.8 });
  const stripe = new THREE.MeshPhysicalMaterial({ color: 0x9a5a2a, roughness: 0.4, clearcoat: 0.6 });
  const belly = new THREE.MeshStandardMaterial({ color: 0xf6e8c8, roughness: 0.5 });
  const n = 26, S = [];
  const geo = new THREE.SphereGeometry(1, 20, 12);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); // 0 tail tip .. 1 neck
    const m = new THREE.Mesh(geo, i % 4 === 1 && u > 0.35 && u < 0.92 ? stripe : body);
    m.userData.r = s * (0.004 + 0.018 * Math.pow(u, 0.7));
    S.push(m); g.add(m);
  }
  // head: wedge-shaped (shovel snout)
  const head = new THREE.Group(); g.add(head);
  const hm = new THREE.Mesh(geo, body); hm.scale.set(s * 0.03, s * 0.016, s * 0.02); hm.position.x = s * 0.012; head.add(hm);
  const sn = new THREE.Mesh(new THREE.ConeGeometry(s * 0.016, s * 0.03, 16), body); sn.rotation.z = -Math.PI / 2; sn.scale.set(1, 1, 0.55); sn.position.set(s * 0.04, -s * 0.002, 0); head.add(sn);
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), eyeB = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.15 });
  for (const z of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(s * 0.008, 16, 12), eyeW); e.position.set(s * 0.02, s * 0.01, z * s * 0.013); head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(s * 0.0048, 12, 10), eyeB); p.position.set(s * 0.025, s * 0.012, z * s * 0.018); head.add(p);
  }
  // legs: 4 short limbs, rotate about their shoulder (legs[i].tuck(0..1))
  const legs = [];
  for (const [ui, z] of [[0.86, 1], [0.86, -1], [0.5, 1], [0.5, -1]]) {
    const L = new THREE.Group(); L.userData = { ui, z };
    const up = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.0045, s * 0.004, s * 0.03, 8), body); up.rotation.x = z * Math.PI / 2; up.position.z = z * s * 0.015; L.add(up);
    const ft = new THREE.Mesh(new THREE.SphereGeometry(s * 0.006, 10, 8), body); ft.position.set(0, -s * 0.005, z * s * 0.03); ft.scale.set(1.6, 0.6, 1.4); L.add(ft);
    legs.push(L); g.add(L);
  }
  g.legs = legs; g.head = head; g.S = S; g.len = s * 0.14;
  // pose: path fn(u) for u in 0..1 (tail..neck), tuck 0..1, walk phase
  const tmp = new THREE.Vector3();
  g.pose = (fn, tuck = 0, ph = 0) => {
    for (let i = 0; i < n; i++) { const u = i / (n - 1), p = fn(u), m = S[i]; m.position.set(p[0], p[1] + m.userData.r * 0.75, p[2]); m.scale.set(m.userData.r * 1.4, m.userData.r * 0.75, m.userData.r); }
    const a = S[n - 2].position, b = S[n - 1].position;
    head.position.copy(b); tmp.subVectors(b, a); head.rotation.set(0, -Math.atan2(tmp.z, tmp.x), Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)));
    for (const L of legs) {
      const { ui, z } = L.userData; const i = Math.round(ui * (n - 1));
      L.position.copy(S[i].position); L.position.y -= S[i].userData.r * 0.2;
      tmp.subVectors(S[Math.min(n - 1, i + 1)].position, S[i - 1].position);
      const yaw = -Math.atan2(tmp.z, tmp.x);
      const step = Math.sin(ph + (ui > 0.7 ? 0 : Math.PI) + (z > 0 ? 0 : Math.PI)) * 0.6 * (1 - tuck);
      L.rotation.set(0, yaw + step - z * tuck * 1.25, 0, 'YXZ');
      L.children[0].rotation.x = z * (Math.PI / 2) * (1 - 0.3 * (1 - tuck));
      L.position.y += 0.004 * s * (1 - tuck);
    }
  };
  g.pose(u => [u * g.len - g.len, 0, 0]);
  return shadow(g);
}

// a popcorn tub
export function popcorn(s = 1) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 128, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d8262a'; c.fillRect(i * W / 8, 0, W / 8, H); } });
  tex.wrapS = THREE.RepeatWrapping;
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.06 * s, 0.16 * s, 24, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })); tub.position.y = 0.08 * s; g.add(tub);
  const r = rng(4), pm = new THREE.MeshStandardMaterial({ color: 0xfff1c2, roughness: 0.8 }), pm2 = new THREE.MeshStandardMaterial({ color: 0xffd76a, roughness: 0.7 });
  for (let i = 0; i < 36; i++) { const a = r() * 7, d = r() * 0.07 * s; const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.018 * s * (0.8 + r() * 0.5), 0), i % 3 ? pm : pm2); k.position.set(Math.cos(a) * d, 0.16 * s + r() * 0.04 * s * (1 - d / (0.07 * s)), Math.sin(a) * d); k.rotation.set(r() * 3, r() * 3, 0); g.add(k); }
  return shadow(g);
}

// drive-in screen: white frame on legs; the image is a canvas of generic dunes. Screen faces +z.
export function driveInScreen(w = 14, h = 7) {
  const g = new THREE.Group();
  const M = materials();
  const tex = canvasTex(1024, 512, (c, W, H) => {
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#f39a3a'); sky.addColorStop(1, '#ffd890'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(W * 0.7, H * 0.32, 60, 0, 7); c.fill();
    const cols = ['#d98a3c', '#c4702a', '#a85a22'];
    for (let k = 0; k < 3; k++) { c.fillStyle = cols[k]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * (0.55 + k * 0.13) + Math.sin(x * 0.006 + k * 2) * 40 + Math.sin(x * 0.017 + k) * 14); c.lineTo(W, H); c.fill(); }
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.y = h / 2 + 2.2; g.add(scr);
  const back = box(w + 0.6, h + 0.6, 0.3, std(0xeeeeee), [0, h / 2 + 2.2, -0.2]); g.add(back);
  for (const x of [-w / 2 + 1, w / 2 - 1]) g.add(box(0.35, h / 2 + 2.4, 0.35, M.woodDark, [x, (h / 2 + 2.4) / 2, -0.5]));
  g.screen = scr; g.tex = tex;
  return shadow(g);
}

// a fake travelling bump in the sand (something under the surface)
export function sandBump() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd2b27a, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

// a grassy ground disc
export function grassWorld(size = 200, seed = 4) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#6fae4a'; c.fillRect(0, 0, W, H); const r = rng(seed); for (let i = 0; i < 7000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(40,90,30,0.18)' : 'rgba(190,230,120,0.16)'; c.fillRect(r() * W, r() * H, 2, 4); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(50, 50);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(size, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const r = rng(seed + 1);
  const hm = new THREE.MeshStandardMaterial({ color: 0x5f9a40, roughness: 0.95 });
  for (let i = 0; i < 14; i++) { const a = r() * 7, R = 15 + r() * 30, d = R + 25 + r() * 100; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hm); m.scale.set(R, R * 0.25, R); m.position.set(Math.cos(a) * d, -0.3, Math.sin(a) * d); m.receiveShadow = true; g.add(m); }
  return g;
}
// a cartoon gum tree
export function gumTree(h = 6, seed = 2) {
  const g = new THREE.Group(); const r = rng(seed);
  const bark = std(0xd8cfc0, { roughness: 0.8 }), leaf = std(0x6f9a5a, { roughness: 0.9 }), leaf2 = std(0x8ab070, { roughness: 0.9 });
  g.add(cyl(h * 0.05, h * 0.6, bark, [0, h * 0.3, 0], [0, 0, 0], 10));
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (0.14 + r() * 0.08), 1), i % 2 ? leaf : leaf2); m.position.set((r() - 0.5) * h * 0.5, h * (0.62 + r() * 0.3), (r() - 0.5) * h * 0.5); g.add(m); }
  return shadow(g);
}
// a soil block cut open (front face shows layers). w x h x d, top at y=0
export function soilBlock(w = 4, h = 2, d = 1.5) {
  const g = new THREE.Group();
  const tex = canvasTex(1024, 512, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6b4a2e'); gr.addColorStop(0.35, '#5a3c24'); gr.addColorStop(1, '#3c2818'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const r = rng(8); for (let i = 0; i < 3000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,10,5,0.25)' : 'rgba(160,120,80,0.2)'; c.fillRect(r() * W, r() * H, 3, 3); }
    for (let i = 0; i < 26; i++) { c.fillStyle = '#8a7a6a'; c.beginPath(); c.ellipse(r() * W, H * 0.3 + r() * H * 0.7, 6 + r() * 14, 4 + r() * 9, r() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#5a9a3a'; c.fillRect(0, 0, W, 18);
  });
  const mats = [std(0x4a3220), std(0x4a3220), std(0x5f9a40), std(0x3c2818), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), std(0x4a3220)];
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); b.position.y = -h / 2; g.add(b);
  return shadow(g);
}
// tall bar for the "weight vs strength" comparison
export function bar(w, h, color) { const g = new THREE.Group(); g.add(box(w, h, w, std(color, { roughness: 0.4 }), [0, h / 2, 0])); return shadow(g); }

// ======================================================================
// 2026-12-19 props: "What does $75 million look like?" (generic notes, no real currency design)
// ======================================================================
export const NOTE_W = 0.156, NOTE_H = 0.066, NOTE_T = 0.000109; // metres (US note size, 0.0043 in thick)
// face of a generic play-money note: pale green, dark border, a big numeral and a plain circle
export function noteTex(num = '100', px = 512) {
  return canvasTex(px, Math.round(px * NOTE_H / NOTE_W), (c, W, H) => {
    c.fillStyle = '#d9ecc9'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#2f6b3a'; c.lineWidth = H * 0.06; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    c.strokeStyle = 'rgba(47,107,58,0.35)'; c.lineWidth = 2; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(W * 0.5, H * 0.5, H * (0.12 + i * 0.02), 0, 7); c.stroke(); }
    c.fillStyle = '#9fcf8a'; c.beginPath(); c.arc(W * 0.5, H * 0.5, H * 0.3, 0, 7); c.fill();
    c.fillStyle = '#2f6b3a'; c.textAlign = 'center'; c.font = `700 ${H * 0.36}px Cap, sans-serif`;
    c.fillText(num, W * 0.17, H * 0.42); c.fillText(num, W * 0.83, H * 0.86);
    c.font = `700 ${H * 0.34}px Cap, sans-serif`; c.fillText('$', W * 0.5, H * 0.62);
  });
}
// a single note (thin box), face up (+y)
export function note(num = '100', s = 1) {
  const tex = noteTex(num);
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide });
  const edge = std(0xcfe3bf, { roughness: 0.9 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(NOTE_W * s, NOTE_T * s * 6, NOTE_H * s), [edge, edge, face, face, edge, edge]);
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.face = m; return g;
}
// side texture of stacked paper (fine green/white lines)
let _stackTex;
export function stackTex() {
  if (_stackTex) return _stackTex;
  _stackTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#cfe6bf'; c.fillRect(0, 0, W, H); const r = rng(11); for (let y = 0; y < H; y += 2) { c.fillStyle = r() < 0.5 ? 'rgba(40,100,50,0.22)' : 'rgba(255,255,255,0.25)'; c.fillRect(0, y, W, 1); } });
  _stackTex.wrapS = _stackTex.wrapT = THREE.RepeatWrapping; return _stackTex;
}
// a block of notes: w x h x d metres, side shows paper lines, top shows a note face; optional paper bands every bundle
export function noteBlock(w, h, d, { num = '100', band = true, lineScale = 1 } = {}) {
  const st = stackTex().clone(); st.needsUpdate = true; st.repeat.set(Math.max(1, w / 0.15), Math.max(1, h / 0.02 * lineScale / 8));
  const st2 = st.clone(); st2.needsUpdate = true; st2.repeat.set(Math.max(1, d / 0.15), st.repeat.y);
  const top = new THREE.MeshStandardMaterial({ map: noteTex(num), roughness: 0.75 });
  const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.85 }), sm2 = new THREE.MeshStandardMaterial({ map: st2, roughness: 0.85 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sm2, sm2, top, top, sm, sm]); m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m); g.block = m;
  return shadow(g);
}
// a strapped bundle of 100 notes (1.1 cm thick)
export function bundle(num = '100', s = 1) {
  const g = noteBlock(NOTE_W * s, 0.011 * s, NOTE_H * s, { num });
  g.add(box(0.03 * s, 0.0115 * s, NOTE_H * s + 0.001, std(0xf2c84a, { roughness: 0.6 }), [0, 0.0055 * s, 0]));
  return shadow(g);
}
// many bundles as one instanced mesh, laid out in a grid nx x nz, layers up to ny; .setCount(n) shows the first n
export function bundlePile(nx, nz, ny, num = '100') {
  const geo = new THREE.BoxGeometry(NOTE_W * 0.98, 0.0108, NOTE_H * 0.98);
  const top = new THREE.MeshStandardMaterial({ map: noteTex(num, 256), roughness: 0.75 });
  const side = new THREE.MeshStandardMaterial({ color: 0xcfe6bf, roughness: 0.85 });
  const N = nx * nz * ny;
  const m = new THREE.InstancedMesh(geo, [side, side, top, top, side, side], N);
  const d = new THREE.Object3D(); let i = 0; const r = rng(3);
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    d.position.set((x - (nx - 1) / 2) * NOTE_W, 0.0055 + y * 0.011, (z - (nz - 1) / 2) * NOTE_H); d.rotation.y = (r() - 0.5) * 0.04; d.updateMatrix(); m.setMatrixAt(i++, d.matrix);
  }
  m.castShadow = true; m.receiveShadow = true;
  m.setCount = n => { m.count = Math.max(0, Math.min(N, Math.floor(n))); };
  m.N = N; return m;
}
// a generic cinema: box building, marquee with light bulbs, doors, plain coloured poster panels. Faces +z.
export function cinema(text = 'PREMIERE TONIGHT') {
  const g = new THREE.Group(); const M = materials();
  g.add(box(12, 7, 6, std(0x7a3fa0, { roughness: 0.7 }), [0, 3.5, -3]));
  g.add(box(12.4, 0.5, 6.4, std(0x4a2468), [0, 7.2, -3]));
  // marquee
  const mq = card(8, 1.4, (c, W, H) => { c.fillStyle = '#1a1020'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd34a'; c.textAlign = 'center'; c.font = `700 ${H * 0.55}px Cap, sans-serif`; c.fillText(text, W / 2, H * 0.7); }, { emissive: true, px: 1024 });
  mq.position.set(0, 4.6, 0.62); g.add(mq);
  g.add(box(8.6, 2.0, 1.2, std(0xd8262a, { roughness: 0.5 }), [0, 4.6, 0.0]));
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false });
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), bulbM); b.position.set(-4.2 + i * 8.4 / 25, 5.55, 0.62); g.add(b); const b2 = b.clone(); b2.position.y = 3.65; g.add(b2); }
  // doors
  for (const x of [-1.1, 0, 1.1]) g.add(box(1.0, 2.4, 0.1, std(0x2a1a10, { roughness: 0.3, metalness: 0.3 }), [x, 1.2, 0.02]));
  g.add(box(3.6, 0.15, 0.3, M.woodDark, [0, 2.5, 0.1]));
  // posters: abstract shapes only
  const cols = [['#1f3a6a', '#ffd34a'], ['#d8262a', '#ffffff'], ['#0f6a5a', '#ffb04a'], ['#3a1f6a', '#7de0ff']];
  [-4.6, -3.0, 3.0, 4.6].forEach((x, i) => {
    const p = card(1.1, 1.6, (c, W, H) => { c.fillStyle = cols[i][0]; c.fillRect(0, 0, W, H); c.fillStyle = cols[i][1]; c.beginPath(); c.arc(W / 2, H * 0.4, W * 0.28, 0, 7); c.fill(); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(W * (0.15 + k * 0.17), H * 0.8, W * 0.05, 0, 7); c.fill(); } }, { frame: '#ffd34a' });
    p.position.set(x, 1.5, 0.05); g.add(p);
  });
  g.marquee = mq;
  return shadow(g);
}
// a cartoon giraffe about 5.5 m tall (hooves at y=0, top of head ~5.5). Faces +x.
export function giraffe(seed = 1) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#f3d27a'; c.fillRect(0, 0, W, H); const r = rng(seed); c.fillStyle = '#b8652a'; for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, s = 22 + r() * 22; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + r() * 0.4; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.9); } c.fill(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
  const skin = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const dark = std(0x5a3418, { roughness: 0.7 }), pale = std(0xf3d27a, { roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skin); body.scale.set(1.15, 0.7, 0.6); body.position.set(0, 2.35, 0); body.rotation.z = 0.12; g.add(body);
  for (const [x, z] of [[0.75, 0.3], [0.75, -0.3], [-0.75, 0.3], [-0.75, -0.3]]) {
    const L = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 2.1, 12), skin); L.position.set(x, 1.05, z); g.add(L);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 12), dark); h.position.set(x, 0.07, z); g.add(h);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.6, 16), skin); neck.position.set(1.15, 3.75, 0); neck.rotation.z = -0.35; g.add(neck);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.08), dark); mane.position.set(0.98, 3.8, 0); mane.rotation.z = -0.35; g.add(mane);
  const head = new THREE.Group(); head.position.set(1.62, 5.1, 0); g.add(head);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), pale); sk.scale.set(1.5, 0.85, 0.8); sk.position.x = 0.18; head.add(sk);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), std(0xe8c070)); snout.position.set(0.52, -0.06, 0); snout.scale.set(1, 0.8, 0.9); head.add(snout);
  const eyeW = std(0xffffff, { roughness: 0.3 }), eyeB = std(0x111111, { roughness: 0.2 });
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), eyeW); e.position.set(0.18, 0.1, s * 0.2); head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), eyeB); p.position.set(0.24, 0.11, s * 0.26); head.add(p);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), pale); o.position.set(-0.05, 0.38, s * 0.1); head.add(o);
    const ok = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), dark); ok.position.set(-0.05, 0.55, s * 0.1); head.add(ok);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), pale); ear.position.set(-0.15, 0.22, s * 0.28); ear.rotation.x = s * 1.1; head.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), skin); tail.position.set(-1.15, 2.0, 0); tail.rotation.z = -0.2; g.add(tail);
  g.head = head;
  return shadow(g);
}
// a cartoon mountain with a snow cap: height h, base radius r, peak at (0,h,0)
export function mountain(h = 8849, r = 9000, seed = 2) {
  const geo = new THREE.PlaneGeometry(2 * r, 2 * r, 160, 160); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = []; const rr = rng(seed); const ph = [rr() * 6, rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const a = Math.atan2(z, x);
    const d = Math.hypot(x, z) / r * (1 + 0.18 * Math.sin(a * 3 + ph[0]) + 0.1 * Math.sin(a * 7 + ph[1]));
    let k = Math.max(0, 1 - d); k = Math.pow(k, 1.5);
    const ridge = 0.06 * Math.abs(Math.sin(a * 5 + ph[2])) * k + 0.03 * Math.sin(x / r * 9 + ph[3]) * Math.sin(z / r * 8) * k;
    const y = h * Math.min(1, k + ridge * (1 - k)); p.setY(i, y - h * 0.0034);
    const kh = y / h; const snow = kh > 0.6 + 0.06 * Math.sin(a * 6 + ph[2]);
    col.push(...(snow ? [0.93, 0.95, 1.0] : kh < 0.15 ? [0.32, 0.44, 0.26] : [0.42, 0.36, 0.32]));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
}
// a puffy cloud of spheres
export function cloud(s = 1, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8090a0, emissiveIntensity: 0.25 });
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(s * (0.5 + r() * 0.5), 16, 12), m); b.position.set((i - 3) * s * 0.55, r() * s * 0.3, (r() - 0.5) * s * 0.6); b.scale.y = 0.7; g.add(b); }
  return g;
}
// weighing scale: kitchen (small) or platform (big). .display card redraws text
export function scale(kind = 'kitchen') {
  const g = new THREE.Group(); const big = kind !== 'kitchen';
  const W = big ? 2.0 : 0.22, D = big ? 1.5 : 0.2, Hh = big ? 0.18 : 0.04;
  g.add(box(W, Hh, D, std(big ? 0x5b6670 : 0xf2f2f2, { roughness: 0.4, metalness: big ? 0.4 : 0 }), [0, Hh / 2, 0]));
  g.add(box(W * 0.92, big ? 0.03 : 0.008, D * 0.92, std(0xc8ccd0, { roughness: 0.25, metalness: 0.7 }), [0, Hh + (big ? 0.015 : 0.004), 0]));
  const disp = card(big ? 1.0 : 0.11, big ? 0.4 : 0.035, (c, w, h, txt = '0') => { c.fillStyle = '#10251a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff9a'; c.textAlign = 'center'; c.font = `700 ${h * 0.72}px Cap, sans-serif`; c.fillText(String(txt), w / 2, h * 0.78); }, { emissive: true, frame: '#333333', px: 512 });
  if (big) { g.add(box(0.1, 1.3, 0.1, std(0x5b6670, { metalness: 0.4 }), [0, 0.65, -D / 2 - 0.05])); disp.position.set(0, 1.45, -D / 2 - 0.02); }
  else { disp.position.set(0, Hh * 0.5, D / 2 + 0.003); }
  g.add(disp); g.display = disp; g.top = Hh + (big ? 0.03 : 0.008);
  return shadow(g);
}
// a wall clock card; .tex.redraw(hours decimal)
export function wallClock(r = 0.6) {
  const cl = card(r * 2, r * 2, (c, W, H, hrs = 4) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, 7); c.fill(); c.lineWidth = W * 0.04; c.strokeStyle = '#d8262a'; c.stroke();
    c.fillStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.beginPath(); c.arc(W / 2 + Math.sin(a) * W * 0.4, H / 2 - Math.cos(a) * W * 0.4, W * 0.025, 0, 7); c.fill(); }
    const hand = (a, l, w) => { c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.sin(a) * l, H / 2 - Math.cos(a) * l); c.stroke(); };
    c.strokeStyle = '#1a1a1a'; hand(hrs / 12 * 6.283, W * 0.24, W * 0.05); hand((hrs % 1) * 6.283, W * 0.36, W * 0.03);
  }, { px: 512 });
  cl.face.material.transparent = true; return cl;
}

// ======================================================================
// 2026-12-20: winter solstice props (all original, generic)
// ======================================================================
// cartoon Earth: group.tilt (rotate .z to lean), group.spin (rotate .y), axis rod through the poles
export function globe(r = 1, { axis = true, seed = 11 } = {}) {
  const tex = canvasTex(1024, 512, (c, W, H) => {
    c.fillStyle = '#2f7fd6'; c.fillRect(0, 0, W, H);
    const rr = rng(seed); const blob = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; const q = s * (0.7 + rr() * 0.5); c.lineTo(x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    const land = [[180, 150, 70], [240, 200, 50], [300, 330, 60], [280, 400, 40], [520, 140, 60], [600, 170, 80], [560, 280, 60], [580, 360, 50], [760, 150, 90], [820, 210, 60], [860, 360, 50], [130, 110, 40], [700, 110, 50]];
    for (const [x, y, s] of land) { blob(x, y, s, '#4fae54'); blob(x + 10, y + 6, s * 0.55, '#7cc46a'); }
    c.fillStyle = '#e1d08a'; for (const [x, y, s] of [[560, 250, 30], [600, 230, 26], [300, 360, 20]]) { c.beginPath(); c.ellipse(x, y, s * 1.4, s * 0.8, 0, 0, 7); c.fill(); }
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 40, W, 40);
    for (let i = 0; i < W; i += 40) { c.beginPath(); c.arc(i + 20, 34, 18, 0, 3.14); c.fill(); c.beginPath(); c.arc(i, H - 40, 20, 3.14, 6.28); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(rr() * W, 60 + rr() * (H - 120), 30 + rr() * 40, 8 + rr() * 6, 0, 0, 7); c.fill(); }
  });
  const g = new THREE.Group(); const tilt = new THREE.Group(); g.add(tilt); const spin = new THREE.Group(); tilt.add(spin);
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); s.castShadow = true; s.receiveShadow = true; spin.add(s);
  if (axis) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.025, r * 0.025, r * 2.7, 12), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.4 })); tilt.add(rod);
    const capN = new THREE.Mesh(new THREE.SphereGeometry(r * 0.06, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); capN.position.y = r * 1.35; tilt.add(capN);
    g.rod = rod;
  }
  g.tilt = tilt; g.spin = spin; g.ball = s;
  return g;
}
// the Sun: glowing ball + halo
export function sunBall(r = 3) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.7, '#ffd24a'); gr.addColorStop(1, '#ff9a2a'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false })); g.add(b);
  const h1 = glowSprite(0xffc040, r * 5); h1.material.opacity = 0.55; g.add(h1);
  const h2 = glowSprite(0xfff0a0, r * 2.8); h2.material.opacity = 0.8; g.add(h2);
  g.ball = b; return g;
}
// stars on a sphere around the camera: attach to scene.userData.sky
export function starField(n = 900, R = 70, seed = 3) {
  const r = rng(seed); const p = [];
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u); p.push(Math.cos(a) * s * R, u * R, Math.sin(a) * s * R); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }));
  pts.renderOrder = -9; pts.frustumCulled = false; return pts;
}
// orbit ring (ellipse in the xz plane), dashed look via segments
export function orbitRing(a = 10, b = 9.6, cx = 0, color = 0xffffff) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.7 });
  const N = 120; for (let i = 0; i < N; i += 2) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283; const p0 = V3(cx + Math.cos(a0) * a, 0, Math.sin(a0) * b), p1 = V3(cx + Math.cos(a1) * a, 0, Math.sin(a1) * b); g.add(rod(p0, p1, 0.04, m)); }
  return g;
}
// snowy ground with soft hills
export function snowWorld(size = 260, seed = 4) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#eef4fb'; c.fillRect(0, 0, W, H); const r = rng(seed); for (let i = 0; i < 4000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(170,195,230,0.18)' : 'rgba(255,255,255,0.5)'; c.fillRect(r() * W, r() * H, 3, 3); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(40, 40);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(size, 64), mat); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const r = rng(seed + 1);
  for (let i = 0; i < 16; i++) { const a = r() * 7, R = 12 + r() * 26, d = R + 22 + r() * 90; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.scale.set(R, R * 0.3, R); m.position.set(Math.cos(a) * d, -0.3, Math.sin(a) * d); m.receiveShadow = true; g.add(m); }
  return g;
}
export function pine(h = 3, snow = true) {
  const g = new THREE.Group(); const lm = std(0x2f6b45, { roughness: 0.9 }), sm = std(0xffffff, { roughness: 0.9 });
  g.add(cyl(h * 0.05, h * 0.25, std(0x6a4a30), [0, h * 0.12, 0]));
  for (let i = 0; i < 3; i++) { const rr = h * (0.32 - i * 0.08), hh = h * 0.38, y = h * (0.25 + i * 0.22); const c = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 10), lm); c.position.y = y + hh / 2; g.add(c); if (snow) { const s = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.55, hh * 0.45, 10), sm); s.position.y = y + hh * 0.78; g.add(s); } }
  return shadow(g);
}
export function house(w = 3, d = 3, h = 2.2, color = 0xd8604a, seed = 1) {
  const g = new THREE.Group();
  g.add(box(w, h, d, std(color, { roughness: 0.8 }), [0, h / 2, 0]));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.78, h * 0.7, 4, 1), std(0xffffff, { roughness: 0.9 })); roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.position.y = h + h * 0.35; g.add(roof);
  const win = new THREE.MeshBasicMaterial({ color: 0xffd47a, toneMapped: false });
  for (const x of [-w * 0.25, w * 0.25]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.2, h * 0.25), win); m.position.set(x, h * 0.6, d / 2 + 0.01); g.add(m); }
  g.add(box(w * 0.22, h * 0.45, 0.04, std(0x5a3a24), [0, h * 0.225, d / 2 + 0.02]));
  return shadow(g);
}
// falling snow: returns points with update(t)
export function snowfall(n = 600, area = [16, 8, 12], seed = 6, size = 0.05) {
  const r = rng(seed); const base = []; for (let i = 0; i < n; i++) base.push([(r() - 0.5) * area[0], r() * area[1], (r() - 0.5) * area[2], 0.5 + r() * 0.6, r() * 7]);
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size, transparent: true, depthWrite: false, color: 0xffffff }));
  pts.frustumCulled = false;
  pts.update = t => { for (let i = 0; i < n; i++) { const b = base[i]; let y = (b[1] - b[3] * t) % area[1]; if (y < 0) y += area[1]; pos[i * 3] = b[0] + Math.sin(t * 0.8 + b[4]) * 0.3; pos[i * 3 + 1] = y; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.6 + b[4]) * 0.2; } geo.attributes.position.needsUpdate = true; };
  pts.update(0); return pts;
}
// a wool hat on a makeHuman
export function beanie(h, color = 0xd8262a) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.95 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); cap.scale.set(1, 0.95, 1.05); g.add(cap);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 10, 32), std(0xffffff, { roughness: 0.95 })); band.rotation.x = Math.PI / 2; g.add(band);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), std(0xffffff, { roughness: 1 })); pom.position.y = 0.145; g.add(pom);
  g.position.set(0, 0.155, -0.005); g.rotation.x = -0.12; h.j.head.add(shadow(g)); return g;
}
export function scarf(h, color = 0x2f9a5a) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), std(color, { roughness: 0.95 })); t.rotation.x = Math.PI / 2; t.position.y = 0.0; h.j.neck.add(t);
  const tail = box(0.06, 0.2, 0.025, std(color, { roughness: 0.95 }), [0.04, -0.1, 0.09], [0.1, 0, 0.1]); h.j.neck.add(tail); return t;
}
// flashlight: body along -y from the head; .beam is a soft cone pointing out of the lens (local -y)
export function flashlight(len = 0.28) {
  const g = new THREE.Group();
  g.add(cyl(0.03, len, std(0x2a2f38, { roughness: 0.4, metalness: 0.5 }), [0, len / 2, 0], [0, 0, 0], 16));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.07, 20), std(0xd8262a, { roughness: 0.4 })); head.position.y = -0.03; g.add(head);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ color: 0xfff6c8, toneMapped: false })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.066; g.add(lens);
  return shadow(g);
}
// a lit patch on the ground: an ellipse, brightness set by .set(stretch, brightness)
export function lightPatch(r = 0.4) {
  const tex = canvasTex(256, 256, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(255,246,200,1)'); gr.addColorStop(0.75, 'rgba(255,230,140,0.85)'); gr.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4;
  m.set = (stretch, b) => { m.scale.set(1, stretch, 1); m.material.opacity = b; };
  return m;
}
// a beam cone from apex (0,0,0) to a target point, soft and transparent
export function beam(color = 0xfff2b0, opacity = 0.18) {
  const geo = new THREE.ConeGeometry(1, 1, 32, 1, true); geo.translate(0, -0.5, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
  m.aim = (apex, target, radius) => { const d = target.clone().sub(apex); const L = d.length(); m.position.copy(apex); m.scale.set(radius, L, radius); m.quaternion.setFromUnitVectors(V3(0, -1, 0), d.normalize()); };
  return m;
}
// beach ground
export function beachWorld(size = 260) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#f0d9a0'; c.fillRect(0, 0, W, H); const r = rng(8); for (let i = 0; i < 2000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(190,150,90,0.2)' : 'rgba(255,255,230,0.3)'; c.fillRect(r() * W, r() * H, 2, 2); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(size, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size), new THREE.MeshStandardMaterial({ color: 0x2aa8d8, roughness: 0.2, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -size / 2 - 8); sea.receiveShadow = true; g.add(sea);
  return g;
}
export function palm(h = 5, seed = 3) {
  const g = new THREE.Group(); const r = rng(seed); const tm = std(0x9a7048, { roughness: 0.9 }), lm = std(0x3f9a4a, { roughness: 0.8 });
  for (let i = 0; i < 8; i++) { const s = cyl(0.14 - i * 0.008, h / 8 + 0.02, tm, [Math.sin(i * 0.25) * 0.3 * i / 8, h / 8 * (i + 0.5), 0], [0, 0, -0.06 * i / 8], 10); g.add(s); }
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6), lm); leaf.scale.set(1.4, 0.06, 0.32); leaf.position.set(0.3 + Math.cos(a) * 1.1, h - 0.15, Math.sin(a) * 1.1); leaf.rotation.set(0, -a, -0.35); g.add(leaf); }
  return shadow(g);
}
export function umbrella(color = 0xd8262a) {
  const g = new THREE.Group(); g.add(cyl(0.03, 2.2, std(0xffffff), [0, 1.1, 0]));
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.5, 12, 1, true), std(color, { side: THREE.DoubleSide, roughness: 0.7 })); canopy.position.y = 2.25; g.add(canopy);
  return shadow(g);
}
// striped pole (generic north-pole marker)
export function stripedPole(h = 2.4) {
  const tex = canvasTex(64, 512, (c, W, H) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d8262a'; c.save(); c.translate(0, i * H / 16); c.transform(1, 0.25, 0, 1, 0, 0); c.fillRect(-20, 0, W + 40, H / 16); c.restore(); } });
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, h, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }))); g.children[0].position.y = h / 2;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), std(0xffd24a, { metalness: 0.6, roughness: 0.3 })); ball.position.y = h + 0.1; g.add(ball);
  return shadow(g);
}
export function lantern() {
  const g = new THREE.Group(); g.add(box(0.12, 0.02, 0.12, std(0x2a2a2a), [0, 0.18, 0])); g.add(box(0.12, 0.02, 0.12, std(0x2a2a2a), [0, 0, 0]));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false })); glass.position.y = 0.09; g.add(glass);
  const gl = glowSprite(0xffb040, 0.9); gl.position.y = 0.09; gl.material.opacity = 0.7; g.add(gl);
  return g;
}
