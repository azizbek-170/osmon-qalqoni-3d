# Osmon Qalqoni — 3D parvoz o'yini

### ▶ [Brauzerda oʻynash](https://azizbek-170.github.io/osmon-qalqoni-3d/)

[![Osmon Qalqoni oʻyinidan kadr](rasm.jpg)](https://azizbek-170.github.io/osmon-qalqoni-3d/)

**Ishga tushirish:** PyCharm'da `main.py` ni oching va ▶ Run bosing. O'yin brauzerda ochiladi.
Hech narsa o'rnatish shart emas, internet ham kerak emas.

**PyCharm'siz:** Python 3 o'rnatilgan bo'lsa, shu papkada `python main.py` deb yozing.

**Ikki kishilik rejim:** menyuda **IKKI KISHI** ni tanlang. Ekran ikkiga bo'linadi, dushmanga qarshi birga uchasiz.
Biringiz yiqilsa, sherigi omon bo'lsa, 8 soniyada qaytadi.

| Vazifasi | 1-uchuvchi | 2-uchuvchi |
|---|---|---|
| yo'nalish | WASD | strelkalar |
| to'p / raketa | Bo'shliq / F | K / L |
| tuzoq | E | I |
| forsaj / tormoz | Shift (chap) / Q | J / U |

## Bir kishilik tugmalar

| Tugma | Vazifasi |
|---|---|
| Sichqoncha yoki WASD / strelkalar | yo'nalish |
| Chap tugma / Bo'shliq | to'p |
| O'ng tugma / F | raketa |
| E | tuzoq (dushman raketasini aldaydi) |
| Shift / Q | forsaj / tormoz |
| V / P / M | kabina / pauza / ovoz |

## Fayllar

| Fayl | Ichida nima bor |
|---|---|
| `main.py` | o'yinni brauzerda ochadi |
| `web/js/sozlama.js` | tezlik, qiyinlik, bosqichlar — **o'zgartirishni shu yerdan boshlang** |
| `web/js/holat.js` | o'yinning umumiy holati (ochko, jon, dushmanlar ro'yxati) |
| `web/js/dunyo.js` | yer, suv, daraxtlar, osmon |
| `web/js/modellar.js` | samolyot, tank, kema, baza |
| `web/js/jang.js` | o'q, raketa, dushmanlar aqli, portlash |
| `web/js/boshqaruv.js` | sichqoncha, klaviatura, telefon |
| `web/js/hud.js` | ekrandagi yozuvlar va radar |
| `web/js/ovoz.js` | ovozlar |
| `web/js/oyin.js` | menyu, bosqichlar, kamera, asosiy sikl |

3D kutubxona: [Three.js](https://threejs.org) (MIT litsenziyasi), `web/kutubxona` ichida.
