import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('scene');
const statusEl = document.getElementById('status');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  document.getElementById('fallback').style.display = 'grid';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x1a0a06, 24, 42);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
const LOOK = new THREE.Vector3(0, 3.7, 0);

/* ---------------- helpers ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function glowTexture(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function haloTexture() {
  const s = 512, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,214,140,0.95)'); gr.addColorStop(0.25, 'rgba(255,160,60,0.55)');
  gr.addColorStop(0.55, 'rgba(228,86,28,0.18)'); gr.addColorStop(1, 'rgba(228,86,28,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  g.translate(s / 2, s / 2);
  for (let i = 0; i < 48; i++) {
    g.rotate(Math.PI * 2 / 48);
    const lg = g.createLinearGradient(0, 0, 0, s / 2);
    lg.addColorStop(0, 'rgba(255,200,110,0.0)'); lg.addColorStop(0.35, 'rgba(255,190,100,0.22)'); lg.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(-3, 0); g.lineTo(3, 0); g.lineTo(i % 2 ? 1 : 2, s / 2); g.lineTo(i % 2 ? -1 : -2, s / 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const flameTex = glowTexture([[0, 'rgba(255,255,230,1)'], [0.2, 'rgba(255,220,120,0.95)'], [0.45, 'rgba(255,130,30,0.55)'], [1, 'rgba(255,80,0,0)']]);
const dotTex = glowTexture([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']], 64);

/* ---------------- materials ---------------- */
const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xb97c5a, roughness: 0.55, metalness: 0.02, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.6 });
const faceMat = skinMat.clone(); faceMat.color.set(0xc48566);
const goldMat = new THREE.MeshStandardMaterial({ color: 0xe9b04c, metalness: 1, roughness: 0.26, envMapIntensity: 1.2 });
const clothMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.5 });
const sashMat = new THREE.MeshStandardMaterial({ color: 0xa63a3c, roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.5 });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.85, envMapIntensity: 0.3 });
const lotusMat = new THREE.MeshPhysicalMaterial({ color: 0xe58f78, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffd2b0), envMapIntensity: 0.5 });
const copperMat = new THREE.MeshStandardMaterial({ color: 0x8a4a22, metalness: 0.85, roughness: 0.4, envMapIntensity: 0.8 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.3 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a0904, roughness: 0.2 });
const jewelMat = new THREE.MeshStandardMaterial({ color: 0xc0102a, emissive: 0x500010, metalness: 0.3, roughness: 0.15 });

function seg(a, b, ra, rb, mat, joints = true) {
  const g = new THREE.Group();
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, len, 20, 1), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.add(m);
  if (joints) {
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(ra, 20, 14), mat); s1.position.copy(a); g.add(s1);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(rb, 20, 14), mat); s2.position.copy(b); g.add(s2);
  }
  return g;
}
function lathe(pts, mat, segs = 40) {
  return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs), mat);
}
function blob(r, pos, scale, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat);
  m.position.copy(pos); if (scale) m.scale.set(...scale); return m;
}
function ring(r, tube, pos, rotX, mat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 48), mat);
  m.position.copy(pos); m.rotation.x = rotX; return m;
}

/* ---------------- temple setting ---------------- */
const temple = new THREE.Group(); scene.add(temple);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x2a140c, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.4 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -2.2; temple.add(floor);
const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshBasicMaterial({ map: glowTexture([[0, 'rgba(255,150,60,0.35)'], [1, 'rgba(255,120,40,0)']]), transparent: true, depthWrite: false }));
floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = -2.19; temple.add(floorGlow);

const halo = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
halo.position.set(0, 5.4, -2.6); temple.add(halo);
const haloRing = ring(3.1, 0.07, V(0, 5.4, -2.4), 0, goldMat); temple.add(haloRing);
const haloRing2 = ring(3.35, 0.035, V(0, 5.4, -2.4), 0, goldMat); temple.add(haloRing2);

// torana arch
const archPts = [V(-4.3, 6.2, -1.8), V(-3.9, 8.0, -1.8), V(-2.6, 9.2, -1.8), V(0, 9.8, -1.8), V(2.6, 9.2, -1.8), V(3.9, 8.0, -1.8), V(4.3, 6.2, -1.8)];
temple.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 80, 0.22, 12), copperMat));
[-4.3, 4.3].forEach(x => {
  temple.add(seg(V(x, -2.2, -1.8), V(x, 6.2, -1.8), 0.34, 0.28, copperMat, false));
  temple.add(lathe([[0, 0], [0.55, 0], [0.55, 0.3], [0.42, 0.45], [0, 0.45]], copperMat).translateX(x).translateY(-2.2).translateZ(-1.8));
  temple.add(blob(0.36, V(x, 6.35, -1.8), null, goldMat));
});
temple.add(lathe([[0, 0], [0.3, 0.05], [0.22, 0.4], [0.08, 0.75], [0, 0.85]], goldMat).translateY(9.9).translateZ(-1.8));

