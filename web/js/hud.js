// ───────────── HUD: ekrandagi yozuvlar, mo'ljal, radar ─────────────
import { BOSQICHLAR } from './sozlama.js';
import { H, tiriklar, oldinga } from './holat.js';
import { hud, kamera, yer } from './dunyo.js';
import { oldindan } from './jang.js';

const c = hud.getContext('2d');
const RANG = { matn: '#e6f4ea', qora: '#10202b', yashil: '#7fe0a0', sariq: '#ffd23e', qizil: '#ff5a45', kok: '#6cc4f0' };

let eni = 0;                                        // hozir chizilayotgan qismning eni
function ekranda(p) {
  const v = p.clone().project(kamera);
  return { x: (v.x + 1) / 2 * eni, y: (1 - v.y) / 2 * hud.height, old: v.z < 1 };
}
function yoz(matn, x, y, tekis = 'left', rang = RANG.matn) {
  c.textAlign = tekis;
  c.fillStyle = RANG.qora; c.fillText(matn, x + 2, y + 2);
  c.fillStyle = rang; c.fillText(matn, x, y);
}
function chizgi(x, y, eni, foiz, rang) {            // jon va quvvat chizig'i
  c.fillStyle = RANG.qora + 'b0'; c.fillRect(x - 2, y - 2, eni + 4, 12);
  c.fillStyle = rang; c.fillRect(x, y, eni * Math.max(0, Math.min(1, foiz)), 8);
}
function kvadrat(x, y, r, rang) { c.strokeStyle = rang; c.strokeRect(x - r, y - r, r * 2, r * 2); }

function kabinaPaneli(w, h) {
  c.fillStyle = '#22323d';
  c.beginPath();
  [[0, h], [0, h * .84], [w * .3, h * .76], [w * .7, h * .76], [w, h * .84], [w, h]].forEach(([x, y]) => c.lineTo(x, y));
  c.fill();
  c.fillRect(w * .08, 0, 12, h); c.fillRect(w * .92 - 12, 0, 12, h);
}

function radar(men, x, y, r) {                        // tepasi — samolyot burni qaragan tomon
  const p = men.obj.position, uzoqlik = 2500, cos = Math.cos(men.yaw), sin = Math.sin(men.yaw);
  c.fillStyle = RANG.qora + '90'; c.strokeStyle = RANG.yashil; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  const nuqta = (q, rang, k) => {
    const dx = q.x - p.x, dz = q.z - p.z;
    let rx = (dx * cos - dz * sin) / uzoqlik, ry = (dx * sin + dz * cos) / uzoqlik;
    const l = Math.hypot(rx, ry);
    if (l > 1) { rx /= l; ry /= l; }                // uzoqdagilar chetida turadi
    c.fillStyle = rang; c.fillRect(x + rx * r - k, y + ry * r - k, k * 2, k * 2);
  };
  if (H.baza) nuqta(H.baza.obj.position, RANG.kok, 5);
  for (const k of H.qutilar) nuqta(k.obj.position, RANG.yashil, 2);
  for (const n of H.nishonlar) nuqta(n.obj.position, n === men.nishon ? RANG.sariq : RANG.qizil, n.tur === 'kema' ? 5 : 3);
  for (const o of H.oqlar) if (o.raketa && !o.meniki) nuqta(o.obj.position, '#ffffff', 2);
  for (const m of tiriklar()) if (m !== men) nuqta(m.obj.position, RANG.kok, 4);        // sherik
  c.fillStyle = RANG.matn; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x - 4, y + 5); c.lineTo(x + 4, y + 5); c.fill();
}

function strelka(p, w, h) {                         // nishon ekrandan tashqarida
  const q = p.clone().applyMatrix4(kamera.matrixWorldInverse), a = Math.atan2(-q.y, q.x), r = Math.min(w, h) * .3;
  c.save();
  c.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.rotate(a);
  c.fillStyle = RANG.sariq;
  c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -11); c.lineTo(-10, 11); c.fill();
  c.restore();
}

export const hudTozala = () => c.clearRect(0, 0, hud.width, hud.height);

// Bitta uchuvchining ekranini chizadi: x0 — boshlanish joyi, w — eni
export function hudChiz(men, x0, w) {
  if (H.holat !== 'parvoz') return;
  eni = w;
  c.save();
  c.beginPath(); c.rect(x0, 0, w, hud.height); c.clip();
  c.translate(x0, 0);
  if (men.tirik) asboblar(men, w, hud.height);
  else {
    c.font = 'bold 18px "Courier New", monospace';
    yoz('SAMOLYOTINGIZ YIQILDI', w / 2, hud.height * .4, 'center', RANG.qizil);
    yoz(`${Math.ceil(men.qaytish)} soniyadan keyin qaytasiz`, w / 2, hud.height * .4 + 28, 'center');
  }
  c.restore();
  if (x0 > 0) { c.fillStyle = RANG.qora; c.fillRect(x0 - 3, 0, 6, hud.height); }     // o'rtadagi chiziq
}

