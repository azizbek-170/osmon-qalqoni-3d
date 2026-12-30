// ───────────── OVOZLAR VA MUSIQA ─────────────
// Tovushlarni brauzerning o'zi yaratadi. Musiqa — web/musiqa/osmon.ogg, zarblari osmon.json ichida.
import { SOZLAMA } from './sozlama.js';
import { qayta } from './holat.js';

let ctx = null, umumiy, motorlar, shovqin, yoqilgan = true;
let musiqa = null, kuy = null, kuyKuchi = null, kuyBoshi = 0, xom = null;

export async function musiqaYukla() {                // musiqa topilmasa ham o'yin ishlayveradi
  try {
    musiqa = await qayta(async () => (await fetch('musiqa/osmon.json')).json());
    xom = await qayta(async () => (await fetch('musiqa/osmon.ogg')).arrayBuffer());
  } catch { xom = null; }
}
export function ovozniYoq() {                       // brauzer ovozga faqat tugma bosilgandan keyin ruxsat beradi
  if (ctx) { ctx.resume(); return; }
  if (!window.AudioContext) return;
  ctx = new AudioContext();
  umumiy = ctx.createGain();
  umumiy.gain.value = yoqilgan ? .5 : 0;
  umumiy.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);

  shovqin = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = shovqin.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  motorlar = [motorYasa(-.6), motorYasa(.6)];       // ikki kishida: biri chap, biri o'ng quloqda
  kuyniBoshla();
}
async function kuyniBoshla() {
  if (!xom) return;
  try {
    const bufer = await ctx.decodeAudioData(xom);
    xom = null;
    kuyKuchi = ctx.createGain(); kuyKuchi.gain.value = SOZLAMA.musiqa;
    kuy = ctx.createBufferSource(); kuy.buffer = bufer; kuy.loop = true;
    kuy.connect(kuyKuchi).connect(umumiy);
    kuyBoshi = ctx.currentTime;
    kuy.start();
  } catch { kuy = null; }
}
export const musiqaKuchi = k => kuyKuchi?.gain.setTargetAtTime(SOZLAMA.musiqa * k, ctx.currentTime, .4);
// Nechanchi zarb chalinyapti. Kino kadrlari shunga qarab almashadi. Musiqa hali yo'q bo'lsa, oddiy soat bilan sanaydi.
export function zarb() {
  if (!kuy || !musiqa || ctx.state !== 'running') return Math.floor(performance.now() / 476);
  const t = ctx.currentTime - kuyBoshi, aylanma = Math.floor(t / musiqa.davomiylik), ich = t - aylanma * musiqa.davomiylik, z = musiqa.zarblar;
  let a = 0, b = z.length;
  while (a < b) { const o = (a + b) >> 1; if (z[o] <= ich) a = o + 1; else b = o; }
  return aylanma * z.length + a;
}

function motorYasa(tomon) {
  const motor = ctx.createOscillator(); motor.type = 'sawtooth';
  const filtr = ctx.createBiquadFilter(); filtr.frequency.value = 220;
  const tovush = ctx.createGain(); tovush.gain.value = .35;
  const havo = ctx.createBufferSource(); havo.buffer = shovqin; havo.loop = true;      // reaktiv motor shovqini
  const havoFiltr = ctx.createBiquadFilter(); havoFiltr.type = 'bandpass'; havoFiltr.Q.value = .6;
  const kuchi = ctx.createGain(); kuchi.gain.value = 0;
  const chiqish = ctx.createStereoPanner();
  motor.connect(filtr).connect(tovush).connect(kuchi);
  havo.connect(havoFiltr).connect(kuchi);
  kuchi.connect(chiqish).connect(umumiy);
  motor.start(); havo.start();
  return { motor, havoFiltr, kuchi, chiqish, tomon };
}
export function ovozAlmashtir() {
  yoqilgan = !yoqilgan;
  if (ctx) umumiy.gain.value = yoqilgan ? .5 : 0;
  return yoqilgan;
}
export function motorOvozi(uchuvchilar, ishlayapti) {
  if (!ctx) return;
  motorlar.forEach((q, i) => {
    const m = uchuvchilar[i];
    if (m) {
      q.motor.frequency.setTargetAtTime(35 + m.tezlik * .35, ctx.currentTime, .1);
      q.havoFiltr.frequency.setTargetAtTime(180 + m.tezlik * 3.2, ctx.currentTime, .15);
    }
    q.kuchi.gain.setTargetAtTime(ishlayapti && m?.tirik ? .12 + Math.max(0, m.tezlik - 120) * .0012 : 0, ctx.currentTime, .1);
    q.chiqish.pan.value = uchuvchilar.length > 1 ? q.tomon : 0;
  });
}

function pasay(kuch, davom) {                       // ovoz asta-sekin so'nadi
  const g = ctx.createGain();
  g.gain.setValueAtTime(kuch, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + davom);
  g.connect(umumiy);
  return g;
}
function ton(dan, ga, davom, kuch, tur = 'square') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  o.type = tur;
  o.frequency.setValueAtTime(dan, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(ga, ctx.currentTime + davom);
  o.connect(pasay(kuch, davom));
  o.start(); o.stop(ctx.currentTime + davom);
}
function shuv(chastota, davom, kuch, oxiri = chastota) {
  if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = shovqin; s.loop = true;
  f.frequency.setValueAtTime(chastota, ctx.currentTime);
  f.frequency.exponentialRampToValueAtTime(oxiri, ctx.currentTime + davom);
  s.connect(f).connect(pasay(kuch, davom));
  s.start(0, Math.random()); s.stop(ctx.currentTime + davom);
}

export const OVOZ = {
  oq: () => { shuv(2600, .07, .22, 700); ton(240, 90, .06, .14, 'sawtooth'); },
  raketa: () => shuv(2600, 1, .5, 500),
  portlash: (kuch = 1) => { shuv(1400, 1.6, .9 * kuch, 90); ton(95, 30, .9, .8 * kuch, 'sine'); },
  zarba: () => { ton(160, 60, .15, .4, 'sawtooth'); shuv(3000, .1, .3); },
  olindi: () => { ton(660, 665, .12, .16, 'triangle'); setTimeout(() => ton(990, 995, .22, .16, 'triangle'), 90); },
  tuzoq: () => shuv(5000, .5, .25, 1200),
  xavf: () => ton(1100, 900, .12, .25),
};