// hanging temple bell
const bellPivot = new THREE.Group(); bellPivot.position.set(-3.1, 9.0, -1.4); temple.add(bellPivot);
bellPivot.add(seg(V(0, 0, 0), V(0, -0.8, 0), 0.03, 0.03, goldMat, false));
const bellBody = lathe([[0, 0], [0.12, 0], [0.2, -0.1], [0.27, -0.4], [0.38, -0.66], [0.4, -0.72], [0, -0.72]], goldMat);
bellBody.position.y = -0.8; bellPivot.add(bellBody);
bellPivot.add(blob(0.07, V(0, -1.55, 0), null, goldMat));

/* ---------------- pedestal: a rough rock ---------------- */
const pedestal = new THREE.Group(); scene.add(pedestal);
{
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5a4e48, roughness: 0.95, flatShading: true, envMapIntensity: 0.25 });
  const rock = lathe([[0, -2.2], [3.55, -2.2], [3.5, -1.5], [3.3, -0.7], [3.05, -0.12], [2.75, 0.05], [0, 0.05]], rockMat, 22);
  const p = rock.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 2.6 || y < -2.1) continue; // keep the standing surface flat
    const n = Math.sin(x * 2.3 + y * 3.1) * Math.cos(z * 2.7 - y * 1.9) * 0.16;
    const k = 1 + n / r;
    p.setXYZ(i, x * k, y + n * 0.5, z * k);
  }
  rock.geometry.computeVertexNormals();
  pedestal.add(rock);
}

/* ---------------- Hanumanji ---------------- */
const hanuman = new THREE.Group(); scene.add(hanuman);
const H = hanuman;
const hairMat = new THREE.MeshStandardMaterial({ color: 0x241611, roughness: 0.75, envMapIntensity: 0.4 });
const furMat = new THREE.MeshStandardMaterial({ color: 0xa9765a, roughness: 0.8, envMapIntensity: 0.3 });
const tuftMat = new THREE.MeshStandardMaterial({ color: 0x8a6a58, roughness: 0.95, flatShading: true, envMapIntensity: 0.2 });
const lipMat = new THREE.MeshStandardMaterial({ color: 0x8a3a30, roughness: 0.5 });

// legs in a wide, grounded stance
[-1, 1].forEach(s => {
  const hip = V(0.5 * s, 3.25, 0), knee = V(0.88 * s, 1.75, 0.12), ankle = V(1.05 * s, 0.38, 0);
  H.add(seg(hip, knee, 0.5, 0.38, skinMat));
  H.add(seg(knee, ankle, 0.36, 0.25, skinMat));
  H.add(blob(0.34, V(0.9 * s, 1.15, -0.12), [0.9, 1.5, 0.9], skinMat)); // calf
  H.add(blob(0.32, V(1.1 * s, 0.2, 0.32), [0.95, 0.5, 1.6], skinMat)); // foot
  H.add(seg(V(1.03 * s, 0.5, 0), V(1.01 * s, 0.72, 0), 0.3, 0.3, goldMat, false)); // anklet
  H.add(ring(0.3, 0.05, V(1.03 * s, 0.5, 0), Math.PI / 2, goldMat));
  // baggy dhoti leg, gathered below the knee
  H.add(seg(hip, V(0.9 * s, 1.55, 0.12), 0.66, 0.6, clothMat));
  H.add(ring(0.5, 0.07, V(0.92 * s, 1.42, 0.12), Math.PI / 2, goldMat));
});
const hipCloth = lathe([[1.02, 3.75], [1.12, 3.45], [1.2, 3.0], [1.05, 2.6], [0.6, 2.45]], clothMat, 40);
hipCloth.scale.z = 0.82; H.add(hipCloth);
// red sash: a band round the hips and two hanging drapes
const sashBand = ring(1.1, 0.2, V(0, 3.38, 0), Math.PI / 2, sashMat); sashBand.scale.set(1, 0.82, 1.5); sashBand.rotation.y = 0; sashBand.rotation.z = 0.12; H.add(sashBand);
{
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.0, 0.08), sashMat); d1.position.set(-0.55, 2.35, 0.98); d1.rotation.set(-0.08, 0, 0.14); H.add(d1);
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.5, 0.08), sashMat); d2.position.set(-0.2, 2.55, 1.04); d2.rotation.set(-0.05, 0, -0.08); H.add(d2);
  const d3 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: 0xd9662a, roughness: 0.6, side: THREE.DoubleSide })); d3.position.set(-0.2, 1.75, 0.9); d3.rotation.set(0.1, 0, 0.1); H.add(d3);
}
// broad gold belt and buckle
{
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.06, 0.36, 40, 1, true), goldMat); belt.position.y = 3.78; belt.scale.z = 0.8; H.add(belt);
  H.add(blob(0.42, V(0, 3.78, 0.84), [1.1, 0.9, 0.3], goldMat));
  H.add(blob(0.3, V(-0.55, 3.78, 0.74), [1, 0.8, 0.3], goldMat)); H.add(blob(0.3, V(0.55, 3.78, 0.74), [1, 0.8, 0.3], goldMat));
  H.add(blob(0.12, V(0, 3.78, 0.97), [1, 1, 0.5], jewelMat));
}
// torso
const torso = lathe([[0.98, 3.75], [0.94, 4.05], [1.02, 4.45], [1.26, 4.95], [1.44, 5.3], [1.32, 5.56], [0.72, 5.8], [0.4, 5.9]], skinMat, 48);
torso.scale.z = 0.7; H.add(torso);
[-1, 1].forEach(s => {
  H.add(blob(0.62, V(0.54 * s, 5.14, 0.5), [1.05, 0.72, 0.52], skinMat)); // pecs
  H.add(blob(0.05, V(0.6 * s, 4.98, 0.82), null, lipMat));
  H.add(blob(0.6, V(1.52 * s, 5.42, 0), [1, 0.95, 0.95], skinMat)); // deltoids
  H.add(blob(0.45, V(0.75 * s, 5.72, -0.05), [1.3, 0.6, 0.9], skinMat)); // traps
  for (let r = 0; r < 3; r++) H.add(blob(0.21, V(0.21 * s, 4.62 - r * 0.31, 0.66 - r * 0.012), [1, 0.72, 0.5], skinMat)); // abs
  H.add(blob(0.3, V(0.8 * s, 4.35, 0.32), [0.6, 1.3, 0.8], skinMat)); // obliques
});
H.add(seg(V(0, 5.75, 0), V(0.03, 6.1, 0.06), 0.38, 0.34, skinMat));
// necklaces
H.add(ring(0.56, 0.09, V(0, 5.78, 0.1), Math.PI / 2 - 0.4, goldMat));
{
  const chain = new THREE.CatmullRomCurve3([V(-0.72, 5.72, 0.2), V(-0.48, 5.3, 0.74), V(0, 4.92, 0.86), V(0.48, 5.3, 0.74), V(0.72, 5.72, 0.2)]);
  H.add(new THREE.Mesh(new THREE.TubeGeometry(chain, 40, 0.055, 8), goldMat));
  H.add(blob(0.17, V(0, 4.86, 0.88), [1, 1.2, 0.5], goldMat)); H.add(blob(0.07, V(0, 4.86, 0.97), null, jewelMat));
  const chain2 = new THREE.CatmullRomCurve3([V(-0.6, 5.74, 0.3), V(-0.3, 5.5, 0.72), V(0, 5.38, 0.8), V(0.3, 5.5, 0.72), V(0.6, 5.74, 0.3)]);
  H.add(new THREE.Mesh(new THREE.TubeGeometry(chain2, 30, 0.07, 8), goldMat));
}