function asboblar(men, w, h) {
  const { nishon, kir } = men, p = men.obj.position;
  const tor = w < 760;                              // telefon ekrani
  c.font = `bold ${tor ? 13 : 16}px "Courier New", monospace`;
  if (H.kabina) kabinaPaneli(w, h);
  if (men.zarba > 0) { c.fillStyle = `rgba(255,60,40,${men.zarba})`; c.fillRect(0, 0, w, h); }

  const b = BOSQICHLAR[H.bosqich], jami = Object.values(b.nishonlar).reduce((a, x) => a + x, 0);
  yoz(`TEZLIK ${Math.round(men.tezlik * 3.6)} km/soat`, 16, 28);
  yoz(`BALANDLIK ${Math.round(p.y - yer(p.x, p.z))} m`, 16, 50);
  yoz('FORSAJ', 16, 72); chizgi(tor ? 70 : 86, 64, 80, men.quvvat / 100, men.qizigan ? RANG.qizil : RANG.kok);
  radar(men, 70, 142, 52);

  yoz(`JON ${Math.max(0, Math.ceil(men.jon))}`, w - 16, 28, 'right'); chizgi(w - 116, 36, 100, men.jon / 100, men.jon < 35 ? RANG.qizil : RANG.yashil);
  yoz(`RAKETA ${men.raketa}`, w - 16, 66, 'right');
  yoz(`TUZOQ ${men.tuzoq}`, w - 16, 88, 'right');
  yoz(`OCHKO ${H.ochko}`, w - 16, 110, 'right', RANG.sariq);

  let y = tor ? h * .3 : 28;
  yoz(`${b.nom}: ${jami - H.nishonlar.length}/${jami}`, w / 2, y, 'center');
  if (H.baza) { yoz(`BAZA ${H.baza.jon}%`, w / 2, y += 22, 'center', H.baza.jon < 50 ? RANG.qizil : RANG.kok); }
  const kema = H.nishonlar.find(n => n.tur === 'kema');
  if (kema) chizgi(w / 2 - 110, y + 12, 220, kema.jon / kema.toliq, RANG.qizil);
  if (men.xabarVaqti > 0) yoz(men.xabar, w / 2, y + 64, 'center', RANG.sariq);

  c.lineWidth = 3;
  const m = ekranda(p.clone().addScaledVector(oldinga(men.obj.quaternion), 800));     // mo'ljal
  kvadrat(m.x, m.y, 12, RANG.yashil); kvadrat(m.x, m.y, 1, RANG.yashil);

  for (const m of tiriklar()) {                                  // sherik qayerda
    if (m === men) continue;
    const e = ekranda(m.obj.position);
    if (e.old) yoz(`▼ ${m.raqam + 1}-UCHUVCHI`, e.x, e.y - 18, 'center', RANG.kok);
  }
  if (H.oyinchilar.length > 1) yoz(`${men.raqam + 1}-UCHUVCHI`, 16, h - 20, 'left', RANG.kok);

  for (const n of H.nishonlar) {
    const e = ekranda(n.obj.position), asosiy = n === nishon;
    if (n.tur === 'halqa' && !asosiy) continue;
    if (e.old && e.x > 20 && e.x < w - 20 && e.y > 60 && e.y < h - 20) {
      const masofa = n.obj.position.distanceTo(p);
      kvadrat(e.x, e.y, 16, asosiy ? RANG.sariq : RANG.qizil);
      if (asosiy) yoz(`${Math.round(masofa)} m`, e.x, e.y + 36, 'center');
      if (asosiy && n.tur !== 'halqa' && masofa < 1300) {                             // shu doiraga otsangiz tegadi
        const o = ekranda(oldindan(p, n));
        c.strokeStyle = RANG.sariq; c.beginPath(); c.arc(o.x, o.y, 7, 0, 7); c.stroke();
      }
    } else if (asosiy) strelka(n.obj.position, w, h);
  }
  if (kir.joy) {
    c.strokeStyle = RANG.matn;
    c.beginPath(); c.arc(kir.joy.x0, kir.joy.y0, 60, 0, 7); c.stroke();
    c.beginPath(); c.arc(kir.joy.x0 + kir.x * 60, kir.joy.y0 + kir.y * 60, 22, 0, 7); c.stroke();
  }
}
