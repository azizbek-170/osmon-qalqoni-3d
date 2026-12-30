"""Blender (bpy) bilan samolyot, kema, tank va baza modellarini yasaydi -> web/modellar/*.glb

O'ynash uchun kerak emas: tayyor modellar papkada bor.
O'zgartirmoqchi bo'lsangiz: Python 3.13 da  pip install bpy  , keyin
    python asboblar/modellar_blender.py - [burgut yirtqich ...]
    python asboblar/yengil_modellar.py burgut yirtqich ...
O'lchamlar metrda, burun -Z tomonda. Har bo'lak (qanot, dum…) alohida obyekt: samolyot portlaganda fizika ularni ajratib yuboradi.
"""
import math
import sys

import bpy
from blender_yordamchi import aylanma, birlashtir, g, jism, loft, modifikator, quti, rasmga_ol, saqla, soyala, tozala


def boylama(nom, m, profil, qirra=20, x=0, y=0, silliq=True, k=1):     # Z o'qi atrofida aylangan jism: motor, bomba, havo kemasi
    n = len(profil)
    nuqta = [g(x + r * math.cos(i / qirra * math.tau), y + r * k * math.sin(i / qirra * math.tau), z) for i in range(qirra) for z, r in profil]
    yuz = [(i * n + s, (i + 1) % qirra * n + s, (i + 1) % qirra * n + s + 1, i * n + s + 1) for i in range(qirra) for s in range(n - 1)]
    o = jism(nom, nuqta, yuz, [m], silliq=silliq)
    modifikator(o, "WELD", merge_threshold=.001)
    return o


def qanot(nom, m, ildiz, uch, tik=False, uchi=None):
    """ildiz, uch: (masofa, old z, orqa z, balandlik, qalinlik). uchi — uchidagi boshqa rang."""
    qator = [ildiz, uch]
    if uchi:                                                           # uchki 14% bo'yalgan
        qator.insert(1, tuple(a + (b - a) * .86 for a, b in zip(ildiz, uch)))
    nuqta = []
    for u, a, b, v, t in qator:
        for z, h in ((a, 0), (a + (b - a) * .3, t / 2), (a + (b - a) * .75, t * .32), (b, 0), (a + (b - a) * .75, -t * .32), (a + (b - a) * .3, -t / 2)):
            nuqta.append(g(v + h, u, z) if tik else g(u, v + h, z))
    yuz, ym = [], []
    for s in range(len(qator) - 1):
        for i in range(6):
            yuz.append((s * 6 + i, s * 6 + (i + 1) % 6, s * 6 + 6 + (i + 1) % 6, s * 6 + 6 + i))
            ym.append(1 if uchi and s else 0)
    yuz += [tuple(range(6)), tuple(range(len(nuqta) - 6, len(nuqta)))]
    ym += [0, 1 if uchi else 0]
    return jism(nom, nuqta, yuz, [m, uchi] if uchi else [m], ym, silliq=False)


def kes(w, past, tepa, yelka=.5):                                      # tananing yarim kesimi
    o = past + (tepa - past) * yelka
    return [(0, past), (w * .7, past + (o - past) * .18), (w, o - (o - past) * .3), (w * .97, o + (tepa - o) * .35), (w * .55, tepa - (tepa - o) * .12), (0, tepa)]


def ikki(f):                                                           # chap va o'ng nusxa
    return [f(-1), f(1)]