// left arm (viewer's right): held away from the body, fist clenched
{
  const sh = V(1.52, 5.4, 0), el = V(2.05, 4.2, 0.05), wr = V(2.2, 3.2, 0.36);
  H.add(seg(sh, el, 0.44, 0.34, skinMat)); H.add(blob(0.4, V(1.82, 4.82, 0.12), [0.9, 1.3, 1], skinMat)); // bicep
  H.add(seg(el, wr, 0.35, 0.26, skinMat));
  H.add(blob(0.31, V(2.24, 2.92, 0.42), [1, 1.05, 0.95], skinMat)); // fist
  H.add(seg(V(1.68, 5.02, 0.02), V(1.8, 4.75, 0.03), 0.46, 0.43, goldMat, false)); H.add(blob(0.1, V(1.9, 4.9, 0.44), null, jewelMat)); // armband
  H.add(seg(V(2.11, 3.8, 0.2), V(2.19, 3.28, 0.34), 0.36, 0.31, goldMat, false)); // bracer
}
// right arm (viewer's left): gripping the gada that stands on the rock
const gripAt = V(-1.82, 3.5, 0.78);
{
  const sh = V(-1.52, 5.4, 0), el = V(-2.0, 4.3, 0.18);
  H.add(seg(sh, el, 0.44, 0.34, skinMat)); H.add(blob(0.4, V(-1.8, 4.86, 0.14), [0.9, 1.3, 1], skinMat));
  H.add(seg(el, gripAt, 0.35, 0.26, skinMat));
  H.add(blob(0.31, gripAt, [1.1, 0.9, 1.1], skinMat));
  H.add(seg(V(-1.68, 5.02, 0.02), V(-1.8, 4.75, 0.05), 0.46, 0.43, goldMat, false));
  H.add(seg(V(-1.96, 4.05, 0.33), V(-1.87, 3.72, 0.62), 0.36, 0.31, goldMat, false));
}
// gada (mace), head resting on the rock
const gada = new THREE.Group(); H.add(gada);
{
  const base = V(-2.3, 0.95, 1.0), top = V(-1.74, 3.95, 0.72);
  const dir = top.clone().sub(base).normalize();
  gada.add(seg(base, top, 0.13, 0.11, goldMat, false));
  const head = lathe([[0, -0.92], [0.2, -0.9], [0.3, -0.78], [0.62, -0.6], [0.86, -0.2], [0.88, 0.1], [0.72, 0.5], [0.42, 0.74], [0.26, 0.82], [0.3, 0.92], [0.2, 1.0], [0, 1.0]], goldMat, 36);
  head.position.copy(base); head.quaternion.setFromUnitVectors(V(0, 1, 0), dir); gada.add(head);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const rib = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.035, 6, 24, Math.PI), goldMat); rib.rotation.set(0, a, Math.PI / 2); rib.scale.set(0.95, 1, 1); head.add(rib); }
  [1.35, 1.75, 2.15].forEach(d => { const k = blob(0.2, base.clone().addScaledVector(dir, d), [1, 0.7, 1], goldMat); k.quaternion.setFromUnitVectors(V(0, 1, 0), dir); gada.add(k); });
  const fin = lathe([[0, 0], [0.2, 0.05], [0.24, 0.2], [0.12, 0.42], [0, 0.5]], goldMat, 20); fin.position.copy(top); fin.quaternion.setFromUnitVectors(V(0, 1, 0), dir); gada.add(fin);
}

