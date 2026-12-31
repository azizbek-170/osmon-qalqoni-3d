# Osmon Qalqoni — 3D parvoz o'yini

### ▶ [Brauzerda oʻynash](https://osmon-qalqoni-3d.pages.dev/)

[![Osmon Qalqoni oʻyinidan kadr](rasm.jpg)](https://osmon-qalqoni-3d.pages.dev/)

**Zaxira havola:** https://azizbek-170.github.io/osmon-qalqoni-3d/

**Tillar / Languages / Языки:** O'zbekcha, English, Русский. Til menyudagi tugmalar bilan tanlanadi, matnlar `web/js/tarjima.js` da.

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
| V / N / P / M | kabina / uslub / pauza / ovoz |

## Ko'rinish

- **Uslub:** menyuda yoki o'yinda **N** bilan almashadi: tabiiy, kino, anime, eski kino, termo, chizma, piksel.
- **Sifat:** AVTO kompyuteringizga qarab o'zi tanlaydi. Kuchsiz video kartada PAST va TABIIY eng tez ishlaydi.

## Fayllar

| Fayl | Ichida nima bor |
|---|---|
| `main.py` | o'yinni brauzerda ochadi |
| `web/js/sozlama.js` | tezlik, qiyinlik, bosqichlar, musiqa balandligi — **o'zgartirishni shu yerdan boshlang** |
| `web/js/holat.js` | o'yinning umumiy holati (ochko, jon, dushmanlar ro'yxati) |
| `web/js/dunyo.js` | osmon, bulut, yer, suv, daraxtlar, sifat |
| `web/js/modellar.js` | `.glb` modellarni o'qiydi |
| `web/js/jang.js` | o'q, raketa, dushmanlar aqli, portlash |
| `web/js/fizika.js` | bo'laklar, bombalar va sharli qutilar (Rapier) |
| `web/js/effekt.js` | olov, tutun, uchqun, suv sachrashi |
| `web/js/kamera.js` | parvoz kamerasi va musiqa zarbida almashadigan kino kadrlari |
| `web/js/uslub.js` | film uslublari |
| `web/js/boshqaruv.js` | sichqoncha, klaviatura, telefon |
| `web/js/hud.js` | ekrandagi yozuvlar va radar |
| `web/js/ovoz.js` | ovozlar va musiqa |
| `web/js/oyin.js` | menyu, bosqichlar, samolyot, asosiy sikl |
| `asboblar/` | modellar (Blender), musiqa (Python, librosa), effektlar (pixelfx) va reja videolari (Manim) shu kodlar bilan yasalgan. O'ynash uchun kerak emas |

Kutubxonalar: [Three.js](https://threejs.org) (MIT), [Rapier](https://rapier.rs) (Apache 2.0), effekt rasmlari pixelfx (MIT). Litsenziyalar `web/kutubxona` va `web/effektlar` ichida.
