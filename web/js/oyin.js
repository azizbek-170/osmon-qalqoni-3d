// ───────────── ASOSIY FAYL: yuklash, menyu, bosqichlar, samolyot, sikl ─────────────
import * as THREE from 'three';
import { SOZLAMA, BOSQICHLAR, USLUBLAR, SIFATLAR } from './sozlama.js';
import { H, V, oldinga, uchuvchiYasa, tiriklar, ayt } from './holat.js';
import * as D from './dunyo.js';
import * as M from './modellar.js';
import * as J from './jang.js';
import * as K from './kamera.js';
import { fizikaTayyor, fizikaYangila, samolyotQosh } from './fizika.js';
import { effektlarniYukla, effektlarniYangila, isit, olovYasa, tutun, effekt } from './effekt.js';
import { kadrgaChiz, ekranga } from './uslub.js';
import { kirlar, sensor, amallar, kirishniYangila, tugmalarniQoyVor } from './boshqaruv.js';
import { hudChiz, hudTozala, hudKino } from './hud.js';
import { OVOZ, ovozniYoq, ovozAlmashtir, motorOvozi, musiqaYukla, musiqaKuchi } from './ovoz.js';
import { TIL } from './til.js';

const VIDEO_TIL = TIL === 'uz' ? '' : '_' + TIL;      // videodagi yozuv ham tanlangan tilda

const $ = id => document.getElementById(id), { sahna, kamera, render, yer, balandlik } = D;
const KIRISH = 3.8;                                  // kirish kadrlari uzunligi, soniya
H.chaqnash = 0;

// ── Uchuvchilar ──
let uchuvchilar = [];
function uchuvchilarniYasa() {
  uchuvchilar = ['burgut', 'burgut2'].map((model, i) => {
    const m = uchuvchiYasa(i, M.modelYasa(model), kirlar[i]);
    m.model = model;
    m.olov = olovYasa(m.obj, [[-.92, .05, 7.2], [.92, .05, 7.2]], 11);
    m.soya = D.soyaYasa(17, 20);
    m.soya.visible = false; m.izKut = 0;
    return m;
  });
}
function sonniTanla(n) {                             // 1 yoki 2 kishi
  uchuvchilar.forEach(m => { sahna.remove(m.obj); m.soya.visible = false; });
  H.oyinchilar = uchuvchilar.slice(0, n);
  for (const m of H.oyinchilar) { m.obj.userData.sifatlash(D.sifat); sahna.add(m.obj); }
  menyuUchishi();
}

// ── Brauzerda saqlanadigan narsalar: rekord, uslub, sifat ──
const KALIT = 'osmon-qalqoni-rekord';
const oqi = k => { try { return localStorage.getItem(k); } catch { return null; } };
const saqla = (k, q) => { try { localStorage.setItem(k, q); } catch { /* saqlanmasa ham o'yin davom etadi */ } };
H.rekord = Number(oqi(KALIT)) || 0;
function rekordniTekshir() {
  if (H.ochko <= H.rekord) return `Ochko: ${H.ochko}   Rekord: ${H.rekord}`;
  H.rekord = H.ochko;
  saqla(KALIT, H.rekord);
  return `YANGI REKORD: ${H.ochko}!`;
}

// ── Sifat: AVTO kuchsiz kompyuterda o'zi pasayadi ──
let avto = true, sekin = 0, olchov = 0;
function avtoSifat() {
  const gl = render.getContext(), k = gl.getExtension('WEBGL_debug_renderer_info'), nom = k ? String(gl.getParameter(k.UNMASKED_RENDERER_WEBGL)) : '';
  if (sensor || /Intel(?!.*(Arc|Iris))|SwiftShader|Basic Render|llvmpipe|Mali|Adreno/i.test(nom)) return 2;
  return /NVIDIA|GeForce|RTX|Radeon RX|Arc|Apple M/i.test(nom) ? 0 : 1;
}
function sifatTanla(i) {                             // 0 — AVTO, 1 — PAST, 2 — O'RTA, 3 — YUQORI
  avto = i === 0; sekin = olchov = 0;
  D.sifatQoy(avto ? avtoSifat() : 3 - i);
}
function tezlikniKuzat(dt) {
  if (!avto || D.sifat === 2 || H.holat !== 'parvoz') return;
  olchov += dt;
  if (dt > .03) sekin += dt;
  if (olchov < 4) return;
  if (sekin / olchov > .5) { D.sifatQoy(D.sifat + 1); ayt('SIFAT PASAYTIRILDI', 2); }
  sekin = olchov = 0;
}

