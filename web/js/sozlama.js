// ───────────── SOZLAMALAR ─────────────
// O'yinni o'zgartirmoqchi bo'lsangiz, shu fayldan boshlang.

export const SOZLAMA = {
  musiqa: 0.4,                             // musiqa balandligi: 0 — o'chiq, 1 — eng baland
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
  qiyin: { zarar: 6.5, raketaZarari: 40, jon: 1.2, ochko: 2 },
};

// jon — chidamlilik, radius — o'q tegadigan o'lcham (metr)
export const TURLAR = {
  halqa:     { ochko: 50 },
  qiruvchi:  { jon: 50,   radius: 14, ochko: 200, tezlik: 95 },
  tank:      { jon: 60,   radius: 14, ochko: 150 },
  bombachi:  { jon: 110,  radius: 20, ochko: 300, tezlik: 45 },
  kema:      { jon: 1500, radius: 34, ochko: 2000, tezlik: 28 },
};

// Yer ranglari: qum, o't, o'rmon, tosh, cho'qqi
const YASHIL = ['#c9b27c', '#6f8f3e', '#3c5f2c', '#77736b', '#e9eef2'], CHOL = ['#d9a868', '#c98d4e', '#a9683a', '#7d4a30', '#d8a679'];
const KUZ = ['#b99a72', '#9a8440', '#8a4f2a', '#6b5f5f', '#dfd3d6'], QISH = ['#8f97a3', '#c8d2de', '#7f8f9c', '#59616e', '#f4f8ff'];

// nishonlar — nechta va qanday dushman chiqishi
// osmon — ufq rangi, zenit — tepa, nur va quyosh — quyosh rangi va yo'nalishi, yorug — yorug'lik, bulut — bulut ko'pligi, yulduz — tun
export const BOSQICHLAR = [
  { nom: 'MASHQ',        matn: 'Oltita sariq halqadan navbat bilan uchib o\'ting.',
    nishonlar: { halqa: 6 }, osmon: '#a9cfe6', zenit: '#2a6cb8', nur: '#fff1d6', quyosh: [-.6, .62, -.5], yorug: 1, bulut: .7, yer: YASHIL, daraxt: ['daraxt', 'archa'] },
  { nom: 'HAVO JANGI',   matn: 'To\'rtta dushman qiruvchisini urib tushiring.\nYo\'q qilingan dushmandan quti qoladi — olib oling!',
    nishonlar: { qiruvchi: 4 }, osmon: '#c3d6e4', zenit: '#1d57a6', nur: '#fff4e0', quyosh: [.7, .45, -.55], yorug: 1, bulut: 1, yer: YASHIL, daraxt: ['daraxt', 'archa'] },
  { nom: 'TANK KOLONNASI', matn: 'Yerdagi oltita tankni yo\'q qiling. Ular ham otadi!',
    nishonlar: { tank: 6 }, osmon: '#f2c08c', zenit: '#5f86ad', nur: '#ffd29a', quyosh: [-.75, .34, -.55], yorug: 1, bulut: .3, yer: CHOL, daraxt: ['kaktus', 'qoya'] },
  { nom: 'BAZA MUDOFAASI', matn: 'Beshta bombardimonchi bazangizga uchyapti.\nBaza yo\'q bo\'lmasidan ularni to\'xtating!',
    nishonlar: { bombachi: 5 }, baza: true, osmon: '#e8a08c', zenit: '#4a5590', nur: '#ffb27a', quyosh: [.35, .2, -.9], yorug: .95, bulut: .7, yer: KUZ, daraxt: ['daraxt', 'archa'] },
  { nom: 'OSMON KEMASI', matn: 'Bosh dushman — ulkan jangovar kema!\nU raketa otadi: E tugmasi bilan tuzoq tashlang.',
    nishonlar: { kema: 1, qiruvchi: 2 }, osmon: '#2f4270', zenit: '#0a1230', nur: '#b9ccff', quyosh: [-.45, .5, -.72], yorug: .62, bulut: .6, yer: QISH, daraxt: ['archa', 'archa'], yulduz: 1 },
];

export const USLUBLAR = ['TABIIY', 'KINO', 'ANIME', 'ESKI KINO', 'TERMO', 'CHIZMA', 'PIKSEL'];
export const SIFATLAR = ['AVTO', 'PAST', 'O\'RTA', 'YUQORI'];
