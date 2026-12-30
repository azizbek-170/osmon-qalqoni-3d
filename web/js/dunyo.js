// ───────────── DUNYO: osmon, bulut, yer, suv, daraxtlar, sifat ─────────────
// Yer balandligini videokarta hisoblaydi, shuning uchun uchganda o'yin qotmaydi.
import * as THREE from 'three';
import { daraxtShakli } from './modellar.js';

const $ = id => document.getElementById(id);

// Yer balandligi: bir nechta to'lqin yig'indisi. 0 dan past joy — suv. Shader ichida xuddi shu formula bor (GLSL_YER).
const xomYer = (x, z) =>
  45 + 70 * Math.sin(x * .0011 + 1) * Math.cos(z * .0013) + 45 * Math.sin(x * .0031 + z * .0023) + 14 * Math.sin(x * .011) * Math.cos(z * .009) + 5 * Math.sin(x * .034 + z * .012) * Math.sin(z * .029 - x * .008);
const GLSL_YER = `uniform vec4 tekis;
  float xom(vec2 p){ return 45. + 70. * sin(p.x * .0011 + 1.) * cos(p.y * .0013) + 45. * sin(p.x * .0031 + p.y * .0023) + 14. * sin(p.x * .011) * cos(p.y * .009) + 5. * sin(p.x * .034 + p.y * .012) * sin(p.y * .029 - p.x * .008); }
  float yer(vec2 p){ if (tekis.z <= 0.) return xom(p); return mix(tekis.w, xom(p), smoothstep(tekis.z, tekis.z * 2.3, distance(p, tekis.xy))); }`;
const tekis = { value: new THREE.Vector4() };        // baza atrofi tekislanadi: x, z, radius (0 — yo'q), balandlik
export function balandlik(x, z) {
  const t = tekis.value, h = xomYer(x, z);
  if (!t.z) return h;
  const k = Math.max(0, Math.min(1, (Math.hypot(x - t.x, z - t.y) - t.z) / (t.z * 1.3)));
  return t.w + (h - t.w) * k * k * (3 - 2 * k);
}
export const yer = (x, z) => Math.max(balandlik(x, z), 0);

export const render = new THREE.WebGLRenderer({ canvas: $('sahna'), antialias: false, powerPreference: 'high-performance' });
render.toneMapping = THREE.ACESFilmicToneMapping;    // faqat past sifatda: qolganida rangni uslub.js ishlaydi
render.toneMappingExposure = 1.05;
export const sahna = new THREE.Scene();
export const kamera = new THREE.PerspectiveCamera(65, 1, 1.5, 4200);
sahna.fog = new THREE.Fog('#ffffff', 700, 2900);
const osmonNuri = new THREE.HemisphereLight('#ffffff', '#6a6058', 1), quyosh = new THREE.DirectionalLight('#ffffff', 3);
sahna.add(osmonNuri, quyosh);

// ── Shovqin rasmi: yer dog'lari, suv to'lqini va bulut uchun bitta rasm yetadi ──
const N = 256, shovqin = (() => {
  const d = new Uint8Array(N * N * 4), qatlam = [], tas = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let k = 0; k < 4; k++) {
    const f = Array(N * N).fill(0);
    let jami = 0;
    for (let o = 0, n = k === 3 ? 16 : 4, a = 1; n <= 128; o++, n *= 2, a *= .55) {
      jami += a;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a1 = s(u - i), b1 = s(v - j);
        const q = (p, r) => tas((p % n) + (r % n) * n + o * 7919 + k * 104729 + 1);
        f[y * N + x] += a * (q(i, j) * (1 - a1) * (1 - b1) + q(i + 1, j) * a1 * (1 - b1) + q(i, j + 1) * (1 - a1) * b1 + q(i + 1, j + 1) * a1 * b1);
      }
    }
    qatlam.push(f.map(v => v / jami));
  }
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = Math.max(0, Math.min(255, ((qatlam[k][i] - .5) * 1.7 + .5) * 255));
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
})();

// ── Hamma shader uchun umumiy qiymatlar ──
const U = {
  tekis, shov: { value: shovqin }, vaqt: { value: 0 }, ufq: { value: new THREE.Color() }, zenit: { value: new THREE.Color() }, nur: { value: new THREE.Color() },
  quyosh: { value: new THREE.Vector3(0, 1, 0) }, tuman: { value: new THREE.Vector2(700, 2900) }, kuch: { value: 1 }, yulduz: { value: 0 },
};
const OXIRI = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
const TUMAN = 'c = mix(c, ufq, smoothstep(tuman.x, tuman.y, masofa));';

const osmonMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: U,
  vertexShader: 'varying vec3 y; void main(){ y = position; gl_Position = (projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.)).xyww; }',
  fragmentShader: `varying vec3 y; uniform vec3 ufq, zenit, nur, quyosh; uniform float yulduz, vaqt; uniform sampler2D shov;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec3 d = normalize(y); float b = max(d.y, 0.), q = max(dot(d, quyosh), 0.);
      vec3 c = mix(ufq, zenit, pow(b, .6));
      c += nur * (pow(q, 5.) * .16 + pow(q, 60.) * .45) * (1. - yulduz * .5);
      if (d.y > .015) {                              // baland patsimon bulutlar
        vec2 p = d.xz / (d.y + .1); float k = texture2D(shov, p * .05 + vaqt * .0004).r * .65 + texture2D(shov, p * .16).g * .35;
        c = mix(c, mix(ufq, nur, .6) * (1.1 - yulduz * .6), smoothstep(.52, .8, k) * .55 * smoothstep(.015, .25, d.y));
        if (yulduz > .5) { vec2 g = vec2(atan(d.x, d.z) * 70., d.y * 110.); float s = h(floor(g)); c += step(.985, s) * smoothstep(.4, .05, length(fract(g) - .5)) * (.4 + s * .6) * (1. - smoothstep(.45, .6, k)); }
      }
      c += nur * smoothstep(.9992, .9996, q) * (14. - yulduz * 12.);
      gl_FragColor = vec4(c, 1.);
      ${OXIRI}
    }`,
});
const osmon = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), osmonMat);
osmon.frustumCulled = false; osmon.renderOrder = 5;  // oxirida: faqat ochiq qolgan joyi chiziladi
sahna.add(osmon);

// ── Yer bo'laklari ──
const BOLAK = 480, RANGLAR = { value: Array.from({ length: 5 }, () => new THREE.Color()) };
function bolakShakli(n) {                            // chetiga "etak" qo'shilgan: turli aniqlikdagi bo'laklar orasida tirqish ko'rinmaydi
  const p = [], ix = [], q = n + 3;
  for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
    const chet = i === 0 || j === 0 || i === q - 1 || j === q - 1, k = v => (Math.max(0, Math.min(n, v - 1)) / n - .5) * BOLAK;
    p.push(k(i), chet ? -14 : 0, k(j));
    if (i < q - 1 && j < q - 1) { const a = j * q + i; ix.push(a, a + q, a + 1, a + 1, a + q, a + q + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 60, 0), BOLAK * .8);
  return g;
}
const SHAKL = [24, 12, 6].map(bolakShakli);
const yerMat = new THREE.ShaderMaterial({
  uniforms: { ...U, rang: RANGLAR },
  vertexShader: `${GLSL_YER}
    varying vec3 w, n; varying float masofa;
    void main(){
      w = (modelMatrix * vec4(position, 1.)).xyz; float e = 5., h = yer(w.xz);
      n = vec3(h - yer(w.xz + vec2(e, 0.)), e, h - yer(w.xz + vec2(0., e)));
      w.y = h + position.y; vec4 p = viewMatrix * vec4(w, 1.); masofa = -p.z; w.y = h;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `uniform vec3 rang[5], ufq, zenit, nur, quyosh; uniform vec2 tuman; uniform sampler2D shov; uniform float vaqt, kuch;
    varying vec3 w, n; varying float masofa;
    void main(){
      vec4 a = texture2D(shov, w.xz / 170.), b = texture2D(shov, w.xz / 1500.); float mayda = texture2D(shov, w.xz / 34.).a, q = (a.r - .5) * 30. + (b.g - .5) * 50.;
      vec3 m = normalize(n); m.xz += (a.gb - .5) * .22; m = normalize(m);
      float h = w.y + q, tik = 1. - normalize(n).y;
      vec3 c = mix(rang[0], rang[1], smoothstep(5., 13., w.y + (a.r - .5) * 14.));
      c = mix(c, rang[2], smoothstep(48., 72., h) * .85);
      c = mix(c, rang[1] * 1.25 + .02, smoothstep(.55, .75, b.b) * .5 * smoothstep(13., 20., w.y));
      c = mix(c, rang[3], max(smoothstep(104., 122., h), smoothstep(.035, .075, tik + (a.g - .5) * .04) * .8));
      c = mix(c, rang[4], smoothstep(132., 146., h));
      c *= .72 + mayda * .56;
      c = mix(c, c * vec3(.55, .6, .65), smoothstep(2.5, .3, w.y));                                      // qirg'oqdagi ho'l qum
      float bulut = smoothstep(.35, .62, texture2D(shov, w.xz / 5200. + vaqt * .0011).b);                // bulut soyasi
      c *= nur * max(dot(m, quyosh), 0.) * .95 * kuch * (.42 + .58 * bulut) + mix(ufq, zenit, .35) * (.5 + .25 * m.y) * kuch * .75;
      ${TUMAN}
      gl_FragColor = vec4(c, 1.);
      ${OXIRI}
    }`,
});
const suvMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: 'varying vec3 w; varying float masofa; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; p = viewMatrix * p; masofa = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 ufq, zenit, nur, quyosh; uniform vec2 tuman; uniform sampler2D shov; uniform float vaqt, kuch; varying vec3 w; varying float masofa;
    void main(){
      vec2 t = texture2D(shov, w.xz / 95. + vaqt * vec2(.011, .006)).rg + texture2D(shov, w.xz / 41. - vaqt * vec2(.008, .013)).gb - 1.;
      vec3 k = normalize(cameraPosition - w), n = normalize(vec3(t.x * .22, 1., t.y * .22)), r = reflect(-k, n);
      float f = .04 + .96 * pow(1. - max(dot(k, n), 0.), 4.);
      vec3 c = mix(mix(zenit, vec3(.01, .16, .2), .6) * .55 * kuch, mix(ufq, zenit, pow(max(r.y, 0.), .6)), f);
      c += nur * pow(max(dot(r, quyosh), 0.), 180.) * 2.4 * kuch;
      ${TUMAN}
      gl_FragColor = vec4(c, 1.);
      ${OXIRI}
    }`,
});