// head: turned to his left and lifted, as if looking at the horizon
const head = new THREE.Group(); head.position.set(0.03, 6.55, 0.08); head.rotation.set(-0.16, 0.5, 0); H.add(head);
{
  const hb = (r, x, y, z, sc, m) => { const b = blob(r, V(x, y, z), sc, m); head.add(b); return b; };
  hb(0.62, 0, 0, 0, [1, 1.05, 0.98], faceMat); // skull
  hb(0.66, 0, 0.02, -0.2, [1.08, 1.1, 0.95], hairMat); // hair behind
  hb(0.5, 0, -0.32, 0.12, [1.2, 0.85, 0.95], hairMat); // beard
  hb(0.4, 0, -0.2, 0.44, [1.12, 0.8, 0.9], faceMat); // muzzle
  hb(0.2, 0, -0.33, 0.7, [1.5, 0.22, 0.5], lipMat); // mouth
  hb(0.13, 0, -0.08, 0.8, [1.3, 0.8, 0.7], faceMat); // nose
  head.add(seg(V(-0.36, 0.2, 0.5), V(0.36, 0.2, 0.5), 0.085, 0.085, hairMat)); // brow
  [-1, 1].forEach(s => {
    hb(0.1, 0.23 * s, 0.07, 0.53, [1.1, 0.75, 0.6], whiteMat);
    hb(0.055, 0.235 * s, 0.07, 0.585, null, darkMat);
    hb(0.19, 0.63 * s, 0, 0.02, [0.45, 1, 0.8], faceMat); // ear
    hb(0.09, 0.66 * s, -0.3, 0.05, [1, 1.5, 1], goldMat); hb(0.07, 0.66 * s, -0.48, 0.05, null, goldMat); // earring
    hb(0.04, 0.09 * s, -0.1, 0.9, null, darkMat);
    // long hair falling to the shoulders
    head.add(seg(V(0.5 * s, -0.1, -0.3), V(0.72 * s, -0.95, -0.28), 0.34, 0.2, hairMat));
    // crown side fins
    hb(0.26, 0.56 * s, 0.62, -0.02, [0.35, 1.3, 0.9], goldMat);
  });
  hb(0.4, 0, -0.75, -0.42, [1.6, 1.3, 0.6], hairMat); // hair on the back
  const tk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.04), jewelMat); tk.position.set(0, 0.33, 0.56); tk.rotation.x = -0.35; head.add(tk);
  [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), whiteMat); w.position.set(0.09 * s, 0.33, 0.55); w.rotation.set(-0.35, 0, -0.25 * s); head.add(w); });
  // crown
  const crown = lathe([[0.6, 0.36], [0.7, 0.44], [0.68, 0.62], [0.74, 0.7], [0.6, 0.84], [0.52, 1.02], [0.56, 1.08], [0.4, 1.2], [0.3, 1.34], [0.34, 1.4], [0.16, 1.52], [0.08, 1.66], [0, 1.7]], goldMat, 40);
  head.add(crown);
  hb(0.3, 0, 0.72, 0.6, [1, 1.35, 0.35], goldMat); hb(0.09, 0, 0.74, 0.7, null, jewelMat);
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.5; if (i === 3) continue; hb(0.06, Math.sin(a) * 0.7, 0.54, Math.cos(a) * 0.7, null, jewelMat); }
  hb(0.1, 0, 1.76, 0, null, goldMat);
}

// tail sweeping out to his right and curling up, with a tuft
{
  const pts = [V(0, 3.3, -0.7), V(-0.9, 2.3, -1.3), V(-2.3, 1.55, -1.45), V(-3.5, 2.0, -1.3), V(-4.05, 3.3, -1.1), V(-3.85, 4.6, -0.95), V(-3.2, 5.15, -0.9)];
  const curve = new THREE.CatmullRomCurve3(pts);
  const T = 140, R = 14;
  const g = new THREE.TubeGeometry(curve, T, 0.17, R, false);
  const pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= T; i++) {
    const c = curve.getPointAt(i / T), s = 1.35 - 0.6 * (i / T);
    for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(s).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  H.add(new THREE.Mesh(g, furMat));
  const end = pts[pts.length - 1];
  for (let i = 0; i < 9; i++) {
    const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 - i * 0.015, 1), tuftMat);
    t.position.set(end.x + 0.25 + Math.sin(i * 2.4) * 0.28 + i * 0.05, end.y + 0.1 + Math.cos(i * 1.7) * 0.25, end.z + Math.sin(i * 1.1) * 0.2);
    t.scale.set(1.2, 0.9, 0.9); H.add(t);
  }
}

