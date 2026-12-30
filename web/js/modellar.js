// ───────────── MODELLAR (oddiy qutilardan yig'ilgan) ─────────────
import * as THREE from 'three';

const kub = new THREE.BoxGeometry(1, 1, 1);        // bitta kub hammaga yetadi, faqat o'lchami o'zgaradi
const materiallar = {};
const mat = rang => materiallar[rang] ??= new THREE.MeshLambertMaterial({ color: rang });

function quti(guruh, rang, w, h, d, x, y, z) {
  const m = new THREE.Mesh(kub, mat(rang));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  guruh.add(m);
}

export function samolyot(asosiy, bezak) {
  const g = new THREE.Group();
  quti(g, asosiy, 2, 2, 13, 0, 0, 0);              // tana
  quti(g, bezak, 1.2, 1.2, 4, 0, 0, -8);           // burun
  quti(g, '#7fd0e8', 1.2, 1, 3, 0, 1.3, -3);       // kabina oynasi
  quti(g, asosiy, 15, .4, 4, 0, 0, 1);             // qanot
  quti(g, bezak, 2, .5, 4, -7.5, 0, 1);
  quti(g, bezak, 2, .5, 4, 7.5, 0, 1);
  quti(g, asosiy, 7, .4, 2.5, 0, 0, 6);            // dum
  quti(g, bezak, .4, 3.5, 3, 0, 2, 6);
  quti(g, '#ff8c2e', 1.3, 1.3, 1, 0, 0, 7);        // soplo
  return g;
}

export function bombachi() {
  const g = new THREE.Group();
  quti(g, '#56604f', 5, 5, 30, 0, 0, 0);           // tana
  quti(g, '#7fd0e8', 3.5, 2, 3, 0, 1.5, -15);      // oyna
  quti(g, '#6b7662', 44, 1, 8, 0, 1, -1);          // qanot
  for (const x of [-14, -7, 7, 14]) quti(g, '#33392f', 2.4, 2.4, 6, x, 0, -5);   // to'rtta dvigatel
  quti(g, '#6b7662', 16, .8, 5, 0, 1, 13);         // dum
  quti(g, '#c8372d', 1, 8, 5, 0, 5, 13);
  return g;
}

export function tank() {
  const g = new THREE.Group();
  quti(g, '#4a5238', 11, 4, 16, 0, 2, 0);
  quti(g, '#5f6a45', 7, 3, 8, 0, 5.5, 1);
  quti(g, '#2c3024', 1.2, 1.2, 12, 0, 6, -8);
  return g;
}

export function kema() {                            // bosh dushman: 170 metrli havo kemasi
  const g = new THREE.Group();
  quti(g, '#4b4458', 44, 40, 110, 0, 0, 0);
  quti(g, '#5a5169', 32, 30, 34, 0, 0, -66);
  quti(g, '#5a5169', 32, 30, 34, 0, 0, 66);
  quti(g, '#c8372d', 45, 6, 100, 0, 4, 0);         // qizil chiziq
  quti(g, '#2b2735', 16, 12, 44, 0, -25, -10);     // pastki kabina
  quti(g, '#ffcf5c', 17, 3, 36, 0, -24, -10);      // chiroqlar
  quti(g, '#c8372d', 3, 40, 26, 0, 22, 72);        // dum
  quti(g, '#c8372d', 74, 3, 26, 0, 0, 72);
  for (const x of [-32, 32]) { quti(g, '#2b2735', 10, 10, 26, x, -8, 20); quti(g, '#ff8c2e', 7, 7, 2, x, -8, 34); }
  return g;
}

export function baza() {
  const g = new THREE.Group();
  quti(g, '#8c9196', 170, 60, 170, 0, -28, 0);     // maydoncha (yerga kirib turadi)
  quti(g, '#3f464d', 26, 1, 160, -45, 2.5, 0);     // uchish yo'lagi
  for (const z of [-60, -30, 0, 30, 60]) quti(g, '#f2f2f2', 2, 1, 14, -45, 3, z);
  for (const z of [-45, 0, 45]) { quti(g, '#d8dde0', 38, 18, 30, 45, 11, z); quti(g, '#2f7fc4', 40, 4, 32, 45, 21, z); }
  quti(g, '#d8dde0', 9, 44, 9, 0, 24, -55);        // minora
  quti(g, '#7fd0e8', 15, 8, 15, 0, 49, -55);
  return g;
}

export function sovga(tur) {                        // yashil — ta'mir, sariq — raketa
  const g = new THREE.Group(), rang = tur === 'jon' ? '#4fd06a' : '#ffcf5c';
  quti(g, rang, 14, 14, 14, 0, 0, 0);
  quti(g, '#ffffff', 15, 4, 4, 0, 0, 0); quti(g, '#ffffff', 4, 15, 4, 0, 0, 0); quti(g, '#ffffff', 4, 4, 15, 0, 0, 0);
  return g;
}

const halqaGeo = new THREE.TorusGeometry(40, 3, 6, 20);
export const halqa = () => new THREE.Mesh(halqaGeo, new THREE.MeshBasicMaterial({ color: '#ffd23e' }));
