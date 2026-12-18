#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Mini-ville Mugunga — générateur de rendus (Pillow, sans autre dépendance)

Produit deux images A3 paysage (~300 dpi) dans ville/assets/ :
  - plan-moderne.png : plan du RDC au trait, meublé, coté, avec cartouche ;
  - plan-3d.png      : vue isométrique 3D coupée à 1 m, meublée.

Les données (pièces, murs, ouvertures) sont le miroir de js/data.js.

Usage :  python3 scripts/rendus.py
"""
from PIL import Image, ImageDraw, ImageFont
import math
import os

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "assets")

T = 0.15  # épaisseur des murs (m)

# --------------------------------------------------------------- polices ---
FONTS = "/usr/share/fonts/truetype/dejavu"
_cache = {}


def police(taille, gras=False):
    cle = (taille, gras)
    if cle not in _cache:
        nom = "DejaVuSans-Bold.ttf" if gras else "DejaVuSans.ttf"
        _cache[cle] = ImageFont.truetype(os.path.join(FONTS, nom), taille)
    return _cache[cle]


# ------------------------------------------------------------- palette -----
ENCRE = (43, 39, 36)
ENCRE_DOUX = (124, 114, 99)
GRIS = (185, 178, 164)
PAPIER = (247, 244, 238)
MUR_COUL = (43, 39, 36)

COUL_PIECE = {
    "cuisine": (242, 227, 196),
    "chenfant": (223, 233, 241),
    "chvisite": (223, 233, 241),
    "chparent": (217, 227, 238),
    "salon": (243, 224, 216),
    "distrib": (236, 231, 219),
    "toilette": (216, 231, 235),
    "douchep": (216, 231, 235),
    "veranda": (222, 236, 211),
}

PIECES = [
    ("cuisine", "CUISINE", 0, 0, 4, 2, 8),
    ("chenfant", "CHAMBRE ENFANT", 4, 0, 2, 2, 4),
    ("chvisite", "CHAMBRE VISITE", 6, 0, 2, 2, 4),
    ("salon", "SALLE À MANGER & SALON", 0, 2, 4, 6, 24),
    ("distrib", "DISTRIBUTION", 4, 2, 2, 2, 4),
    ("toilette", "TOILETTE & DOUCHE", 6, 2, 2, 1, 2),
    ("douchep", "DOUCHE PARENTS", 6, 3, 2, 1, 2),
    ("chparent", "CHAMBRE PARENTS", 4, 4, 4, 4, 16),
    ("veranda", "VÉRANDA", 0, 8, 4, 1, 4),
]

MURS = [
    (0, 0, 8, 0), (0, 2, 8, 2), (6, 3, 8, 3), (4, 4, 8, 4),
    (0, 8, 4, 8), (4, 8, 8, 8),
    (0, 0, 0, 8), (4, 0, 4, 2), (6, 0, 6, 2), (8, 0, 8, 8),
    (6, 2, 6, 4), (4, 4, 4, 8),
]

OUVERTURES = [
    # fenêtres : (sens, pos_mur, pos_along, largeur)
    ("H", 0, 1.0, 1.2), ("H", 0, 4.5, 1.0), ("H", 0, 6.5, 1.0),
    ("V", 0, 2.7, 1.0), ("V", 8, 3.2, 0.6), ("H", 8, 5.7, 1.45),
]
PORTES = [
    # (sens, pos_mur, pos_along, largeur, dir, double)
    ("H", 2, 1.3, 1.6, "nord", True),
    ("H", 2, 4.5, 0.8, "nord", False),
    ("H", 2, 6.5, 0.8, "nord", False),
    ("V", 6, 2.3, 0.7, "ouest", False),
    ("H", 4, 4.4, 0.9, "sud", False),
    ("H", 4, 6.6, 0.8, "sud", False),
    ("H", 8, 1.3, 1.6, "nord", True),
]

# (type, x, y, l, p, hauteur)  — coordonnées du plan, mètres
MEUBLES = [
    # cuisine
    ("comptoir", 0.18, 0.16, 3.6, 0.6, 0.9), ("comptoir", 0.18, 0.76, 0.6, 1.05, 0.9),
    ("evier", 0.95, 0.3, 0.6, 0.32, 0.05), ("feu", 2.3, 0.3, 0.6, 0.32, 0.05),
    ("frigo", 3.12, 1.15, 0.68, 0.68, 1.8),
    ("table", 1.7, 1.18, 1.05, 0.68, 0.75),
    ("chaise", 1.82, 0.9, 0.36, 0.36, 0.45), ("chaise", 1.82, 1.9, 0.36, 0.36, 0.45),
    ("chaise", 2.82, 1.34, 0.36, 0.36, 0.45),
    # chambre enfant
    ("lit", 4.42, 0.16, 1.12, 1.78, 0.45), ("bureau", 5.55, 0.25, 0.33, 0.95, 0.75),
    ("armoire", 5.5, 1.32, 0.38, 0.58, 1.7),
    # chambre visite
    ("lit", 6.42, 0.16, 1.12, 1.78, 0.45), ("armoire", 7.52, 0.25, 0.38, 1.0, 1.7),
    ("chevet", 6.12, 0.18, 0.3, 0.3, 0.45),
    # chambre parents
    ("lit", 5.25, 4.22, 1.62, 1.98, 0.5),
    ("chevet", 4.86, 4.25, 0.36, 0.36, 0.5), ("chevet", 6.9, 4.25, 0.36, 0.36, 0.5),
    ("armoire", 7.4, 5.3, 0.45, 1.85, 1.95),
    ("bureau", 4.25, 6.2, 0.42, 1.1, 0.75),
    ("tapis", 4.95, 6.35, 2.3, 1.35, 0.02), ("banc", 5.45, 6.45, 1.3, 0.42, 0.42),
    # salon / salle à manger
    ("table", 1.15, 2.75, 1.7, 0.95, 0.75),
    ("chaise", 1.35, 2.4, 0.4, 0.4, 0.45), ("chaise", 1.95, 2.4, 0.4, 0.4, 0.45),
    ("chaise", 2.55, 2.4, 0.4, 0.4, 0.45), ("chaise", 1.35, 3.72, 0.4, 0.4, 0.45),
    ("chaise", 1.95, 3.72, 0.4, 0.4, 0.45), ("chaise", 2.55, 3.72, 0.4, 0.4, 0.45),
    ("buffet", 3.35, 2.65, 0.48, 1.35, 0.85),
    ("canape", 0.35, 5.15, 2.3, 0.88, 0.7), ("canape", 0.35, 6.25, 0.88, 0.95, 0.7),
    ("tablebasse", 1.6, 6.05, 1.15, 0.62, 0.35),
    ("meuble", 3.38, 5.55, 0.45, 1.45, 0.5),
    ("tapis", 1.3, 5.75, 1.95, 1.55, 0.02), ("plante", 3.25, 7.45, 0.55, 0.55, 0.7),
    # distribution
    ("console", 5.55, 2.15, 0.38, 1.0, 0.8), ("tapis", 4.4, 2.45, 0.9, 1.3, 0.02),
    # toilette & douche
    ("wc", 7.52, 2.12, 0.42, 0.58, 0.75), ("lavabo", 6.18, 2.12, 0.62, 0.46, 0.85),
    ("douche", 6.25, 2.52, 0.85, 0.42, 0.12),
    # douche parents
    ("douche", 7.05, 3.12, 0.85, 0.82, 0.12), ("lavabo", 6.18, 3.12, 0.62, 0.46, 0.85),
    ("lavelinge", 6.18, 3.6, 0.62, 0.62, 0.85),
    # véranda
    ("tapis", 0.25, 8.06, 3.5, 0.85, 0.02),
    ("canape", 0.42, 8.18, 0.62, 0.62, 0.7), ("canape", 1.95, 8.18, 0.62, 0.62, 0.7),
    ("tablebasse", 1.02, 8.22, 0.52, 0.52, 0.45),
    ("plante", 2.92, 8.16, 0.5, 0.5, 0.7), ("plante", 0.66, 8.28, 0.4, 0.4, 0.5),
]

COUL3D = {
    "comptoir": (230, 223, 210), "evier": (195, 202, 210), "feu": (185, 192, 200),
    "frigo": (221, 227, 232), "table": (201, 160, 106), "chaise": (201, 160, 106),
    "bureau": (201, 160, 106), "meuble": (201, 160, 106), "buffet": (201, 160, 106),
    "console": (201, 160, 106), "armoire": (224, 216, 200), "lit": (240, 236, 228),
    "chevet": (201, 160, 106), "canape": (127, 179, 173), "tablebasse": (201, 160, 106),
    "tapis": (232, 221, 201), "wc": (244, 242, 238), "lavabo": (244, 242, 238),
    "douche": (207, 224, 228), "plante": (127, 168, 107), "banc": (201, 160, 106),
    "lavelinge": (221, 227, 232),
}


def clair(c, f):
    return tuple(min(255, int(v * f)) for v in c)


def sombre(c, f):
    return tuple(max(0, int(v * f)) for v in c)


# ============================================================================
#  PLAN 2D MODERNE
# ============================================================================

def dessiner_porte(d, S, X0, Y0, sens, pos_mur, pos_along, largeur, dir_, double):
    """Arcs de porte + battants dans le plan 2D."""
    def P(x, y):
        return (X0 + x * S, Y0 + y * S)

    # (pivot_gauche, largeur de feuille)
    feuilles = [(True, largeur / 2), (False, largeur / 2)] if double else [(True, largeur)]
    for gauche, lar in feuilles:
        if sens == "H":
            hy = pos_mur
            hx = pos_along + (0 if gauche else largeur)
            r = lar * S
            s = 1 if gauche else -1
            bx, by = hx, pos_mur + (lar if dir_ == "sud" else -lar)
            ax, ay = hx + s * lar, hy
        else:
            hx = pos_mur
            hy = pos_along + (0 if gauche else largeur)
            r = lar * S
            s = 1 if gauche else -1
            bx, by = pos_mur + (lar if dir_ == "est" else -lar), hy
            ax, ay = hx, hy + s * lar
        cx, cy = P(hx, hy)
        px, py = P(bx, by)
        qx, qy = P(ax, ay)
        balayage = 1 if ((ax - hx) * (by - hy) - (ay - hy) * (bx - hx)) < 0 else 0
        d.line([(cx, cy), (px, py)], fill=ENCRE_DOUX, width=max(2, int(S * 0.022)))
        # arc : polygone approximant le quart de cercle (charnière → battant)
        n = 18
        pts = []
        a0 = math.atan2(qy - cy, qx - cx)
        a1 = math.atan2(py - cy, px - cx)
        if balayage == 1:
            while a1 > a0:
                a1 -= 2 * math.pi
        else:
            while a1 < a0:
                a1 += 2 * math.pi
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        d.line(pts, fill=ENCRE_DOUX, width=max(2, int(S * 0.016)))


def plan_2d():
    W, H = 3508, 2480
    S = 178.0
    X0, Y0 = 500.0, 470.0

    img = Image.new("RGB", (W, H), PAPIER)
    d = ImageDraw.Draw(img, "RGBA")

    def P(x, y):
        return (X0 + x * S, Y0 + y * S)

    # --- bandeau haut
    d.rectangle([0, 0, W, 268], fill=(232, 224, 208))
    d.text((150, 88), "PLAN DE REZ-DE-CHAUSSÉE", font=police(34, True), fill=ENCRE_DOUX)
    d.text((150, 132), "MAISON D'HABITATION — 8,00 × 8,00 m", font=police(64, True), fill=ENCRE)
    d.text((W - 150, 118), "RDC / GOMA / MUGUNGA — CCLK · Plan n° 001",
           font=police(30), fill=ENCRE_DOUX, anchor="rm")
    d.text((W - 150, 170), "Toiture cachée · versants V5 · véranda 4 × 1 m",
           font=police(30, True), fill=(176, 107, 63), anchor="rm")

    # --- fond de parcelle autour de la maison
    gx0, gy0 = P(-1.1, -0.75)
    gx1, gy1 = P(9.1, 10.15)
    d.rounded_rectangle([gx0, gy0, gx1, gy1], radius=26, fill=(238, 242, 230), outline=(214, 222, 200), width=3)

    # --- remplissage des pièces
    for pid, nom, x, y, l, p, aire in PIECES:
        a, b = P(x + T / 2, y + T / 2)
        c, e = P(x + l - T / 2, y + p - T / 2)
        d.rectangle([a, b, c, e], fill=COUL_PIECE[pid])

    # --- terrasse en pierre naturelle sous la véranda (style façade de référence)
    a, b = P(0 + T / 2, 8 + T / 2)
    c, e = P(4 - T / 2, 9 - T / 2)
    d.rectangle([a, b, c, e], fill=(223, 209, 185))
    for i in range(3):
        yy = 8.22 + i * 0.26
        d.line([a, Y0 + yy * S, c, Y0 + yy * S], fill=(196, 180, 152), width=2)

    # --- ombre douce des murs puis murs
    for (x1, y1, x2, y2) in MURS:
        ax, ay = P(min(x1, x2) - T / 2 + 0.06, min(y1, y2) - T / 2 + 0.06)
        bx, by = P(max(x1, x2) + T / 2 + 0.06, max(y1, y2) + T / 2 + 0.06)
        d.rectangle([ax, ay, bx, by], fill=(208, 200, 186))
    for (x1, y1, x2, y2) in MURS:
        ax, ay = P(min(x1, x2) - T / 2, min(y1, y2) - T / 2)
        bx, by = P(max(x1, x2) + T / 2, max(y1, y2) + T / 2)
        d.rectangle([ax, ay, bx, by], fill=MUR_COUL)

    # --- fenêtres : trou blanc + 2 filets
    for (sens, pos_mur, pos_along, lar) in OUVERTURES:
        if sens == "H":
            a = P(pos_along, pos_mur - T / 2)
            b = P(pos_along + lar, pos_mur + T / 2)
            d.rectangle([a, b], fill=PAPIER)
            ya = Y0 + pos_mur * S - S * T * 0.16
            yb = Y0 + pos_mur * S + S * T * 0.16
            d.line([X0 + pos_along * S, ya, X0 + (pos_along + lar) * S, ya], fill=ENCRE, width=3)
            d.line([X0 + pos_along * S, yb, X0 + (pos_along + lar) * S, yb], fill=ENCRE, width=3)
        else:
            a = P(pos_mur - T / 2, pos_along)
            b = P(pos_mur + T / 2, pos_along + lar)
            d.rectangle([a, b], fill=PAPIER)
            xa = X0 + pos_mur * S - S * T * 0.16
            xb = X0 + pos_mur * S + S * T * 0.16
            d.line([xa, Y0 + pos_along * S, xa, Y0 + (pos_along + lar) * S], fill=ENCRE, width=3)
            d.line([xb, Y0 + pos_along * S, xb, Y0 + (pos_along + lar) * S], fill=ENCRE, width=3)

    # --- portes
    for (sens, pos_mur, pos_along, lar, dir_, dbl) in PORTES:
        if sens == "H":
            a = P(pos_along, pos_mur - T / 2)
            b = P(pos_along + lar, pos_mur + T / 2)
        else:
            a = P(pos_mur - T / 2, pos_along)
            b = P(pos_mur + T / 2, pos_along + lar)
        d.rectangle([a, b], fill=PAPIER)
        dessiner_porte(d, S, X0, Y0, sens, pos_mur, pos_along, lar, dir_, dbl)

    # --- mobilier
    for (typ, x, y, l, p, h) in MEUBLES:
        a, b = P(x, y)
        c, e = P(x + l, y + p)
        box = [a, b, c, e]
        trait = (176, 168, 152)
        if typ == "tapis":
            d.rounded_rectangle(box, radius=int(S * 0.06), fill=(238, 230, 214), outline=(216, 205, 186), width=2)
            continue
        d.rounded_rectangle(box, radius=max(6, int(S * 0.03)), fill=(255, 255, 255), outline=trait, width=3)
        if typ == "lit":
            ix = S * 0.06
            d.rounded_rectangle([a + ix, b + ix, c - ix, e - S * 0.16], radius=8,
                                fill=(238, 242, 247), outline=trait, width=2)
            d.rounded_rectangle([a + S * 0.14, b + S * 0.1, c - S * 0.14, b + S * 0.42],
                                radius=8, fill=(255, 255, 255), outline=trait, width=2)
        elif typ == "canape":
            d.line([a + S * 0.06, b + (e - b) * 0.38, c - S * 0.06, b + (e - b) * 0.38], fill=trait, width=3)
            d.line([a + S * 0.06, b + S * 0.06, a + S * 0.06, e - S * 0.06], fill=trait, width=3)
            d.line([c - S * 0.06, b + S * 0.06, c - S * 0.06, e - S * 0.06], fill=trait, width=3)
        elif typ in ("comptoir", "meuble", "buffet", "armoire", "bureau", "console", "banc"):
            if (c - a) > (e - b):
                d.line([a + S * 0.05, b + (e - b) / 2, c - S * 0.05, b + (e - b) / 2], fill=trait, width=2)
            else:
                d.line([a + (c - a) / 2, b + S * 0.05, a + (c - a) / 2, e - S * 0.05], fill=trait, width=2)
        elif typ == "evier" or typ == "feu":
            r = min(c - a, e - b) * 0.32
            for k in (0.3, 0.7):
                cxk = a + (c - a) * k
                d.ellipse([cxk - r, b + (e - b) / 2 - r, cxk + r, b + (e - b) / 2 + r],
                          outline=trait, width=3)
        elif typ == "wc":
            d.rounded_rectangle([a + (c - a) * 0.12, b + (e - b) * 0.22, c - (c - a) * 0.12, e - S * 0.03],
                                radius=14, outline=trait, width=3)
        elif typ == "lavabo":
            d.ellipse([a + (c - a) * 0.14, b + (e - b) * 0.18, c - (c - a) * 0.14, e - (e - b) * 0.12],
                      outline=trait, width=3)
        elif typ == "douche":
            d.line([a + 6, b + 6, c - 6, e - 6], fill=trait, width=2)
            d.line([c - 6, b + 6, a + 6, e - 6], fill=trait, width=2)
            rr = 8
            d.ellipse([(a + c) / 2 - rr, (b + e) / 2 - rr, (a + c) / 2 + rr, (b + e) / 2 + rr],
                      fill=trait)
        elif typ == "plante":
            d.ellipse([a + (c - a) * 0.18, b + (e - b) * 0.18, c - (c - a) * 0.18, e - (e - b) * 0.18],
                      fill=(151, 185, 127), outline=(110, 145, 88), width=3)
        elif typ == "frigo":
            d.line([a + (c - a) * 0.75, b + S * 0.07, a + (c - a) * 0.75, e - S * 0.07], fill=trait, width=3)
        elif typ in ("table", "chaise", "tablebasse"):
            pass

    # --- véranda : poteaux carrés (1 à gauche, 2 au milieu), grille de sécurité, marches
    for px_ in (0.42, 1.76, 2.24):
        a, b = P(px_ - 0.16, 8.72 - 0.16)
        c, e = P(px_ + 0.16, 8.72 + 0.16)
        d.rectangle([a - 7, b - 7, c + 7, e + 7], fill=(58, 55, 62))
        d.rectangle([a, b, c, e], fill=MUR_COUL)
    for i in range(7):
        xx = 1.38 + i * 0.25
        d.line([X0 + xx * S, Y0 + 8.13 * S, X0 + xx * S, Y0 + 8.62 * S], fill=ENCRE_DOUX, width=3)
    d.line([X0 + 1.33 * S, Y0 + 8.13 * S, X0 + 2.93 * S, Y0 + 8.13 * S], fill=ENCRE_DOUX, width=4)
    for k in range(2):
        yy = 9.0 + (k + 1) * 0.225
        d.line([X0 + 0.6 * S, Y0 + yy * S, X0 + 3.4 * S, Y0 + yy * S], fill=ENCRE_DOUX, width=3)

    # --- étiquettes des pièces
    for pid, nom, x, y, l, p, aire in PIECES:
        cx, cy = P(x + l / 2, y + p / 2)
        f1 = police(30, True) if l >= 1.9 else police(21, True)
        f2 = police(25) if l >= 1.9 else police(18)
        if l < 1.9:  # pièces étroites : texte vertical
            txt = f"{nom}  ·  {aire:g} m²"
            tmp = Image.new("RGBA", (int(len(txt) * 15), 46), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tmp)
            dt.text((0, 4), txt, font=police(21, True), fill=ENCRE,
                    stroke_width=2, stroke_fill=(245, 241, 232))
            tmp = tmp.rotate(90, expand=True)
            img.paste(tmp, (int(cx - tmp.width / 2), int(cy - tmp.height / 2)), tmp)
        else:
            d.text((cx, cy - 16), nom, font=f1, fill=ENCRE, anchor="mm",
                   stroke_width=2, stroke_fill=(245, 241, 232))
            d.text((cx, cy + 22), f"{aire:g} m²  ·  {l:g} × {p:g} m", font=f2, fill=ENCRE_DOUX, anchor="mm",
                   stroke_width=2, stroke_fill=(245, 241, 232))

    # --- cotations
    def cote_h(y_m, x1_m, x2_m, label, y_px=None):
        ypx = y_px if y_px is not None else Y0 - 90
        a, _ = P(x1_m, 0)
        b, _ = P(x2_m, 0)
        d.line([a, ypx - 26, a, ypx + 12], fill=ENCRE_DOUX, width=2)
        d.line([b, ypx - 26, b, ypx + 12], fill=ENCRE_DOUX, width=2)
        d.line([a, ypx, b, ypx], fill=ENCRE_DOUX, width=2)
        for xx in (a, b):
            d.line([xx - 9, ypx + 9, xx + 9, ypx - 9], fill=ENCRE, width=4)
        d.text([(a + b) / 2, ypx - 10], label, font=police(26), fill=ENCRE_DOUX, anchor="mm")

    def cote_v(x_px, y1_m, y2_m, label):
        _, a = P(0, y1_m)
        _, b = P(0, y2_m)
        d.line([x_px - 26, a, x_px + 12, a], fill=ENCRE_DOUX, width=2)
        d.line([x_px - 26, b, x_px + 12, b], fill=ENCRE_DOUX, width=2)
        d.line([x_px, a, x_px, b], fill=ENCRE_DOUX, width=2)
        for yy in (a, b):
            d.line([x_px - 9, yy + 9, x_px + 9, yy - 9], fill=ENCRE, width=4)
        tmp = Image.new("RGBA", (240, 42), (0, 0, 0, 0))
        dt = ImageDraw.Draw(tmp)
        dt.text((0, 2), label, font=police(26), fill=ENCRE_DOUX)
        tmp = tmp.rotate(90, expand=True)
        img.paste(tmp, (int(x_px - 22 - tmp.width / 2), int((a + b) / 2 - tmp.height / 2)), tmp)

    cote_h(0, 0, 4, "400", Y0 - 96)
    cote_h(0, 4, 6, "200", Y0 - 96)
    cote_h(0, 6, 8, "200", Y0 - 96)
    cote_h(0, 0, 8, "800 cm (8,00 m)", Y0 - 156)
    cote_v(X0 - 96, 0, 2, "200")
    cote_v(X0 - 96, 2, 8, "600")
    cote_v(X0 - 156, 0, 8, "800 cm (8,00 m)")
    cote_h(0, 0, 4, "400 (véranda)", Y0 + 9 * S + 92)
    cote_v(X0 - 96, 8, 9, "100")

    # --- nord + échelle
    nx, ny = X0 + 8.6 * S, Y0 + 0.4 * S
    d.ellipse([nx - 46, ny - 46, nx + 46, ny + 46], fill=(255, 255, 255), outline=ENCRE, width=4)
    d.polygon([(nx, ny - 34), (nx + 16, ny + 22), (nx, ny + 8), (nx - 16, ny + 22)], fill=ENCRE)
    d.text((nx, ny - 78), "N", font=police(34, True), fill=ENCRE, anchor="mm")

    ex, ey = X0, Y0 + 9 * S + 170
    d.text((ex, ey - 34), "ÉCHELLE GRAPHIQUE (m)", font=police(24, True), fill=ENCRE_DOUX)
    for i in range(4):
        coul = ENCRE if i % 2 == 0 else (255, 255, 255)
        d.rectangle([ex + i * S, ey, ex + (i + 1) * S, ey + 22], fill=coul, outline=ENCRE, width=2)
        d.text((ex + i * S, ey + 34), str(i), font=police(24), fill=ENCRE_DOUX, anchor="mm")
    d.text((ex + 4 * S + 16, ey + 12), "4 m", font=police(24), fill=ENCRE_DOUX, anchor="lm")

    # ------------------------------------------------ panneau droit
    px = 2210
    d.rounded_rectangle([px, 340, W - 130, 1128], radius=26, fill=(255, 253, 248), outline=(226, 217, 201), width=3)
    d.text((px + 56, 396), "SURFACES DU RDC", font=police(40, True), fill=ENCRE)
    yy = 486
    total = 0
    for pid, nom, x, y, l, p, aire in PIECES:
        if pid == "veranda":
            continue
        total += aire
        d.ellipse([px + 58, yy + 8, px + 86, yy + 36], fill=COUL_PIECE[pid], outline=GRIS, width=2)
        d.text((px + 112, yy), nom.title(), font=police(29), fill=ENCRE)
        d.text((px + 830, yy), f"{aire:g} m²", font=police(29, True), fill=ENCRE_DOUX, anchor="rm")
        d.line([px + 58, yy + 52, px + 830, yy + 52], fill=(232, 224, 208), width=2)
        yy += 62
    yy += 8
    d.text((px + 112, yy), "Véranda couverte", font=police(29), fill=ENCRE_DOUX)
    d.text((px + 830, yy), "4 m²", font=police(29), fill=ENCRE_DOUX, anchor="rm")
    yy += 70
    d.rounded_rectangle([px + 52, yy, px + 836, yy + 78], radius=18, fill=(176, 107, 63))
    d.text((px + 112, yy + 38), "Total RDC 8 × 8 m", font=police(31, True), fill=(255, 255, 255), anchor="lm")
    d.text((px + 780, yy + 38), f"{total + 4:g} m²", font=police(31, True), fill=(255, 255, 255), anchor="rm")

    d.rounded_rectangle([px, 1190, W - 130, 1870], radius=26, fill=(255, 253, 248), outline=(226, 217, 201), width=3)
    d.text((px + 56, 1246), "PROGRAMME", font=police(40, True), fill=ENCRE)
    lignes = [
        "• Cuisine 4 × 2 m — fenêtres nord & ouest",
        "• Salle à manger & salon 4 × 6 m",
        "• Chambre des parents 4 × 4 m",
        "• Chambre enfant 2 × 2 m · chambre visite 2 × 2 m",
        "• Toilette & douche 2 × 1 m · douche parents 2 × 1 m",
        "• Véranda 4 × 1 m avec auvent, sur le jardin",
        "• Toiture cachée : acrotère + versants V5",
        "• Double porte salon ↔ véranda · cuisine ↔ salle à manger",
    ]
    yy = 1336
    for ln in lignes:
        d.text((px + 56, yy), ln, font=police(29), fill=ENCRE_DOUX)
        yy += 58

    d.rounded_rectangle([px, 1932, W - 130, 2282], radius=26, fill=(240, 233, 219), outline=(226, 217, 201), width=3)
    champs = [
        ("Ouvrage", "RDC / GOMA / MUGUNGA — CCLK"),
        ("Dessin", "FABRICE NZARUBARA"),
        ("Maître d'ouvrage", "links tech innovation"),
        ("Plan", "N° 001 — MAISON D'HABITATION — Format A3"),
    ]
    yy = 1982
    for cle, val in champs:
        d.text((px + 56, yy), cle.upper(), font=police(22, True), fill=(176, 107, 63))
        d.text((px + 56, yy + 32), val, font=police(28, True), fill=ENCRE)
        yy += 84

    d.line([150, 2360, W - 150, 2360], fill=(214, 205, 189), width=3)
    d.text((150, 2396), "Toutes cotes sont à vérifier sur site — relevé indicatif · Mini-ville Mugunga",
           font=police(26), fill=ENCRE_DOUX)
    d.text((W - 150, 2396), "© links tech innovation", font=police(26), fill=ENCRE_DOUX, anchor="rm")

    os.makedirs(SORTIE, exist_ok=True)
    img.save(os.path.join(SORTIE, "plan-moderne.png"))
    print("plan-moderne.png ✓")


# ============================================================================
#  PLAN 3D ISOMÉTRIQUE
# ============================================================================

def plan_3d():
    W, H = 3508, 2480
    K = 148.0          # px par mètre (projection)
    C0X, C0Y = 1754.0, 1560.0
    X0, Y0 = 4.0, 4.6  # centre du projet (m)
    COUP = 1.0         # hauteur de coupe des murs (m)

    def proj(x, y, z):
        return (C0X + ((x - y) - (X0 - Y0)) * K,
                C0Y + (((x + y) - (X0 + Y0)) * K * 0.5) - z * K)

    img = Image.new("RGB", (W, H), (238, 241, 245))
    d = ImageDraw.Draw(img, "RGBA")
    # dégradé doux
    for i in range(H):
        t = i / H
        c = (int(223 - 20 * t), int(231 - 14 * t), int(239 - 22 * t))
        d.line([(0, i), (W, i)], fill=c)

    # --- sol (jardin)
    def quad(x1, y1, x2, y2, z, coul, trait=None, lw=2):
        pts = [proj(x1, y1, z), proj(x2, y1, z), proj(x2, y2, z), proj(x1, y2, z)]
        d.polygon(pts, fill=coul, outline=trait)
        if trait:
            d.line(pts + [pts[0]], fill=trait, width=lw)

    quad(-1.35, -0.9, 9.35, 10.35, -0.02, (203, 214, 186), (178, 192, 158), 3)

    # --- sols des pièces
    for pid, nom, x, y, l, p, aire in PIECES:
        coul = clair(COUL_PIECE[pid], 1.04)
        quad(x + T / 2, y + T / 2, x + l - T / 2, y + p - T / 2, 0.05, coul)

    # --- boîtes (murs + meubles), triées du plus loin au plus proche
    boites = []

    def ajouter(x, y, z, dx, dy, dz, coul):
        boites.append((x, y, z, dx, dy, dz, coul))

    for (x1, y1, x2, y2) in MURS:
        xa, xb = min(x1, x2) - T / 2, max(x1, x2) + T / 2
        ya, yb = min(y1, y2) - T / 2, max(y1, y2) + T / 2
        # découpe en tronçons pour un bon ordre de peinture
        if xb - xa > yb - ya:
            n = max(1, int((xb - xa) / 1.4))
            pas = (xb - xa) / n
            for i in range(n):
                ajouter(xa + i * pas, ya, 0, pas, yb - ya, COUP, (242, 239, 233))
        else:
            n = max(1, int((yb - ya) / 1.4))
            pas = (yb - ya) / n
            for i in range(n):
                ajouter(xa, ya + i * pas, 0, xb - xa, pas, COUP, (242, 239, 233))

    for (typ, x, y, l, p, h) in MEUBLES:
        if typ == "tapis":
            ajouter(x, y, 0.055, l, p, 0.015, (232, 221, 201))
        else:
            ajouter(x, y, 0.055, l, p, h, COUL3D.get(typ, (240, 236, 228)))

    # poteaux de véranda (1 à gauche, 2 au milieu) + socles pierre
    for px_ in (0.42, 1.76, 2.24):
        ajouter(px_ - 0.16, 8.56, 0.055, 0.32, 0.32, COUP, (242, 239, 233))
        ajouter(px_ - 0.21, 8.51, 0.02, 0.42, 0.42, 0.38, (58, 55, 62))
    # soubassement pierre sombre autour de la maison
    Q0, Q1 = -0.075, 8.075
    ajouter(Q0 - 0.03, Q0 - 0.03, 0.02, Q1 - Q0 + 0.06, 0.21, 0.38, (58, 55, 62))
    ajouter(Q0 - 0.03, Q1 - 0.18, 0.02, Q1 - Q0 + 0.06, 0.21, 0.38, (58, 55, 62))
    ajouter(Q0 - 0.03, Q0 + 0.18, 0.02, 0.21, Q1 - Q0 - 0.36, 0.38, (58, 55, 62))
    ajouter(Q1 - 0.18, Q0 + 0.18, 0.02, 0.21, Q1 - Q0 - 0.36, 0.38, (58, 55, 62))
    # marches de la véranda (pierre sombre)
    ajouter(0.6, 9.0, 0.02, 2.8, 0.225, 0.16, (58, 55, 62))
    ajouter(0.6, 9.225, 0.02, 2.8, 0.225, 0.08, (58, 55, 62))

    boites.sort(key=lambda b: (b[0] + b[1] + b[2] * 0.6))

    def boite_faces(x, y, z, dx, dy, dz, coul):
        x1, y1, z1 = x + dx, y + dy, z + dz
        # dessus
        d.polygon([proj(x, y, z1), proj(x1, y, z1), proj(x1, y1, z1), proj(x, y1, z1)],
                  fill=clair(coul, 1.12))
        # face +y (gauche)
        d.polygon([proj(x, y1, z1), proj(x1, y1, z1), proj(x1, y1, z), proj(x, y1, z)],
                  fill=clair(coul, 0.98))
        # face +x (droite)
        d.polygon([proj(x1, y, z1), proj(x1, y1, z1), proj(x1, y1, z), proj(x1, y, z)],
                  fill=sombre(coul, 0.82))

    for b in boites:
        boite_faces(*b)

    # --- étiquettes au sol
    for pid, nom, x, y, l, p, aire in PIECES:
        sx, sy = proj(x + l / 2, y + p / 2, 0.06)
        f1 = police(28, True) if l >= 1.9 else police(19, True)
        d.text((sx, sy - 12), nom, font=f1, fill=ENCRE, anchor="mm")
        if l >= 1.9:
            d.text((sx, sy + 20), f"{aire:g} m²", font=police(23), fill=ENCRE_DOUX, anchor="mm")

    # --- cartouche
    d.rounded_rectangle([140, 120, 1360, 560], radius=26, fill=(255, 253, 248, 235), outline=(226, 217, 201), width=3)
    d.text((196, 176), "PLAN 3D — VUE ISOMÉTRIQUE", font=police(34, True), fill=(176, 107, 63))
    d.text((196, 232), "MAISON D'HABITATION 8 × 8 m", font=police(58, True), fill=ENCRE)
    d.text((196, 322), "RDC meublé · coupe à 1,00 m · toiture cachée non représentée",
           font=police(29), fill=ENCRE_DOUX)
    d.text((196, 384), "Cuisine · salon & salle à manger · 3 chambres · sanitaires · véranda",
           font=police(29), fill=ENCRE_DOUX)
    d.text((196, 462), "RDC / GOMA / MUGUNGA — CCLK · Dessin : FABRICE NZARUBARA · Plan n° 001",
           font=police(26), fill=ENCRE_DOUX)

    # nord + mention
    nx, ny = W - 260, 300
    d.ellipse([nx - 52, ny - 52, nx + 52, ny + 52], fill=(255, 255, 255, 220), outline=ENCRE, width=4)
    d.polygon([(nx, ny - 38), (nx + 18, ny + 26), (nx, ny + 10), (nx - 18, ny + 26)], fill=ENCRE)
    d.text((nx, ny - 88), "N", font=police(38, True), fill=ENCRE, anchor="mm")
    d.text((W - 150, H - 110), "Toutes cotes à vérifier sur site — rendu indicatif · Mini-ville Mugunga",
           font=police(26), fill=(90, 100, 112), anchor="rm")

    os.makedirs(SORTIE, exist_ok=True)
    img.save(os.path.join(SORTIE, "plan-3d.png"))
    print("plan-3d.png ✓")


if __name__ == "__main__":
    plan_2d()
    plan_3d()