/* ---------------- lights ---------------- */
scene.add(new THREE.HemisphereLight(0xffc89a, 0x2a0e06, 0.55));
const key = new THREE.DirectionalLight(0xffc489, 2.6); key.position.set(-5, 9, 9); scene.add(key);
const rim = new THREE.DirectionalLight(0xff6a2a, 2.2); rim.position.set(4, 6, -8); scene.add(rim);
const fill = new THREE.DirectionalLight(0xffa060, 0.7); fill.position.set(7, 2, 6); scene.add(fill);
const haloLight = new THREE.PointLight(0xffa040, 12, 0, 2); haloLight.position.set(0, 5.4, -1.5); scene.add(haloLight);

/* ---------------- embers ---------------- */
const EMB = 160;
const embGeo = new THREE.BufferGeometry();
const embPos = new Float32Array(EMB * 3), embSpd = new Float32Array(EMB);
for (let i = 0; i < EMB; i++) { embPos[i * 3] = (Math.random() - 0.5) * 16; embPos[i * 3 + 1] = Math.random() * 13 - 2; embPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2; embSpd[i] = 0.15 + Math.random() * 0.35; }
embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
const embers = new THREE.Points(embGeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex, color: 0xffa040, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(embers);

/* ---------------- collision shape of the idol ---------------- */
function bodyEllipse(y) {
  if (y > 8.3 || y < 0.05) return null;
  if (y > 7.0) { const r = 0.7 * (1 - (y - 7) / 1.4) + 0.05; return [r, r]; }
  if (y > 5.9) return [0.8, 0.85];
  if (y > 4.2) return [2.15, 0.85];
  if (y > 3.5) return [1.35, 0.85];
  if (y > 1.5) return [1.6, 0.95];
  return [1.4, 0.6];
}
function groundAt(r) {
  if (r < 2.8) return 0.05;
  if (r < 3.3) return -0.7;
  return -2.2;
}

/* ---------------- sound ---------------- */
let ac;
function audio() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); } if (ac.state === 'suspended') ac.resume(); return ac; }
function bell(base = 640, vol = 0.22, when = 0) {
  const c = audio(); if (!c) return; const t = c.currentTime + when;
  const out = c.createGain(); out.gain.value = vol; out.connect(c.destination);
  [[0.5, 0.35, 5], [1, 1, 4], [2.0, 0.45, 2.6], [2.76, 0.4, 2.1], [5.4, 0.22, 1.2], [8.93, 0.12, 0.7]].forEach(([r, a, d]) => {
    const o = c.createOscillator(); o.frequency.value = base * r;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
  });
}
function pourSound(dur) {
  const c = audio(); if (!c) return; const t = c.currentTime;
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.4); g.gain.setValueAtTime(0.07, t + dur - 0.8); g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
function chimes(n = 6) { for (let i = 0; i < n; i++) bell(1400 + Math.random() * 900, 0.05, i * 0.22 + Math.random() * 0.1); }

/* ---------------- status ---------------- */
let statusTimer;
function say(text, ms = 4000) { statusEl.textContent = text; clearTimeout(statusTimer); statusTimer = setTimeout(() => { statusEl.textContent = ''; }, ms); }
function press(name, on) { const b = document.querySelector(`[data-offer="${name}"]`); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false'); }

/* ---------------- MILK abhishekam ---------------- */
const MILK = 2200;
const milkPos = new Float32Array(MILK * 3).fill(-100), milkVel = new Float32Array(MILK * 3), milkLife = new Float32Array(MILK);
const milkGeo = new THREE.BufferGeometry(); milkGeo.setAttribute('position', new THREE.BufferAttribute(milkPos, 3));
const milkPts = new THREE.Points(milkGeo, new THREE.PointsMaterial({ size: 0.15, map: dotTex, color: 0xfffaf0, transparent: true, opacity: 0.95, depthWrite: false }));
milkPts.frustumCulled = false; scene.add(milkPts);
const kalash = new THREE.Group();
{
  const pot = lathe([[0, -0.5], [0.3, -0.48], [0.5, -0.25], [0.55, 0.05], [0.42, 0.32], [0.2, 0.45], [0.22, 0.6], [0.3, 0.68], [0.26, 0.72], [0.15, 0.62], [0, 0.62]], copperMat);
  kalash.add(pot); kalash.add(ring(0.5, 0.03, V(0, 0, 0), Math.PI / 2, goldMat));
}
kalash.position.set(-0.8, 9.7, 0.2); kalash.visible = false; scene.add(kalash);
let milkOn = 0, milkCursor = 0, wet = 0;
const skinBase = new THREE.Color(0xb97c5a), skinWet = new THREE.Color(0xf3e3d6);
function offerMilk() {
  milkOn = 6.5; kalash.visible = true; pourSound(6.5); press('milk', true);
  say('Ksheer abhishekam: milk is being offered to Hanumanji', 6500);
}
function lipWorld() { return kalash.localToWorld(V(0.28, 0.66, 0)); }

/* ---------------- FLOWERS ---------------- */
const PET = 520;
const petalMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 0.28, 0.8), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), PET);
petalMesh.frustumCulled = false; scene.add(petalMesh);
const petals = Array.from({ length: PET }, () => ({ alive: false, p: V(0, -100, 0), v: V(), rot: new THREE.Euler(), spin: V(), landed: false, t: 0, phase: 0 }));
const petalColors = [0xf5a623, 0xff8a00, 0xffc21a, 0xd81e3a, 0xfff4e0, 0xe85a1a];
{ const c = new THREE.Color(); for (let i = 0; i < PET; i++) { c.set(petalColors[i % petalColors.length]); petalMesh.setColorAt(i, c); } }
let flowerQueue = 0, petalCursor = 0;
function offerFlowers() { flowerQueue += 260; chimes(8); press('flowers', true); setTimeout(() => press('flowers', false), 4000); say('Pushpanjali: flowers are falling at Hanumanji\'s feet'); }
function spawnPetal() {
  const pt = petals[petalCursor]; petalCursor = (petalCursor + 1) % PET;
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.6;
  pt.alive = true; pt.landed = false; pt.t = 0; pt.phase = Math.random() * 6;
  pt.p.set(Math.sin(a) * r, 9.5 + Math.random() * 2.5, Math.cos(a) * r * 0.9 + 0.3);
  pt.v.set(0, -(1.8 + Math.random() * 0.9), 0);
  pt.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  pt.spin.set(Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 4 - 2);
}

