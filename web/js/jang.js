// ───────────── JANG: o'qlar, raketalar, dushmanlar, portlash, qutilar ─────────────
import * as THREE from 'three';
import { SOZLAMA, TURLAR } from './sozlama.js';
import { H, V, rnd, oldinga, qarash, daraja, tiriklar, ayt } from './holat.js';
import { sahna, yer, balandlik } from './dunyo.js';
import * as M from './modellar.js';
import { OVOZ } from './ovoz.js';

const oqGeo = new THREE.BoxGeometry(.8, .8, 9), raketaGeo = new THREE.BoxGeometry(1.4, 1.4, 6), uchqunGeo = new THREE.BoxGeometry(4, 4, 4);
const mat = rang => new THREE.MeshBasicMaterial({ color: rang });
const MAT = { men: mat('#fff27a'), dushman: mat('#ff4a3a'), raketa: mat('#ffffff'), olov: mat('#ff9a2e'), tutun: mat('#6b6470'), tuzoq: mat('#fff7c0') };
const OQ_TEZLIGI = 900, RAKETA_TEZLIGI = 380, DUSHMAN_RAKETASI = 210;

function qoy(geo, material, p) {
  const obj = new THREE.Mesh(geo, material);
  obj.position.copy(p);
  sahna.add(obj);
  return obj;
}
export function tozala() {
  for (const nom of ['nishonlar', 'oqlar', 'uchqunlar', 'qutilar']) {
    H[nom].forEach(o => sahna.remove(o.obj));
    H[nom] = [];
  }
}

// ── Uchqun va portlash ──
export function uchqun(p, m, tez, umr) {
  H.uchqunlar.push({ obj: qoy(uchqunGeo, MAT[m], p), tezlik: V(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).multiplyScalar(tez), umr, boshi: umr });
}
export function portlash(p, soni, tez = 60) {
  for (let i = 0; i < soni; i++) uchqun(p, i % 3 ? 'olov' : 'tutun', tez, rnd(.5, 1.5));
  OVOZ.portlash();
  for (const m of H.oyinchilar) m.silkinish = Math.max(m.silkinish, 1 - m.obj.position.distanceTo(p) / 600);   // yaqin portlash kamerani silkitadi
}
export function uchqunlarniYangila(dt) {
  H.uchqunlar = H.uchqunlar.filter(u => {
    u.obj.position.addScaledVector(u.tezlik, dt);
    u.obj.scale.setScalar(Math.max(.01, u.umr / u.boshi));
    if ((u.umr -= dt) > 0) return true;
    sahna.remove(u.obj);
    return false;
  });
}

// ── Otish ──
export function oqOt(dan, yonalish, meniki) {
  const obj = qoy(oqGeo, meniki ? MAT.men : MAT.dushman, dan);
  obj.quaternion.copy(qarash(dan, dan.clone().add(yonalish)));
  H.oqlar.push({ obj, tezlik: yonalish.clone().multiplyScalar(meniki ? OQ_TEZLIGI : 420), umr: meniki ? 1.6 : 2.5, meniki });
  if (meniki) OVOZ.oq();
}
export function raketaOt(men) {
  if (H.holat !== 'parvoz' || !men?.tirik) return;
  const { nishon } = men;
  if (men.raketa <= 0) return ayt('RAKETA QOLMADI', 2, [men]);
  if (!nishon || nishon.tur === 'halqa') return ayt('NISHON YO\'Q', 2, [men]);
  men.raketa--;
  const obj = qoy(raketaGeo, MAT.raketa, men.obj.position);
  obj.quaternion.copy(men.obj.quaternion);
  H.oqlar.push({ obj, tezlik: V(), umr: 8, meniki: true, raketa: true, nishon });
  OVOZ.raketa();
}
function dushmanRaketasi(dan, kimga) {
  const obj = qoy(raketaGeo, MAT.dushman, dan);
  obj.scale.setScalar(1.6);
  obj.quaternion.copy(qarash(dan, kimga.obj.position));
  H.oqlar.push({ obj, tezlik: V(), umr: 11, meniki: false, raketa: true, kimga });
  ayt(`RAKETA! TUZOQ TASHLANG (${kimga.raqam ? 'I' : 'E'})`, 2.5, [kimga]);
  OVOZ.raketa();
}
export function tuzoqTashla(men) {
  if (H.holat !== 'parvoz' || !men?.tirik || men.tuzoq <= 0) return;
  men.tuzoq--;
  const p = men.obj.position.clone().add(V(0, -12, 0));
  for (let i = 0; i < 14; i++) uchqun(p, 'tuzoq', 30, rnd(1, 2.2));
  for (const o of H.oqlar) if (o.raketa && !o.meniki) o.aldandi = p;      // raketalar tuzoqqa buriladi
}