def burgut():                                                          # o'yinchi: ikki killi qiruvchi
    tana = loft("t", [(-9.6, kes(.05, -.12, .02)), (-8.6, kes(.34, -.4, .3)), (-7, kes(.66, -.7, .72)), (-5, kes(.95, -.85, 1)), (-3, kes(1.5, -.95, 1.12, .45)), (-1, kes(1.95, -1, 1.15, .45)),
                      (2, kes(2.05, -.95, 1.1, .5)), (4.6, kes(1.95, -.8, .95, .5)), (6, kes(1.8, -.65, .8, .5))], ["oq", "yashil"], lambda s, i: 1 if s == 0 else 0, 1)
    oyna = loft("o", [(-6.3, kes(.08, .6, .72)), (-5.6, kes(.42, .6, 1.15)), (-4.5, kes(.56, .7, 1.62)), (-3.4, kes(.5, .8, 1.6)), (-2, kes(.2, .9, 1.25))], ["oyna"], lambda s, i: 0, 1)
    q = [tana, oyna, quti("b", "yashil", .5, .06, 5, 0, 1.17, 1.8, .02)]
    for s in (-1, 1):
        q += [quti("h", "qora", 1.1, 1.15, .5, s * 1.72, -.25, -3.25, .1), quti("hk", "oq", 1.35, 1.4, 4.4, s * 1.72, -.25, -.95, .3),
              boylama("s", "xrom", [(5.6, .8), (6.4, .84), (7.3, .7), (7.25, .58), (6, .5)], 16, s * .92, .05), boylama("n", "olov", [(6.6, 0), (6.6, .55)], 12, s * .92, .05),
              boylama("r", "oq", [(-3.2, 0), (-2.6, .16), (.6, .16), (.62, .0)], 8, s * 4.3, -.55), quti("p", "kulrang", .12, .35, 1.4, s * 4.3, -.3, -.8, 0),
              boylama("r2", "qizil", [(-3.25, 0), (-2.75, .165)], 8, s * 4.3, -.55)]
    dum = [f for s in (-1, 1) for f in (qanot("k", "oq", (.7, 3.2, 6.6, s * 1.5, .22), (3.9, 5.6, 7.2, s * 2.2, .08), True, "yashil"), qanot("d", "oq", (s * 1.7, 4.4, 7.4, .1, .2), (s * 4.6, 6.7, 8.3, .05, .06)))]
    qan = lambda s: [qanot("q", "oq", (s * 1.7, -2.6, 4.3, .1, .42), (s * 7.8, 2.1, 4.2, 0, .1), uchi="yashil"), qanot("l", "oq", (s * 1.2, -5.2, -1.5, .3, .1), (s * 2.6, -1.9, -1.4, .2, .06))]
    return {"tana": q, "qanot_chap": qan(-1), "qanot_ong": qan(1), "dum": dum}


def yirtqich():                                                        # dushman: qora o'qsimon qiruvchi
    tana = loft("t", [(-9, kes(.05, -.1, .05)), (-7.4, kes(.45, -.45, .42)), (-4.5, kes(.95, -.75, .85)), (-1, kes(1.45, -.85, .95)), (3, kes(1.5, -.8, .95)), (6.2, kes(1.05, -.6, .8))],
                ["dushman", "qizil"], lambda s, i: 1 if s == 0 else 0, 1)
    q = [tana, loft("o", [(-5.4, kes(.06, .55, .7)), (-4.6, kes(.4, .55, 1.15)), (-3.3, kes(.42, .7, 1.3)), (-1.6, kes(.15, .8, 1))], ["qizil"], lambda s, i: 0, 1),
         boylama("s", "xrom", [(5.6, .85), (6.6, .95), (7.6, .78), (7.5, .62), (6.2, .5)], 16, 0, .1), boylama("n", "olov", [(6.8, 0), (6.8, .6)], 12, 0, .1)]
    q += ikki(lambda s: quti("h", "qora", .8, 1, 3.4, s * 1.5, -.1, -.9, .15))
    dum = [qanot("k", "dushman", (.6, 2.6, 6.6, 0, .26), (4.1, 6, 7.6, 0, .08), True, "qizil")] + ikki(lambda s: qanot("k2", "dushman2", (-.5, 3.8, 6.4, s * .9, .16), (-2, 5.6, 6.8, s * 1.5, .06), True))
    qan = lambda s: [qanot("q", "dushman2", (s * 1.2, -2.2, 5.4, -.05, .4), (s * 7.4, 5.3, 6.9, -.35, .08), uchi="qizil"), qanot("c", "dushman2", (s * .8, -5.6, -3.9, .3, .16), (s * 3.1, -4, -3.4, .4, .05))]
    return {"tana": q, "qanot_chap": qan(-1), "qanot_ong": qan(1), "dum": dum}


