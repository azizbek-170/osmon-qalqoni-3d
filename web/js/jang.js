// ───────────── JANG: o'qlar, raketalar, dushmanlar aqli, portlash, qutilar ─────────────
import * as THREE from 'three';
import { SOZLAMA, TURLAR } from './sozlama.js';
import { H, V, rnd, oldinga, qarash, daraja, tiriklar, ayt } from './holat.js';
import { sahna, yer, balandlik, soyaYasa, soyaQoy } from './dunyo.js';
import * as M from './modellar.js';
import { tutun, sochil, effekt, olovYasa, yergaUrildi, effektlarniTozala } from './effekt.js';
import { parchala, patlat, bombaTashla, qutiYasa, fizikaTozala } from './fizika.js';
import { OVOZ } from './ovoz.js';

const OQ_TEZLIGI = 900, RAKETA_TEZLIGI = 380, DUSHMAN_RAKETASI = 210;

export function tozala() {
  for (const n of H.nishonlar) olibTashla(n);
  for (const o of H.oqlar) if (o.obj) sahna.remove(o.obj);
  H.nishonlar = []; H.oqlar = []; H.qutilar = []; navbat.length = 0;
  fizikaTozala(); effektlarniTozala(); oqlarniChiz();
}
function olibTashla(n) { sahna.remove(n.obj); if (n.soya) sahna.remove(n.soya); }

// ── O'qlar: hammasi bitta buyruqda chiziladi ──
const OQ_SONI = 260, iz = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, .7, 13), new THREE.MeshBasicMaterial({ fog: false }), OQ_SONI);
const MEN = new THREE.Color(4, 3, 1), DUSHMAN = new THREE.Color(5, .7, .35), M4 = new THREE.Matrix4(), BIR = V(1, 1, 1);
iz.setColorAt(0, MEN); iz.frustumCulled = false; iz.count = 0;
sahna.add(iz);
export function oqlarniChiz() {
  let i = 0;
  for (const o of H.oqlar) {
    if (o.obj || i >= OQ_SONI) continue;
    iz.setMatrixAt(i, M4.compose(o.p, o.q, BIR)); iz.setColorAt(i++, o.meniki ? MEN : DUSHMAN);
  }
  iz.count = i; iz.visible = i > 0;
  if (i) iz.instanceMatrix.needsUpdate = iz.instanceColor.needsUpdate = true;
}

// ── Portlash ──
export function portlash(p, eni = 70) {
  const balandda = p.y - yer(p.x, p.z) > 25;
  effekt('portlash', p, eni, { havo: balandda });
  sochil('olov', p, 9, eni * .7, eni * .11, .7);
  sochil('qora', p, 8, eni * .3, eni * .16, 2.2);
  patlat(p, eni * 1.6, 30);
  const yaqin = Math.min(...H.oyinchilar.map(m => m.obj.position.distanceTo(p)));
  OVOZ.portlash(Math.max(.15, 1 - yaqin / 1800));
  for (const m of H.oyinchilar) m.silkinish = Math.max(m.silkinish, (1 - m.obj.position.distanceTo(p) / 600) * Math.min(1, eni / 80));   // yaqin portlash kamerani silkitadi
}
const navbat = [];                                   // kechikib chiqadigan portlashlar
export function navbatniYangila(dt) {
  for (let i = navbat.length - 1; i >= 0; i--) if ((navbat[i].t -= dt) < 0) { const { p, eni } = navbat.splice(i, 1)[0]; portlash(p, eni); }
}