// ── Oynalar ──
function oynaOch(sarlavha, matn, tugma, bosilganda, { menyu = false, video = 0, grafik = false } = {}) {
  $('sarlavha').textContent = sarlavha;
  $('matn').textContent = matn;
  $('boshla').textContent = tugma;
  $('boshla').onclick = () => { ovozniYoq(); bosilganda(); };
  $('tanlovlar').hidden = !menyu;
  $('oyinchilar').hidden = sensor;                   // telefonda ikki kishiga joy yetmaydi
  const v = $('reja');
  v.hidden = !video;
  if (video) { v.src = `video/bosqich${video}${VIDEO_TIL}.webm`; v.play().catch(() => { /* video ochilmasa, matn yetadi */ }); } else v.pause();
  $('grafik').hidden = !grafik;
  if (grafik) grafikChiz();
  $('boshla').hidden = $('oyna').hidden = false;
  document.body.classList.remove('oyinda');
}
function oynaYop() { $('oyna').hidden = true; $('reja').pause(); document.body.classList.add('oyinda'); document.activeElement?.blur(); }
function boshMenyu() {
  H.bosqich = 0; H.ochko = 0;
  oynaOch('OSMON QALQONI', '', 'BOSHLASH', bosqichOynasi, { menyu: true });
  yoriqnoma();
}
function yoriqnoma() {
  $('matn').textContent = (H.oyinchilar.length > 1
    ? `1-uchuvchi: WASD — yo'nalish · Bo'shliq — to'p · F — raketa\nE — tuzoq · Shift — forsaj · Q — tormoz\n\n` +
      `2-uchuvchi: strelkalar — yo'nalish · K — to'p · L — raketa\nI — tuzoq · J — forsaj · U — tormoz`
    : sensor ? 'Chapda barmoq bilan boshqarasiz, o\'ngda tugmalar.'
      : 'Sichqoncha yoki WASD — yo\'nalish\nChap tugma / Bo\'shliq — to\'p · O\'ng tugma / F — raketa\nE — tuzoq · Shift — forsaj · Q — tormoz\nV — kabina · N — uslub · P — pauza · M — ovoz') + `\n\nRekord: ${H.rekord}`;
}
function bosqichOynasi() {
  const b = BOSQICHLAR[H.bosqich];
  H.bosqichOchkosi = H.ochko;                        // yutqazsa, ochko shu songa qaytadi
  if (H.osmon !== b) { H.osmon = b; D.osmonniSozla(b); menyuUchishi(); }
  oynaOch(`${H.bosqich + 1}. ${b.nom}`, b.matn, 'UCHISH', bosqichniBoshla, { video: H.bosqich + 1 });
}
function pauza() {
  if (H.holat === 'parvoz') {
    H.holat = 'pauza';
    tugmalarniQoyVor();
    oynaOch('PAUZA', 'Biroz dam oling.', 'DAVOM ETISH', pauza);
    musiqaKuchi(.4);
  } else if (H.holat === 'pauza') {
    H.holat = 'parvoz';
    oynaYop(); musiqaKuchi(.75);
  }
}
function tanlov(id, nomlar, boshi, tanlanganda) {    // tugmalar qatori: bittasi tanlangan bo'ladi
  const joy = $(id), t = nomlar.map((nom, i) => { const b = document.createElement('button'); b.textContent = nom; b.onclick = () => qoy(i); joy.append(b); return b; });
  const qoy = i => { t.forEach((b, k) => { b.classList.toggle('tanlangan', k === i); b.setAttribute('aria-pressed', k === i); }); tanlanganda(i); };
  qoy(boshi);
  return qoy;
}
// Natija grafigi: bosqich davomida balandlik va jon
function grafikChiz() {
  const c = $('grafik'), g = c.getContext('2d'), w = c.width, h = c.height, t = H.tarix;
  g.clearRect(0, 0, w, h);
  if (t.length < 2) { c.hidden = true; return; }
  const eng = Math.max(100, ...t.map(q => q.b)), X = i => 8 + i / (t.length - 1) * (w - 16), Y = k => h - 26 - k * (h - 56);
  const yol = f => { g.beginPath(); t.forEach((q, i) => g.lineTo(X(i), Y(f(q)))); };
  yol(q => q.b / eng); g.lineTo(X(t.length - 1), h - 26); g.lineTo(8, h - 26); g.fillStyle = '#7cc8f540'; g.fill();
  g.lineWidth = 2; g.strokeStyle = '#7cc8f5'; yol(q => q.b / eng); g.stroke();
  g.strokeStyle = '#7fe8b4'; g.lineWidth = 3; yol(q => q.j / 100); g.stroke();
  g.font = '600 15px Bahnschrift, "Segoe UI", sans-serif';
  g.fillStyle = '#7cc8f5'; g.fillText(`Balandlik (eng ko'pi ${Math.round(eng)} m)`, 10, 18);
  g.fillStyle = '#7fe8b4'; g.textAlign = 'right'; g.fillText('Jon', w - 10, 18);
  g.fillStyle = '#c4d2d8'; g.fillText(`${Math.round(t.length / 2)} soniya`, w - 10, h - 7); g.textAlign = 'left';
}

