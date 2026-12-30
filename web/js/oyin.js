// ───────────── ASOSIY FAYL: menyu, bosqichlar, samolyot, kamera, sikl ─────────────
import * as THREE from 'three';
import { SOZLAMA, BOSQICHLAR } from './sozlama.js';
import { H, V, rnd, oldinga, uchuvchiYasa, tiriklar, ayt } from './holat.js';
import { render, sahna, kamera, hud, yer, balandlik, yerniYangila, osmonniSozla, ochiqJoyQoy } from './dunyo.js';
import * as M from './modellar.js';
import * as J from './jang.js';
import { kirlar, sensor, amallar, kirishniYangila, tugmalarniQoyVor } from './boshqaruv.js';
import { hudChiz, hudTozala } from './hud.js';
import { OVOZ, ovozniYoq, ovozAlmashtir, motorOvozi } from './ovoz.js';

const $ = id => document.getElementById(id);
const uchuvchilar = [['#e9f1f4', '#1f9e8a'], ['#f6e6c4', '#e0662c']].map((r, i) => uchuvchiYasa(i, M.samolyot(...r), kirlar[i]));
function sonniTanla(n) {                             // 1 yoki 2 kishi
  uchuvchilar.forEach(m => sahna.remove(m.obj));
  H.oyinchilar = uchuvchilar.slice(0, n);
  H.oyinchilar.forEach((m, i) => { sahna.add(m.obj); m.obj.position.set(i * 60, yer(i * 60, 0) + 200, 0); });
}
sonniTanla(1);

// ── Rekord brauzerda saqlanadi ──
const KALIT = 'osmon-qalqoni-rekord';
try { H.rekord = Number(localStorage.getItem(KALIT)) || 0; } catch { /* xotira yopiq bo'lsa, rekordsiz o'ynaymiz */ }
function rekordniTekshir() {
  if (H.ochko <= H.rekord) return `Ochko: ${H.ochko}   Rekord: ${H.rekord}`;
  H.rekord = H.ochko;
  try { localStorage.setItem(KALIT, H.rekord); } catch { /* saqlanmasa ham o'yin davom etadi */ }
  return `YANGI REKORD: ${H.ochko}!`;
}

// ── Oynalar ──
function oynaOch(sarlavha, matn, tugma, bosilganda, qiyinlik = false) {
  $('sarlavha').textContent = sarlavha;
  $('matn').textContent = matn;
  $('boshla').textContent = tugma;
  $('boshla').onclick = () => { ovozniYoq(); bosilganda(); };
  $('qiyinlik').hidden = !qiyinlik;
  $('oyinchilar').hidden = !qiyinlik || sensor;      // telefonda ikki kishiga joy yetmaydi
  $('boshla').hidden = $('oyna').hidden = false;
}
function boshMenyu() {
  H.bosqich = 0; H.ochko = 0;
  oynaOch('OSMON QALQONI', '', 'BOSHLASH', bosqichOynasi, true);
  yoriqnoma();
}
function yoriqnoma() {
  $('matn').textContent = (H.oyinchilar.length > 1
    ? `Birga uchib, dushmanni yenging!\n\n1-uchuvchi: WASD — yo'nalish · Bo'shliq — to'p · F — raketa\nE — tuzoq · Shift — forsaj · Q — tormoz\n\n` +
      `2-uchuvchi: strelkalar — yo'nalish · K — to'p · L — raketa\nI — tuzoq · J — forsaj · U — tormoz`
    : 'Sichqoncha yoki WASD — yo\'nalish\nChap tugma / Bo\'shliq — to\'p · O\'ng tugma / F — raketa\nE — tuzoq · Shift — forsaj · Q — tormoz\n' +
    'V — kabina · P — pauza · M — ovoz\nTelefonda: chapda joystik, o\'ngda tugmalar') + `\n\nRekord: ${H.rekord}`;
}
function bosqichOynasi() {
  const b = BOSQICHLAR[H.bosqich];
  H.bosqichOchkosi = H.ochko;                        // yutqazsa, ochko shu songa qaytadi
  oynaOch(`${H.bosqich + 1}. ${b.nom}`, b.matn, 'UCHISH', bosqichniBoshla);
}
function pauza() {
  if (H.holat === 'parvoz') {
    H.holat = 'pauza';
    tugmalarniQoyVor();
    oynaOch('PAUZA', 'Biroz dam oling.', 'DAVOM ETISH', pauza);
  } else if (H.holat === 'pauza') {
    H.holat = 'parvoz';
    $('oyna').hidden = true;
  }
}
document.querySelectorAll('#oyinchilar button').forEach((b, _, hammasi) => {
  b.classList.toggle('tanlangan', b.dataset.n === '1');
  b.onclick = () => { sonniTanla(Number(b.dataset.n)); yoriqnoma(); hammasi.forEach(x => x.classList.toggle('tanlangan', x === b)); };
});
document.querySelectorAll('#qiyinlik button').forEach((b, _, hammasi) => {
  b.classList.toggle('tanlangan', b.dataset.q === H.qiyinlik);
  b.onclick = () => { H.qiyinlik = b.dataset.q; hammasi.forEach(x => x.classList.toggle('tanlangan', x === b)); };
});

