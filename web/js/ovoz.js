// ───────────── OVOZLAR ─────────────
// Tovush fayllari yo'q: hammasini brauzerning o'zi yaratadi.
let ctx = null, umumiy, motorlar, shovqin;
let yoqilgan = true;

export function ovozniYoq() {                       // brauzer ovozga faqat tugma bosilgandan keyin ruxsat beradi
  if (ctx) { ctx.resume(); return; }
  if (!window.AudioContext) return;
  ctx = new AudioContext();
  umumiy = ctx.createGain();
  umumiy.gain.value = yoqilgan ? .5 : 0;
  umumiy.connect(ctx.destination);

  shovqin = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = shovqin.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  motorlar = [motorYasa(-.6), motorYasa(.6)];       // ikki kishida: biri chap, biri o'ng quloqda
}
function motorYasa(tomon) {
  const motor = ctx.createOscillator(); motor.type = 'sawtooth';
  const filtr = ctx.createBiquadFilter(); filtr.frequency.value = 260;
  const kuchi = ctx.createGain(); kuchi.gain.value = 0;
  const chiqish = ctx.createStereoPanner();
  motor.connect(filtr).connect(kuchi).connect(chiqish).connect(umumiy);
  motor.start();
  return { motor, kuchi, chiqish, tomon };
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
    if (m) q.motor.frequency.setTargetAtTime(35 + m.tezlik * .35, ctx.currentTime, .1);
    q.kuchi.gain.setTargetAtTime(ishlayapti && m?.tirik ? .16 : 0, ctx.currentTime, .1);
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
function shuv(chastota, davom, kuch) {
  if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = shovqin; s.loop = true; f.frequency.value = chastota;
  s.connect(f).connect(pasay(kuch, davom));
  s.start(); s.stop(ctx.currentTime + davom);
}

export const OVOZ = {
  oq: () => ton(700, 180, .07, .12),
  raketa: () => shuv(1800, .7, .5),
  portlash: () => shuv(500, 1, .9),
  zarba: () => ton(160, 60, .15, .4, 'sawtooth'),
  olindi: () => ton(500, 1200, .2, .25),
  xavf: () => ton(1100, 900, .12, .25),
};
