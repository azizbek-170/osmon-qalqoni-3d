// ───────────── O'YIN HOLATI VA YORDAMCHILAR ─────────────
// Hamma fayl shu bitta H obyektidan foydalanadi.
import * as THREE from 'three';
import { QIYINLIK } from './sozlama.js';

// Internet yoki xotira bir lahza yetmay qolsa, yana urinib ko'radi
export async function qayta(ish, marta = 5) {
  for (let i = 1; ; i++) {
    try { return await ish(); } catch (xato) {
      if (i >= marta) throw xato;
      await new Promise(f => setTimeout(f, 250 * i));
    }
  }
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a, b) => a + Math.random() * (b - a);
export const chek = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
export const oldinga = q => V(0, 0, -1).applyQuaternion(q);        // hamma modelning burni −Z tomonda
const TEPA = V(0, 1, 0);
export const qarash = (dan, ga) =>                                 // "dan" nuqtadan "ga" nuqtaga qaragan burilish
  new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(dan, ga, TEPA));

export const H = {
  holat: 'menyu',                    // menyu | kirish | parvoz | pauza | tugash
  bosqich: 0, qiyinlik: 'orta',
  ochko: 0, bosqichOchkosi: 0, rekord: 0,
  kabina: false, baza: null, uslub: 0,
  tarix: [],                         // natija grafigi uchun: balandlik va jon
  nishonlar: [], oqlar: [], qutilar: [],
  oyinchilar: [],                    // bitta yoki ikkita uchuvchi
  tugat: () => {},                   // oyin.js ichida beriladi
};

export const uchuvchiYasa = (raqam, obj, kir) => ({
  raqam, obj, kir, kam: new THREE.Quaternion(),       // kam — shu uchuvchi kamerasining burilishi
  tirik: true, qaytish: 0, nishon: null, silkinish: 0, zarba: 0, xabar: '', xabarVaqti: 0,
  yaw: 0, pitch: 0, roll: 0, tezlik: 0, jon: 100, raketa: 0, tuzoq: 0, quvvat: 100, qizigan: false, kut: 0,
});
export const tiriklar = () => H.oyinchilar.filter(m => m.tirik);
export const daraja = () => QIYINLIK[H.qiyinlik];
export function ayt(matn, vaqt = 2.5, kimga = H.oyinchilar) { for (const m of kimga) { m.xabar = matn; m.xabarVaqti = vaqt; } }
