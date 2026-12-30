"""Manim bilan har bosqich uchun jonli reja (radar + taqqoslash) -> web/video/bosqich1.webm ...

    node asboblar/bosqich_malumot.mjs > bosqichlar.json
    python asboblar/grafik_manim.py bosqichlar.json <vaqtinchalik papka> [1 2 3 4 5]
"""
import json
import math
import subprocess
import sys
from pathlib import Path

from manim import (DOWN, LEFT, PI, RIGHT, TAU, UP, Circle, Create, Dot, FadeIn, GrowFromCenter, GrowFromEdge, Line, Rectangle, Rotate, Scene, Sector, Square, Text, Triangle, VGroup,
                   Write, Flash, linear, tempconfig)

M = json.loads(Path(sys.argv[1]).read_text("utf-8-sig"))
Text.set_default(font="Segoe UI")
PAPKA = Path(__file__).resolve().parent.parent / "web" / "video"
YASHIL, SARIQ, QIZIL, KOK, OCH = "#7fe0c0", "#ffcf5c", "#ff5a45", "#6cc4f0", "#a9c3cc"
NOM = {"halqa": "Halqa", "qiruvchi": "Qiruvchi", "tank": "Tank", "bombachi": "Bombachi", "kema": "Osmon kemasi"}
MASLAHAT = ["Halqalar navbat bilan sariq yonadi", "Orqasiga o'ting, forsaj bilan quving", "Pastlab otib, darrov ko'tariling", "Bomba tushmasidan yo'lini to'sing", "Raketa kelsa, E bilan tuzoq tashlang"]


def joylar(tur, i):                         # jang.js dagi joylashuvga mos (metr): x — yon, y — oldinga
    if tur == "halqa":
        return math.sin(i * 1.3) * 300, 700 + i * 650
    if tur == "qiruvchi":
        return [-700, 500, -150, 820][i % 4], 1500 + i * 300
    if tur == "tank":
        return [-800, 300, -350, 750, 60, -600][i % 6], 1400 + (i * 530) % 1500
    if tur == "bombachi":
        return (i - 2) * 170, 3300 + i * 260
    return 0, 2200