// Harakatdagi nishonga o'q qayerda yetishini hisoblaydi
export const oldindan = (dan, n, tez = OQ_TEZLIGI) =>
  n.obj.position.clone().addScaledVector(n.tezlik, dan.distanceTo(n.obj.position) / tez);

// ── Dushman yaratish ──
export function nishonQosh(tur, i) {
  const t = TURLAR[tur];
  let obj, p;
  if (tur === 'halqa') {
    obj = M.halqa();
    p = V(Math.sin(i * 1.3) * 300, 0, -700 - i * 650);
    p.y = yer(p.x, p.z) + 150;
  } else if (tur === 'qiruvchi') {
    obj = M.samolyot('#5b4a55', '#d0342c');
    p = V(rnd(-900, 900), 0, -1500 - i * 300);
    p.y = yer(p.x, p.z) + 250;
  } else if (tur === 'tank') {
    obj = M.tank();
    do p = V(rnd(-900, 900), 0, rnd(-3000, -1300)); while (balandlik(p.x, p.z) < 10);   // faqat quruqlikda
    p.y = yer(p.x, p.z);
  } else if (tur === 'bombachi') {
    obj = M.bombachi();
    p = H.baza.obj.position.clone().add(V((i - 2) * 170, 230, -3300 - i * 260));
  } else {
    obj = M.kema();
    p = V(0, 480, -2200);
  }
  obj.position.copy(p);
  sahna.add(obj);
  const jon = (t.jon ?? 1) * daraja().jon * (H.oyinchilar.length > 1 ? 1.3 : 1);      // ikki kishiga dushman chidamliroq
  H.nishonlar.push({
    obj, tur, jon, toliq: jon, radius: t.radius, tezlik: V(), kut: rnd(1, 3), raketaKut: 6, qoch: 0, chet: V(),
    qismlar: tur === 'kema' ? [V(0, 0, -55), V(), V(0, 0, 55)] : [V()],     // uzun kemaga uchta nuqtada tegadi
  });
}

function zarar(n, miqdor) {
  n.jon -= miqdor;
  if (n.jon > 0 || !H.nishonlar.includes(n)) return;
  const p = n.obj.position;
  if (n.tur === 'kema') for (const q of n.qismlar) portlash(n.obj.localToWorld(q.clone()), 40, 120);
  else portlash(p, 25);
  sahna.remove(n.obj);
  H.nishonlar.splice(H.nishonlar.indexOf(n), 1);
  ochkoQosh(n.tur);
  ayt('NISHON YO\'Q QILINDI');

  const tur = tiriklar().some(m => m.jon < 60) || Math.random() < .4 ? 'jon' : 'raketa';     // dushmandan quti qoladi
  const obj = M.sovga(tur);
  obj.position.set(p.x, Math.max(p.y, yer(p.x, p.z) + 70), p.z);
  sahna.add(obj);
  H.qutilar.push({ obj, tur, umr: 40 });
}
const ochkoQosh = tur => { H.ochko += Math.round(TURLAR[tur].ochko * daraja().ochko); };

export function mengaZarar(men, miqdor, sabab = 'Samolyotingiz urib tushirildi.') {
  men.jon -= miqdor;
  men.zarba = .35;
  men.silkinish = Math.max(men.silkinish, .4);
  OVOZ.zarba();
  if (men.jon <= 0) yiqil(men, sabab);
}
// Samolyot yiqildi. Sherigi omon bo'lsa, biroz kutib qaytadi, bo'lmasa o'yin tugaydi.
export const QAYTISH = 8;
export function yiqil(men, sabab) {
  if (!men.tirik) return;
  men.tirik = false; men.jon = 0; men.qaytish = QAYTISH;
  portlash(men.obj.position, 30);
  if (!tiriklar().length) H.tugat(false, H.oyinchilar.length > 1 ? 'Ikkala samolyot ham yiqildi.' : sabab);
}