// ── Daraxtlar ──
const uzoqDaraxt = (() => {                          // uzoqdagi daraxt: juda oddiy ikki qavatli konus
  const a = new THREE.ConeGeometry(2.3, 5, 5, 1, true).translate(0, 3.4, 0).toNonIndexed(), n = a.attributes.position.count, c = [];
  for (let i = 0; i < n; i++) { const k = .55 + a.attributes.position.getY(i) * .08; c.push(k, k, k); }
  a.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  a.deleteAttribute('uv');
  return a;
})();
const UZOQ_RANG = { daraxt: '#33511d', archa: '#1d3a26', kaktus: '#3f5a30', qoya: '#6d4a35' };
const daraxtMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const KATTA = { daraxt: 2.9, archa: 2.9, kaktus: 1.7, qoya: 3.4 };
const tasodif = (x, z, k = 0) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5; return s - Math.floor(s); };

// ── Sifat: 0 — yuqori, 1 — o'rta, 2 — past (eski videokartalar uchun) ──
export const hud = $('hud'), hudOlcham = { w: 1, h: 1, k: 1 };
const OLCHAM = [1, .75, .62], KORISH = [4200, 3300, 2500], RADIUS = [8, 6, 5], DARAXT = [5, 4, 3], SONI = [64, 48, 34];
export let sifat = 2;
let ozgardi = () => {};
export const olchamOzgarsa = f => { ozgardi = f; olcham(); };
export function olcham() {
  let k = Math.min(devicePixelRatio, 1.5) * OLCHAM[sifat];
  if (sifat === 2) k = Math.min(k, Math.sqrt(330000 / (innerWidth * innerHeight)));          // katta ekranda ham tez ishlasin
  render.setSize(Math.max(2, Math.round(innerWidth * k)), Math.max(2, Math.round(innerHeight * k)), false);
  hudOlcham.k = sifat === 2 ? Math.min(1, 1100 / innerWidth) : 1; hudOlcham.w = innerWidth; hudOlcham.h = innerHeight;
  hud.width = Math.round(innerWidth * hudOlcham.k); hud.height = Math.round(innerHeight * hudOlcham.k);
  ozgardi(sifat);
}
addEventListener('resize', olcham);
const pmrem = new THREE.PMREMGenerator(render), osmonSahna = new THREE.Scene();
osmonSahna.add(new THREE.Mesh(osmon.geometry, osmonMat));
let aks = null, bosqich = null;
export function sifatQoy(d) {
  sifat = d;
  kamera.far = KORISH[d] + 300;
  U.tuman.value.set(KORISH[d] * .28, KORISH[d]); sahna.fog.near = KORISH[d] * .28; sahna.fog.far = KORISH[d];
  for (const y of yerlar) y.ochir();
  yerlar.length = 0;
  olcham();
  bulutlar.count = [220, 150, 70][d];
  if (bosqich) osmonniSozla(bosqich);
  sahna.traverse(o => o.userData.sifatlash?.(d));
}
export function osmonniSozla(b) {
  bosqich = b;
  U.ufq.value.set(b.osmon); U.zenit.value.set(b.zenit); U.nur.value.set(b.nur); U.quyosh.value.set(...b.quyosh).normalize(); U.kuch.value = b.yorug * 1.5; U.yulduz.value = b.yulduz ?? 0;
  b.yer.forEach((r, i) => RANGLAR.value[i].set(r));
  sahna.fog.color.set(b.osmon);
  bulutMat.uniforms.kop.value = b.bulut;
  osmonNuri.color.set(b.osmon); osmonNuri.groundColor.set(b.yer[1]); osmonNuri.intensity = (sifat < 2 ? .9 : 1.7) * (.35 + .65 * b.yorug);
  quyosh.color.set(b.nur); quyosh.intensity = 3.6 * b.yorug; quyosh.position.copy(U.quyosh.value);
  aks?.dispose(); aks = null; sahna.environment = null;
  if (sifat < 2) { aks = pmrem.fromScene(osmonSahna, .02); sahna.environment = aks.texture; sahna.environmentIntensity = .9; }
  for (const y of yerlar) y.yangila = true;
}
export function ochiqJoyQoy(p) {                     // baza turgan joy tekis bo'lsin, daraxt o'smasin
  if (p) tekis.value.set(p.x, p.z, 128, p.y); else tekis.value.set(0, 0, 0, 0);
  for (const y of yerlar) y.yangila = true;
}

