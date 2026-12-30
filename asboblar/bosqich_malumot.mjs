// Bosqichlar haqida grafik_manim.py ga kerakli sonlar:  node asboblar/bosqich_malumot.mjs > bosqichlar.json
import LUGAT from '../web/js/tarjima.js';
import { BOSQICHLAR, TURLAR, SOZLAMA } from '../web/js/sozlama.js';
console.log(JSON.stringify({ sozlama: SOZLAMA, turlar: TURLAR, bosqichlar: BOSQICHLAR, lugat: LUGAT }));
