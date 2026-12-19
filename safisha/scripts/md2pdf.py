#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Mini convertisseur Markdown → PDF (reportlab), suffisant pour les documents du dossier SAFISHA.

Gère : titres (#, ##, ###), paragraphes, listes à puces et numérotées, cases à cocher,
citations, tableaux, blocs de code, séparateurs, gras/italique/code inline et liens.

Usage :
    python3 scripts/md2pdf.py entree.md sortie.pdf
    from md2pdf import rendre_markdown
"""

import html
import re
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    HRFlowable,
    PageBreak,
    PageTemplate,
    Paragraph,
    Preformatted,
    Spacer,
    Table,
    TableStyle,
)

ENCRE = colors.HexColor("#12292B")
PROFOND = colors.HexColor("#0E3B3E")
ACCENT = colors.HexColor("#B7E04A")
SABLE = colors.HexColor("#F6F2E7")
TRAIT = colors.HexColor("#D9D5C7")
GRIS = colors.HexColor("#5F6E6C")

POLICE, POLICE_G, MONO = "Helvetica", "Helvetica-Bold", "Courier"


def _polices():
    global POLICE, POLICE_G, MONO
    d = Path("/usr/share/fonts/truetype/dejavu")
    if (d / "DejaVuSans.ttf").exists():
        pdfmetrics.registerFont(TTFont("DejaVu", str(d / "DejaVuSans.ttf")))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(d / "DejaVuSans-Bold.ttf")))
        if (d / "DejaVuSansMono.ttf").exists():
            pdfmetrics.registerFont(TTFont("DejaVuMono", str(d / "DejaVuSansMono.ttf")))
            MONO = "DejaVuMono"
        POLICE, POLICE_G = "DejaVu", "DejaVu-Bold"
        # indispensable pour que <b>, <i> restent distincts dans le corps du texte ;
        # les variantes obliques ne sont utilisées que si les fichiers existent
        italique, gras_italique = "DejaVu", "DejaVu-Bold"
        if (d / "DejaVuSans-Oblique.ttf").exists() and (d / "DejaVuSans-BoldOblique.ttf").exists():
            italique, gras_italique = "DejaVu-Oblique", "DejaVu-BoldOblique"
        pdfmetrics.registerFontFamily("DejaVu", normal="DejaVu", bold="DejaVu-Bold",
                                      italic=italique, boldItalic=gras_italique)


_polices()


def st(nom, taille, couleur=ENCRE, gras=False, interligne=1.4, avant=0, apres=3, retrait=0):
    return ParagraphStyle(
        nom, fontName=POLICE_G if gras else POLICE, fontSize=taille,
        leading=taille * interligne, textColor=couleur,
        spaceBefore=avant, spaceAfter=apres, leftIndent=retrait,
    )


S_H1 = st("h1", 18, PROFOND, gras=True, interligne=1.15, avant=0, apres=2)
S_H2 = st("h2", 12.5, PROFOND, gras=True, interligne=1.2, avant=10, apres=3)
S_H3 = st("h3", 10.5, ENCRE, gras=True, interligne=1.25, avant=7, apres=2)
S_CORPS = st("corps", 9, ENCRE, interligne=1.48, apres=4)
S_PUCE = st("puce", 9, ENCRE, interligne=1.45, apres=2, retrait=5 * mm)
S_CITE = st("cite", 8.8, GRIS, interligne=1.45, apres=4, retrait=4 * mm)
S_CELL = st("cell", 8, ENCRE, interligne=1.35, apres=0)
S_CELL_T = st("cellt", 8, PROFOND, gras=True, interligne=1.35, apres=0)
S_CODE = st("code", 7.6, ENCRE, interligne=1.35, apres=0)
S_CODE.fontName = MONO if MONO != "Courier" else "Courier"
S_H1_SUB = st("h1sub", 8, GRIS, interligne=1.3, apres=6)

# Emojis courants → équivalents texte (DejaVu ne couvre pas tout)
REMPLACEMENTS = {
    "✅": "OK", "⬜": "[ ]", "☑": "[x]", "⚠": "!", "♻": "-", "★": "-",
    "◆": "-", "•": "-", "→": "->", "⇄": "<->", "·": "-", "×": "x",
    "📦": "", "💡": "", "🔹": "", "🇨🇩": "", "…": "...",
}


def _inline(texte: str) -> str:
    """Échappe le XML puis applique gras / italique / code / liens."""
    t = html.escape(texte, quote=False)
    for a, b in REMPLACEMENTS.items():
        t = t.replace(a, b)
    # liens markdown [texte](url)
    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<link href="\2" color="#0E3B3E">\1</link>', t)
    # code inline
    t = re.sub(r"`([^`]+)`", rf'<font name="{MONO}" size="8">\1</font>', t)
    # gras puis italique
    t = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", t)
    t = t.replace("&lt;br/&gt;", "<br/>")
    return t


def _jointure(precedent: str, suivant: str) -> str:
    """Choisit entre espace (ligne coupée par le retour à la ligne) et <br/> (mise en page voulue)."""
    prec = precedent.strip()
    if len(prec) < 75 and next((c for c in suivant if not c.isspace()), "") in "([0123456789*ABCDEFGHIJKLMNOPQRSTUVWXYZÀÂÉÈÊËÎÏÔÙÛÜÇ":
        return "<br/>"
    return " "


def _html_paragraphe(lignes) -> str:
    """Assemble des lignes en un seul paragraphe, en respectant la mise en page du texte source."""
    lignes = [l for l in lignes if l.strip()]
    if not lignes:
        return ""
    brut = lignes[0].strip()
    for prec, suiv in zip(lignes, lignes[1:]):
        brut += _jointure(prec, suiv) + suiv.strip()
    return _inline(brut.replace("<br/>", "\n")).replace("\n", "<br/>")


def _suite(bloc, i):
    """Absorbe les lignes de continuation d'une puce (retours à la ligne du texte source)."""
    while i < len(bloc):
        l = bloc[i].rstrip()
        if (not l.strip()) or re.match(r"^\s*(?:[-*+]|\d+[.)])\s", l) or l.startswith(("|", ">", "#", "```")):
            break
        i += 1
    return i


def _lignes_tableau(lignes):
    """Découpe un bloc de lignes '| a | b |' en lignes de cellules, en sautant les séparateurs."""
    rangees = []
    for ligne in lignes:
        cellules = [c.strip() for c in ligne.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c) for c in cellules if c):
            continue
        rangees.append(cellules)
    return rangees


