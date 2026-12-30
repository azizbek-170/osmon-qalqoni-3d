// ───────────── BOSHQARUV: sichqoncha, klaviatura, telefon ─────────────
import { H, chek } from './holat.js';
import { hud } from './dunyo.js';

const yangi = () => ({ x: 0, y: 0, otish: false, forsaj: false, tormoz: false, joy: null, bosilgan: new Set(), klaviaturada: false });
export const kirlar = [yangi(), yangi()];           // har uchuvchining boshqaruvi. x, y: −1 … 1
const kir = kirlar[0];                              // sichqoncha va telefon faqat 1-uchuvchiniki
const birMarta = {};                                // bir marta bosiladigan amallar (raketa, pauza…)
export const amallar = royxat => Object.assign(birMarta, royxat);
const ikkiKishi = () => H.oyinchilar.length > 1;

function amal(kim, nom, bosildi) {
  if (birMarta[nom]) { if (bosildi) birMarta[nom](kim); }
  else kirlar[kim][nom] = bosildi;
}

const UMUMIY = { KeyV: 'kabina', KeyN: 'uslub', KeyM: 'ovoz', KeyP: 'pauza', Escape: 'pauza' };
const BIRINCHI = { Space: 'otish', KeyF: 'raketa', KeyE: 'tuzoq', ShiftLeft: 'forsaj', KeyQ: 'tormoz' };
const IKKINCHI = { KeyK: 'otish', KeyL: 'raketa', KeyI: 'tuzoq', KeyJ: 'forsaj', KeyU: 'tormoz' };
const WASD = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const STRELKA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const YONALISH = { ...WASD, ...STRELKA };

// Tugma kimniki va nima qiladi. Bir kishi o'ynasa, hammasi uniki.
function top(kod) {
  const kim = ikkiKishi() && (IKKINCHI[kod] || STRELKA[kod]) ? 1 : 0;
  const nom = UMUMIY[kod] ?? BIRINCHI[kod] ?? IKKINCHI[kod] ?? (kod === 'ShiftRight' && !ikkiKishi() ? 'forsaj' : undefined);
  return { kim, nom, yon: YONALISH[kod] };
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;    // brauzer tugmalariga tegmaymiz
  const { kim, nom, yon } = top(e.code);
  if (!nom && !yon) return;
  if (H.holat === 'parvoz') e.preventDefault();
  if (yon) { kirlar[kim].bosilgan.add(e.code); kirlar[kim].klaviaturada = true; }
  else if (!e.repeat) amal(kim, nom, true);
});
addEventListener('keyup', e => {
  const { kim, nom } = top(e.code);
  for (const k of kirlar) k.bosilgan.delete(e.code);
  if (nom) amal(kim, nom, false);
});

export function tugmalarniQoyVor() {
  for (const k of kirlar) { k.otish = k.forsaj = k.tormoz = false; k.bosilgan.clear(); if (ikkiKishi()) k.x = k.y = 0; }
}
addEventListener('blur', () => { tugmalarniQoyVor(); if (H.holat === 'parvoz') birMarta.pauza(); });
addEventListener('contextmenu', e => e.preventDefault());

// Klaviaturada burilish silliq bo'lsin
export function kirishniYangila(dt) {
  for (const k of kirlar) {
    if (!k.klaviaturada) continue;
    let x = 0, y = 0;
    for (const t of k.bosilgan) { x += YONALISH[t][0]; y += YONALISH[t][1]; }
    const s = Math.min(1, dt * 7);
    k.x += (chek(x) - k.x) * s;
    k.y += (chek(y) - k.y) * s;
  }
}

hud.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') {
    if (ikkiKishi()) return;                         // ikki kishi faqat klaviaturada o'ynaydi
    if (e.button === 0) kir.otish = true;
    if (e.button === 2) amal(0, 'raketa', true);
    return;
  }
  if (!kir.joy && e.clientX < innerWidth * .55) {    // telefonda joystik barmoq qo'yilgan joyda paydo bo'ladi
    kir.klaviaturada = false;
    kir.joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
  }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    if (kir.bosilgan.size || ikkiKishi()) return;
    kir.klaviaturada = false;
    kir.x = chek((e.clientX / innerWidth * 2 - 1) * 1.4);
    kir.y = chek((e.clientY / innerHeight * 2 - 1) * 1.4);
  } else if (kir.joy && e.pointerId === kir.joy.id) {
    kir.x = chek((e.clientX - kir.joy.x0) / 60);
    kir.y = chek((e.clientY - kir.joy.y0) / 60);
  }
});
for (const tur of ['pointerup', 'pointercancel']) addEventListener(tur, e => {
  if (e.pointerType === 'mouse') { if (e.button === 0 && !ikkiKishi()) kir.otish = false; }
  else if (kir.joy && e.pointerId === kir.joy.id) { kir.joy = null; kir.x = kir.y = 0; }
});

export const sensor = matchMedia('(pointer: coarse)').matches;
if (sensor) document.body.classList.add('sensor');
document.querySelectorAll('#tugmalar button').forEach(b => {
  b.onpointerdown = () => amal(0, b.dataset.t, true);
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => amal(0, b.dataset.t, false);
});
