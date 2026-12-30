// ───────────── FIZIKA: Rapier — bo'laklar, bombalar, ta'minot qutilari ─────────────
// Samolyotni uchuvchi boshqaradi, qolgan qulayotgan va otilgan hamma narsani Rapier hisoblaydi.
import * as THREE from 'three';
import * as R from 'rapier';
import { sahna, balandlik, yer } from './dunyo.js';
import { bolakYasa, bolaklari, modelYasa } from './modellar.js';
import { tutun, sochil, effekt, yergaUrildi } from './effekt.js';

const G = 9.81, QADAM = 1 / 60, KATAK = 480, BOL = 16;
let dunyo = null, qoldi = 0, yerlar = new Map(), jismlar = [], samolyotlar = [];
export const fizikaTayyor = () => R.init();
export function fizikaTozala() {
  for (const j of jismlar) sahna.remove(j.obj);
  dunyo?.free();
  dunyo = new R.World({ x: 0, y: -G, z: 0 });
  dunyo.timestep = QADAM;
  yerlar = new Map(); jismlar = []; samolyotlar = []; qoldi = 0;
}
// Jism tagidagi yer kerak bo'lgandagina yasaladi
function yerQoy(x, z) {
  const i = Math.round(x / KATAK), j = Math.round(z / KATAK), k = `${i},${j}`;
  if (yerlar.has(k)) return;
  const h = new Float32Array((BOL + 1) ** 2);
  for (let a = 0; a <= BOL; a++) for (let b = 0; b <= BOL; b++) h[a * (BOL + 1) + b] = yer((i - .5 + a / BOL) * KATAK, (j - .5 + b / BOL) * KATAK);
  yerlar.set(k, dunyo.createCollider(R.ColliderDesc.heightfield(BOL, BOL, h, { x: KATAK, y: 1, z: KATAK }).setTranslation(i * KATAK, 0, j * KATAK).setFriction(.9).setRestitution(.2)));
  if (yerlar.size > 24) { const [eski, c] = yerlar.entries().next().value; dunyo.removeCollider(c, false); yerlar.delete(eski); }
}
function qosh(obj, desc, shakl, tez, bur, xos) {
  sahna.add(obj);
  const p = obj.position, q = obj.quaternion, b = dunyo.createRigidBody(desc.setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinvel(tez.x, tez.y, tez.z).setAngvel(bur));
  dunyo.createCollider(shakl, b);
  const j = { obj, b, umr: 14, tutunKut: 0, p0: p.clone(), q0: q.clone(), p1: p.clone(), q1: q.clone(), urildi: false, ...xos };
  jismlar.push(j);
  return j;
}
const chet = k => (Math.random() * 2 - 1) * k, w = new THREE.Vector3(), w2 = new THREE.Vector3();