// ── Otish ──
export function oqOt(dan, yonalish, meniki) {
  H.oqlar.push({ p: dan.clone(), q: qarash(dan, dan.clone().add(yonalish)), tezlik: yonalish.clone().multiplyScalar(meniki ? OQ_TEZLIGI : 420), umr: meniki ? 1.6 : 2.5, meniki });
  if (meniki) OVOZ.oq();
}
function raketaYasa(dan, katta) {
  const obj = M.modelYasa('raketa');
  obj.position.copy(dan); obj.scale.setScalar(katta);
  const olov = olovYasa(obj, [[0, 0, 3]], 9, 'olov');
  sahna.add(obj);
  return { obj, olov, p: obj.position, q: obj.quaternion, tezlik: V(), raketa: true, tutunKut: 0 };
}
export function raketaOt(men) {
  if (H.holat !== 'parvoz' || !men?.tirik) return;
  const { nishon } = men;
  if (men.raketa <= 0) return ayt('RAKETA QOLMADI', 2, [men]);
  if (!nishon || nishon.tur === 'halqa') return ayt('NISHON YO\'Q', 2, [men]);
  const yon = men.raketa-- % 2 ? 4.5 : -4.5;         // bir chap, bir o'ng qanot tagidan
  const o = raketaYasa(men.obj.localToWorld(V(yon, -1.4, -2)), .8);
  o.q.copy(men.obj.quaternion);
  H.oqlar.push(Object.assign(o, { umr: 8, meniki: true, nishon }));
  OVOZ.raketa();
}
function dushmanRaketasi(dan, kimga) {
  const o = raketaYasa(dan, 1.8);
  o.q.copy(qarash(dan, kimga.obj.position));
  H.oqlar.push(Object.assign(o, { umr: 11, meniki: false, kimga }));
  ayt(`RAKETA! TUZOQ TASHLANG (${kimga.raqam ? 'I' : 'E'})`, 2.5, [kimga]);
  OVOZ.raketa();
}
export function tuzoqTashla(men) {
  if (H.holat !== 'parvoz' || !men?.tirik || men.tuzoq <= 0) return;
  men.tuzoq--;
  const p = men.obj.position.clone().add(V(0, -12, 0));
  sochil('tuzoq', p, 16, 42, 4, 1.7);
  for (const o of H.oqlar) if (o.raketa && !o.meniki) o.aldandi = p;      // raketalar tuzoqqa buriladi
  OVOZ.tuzoq();
}

// Harakatdagi nishonga o'q qayerda yetishini hisoblaydi
export const oldindan = (dan, n, tez = OQ_TEZLIGI) =>
  n.obj.position.clone().addScaledVector(n.tezlik, dan.distanceTo(n.obj.position) / tez);

// ── Dushman yaratish ──
const MODEL = { qiruvchi: 'yirtqich', bombachi: 'bombachi', tank: 'tank', kema: 'kema' };      // joylar reja videosiga mos
export function nishonQosh(tur, i) {
  const t = TURLAR[tur];
  let obj, p, soya = null, olov = null;
  if (tur === 'halqa') {
    obj = M.halqa();
    p = V(Math.sin(i * 1.3) * 300, 0, -700 - i * 650);
    p.y = yer(p.x, p.z) + 150;
  } else if (tur === 'qiruvchi') {
    obj = M.modelYasa('yirtqich');
    olov = olovYasa(obj, [[0, .1, 7.4]], 9, 'olov');
    p = V([-700, 500, -150, 820][i % 4], 0, -1500 - i * 300);
    p.y = yer(p.x, p.z) + 250;
  } else if (tur === 'tank') {
    obj = M.tank();
    p = V([-800, 300, -350, 750, 60, -600][i % 6], 0, -1400 - (i * 530) % 1500);
    for (let k = 0; balandlik(p.x, p.z) < 10 && k < 60; k++) p.x += (k % 2 ? 1 : -1) * k * 35;    // faqat quruqlikda
    p.y = yer(p.x, p.z) - .3;
    soya = soyaYasa(17, 21);
  } else if (tur === 'bombachi') {
    obj = M.bombachi();
    p = H.baza.obj.position.clone().add(V((i - 2) * 170, 230, -3300 - i * 260));
  } else {
    obj = M.modelYasa('kema');
    p = V(0, 480, -2200);
  }
  obj.position.copy(p);
  if (tur === 'tank') {                              // qiyalikka mos yotadi
    const nor = V(yer(p.x - 6, p.z) - yer(p.x + 6, p.z), 12, yer(p.x, p.z - 6) - yer(p.x, p.z + 6)).normalize();
    obj.quaternion.setFromUnitVectors(V(0, 1, 0), nor).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI + (i % 3 - 1) * .5));
    soyaQoy(soya, p, 0);
  } else if (tur !== 'halqa') obj.rotation.y = Math.PI;
  sahna.add(obj);
  const jon = (t.jon ?? 1) * daraja().jon * (H.oyinchilar.length > 1 ? 1.3 : 1);      // ikki kishiga dushman chidamliroq
  H.nishonlar.push({
    obj, tur, jon, toliq: jon, radius: t.radius, tezlik: V(), kut: rnd(1, 3), raketaKut: 6, qoch: 0, chet: V(), soya, olov, tutunKut: 0,
    qismlar: tur === 'kema' ? [V(0, 0, -55), V(), V(0, 0, 55)] : [V()],     // uzun kemaga uchta nuqtada tegadi
  });
}