/* ---------------- AARTI ---------------- */
const thali = new THREE.Group();
thali.add(lathe([[0, 0], [0.6, 0], [0.66, 0.06], [0.62, 0.08], [0, 0.04]], goldMat, 40));
thali.add(lathe([[0, 0.04], [0.16, 0.04], [0.2, 0.16], [0, 0.12]], copperMat, 20));
const aartiFlame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
aartiFlame.position.y = 0.42; aartiFlame.scale.set(0.55, 0.85, 1); thali.add(aartiFlame);
const aartiLight = new THREE.PointLight(0xffa040, 0, 0, 2); aartiLight.position.y = 0.45; thali.add(aartiLight);
[[0.4, 0.1], [-0.4, 0.1], [0, -0.4]].forEach(([x, z]) => { const f = blob(0.07, V(x, 0.07, z), null, new THREE.MeshStandardMaterial({ color: 0xff8a00 })); thali.add(f); });
thali.visible = false; scene.add(thali);
let aartiT = -1; const AARTI_LEN = 11;
function offerAarti() {
  if (aartiT >= 0) return;
  aartiT = 0; thali.visible = true; press('aarti', true);
  say('Aarti: Om Jai Hanumat Veera…', AARTI_LEN * 1000);
  for (let i = 0; i < 14; i++) bell(620, 0.16, i * 0.75);
}
const SMOKE = 120; const smokePos = new Float32Array(SMOKE * 3).fill(-100); const smokeLife = new Float32Array(SMOKE);
const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ size: 0.35, map: dotTex, color: 0xcbb8a8, transparent: true, opacity: 0.18, depthWrite: false }));
smoke.frustumCulled = false; scene.add(smoke); let smokeCursor = 0;

/* ---------------- DIYAS ---------------- */
const diyas = [];
for (let i = 0; i < 11; i++) {
  const a = (i / 10 - 0.5) * Math.PI * 1.25;
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.22, 0.02], [0.3, 0.12], [0.06, 0.14], [0, 0.14]], new THREE.MeshStandardMaterial({ color: 0x9a4a20, roughness: 0.7 }), 20));
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  fl.position.y = 0.32; fl.scale.set(0.3, 0.5, 1); g.add(fl);
  g.position.set(Math.sin(a) * 4.3, -2.2, Math.cos(a) * 4.3);
  scene.add(g); diyas.push({ g, fl, on: false, t: 0 });
}
const diyaLights = [-0.9, 0, 0.9].map(a => { const l = new THREE.PointLight(0xff9a40, 0, 0, 2); l.position.set(Math.sin(a) * 4.3, -1.7, Math.cos(a) * 4.3); scene.add(l); return l; });
let diyasLit = false, diyaLevel = 0;
function toggleDiyas() {
  diyasLit = !diyasLit; press('diya', diyasLit);
  diyas.forEach((d, i) => { d.on = diyasLit; d.t = i * 0.18; });
  say(diyasLit ? 'Deepam: the diyas are lit' : 'The diyas are put out');
  if (diyasLit) bell(900, 0.06);
}

/* ---------------- BELL ---------------- */
let bellT = -1;
function ringBell() { bellT = 0; bell(600, 0.28); press('bell', true); setTimeout(() => press('bell', false), 1500); say('Ghanta: the temple bell rings', 2500); }

/* ---------------- wiring ---------------- */
const actions = { milk: offerMilk, flowers: offerFlowers, aarti: offerAarti, diya: toggleDiyas, bell: ringBell };
document.querySelectorAll('[data-offer]').forEach(b => b.addEventListener('click', () => actions[b.dataset.offer]()));