def bombachi():
    tana = loft("t", [(-16.4, kes(.5, -1, .5)), (-15.4, kes(1.6, -1.9, 1.3)), (-13, kes(2.3, -2.4, 2.2)), (-6, kes(2.5, -2.5, 2.5)), (3, kes(2.5, -2.4, 2.5)), (10, kes(1.7, -1.2, 2.4)), (16, kes(.6, .7, 2))], ["xaki"], lambda s, i: 0, 1)
    q = [tana, loft("o", [(-15.7, kes(.7, .4, .9)), (-14.6, kes(1.5, .5, 2.3)), (-13, kes(1.7, 1, 3)), (-10.8, kes(1, 1.8, 2.6))], ["oyna"], lambda s, i: 0, 1), boylama("b", "oyna", [(-17.2, 0), (-16.8, .7), (-16, 1.05), (-15, 1.1)], 12, 0, -1),
         quti("l", "qora", 2.2, .2, 9, 0, -2.45, -2, .05), boylama("m", "oyna", [(-1, 0), (-.8, .7), (0, 1.05), (.8, .7), (1, 0)], 10, 0, 2.4), quti("y", "qizil", .3, .1, 14, 0, 2.52, 5, 0)]
    dum = [qanot("k", "xaki", (1.8, 8.5, 15.5, 0, .5), (8.6, 12.8, 15.8, 0, .2), True, "qizil")] + ikki(lambda s: qanot("d", "xaki2", (s * .5, 10.5, 15.5, 1.5, .5), (s * 8.4, 13, 15.5, 1.7, .15), uchi="qizil"))

    def qan(s):
        r = [qanot("q", "xaki2", (s * 1.8, -6, 3.2, .9, 1.3), (s * 22.5, -2.2, 1.4, 1.9, .3), uchi="qizil")]
        for x, y in ((7.2, .9), (14, 1.25)):
            r += [boylama("m", "xaki", [(-9.4, .5), (-9.2, 1), (-8.4, 1.25), (-4, 1.2), (0, .5), (1, 0)], 14, s * x, y), boylama("k", "qora", [(-10.3, 0), (-9.9, .35), (-9.3, .5), (-9.3, .95)], 10, s * x, y)]
        return r
    return {"tana": q, "qanot_chap": qan(-1), "qanot_ong": qan(1), "dum": dum}


def tank():
    korpus = [loft("k", [(-7.6, [(0, 2), (3.4, 2), (3.4, 2.3), (0, 2.4)]), (-5, [(0, .9), (3.6, .9), (3.6, 3.5), (0, 3.6)]), (6, [(0, .9), (3.6, .9), (3.6, 3.9), (0, 3.9)]), (7.4, [(0, 1.8), (3.5, 1.8), (3.5, 3.6), (0, 3.6)])], ["xaki"], lambda s, i: 0, 0)]
    for s in (-1, 1):
        korpus += [quti("z", "qora", 1.9, 2.5, 15, s * 4.4, 1.45, 0, .9), quti("f", "xaki2", 2.2, .2, 15.4, s * 4.4, 2.95, 0, .05), quti("y", "xaki", .3, 1.1, 12.5, s * 5.45, 2.45, 0, .1)]
        korpus += [aylanma("g", "xaki2", [(s * 5.2, 0), (s * 5.2, .8), (s * 5.5, .8), (s * 5.55, .3), (s * 5.5, 0)], 10) for _ in range(5)]
        for i, o in enumerate(korpus[-5:]):
            o.location = g(0, 1.1, -5 + i * 2.5)
    minora = [loft("m", [(-3.6, [(0, 4), (1.6, 4), (1.4, 5.2), (0, 5.3)]), (-1.5, [(0, 3.9), (3.1, 3.9), (2.5, 6.4), (0, 6.6)]), (3, [(0, 3.9), (3, 3.9), (2.5, 6.5), (0, 6.7)]), (5, [(0, 4.2), (2.3, 4.2), (2, 5.9), (0, 6)])], ["xaki2"], lambda s, i: 0, 0),
              boylama("n", "xaki", [(-3.2, .55), (-6, .5), (-6, .33), (-12.4, .3), (-12.4, .5), (-13.6, .5), (-13.6, .22)], 12, 0, 4.9), aylanma("l", "xaki", [(6.4, 0), (6.4, .95), (7.05, .9), (7.1, 0)][::-1], 12, "y"), quti("a", "qora", .07, 4, .07, 1.7, 8, 3.4, 0),
              quti("c", "qizil", 1.2, .9, .1, 0, 5.4, 5.6, 0)]
    return {"korpus": korpus, "minora": minora}