// ── Dushmanlar aqli ──
const yonga = (dan, ga, xato) => ga.clone().sub(dan).normalize().add(V(rnd(-xato, xato), rnd(-xato, xato), rnd(-xato, xato))).normalize();

function uch(n, ga, burilish, dt) {                 // burnini "ga" tomonga burib, oldinga uchadi
  const q = n.obj.position;
  n.obj.quaternion.rotateTowards(qarash(q, ga), burilish * dt);
  n.tezlik = oldinga(n.obj.quaternion).multiplyScalar(TURLAR[n.tur].tezlik);
  q.addScaledVector(n.tezlik, dt);
  q.y = Math.max(q.y, yer(q.x, q.z) + 25);
}

const AQL = {
  halqa(n, p, masofa) {
    n.obj.material.color.set(n === H.nishonlar[0] ? '#ffd23e' : '#a8803a');
    if (n !== H.nishonlar[0] || masofa > 42) return;
    sahna.remove(n.obj);
    H.nishonlar.shift();
    ochkoQosh('halqa');
    OVOZ.olindi();
    ayt('HALQA!');
  },
  qiruvchi(n, p, masofa, dt) {
    const q = n.obj.position;
    n.qoch -= dt;
    if (masofa < 220 && n.qoch < 0) { n.qoch = 4; n.chet = q.clone().add(V(rnd(-1500, 1500), rnd(0, 300), rnd(-1500, 1500))); }
    const ga = n.qoch > 0 ? n.chet.clone() : p.clone();
    if (q.y < yer(q.x, q.z) + 90) ga.y = q.y + 400;            // yerga urilmasin
    uch(n, ga, .7, dt);
    if (n.kut < 0 && masofa < 800 && n.tezlik.angleTo(p.clone().sub(q)) < .15) { n.kut = .35; oqOt(q, yonga(q, p, .01), false); }
  },
  tank(n, p, masofa) {
    if (n.kut > 0 || masofa > 1000) return;
    n.kut = 1.2;
    const q = n.obj.position, yon = yonga(q, p, .03);
    n.obj.rotation.y = Math.atan2(-yon.x, -yon.z);
    oqOt(q.clone().add(V(0, 8, 0)), yon, false);
  },
  bombachi(n, p, masofa, dt) {
    const q = n.obj.position, b = H.baza.obj.position;
    n.qoch -= dt;
    if (n.qoch < 0 && Math.hypot(q.x - b.x, q.z - b.z) < 45) {   // baza ustida: bomba tashlaydi, keyin aylanib qaytadi
      n.qoch = 25;
      n.chet = q.clone().addScaledVector(n.tezlik, 60);
      H.baza.jon -= 20;
      portlash(b.clone().add(V(rnd(-60, 60), 15, rnd(-60, 60))), 30);
      ayt('BAZAGA BOMBA TUSHDI!');
      if (H.baza.jon <= 0) return H.tugat(false, 'Baza yo\'q qilindi.');
    }
    const ga = n.qoch > 0 ? n.chet.clone() : b.clone();
    ga.y = b.y + 230;
    uch(n, ga, .35, dt);
    if (n.kut < 0 && masofa < 450) { n.kut = .9; oqOt(q, yonga(q, p, .03), false); }
  },
  kema(n, p, masofa, dt, men) {
    const q = n.obj.position;
    uch(n, V(q.x + n.tezlik.x + n.tezlik.z * .3, 480, q.z + n.tezlik.z - n.tezlik.x * .3 - .01), .06, dt);   // sekin aylanadi
    if (n.kut < 0 && masofa < 1000) {
      n.kut = .55;
      for (const z of [-50, 50]) { const dan = n.obj.localToWorld(V(0, -24, z)); oqOt(dan, yonga(dan, p, .025), false); }
    }
    if ((n.raketaKut -= dt) < 0 && masofa < 1500) { n.raketaKut = 8; dushmanRaketasi(n.obj.localToWorld(V(0, -34, 0)), men); }
  },
};

