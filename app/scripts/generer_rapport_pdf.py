# -*- coding: utf-8 -*-
"""Génère un rapport PDF d'exemple à partir des résultats du moteur Structo.

Dépendance optionnelle : pip install reportlab
Usage : node scripts/generer-exemples.mjs && python3 scripts/generer_rapport_pdf.py
"""
import json
import os
from datetime import date

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "exemples")
with open(os.path.join(OUT, "rapport_data.json"), encoding="utf-8") as f:
    DATA = json.load(f)

d, plan, r = DATA["donnees"], DATA["plan"], DATA["resultats"]
q, devis = r["quantites"], r["devis"]
DEV = d["projet"]["devise"]
NAVY = colors.HexColor("#102a43")
BLEU = colors.HexColor("#2c6ecb")
GRIS = colors.HexColor("#5b7089")
FOND = colors.HexColor("#eef4fb")
LIGNE = colors.HexColor("#d8e3ef")


def f(v, n=1):
    return f"{v:,.{n}f}".replace(",", "\u202f").replace(".", ",")


styles = getSampleStyleSheet()
S = {
    "titre": ParagraphStyle("titre", parent=styles["Title"], fontName="Helvetica-Bold",
                            fontSize=18, leading=22, textColor=NAVY, alignment=TA_LEFT, spaceAfter=2),
    "sous": ParagraphStyle("sous", parent=styles["Normal"], fontSize=9.5, leading=13, textColor=GRIS),
    "h2": ParagraphStyle("h2", parent=styles["Heading2"], fontName="Helvetica-Bold",
                         fontSize=12.5, leading=16, textColor=colors.white,
                         backColor=NAVY, borderPadding=(5, 6, 5, 6), spaceBefore=12, spaceAfter=8),
    "p": ParagraphStyle("p", parent=styles["Normal"], fontSize=9, leading=12.5, textColor=NAVY),
    "small": ParagraphStyle("small", parent=styles["Normal"], fontSize=8, leading=11, textColor=GRIS),
    "cell": ParagraphStyle("cell", parent=styles["Normal"], fontSize=8, leading=10.5, textColor=NAVY),
    "cellb": ParagraphStyle("cellb", parent=styles["Normal"], fontName="Helvetica-Bold",
                            fontSize=8, leading=10.5, textColor=NAVY),
    "th": ParagraphStyle("th", parent=styles["Normal"], fontName="Helvetica-Bold",
                         fontSize=7.8, leading=10, textColor=NAVY),
}


def tableau(entetes, lignes, largeurs, gras_derniere=False):
    data = [[Paragraph(str(x), S["th"]) for x in entetes]]
    for ligne in lignes:
        data.append([Paragraph(str(x), S["cell"]) for x in ligne])
    t = Table(data, colWidths=[w * mm for w in largeurs], repeatRows=1, hAlign="LEFT")
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), FOND),
        ("GRID", (0, 0), (-1, -1), 0.4, LIGNE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9fcff")]),
    ]
    if gras_derniere:
        style += [("BACKGROUND", (0, -1), (-1, -1), FOND),
                  ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold")]
    t.setStyle(TableStyle(style))
    return t


def entete_pied(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, A4[1] - 8 * mm, A4[0], 8 * mm, stroke=0, fill=1)
    canvas.setFont("Helvetica-Bold", 7.5)
    canvas.setFillColor(colors.white)
    canvas.drawString(18 * mm, A4[1] - 5.6 * mm, "STRUCTO  ·  RAPPORT DE PRÉDIMENSIONNEMENT")
    canvas.drawRightString(A4[0] - 18 * mm, A4[1] - 5.6 * mm, d["projet"]["reference"])
    canvas.setFillColor(GRIS)
    canvas.setFont("Helvetica", 7.5)
    canvas.drawString(18 * mm, 10 * mm, "Document d'avant-projet — validation par un ingénieur structure obligatoire")
    canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {doc.page}")
    canvas.setStrokeColor(LIGNE)
    canvas.line(18 * mm, 13 * mm, A4[0] - 18 * mm, 13 * mm)
    canvas.restoreState()


doc = BaseDocTemplate(
    os.path.join(OUT, "rapport_salamaua.pdf"), pagesize=A4,
    leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=17 * mm,
    title=f"Rapport Structo — {d['projet']['nom']}", author="Structo",
)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="corps")
doc.addPageTemplates([PageTemplate(id="principal", frames=[frame], onPage=entete_pied)])
E = []
E.append(Paragraph("Dimensionnement &amp; devis estimatif", S["titre"]))
E.append(Paragraph(
    f"<b>{d['projet']['nom']}</b> · réf. {d['projet']['reference']} · {d['projet']['lieu']}<br/>"
    f"Édité le {date.today().strftime('%d/%m/%Y')} · devise : {DEV} · norme : "
    f"{'BAEL 91' if d.get('norme') == 'BAEL' else 'Eurocode 2'} · grille lue depuis le plan DXF",
    S["sous"]))
