"""Blender (bpy) uchun yordamchi funksiyalar: modellar_blender.py shulardan foydalanadi."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

CHIQISH = Path(__file__).resolve().parent.parent / "web" / "modellar"
RASM = Path(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1] != "-" else None      # berilsa, tekshirish uchun rasm ham chizadi

RANGLAR = {                                 # nom: (rang, metall, g'adir-budirlik)
    "oq": ((.62, .66, .7), .3, .4), "kulrang": ((.2, .23, .26), .3, .45), "yashil": ((.02, .32, .26), .2, .4), "oyna": ((.02, .05, .08), .3, .06),
    "qora": ((.022, .024, .03), 0, .6), "xrom": ((.35, .33, .32), 1, .25), "chiroq": ((1, .72, .32), 0, .3), "olov": ((1, .32, .06), 0, .3),
    "dushman": ((.115, .1, .125), .3, .45), "dushman2": ((.2, .18, .21), .3, .45), "qizil": ((.5, .03, .02), .2, .4),
    "xaki": ((.13, .15, .08), .1, .7), "xaki2": ((.22, .235, .13), .1, .7), "zirh": ((.09, .085, .12), .4, .45), "zirh2": ((.17, .155, .21), .4, .45),
    "beton": ((.3, .31, .31), 0, .95), "asfalt": ((.06, .065, .07), 0, .95), "devor": ((.5, .52, .53), 0, .8), "tom": ((.05, .19, .33), .2, .5), "sariq": ((.8, .5, .04), 0, .5),
}
MAT = {}


def tozala():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT.clear()


def mat(nom):
    if nom not in MAT:
        rang, metall, gadir = RANGLAR[nom]
        m = bpy.data.materials.new(nom)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*rang, 1)
        b.inputs["Metallic"].default_value = metall
        b.inputs["Roughness"].default_value = gadir
        MAT[nom] = m
    return MAT[nom]


def g(x, y, z):                             # o'yin koordinatasi -> Blender koordinatasi
    return Vector((x, -z, y))


def jism(nom, nuqta, yuz, matlar, yuz_mat=None, silliq=True):
    me = bpy.data.meshes.new(nom)
    me.from_pydata(nuqta, [], yuz)
    for m in matlar:
        me.materials.append(mat(m))
    for i, p in enumerate(me.polygons):
        p.material_index = yuz_mat[i] if yuz_mat else 0
        p.use_smooth = silliq
    o = bpy.data.objects.new(nom, me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


def modifikator(o, tur, **k):
    m = o.modifiers.new(tur, tur)
    for a, b in k.items():
        setattr(m, a, b)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def loft(nom, halqalar, matlar, tanla, daraja=2):
    """Yarim kesimlarni (x>=0) ko'zgu qilib, bir-biriga ulab, silliq jism yasaydi."""
    toliq = []
    for z, yarim in halqalar:                # birinchi va oxirgi nuqta o'rtada (x=0) yotadi
        toliq.append([g(x, y, z) for x, y in yarim] + [g(-x, y, z) for x, y in reversed(yarim[1:-1])])
    n = len(toliq[0])
    nuqta = [p for h in toliq for p in h]
    yuz, ym = [], []
    for s in range(len(toliq) - 1):
        for i in range(n):
            j = (i + 1) % n
            yuz.append((s * n + i, s * n + j, (s + 1) * n + j, (s + 1) * n + i))
            yarim_i = i if i < len(halqalar[0][1]) - 1 else n - 1 - i
            ym.append(tanla(s, yarim_i))
    yuz += [tuple(range(n)), tuple(range((len(toliq) - 1) * n, len(toliq) * n))]
    ym += [tanla(-1, 0), tanla(-2, 0)]
    o = jism(nom, nuqta, yuz, matlar, ym)
    if daraja:
        modifikator(o, "SUBSURF", levels=daraja, render_levels=daraja)
    return o


def quti(nom, m, w, h, d, x, y, z, faska=.03, bur=0):
    a, b, c = w / 2, h / 2, d / 2
    n = [g(sx * a, sy * b, sz * c) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = jism(nom, n, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [m], silliq=False)
    if faska:
        modifikator(o, "BEVEL", width=min(faska, w / 3, h / 3, d / 3), segments=2)
    o.rotation_euler.x = bur
    o.location = g(x, y, z)
    return o


def aylanma(nom, m, profil, qirra=24, oq="x", silliq=True):
    """Profilni (masofa, radius) o'q atrofida aylantiradi: g'ildirak, bochka, konus."""
    nuqta, yuz, k = [], [], len(profil)
    for i in range(qirra):
        b = i / qirra * math.tau
        for u, r in profil:
            nuqta.append(g(u, r * math.cos(b), r * math.sin(b)) if oq == "x" else g(r * math.cos(b), u, r * math.sin(b)))
    for i in range(qirra):
        j = (i + 1) % qirra
        for s in range(k - 1):
            yuz.append((i * k + s, j * k + s, j * k + s + 1, i * k + s + 1))
    o = jism(nom, nuqta, yuz, [m], silliq=silliq)
    modifikator(o, "WELD", merge_threshold=.0005)
    return o


def birlashtir(nom, royxat):
    bpy.ops.object.select_all(action="DESELECT")
    for o in royxat:
        o.select_set(True)
    bpy.context.view_layer.objects.active = royxat[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = nom
    return o


def soyala(obyektlar, yer=True, namuna=32, masofa=1.2):
    """Cycles bilan burchak soyalarini (AO) hisoblab, nuqta ranglariga yozadi."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = namuna
    sc.cycles.device = "CPU"
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = masofa
    taglik = quti("taglik", "qora", 30, .1, 30, 0, -.06, 0, 0) if yer else None
    for o in obyektlar:
        a = o.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = a
        o.data.color_attributes.render_color_index = 0
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if taglik:
        bpy.data.objects.remove(taglik)


def saqla(nom, obyektlar):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obyektlar:
        o.select_set(True)
    CHIQISH.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(CHIQISH / f"{nom}.glb"), export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_animations=False, export_texcoords=False, export_vertex_color="ACTIVE",
                              export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    uch = sum(len(p.vertices) - 2 for o in obyektlar for p in o.data.polygons)
    print(f"{nom}: {uch} uchburchak, {(CHIQISH / f'{nom}.glb').stat().st_size // 1024} KB", flush=True)


def rasmga_ol(nom, uzoq=7.5, baland=2.6, qaray=.7):
    if not RASM:
        return
    sc = bpy.context.scene

    k = bpy.data.objects.new("k", bpy.data.cameras.new("k"))
    q = bpy.data.objects.new("q", bpy.data.lights.new("q", "SUN"))
    q.data.energy, q.rotation_euler = 3.5, (.8, .3, .4)
    for o in (k, q):
        sc.collection.objects.link(o)
    sc.camera = k
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1)
    sc.cycles.samples, sc.cycles.use_denoising = 12, False
    sc.render.resolution_x, sc.render.resolution_y = 300, 190
    for i, (x, z) in enumerate([(.62, -.78), (.62, .78)]):
        k.data.clip_end = 2000
        k.location = g(x * uzoq, baland, z * uzoq)
        k.rotation_euler = (g(0, qaray, 0) - k.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(RASM / f"{nom}{i}.png")
        bpy.ops.render.render(write_still=True)