// ── Bosqich ──
function bazaJoyi() {                                // tekisroq quruqlik qidiradi
  for (let r = 0; r < 3000; r += 60) for (const x of [r, -r]) {
    const h = balandlik(x, -500);
    if (h > 15 && h < 70) return V(x, h + 1, -500);
  }
  return V(0, yer(0, -500) + 6, -500);
}
function joyla(m, x, y, z, yaw) {                    // uchuvchini havoga qo'yadi
  Object.assign(m, { yaw, pitch: 0, roll: 0, tezlik: SOZLAMA.tezlik, quvvat: 100, qizigan: false, kut: 0, tirik: true, nishon: null, zarba: 0, silkinish: 0, xabarVaqti: 0 });
  m.obj.position.set(x, y, z);
  m.obj.rotation.set(0, yaw, 0, 'YXZ');
  m.kam.copy(m.obj.quaternion);
}
function menyuUchishi() {                            // menyu orqasida tinch uchib turadi
  J.tozala();
  if (H.baza) { sahna.remove(H.baza.obj); H.baza = null; }
  D.ochiqJoyQoy(null);
  H.oyinchilar.forEach((m, i) => joyla(m, i * 26, yer(0, 0) + 170, i * 16, 0));
  K.kinoBoshla();
}
let kirishVaqti = 0, boshJoy = [];
function bosqichniBoshla() {
  const b = BOSQICHLAR[H.bosqich];
  menyuUchishi();
  if (H.osmon !== b) { H.osmon = b; D.osmonniSozla(b); }
  if (b.baza) {
    H.baza = { obj: M.modelYasa('baza'), jon: 100 };
    H.baza.obj.position.copy(bazaJoyi());
    sahna.add(H.baza.obj);
    D.ochiqJoyQoy(H.baza.obj.position);
  }
  H.ochko = H.bosqichOchkosi; H.tarix = []; H.yakun = null; H.chaqnash = 0;
  const markaz = H.baza?.obj.position.x ?? 0;
  boshJoy = H.oyinchilar.map((m, i) => {
    const x = markaz + i * 60;
    joyla(m, x, yer(x, 0) + 200, 0, 0);
    Object.assign(m, { jon: 100, raketa: SOZLAMA.raketalar, tuzoq: SOZLAMA.tuzoqlar });
    samolyotQosh(m.obj);
    return m.obj.position.clone();
  });
  for (const [tur, soni] of Object.entries(b.nishonlar)) for (let i = 0; i < soni; i++) J.nishonQosh(tur, i);

  tugmalarniQoyVor();
  H.holat = 'kirish'; kirishVaqti = 0;
  oynaYop(); musiqaKuchi(1);
}
function parvozniBoshla() {
  H.oyinchilar.forEach((m, i) => { m.obj.position.copy(boshJoy[i]); m.kam.copy(m.obj.quaternion); });
  H.holat = 'parvoz';
  musiqaKuchi(.75);
  ayt(BOSQICHLAR[H.bosqich].nom);
}
H.tugat = (yutdi, sabab) => {                        // avval yakuniy kadrlar, keyin natija oynasi
  if (H.holat !== 'parvoz') return;
  H.holat = 'tugash';
  tugmalarniQoyVor();
  const kim = tiriklar()[0] ?? H.oyinchilar[0], kema = 'kema' in BOSQICHLAR[H.bosqich].nishonlar;
  H.yakun = { yutdi, sabab, kim, joy: (H.baza && !yutdi && H.baza.jon <= 0 ? H.baza.obj : kim.obj).position.clone(), qoldi: yutdi ? (kema ? 6 : 4) : 3.2, mushak: .3 };
  musiqaKuchi(1);
};
function natija() {
  const { yutdi, sabab } = H.yakun;
  H.holat = 'menyu';
  if (!yutdi) {
    oynaOch('MAG\'LUBIYAT', `${sabab}\n${rekordniTekshir()}`, 'QAYTADAN', bosqichniBoshla, { grafik: true });
    menyuUchishi();
    return;
  }
  const bonus = H.oyinchilar.reduce((j, m) => j + Math.round(Math.max(0, m.jon)) * 2 + m.raketa * 10, 0);    // omon qolgan jon va raketa uchun
  H.ochko += bonus;
  H.bosqich++;
  if (H.bosqich < BOSQICHLAR.length) {
    H.bosqichOchkosi = H.ochko;
    oynaOch('BOSQICH O\'TILDI!', `Bonus: +${bonus}\n${rekordniTekshir()}`, 'KEYINGISI', bosqichOynasi, { grafik: true });
  } else oynaOch('G\'ALABA!', `Osmon tinch. Barcha bosqichlardan o'tdingiz!\nBonus: +${bonus}\n${rekordniTekshir()}`, 'BOSH MENYU', boshMenyu, { grafik: true });
  menyuUchishi();
}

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
const YON = V();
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
  men.olov(dt, forsaj ? 1 : kir.tormoz ? .12 : .38);
  if ((men.izKut -= dt) < 0) {
    men.izKut = .035;
    if (Math.abs(kir.x) > .6 || kir.y > .6) for (const x of [-7.6, 7.6]) tutun('iz', YON.set(x, .1, 3).applyMatrix4(men.obj.matrixWorld), null, 1, .8);      // qanot uchidagi bug' izi
    if (men.jon < 35) tutun('qora', YON.copy(p).addScaledVector(old, -8), null, 3.5, 1.2);                       // shikastlangan
  }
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
function tinchUch(m, dt) {                           // menyu va g'alaba kadrlarida o'zi uchadi
  const p = m.obj.position, oldi = yer(p.x - Math.sin(m.yaw) * 260, p.z - Math.cos(m.yaw) * 260), s = Math.min(1, dt * 1.5);
  m.roll += (-m.roll) * s; m.pitch += (-m.pitch) * s;
  m.obj.rotation.set(m.pitch, m.yaw, m.roll + Math.sin(performance.now() / 1400) * .06, 'YXZ');
  p.x -= Math.sin(m.yaw) * m.tezlik * dt; p.z -= Math.cos(m.yaw) * m.tezlik * dt;
  p.y += (Math.max(oldi, yer(p.x, p.z)) + 170 + m.raqam * 6 - p.y) * Math.min(1, dt * .8);
  m.olov(dt, .5);
}