E.append(Spacer(1, 5))
avert = Table([[Paragraph(
    "<b>AVANT-PROJET.</b> Ce rapport fournit des ordres de grandeur pour chiffrer et comparer des variantes. "
    "Vent, séisme, contreventement, poinçonnement, tassements et détails d'exécution ne sont pas calculés. "
    "Validation par un bureau d'études structure indispensable avant travaux.", S["p"])]],
    colWidths=[doc.width])
avert.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fff8e9")),
    ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor("#e0a020")),
    ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
]))
E.append(avert)

# ---------------------------------------------------------------- 1. Plan
E.append(Paragraph("1 · Plan analysé", S["h2"]))
E.append(Paragraph(plan["resume"], S["p"]))
E.append(Spacer(1, 5))
E.append(tableau(
    ["Donnée", "Valeur"],
    [
        ["Grille", f"{'–'.join(d['geometrie']['axesX'])} × {'–'.join(d['geometrie']['axesY'])}"],
        ["Travées X", " · ".join(f(v, 2) for v in d["geometrie"]["traveesX"]) + " m"],
        ["Portées Y", " · ".join(f(v, 2) for v in d["geometrie"]["porteesY"]) + " m"],
        ["Emprise", f"{f(r['geo']['longueur'], 2)} × {f(r['geo']['largeur'], 2)} m = {f(r['geo']['surface'])} m²"],
        ["Surface totale (SHON)", f"{f(q['surfaceTotale'])} m² sur {d['geometrie']['niveaux']} niveaux"],
        ["Hauteur d'étage", f"{f(d['geometrie']['hauteurEtage'], 2)} m"],
        ["Poteaux / poutres", f"{r['geo']['nPoteaux']} poteaux · {r['geo']['nPoutresNiveau']} travées de poutres par niveau"],
    ], [55, 119]))

# ---------------------------------------------------------- 2. Hypothèses
E.append(Paragraph("2 · Hypothèses de calcul", S["h2"]))
c, m, sol = d["charges"], d["materiaux"], d["sol"]
E.append(tableau(
    ["Paramètre", "Valeur", "Paramètre", "Valeur"],
    [
        ["Finitions", f"{f(c['finitions'], 1)} kN/m²", "Cloisons", f"{f(c['cloisons'], 1)} kN/m²"],
        ["Chambres Q", f"{f(c['exploitation'], 1)} kN/m²", "Circulation Q", f"{f(c['circulation'], 1)} kN/m²"],
        ["Toiture G / Q", f"{f(c['toitureG'], 1)} / {f(c['toitureQ'], 1)} kN/m²", "Façade", f"{f(c['facade'], 1)} kN/ml"],
        ["Combinaison ELU", f"{f(c['gammaG'], 2)} G + {f(c['gammaQ'], 2)} Q", "Béton", (f"B{round(m['fck']/0.85)} — fck {m['fck']} MPa" if d.get("norme") == "BAEL" else f"C{m['fck']}/{m['fck']+5}")],
        ["Acier", f"HA {m['fyk']} B", "Enrobage", f"{m['enrobage']} mm"],
        ["Sol : portance", f"{sol['portance']} kPa", "Assise / propreté", f"{f(sol['profondeur'], 1)} m / {f(sol['proprete']*100, 0)} cm"],
    ], [38, 49, 38, 49]))

# ---------------------------------------------------- 3. Dimensionnement
E.append(Paragraph("3 · Dimensionnement", S["h2"]))
dalle = r["dalle"]
E.append(tableau(
    ["Élément", "Section", "Ferraillage", "Vérification"],
    [
        ["Dalle pleine", f"{f(dalle['h']*100, 0)} cm", f"{dalle['treillis']['texte']} (2 nappes × 2 sens)",
         f"q_u = {f(dalle['qu'], 2)} kN/m² · M = {f(dalle['M'], 1)} kNm/ml"],
        *[[f"Poutre file {p['direction']} · {f(p['portee'], 2)} m", p["texteSection"],
           f"{p['section']['barres']['texte']} + {p['section']['cadre']['texte']}",
           f"M = {f(p['M'], 1)} kNm · V = {f(p['V'], 1)} kN · {f(p['section']['utilisation']*100, 0)} %"]
          for p in r["poutres"]],
        *[[f"Poteau {p['type']} ({p['nombre']})", p["sectionTexte"], f"{p['barres']['texte']} + {p['cadres']}",
           f"N = {f(p['nEd'], 0)} / {f(p['nRd'], 0)} kN · {f(p['utilisation']*100, 0)} %"]
          for p in r["poteaux"]],
        *[[f"Semelle {s['type']} ({s['nombre']})", s["sectionTexte"], s["treillis"]["texte"],
           f"σ = {f(s['contrainte'], 0)} / {sol['portance']} kPa"]
          for s in r["semelles"]],
    ], [40, 32, 55, 47]))