def kema():                                                            # bosh dushman: 172 metrli zirhli havo kemasi
    R = lambda z: 22 * max(0, 1 - abs((z + 6) / 80 if z < -6 else (z + 6) / 92) ** 2.6) ** .5

    def qism(a, b, oldi):
        r, n = [], round((b - a) / 9)
        z = [a + (b - a) * i / n for i in range(n + 1)]
        for i in range(n):
            prof = [(z[i] + (z[i + 1] - z[i]) * k / 2, R(z[i] + (z[i + 1] - z[i]) * k / 2)) for k in range(3)]
            r += [boylama("q", ["zirh", "zirh2"][(i + oldi) % 2], prof, 26), boylama("v", "zirh2", [(z[i] - .4, R(z[i]) + .1), (z[i] - .3, R(z[i]) + .7), (z[i] + .3, R(z[i]) + .7), (z[i] + .4, R(z[i]) + .1)], 26, silliq=False)]
        for t in (a, b):
            if R(t) > 2:
                r.append(boylama("d", "qora", [(t, 0), (t, R(t))], 26))
        return r

    def toplar(z):                                                     # pastdagi to'p
        return [aylanma("t", "zirh2", [(-27, 0), (-27, 2.2), (-25.6, 3.6), (-23, 4), (-20, 4)], 14, "y")] + ikki(lambda s: quti("n", "qora", .7, .7, 7, s * 1.1, -25.4, -5, .1)), z
    old, orta, orqa = qism(-86, -30, 0), qism(-30, 28, 1), qism(28, 85, 0)
    for ro, z in ((old, -50), (orqa, 50)):
        t, _ = toplar(z)
        for o in t:
            o.location = o.location + g(0, 0, z)
        ro += t
    for r in (old, orta, orqa):                                        # qizil belbog'
        a, b = {id(old): (-62, -30), id(orta): (-30, 28), id(orqa): (28, 62)}[id(r)]
        for s in (-1, 1):
            for i in range(4):
                z = a + (b - a) * (i + .5) / 4
                r.append(quti("b", "qizil", 1.2, 2.6, (b - a) / 4 - 1, s * (R(z) + .1), 1.5, z, .2))
    old.append(boylama("bu", "qizil", [(-88.5, 0), (-86.5, 1.6), (-85, 3.4), (-83, 6.5)], 20))
    orta += [loft("g", [(-34, kes(3, -27, -20)), (-29, kes(7, -31, -20)), (-10, kes(8, -32, -20)), (10, kes(7.5, -31, -20)), (15, kes(4, -28, -20))], ["zirh"], lambda s, i: 0, 1), quti("gt", "zirh2", 13, .8, 40, 0, -20.5, -9, .2)]
    for s in (-1, 1):
        orta += [quti("dr", "chiroq", .5, 1.3, 2.6, s * (7.4 - abs(z + 10) * .055), -25.6, z, 0) for z in range(-26, 9, 5)]
        orta += [quti("u", "zirh2", 10, 1.4, 7, s * 26, -7, 16, .3), boylama("m", "zirh2", [(0, 0), (1, 3.6), (4, 5.2), (20, 5), (28, 3.6), (28, 2.8), (24, 2.6)], 18, s * 32, -8), boylama("mo", "olov", [(26, 0), (26, 2.8)], 14, s * 32, -8), boylama("mh", "qora", [(2.2, 0), (.6, 3.2)], 14, s * 32, -8)]
        orta += [aylanma("tt", "zirh2", [(20, 3.4), (23, 3.2), (24.2, 2), (24.4, 0)], 12, "y")][: s + 1]
        orqa += [qanot("f", "qizil", (s * 6, 52, 82, 0, 2.4), (s * 38, 72, 90, 0, .8), uchi="zirh2")]
    orqa += [qanot("fv", "qizil", (6, 50, 82, 0, 2.4), (44, 72, 91, 0, .8), True, "zirh2"), qanot("fp", "zirh2", (-6, 58, 80, 0, 2), (-26, 72, 86, 0, .8), True)]
    return {"old": old, "orta": orta, "orqa": orqa}