def _largeurs(rangees, largeur_utile):
    colonnes = max(len(r) for r in rangees)
    poids = []
    for i in range(colonnes):
        longueur = max((len(r[i]) if i < len(r) else 0) for r in rangees)
        poids.append(max(longueur, 6) ** 0.62)
    total = sum(poids)
    largeurs = [largeur_utile * p / total for p in poids]
    mini = 16 * mm
    largeurs = [max(w, mini) for w in largeurs]
    facteur = largeur_utile / sum(largeurs)
    return [w * facteur for w in largeurs]


def _tableau(rangees, largeur_utile):
    if not rangees:
        return []
    largeurs = _largeurs(rangees, largeur_utile)
    data = []
    for index, rangee in enumerate(rangees):
        style_cellule = S_CELL_T if index == 0 else S_CELL
        ligne = [Paragraph(_inline(c), style_cellule) for c in rangee]
        while len(ligne) < len(largeurs):
            ligne.append(Paragraph("", S_CELL))
        data.append(ligne)
    table = Table(data, colWidths=largeurs, repeatRows=1)
    style = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, 0), SABLE),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, TRAIT),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    table.setStyle(TableStyle(style))
    return [table, Spacer(1, 4 * mm)]


def rendre_markdown(entree, sortie, titre=None, sous_titre=None):
    """Convertit un fichier Markdown en PDF A4."""
    entree = Path(entree)
    lignes = entree.read_text(encoding="utf-8").splitlines()

    largeur, hauteur = A4
    marge = 20 * mm
    largeur_utile = largeur - 2 * marge

    doc = BaseDocTemplate(
        str(sortie), pagesize=A4, leftMargin=marge, rightMargin=marge,
        topMargin=18 * mm, bottomMargin=18 * mm,
        title=titre or entree.stem.replace("_", " "),
        author="LINKSMARTECH — Goma, RDC",
    )

    def pied(canvas, doc_):
        canvas.saveState()
        canvas.setStrokeColor(TRAIT)
        canvas.setLineWidth(0.6)
        canvas.line(marge, 14 * mm, largeur - marge, 14 * mm)
        canvas.setFont(POLICE, 6.5)
        canvas.setFillColor(GRIS)
        canvas.drawString(marge, 9.5 * mm, "SAFISHA — dossier de soumission FIKIRI · Établissement LINKSMARTECH · Goma, RDC")
        canvas.drawRightString(largeur - marge, 9.5 * mm, f"{doc_.page}")
        canvas.restoreState()

    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="p", frames=[Frame(marge, 18 * mm, largeur_utile, hauteur - 18 * mm - 18 * mm, **cadre)],
                     onPage=pied)
    ])

    e = []
    # ne pas répéter un titre déjà présent en H1 dans le document source
    premier_h1 = next((l.lstrip("# ").strip() for l in lignes if l.startswith("# ")), None)
    if titre and premier_h1 and premier_h1.casefold() == titre.casefold():
        titre = None

    if titre:
        e.append(Paragraph(_inline(titre), S_H1))
        e.append(HRFlowable(width="100%", thickness=1.4, color=ACCENT, spaceBefore=2, spaceAfter=6))
        if sous_titre:
            e.append(Paragraph(_inline(sous_titre), S_H1_SUB))

    i = 0
    while i < len(lignes):
        ligne = lignes[i].rstrip()

        # bloc de code
        if ligne.strip().startswith("```"):
            i += 1
            bloc = []
            while i < len(lignes) and not lignes[i].strip().startswith("```"):
                bloc.append(lignes[i])
                i += 1
            i += 1
            texte_code = "<br/>".join(html.escape(l, quote=False) for l in bloc) or "&nbsp;"
            table = Table(
                [[Paragraph(texte_code, S_CODE)]],
                colWidths=[largeur_utile],
                style=TableStyle([
                    ("BACKGROUND", (0, 0), (-1, -1), SABLE),
                    ("BOX", (0, 0), (-1, -1), 0.5, TRAIT),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]),
            )
            e.extend([table, Spacer(1, 4 * mm)])
            continue

        # tableau
        if ligne.startswith("|"):
            bloc = []
            while i < len(lignes) and lignes[i].strip().startswith("|"):
                bloc.append(lignes[i])
                i += 1
            e.extend(_tableau(_lignes_tableau(bloc), largeur_utile))
            continue

        # séparateur
        if re.fullmatch(r"-{3,}|\*{3,}", ligne.strip()):
            e.append(HRFlowable(width="100%", thickness=0.6, color=TRAIT, spaceBefore=4, spaceAfter=6))
            i += 1
            continue

        # titres
        m = re.match(r"^(#{1,4})\s+(.*)$", ligne)
        if m:
            niveau, texte = len(m.group(1)), m.group(2)
            if niveau == 1 and titre:
                e.append(Paragraph(_inline(texte), S_H2))
            elif niveau <= 2:
                e.append(Paragraph(_inline(texte), S_H2))
            elif niveau == 3:
                e.append(Paragraph(_inline(texte), S_H3))
            else:
                e.append(Paragraph(f"<b>{_inline(texte)}</b>", S_CORPS))
            i += 1
            continue

        # saut de page explicite
        if ligne.strip() in ("\\pagebreak", "<!-- pagebreak -->", "<!-- saut de page -->"):
            e.append(PageBreak())
            i += 1
            continue

        # citation
        if ligne.startswith(">"):
            bloc = []
            while i < len(lignes) and lignes[i].startswith(">"):
                bloc.append(lignes[i].lstrip("> ").rstrip())
                i += 1
            texte = _html_paragraphe(bloc)
            table = Table([[Paragraph(texte, S_CITE)]], colWidths=[largeur_utile])
            table.setStyle(TableStyle([
                ("LINEBEFORE", (0, 0), (0, 0), 2, ACCENT),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            e.append(table)
            continue

        # case à cocher
        m = re.match(r"^\s*-\s*\[( |x|X)\]\s+(.*)$", ligne)
        if m:
            case = "[x]" if m.group(1).lower() == "x" else "[ ]"
            j = _suite(lignes, i + 1)
            texte = " ".join([m.group(2)] + [l.strip() for l in lignes[i + 1:j] if l.strip()])
            e.append(Paragraph(f"{case}&nbsp;&nbsp;{_inline(texte)}", S_PUCE))
            i = j
            continue

        # liste à puces
        m = re.match(r"^\s*[-*+]\s+(.*)$", ligne)
        if m:
            j = _suite(lignes, i + 1)
            texte = " ".join([m.group(1)] + [l.strip() for l in lignes[i + 1:j] if l.strip()])
            e.append(Paragraph(f"-&nbsp;&nbsp;{_inline(texte)}", S_PUCE))
            i = j
            continue

        # liste numérotée
        m = re.match(r"^\s*(\d+)[.)]\s+(.*)$", ligne)
        if m:
            j = _suite(lignes, i + 1)
            texte = " ".join([m.group(2)] + [l.strip() for l in lignes[i + 1:j] if l.strip()])
            e.append(Paragraph(f"{m.group(1)}.&nbsp;&nbsp;{_inline(texte)}", S_PUCE))
            i = j
            continue

        # ligne vide
        if not ligne.strip():
            i += 1
            continue

        # paragraphe (regroupe les lignes jusqu'à une ligne vide / un élément structuré)
        bloc = []
        while i < len(lignes):
            l = lignes[i].rstrip()
            if (not l.strip()) or l.startswith(("|", ">", "#", "```")) \
                    or re.match(r"^(?:[-*+]|\d+[.)])\s", l) or re.fullmatch(r"-{3,}", l.strip()):
                break
            bloc.append(l)
            i += 1
        if not bloc:  # garde-fou : ne jamais boucler sans avancer
            bloc = [lignes[i].rstrip()]
            i += 1
        e.append(Paragraph(_html_paragraphe(bloc), S_CORPS))

    doc.build(e)
    return sortie


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit("Usage : python3 md2pdf.py entree.md sortie.pdf")
    print(rendre_markdown(sys.argv[1], sys.argv[2]))