# --------------------------------------------------------- 4. Quantitatifs
E.append(Paragraph("4 · Quantitatifs", S["h2"]))
E.append(tableau(
    ["Poste", "Quantité", "Unité", "Poste", "Quantité", "Unité"],
    [
        ["Béton dalles", f(q["betonDalles"]), "m³", "Acier dalles", f(q["acierDalles"], 0), "kg"],
        ["Béton poutres", f(q["betonPoutres"]), "m³", "Acier poutres", f(q["acierPoutres"], 0), "kg"],
        ["Béton poteaux", f(q["betonPoteaux"]), "m³", "Acier poteaux", f(q["acierPoteaux"], 0), "kg"],
        ["Béton semelles", f(q["betonSemelles"]), "m³", "Acier semelles", f(q["acierSemelles"], 0), "kg"],
        ["Béton de propreté", f(q["betonProprete"]), "m³", "Coffrages", f(q["coffrageTotal"], 0), "m²"],
        ["Terrassement", f(q["terrassement"]), "m³", "Ratios / m² SHON",
         f"{f(q['betonParM2'], 2)} m³ · {f(q['acierParM2'], 1)} kg", ""],
    ], [34, 25, 16, 34, 33, 16]))

# ---------------------------------------------------------------- 5. Devis
E.append(Paragraph("5 · Devis estimatif", S["h2"]))
lignes_devis = [
    [l["poste"], f(l["quantite"]), l["unite"], f(l["pu"], 2), f(l["total"], 0)]
    for l in devis["lignes"]
] + [
    [l["libelle"], f(l["quantite"]), "m²", f(l["pu"], 2), f(l["total"], 0)]
    for l in devis["complementaires"]
]
lignes_devis += [
    ["<b>Sous-total gros œuvre</b>", "", "", "", f"<b>{f(devis['sousTotalGO'], 0)}</b>"],
    ["<b>Sous-total général</b>", "", "", "", f"<b>{f(devis['sousTotal'], 0)}</b>"],
    [f"Aléas &amp; imprévus ({d['options']['aleas']} %)", "", "", "", f(devis["aleas"], 0)],
    [f"Honoraires / études ({d['options']['honoraires']} %)", "", "", "", f(devis["honoraires"], 0)],
    [f"TVA / taxes ({d['options']['tva']} %)", "", "", "", f(devis["tva"], 0)],
    [f"<b>TOTAL {DEV}</b>", "", "", "", f"<b>{f(devis['total'], 0)}</b>"],
    [f"<b>Coût au m² SHON</b>", "", "", "", f"<b>{f(devis['coutM2'], 0)} {DEV}/m²</b>"],
]
E.append(tableau(["Poste", "Qté", "Unité", f"P.U. ({DEV})", f"Montant ({DEV})"],
                 lignes_devis, [79, 21, 16, 26, 32]))
E.append(Spacer(1, 4))
E.append(Paragraph("Prix unitaires indicatifs, modifiables dans l'application Structo.", S["small"]))

# ------------------------------------------------------------ 6. Méthode
E.append(Paragraph("6 · Méthode &amp; limites", S["h2"]))
methodes = [
    "<b>Descente de charges :</b> dalle bidirectionnelle (50 % vers chaque direction) ; poteaux par quarts de panneaux adjacents.",
    "<b>Dalle :</b> h ≥ Lx/30 ; M = q_uLx²/10 ; As = M/(0,9 d fyd) ; As,min = 0,26 fctm/fyk · b · d.",
    "<b>Poutres :</b> h ≥ L/15 ; K = M/(b d² fck) ≤ 0,167 ; z = d(0,5+√(0,25−K/1,134)) ; cadres avec cot θ = 2,5.",
    "<b>Poteaux :</b> A_c ≥ N_Ed/(0,8 fcd + 1 % fyd), marge 10 % ; N_Rd = 0,8 A_c fcd + As fyd ; élancement h/25.",
    "<b>Semelles :</b> A ≥ N_ser/q_adm ; console M = q_u c²/2 ; nappe basse 2 sens.",
    "<b>Matériaux :</b> fcd = 0,85 fck/1,5 ; fyd = fyk/1,15 ; béton 25 kN/m³.",
]
for mth in methodes:
    E.append(Paragraph("• " + mth, S["p"]))
E.append(Spacer(1, 5))
for alerte in r["alertes"]:
    E.append(Paragraph("Attention : " + alerte, S["small"]))

doc.build(E)
print("✓ PDF généré : exemples/rapport_salamaua.pdf")
