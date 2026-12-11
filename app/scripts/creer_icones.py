# -*- coding: utf-8 -*-
"""Génère l'icône Structo (PNG 512 + ICO multi-tailles) dans app/build/.

Usage : python3 scripts/creer_icones.py
Dépendance : Pillow (pip install pillow)
"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
S = 1024  # surdimensionnement puis réduction (anti-crénelage)

NAVY = (16, 42, 67)
BLEU = (31, 107, 181)
TEAL = (13, 148, 136)
BLANC = (255, 255, 255)


def fabrique() -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # dégradé vertical arrondi
    marge, rayon = 56, 200
    for y in range(marge, S - marge):
        t = (y - marge) / (S - 2 * marge)
        r = int(NAVY[0] + (BLEU[0] - NAVY[0]) * t)
        g = int(NAVY[1] + (BLEU[1] - NAVY[1]) * t)
        b = int(NAVY[2] + (BLEU[2] - NAVY[2]) * t)
        d.line([(marge, y), (S - marge, y)], fill=(r, g, b, 255))
    # masque arrondi
    masque = Image.new("L", (S, S), 0)
    ImageDraw.Draw(masque).rounded_rectangle(
        [marge, marge, S - marge, S - marge], radius=rayon, fill=255)
    fond = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    fond.paste(img, (0, 0), masque)
    img = fond
    d = ImageDraw.Draw(img)

    # lettre S
    taille = 640
    police = ImageFont.truetype(FONT, taille)
    texte = "S"
    bb = d.textbbox((0, 0), texte, font=police)
    tx = (S - (bb[2] - bb[0])) / 2 - bb[0]
    ty = (S - (bb[3] - bb[1])) / 2 - bb[1] - 18
    # ombre douce
    d.text((tx + 10, ty + 12), texte, font=police, fill=(0, 0, 0, 90))
    d.text((tx, ty), texte, font=police, fill=BLANC)

    # accent « poutre » (losange) en bas à droite
    cx, cy, r = 800, 800, 92
    d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=TEAL)
    d.polygon([(cx, cy - r * 0.45), (cx + r * 0.45, cy), (cx, cy + r * 0.45), (cx - r * 0.45, cy)],
              fill=BLANC)
    return img


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    img = fabrique()

    png = img.resize((512, 512), Image.LANCZOS)
    png.save(os.path.join(OUT, "icon.png"))

    ico = os.path.join(OUT, "icon.ico")
    img.save(ico, format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48),
                                       (64, 64), (128, 128), (256, 256)])
    print(f"✓ Icônes générées : {os.path.join(OUT, 'icon.png')} et {ico}")


if __name__ == "__main__":
    main()