// Uchuvchi atrofidagi bo'laklar halqasimon qayta ishlatiladi: dunyo cheksiz
const yerlar = [];
function yerYasa() {
  const R = RADIUS[sifat], E = 2 * R + 1, D = DARAXT[sifat], DE = 2 * D + 1, guruh = new THREE.Group(), bolaklar = [], ormon = [];
  for (let i = 0; i < E * E; i++) { const m = new THREE.Mesh(SHAKL[2], yerMat); m.matrixAutoUpdate = false; bolaklar.push({ m, x: NaN, z: NaN }); guruh.add(m); }
  for (let i = 0; i < DE * DE; i++) {
    const m = new THREE.InstancedMesh(uzoqDaraxt, daraxtMat, SONI[sifat]);
    m.setColorAt(0, new THREE.Color()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 60, 0), BOLAK * .82); m.matrixAutoUpdate = false; m.count = 0;
    ormon.push({ m, x: NaN, z: NaN, tur: 'daraxt' }); guruh.add(m);
  }
  const suv = new THREE.Mesh(new THREE.PlaneGeometry(KORISH[sifat] * 2.4, KORISH[sifat] * 2.4, 8, 8).rotateX(-Math.PI / 2), suvMat);
  suv.renderOrder = 1;
  guruh.add(suv);
  sahna.add(guruh);
  return { guruh, bolaklar, ormon, suv, R, E, D, DE, yangila: true, ochir() { sahna.remove(guruh); ormon.forEach(o => o.m.dispose()); suv.geometry.dispose(); } };
}
const qoldiq = (a, n) => ((a % n) + n) % n, M4 = new THREE.Matrix4(), RNG = new THREE.Color();
function daraxtEk(o) {                               // bitta bo'lakka daraxt ekadi
  const { x: cx, z: cz, m } = o, tur = bosqich.daraxt, h0 = balandlik(cx * BOLAK, cz * BOLAK);
  o.tur = tur[h0 + (tasodif(cx, cz) - .5) * 60 > 62 ? 1 : 0];
  const siyrak = o.tur === 'kaktus' || o.tur === 'qoya' ? .45 : 1;
  let n = 0;
  for (let i = 0; i < SONI[sifat]; i++) {
    const tx = tasodif(cx, cz, i * 3 + 1), tz = tasodif(cx, cz, i * 3 + 2), t = tasodif(cx, cz, i * 3 + 3), x = (cx - .5 + tx) * BOLAK, z = (cz - .5 + tz) * BOLAK, h = balandlik(x, z);
    if (t > siyrak || h < 11 || h > 118 || (tekis.value.z && Math.hypot(x - tekis.value.x, z - tekis.value.y) < 150)) continue;
    const s = KATTA[o.tur] * (.65 + tasodif(cx, cz, i + 500) * .75), a = t * 40;
    M4.makeRotationY(a).scale({ x: s, y: s, z: s }).setPosition(x - cx * BOLAK, h - .5, z - cz * BOLAK);
    m.setMatrixAt(n, M4); o.och ??= []; o.och[n] = .75 + t * .5; n++;
  }
  m.count = n; m.visible = n > 0;
  m.instanceMatrix.needsUpdate = true;
  m.matrix.makeTranslation(cx * BOLAK, 0, cz * BOLAK); m.matrixWorldNeedsUpdate = true;
  o.yaqin = null;
}
function daraxtShakl(o, yaqin) {                     // yaqindagisi — Blender modeli, uzoqdagisi — konus
  if (o.yaqin === yaqin) return;
  o.yaqin = yaqin;
  o.m.geometry = yaqin ? daraxtShakli(o.tur, sifat) : uzoqDaraxt;
  for (let i = 0; i < o.m.count; i++) { RNG.set(yaqin ? '#ffffff' : UZOQ_RANG[o.tur]).multiplyScalar(yaqin ? 1.5 * o.och[i] : 1.9 * o.och[i]); o.m.setColorAt(i, RNG); }
  o.m.instanceColor.needsUpdate = true;
}
// i — uchuvchi raqami, p — kamera turgan joy
export function yerniYangila(p, i = 0) {
  const y = yerlar[i] ??= yerYasa(), cx = Math.round(p.x / BOLAK), cz = Math.round(p.z / BOLAK);
  yerlar.forEach(b => { b.guruh.visible = b === y; });
  y.suv.position.set(cx * BOLAK, 0, cz * BOLAK);
  if (cx === y.cx && cz === y.cz && !y.yangila && !y.qoldi) return;
  const hammasi = y.yangila;
  if (cx !== y.cx || cz !== y.cz || hammasi) {
    for (let j = -y.R; j <= y.R; j++) for (let k = -y.R; k <= y.R; k++) {
      const x = cx + k, z = cz + j, b = y.bolaklar[qoldiq(z, y.E) * y.E + qoldiq(x, y.E)], u = Math.max(Math.abs(j), Math.abs(k));
      if (b.x !== x || b.z !== z) { b.x = x; b.z = z; b.m.matrix.makeTranslation(x * BOLAK, 0, z * BOLAK); b.m.matrixWorldNeedsUpdate = true; }
      b.m.geometry = SHAKL[u < 2 ? 0 : u < 4 ? 1 : 2];
      b.m.visible = Math.hypot(j, k) < y.R + .8;
    }
  }
  y.cx = cx; y.cz = cz; y.yangila = false; y.qoldi = false;
  let navbat = hammasi ? 1e9 : 2;                    // bitta kadrda ko'pi bilan 2 bo'lak: qotmasin
  for (let j = -y.D; j <= y.D; j++) for (let k = -y.D; k <= y.D; k++) {
    const x = cx + k, z = cz + j, o = y.ormon[qoldiq(z, y.DE) * y.DE + qoldiq(x, y.DE)];
    if (o.x !== x || o.z !== z || hammasi) {
      if (navbat-- <= 0) { y.qoldi = true; o.m.visible = false; o.x = NaN; continue; }
      o.x = x; o.z = z; daraxtEk(o);
    }
    if (o.m.count) daraxtShakl(o, Math.max(Math.abs(j), Math.abs(k)) < 2);
  }
}

