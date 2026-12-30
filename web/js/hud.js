// ───────────── HUD: ekrandagi yozuvlar, mo'ljal, radar ─────────────
import { BOSQICHLAR } from './sozlama.js';
import { H, tiriklar, oldinga } from './holat.js';
import { hud, hudOlcham, kamera, yer } from './dunyo.js';
import { oldindan } from './jang.js';
import { togridan } from './uslub.js';

const c = hud.getContext('2d');
const RANG = { matn: '#eef6f4', qora: '#07131b', yashil: '#7fe8b4', sariq: '#ffd23e', qizil: '#ff5a45', kok: '#7cc8f5' };
const shrift = (k, qalin = 600) => `${qalin} ${k}px Bahnschrift, "Segoe UI", Roboto, sans-serif`;

let eni = 0;                                        // hozir chizilayotgan qismning eni
function ekranda(p) {
  const v = p.clone().project(kamera);
  return { x: (v.x + 1) / 2 * eni, y: (1 - v.y) / 2 * hudOlcham.h, old: v.z < 1 };
}
function yoz(matn, x, y, tekis = 'left', rang = RANG.matn) {
  c.textAlign = tekis;
  c.fillStyle = RANG.qora + 'c0'; c.fillText(matn, x + 1.5, y + 1.5);
  c.fillStyle = rang; c.fillText(matn, x, y);
}
function chizgi(x, y, eni, foiz, rang) {            // jon va quvvat chizig'i
  c.fillStyle = RANG.qora + 'a0'; c.fillRect(x - 1, y - 1, eni + 2, 8);
  c.fillStyle = rang; c.fillRect(x, y, eni * Math.max(0, Math.min(1, foiz)), 6);
}
function burchaklar(x, y, r, rang) {                // nishon ramkasi: faqat to'rt burchagi
  c.strokeStyle = rang; c.beginPath();
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(x + a * r, y + b * r * .45); c.lineTo(x + a * r, y + b * r); c.lineTo(x + a * r * .45, y + b * r); }
  c.stroke();
}

function kabinaPaneli(w, h) {
  const g = c.createLinearGradient(0, h * .76, 0, h);
  g.addColorStop(0, '#2b3740'); g.addColorStop(.08, '#141c22'); g.addColorStop(1, '#0a0f13');
  c.fillStyle = g;
  c.beginPath();
  [[0, h], [0, h * .86], [w * .3, h * .78], [w * .7, h * .78], [w, h * .86], [w, h]].forEach(([x, y]) => c.lineTo(x, y));
  c.fill();
  c.strokeStyle = '#10181e'; c.lineWidth = Math.max(10, w * .014);
  c.beginPath(); c.moveTo(w * .06, h); c.quadraticCurveTo(w * .1, h * .1, w * .3, 0); c.moveTo(w * .94, h); c.quadraticCurveTo(w * .9, h * .1, w * .7, 0); c.stroke();
}

function radar(men, x, y, r) {                        // tepasi — samolyot burni qaragan tomon
  const p = men.obj.position, uzoqlik = 2500, cos = Math.cos(men.yaw), sin = Math.sin(men.yaw);
  c.fillStyle = RANG.qora + '90'; c.strokeStyle = RANG.yashil + '90'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = RANG.yashil + '35'; c.beginPath(); c.arc(x, y, r / 2, 0, 7); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
  const nuqta = (q, rang, k) => {
    const dx = q.x - p.x, dz = q.z - p.z;
    let rx = (dx * cos - dz * sin) / uzoqlik, ry = (dx * sin + dz * cos) / uzoqlik;
    const l = Math.hypot(rx, ry);
    if (l > 1) { rx /= l; ry /= l; }                // uzoqdagilar chetida turadi
    c.fillStyle = rang; c.beginPath(); c.arc(x + rx * r, y + ry * r, k, 0, 7); c.fill();
  };
  if (H.baza) nuqta(H.baza.obj.position, RANG.kok, 5);
  for (const k of H.qutilar) nuqta(k.obj.position, RANG.yashil, 2.5);
  for (const n of H.nishonlar) nuqta(n.obj.position, n === men.nishon ? RANG.sariq : RANG.qizil, n.tur === 'kema' ? 6 : 3.5);
  for (const o of H.oqlar) if (o.raketa && !o.meniki) nuqta(o.p, '#ffffff', 2.5);
  for (const m of tiriklar()) if (m !== men) nuqta(m.obj.position, RANG.kok, 4);        // sherik
  c.fillStyle = RANG.matn; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x - 4.5, y + 5); c.lineTo(x + 4.5, y + 5); c.fill();
}

function strelka(p, w, h) {                         // nishon ekrandan tashqarida
  const q = p.clone().applyMatrix4(kamera.matrixWorldInverse), a = Math.atan2(-q.y, q.x), r = Math.min(w, h) * .3;
  c.save();
  c.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.rotate(a);
  c.fillStyle = RANG.sariq;
  c.beginPath(); c.moveTo(17, 0); c.lineTo(-9, -11); c.lineTo(-3, 0); c.lineTo(-9, 11); c.fill();
  c.restore();
}