// Dushman raketasi yaqinlashsa, ogohlantiradi
let signal = 0;
function raketaSignali(dt) {
  if ((signal -= dt) > 0 || !H.oqlar.some(o => o.raketa && !o.meniki && !o.aldandi)) return;
  signal = .4;
  OVOZ.xavf();
}

// ── Chizish: kino kadri yoki uchuvchilar soniga bo'lingan ekran ──
const olcham = new THREE.Vector2();
let parda = 0;
function chiz(dt) {
  const kino = H.holat !== 'parvoz' && H.holat !== 'pauza', n = kino ? 1 : H.oyinchilar.length;
  render.getSize(olcham);
  hudTozala();
  for (const m of H.oyinchilar) { if (m.tirik) D.soyaQoy(m.soya, m.obj.position, m.yaw); else m.soya.visible = false; }
  for (let i = 0; i < n; i++) {
    const m = H.oyinchilar[i], x = Math.round(olcham.x * i / n), eni = Math.round(olcham.x * (i + 1) / n) - x, nisbat = eni / olcham.y;
    if (H.holat === 'menyu') K.menyuKamerasi(dt, nisbat);
    else if (H.holat === 'kirish') K.kirishKamerasi(kirishVaqti, KIRISH, nisbat);
    else if (H.holat === 'tugash') K.yakunKamerasi(H.yakun, dt, nisbat);
    else K.uchuvchiKamerasi(m, dt, nisbat);
    D.yerniYangila(kamera.position, i);
    kadrgaChiz(sahna, kamera, x, eni, H.uslub);
    if (!kino) hudChiz(m, D.hudOlcham.w * i / n, D.hudOlcham.w / n);
  }
  const pardali = H.holat === 'kirish' || H.holat === 'tugash';
  parda += ((pardali ? 1 : 0) - parda) * Math.min(1, dt * 5);
  const tez = n === 1 && H.holat === 'parvoz' ? Math.max(0, (H.oyinchilar[0].tezlik - 150) / 70) : 0;
  ekranga({ uslub: H.uslub, parda: pardali ? 1 : 0, tez, chaqnash: H.chaqnash }, dt);
  const b = BOSQICHLAR[H.bosqich];
  if (H.holat === 'kirish') hudKino(parda, H.chaqnash, b.nom, sensor ? 'O\'tkazish: ekranga tegining' : 'O\'tkazish: Bo\'shliq');
  else hudKino(parda, H.chaqnash);
}