// ── To'p-to'p bulutlar: ichidan uchib o'tsa bo'ladi. Joyini videokarta hisoblaydi ──
const L = 5200, bulutMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...U, kop: { value: 1 } },
  vertexShader: `attribute vec4 joy; attribute float tas; uniform float vaqt, kop; varying vec2 u; varying float k, masofa, t;
    void main(){
      vec3 c = joy.xyz; c.x += vaqt * 5.; c.xz = mod(c.xz - cameraPosition.xz + ${L / 2}., ${L}.) - ${L / 2}. + cameraPosition.xz;
      vec4 p = viewMatrix * vec4(c, 1.); masofa = -p.z; u = uv; t = tas;
      k = smoothstep(40., 260., masofa) * smoothstep(${L / 2}., ${L / 2 - 700}., distance(c.xz, cameraPosition.xz)) * step(fract(tas * 7.31), kop);
      p.xy += position.xy * joy.w; gl_Position = k > .01 ? projectionMatrix * p : vec4(2., 2., 2., 1.);
    }`,
  fragmentShader: `uniform sampler2D shov; uniform vec3 ufq, zenit, nur; uniform vec2 tuman; uniform float kuch; varying vec2 u; varying float k, masofa, t;
    void main(){
      vec2 p = u - .5; float d = length(p * vec2(1., 1.35)) * 2., s = texture2D(shov, u * .33 + t * 9.).r;
      float a = smoothstep(1., .25, d + (s - .5) * 1.1) * smoothstep(1., .72, d) * .62 * k; if (a < .01) discard;
      vec3 c = mix(mix(ufq, zenit, .35) * .8, nur * 1.05, smoothstep(.2, .8, u.y + (s - .5) * .6)) * min(1.15, kuch * .75);
      c = mix(c, ufq, smoothstep(tuman.x, tuman.y, masofa) * .85);
      gl_FragColor = vec4(c, a);
      ${OXIRI}
    }`,
});
const bulutGeo = new THREE.InstancedBufferGeometry(), kv = new THREE.PlaneGeometry(1, 1);
bulutGeo.index = kv.index; bulutGeo.attributes = { ...kv.attributes };
{
  const joy = [], tas = [];
  for (let i = 0; i < 44; i++) {
    const x = tasodif(i, 1) * L, z = tasodif(i, 2) * L, h = 430 + tasodif(i, 3) * 420, t = tasodif(i, 4);
    for (let j = 0; j < 5; j++) { joy.push(x + (tasodif(i, j, 5) - .5) * 260, h + (tasodif(i, j, 6) - .5) * 45, z + (tasodif(i, j, 7) - .5) * 260, 190 + tasodif(i, j, 8) * 170); tas.push(t); }
  }
  bulutGeo.setAttribute('joy', new THREE.InstancedBufferAttribute(new Float32Array(joy), 4));
  bulutGeo.setAttribute('tas', new THREE.InstancedBufferAttribute(new Float32Array(tas), 1));
}
const bulutMesh = new THREE.Mesh(bulutGeo, bulutMat);
bulutMesh.frustumCulled = false; bulutMesh.renderOrder = 6;
sahna.add(bulutMesh);
const bulutlar = { set count(n) { bulutGeo.instanceCount = n; } };
export const dunyoVaqti = dt => { U.vaqt.value += dt; };

