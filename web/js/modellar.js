// ───────────── MODELLAR: Blender'da yasalgan .glb fayllarni o'qiydi ─────────────
// Fayllarni qayta yasash: asboblar/modellar_blender.py
import * as THREE from 'three';
import { qayta } from './holat.js';

const TUR = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SON = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
async function glb(nom) {                            // → { bo'lak nomi: [{ geo, mat }] }
  const b = await qayta(async () => {
    const javob = await fetch(`modellar/${nom}.glb`);
    if (!javob.ok) throw new Error(`modellar/${nom}.glb topilmadi`);
    return javob.arrayBuffer();
  }), d = new DataView(b), uz = d.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, uz))), bosh = 28 + uz;
  const oqi = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = SON[a.type], T = TUR[a.componentType];
    const joy = bosh + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), qadam = v.byteStride ?? k * T.BYTES_PER_ELEMENT;
    const xom = b.slice(joy, joy + qadam * a.count);
    if (qadam === k * T.BYTES_PER_ELEMENT) return new THREE.BufferAttribute(new T(xom, 0, a.count * k), k, !!a.normalized);
    const c = new T(a.count * k), s = qadam / T.BYTES_PER_ELEMENT, x = new T(xom);
    for (let e = 0; e < a.count; e++) for (let m = 0; m < k; m++) c[e * k + m] = x[e * s + m];
    return new THREE.BufferAttribute(c, k, !!a.normalized);
  };
  return Object.fromEntries(j.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, j.meshes[n.mesh].primitives.map(p => {
    const geo = new THREE.BufferGeometry(), at = p.attributes;
    geo.setAttribute('position', oqi(at.POSITION)); geo.setAttribute('normal', oqi(at.NORMAL));
    if (at.COLOR_0 !== undefined) geo.setAttribute('color', oqi(at.COLOR_0));
    if (p.indices !== undefined) geo.setIndex(oqi(p.indices));
    return { geo, mat: j.materials[p.material] };
  })]));
}