// drag to turn (mouse/pen only so touch scrolling still works)
let targetRot = 0, dragX = null, rotBase = 0;
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; dragX = e.clientX; rotBase = targetRot; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (dragX === null) return; targetRot = THREE.MathUtils.clamp(rotBase + (e.clientX - dragX) * 0.006, -0.9, 0.9); });
canvas.addEventListener('pointerup', () => { dragX = null; });
canvas.style.cursor = 'grab';

/* ---------------- sizing ---------------- */
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const narrow = w < 1000;
  const needH = narrow ? 17.5 : 15, needW = w < 600 ? 7.2 : 10.5;
  const dist = Math.max(needH / 2 / t, needW / 2 / (t * camera.aspect));
  // on narrow screens the title sits on top, so frame the idol a little lower
  const ty = narrow ? LOOK.y + 0.6 : LOOK.y - 0.9;
  camera.position.set(0, ty + 1.4, dist);
  camera.lookAt(LOOK.x, ty, LOOK.z);
  if (narrow) camera.clearViewOffset(); else camera.setViewOffset(w, h, -w * 0.07, 0, w, h); // leave room for the title on the left
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

/* ---------------- loop ---------------- */
const clock = new THREE.Clock();
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = V(1, 1, 1), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
let visible = true;
new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(canvas);

