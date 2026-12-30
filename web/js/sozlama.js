// ───────────── SOZLAMALAR ─────────────
// O'yinni o'zgartirmoqchi bo'lsangiz, shu fayldan boshlang.

export const SOZLAMA = {
  piksel: 3,                               // katta son = yirikroq piksel
  tezlik: 120, forsaj: 220, tormoz: 75,    // metr/soniya
  burilish: 0.9,                           // radian/soniya
  raketalar: 8, tuzoqlar: 4,
  oqZarari: 12, raketaZarari: 100,
  forsajSarfi: 22, forsajTiklanishi: 12,   // foiz/soniya
};

// Dushman zarari va aniqligi shu songa bog'liq
export const QIYINLIK = {
  oson:  { zarar: 3, raketaZarari: 20, jon: 0.8, ochko: 1 },
  orta:  { zarar: 5, raketaZarari: 30, jon: 1.0, ochko: 1.5 },
  qiyin: { zarar: 8, raketaZarari: 45, jon: 1.4, ochko: 2 },
};

// jon — chidamlilik, radius — o'q tegadigan o'lcham (metr)
export const TURLAR = {
  halqa:     { ochko: 50 },
  qiruvchi:  { jon: 50,   radius: 14, ochko: 200, tezlik: 95 },
  tank:      { jon: 60,   radius: 14, ochko: 150 },
  bombachi:  { jon: 110,  radius: 20, ochko: 300, tezlik: 45 },
  kema:      { jon: 1500, radius: 34, ochko: 2000, tezlik: 28 },
};

// nishonlar — nechta va qanday dushman chiqishi, osmon — osmon rangi, yorug — yorug'lik kuchi
export const BOSQICHLAR = [
  { nom: 'MASHQ',        matn: 'Oltita sariq halqadan navbat bilan uchib o\'ting.',
    nishonlar: { halqa: 6 }, osmon: '#9fd4e6', yorug: 1 },
  { nom: 'HAVO JANGI',   matn: 'To\'rtta dushman qiruvchisini urib tushiring.\nYo\'q qilingan dushmandan quti qoladi — olib oling!',
    nishonlar: { qiruvchi: 4 }, osmon: '#8fc0e8', yorug: 1 },
  { nom: 'TANK KOLONNASI', matn: 'Yerdagi oltita tankni yo\'q qiling. Ular ham otadi!',
    nishonlar: { tank: 6 }, osmon: '#f0b483', yorug: .95 },
  { nom: 'BAZA MUDOFAASI', matn: 'Beshta bombardimonchi bazangizga uchyapti.\nBaza yo\'q bo\'lmasidan ularni to\'xtating!',
    nishonlar: { bombachi: 5 }, baza: true, osmon: '#c98fa0', yorug: .85 },
  { nom: 'OSMON KEMASI', matn: 'Bosh dushman — ulkan jangovar kema!\nU raketa otadi: E tugmasi bilan tuzoq tashlang.',
    nishonlar: { kema: 1, qiruvchi: 2 }, osmon: '#2c3a63', yorug: .6 },
];