def baza():
    q = [quti("m", "beton", 176, 1.4, 176, 0, 1.3, 0, .4), quti("y", "asfalt", 28, .3, 168, -45, 2.05, 0, .05), quti("y2", "asfalt", 74, .25, 14, 0, 2.05, 52, .05)]
    q += [quti("c", "devor", 1.2, .12, 11, -45, 2.25, z, 0) for z in range(-60, 61, 20)] + [quti("c2", "devor", 1.6, .12, 9, -45 + x, 2.25, z, 0) for z in (-76, 76) for x in (-9, -5, 5, 9)]
    q += [quti("ch", "chiroq", .7, .7, .7, -45 + s * 14.6, 2.5, z, 0) for s in (-1, 1) for z in range(-80, 81, 16)]
    for z in (-42, 0, 42):                                             # yarim dumaloq angarlar
        yoy = [(math.cos(i / 10 * math.pi) * 17, 2 + math.sin(i / 10 * math.pi) * 15) for i in range(11)]
        n = [g(50 + x, y, z + d) for d in (-15, 15) for x, y in yoy]
        # angar yo'lakka (−X tomonga) emas, +Z ga qaragan; old devori ochiq ko'rinishi uchun qora eshik
        q += [jism("a", n, [(i, i + 1, i + 12, i + 11) for i in range(10)] + [tuple(range(11)), tuple(range(11, 22))], ["tom", "devor"], [0] * 10 + [1, 1], silliq=False), quti("e", "qora", 20, 9.5, .3, 50, 6.8, z + 15.1, 0), quti("e2", "sariq", 21, .6, .5, 50, 11.8, z + 15.1, 0)]
    q += [aylanma("mi", "devor", [(2, 4.6), (12, 3.4), (40, 3), (42, 5.6)], 12, "y", False), aylanma("mo", "oyna", [(42, 6), (47, 7.4)], 12, "y", False), aylanma("mt", "tom", [(47, 8), (48.6, 7.6), (50, 3), (50, 0)], 12, "y", False), quti("an", "qizil", .4, 9, .4, 0, 54, 0, 0)]
    for o in q[-4:]:
        o.location = g(4, 0, -55)
    for x, z in ((14, 20), (14, 36), (0, 28)):                          # yonilg'i baklari
        b = aylanma("bk", "devor", [(2, 6), (11, 6), (12.4, 4.4), (12.8, 0)], 18, "y")
        h = aylanma("bh", "qizil", [(8.4, 6.12), (9.8, 6.12)], 18, "y")
        b.location = h.location = g(x, 0, z)
        q += [b, h]
    r = aylanma("ra", "devor", [(0, 0), (.8, 4), (2.6, 7.4)], 16, "y")  # radar
    r.location, r.rotation_euler.x = g(18, 15, -72), -.9
    q += [r, quti("rt", "kulrang", 5, 12, 5, 18, 8, -74, .3), quti("sh", "devor", 26, 9, 12, -12, 6.5, -74, .3), quti("shd", "chiroq", 22, 1.4, .3, -12, 7.5, -67.9, 0)]
    for x, z in ((-14, -20), (-14, 4), (-14, -44)):                    # turgan samolyotlar
        p = [boylama("p", "oq", [(-8, 0), (-6, .8), (3, 1.1), (7, .7)], 10), qanot("p1", "oq", (.8, -1.5, 4, 0, .3), (6.5, 2, 4, 0, .1), uchi="yashil"), qanot("p2", "oq", (-.8, -1.5, 4, 0, .3), (-6.5, 2, 4, 0, .1), uchi="yashil"), qanot("p3", "yashil", (.6, 3, 6.6, 0, .2), (3.6, 5.5, 7, 0, .1), True)]
        for o in p:
            o.location = g(x, 4.2, z)
        q += p
    return {"baza": q}