// ── Asosiy sikl ──
function qadam(haqiqiy) {
  if (H.holat === 'pauza') return;
  let dt = haqiqiy;
  if (H.holat === 'tugash') {                        // g'alaba lahzasi sekin ko'rsatiladi
    const y = H.yakun;
    if (y.qoldi > 2.6) dt *= .45;
    if ((y.qoldi -= haqiqiy) <= 0) return natija();
    if (y.yutdi) {
      if ((y.mushak -= haqiqiy) < 0) { y.mushak = .5; effekt('mushak', y.kim.obj.position.clone().add(V((Math.random() - .5) * 260, 40 + Math.random() * 90, (Math.random() - .5) * 260)), 150, { kuch: 1 }); }
    }
  }
  kirishniYangila(dt);
  if (H.holat === 'kirish') {
    kirishVaqti += haqiqiy;
    const q = KIRISH - kirishVaqti;
    H.oyinchilar.forEach((m, i) => { m.obj.position.copy(boshJoy[i]); m.obj.position.z += Math.max(0, q) * SOZLAMA.tezlik; m.obj.position.y = Math.max(boshJoy[i].y, yer(m.obj.position.x, m.obj.position.z) + 60); m.olov(dt, .6); });
    for (const n of H.nishonlar) n.olov?.(dt, .5);
    if (q <= 0) parvozniBoshla();
  } else if (H.holat === 'menyu') for (const m of H.oyinchilar) tinchUch(m, dt);
  else if (H.holat === 'tugash') for (const m of tiriklar()) tinchUch(m, dt);
  for (const ish of [uchuvchilarniYangila, J.nishonlarniYangila, J.oqlarniYangila, J.qutilarniYangila, raketaSignali])
    if (H.holat === 'parvoz') ish(dt);
  J.navbatniYangila(dt);
  fizikaYangila(dt);
  J.oqlarniChiz();
  effektlarniYangila(dt, olcham.y || 600, haqiqiy);
  D.dunyoVaqti(dt);
  H.chaqnash = Math.max(0, H.chaqnash - haqiqiy * 1.4);
  if (H.holat === 'parvoz' && (H.tarixKut = (H.tarixKut ?? 0) - dt) <= 0) {
    const m = tiriklar()[0], p = m.obj.position;
    H.tarixKut = .5; H.tarix.push({ b: p.y - yer(p.x, p.z), j: Math.max(0, m.jon) });
  }
  for (const m of H.oyinchilar) { m.zarba -= dt; m.xabarVaqti -= dt; }
}