let toza = false;
export function hudTozala() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!toza) c.clearRect(0, 0, hud.width, hud.height);
  toza = true;
  c.setTransform(hudOlcham.k, 0, 0, hudOlcham.k, 0, 0);
}
// Kino paytida: hoshiya, bosqich nomi. Oraliq kadrsiz chizilganda hoshiya va chaqnashni ham shu yer chizadi
export function hudKino(parda, chaqnash, nom = '', kichik = '') {
  const { w, h } = hudOlcham;
  if (togridan(H.uslub)) {
    if (parda > .01) { toza = false; c.fillStyle = '#000'; c.fillRect(0, 0, w, h * .11 * parda); c.fillRect(0, h * (1 - .11 * parda), w, h); }
    if (chaqnash > .01) { toza = false; c.fillStyle = `rgba(255,255,255,${chaqnash})`; c.fillRect(0, 0, w, h); }
  }
  if (!nom) return;
  toza = false;
  c.font = shrift(Math.min(54, w * .07), 700); yoz(nom, w / 2, h * .76, 'center', RANG.sariq);
  c.font = shrift(16, 400); yoz(kichik, w / 2, h * .76 + 30, 'center');
}

// Bitta uchuvchining ekranini chizadi: x0 — boshlanish joyi, w — eni
export function hudChiz(men, x0, w) {
  toza = false;
  const { h } = hudOlcham;
  eni = w;
  c.save();
  c.beginPath(); c.rect(x0, 0, w, h); c.clip();
  c.translate(x0, 0);
  if (men.tirik) asboblar(men, w, h);
  else {
    c.font = shrift(26, 700);
    yoz('SAMOLYOTINGIZ YIQILDI', w / 2, h * .4, 'center', RANG.qizil);
    c.font = shrift(17);
    yoz(`${Math.ceil(men.qaytish)} soniyadan keyin qaytasiz`, w / 2, h * .4 + 30, 'center');
  }
  c.restore();
  if (x0 > 0) { c.fillStyle = RANG.qora; c.fillRect(x0 - 2, 0, 4, h); }     // o'rtadagi chiziq
}

function asboblar(men, w, h) {
  const { nishon, kir } = men, p = men.obj.position;
  const tor = w < 760, k = tor ? 13 : 16;            // tor — telefon ekrani
  if (H.kabina) kabinaPaneli(w, h);
  if (men.zarba > 0) { c.fillStyle = `rgba(255,50,30,${men.zarba})`; c.fillRect(0, 0, w, h); }

  const b = BOSQICHLAR[H.bosqich], jami = Object.values(b.nishonlar).reduce((a, x) => a + x, 0);
  c.font = shrift(k);
  yoz(`${Math.round(men.tezlik * 3.6)} km/soat`, 18, 30);
  yoz(`Balandlik ${Math.round(p.y - yer(p.x, p.z))} m`, 18, 52);
  yoz('Forsaj', 18, 75); chizgi(tor ? 66 : 78, 67, 80, men.quvvat / 100, men.qizigan ? RANG.qizil : RANG.kok);
  radar(men, 72, 146, 54);

  yoz(`Jon ${Math.max(0, Math.ceil(men.jon))}`, w - 18, 30, 'right'); chizgi(w - 138, 38, 120, men.jon / 100, men.jon < 35 ? RANG.qizil : RANG.yashil);
  yoz(`Raketa ${men.raketa}`, w - 18, 68, 'right');
  yoz(`Tuzoq ${men.tuzoq}`, w - 18, 90, 'right');
  yoz(`Ochko ${H.ochko}`, w - 18, 112, 'right', RANG.sariq);

  let y = tor ? h * .3 : 32;
  yoz(`${b.nom}  ${jami - H.nishonlar.length}/${jami}`, w / 2, y, 'center');
  if (H.baza) { yoz(`Baza ${H.baza.jon}%`, w / 2, y += 23, 'center', H.baza.jon < 50 ? RANG.qizil : RANG.kok); }
  const kema = H.nishonlar.find(n => n.tur === 'kema');
  if (kema) chizgi(w / 2 - 130, y + 12, 260, kema.jon / kema.toliq, RANG.qizil);
  if (men.xabarVaqti > 0) { c.font = shrift(tor ? 17 : 24, 700); yoz(men.xabar, w / 2, y + 70, 'center', RANG.sariq); c.font = shrift(k); }

  c.lineWidth = 2;
  const m = ekranda(p.clone().addScaledVector(oldinga(men.obj.quaternion), 800));     // mo'ljal
  c.strokeStyle = RANG.yashil; c.beginPath(); c.arc(m.x, m.y, 13, 0, 7);
  for (const [a, d] of [[-1, 0], [1, 0], [0, 1]]) { c.moveTo(m.x + a * 13, m.y + d * 13); c.lineTo(m.x + a * 22, m.y + d * 22); }
  c.stroke(); c.fillStyle = RANG.yashil; c.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);

  for (const s of tiriklar()) {                                  // sherik qayerda
    if (s === men) continue;
    const e = ekranda(s.obj.position);
    if (e.old) yoz(`▼ ${s.raqam + 1}-uchuvchi`, e.x, e.y - 18, 'center', RANG.kok);
  }
  if (H.oyinchilar.length > 1) yoz(`${men.raqam + 1}-uchuvchi`, 18, h - 20, 'left', RANG.kok);

  for (const n of H.nishonlar) {
    const e = ekranda(n.obj.position), asosiy = n === nishon;
    if (n.tur === 'halqa' && !asosiy) continue;
    if (e.old && e.x > 20 && e.x < w - 20 && e.y > 60 && e.y < h - 20) {
      const masofa = n.obj.position.distanceTo(p), r = Math.max(15, Math.min(60, (n.radius ?? 20) * h / masofa * .9));
      burchaklar(e.x, e.y, r, asosiy ? RANG.sariq : RANG.qizil);
      if (asosiy) yoz(`${Math.round(masofa)} m`, e.x, e.y + r + 20, 'center');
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