function zarar(n, miqdor) {
  n.jon -= miqdor;
  if (n.jon > 0 || !H.nishonlar.includes(n)) return;
  const p = n.obj.position;
  if (n.tur === 'kema') {
    portlash(p, 260);
    for (let i = 0; i < 9; i++) navbat.push({ t: .15 + i * .22, p: n.obj.localToWorld(V(rnd(-25, 25), rnd(-15, 15), rnd(-80, 80))), eni: rnd(90, 190) });
    H.chaqnash = 1;
    parchala('kema', n.obj, n.tezlik, { portlash: 14, aylan: .35, umr: 24, katta: 4 });
  } else {
    portlash(p, n.tur === 'bombachi' ? 110 : 75);
    parchala(MODEL[n.tur], n.obj, n.tezlik, n.tur === 'tank' ? { portlash: 16, aylan: 2 } : {});
  }
  olibTashla(n);
  H.nishonlar.splice(H.nishonlar.indexOf(n), 1);
  ochkoQosh(n.tur);
  ayt('NISHON YO\'Q QILINDI');

  const tur = tiriklar().some(m => m.jon < 60) || Math.random() < .4 ? 'jon' : 'raketa';     // dushmandan quti qoladi
  const joy = V(p.x, Math.max(p.y, yer(p.x, p.z) + 70), p.z);
  H.qutilar.push({ ...qutiYasa(tur, joy, joy.y + 10), tur, umr: 40 });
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
  portlash(men.obj.position, 90);
  parchala(men.model, men.obj, oldinga(men.obj.quaternion).multiplyScalar(men.tezlik * .6));
  if (!tiriklar().length) H.tugat(false, H.oyinchilar.length > 1 ? 'Ikkala samolyot ham yiqildi.' : sabab);
}

// ── Dushmanlar aqli ──
const yonga = (dan, ga, xato) => ga.clone().sub(dan).normalize().add(V(rnd(-xato, xato), rnd(-xato, xato), rnd(-xato, xato))).normalize();

const ROLL = new THREE.Quaternion(), Z = V(0, 0, 1);
function uch(n, ga, burilish, dt, egil = 0) {       // burnini "ga" tomonga burib, oldinga uchadi
  const q = n.obj.position;
  n.yon ??= n.obj.quaternion.clone();                // yon — egilishsiz yo'nalish
  const eski = oldinga(n.yon);
  n.yon.rotateTowards(qarash(q, ga), burilish * dt);
  n.tezlik = oldinga(n.yon).multiplyScalar(TURLAR[n.tur].tezlik);
  const bur = dt > 0 ? (eski.x * n.tezlik.z - eski.z * n.tezlik.x) / TURLAR[n.tur].tezlik / dt : 0;       // burilgan tomonga qanotini egadi
  n.egik = (n.egik ?? 0) + (Math.max(-1, Math.min(1, -bur * 1.6)) * egil - (n.egik ?? 0)) * Math.min(1, dt * 2.5);
  n.obj.quaternion.copy(n.yon).multiply(ROLL.setFromAxisAngle(Z, n.egik));
  q.addScaledVector(n.tezlik, dt);
  q.y = Math.max(q.y, yer(q.x, q.z) + 25);
}

