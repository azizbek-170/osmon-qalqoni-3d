// ───────────── EFFEKTLAR: portlash, uchqun, suv sachrashi, tutun, forsaj olovi ─────────────
// Rasmlar pixelfx'dan (MIT), asboblar/effektlar_pixelfx.mjs bilan chiqarilgan. Tutun — kod bilan.
import * as THREE from 'three';
import { sahna, balandlik } from './dunyo.js';
import { qayta } from './holat.js';

let malumot = {};
const rasm = {};
export async function effektlarniYukla() {
  malumot = await qayta(async () => (await fetch('effektlar/effektlar.json')).json());
  await Promise.all(Object.keys(malumot).map(async nom => {
    const t = rasm[nom] = await qayta(() => new THREE.TextureLoader().loadAsync(`effektlar/${nom}.png`)), m = malumot[nom];
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    t.repeat.set(1 / m.ustun, 1 / m.qator);
  }));
  hovuzYasa();
}
function kadrQoy(t, m, i) { t.offset.set(i % m.ustun / m.ustun, 1 - (Math.floor(i / m.ustun) + 1) / m.qator); }

// ── Bir marta o'ynaydigan effekt (doim kameraga qaragan) ──
// Spraytlar o'chirilmaydi, navbat bilan qayta ishlatiladi: aks holda har uchqunda o'yin bir lahza qotardi
const SONLAR = { uchqun: 12, portlash: 9, yer: 6, suv: 5, mushak: 7 }, HOVUZ = {};
let jonli = [];
function hovuzYasa() {
  for (const nom in SONLAR) {
    HOVUZ[nom] = { i: 0, l: Array.from({ length: SONLAR[nom] }, () => {
      const t = rasm[nom].clone();
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, blending: nom === 'uchqun' || nom === 'mushak' ? THREE.AdditiveBlending : THREE.NormalBlending }));
      s.visible = false; s.center.set(malumot[nom].markaz[0], 1 - malumot[nom].markaz[1]); s.renderOrder = 8;
      sahna.add(s);
      return { s, t, m: malumot[nom], nom, vaqt: 0 };
    }) };
  }
}
export function effekt(nom, p, eni, { bur = 0, kuch = 1.3, kechikish = 0, havo = false } = {}) {
  const h = HOVUZ[nom], e = h.l[h.i++ % h.l.length];
  e.s.material.rotation = bur; e.s.material.color.setScalar(kuch);
  if (nom === 'portlash') e.s.center.y = havo ? .34 : 1 - e.m.markaz[1];       // havoda portlash markazi olov ichida
  e.s.scale.set(eni, eni * e.m.h / e.m.w, 1);
  e.s.position.copy(p);
  e.s.visible = false; e.vaqt = -kechikish;
  if (!jonli.includes(e)) jonli.push(e);
}
// Hamma effektni bir marta ko'rsatib olish: videokarta ularni oldindan tayyorlaydi
export function isit(chiz) {
  const eski = sahna.children.map(o => [o, o.visible, o.frustumCulled]), olovlar = [];
  for (const o of [tutunlar, ...Object.values(HOVUZ).flatMap(h => h.l.map(e => e.s))]) { o.visible = true; o.frustumCulled = false; }
  sahna.traverse(o => { if (o.userData.olov) { olovlar.push([o, o.visible]); o.visible = true; } });
  chiz();
  for (const [o, v, f] of eski) { o.visible = v; o.frustumCulled = f; }
  for (const [o, v] of olovlar) o.visible = v;
}

// ── Motor olovi: soploga mahkamlangan ikki kesishgan tekislik ──
// joylar: [[x, y, z]…], uz — uzunligi. yangila(dt, kuch): 0 — o'chiq, 1 — to'liq forsaj
const olovGeo = {}, olovMat = {};
export function olovYasa(obj, joylar, uz, rang = 'nitro') {
  const g = new THREE.Group(), m = malumot[rang], qismlar = [];
  const mat = olovMat[rang] ??= [0, 1, 2].map(i => {   // uchta tayyor kadr materiali: hamma samolyotga yetadi
    const t = rasm[rang].clone(); kadrQoy(t, m, i * 4);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.8, 1.8, 1.8) });
  });
  const geo = olovGeo[uz] ??= new THREE.PlaneGeometry(uz, uz * m.h / m.w * 1.1).translate(-uz * .34, 0, 0);
  for (const [x, y, z] of joylar) for (const a of [0, Math.PI / 2]) {
    const q = new THREE.Mesh(geo, mat[0]);
    q.rotation.set(0, Math.PI / 2, 0); q.rotateX(a); q.position.set(x, y, z); q.renderOrder = 7;
    g.add(q); qismlar.push(q);
  }
  g.visible = false; g.userData.olov = true;
  obj.add(g);
  let kuch = 0, vaqt = 0;
  return (dt, maqsad) => {
    kuch += (maqsad - kuch) * Math.min(1, dt * 9); vaqt += dt * 18;
    g.visible = kuch > .04;
    if (g.visible) qismlar.forEach((q, i) => { q.material = mat[Math.floor(vaqt + i) % 3]; q.scale.set(kuch * (.9 + Math.random() * .25), .5 + kuch * .5, 1); });
  };
}