// Yumshoq qora dog' — past uchgan samolyot va tank tagidagi soya
const dogGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dogMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { kuch: { value: .5 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 u; uniform float kuch; void main(){ gl_FragColor = vec4(0., 0., 0., smoothstep(1., .35, length(u)) * kuch); }',
});
export function soyaYasa(eni, boyi) {
  const m = new THREE.Mesh(dogGeo, dogMat);
  m.scale.set(eni, 1, boyi); m.renderOrder = 2;
  sahna.add(m);
  return m;
}
const TIK = new THREE.Vector3(0, 1, 0), norm = new THREE.Vector3(), qb = new THREE.Quaternion();
export function soyaQoy(m, p, yaw) {
  const q = U.quyosh.value, k = Math.min(3, (p.y - yer(p.x, p.z)) / Math.max(.2, q.y)), b = p.y - yer(p.x, p.z), x = p.x - q.x * k, z = p.z - q.z * k, h = yer(x, z);
  m.visible = b < 160;
  if (!m.visible) return;
  norm.set(h - yer(x + 4, z), 4, h - yer(x, z + 4)).normalize();
  m.position.set(x, h + 1, z);
  m.quaternion.setFromUnitVectors(TIK, norm).multiply(qb.setFromAxisAngle(TIK, yaw));
}