const AQL = {
  halqa(n, p, masofa) {
    n.obj.userData.nur.color.set(n === H.nishonlar[0] ? '#ffd23e' : '#8a6a30');
    if (n !== H.nishonlar[0] || masofa > 42) return;
    sahna.remove(n.obj);
    H.nishonlar.shift();
    ochkoQosh('halqa');
    sochil('tuzoq', n.obj.position, 14, 60, 3.5, .8);
    OVOZ.olindi();
    ayt('HALQA!');
  },
  qiruvchi(n, p, masofa, dt) {
    const q = n.obj.position;
    n.qoch -= dt;
    if (masofa < 220 && n.qoch < 0) { n.qoch = 4; n.chet = q.clone().add(V(rnd(-1500, 1500), rnd(0, 300), rnd(-1500, 1500))); }
    const ga = n.qoch > 0 ? n.chet.clone() : p.clone();
    if (q.y < yer(q.x, q.z) + 90) ga.y = q.y + 400;            // yerga urilmasin
    uch(n, ga, .7, dt, 1.1);
    if (n.kut < 0 && masofa < 800 && n.tezlik.angleTo(p.clone().sub(q)) < .15) { n.kut = .35; oqOt(q, yonga(q, p, .01), false); }
  },
  tank(n, p, masofa) {
    if (n.kut > 0 || masofa > 1000) return;
    n.kut = 1.2;
    const q = n.obj.position, yon = yonga(q, p, .03), { minora } = n.obj.userData;
    const ich = yon.clone().applyQuaternion(n.obj.quaternion.clone().invert());
    minora.rotation.y = Math.atan2(-ich.x, -ich.z);  // minora sizga buriladi
    const dan = q.clone().add(V(0, 8, 0)).addScaledVector(yon, 12);
    effekt('uchqun', dan, 26);
    oqOt(dan, yon, false);
  },
  bombachi(n, p, masofa, dt) {
    const q = n.obj.position, b = H.baza.obj.position, tez = TURLAR.bombachi.tezlik;
    n.qoch -= dt;
    const tushish = Math.sqrt(2 * Math.max(10, q.y - b.y) / 9.81);
    if (n.qoch < 0 && Math.hypot(q.x - b.x, q.z - b.z) < tez * tushish + 15) {       // bomba uchib borib bazaga tushadi, bombachi aylanib qaytadi
      n.qoch = 32;
      n.chet = q.clone().addScaledVector(n.tezlik, 60);
      bombaTashla(q.clone().add(V(0, -4, 0)), n.tezlik, joy => {
        portlash(joy, 95); yergaUrildi(joy, 80);
        if (H.holat !== 'parvoz' || Math.hypot(joy.x - b.x, joy.z - b.z) > 125) return;
        H.baza.jon -= 20;
        ayt('BAZAGA BOMBA TUSHDI!');
        if (H.baza.jon <= 0) H.tugat(false, 'Baza yo\'q qilindi.');
      });
      ayt('BOMBA TASHLANDI!');
    }
    const ga = n.qoch > 0 ? n.chet.clone() : b.clone();
    ga.y = b.y + 230;
    uch(n, ga, .35, dt, .5);
    if (n.kut < 0 && masofa < 450) { n.kut = .9; oqOt(q, yonga(q, p, .03), false); }
  },
  kema(n, p, masofa, dt, men) {
    const q = n.obj.position;
    uch(n, V(q.x + n.tezlik.x + n.tezlik.z * .3, 480, q.z + n.tezlik.z - n.tezlik.x * .3 - .01), .06, dt);   // sekin aylanadi
    if (n.kut < 0 && masofa < 1000) {
      n.kut = .55;
      for (const z of [-50, 50]) { const dan = n.obj.localToWorld(V(0, -30, z)); oqOt(dan, yonga(dan, p, .025), false); }
    }
    if ((n.raketaKut -= dt) < 0 && masofa < 1500) { n.raketaKut = 8; dushmanRaketasi(n.obj.localToWorld(V(0, -36, 0)), men); }
  },
};
function shikast(n, dt) {                            // yarim jonidan keyin tutaydi
  if (n.jon > n.toliq * .6 || (n.tutunKut -= dt) > 0) return;
  n.tutunKut = n.tur === 'kema' ? .05 : .09;
  if (n.tur !== 'kema') return tutun('tutun', n.obj.position, V(0, 5, 0), 5, 1.4);
  const p = n.obj.localToWorld([V(18, 12, -40), V(-24, 6, 10), V(10, 20, 52)][Math.floor(Math.random() * 3)]);
  tutun('qora', p, V(0, 12, 0), 13, 2.4);
  if (Math.random() < .5) tutun('olov', p, V(0, 8, 0), 9, .5);
}