// ── Bosqich ──
function bazaJoyi() {                                // tekisroq quruqlik qidiradi
  for (let r = 0; r < 3000; r += 60) for (const x of [r, -r]) {
    const h = balandlik(x, -500);
    if (h > 15 && h < 70) return V(x, h + 6, -500);
  }
  return V(0, yer(0, -500) + 6, -500);
}
function joyla(m, x, y, z, yaw) {                    // uchuvchini havoga qo'yadi
  Object.assign(m, { yaw, pitch: 0, roll: 0, tezlik: SOZLAMA.tezlik, quvvat: 100, qizigan: false, kut: 0, tirik: true, nishon: null, zarba: 0, silkinish: 0 });
  m.obj.position.set(x, y, z);
  m.obj.rotation.set(0, yaw, 0, 'YXZ');
  m.kam.copy(m.obj.quaternion);
}
function bosqichniBoshla() {
  const b = BOSQICHLAR[H.bosqich];
  J.tozala();
  if (H.baza) sahna.remove(H.baza.obj);
  H.baza = null;
  if (b.baza) {
    H.baza = { obj: M.baza(), jon: 100 };
    H.baza.obj.position.copy(bazaJoyi());
    sahna.add(H.baza.obj);
  }
  ochiqJoyQoy(H.baza?.obj.position ?? null);
  osmonniSozla(b.osmon, b.yorug);

  H.ochko = H.bosqichOchkosi;
  const markaz = H.baza?.obj.position.x ?? 0;
  H.oyinchilar.forEach((m, i) => {
    joyla(m, markaz + i * 60, yer(markaz + i * 60, 0) + 200, 0, 0);
    Object.assign(m, { jon: 100, raketa: SOZLAMA.raketalar, tuzoq: SOZLAMA.tuzoqlar, xabarVaqti: 0 });
  });
  for (const [tur, soni] of Object.entries(b.nishonlar)) for (let i = 0; i < soni; i++) J.nishonQosh(tur, i);

  tugmalarniQoyVor();
  H.holat = 'parvoz';
  $('oyna').hidden = true;
  ayt(b.nom);
}
H.tugat = (yutdi, sabab) => {
  if (H.holat !== 'parvoz') return;
  H.holat = 'menyu';
  if (!yutdi) {
    oynaOch('MAG\'LUBIYAT', `${sabab}\n\n${rekordniTekshir()}`, 'QAYTADAN', bosqichniBoshla);
    return;
  }
  const bonus = H.oyinchilar.reduce((j, m) => j + Math.round(Math.max(0, m.jon)) * 2 + m.raketa * 10, 0);    // omon qolgan jon va raketa uchun
  H.ochko += bonus;
  H.bosqich++;
  if (H.bosqich < BOSQICHLAR.length) {
    H.bosqichOchkosi = H.ochko;
    oynaOch('BOSQICH O\'TILDI!', `Bonus: +${bonus}\n${rekordniTekshir()}`, 'KEYINGISI', bosqichOynasi);
  } else oynaOch('G\'ALABA!', `Osmon tinch. Barcha bosqichlardan o'tdingiz!\nBonus: +${bonus}\n${rekordniTekshir()}`, 'BOSH MENYU', boshMenyu);
};