// Bo'laklarni bitta shaklga yig'adi: ranglar nuqtalarda, xos = (yaltirash, o'zi yonish). Shunda har model bitta buyruqda chiziladi.
const YALTIROQ = { oyna: 1, xrom: .9, oq: .45, yashil: .45, dushman: .35, dushman2: .3, qizil: .4, xaki: .12, xaki2: .12, zirh: .3, zirh2: .3 }, YONIQ = { olov: 3.5, chiroq: 2.2 };
function yigma(bolaklar, almash = {}, surish = null) {
  const p = [], n = [], c = [], x = [], ix = [], R = new THREE.Color();
  for (const { geo, mat } of bolaklar) {
    const a = geo.attributes, bosh = p.length / 3, r = mat.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1];
    R.setRGB(r[0], r[1], r[2]);
    if (almash[mat.name]) R.set(almash[mat.name]);
    for (let i = 0; i < a.position.count; i++) {
      const ao = a.color && !YONIQ[mat.name] ? .3 + .7 * a.color.getX(i) : 1;
      p.push(a.position.getX(i) - (surish?.x ?? 0), a.position.getY(i) - (surish?.y ?? 0), a.position.getZ(i) - (surish?.z ?? 0)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      c.push(R.r * ao, R.g * ao, R.b * ao); x.push(YALTIROQ[mat.name] ?? .05, YONIQ[mat.name] ?? 0);
    }
    for (let i = 0; i < geo.index.count; i++) ix.push(bosh + geo.index.getX(i));
  }
  const g = new THREE.BufferGeometry();
  for (const [nom, m, k] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['xos', x, 2]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(m, k));
  g.setIndex(ix);
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

const NOMLAR = ['burgut', 'yirtqich', 'bombachi', 'tank', 'kema', 'baza', 'raketa', 'bomba', 'quti_jon', 'quti_raketa', 'shar'], DARAXTLAR = ['daraxt', 'archa', 'kaktus', 'qoya'];
const model = {}, daraxt = {};                       // model[nom] = [to'liq, yengil], har biri { hammasi, bolak: { nom: { geo, markaz } } }
const tayyorla = (m, almash) => ({
  hammasi: yigma(Object.values(m).flat(), almash),
  bolak: Object.fromEntries(Object.entries(m).map(([nom, b]) => {
    const markaz = new THREE.Box3().setFromBufferAttribute(yigma(b, almash).attributes.position).getCenter(new THREE.Vector3());
    return [nom, { geo: yigma(b, almash, markaz), xom: yigma(b, almash), markaz }];
  })),
});
export async function modellarniYukla() {
  await Promise.all([
    ...NOMLAR.map(async nom => {
      const [a, b] = await Promise.all([glb(nom), glb(`${nom}_past`)]);
      model[nom] = [tayyorla(a), tayyorla(b)];
      if (nom === 'burgut') model.burgut2 = [a, b].map(m => tayyorla(m, { yashil: '#c4480f', oq: '#d8c9a4' }));       // 2-uchuvchi
    }),
    ...DARAXTLAR.map(async nom => { daraxt[nom] = (await Promise.all([glb(nom), glb(`${nom}_past`)])).map(m => yigma(Object.values(m).flat())); }),
  ]);
}
export const daraxtShakli = (nom, sifat) => daraxt[nom][sifat ? 1 : 0];

// Bitta material hamma modelga yetadi
function xosQosh(mat, tur) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 xos; varying vec2 vXos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvXos = xos;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vXos;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vXos.y;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.7, .08, vXos.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vXos.x * .6;')
      .replace('#include <specularmap_fragment>', 'float specularStrength = vXos.x;');
  };
  mat.customProgramCacheKey = () => `xos-${tur}`;
  return mat;
}
const TOLIQ = xosQosh(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'toliq');
const YENGIL = xosQosh(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: '#9a9a9a', side: THREE.DoubleSide }), 'yengil');
let hozirgi = 2;
export const sifatniAyt = d => { hozirgi = d; };
function jism(shakl) {                               // shakl(0 yoki 1) — to'liq yoki yengil geometriya
  const m = new THREE.Mesh();
  m.userData.sifatlash = d => { hozirgi = d; m.geometry = shakl(d === 2 ? 1 : 0); m.material = d === 2 ? YENGIL : TOLIQ; };
  m.userData.sifatlash(hozirgi);
  return m;
}
export const modelYasa = nom => jism(k => model[nom][k].hammasi);
export const bolakYasa = (nom, b, markazli = true) => jism(k => model[nom][k].bolak[b][markazli ? 'geo' : 'xom']);
export function bolaklari(nom) {                     // fizika uchun: har bo'lakning nomi, markazi va yarim o'lchami
  return Object.entries(model[nom][1].bolak).map(([b, { geo, markaz }]) => {
    const q = geo.boundingBox;
    return { b, markaz, yarim: { x: Math.max(.25, (q.max.x - q.min.x) / 2), y: Math.max(.25, (q.max.y - q.min.y) / 2), z: Math.max(.25, (q.max.z - q.min.z) / 2) } };
  });
}
export function tank() {                             // minorasi alohida buriladi
  const g = new THREE.Group(), minora = bolakYasa('tank', 'minora', false);
  g.add(bolakYasa('tank', 'korpus', false), minora);
  g.userData.minora = minora;
  return g;
}
const parrakGeo = new THREE.CircleGeometry(4.4, 18), parrakMat = new THREE.MeshBasicMaterial({ color: '#20242a', transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false });
export function bombachi() {
  const g = new THREE.Group();
  g.add(modelYasa('bombachi'));
  for (const [x, y] of [[-14, 1.25], [-7.2, .9], [7.2, .9], [14, 1.25]]) { const m = new THREE.Mesh(parrakGeo, parrakMat); m.position.set(x, y, -10); g.add(m); }
  return g;
}
const ICH = new THREE.TorusGeometry(40, 2.2, 6, 40), TASH = new THREE.TorusGeometry(44.5, 1.6, 5, 40), tashMat = new THREE.MeshLambertMaterial({ color: '#39424c' });
export function halqa() {
  const g = new THREE.Group(), m = new THREE.Mesh(ICH, new THREE.MeshBasicMaterial({ color: '#ffd23e', fog: true }));
  g.add(m, new THREE.Mesh(TASH, tashMat));
  g.userData.nur = m.material;
  return g;
}