class Reja(Scene):
    n = 0

    def construct(self):
        b, T, soz = M["bosqichlar"][self.n], M["turlar"], M["sozlama"]
        nishon = [(t, *joylar(t, i)) for t, s in b["nishonlar"].items() for i in range(s)]
        eng = max(y for _, _, y in nishon) * 1.08
        R, mk = 2.75, [-3.75, -.45, 0]
        radar = VGroup(Circle(R, color=YASHIL, stroke_width=4, fill_color="#0e2a30", fill_opacity=1), *[Circle(R * k, color=YASHIL, stroke_width=1.2, stroke_opacity=.5) for k in (.33, .66)],
                       Line([-R, 0, 0], [R, 0, 0], stroke_width=1, color=YASHIL, stroke_opacity=.4), Line([0, -R, 0], [0, R, 0], stroke_width=1, color=YASHIL, stroke_opacity=.4)).move_to(mk)
        nurli = Sector(radius=R, angle=PI / 5, color=YASHIL, fill_opacity=.28, stroke_width=0).shift(mk)
        P = lambda x, y: [mk[0] + x / eng * R * 1.7, mk[1] - R * .82 + y / eng * R * 1.62, 0]
        men = Triangle(color="#ffffff", fill_opacity=1).scale(.15).move_to(P(0, 0))
        belgi = VGroup(*[(Circle(.16, color=SARIQ, stroke_width=5) if t == "halqa" else Square(.24, color=QIZIL, fill_opacity=1) if t == "tank" else Rectangle(width=.34, height=.8, color=QIZIL, fill_opacity=1) if t == "kema"
                           else Triangle(color=QIZIL, fill_opacity=1).scale(.17).rotate(PI)).move_to(P(x, y)) for t, x, y in nishon])
        nom = Text(f"{self.n + 1}. {b['nom']}", font_size=46, weight="BOLD", color=SARIQ).to_corner(UP + LEFT, buff=.35)
        self.add(radar)
        self.play(Write(nom), GrowFromCenter(men), run_time=.7)
        self.add(nurli)
        if b.get("baza"):
            self.add(Dot(P(0, 250), radius=.17, color=KOK), Text("BAZA", font_size=18, color=KOK).next_to(P(0, 250), RIGHT, buff=.22))

        # o'ng tomon: ustunlar bilan taqqoslash
        qator, tur = [], [t for t in b["nishonlar"]]
        jang = [t for t in tur if t != "halqa"]
        kmh = lambda v: f"{v * 3.6:.0f} km/soat"
        if jang:
            qator += [("TEZLIK", None, None, 0), ("Siz", soz["tezlik"], YASHIL, 220), ("Forsajda", soz["forsaj"], KOK, 220)] + [(NOM[t], T[t].get("tezlik", 0), QIZIL, 220) for t in jang]
            katta = max(T[t]["jon"] for t in jang)
            qator += [("NECHTA O'Q KERAK", None, None, 0)] + [(NOM[t], math.ceil(T[t]["jon"] / soz["oqZarari"]), SARIQ, math.ceil(katta / soz["oqZarari"])) for t in jang]
        else:
            uzoq = [0] + [math.dist(joylar("halqa", i), joylar("halqa", i + 1)) for i in range(len(nishon) - 1)]
            uzoq[0] = math.hypot(*joylar("halqa", 0))
            qator += [("HALQALAR ORASI", None, None, 0)] + [(f"{i + 1}-halqa", u, SARIQ, max(uzoq)) for i, u in enumerate(uzoq)]
        y, ustun, keyin = 2.35, [], []
        for yozuv, v, rang, m in qator:
            if v is None:
                y -= .18
                keyin.append(Text(yozuv, font_size=25, weight="BOLD", color=YASHIL).move_to([0, y, 0]).align_to([.1, 0, 0], LEFT))
                y -= .52
                continue
            keyin.append(Text(yozuv, font_size=22, color=OCH).move_to([0, y, 0]).align_to([.1, 0, 0], LEFT))
            e = max(.05, v / m * 2.55)
            u = Rectangle(width=e, height=.27, color=rang, fill_opacity=1, stroke_width=0).move_to([2.25 + e / 2, y, 0])
            q = f"{v:.0f} ta" if rang == SARIQ and jang else f"{v:.0f} m" if rang == SARIQ else kmh(v) if v else "joyida turadi"
            ustun.append((u, Text(q, font_size=20, weight="BOLD", color="#ffffff").next_to(u, RIGHT, buff=.12)))
            y -= .47
        yoz = Text(MASLAHAT[self.n], font_size=23, color="#ffffff").move_to([0, -3.35, 0]).align_to([.1, 0, 0], LEFT)
        self.play(Rotate(nurli, -TAU * .6, about_point=mk, rate_func=linear), *[FadeIn(q, shift=RIGHT * .2) for q in belgi], *[FadeIn(k) for k in keyin], run_time=1.6)
        self.play(Rotate(nurli, -TAU * .6, about_point=mk, rate_func=linear), *[GrowFromEdge(u, LEFT) for u, _ in ustun], *[FadeIn(q) for _, q in ustun], run_time=1.6)
        self.play(Rotate(nurli, -TAU * .5, about_point=mk, rate_func=linear), FadeIn(yoz, shift=UP * .2), *[Flash(q, color=SARIQ, line_length=.12, num_lines=8, flash_radius=.3) for q in belgi], run_time=1.4)
        self.play(Rotate(nurli, -TAU, about_point=mk, rate_func=linear), run_time=2.8)


vaqtincha = Path(sys.argv[2])
for k in sys.argv[3:] or "12345":
    with tempconfig({"pixel_width": 768, "pixel_height": 432, "frame_rate": 24, "background_color": "#0b1a24", "media_dir": str(vaqtincha / f"b{k}"), "disable_caching": True, "verbosity": "ERROR", "progress_bar": "none", "output_file": f"b{k}"}):
        s = Reja()
        s.n = int(k) - 1
        s.render()
        mp4 = Path(s.renderer.file_writer.movie_file_path)
    PAPKA.mkdir(parents=True, exist_ok=True)
    chiq = PAPKA / f"bosqich{k}.webm"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-an", "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", str(chiq)], check=True)
    print(chiq.name, chiq.stat().st_size // 1024, "KB", flush=True)