def raketa():
    q = [boylama("t", "devor", [(-3, 0), (-2.4, .3), (-1.6, .34), (2.4, .34), (2.8, .26), (2.8, 0)], 12), boylama("b", "qizil", [(-3.05, 0), (-2.4, .31), (-2, .345)], 12)]
    for t in (0, 1):
        q += ikki(lambda s: qanot("f", "kulrang", (s * .3, 1.4, 2.7, 0, .08), (s * 1.1, 2.2, 2.9, 0, .04), bool(t)))
    return {"raketa": q}


def bomba():
    q = [boylama("t", "xaki", [(-2, 0), (-1.6, .5), (-.6, .72), (.8, .6), (2, .2)], 12), boylama("b", "sariq", [(-1.3, .6), (-1.3, .64), (-1, .7), (-1, .6)], 12)]
    for t in (0, 1):
        q += ikki(lambda s: qanot("f", "kulrang", (s * .1, 1, 2.6, 0, .08), (s * .9, 1.7, 2.6, 0, .05), bool(t)))
    return {"bomba": q}


def sovga(rang):                                                       # shar osilgan ta'minot qutisi
    def f():
        q = [quti("k", rang, 9, 9, 9, 0, 0, 0, .6)]
        q += [quti("r", "devor", 9.5, 1, 9.5, 0, y, 0, .2) for y in (-4.2, 4.2)]
        for a, b in ((5.6, 2), (2, 5.6)):                                # to'rt tomonidagi oq xoch
            q += [quti("x", "oq", 9.4, a, b, 0, 0, 0, 0), quti("x2", "oq", a, b, 9.4, 0, 0, 0, 0)]
        return {"quti": q}
    return f


def shar():
    q = [aylanma("s", "devor", [(8, 0), (9, 1.6), (13, 5), (18, 7.4), (23, 7.4), (27, 4.6), (28.4, 0)], 16, "y"), aylanma("h", "qizil", [(19, 7.55), (22, 7.55)], 16, "y")]
    q += [quti("i", "qora", .15, 5.5, .15, sx * 1.2, 7, sz * 1.2, 0) for sx in (-1, 1) for sz in (-1, 1)]
    return {"shar": q}


#       nom: (yasovchi, rasm uchun masofa, balandlik, qarash balandligi, soya masofasi)
MODELLAR = {"burgut": (burgut, 19, 7, 0, 3), "yirtqich": (yirtqich, 19, 7, 0, 3), "bombachi": (bombachi, 46, 17, 0, 6), "tank": (tank, 24, 11, 3, 4), "kema": (kema, 170, 40, 0, 20), "baza": (baza, 180, 110, 0, 12),
            "raketa": (raketa, 8, 3, 0, 1), "bomba": (bomba, 6, 2, 0, 1), "quti_jon": (sovga("yashil"), 24, 10, 0, 4), "quti_raketa": (sovga("sariq"), 24, 10, 0, 4), "shar": (shar, 45, 22, 16, 5)}
for nom in sys.argv[2:] or MODELLAR:
    yasash, uzoq, baland, qaray, masofa = MODELLAR[nom]
    tozala()
    obyektlar = [birlashtir(b, royxat) for b, royxat in yasash().items()]
    soyala(obyektlar, yer=False, masofa=masofa)
    saqla(nom, obyektlar)
    rasmga_ol(nom, uzoq=uzoq, baland=baland, qaray=qaray)