amallar({
  raketa: kim => J.raketaOt(H.oyinchilar[kim]), tuzoq: kim => J.tuzoqTashla(H.oyinchilar[kim]), pauza,
  kabina: () => { H.kabina = !H.kabina; },
  ovoz: () => ayt(ovozAlmashtir() ? 'OVOZ YOQILDI' : 'OVOZ O\'CHIRILDI'),
});

// ── Samolyot ──
function uchuvchilarniYangila(dt) {
  for (const m of H.oyinchilar) {
    if (H.holat !== 'parvoz') return;
    if (m.tirik) meniYangila(m, dt);
    else if ((m.qaytish -= dt) <= 0) {               // sherigining yonidan qaytadi
      const s = tiriklar()[0], p = s.obj.position, x = p.x + Math.cos(s.yaw) * 60, z = p.z - Math.sin(s.yaw) * 60;
      joyla(m, x, Math.max(p.y + 30, yer(x, z) + 120), z, s.yaw);
      m.jon = 60;
      ayt('QAYTDINGIZ!', 2, [m]);
    }
  }
}
function meniYangila(men, dt) {
  const { kir } = men;
  const s = Math.min(1, dt * 3);
  men.yaw -= kir.x * SOZLAMA.burilish * dt;
  men.pitch += (-kir.y - men.pitch) * s;
  men.roll += (-kir.x * 1.1 - men.roll) * s;
  men.obj.rotation.set(men.pitch, men.yaw, men.roll, 'YXZ');

  // Forsaj quvvat yeydi. Tugasa, 30% tiklanguncha ishlamaydi.
  const forsaj = kir.forsaj && !men.qizigan;
  men.quvvat = Math.min(100, men.quvvat + (forsaj ? -SOZLAMA.forsajSarfi : SOZLAMA.forsajTiklanishi) * dt);
  if (men.quvvat <= 0) men.qizigan = true; else if (men.quvvat > 30) men.qizigan = false;
  const maqsad = forsaj ? SOZLAMA.forsaj : kir.tormoz ? SOZLAMA.tormoz : SOZLAMA.tezlik;
  men.tezlik += (maqsad - men.tezlik) * Math.min(1, dt * 1.2);

  const old = oldinga(men.obj.quaternion), p = men.obj.position;
  p.addScaledVector(old, men.tezlik * dt);
  p.y = Math.min(p.y, 1200);
  if (forsaj) J.uchqun(p.clone().addScaledVector(old, -10), 'olov', 4, .3);
  if (men.jon < 35) J.uchqun(p.clone().addScaledVector(old, -8), 'tutun', 5, .6);     // shikastlangan
  if (p.y < yer(p.x, p.z) + 3) return J.yiqil(men, 'Samolyot yerga urildi.');

  // Nishon: halqada — navbatdagisi, jangda — burun yo'nalishiga eng yaqini
  men.nishon = null;
  let engKichik = Infinity;
  if (H.nishonlar[0]?.tur === 'halqa') men.nishon = H.nishonlar[0];
  else for (const n of H.nishonlar) {
    const b = old.angleTo(n.obj.position.clone().sub(p));
    if (b < engKichik) { engKichik = b; men.nishon = n; }
  }

  men.kut -= dt;
  if (kir.otish && men.kut <= 0) {
    men.kut = .08;
    let yon = old;
    if (men.nishon && men.nishon.tur !== 'halqa') {                  // mo'ljalga yengil yordam: 5 gradus
      const t = J.oldindan(p, men.nishon).sub(p).normalize();
      if (old.angleTo(t) < .09) yon = t;
    }
    J.oqOt(p.clone().addScaledVector(old, 10), yon, true);
  }
}