// Model bo'laklarga ajralib, o'z tezligi bilan qulaydi
export function parchala(nom, obj, tezlik, { portlash = 26, aylan = 3, umr = 14, katta = 1 } = {}) {
  obj.updateMatrixWorld();
  for (const { b, markaz, yarim } of bolaklari(nom)) {
    const m = bolakYasa(nom, b);
    m.position.copy(markaz).applyMatrix4(obj.matrixWorld);
    m.quaternion.copy(obj.quaternion);
    w.copy(m.position).sub(obj.position).normalize().multiplyScalar(portlash * (.6 + Math.random() * .6));
    qosh(m, R.RigidBodyDesc.dynamic().setLinearDamping(.12).setAngularDamping(.25).setCcdEnabled(true), R.ColliderDesc.cuboid(yarim.x * .85, yarim.y * .85, yarim.z * .85).setDensity(.4).setFriction(.8).setRestitution(.25),
      { x: tezlik.x + w.x, y: tezlik.y + w.y + portlash * .25, z: tezlik.z + w.z }, { x: chet(aylan), y: chet(aylan), z: chet(aylan) }, { umr, yonadi: katta, olcham: Math.max(yarim.x, yarim.z) });
  }
}
export function bombaTashla(p, tezlik, tushganda) {
  const m = modelYasa('bomba');
  m.position.copy(p); m.scale.setScalar(1.6);
  m.lookAt(w.copy(p).sub(tezlik));
  qosh(m, R.RigidBodyDesc.dynamic().setCcdEnabled(true), R.ColliderDesc.capsule(1.5, 1).setDensity(1).setSensor(true), tezlik, { x: 0, y: 0, z: 0 }, { umr: 20, bomba: tushganda });
}
// Ta'minot qutisi: shar ko'tarib turadi, quti tagida mayatnikdek tebranadi
export function qutiYasa(tur, p, maqsad) {
  const obj = modelYasa(`quti_${tur}`), shar = modelYasa('shar');
  obj.position.copy(p); shar.position.copy(p);
  const a = qosh(obj, R.RigidBodyDesc.dynamic().setAngularDamping(.5), R.ColliderDesc.cuboid(4.5, 4.5, 4.5).setMass(200), { x: chet(6), y: 6, z: chet(6) }, { x: chet(1), y: chet(1), z: chet(1) }, { umr: 1e9, quti: true });
  const b = qosh(shar, R.RigidBodyDesc.dynamic().setLinearDamping(.7).setAngularDamping(1.5), R.ColliderDesc.ball(7).setTranslation(0, 20, 0).setMass(25), { x: 0, y: 10, z: 0 }, { x: 0, y: 0, z: 0 }, { umr: 1e9, quti: true, shar: maqsad });
  dunyo.createImpulseJoint(R.JointData.spherical({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 0 }), a.b, b.b, true);
  return { obj, olib() { for (const j of [a, b]) j.umr = 0; } };
}
// Portlash to'lqini yaqindagi hamma jismni itaradi
export function patlat(p, radius, kuch) {
  for (const j of jismlar) {
    const t = j.b.translation(), d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
    if (d > radius) continue;
    w.set(t.x - p.x, t.y - p.y + 3, t.z - p.z).normalize().multiplyScalar(kuch * (1 - d / radius) * j.b.mass());
    j.b.applyImpulse({ x: w.x, y: w.y, z: w.z }, true);
  }
}
// Uchayotgan samolyotlar ham dunyoda bor: bo'laklar ularga urilib qaytadi
export function samolyotQosh(obj) {
  const p = obj.position, b = dunyo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z));
  dunyo.createCollider(R.ColliderDesc.cuboid(6.5, 1, 7).setRestitution(.5), b);
  samolyotlar.push({ obj, b });
}
function birQadam() {
  for (const s of samolyotlar) { const p = s.obj.position; s.b.setNextKinematicTranslation(s.obj.visible ? p : { x: p.x, y: 9000, z: p.z }); s.b.setNextKinematicRotation(s.obj.quaternion); }
  for (const j of jismlar) {
    const t = j.b.translation();
    if (t.y < yer(t.x, t.z) + 60) yerQoy(t.x, t.z);
    if (j.shar !== undefined) {                      // sharning ko'tarish kuchi maqsad balandlikda og'irlikka tenglashadi
      const f = 225 * (G + Math.max(-6, Math.min(6, (j.shar - t.y) * .25 - j.b.linvel().y * .9))) * QADAM;
      const u = j.b.rotation(); w.set(0, 20, 0).applyQuaternion(w2.q.set(u.x, u.y, u.z, u.w));
      j.b.applyImpulseAtPoint({ x: 0, y: f, z: 0 }, { x: t.x + w.x, y: t.y + w.y, z: t.z + w.z }, true);
    }
  }
  dunyo.step();
}
w2.q = new THREE.Quaternion();
export function fizikaYangila(dt) {
  if (!dunyo || (!jismlar.length && !samolyotlar.length)) return;
  qoldi = Math.min(qoldi + dt, QADAM * 4);
  while (qoldi >= QADAM) {
    for (const j of jismlar) { j.p0.copy(j.p1); j.q0.copy(j.q1); }
    birQadam();
    for (const j of jismlar) { const p = j.b.translation(), q = j.b.rotation(); j.p1.set(p.x, p.y, p.z); j.q1.set(q.x, q.y, q.z, q.w); }
    qoldi -= QADAM;
  }
  const u = qoldi / QADAM;
  jismlar = jismlar.filter(j => {
    const { obj } = j, p = obj.position.lerpVectors(j.p0, j.p1, u);
    obj.quaternion.slerpQuaternions(j.q0, j.q1, u);
    j.umr -= dt;
    let tamom = j.umr <= 0;
    if (!j.quti) {
      const h = balandlik(p.x, p.z), v = j.b.linvel();
      if (j.bomba) {
        if (Math.hypot(v.x, v.y, v.z) > 1) obj.lookAt(w.set(p.x - v.x, p.y - v.y, p.z - v.z));
        if (p.y < Math.max(h, 0) + 3) { tamom = true; j.bomba(p.clone()); }
      } else {
        const tegdi = p.y < Math.max(h, 0) + Math.min(6, j.olcham) + 1.5;
        if (tegdi && !j.urildi) { j.urildi = true; j.umr = Math.min(j.umr, 7); yergaUrildi(w2.set(p.x, Math.max(h, 0), p.z), 26 + j.olcham * 2.5); if (h < 0) tamom = true; }
        if (j.yonadi && (j.tutunKut -= dt) < 0) {    // yonib tushadi, orqasida tutun qoladi
          j.tutunKut = j.urildi ? .22 : .05;
          const k = Math.min(1, j.umr / 3) * j.yonadi;
          tutun('qora', p, w.set(chet(2), j.urildi ? 7 : 1, chet(2)), 4.5 * k + 1.5, j.urildi ? 1.8 : 1.3);
          if (Math.random() < .6) tutun('olov', p, w.set(chet(2), 2, chet(2)), 4.2 * k, .35);
        }
        if (tamom && h >= 0) sochil('tutun', p, 3, 3, 4, 1);
      }
    }
    if (tamom) { sahna.remove(obj); dunyo.removeRigidBody(j.b); }
    return !tamom;
  });
}
export const jismSoni = () => jismlar.length;