export function nishonlarniYangila(dt) {
  for (const n of [...H.nishonlar]) {
    const uzoq = m => m.obj.position.distanceTo(n.obj.position);
    const men = tiriklar().reduce((a, b) => uzoq(a) <= uzoq(b) ? a : b);     // eng yaqin uchuvchiga hujum qiladi
    n.kut -= dt;
    AQL[n.tur](n, men.obj.position, uzoq(men), dt, men);
    if (H.holat !== 'parvoz') return;
    if (n.tur === 'halqa') continue;
    for (const m of tiriklar()) {                                            // to'qnashuv
      if (!H.nishonlar.includes(n) || !n.qismlar.some(k => n.obj.localToWorld(k.clone()).distanceTo(m.obj.position) < n.radius)) continue;
      const kema = n.tur === 'kema';
      if (!kema) zarar(n, Infinity);
      mengaZarar(m, kema ? 1000 : 50, 'Dushman bilan to\'qnashdingiz.');
      if (H.holat !== 'parvoz') return;
    }
  }
  if (!H.nishonlar.length) H.tugat(true);
}

// ── O'q va raketalar harakati ──
const chiziq = new THREE.Line3(), yaqin = V();
export function oqlarniYangila(dt) {
  H.oqlar = H.oqlar.filter(o => {
    if (H.holat !== 'parvoz') return true;                       // o'yin shu kadrda tugagan
    const p = o.obj.position;
    if (o.raketa) {                                              // raketa nishon ortidan buriladi
      const tez = o.meniki ? RAKETA_TEZLIGI : DUSHMAN_RAKETASI;
      let ga = null;
      if (!o.meniki) ga = o.aldandi ?? (o.kimga.tirik ? o.kimga.obj.position : null);
      else if (H.nishonlar.includes(o.nishon)) ga = oldindan(p, o.nishon, tez);
      if (ga) o.obj.quaternion.rotateTowards(qarash(p, ga), (o.meniki ? 2.2 : 1.1) * dt);
      o.tezlik = oldinga(o.obj.quaternion).multiplyScalar(tez);
      uchqun(p, 'tutun', 3, .5);
    }
    chiziq.start.copy(p);
    p.addScaledVector(o.tezlik, dt);
    chiziq.end.copy(p);                                          // tez o'q nishondan "sakrab" ketmasin
    const tegdi = (q, r) => chiziq.closestPointToPoint(q, true, yaqin).distanceTo(q) < r;

    let tamom = (o.umr -= dt) < 0 || p.y < yer(p.x, p.z);
    if (o.meniki) {
      const n = H.nishonlar.find(n => n.tur !== 'halqa' && n.qismlar.some(k => tegdi(n.obj.localToWorld(k.clone()), n.radius)));
      if (n) { tamom = true; uchqun(yaqin, 'olov', 20, .3); zarar(n, o.raketa ? SOZLAMA.raketaZarari : SOZLAMA.oqZarari); }
    } else if (o.aldandi && tegdi(o.aldandi, 25)) {
      tamom = true;
      portlash(p, 10);
    } else {
      const m = tiriklar().find(m => tegdi(m.obj.position, 7));
      if (m) {
        tamom = true;
        uchqun(m.obj.position, 'olov', 20, .3);
        mengaZarar(m, o.raketa ? daraja().raketaZarari : daraja().zarar);
      }
    }
    if (tamom) sahna.remove(o.obj);
    return !tamom;
  });
}

// ── Qutilar: ta'mir va qo'shimcha raketa ──
export function qutilarniYangila(dt) {
  H.qutilar = H.qutilar.filter(k => {
    k.obj.rotation.y += dt * 2;
    let tamom = (k.umr -= dt) < 0;
    const men = tiriklar().find(m => k.obj.position.distanceTo(m.obj.position) < 38);
    if (men) {
      tamom = true;
      if (k.tur === 'jon') men.jon = Math.min(100, men.jon + 35); else men.raketa += 3;
      ayt(k.tur === 'jon' ? 'TA\'MIR +35' : 'RAKETA +3', 2.5, [men]);
      OVOZ.olindi();
    }
    if (tamom) sahna.remove(k.obj);
    return !tamom;
  });
}