// Dushman raketasi yaqinlashsa, ogohlantiradi
let signal = 0;
function raketaSignali(dt) {
  if ((signal -= dt) > 0 || !H.oqlar.some(o => o.raketa && !o.meniki && !o.aldandi)) return;
  signal = .4;
  OVOZ.xavf();
}

// ── Kamera: har uchuvchi uchun alohida ──
function kameraniQoy(men, dt, nisbat) {
  const o = men.obj, kabina = H.kabina && H.holat === 'parvoz' && men.tirik;
  for (const m of H.oyinchilar) m.obj.visible = m.tirik && !(kabina && m === men);
  if (kabina) {
    kamera.position.copy(o.position).add(V(0, 2, -4).applyQuaternion(o.quaternion));
    kamera.quaternion.copy(o.quaternion);
  } else {
    const yon = new THREE.Quaternion().setFromEuler(new THREE.Euler(men.pitch * .8, men.yaw, men.roll * .25, 'YXZ'));
    men.kam.slerp(yon, Math.min(1, dt * 6));
    kamera.quaternion.copy(men.kam);
    kamera.position.copy(o.position).add(V(0, 9, 34).applyQuaternion(men.kam));
    kamera.position.y = Math.max(kamera.position.y, yer(kamera.position.x, kamera.position.z) + 4);
  }
  const k = men.silkinish * 2.5;
  kamera.position.add(V(rnd(-k, k), rnd(-k, k), rnd(-k, k)));
  men.silkinish = Math.max(0, men.silkinish - dt * 1.8);
  kamera.aspect = nisbat;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
}

// Ekranni uchuvchilar soniga bo'lib chizadi
const olcham = new THREE.Vector2();
function chiz(dt) {
  const n = H.oyinchilar.length;
  render.getSize(olcham);
  hudTozala();
  render.setScissorTest(n > 1);
  H.oyinchilar.forEach((m, i) => {
    const x = Math.round(olcham.x * i / n), eni = Math.round(olcham.x * (i + 1) / n) - x;
    render.setViewport(x, 0, eni, olcham.y);
    render.setScissor(x, 0, eni, olcham.y);
    kameraniQoy(m, dt, eni / olcham.y);
    yerniYangila(m.obj.position, i);
    render.render(sahna, kamera);
    hudChiz(m, hud.width * i / n, hud.width / n);
  });
}

// ── Asosiy sikl ──
function qadam(dt) {
  if (H.holat === 'pauza') return;
  kirishniYangila(dt);
  for (const ish of [uchuvchilarniYangila, J.nishonlarniYangila, J.oqlarniYangila, J.qutilarniYangila, raketaSignali])
    if (H.holat === 'parvoz') ish(dt);
  J.uchqunlarniYangila(dt);
  for (const m of H.oyinchilar) { m.zarba -= dt; m.xabarVaqti -= dt; }
}
let oldingi = performance.now();
render.setAnimationLoop(hozir => {
  const dt = Math.min(.05, Math.max(0, (hozir - oldingi) / 1000));
  oldingi = hozir;
  qadam(dt);
  motorOvozi(H.oyinchilar, H.holat === 'parvoz');
  chiz(H.holat === 'pauza' ? 0 : dt);
});

osmonniSozla(BOSQICHLAR[0].osmon, BOSQICHLAR[0].yorug);
boshMenyu();

// Brauzer konsolida (F12) tajriba qilish uchun: oyin.H.oyinchilar[0].jon = 999
window.oyin = { H, SOZLAMA, qadam };