function step(dt, time) {
  // idle motion
  const sway = reduceMotion ? 0 : Math.sin(time * 0.35) * 0.12;
  const turn = targetRot + sway;
  [hanuman, pedestal].forEach(o => { o.rotation.y += (turn - o.rotation.y) * Math.min(1, dt * 3); });
  halo.material.opacity = 0.85 + Math.sin(time * 1.3) * 0.1;
  halo.rotation.z = reduceMotion ? 0 : time * 0.03;

  // embers
  for (let i = 0; i < EMB; i++) { embPos[i * 3 + 1] += embSpd[i] * dt; embPos[i * 3] += Math.sin(time + i) * 0.003; if (embPos[i * 3 + 1] > 11) embPos[i * 3 + 1] = -2; }
  embGeo.attributes.position.needsUpdate = true;

  // milk
  if (milkOn > 0) {
    milkOn -= dt;
    const tilt = Math.min(1, (6.5 - milkOn) * 1.5, milkOn * 1.5);
    kalash.rotation.z = -tilt * 1.25;
    kalash.position.y = 9.7 - tilt * 0.6;
    if (tilt > 0.6) {
      const lip = lipWorld();
      for (let n = 0; n < 12; n++) {
        const i = milkCursor; milkCursor = (milkCursor + 1) % MILK;
        milkPos[i * 3] = lip.x + (Math.random() - 0.5) * 0.06; milkPos[i * 3 + 1] = lip.y; milkPos[i * 3 + 2] = lip.z + (Math.random() - 0.5) * 0.06;
        milkVel[i * 3] = (Math.random() - 0.5) * 0.15; milkVel[i * 3 + 1] = -0.3; milkVel[i * 3 + 2] = (Math.random() - 0.5) * 0.15;
        milkLife[i] = 6;
      }
    }
    wet = Math.min(1, wet + dt * 0.5);
    if (milkOn <= 0) { kalash.visible = false; press('milk', false); }
  } else wet = Math.max(0, wet - dt * 0.06);
  skinMat.color.copy(skinBase).lerp(skinWet, wet * 0.18);
  skinMat.clearcoat = 0.25 + wet * 0.75; skinMat.clearcoatRoughness = 0.4 - wet * 0.35;
  faceMat.color.set(0xc48566).lerp(skinWet, wet * 0.16); faceMat.clearcoat = skinMat.clearcoat; faceMat.clearcoatRoughness = skinMat.clearcoatRoughness;

  for (let i = 0; i < MILK; i++) {
    if (milkLife[i] <= 0) continue;
    milkLife[i] -= dt;
    const k = i * 3;
    milkVel[k + 1] -= 9 * dt;
    let x = milkPos[k] + milkVel[k] * dt, y = milkPos[k + 1] + milkVel[k + 1] * dt, z = milkPos[k + 2] + milkVel[k + 2] * dt;
    const el = bodyEllipse(y);
    if (el) {
      const q = (x / el[0]) ** 2 + (z / el[1]) ** 2;
      if (q < 1) {
        const s = 1 / Math.sqrt(Math.max(q, 1e-4));
        if (q < 1e-4) { x = 0.01; z = el[1]; } else { x *= s; z *= s; }
        milkVel[k] = x * 0.25; milkVel[k + 2] = z * 0.25; milkVel[k + 1] = Math.max(milkVel[k + 1], -1.4);
      }
    }
    const r = Math.hypot(x, z), gnd = groundAt(r);
    if (y < gnd) {
      y = gnd; milkVel[k + 1] = 0;
      const ox = r > 1e-3 ? x / r : 1, oz = r > 1e-3 ? z / r : 0;
      milkVel[k] = ox * 0.9; milkVel[k + 2] = oz * 0.9;
      if (gnd <= -2.2) milkLife[i] = Math.min(milkLife[i], 0.6);
    }
    milkPos[k] = x; milkPos[k + 1] = y; milkPos[k + 2] = z;
    if (milkLife[i] <= 0) milkPos[k + 1] = -100;
  }
  milkGeo.attributes.position.needsUpdate = true;

  // flowers
  if (flowerQueue > 0) { const n = Math.min(flowerQueue, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) spawnPetal(); flowerQueue -= n; }
  for (let i = 0; i < PET; i++) {
    const pt = petals[i];
    if (!pt.alive) { petalMesh.setMatrixAt(i, hidden); continue; }
    pt.t += dt;
    if (!pt.landed) {
      pt.p.x += Math.sin(time * 2 + pt.phase) * 0.6 * dt; pt.p.z += Math.cos(time * 1.7 + pt.phase) * 0.4 * dt;
      pt.p.addScaledVector(pt.v, dt);
      pt.rot.x += pt.spin.x * dt; pt.rot.y += pt.spin.y * dt; pt.rot.z += pt.spin.z * dt;
      const el = bodyEllipse(pt.p.y);
      if (el) {
        const q = (pt.p.x / el[0]) ** 2 + (pt.p.z / el[1]) ** 2;
        if (q < 1) {
          if (pt.p.y > 4.9 && Math.random() < 0.5) { pt.landed = true; }
          else { const s = 1 / Math.sqrt(Math.max(q, 1e-3)); pt.p.x *= s; pt.p.z *= s; }
        }
      }
      const g = groundAt(Math.hypot(pt.p.x, pt.p.z));
      if (pt.p.y < g + 0.03) { pt.p.y = g + 0.03; pt.landed = true; pt.rot.x = (Math.random() - 0.5) * 0.4; pt.rot.z = (Math.random() - 0.5) * 0.4; }
    }
    const life = 26 - pt.t;
    if (life <= 0) { pt.alive = false; petalMesh.setMatrixAt(i, hidden); continue; }
    const sc = Math.min(1, life / 2);
    tmpQ.setFromEuler(pt.rot); tmpS.setScalar(sc);
    tmpM.compose(pt.p, tmpQ, tmpS); petalMesh.setMatrixAt(i, tmpM);
  }
  petalMesh.instanceMatrix.needsUpdate = true;

  // aarti: clockwise circles in front of the idol
  if (aartiT >= 0) {
    aartiT += dt;
    const fade = Math.min(1, aartiT * 1.5, (AARTI_LEN - aartiT) * 1.5);
    const ang = -aartiT * 1.9 + Math.PI / 2;
    thali.position.set(Math.cos(ang) * 1.5, 4.6 + Math.sin(ang) * 1.5, 2.6);
    thali.rotation.z = Math.sin(aartiT * 3) * 0.08;
    aartiLight.intensity = 22 * fade * (0.85 + Math.random() * 0.3);
    aartiFlame.material.opacity = fade;
    const fs = 0.85 + Math.sin(time * 23) * 0.06 + Math.random() * 0.05;
    aartiFlame.scale.set(0.5 * fs, 0.85 * fs, 1);
    const fw = thali.localToWorld(V(0, 0.7, 0));
    const i = smokeCursor; smokeCursor = (smokeCursor + 1) % SMOKE;
    smokePos[i * 3] = fw.x; smokePos[i * 3 + 1] = fw.y; smokePos[i * 3 + 2] = fw.z; smokeLife[i] = 2.5;
    if (aartiT >= AARTI_LEN) { aartiT = -1; thali.visible = false; press('aarti', false); say('Aarti complete. Recite the Hanuman Chalisa below.', 6000); }
  }
  for (let i = 0; i < SMOKE; i++) { if (smokeLife[i] <= 0) continue; smokeLife[i] -= dt; smokePos[i * 3 + 1] += 0.6 * dt; smokePos[i * 3] += Math.sin(time + i) * 0.2 * dt; if (smokeLife[i] <= 0) smokePos[i * 3 + 1] = -100; }
  smokeGeo.attributes.position.needsUpdate = true;

  // diyas
  let lit = 0;
  diyas.forEach(d => {
    if (d.t > 0) { d.t -= dt; return; }
    const target = d.on ? 1 : 0;
    d.fl.material.opacity += (target - d.fl.material.opacity) * Math.min(1, dt * 4);
    const f = 1 + Math.sin(time * 19 + d.g.position.x * 7) * 0.08;
    d.fl.scale.set(0.3 * f, 0.5 * f, 1);
    lit += d.fl.material.opacity;
  });
  diyaLevel = lit / diyas.length;
  diyaLights.forEach((l, i) => { l.intensity = diyaLevel * 7 * (0.9 + Math.sin(time * 13 + i) * 0.1); });
  floorGlow.material.opacity = 0.6 + diyaLevel * 0.8;

  // bell swing
  if (bellT >= 0) { bellT += dt; bellPivot.rotation.z = Math.sin(bellT * 9) * 0.35 * Math.exp(-bellT * 1.2); if (bellT > 4) { bellT = -1; bellPivot.rotation.z = 0; } }
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!visible) return;
  step(dt, clock.elapsedTime);
  renderer.render(scene, camera);
}
loop();

// expose for testing
window.__puja = actions;
