// ───────────── KAMERA: parvoz, kabina va kino kadrlari ─────────────
// Kino kadrlari (menyu, kirish, g'alaba) musiqa zarbida almashadi.
import * as THREE from 'three';
import { H, V, rnd } from './holat.js';
import { kamera, yer } from './dunyo.js';
import { zarb } from './ovoz.js';

const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), qarash = V(), NOL = V();
function yakunla(nisbat, fov, surish = 0) {
  kamera.aspect = nisbat; kamera.fov = nisbat < 1 ? fov * 1.2 : fov;
  if (surish) kamera.setViewOffset(1000 * nisbat, 1000, -1000 * nisbat * surish, 0, 1000 * nisbat, 1000); else kamera.clearViewOffset();
  kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
}
const yergaTegma = b => { kamera.position.y = Math.max(kamera.position.y, yer(kamera.position.x, kamera.position.z) + b); };

export function uchuvchiKamerasi(men, dt, nisbat) {
  const o = men.obj, kabina = H.kabina && men.tirik;
  for (const m of H.oyinchilar) m.obj.visible = m.tirik && !(kabina && m === men);
  if (kabina) {
    kamera.position.copy(o.position).add(V(0, 2, -4).applyQuaternion(o.quaternion));
    kamera.quaternion.copy(o.quaternion);
  } else {
    men.kam.slerp(Q.setFromEuler(E.set(men.pitch * .8, men.yaw, men.roll * .25)), Math.min(1, dt * 6));
    kamera.quaternion.copy(men.kam);
    kamera.position.copy(o.position).add(V(0, 9, 34).applyQuaternion(men.kam));
    yergaTegma(4);
  }
  const k = men.silkinish * 2.5;
  kamera.position.add(V(rnd(-k, k), rnd(-k, k), rnd(-k, k)));
  men.silkinish = Math.max(0, men.silkinish - dt * 1.8);
  men.fov = (men.fov ?? 65) + (65 + Math.max(0, men.tezlik - 120) * .11 - (men.fov ?? 65)) * Math.min(1, dt * 3);      // forsajda ko'rish kengayadi
  yakunla(nisbat, men.fov);
}

// Har kadr: t (0…1) vaqtida kamera samolyotdan qayerda turadi va qayerga qaraydi (samolyot o'qlarida, metr)
const KADRLAR = [
  t => [V(-20 + t * 5, 3 + t * 2, -16), NOL, 48],
  t => [V(13, 5 - t * 2, 20 - t * 7), V(0, 0, -12), 55],
  t => [V(6 - t * 10, -4, -34 + t * 9), NOL, 42],
  t => [V(Math.sin(1 + t * 1.3) * 30, 9, Math.cos(1 + t * 1.3) * 30), NOL, 50],
  t => [V(-9, 14 + t * 5, 25), V(0, -2, -20), 60],
];
let kadr = 0, oxirgi = -1, boshi = 0, kadrVaqti = 0;
export function kinoBoshla() { oxirgi = -1; kadr = -1; }
function almash(nechaZarb) {                         // har "nechaZarb" zarbda yangi kadr
  const z = Math.floor(zarb() / nechaZarb);
  if (z !== oxirgi) { oxirgi = z; kadr++; boshi = kadrVaqti; }
  return Math.min(1, (kadrVaqti - boshi) / (nechaZarb * .476));
}
function samolyotKadri(m, [joy, ga, fov], nisbat, surish) {
  Q.setFromEuler(E.set(0, m.yaw, 0));
  const p = m.obj.position;
  kamera.position.copy(joy).applyQuaternion(Q).add(p);
  yergaTegma(5);
  kamera.up.set(0, 1, 0);
  kamera.lookAt(qarash.copy(ga).applyQuaternion(Q).add(p));
  yakunla(nisbat, fov, surish);
}
export function menyuKamerasi(dt, nisbat) {
  kadrVaqti += dt;
  const t = almash(8);
  for (const m of H.oyinchilar) m.obj.visible = true;
  samolyotKadri(H.oyinchilar[0], KADRLAR[kadr % KADRLAR.length](t), nisbat, nisbat > 1.25 ? .2 : 0);
}
// Kirish: avval dushman (yoki halqa), keyin samolyot. t — boshlanganidan beri o'tgan soniya, jami — uzunligi
export function kirishKamerasi(t, jami, nisbat) {
  for (const m of H.oyinchilar) m.obj.visible = true;
  const n = H.nishonlar[0], u = t / jami;
  if (u < .5 && n) {
    const k = { kema: 230, halqa: 130, bombachi: 62, tank: 42 }[n.tur] ?? 34, a = .7 + u * .7, p = n.obj.position;
    kamera.position.set(p.x + Math.sin(a) * k, p.y + k * (n.tur === 'kema' ? -.08 : .22), p.z + Math.cos(a) * k);
    yergaTegma(5);
    kamera.up.set(0, 1, 0); kamera.lookAt(p);
    yakunla(nisbat, 50);
  } else samolyotKadri(H.oyinchilar[0], KADRLAR[2]((u - .5) * 2), nisbat, 0);
}
let ogish = 0;
export function yakunKamerasi(yakun, dt, nisbat) {
  for (const m of H.oyinchilar) m.obj.visible = m.tirik;
  ogish += dt * .35;
  if (yakun.yutdi) return samolyotKadri(yakun.kim, [V(Math.sin(ogish) * 34, 7, Math.cos(ogish) * 34), V(0, 5, 0), 55], nisbat, 0);
  const p = yakun.joy;
  kamera.position.set(p.x + Math.sin(ogish) * 85, p.y + 32, p.z + Math.cos(ogish) * 85);
  yergaTegma(12);
  kamera.up.set(0, 1, 0); kamera.lookAt(p);
  yakunla(nisbat, 55);
}