// ── Tutun: yumshoq dog'lar ──
const SONI = 620, zarra = Array.from({ length: SONI }, () => ({ umr: 0, boshi: 1 })), geo = new THREE.BufferGeometry();
const joy = new THREE.BufferAttribute(new Float32Array(SONI * 3), 3), rangi = new THREE.BufferAttribute(new Float32Array(SONI * 4), 4), olcham = new THREE.BufferAttribute(new Float32Array(SONI), 1);
geo.setAttribute('position', joy); geo.setAttribute('rang', rangi); geo.setAttribute('olcham', olcham);
const puf = (() => {                                 // bitta tutun to'pi rasmi
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 46) * 17, k = 15 - i / 46 * 7, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, k);
    const o = 215 - (i * 37 % 60); q.addColorStop(0, `rgba(${o},${o},${o},.34)`); q.addColorStop(1, `rgba(${o},${o},${o},0)`);
    g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
})();
const nuqMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { bal: { value: 700 }, puf: { value: puf } },
  vertexShader: 'attribute vec4 rang; attribute float olcham; varying vec4 r; uniform float bal; void main(){ r = rang; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(olcham * bal * projectionMatrix[1][1] * .5 / max(1., -p.z), bal * .3); r.a *= smoothstep(4., 22., -p.z); if (olcham <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
  fragmentShader: `varying vec4 r; uniform sampler2D puf; void main(){ vec4 t = texture2D(puf, gl_PointCoord); float a = t.a * r.a; if (a < .01) discard; gl_FragColor = vec4(r.rgb * t.rgb * 1.3, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const tutunlar = new THREE.Points(geo, nuqMat);
tutunlar.frustumCulled = false; tutunlar.renderOrder = 7;
sahna.add(tutunlar);
let navbat = 0;
const RANG = { oq: [.85, .87, .9, .5], iz: [.95, .97, 1, .2], tutun: [.3, .3, .32, .55], qora: [.045, .045, .05, .7], olov: [3, 1.1, .22, .8], tuzoq: [4, 3.4, 2, 1], chang: [.5, .38, .24, .5] };
export function tutun(tur, p, v = null, katta = 4, umr = 1) {
  const q = zarra[navbat];
  navbat = (navbat + 1) % SONI;
  q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v?.x ?? 0; q.vy = v?.y ?? 0; q.vz = v?.z ?? 0;
  q.katta = katta; q.umr = q.boshi = umr; q.r = RANG[tur]; q.yonar = tur === 'olov' || tur === 'tuzoq';
}
const v3 = new THREE.Vector3();
export function sochil(tur, p, soni, tez, katta, umr) {      // har tomonga sochiladi
  for (let i = 0; i < soni; i++) tutun(tur, p, v3.randomDirection().multiplyScalar(tez * (.4 + Math.random() * .6)), katta * (.6 + Math.random() * .8), umr * (.6 + Math.random() * .7));
}

export function effektlarniYangila(dt, ekranBalandligi, haqiqiy = dt) {       // haqiqiy — sekin kadrda ham o'zgarmaydigan vaqt
  nuqMat.uniforms.bal.value = ekranBalandligi;
  jonli = jonli.filter(e => {
    e.vaqt += e.nom === 'mushak' ? haqiqiy : dt * (e.nom === 'portlash' ? 1.35 : 1.2);
    const i = Math.floor(e.vaqt * e.m.tezlik);
    if (i >= e.m.soni) { e.s.visible = false; return false; }
    if (i >= 0) { e.s.visible = true; kadrQoy(e.t, e.m, i); }
    return true;
  });
  let bor = false;
  for (let i = 0; i < SONI; i++) {
    const q = zarra[i];
    if (q.umr <= 0) { olcham.array[i] = 0; continue; }
    bor = true;
    q.umr -= dt;
    const t = 1 - q.umr / q.boshi, s = Math.exp(-1.6 * dt);
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= s; q.vz *= s; q.vy = q.vy * s + (q.yonar ? -4 : 1.5) * dt;
    joy.array[i * 3] = q.x; joy.array[i * 3 + 1] = q.y; joy.array[i * 3 + 2] = q.z;
    olcham.array[i] = Math.max(0, q.katta * (q.yonar ? 1.1 - t * .5 : .6 + t * 2.2));
    rangi.array[i * 4] = q.r[0]; rangi.array[i * 4 + 1] = q.r[1]; rangi.array[i * 4 + 2] = q.r[2]; rangi.array[i * 4 + 3] = q.r[3] * Math.min(1, t * 12) * Math.max(0, 1 - t) ** 1.2;
  }
  tutunlar.visible = bor;
  if (bor) joy.needsUpdate = rangi.needsUpdate = olcham.needsUpdate = true;
}
export function effektlarniTozala() {
  for (const e of jonli) e.s.visible = false;
  jonli = [];
  for (const q of zarra) q.umr = 0;
}
// Yerga yoki suvga urilgan narsa
export function yergaUrildi(p, eni) {
  const suvmi = balandlik(p.x, p.z) < 0;
  effekt(suvmi ? 'suv' : 'yer', p, eni * (suvmi ? 1.2 : 1), { kuch: 1.1 });
  if (!suvmi) sochil('chang', p, 5, eni * .25, eni * .22, 1.6);
}