export function nishonlarniYangila(dt) {
  for (const n of [...H.nishonlar]) {
    const uzoq = m => m.obj.position.distanceTo(n.obj.position);
    const men = tiriklar().reduce((a, b) => uzoq(a) <= uzoq(b) ? a : b);     // eng yaqin uchuvchiga hujum qiladi
    n.kut -= dt;
    AQL[n.tur](n, men.obj.position, uzoq(men), dt, men);
    if (H.holat !== 'parvoz') return;
    if (n.tur === 'halqa') continue;
    n.olov?.(dt, .55);
    shikast(n, dt);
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
    const { p } = o;
    if (o.raketa) {                                              // raketa nishon ortidan buriladi
      const tez = o.meniki ? RAKETA_TEZLIGI : DUSHMAN_RAKETASI;
      let ga = null;
      if (!o.meniki) ga = o.aldandi ?? (o.kimga.tirik ? o.kimga.obj.position : null);
      else if (H.nishonlar.includes(o.nishon)) ga = oldindan(p, o.nishon, tez);
      if (ga) o.q.rotateTowards(qarash(p, ga), (o.meniki ? 2.2 : 1.1) * dt);
      o.tezlik = oldinga(o.q).multiplyScalar(tez);
      o.olov(dt, 1);
      if ((o.tutunKut -= dt) < 0) { o.tutunKut = .03; tutun('oq', p, null, o.meniki ? 2.4 : 3.6, 1.1); }
    }
    chiziq.start.copy(p);
    p.addScaledVector(o.tezlik, dt);
    chiziq.end.copy(p);                                          // tez o'q nishondan "sakrab" ketmasin
    const tegdi = (q, r) => chiziq.closestPointToPoint(q, true, yaqin).distanceTo(q) < r;

    const h = yer(p.x, p.z);
    let tamom = (o.umr -= dt) < 0;
    if (p.y < h) {
      tamom = true;
      if (o.raketa) portlash(V(p.x, h, p.z), 45);
      else if (Math.random() < .35) yergaUrildi(V(p.x, h, p.z), 14);
    }
    if (o.meniki) {
      const n = H.nishonlar.find(n => n.tur !== 'halqa' && n.qismlar.some(k => tegdi(n.obj.localToWorld(k.clone()), n.radius)));
      if (n) {
        tamom = true;
        if (o.raketa) portlash(yaqin.clone(), 55); else effekt('uchqun', yaqin, 24, { bur: rnd(0, 6) });
        zarar(n, o.raketa ? SOZLAMA.raketaZarari : SOZLAMA.oqZarari);
      }
    } else if (o.aldandi && tegdi(o.aldandi, 25)) {
      tamom = true;
      portlash(p, 50);
    } else {
      const m = tiriklar().find(m => tegdi(m.obj.position, 7));
      if (m) {
        tamom = true;
        effekt('uchqun', m.obj.position, 20, { bur: rnd(0, 6) });
        mengaZarar(m, o.raketa ? daraja().raketaZarari : daraja().zarar);
      }
    }
    if (tamom && o.obj) sahna.remove(o.obj);
    return !tamom;
  });
}

// ── Qutilar: ta'mir va qo'shimcha raketa ──
export function qutilarniYangila(dt) {
  H.qutilar = H.qutilar.filter(k => {
    let tamom = (k.umr -= dt) < 0;
    const men = tiriklar().find(m => k.obj.position.distanceTo(m.obj.position) < 38);
    if (men) {
      tamom = true;
      if (k.tur === 'jon') men.jon = Math.min(100, men.jon + 35); else men.raketa += 3;
      ayt(k.tur === 'jon' ? 'TA\'MIR +35' : 'RAKETA +3', 2.5, [men]);
      sochil('tuzoq', k.obj.position, 10, 30, 3, .6);
      OVOZ.olindi();
    }
    if (tamom) k.olib();
    return !tamom;
  });
}
