// ───────────── SAHNA, YER, SUV, DARAXTLAR ─────────────
import * as THREE from 'three';
import { SOZLAMA } from './sozlama.js';

const $ = id => document.getElementById(id);

// Yer balandligi: bir nechta to'lqin yig'indisi. 0 dan past joy — suv.
export const balandlik = (x, z) =>
  45 + 70 * Math.sin(x * .0011 + 1) * Math.cos(z * .0013) + 45 * Math.sin(x * .0031 + z * .0023) + 14 * Math.sin(x * .011) * Math.cos(z * .009);
export const yer = (x, z) => Math.max(balandlik(x, z), 0);

export const render = new THREE.WebGLRenderer({ canvas: $('sahna') });
export const sahna = new THREE.Scene();
export const kamera = new THREE.PerspectiveCamera(65, 1, 1, 4000);
sahna.background = new THREE.Color();
sahna.fog = new THREE.Fog('#ffffff', 700, 2900);
const osmonNuri = new THREE.HemisphereLight('#fff4e0', '#4d5a66', 1.8);
const quyosh = new THREE.DirectionalLight('#ffe2b0', 2.2);
quyosh.position.set(-1, .8, -.6);
sahna.add(osmonNuri, quyosh);

export function osmonniSozla(rang, yorug) {
  sahna.background.set(rang);
  sahna.fog.color.set(rang);
  osmonNuri.intensity = 1.8 * yorug;
  quyosh.intensity = 2.2 * yorug;
}

export const hud = $('hud');
function olcham() {
  render.setSize(Math.ceil(innerWidth / SOZLAMA.piksel), Math.ceil(innerHeight / SOZLAMA.piksel), false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  hud.width = innerWidth; hud.height = innerHeight;
}
addEventListener('resize', olcham);
olcham();

const KATAK = 40, BOLAK = 150, DARAXT = 34, ORALIQ = 110;
const ranglar = r => r.map(x => new THREE.Color(x));
const RANG = ranglar(['#dccb93', '#7fa650', '#4f7d45', '#8b8f94']);      // qum, o't, o'rmon, tosh
const BARG = ranglar(['#2f6b3c', '#3f8248', '#5c9440', '#295a44']);
const tasodif = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return s - Math.floor(s); };

let ochiqJoy = null;
const yerlar = [];                                   // har uchuvchi uchun alohida yer: ular bir-biridan uzoqlashishi mumkin

// Baza turgan joyda daraxt o'smasin
export function ochiqJoyQoy(p) { ochiqJoy = p; for (const y of yerlar) y.eskiX = undefined; }

function yerYasa() {
  const geo = new THREE.PlaneGeometry(KATAK * BOLAK, KATAK * BOLAK, BOLAK, BOLAK).rotateX(-Math.PI / 2);
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const suv = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2f7f9c' }));
  const daraxtlar = new THREE.InstancedMesh(new THREE.ConeGeometry(9, 30, 5), new THREE.MeshLambertMaterial({ flatShading: true }), DARAXT * DARAXT);
  mesh.frustumCulled = daraxtlar.frustumCulled = false;
  const guruh = new THREE.Group();
  guruh.add(mesh, suv, daraxtlar);
  sahna.add(guruh);
  return { guruh, geo, mesh, suv, daraxtlar, eskiX: undefined, eskiZ: undefined };
}

// Yer uchuvchi bilan birga siljiydi, shuning uchun dunyo cheksiz. i — uchuvchi raqami.
export function yerniYangila(p, i = 0) {
  const y = yerlar[i] ??= yerYasa();
  yerlar.forEach(b => { b.guruh.visible = b === y; });
  const cx = Math.round(p.x / KATAK) * KATAK, cz = Math.round(p.z / KATAK) * KATAK;
  if (cx === y.eskiX && cz === y.eskiZ) return;
  y.eskiX = cx; y.eskiZ = cz;
  const { geo: yerGeo, daraxtlar } = y;
  y.mesh.position.set(cx, 0, cz);
  y.suv.position.set(cx, 0, cz);

  const pos = yerGeo.attributes.position, rang = yerGeo.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const h = balandlik(pos.getX(i) + cx, pos.getZ(i) + cz);
    pos.setY(i, h);
    const r = RANG[h < 8 ? 0 : h < 60 ? 1 : h < 115 ? 2 : 3];
    rang.setXYZ(i, r.r, r.g, r.b);
  }
  pos.needsUpdate = rang.needsUpdate = true;

  const m = new THREE.Matrix4(), gx = Math.round(cx / ORALIQ), gz = Math.round(cz / ORALIQ);
  for (let i = 0; i < daraxtlar.count; i++) {
    const kx = gx + i % DARAXT - DARAXT / 2, kz = gz + Math.floor(i / DARAXT) - DARAXT / 2;
    const t = tasodif(kx, kz), x = (kx + t) * ORALIQ, z = (kz + tasodif(kz, kx)) * ORALIQ, h = balandlik(x, z);
    const band = ochiqJoy && Math.hypot(x - ochiqJoy.x, z - ochiqJoy.z) < 130;
    const s = h > 10 && h < 115 && !band ? .6 + t * .8 : 0;       // suvda va cho'qqida daraxt yo'q
    m.makeScale(s, s, s).setPosition(x, h + 13 * s, z);
    daraxtlar.setMatrixAt(i, m);
    daraxtlar.setColorAt(i, BARG[Math.floor(t * 4)]);
  }
  daraxtlar.instanceMatrix.needsUpdate = daraxtlar.instanceColor.needsUpdate = true;
}