amallar({
  raketa: kim => J.raketaOt(H.oyinchilar[kim]), tuzoq: kim => J.tuzoqTashla(H.oyinchilar[kim]), pauza,
  kabina: () => { H.kabina = !H.kabina; },
  uslub: () => { uslubQoy?.((H.uslub + 1) % USLUBLAR.length); ayt(`USLUB: ${USLUBLAR[H.uslub]}`, 1.5); },
  ovoz: () => ayt(ovozAlmashtir() ? 'OVOZ YOQILDI' : 'OVOZ O\'CHIRILDI'),
});
let uslubQoy = null;
const otkaz = e => { if (H.holat === 'kirish' && kirishVaqti > .3 && (e.type === 'pointerdown' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); parvozniBoshla(); tugmalarniQoyVor(); } };
addEventListener('keydown', otkaz, true);
addEventListener('pointerdown', otkaz, true);

async function boshla() {
  try {
    await Promise.all([M.modellarniYukla(), effektlarniYukla(), fizikaTayyor(), musiqaYukla()]);
  } catch (xato) {
    console.error(xato);
    $('matn').textContent = 'O\'yin fayllari ochilmadi. Sahifani yangilang yoki main.py orqali ishga tushiring.';
    return;
  }
  uchuvchilarniYasa();
  H.osmon = BOSQICHLAR[0];
  const sifatBoshi = Math.max(0, Math.min(3, Number(oqi('osmon-qalqoni-sifat')) || 0));
  M.sifatniAyt(2);
  D.osmonniSozla(H.osmon);
  sifatTanla(sifatBoshi);
  tanlov('oyinchilar', ['BIR KISHI', 'IKKI KISHI'], 0, i => { sonniTanla(i + 1); yoriqnoma(); });
  tanlov('qiyinlik', ['OSON', 'O\'RTA', 'QIYIN'], 1, i => { H.qiyinlik = ['oson', 'orta', 'qiyin'][i]; });
  uslubQoy = tanlov('uslub', USLUBLAR, 0, i => { H.uslub = i; });
  tanlov('sifat', SIFATLAR, sifatBoshi, i => { sifatTanla(i); saqla('osmon-qalqoni-sifat', i); });
  boshMenyu();
  isit(() => chiz(0));
  $('yuklash').remove();

  let oldingi = performance.now();
  render.setAnimationLoop(hozir => {
    const xom = Math.max(0, (hozir - oldingi) / 1000), dt = Math.min(.05, xom);
    oldingi = hozir;
    if (xom < .5) tezlikniKuzat(xom);
    qadam(dt);
    motorOvozi(H.oyinchilar, H.holat === 'parvoz' || H.holat === 'kirish');
    chiz(H.holat === 'pauza' ? 0 : dt);
  });
}
boshla();

// Brauzer konsolida (F12) tajriba qilish uchun: oyin.H.oyinchilar[0].jon = 999
window.oyin = { H, SOZLAMA, qadam, chiz, dunyo: D, bosqichniBoshla, bosqichOynasi };
