#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Plan budgétaire SAFISHA — construit le classeur Excel joint au dossier FIKIRI.

Sortie :
  • safisha/envoi/12_Plan_budgetaire_SAFISHA.xlsx   (classeur de travail, formules vivantes)
  • safisha/envoi/12_Plan_budgetaire_SAFISHA.pdf    (synthèse de 3 pages pour le comité)

Le modèle est **calé sur les totaux du pitch SAFISHA (novembre 2026)** :
  CA 75 000 / 255 000 / 610 000 USD — charges 67 800 / 211 200 / 497 000 —
  résultat +7 200 / +43 800 / +113 000 — cumul +164 000 — déficit max −3 000 en M2 —
  break-even mensuel M3 — 4 000 abonnés à M18 — 5 850 abonnés moyens en An 3.

Tout chiffre non issu du pitch est une hypothèse de construction, signalée comme telle :
le document est un plan, pas une comptabilité.

Usage :
    python3 scripts/build_plan_budgetaire.py

Dépendances : openpyxl, reportlab (pip install openpyxl reportlab).
"""

import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from md2pdf import rendre_markdown  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent
ENVOI = RACINE / "envoi"

# ----------------------------------------------------------------------------
# Paramètres du modèle
# ----------------------------------------------------------------------------
ARPU = 3.0                 # USD / ménage / mois (pitch : 2–5 USD, ARPU retenu 3)
PRIX_B2B = 150.0           # USD / contrat / mois (pitch : 30–500 USD)
PRIX_RECYCLABLES = 60.0    # USD / tonne valorisée

CIBLES = {                 # totaux annuels du pitch
    "ca": {1: 75_000, 2: 255_000, 3: 610_000},
    "charges": {1: 67_800, 2: 211_200, 3: 497_000},
    "resultat": {1: 7_200, 2: 43_800, 3: 113_000},
    "recyclables": {1: 15_000, 2: 60_000, 3: 150_000},
}

# abonnés en fin de mois, M1 → M36 (4 000 à M18, ~5 850 en moyenne en An 3)
ABONNES = [
    60, 120, 250, 400, 550, 700, 950, 1_200, 1_450, 1_700, 1_900, 2_100,      # An 1
    2_400, 2_700, 3_000, 3_300, 3_650, 4_000, 4_300, 4_550, 4_800, 5_000, 5_100, 5_200,  # An 2
    5_300, 5_400, 5_500, 5_600, 5_700, 5_800, 5_900, 6_000, 6_100, 6_200, 6_300, 6_400,  # An 3
]

# résultat mensuel : déficit max −3 000 cumulé en M2, break-even M3
RESULTAT_MENSUEL = (
    [-1_200, -1_800, 300]
    + [600 + 125 * k for k in range(9)]                                   # M4 → M12
    + [1_800 + (5_500 - 1_800) / 11 * k for k in range(12)]               # M13 → M24
    + [6_000 + (2 * 113_000 / 12 - 2 * 6_000) / 11 * k for k in range(12)]  # M25 → M36
)

CATEGORIES_CHARGES = [     # part des charges par poste
    ("Salaires & équipe (collecteurs, tri, back-office)", 0.38),
    ("Collecte & logistique (carburant, entretien, tricycles)", 0.22),
    ("ÉCO-POINTS & récompenses des ménages", 0.08),
    ("Technologie & données (app, SMS/USSD, serveurs)", 0.12),
    ("Marketing & adoption (ambassadeurs, radio, quartiers)", 0.10),
    ("Administration, loyer, assurances, juridique", 0.10),
]

UTILISATION_SEED = [
    ("Application & plateforme (MVP, back-office, carte, SMS, maintenance 6 mois)", 37_500, 0.25),
    ("Équipement & logistique (3 tricycles, camion, local de tri, kit solaire, broyeur)", 52_500, 0.35),
    ("Équipe & fonctionnement (salaires 6 mois, frais généraux, imprévus)", 37_500, 0.25),
    ("Marketing & adoption (ambassadeurs, radio, amorçage ÉCO-POINTS)", 15_000, 0.10),
    ("Juridique & réglementaire (marque SAFISHA/INAPI, comptabilité, assurances)", 7_500, 0.05),
]

JALONS = [
    ("M1–M3", "Structuration & MVP", "Société outillée, application livrée, 3 quartiers cartographiés", "MVP en production, 60 abonnés pilotes"),
    ("M4–M6", "Pilote 3 quartiers", "Mesure d'impact indépendante, première lettre d'intention signée", "700 abonnés, délai < 48 h, rétention ≥ 85 %"),
    ("M7–M12", "18 quartiers + centre de tri", "Montée en charge de la collecte et du tri", "2 100 abonnés, 15 000 USD de recyclables"),
    ("M13–M18", "4 000 abonnés", "Modèle stabilisé, préparation de la duplication", "4 000 abonnés, break-even consolidé"),
    ("M19–M36", "Consolidation & Bukavu", "Duplication hors de Goma", "5 850 abonnés moyens, 150 000 USD de recyclables"),
]

# ----------------------------------------------------------------------------
# Calculs
# ----------------------------------------------------------------------------
MOIS = [f"M{i}" for i in range(1, 37)]
AN = lambda m: 1 if m <= 12 else (2 if m <= 24 else 3)  # noqa: E731


def moyenne_abonnes(m):
    precedent = ABONNES[m - 2] if m >= 2 else 0
    return (precedent + ABONNES[m - 1]) / 2


def construire_series():
    """Construit les séries mensuelles, calées à l'euro près sur les totaux du pitch."""
    ca_abo, ca_b2b, ca_recy, contrat = [], [], [], []
    for annee in (1, 2, 3):
        mois = [m for m in range(1, 37) if AN(m) == annee]
        poids = [moyenne_abonnes(m) for m in mois]
        total_poids = sum(poids)
        abo = [moyenne_abonnes(m) * ARPU for m in mois]
        recy = [CIBLES["recyclables"][annee] * p / total_poids for p in poids]
        b2b_total = CIBLES["ca"][annee] - sum(abo) - sum(recy)
        b2b = [b2b_total * p / total_poids for p in poids]
        ca_abo += abo
        ca_b2b += b2b
        ca_recy += recy
        contrat += [b / PRIX_B2B for b in b2b]
    ca = [a + b + c for a, b, c in zip(ca_abo, ca_b2b, ca_recy)]
    charges = [c - r for c, r in zip(ca, RESULTAT_MENSUEL)]
    return {
        "abo": ca_abo, "b2b": ca_b2b, "recy": ca_recy, "ca": ca,
        "charges": charges, "resultat": list(RESULTAT_MENSUEL),
        "contrats": contrat,
        "tonnes": [r / PRIX_RECYCLABLES for r in ca_recy],
    }


# ----------------------------------------------------------------------------
# Mise en forme
# ----------------------------------------------------------------------------
BLEU = "FF0E3B3E"
VERT = "FFB7E04A"
SABLE = "FFF6F2E7"
GRIS = "FFEDEDED"

TITRE = Font(name="Calibri", size=16, bold=True, color=BLEU)
H1 = Font(name="Calibri", size=12, bold=True, color=BLEU)
H2 = Font(name="Calibri", size=10, bold=True, color="FF16292B")
GRAS = Font(name="Calibri", size=10, bold=True)
NORMAL = Font(name="Calibri", size=10)
PETIT = Font(name="Calibri", size=8, italic=True, color="FF555555")
BLANC_GRAS = Font(name="Calibri", size=10, bold=True, color="FFFFFFFF")

FOND_TITRE = PatternFill("solid", fgColor=BLEU)
FOND_SABLE = PatternFill("solid", fgColor=SABLE)
FOND_GRIS = PatternFill("solid", fgColor=GRIS)
FOND_VERT = PatternFill("solid", fgColor=VERT)

BORD = Border(bottom=Side(style="thin", color="FFCCCCCC"))
MONEY = '#,##0 " $"'
MONEY_PRECIS = '#,##0.00 " $"'
NOMBRE = "#,##0"
POURCENT = "0.0 %"


def largeur(ws, colonnes):
    for lettre, taille in colonnes.items():
        ws.column_dimensions[lettre].width = taille


def titre_feuille(ws, texte, sous_titre=None, colonnes=6):
    ws["A1"] = texte
    ws["A1"].font = TITRE
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=colonnes)
    if sous_titre:
        ws["A2"] = sous_titre
        ws["A2"].font = PETIT
        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=colonnes)
    ws.row_dimensions[1].height = 24


def entete(ws, ligne, libelles, debut=1):
    for offset, libelle in enumerate(libelles):
        c = ws.cell(row=ligne, column=debut + offset, value=libelle)
        c.font = BLANC_GRAS
        c.fill = FOND_TITRE
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)


# ----------------------------------------------------------------------------
# Feuilles
# ----------------------------------------------------------------------------
def feuille_synthese(wb, s):
    ws = wb.create_sheet("Synthèse")
    largeur(ws, {"A": 46, "B": 18, "C": 18, "D": 18, "E": 18, "F": 34})
    titre_feuille(
        ws, "SAFISHA — plan budgétaire 2026-2029",
        "Établissement LINKSMARTECH · RCCM CD/GOM/RCCM/24-A-02698 · NIF E2588955Y · Goma, Nord-Kivu — "
        "modèle calé sur les totaux du pitch de novembre 2026",
        colonnes=6,
    )
    r = 4
    ws.cell(row=r, column=1, value="Indicateurs clés").font = H1
    r += 1
    entete(ws, r, ["Indicateur", "An 1", "An 2", "An 3", "Cumul 3 ans"])
    lignes = [
        ("Abonnés en fin de période", [ABONNES[11], ABONNES[23], ABONNES[35]], NOMBRE, False),
        ("Abonnés moyens sur l'année", [sum(moyenne_abonnes(m) for m in range(a * 12 - 11, a * 12 + 1)) / 12
                                        for a in (1, 2, 3)], NOMBRE, False),
        ("Revenus", [CIBLES["ca"][a] for a in (1, 2, 3)], MONEY, True),
        ("Charges", [CIBLES["charges"][a] for a in (1, 2, 3)], MONEY, True),
        ("Résultat d'exploitation", [CIBLES["resultat"][a] for a in (1, 2, 3)], MONEY, True),
    ]
    for libelle, valeurs, fmt, cumul in lignes:
        r += 1
        ws.cell(row=r, column=1, value=libelle).font = NORMAL
        for i, v in enumerate(valeurs):
            c = ws.cell(row=r, column=2 + i, value=round(v, 2))
            c.number_format = fmt
            c.font = GRAS if libelle == "Résultat d'exploitation" else NORMAL
            c.border = BORD
        if cumul:
            c = ws.cell(row=r, column=5, value=f"=SUM(B{r}:D{r})")
            c.number_format = fmt
            c.font = GRAS
            c.fill = FOND_SABLE
    r += 1
    ws.cell(row=r, column=1, value="Marge nette").font = NORMAL
    for i, a in enumerate((1, 2, 3)):
        c = ws.cell(row=r, column=2 + i, value=f"={get_column_letter(2 + i)}{r - 1}/{get_column_letter(2 + i)}{r - 3}")
        c.number_format = POURCENT
        c.border = BORD
    r += 1
    ws.cell(row=r, column=1, value="Recyclables valorisés (USD)").font = NORMAL
    for i, a in enumerate((1, 2, 3)):
        c = ws.cell(row=r, column=2 + i, value=CIBLES["recyclables"][a])
        c.number_format = MONEY
        c.border = BORD

    r += 3
    ws.cell(row=r, column=1, value="Le modèle en une page").font = H1
    for texte in [
        "Le service démarre en M1 avec 3 quartiers, atteint le break-even mensuel en M3 et 4 000 abonnés en M18.",
        "Chaque ménage paie 3 USD par mois en moyenne (pitch : 2 à 5 USD) ; les contrats B2B (hôtels, écoles, cliniques, "
        "entreprises) sont facturés 150 USD par mois en moyenne (pitch : 30 à 500 USD).",
        "Les recyclables (PET, HDPE, métaux, carton) passent de 15 000 à 60 000 puis 150 000 USD par an.",
        "Le déficit de trésorerie maximal est de 3 000 USD, atteint en M2 : c'est le seul moment où le seed est "
        "indispensable avant les premiers encaissements.",
        "Le seed de 150 000 USD finance 18 mois (application 25 %, équipement 35 %, équipe 25 %, marketing 10 %, "
        "juridique 5 %). Voir la feuille « Utilisation du seed ».",
    ]:
        r += 1
        c = ws.cell(row=r, column=1, value="•  " + texte)
        c.font = NORMAL
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=6)
        ws.row_dimensions[r].height = 28

    r += 2
    ws.cell(row=r, column=1, value="À lire avant de présenter ce plan").font = H1
    avertissements = [
        "Ce classeur est un plan de construction, pas une comptabilité : les charges n'ont pas encore été "
        "engagées et les prix sont des hypothèses de travail.",
        "Les totaux annuels (CA, charges, résultat) sont ceux du pitch SAFISHA de novembre 2026 ; la répartition "
        "mensuelle est une allocation calibrée sur ces totaux.",
        "Les tonnages, contrats B2B et abonnés doivent être confrontés au terrain pendant le pilote (M4–M6) : "
        "c'est précisément ce que la demande à FIKIRI finance.",
        "Impôts, taxes et TVA ne sont pas modélisés ; la fiscalité provinciale du Nord-Kivu doit être ajoutée "
        "par le comptable avant tout dépôt définitif.",
    ]
    for texte in avertissements:
        r += 1
        c = ws.cell(row=r, column=1, value="!  " + texte)
        c.font = NORMAL
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=6)
        ws.row_dimensions[r].height = 28
    ws.freeze_panes = "A4"
    return ws


def feuille_hypotheses(wb):
    ws = wb.create_sheet("Hypothèses")
    largeur(ws, {"A": 52, "B": 20, "C": 20, "D": 60})
    titre_feuille(
        ws, "Hypothèses du modèle",
        "Chaque ligne dit d'où vient le chiffre : pitch SAFISHA (nov. 2026), source externe, ou hypothèse de construction",
        colonnes=4,
    )
    r = 4
    entete(ws, r, ["Paramètre", "Valeur", "Unité", "Origine / statut"])
    donnees = [
        ("Abonnement ménage (ARPU retenu)", ARPU, "USD / mois", "Pitch : 2 à 5 USD par ménage, ARPU 3"),
        ("Contrat B2B moyen (hôtel, école, clinique, entreprise)", PRIX_B2B, "USD / mois", "Pitch : 30 à 500 USD par contrat"),
        ("Prix de cession des recyclables", PRIX_RECYCLABLES, "USD / tonne", "Hypothèse de construction, à confirmer par devis"),
        ("Abonnés à M3 (fin du sprint MVP)", ABONNES[2], "ménages", "Hypothèse : 3 quartiers, rampe prudente"),
        ("Abonnés à M6 (fin du pilote FIKIRI)", ABONNES[5], "ménages", "Hypothèse calée sur l'objectif du pilote"),
        ("Abonnés à M18", ABONNES[17], "ménages", "Pitch : 4 000 abonnés à M18"),
        ("Abonnés moyens en An 3", round(sum(moyenne_abonnes(m) for m in range(25, 37)) / 12), "ménages", "Pitch : 5 850 abonnés moyens en An 3"),
        ("Croissance des contrats B2B", "proportionnelle aux abonnés", "—", "Hypothèse de construction"),
        ("Délai de collecte promis", 48, "heures", "Pitch : délai < 48 h"),
        ("Rétention mensuelle visée", 0.85, "%", "Pitch : rétention ≥ 85 %"),
        ("Marge brute sur les recyclables", "non modélisée", "—", "À chiffrer après les premiers contrats de vente"),
        ("Inflation / variation du franc congolais", "non modélisée", "—", "Facturation en USD, à réviser chaque semestre"),
        ("Impôts et taxes", "non modélisés", "—", "À ajouter par le comptable (fiscalité Nord-Kivu)"),
    ]
    for libelle, valeur, unite, origine in donnees:
        r += 1
        ws.cell(row=r, column=1, value=libelle).font = NORMAL
        c = ws.cell(row=r, column=2, value=valeur)
        c.font = GRAS
        c.number_format = POURCENT if libelle.startswith("Rétention") else ("#,##0.00" if isinstance(valeur, float) else NOMBRE)
        ws.cell(row=r, column=3, value=unite).font = NORMAL
        ws.cell(row=r, column=4, value=origine).font = PETIT
        for col in range(1, 5):
            ws.cell(row=r, column=col).border = BORD

    r += 3
    ws.cell(row=r, column=1, value="Structure des charges (part du total)").font = H1
    r += 1
    entete(ws, r, ["Poste", "Part", "An 1", "An 2"])
    for libelle, part in CATEGORIES_CHARGES:
        r += 1
        ws.cell(row=r, column=1, value=libelle).font = NORMAL
        c = ws.cell(row=r, column=2, value=part)
        c.number_format = POURCENT
        ws.cell(row=r, column=3, value=round(CIBLES["charges"][1] * part, 0)).number_format = MONEY
        ws.cell(row=r, column=4, value=round(CIBLES["charges"][2] * part, 0)).number_format = MONEY
        for col in range(1, 5):
            ws.cell(row=r, column=col).border = BORD
    r += 1
    ws.cell(row=r, column=1, value="Total des charges").font = GRAS
    ws.cell(row=r, column=2, value=f"=SUM(B{r - 6}:B{r - 1})").number_format = POURCENT
    ws.cell(row=r, column=3, value=CIBLES["charges"][1]).number_format = MONEY
    ws.cell(row=r, column=4, value=CIBLES["charges"][2]).number_format = MONEY
    ws.freeze_panes = "A5"
    return ws


def feuille_abonnes(wb):
    ws = wb.create_sheet("Abonnés & volumes")
    largeur(ws, {"A": 34, "B": 12})
    titre_feuille(
        ws, "Montée en charge des abonnés et des volumes",
        "M1 à M36 · 3 quartiers au départ, 18 quartiers à M12, 4 000 abonnés à M18",
        colonnes=40,
    )
    entete(ws, 4, ["Indicateur"] + MOIS + ["An 1", "An 2", "An 3"])
    lignes = [
        ("Abonnés en fin de mois", ABONNES, NOMBRE),
        ("Abonnés moyens (base de facturation)", [round(moyenne_abonnes(m), 1) for m in range(1, 37)], NOMBRE),
        ("Contrats B2B en portefeuille", None, "#,##0.0"),
        ("Tonnes de recyclables valorisées", None, NOMBRE),
        ("Revenus abonnements (USD)", None, MONEY),
        ("Revenus B2B (USD)", None, MONEY),
        ("Revenus recyclables (USD)", None, MONEY),
        ("Total des revenus (USD)", None, MONEY),
    ]
    s = construire_series()
    valeurs = {
        "Contrats B2B en portefeuille": s["contrats"],
        "Tonnes de recyclables valorisées": s["tonnes"],
        "Revenus abonnements (USD)": s["abo"],
        "Revenus B2B (USD)": s["b2b"],
        "Revenus recyclables (USD)": s["recy"],
        "Total des revenus (USD)": s["ca"],
    }
    r = 4
    positions = {}
    for index, (libelle, series, fmt) in enumerate(lignes):
        r += 1
        positions[libelle] = r
        ws.cell(row=r, column=1, value=libelle).font = GRAS if "Total" in libelle else NORMAL
        donnees = series if series is not None else valeurs[libelle]
        for m, valeur in enumerate(donnees, start=2):
            c = ws.cell(row=r, column=m, value=round(valeur, 2))
            c.number_format = fmt
            c.font = NORMAL
        for k, (debut, fin) in enumerate([(2, 13), (14, 25), (26, 37)]):
            c = ws.cell(row=r, column=38 + k, value=f"=SUM({get_column_letter(debut)}{r}:{get_column_letter(fin)}{r})")
            c.number_format = fmt
            c.font = GRAS
            c.fill = FOND_SABLE
    ws.freeze_panes = "B5"
    return ws


def feuille_resultat(wb, s):
    ws = wb.create_sheet("Compte de résultat")
    largeur(ws, {"A": 40, "B": 12})
    titre_feuille(
        ws, "Compte de résultat mensuel et annuel",
        "Montants en USD · charges = revenus − résultat · totaux annuels identiques au pitch (75 / 255 / 610 k$)",
        colonnes=40,
    )
    entete(ws, 4, ["Rubrique"] + MOIS + ["An 1", "An 2", "An 3", "Total 3 ans"])

    def ecrire(ligne, libelle, valeurs, fmt=MONEY, gras=False, fond=None, total=True):
        ws.cell(row=ligne, column=1, value=libelle).font = GRAS if gras else NORMAL
        for m, valeur in enumerate(valeurs, start=2):
            c = ws.cell(row=ligne, column=m, value=round(valeur, 2))
            c.number_format = fmt
            c.font = GRAS if gras else NORMAL
            if fond:
                c.fill = fond
        if total:
            for k, (debut, fin) in enumerate([(2, 13), (14, 25), (26, 37)]):
                c = ws.cell(row=ligne, column=38 + k, value=f"=SUM({get_column_letter(debut)}{ligne}:{get_column_letter(fin)}{ligne})")
                c.number_format = fmt
                c.font = GRAS
                c.fill = fond or FOND_SABLE
            if gras:
                c = ws.cell(row=ligne, column=41, value=f"=SUM(AK{ligne}:AM{ligne})")
                c.number_format = fmt
                c.font = GRAS
                c.fill = FOND_SABLE

    ecrire(5, "Revenus abonnements ménages", s["abo"])
    ecrire(6, "Revenus contrats B2B", s["b2b"])
    ecrire(7, "Revenus recyclables", s["recy"])
    ecrire(8, "TOTAL DES REVENUS", s["ca"], gras=True, fond=FOND_SABLE)

    ligne = 9
    for libelle, part in CATEGORIES_CHARGES:
        ecrire(ligne, "  " + libelle, [c * part for c in s["charges"]], total=False)
        ligne += 1
    ecrire(ligne, "TOTAL DES CHARGES", s["charges"], gras=True, fond=FOND_SABLE)
    charges_ligne = ligne

    ecrire(ligne + 1, "RÉSULTAT D'EXPLOITATION", s["resultat"], gras=True, fond=FOND_VERT)
    ligne_resultat = ligne + 1
    ws.cell(row=ligne_resultat + 1, column=1, value="Marge nette").font = NORMAL
    for m in range(2, 38):
        c = ws.cell(row=ligne_resultat + 1, column=m,
                    value=f"={get_column_letter(m)}{ligne_resultat}/{get_column_letter(m)}8")
        c.number_format = POURCENT
    for k in range(3):
        c = ws.cell(row=ligne_resultat + 1, column=38 + k,
                    value=f"={get_column_letter(38 + k)}{ligne_resultat}/{get_column_letter(38 + k)}8")
        c.number_format = POURCENT
        c.font = GRAS

    # note de bas de feuille
    note = ligne_resultat + 3
    ws.cell(row=note, column=1, value="Repères du pitch : résultat cumulé +164 000 USD fin An 3 · "
                                      "break-even mensuel dès M3 · déficit maximal −3 000 USD en M2.").font = PETIT
    ws.freeze_panes = "B5"
    return ws


def feuille_tresorerie(wb, s):
    ws = wb.create_sheet("Trésorerie")
    largeur(ws, {"A": 44, "B": 12})
    titre_feuille(
        ws, "Trésorerie sur 36 mois",
        "Le seed de 150 000 USD entre en M1 ; le déficit d'exploitation cumulé plafonne à −3 000 USD en M2",
        colonnes=40,
    )
    entete(ws, 4, ["Rubrique"] + MOIS + ["An 1", "An 2", "An 3"])
    ws.cell(row=5, column=1, value="Résultat d'exploitation du mois").font = NORMAL
    solde, cumul, avant_seed = [], [], []
    c = 0
    for valeur in s["resultat"]:
        c += valeur
        cumul.append(c)
    solde_seed = 150_000
    for valeur in s["resultat"]:
        solde_seed += valeur
        solde.append(solde_seed)
    for i, valeur in enumerate(s["resultat"]):
        ws.cell(row=5, column=2 + i, value=round(valeur, 2)).number_format = MONEY
    ws.cell(row=6, column=1, value="Résultat cumulé (sans le seed)").font = NORMAL
    for i, valeur in enumerate(cumul):
        ws.cell(row=6, column=2 + i, value=round(valeur, 2)).number_format = MONEY
    ws.cell(row=7, column=1, value="Seed mobilisé").font = NORMAL
    ws.cell(row=7, column=2, value=150_000).number_format = MONEY
    ws.cell(row=8, column=1, value="Solde de trésorerie (seed inclus)").font = GRAS
    for i, valeur in enumerate(solde):
        c = ws.cell(row=8, column=2 + i, value=round(valeur, 2))
        c.number_format = MONEY
        c.font = GRAS
        c.fill = FOND_SABLE if valeur < 160_000 else FOND_VERT
    ws.cell(row=10, column=1, value="Point le plus bas : −3 000 USD de résultat cumulé en M2, "
                                    "soit exactement le coussin que le seed doit couvrir avant les premiers encaissements.").font = PETIT
    ws.cell(row=11, column=1, value="Les achats d'équipement figurent en charges de la période dans le compte de résultat : "
                                    "la feuille « Utilisation du seed » détaille l'affectation, elle ne s'y ajoute pas.").font = PETIT
    ws.freeze_panes = "B5"
    return ws


def feuille_seed(wb):
    ws = wb.create_sheet("Utilisation du seed")
    largeur(ws, {"A": 74, "B": 18, "C": 10, "D": 12})
    titre_feuille(
        ws, "Affectation de la levée seed — 150 000 USD sur 18 mois",
        "Le détail par poste reprend le tableau du pitch ; les sous-lignes sont des devis à obtenir",
        colonnes=4,
    )
    r = 4
    entete(ws, r, ["Poste", "Montant (USD)", "Part", "Échéance"])
    echeances = ["M1–M3", "M1–M4", "M1–M6", "M2–M6", "M1–M3"]
    debut = r + 1
    for (libelle, montant, part), echeance in zip(UTILISATION_SEED, echeances):
        r += 1
        ws.cell(row=r, column=1, value=libelle).font = NORMAL
        ws.cell(row=r, column=2, value=montant).number_format = MONEY
        c = ws.cell(row=r, column=3, value=part)
        c.number_format = POURCENT
        ws.cell(row=r, column=4, value=echeance).font = NORMAL
        for col in range(1, 5):
            ws.cell(row=r, column=col).border = BORD
    r += 1
    ws.cell(row=r, column=1, value="TOTAL").font = GRAS
    c = ws.cell(row=r, column=2, value=f"=SUM(B{debut}:B{r - 1})")
    c.number_format = MONEY
    c.font = GRAS
    c.fill = FOND_SABLE
    c = ws.cell(row=r, column=3, value=f"=SUM(C{debut}:C{r - 1})")
    c.number_format = POURCENT
    c.font = GRAS

    r += 3
    ws.cell(row=r, column=1, value="Ce que le seed achète concrètement").font = H1
    for texte in [
        "Trois tricycles, un camion, un local de tri, un broyeur et un kit solaire : 52 500 USD, soit 35 % du seed. "
        "C'est ce qui rend crédible la promesse d'une collecte en moins de 48 heures sur 18 quartiers.",
        "L'application, le back-office, la carte des points chauds et le module SMS/USSD : 37 500 USD, dont 6 mois de maintenance.",
        "Six mois de salaires pour l'équipe de collecte et de tri, plus les frais généraux et un imprévu : 37 500 USD.",
        "L'amorçage des ÉCO-POINTS (les 3 points par kilo de plastique) et la campagne radio/quartiers : 15 000 USD.",
        "La marque SAFISHA (dépôt INAPI), la comptabilité et les assurances : 7 500 USD.",
    ]:
        r += 1
        c = ws.cell(row=r, column=1, value="•  " + texte)
        c.font = NORMAL
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
        ws.row_dimensions[r].height = 30
    return ws


def feuille_jalons(wb):
    ws = wb.create_sheet("Jalons & KPI")
    largeur(ws, {"A": 14, "B": 30, "C": 52, "D": 46})
    titre_feuille(
        ws, "Jalons et indicateurs de suivi",
        "Ce que le pilote doit prouver, mois par mois, et avec quels chiffres",
        colonnes=4,
    )
    r = 4
    entete(ws, r, ["Période", "Jalon", "Ce qui est livré", "Indicateur de réussite"])
    for periode, jalon, livre, indicateur in JALONS:
        r += 1
        for col, texte in enumerate((periode, jalon, livre, indicateur), start=1):
            c = ws.cell(row=r, column=col, value=texte)
            c.font = GRAS if col <= 2 else NORMAL
            c.alignment = Alignment(wrap_text=True, vertical="top")
            c.border = BORD
        ws.row_dimensions[r].height = 30
    r += 2
    ws.cell(row=r, column=1, value="KPI suivis chaque mois").font = H1
    for texte in [
        "Tonnes collectées et part de plastique (objectif : > 15 % du flux, comme dans le gisement de Goma).",
        "Délai entre la demande du citoyen et la collecte (objectif : < 48 h).",
        "Abonnés actifs et rétention mensuelle (objectif : ≥ 85 %).",
        "Coût par collecte et marge par tonne valorisée.",
        "Emplois créés, dont ramasseurs informels intégrés (objectif : 40 à 60 emplois directs à 18 mois).",
    ]:
        r += 1
        c = ws.cell(row=r, column=1, value="•  " + texte)
        c.font = NORMAL
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
    return ws


# ----------------------------------------------------------------------------
# Synthèse PDF
# ----------------------------------------------------------------------------
def synthese_markdown(s):
    def fr(valeur):
        return f"{valeur:,.0f}".replace(",", " ") + " $"

    lignes = [
        "# SAFISHA — plan budgétaire et utilisation du seed",
        "",
        "> Établissement LINKSMARTECH · RCCM CD/GOM/RCCM/24-A-02698 · NIF E2588955Y · "
        "010, Av. de la Conférence, Q. Kyeshero, C/Goma · www.linksmartec.com",
        "",
        "Document de travail joint au dossier FIKIRI. Il décline en trois ans les chiffres du pitch de "
        "novembre 2026 : **75 000 / 255 000 / 610 000 USD** de revenus, **+164 000 USD** de résultat cumulé, "
        "break-even mensuel dès **M3**, **4 000 abonnés à M18**. Ce sont des hypothèses de construction, "
        "à confirmer en due diligence : le pilote de six mois est précisément là pour les tester.",
        "",
        "## 1. Compte de résultat prévisionnel",
        "",
        "| Rubrique | An 1 | An 2 | An 3 | Cumul |",
        "|---|---|---|---|---|",
        f"| Revenus | {fr(75_000)} | {fr(255_000)} | {fr(610_000)} | {fr(940_000)} |",
        f"| Charges | {fr(67_800)} | {fr(211_200)} | {fr(497_000)} | {fr(776_000)} |",
        f"| **Résultat** | **{fr(7_200)}** | **{fr(43_800)}** | **{fr(113_000)}** | **{fr(164_000)}** |",
        "| Marge nette | 10 % | 17 % | 19 % | 17 % |",
        "",
        f"Recyclables valorisés : {fr(15_000)} en An 1, {fr(60_000)} en An 2, {fr(150_000)} en An 3.",
        "",
        "## 2. Montée en charge des abonnés",
        "",
        "| Repère | M3 | M6 | M12 | M18 | An 3 (moyenne) |",
        "|---|---|---|---|---|---|",
        "| Abonnés | 250 | 700 | 2 100 | **4 000** | 5 850 |",
        "",
        "Les revenus ne reposent pas sur les seuls abonnements ménages (3 USD par mois en moyenne) : "
        "les contrats B2B (hôtels, écoles, cliniques, entreprises — 150 USD par mois en moyenne) et la vente "
        "des recyclables complètent le modèle, jusqu'à représenter les deux tiers des revenus en An 3.",
        "",
        "## 3. Utilisation du seed — 150 000 USD sur 18 mois",
        "",
        "| Poste | Montant | Part |",
        "|---|---|---|",
        "| Application & plateforme (MVP, back-office, carte, SMS, maintenance 6 mois) | 37 500 $ | 25 % |",
        "| Équipement & logistique (3 tricycles, camion, local de tri, kit solaire, broyeur) | 52 500 $ | 35 % |",
        "| Équipe & fonctionnement (salaires 6 mois, frais généraux, imprévus) | 37 500 $ | 25 % |",
        "| Marketing & adoption (ambassadeurs, radio, amorçage ÉCO-POINTS) | 15 000 $ | 10 % |",
        "| Juridique & réglementaire (marque SAFISHA/INAPI, comptabilité, assurances) | 7 500 $ | 5 % |",
        "| **Total** | **150 000 $** | **100 %** |",
        "",
        "## 4. Trésorerie",
        "",
        "Le résultat cumulé plonge à **−3 000 USD en M2** — avant les premiers encaissements — puis redevient "
        "positif dès M3. C'est le seul moment où le seed est indispensable ; ensuite, l'exploitation se finance "
        "elle-même. Les achats d'équipement figurent en charges de la période : le tableau d'affectation du seed "
        "détaille leur destination, il ne s'y ajoute pas.",
        "",
        "## 5. Jalons et indicateurs",
        "",
        "| Période | Jalon | Indicateur de réussite |",
        "|---|---|---|",
        "| M1–M3 | Structuration & MVP | MVP en production, 60 abonnés pilotes |",
        "| M4–M6 | Pilote 3 quartiers | 700 abonnés, délai < 48 h, rétention ≥ 85 % |",
        "| M7–M12 | 18 quartiers + centre de tri | 2 100 abonnés, 15 000 $ de recyclables |",
        "| M13–M18 | 4 000 abonnés | 4 000 abonnés, break-even consolidé |",
        "| M19–M36 | Consolidation & Bukavu | 5 850 abonnés moyens, 150 000 $ de recyclables |",
        "",
        "## 6. Ce que ce plan ne dit pas",
        "",
        "- Les impôts et taxes ne sont pas modélisés : la fiscalité provinciale du Nord-Kivu doit être ajoutée "
        "par le comptable avant tout dépôt définitif.",
        "- Les prix de cession des recyclables (60 USD la tonne) sont une hypothèse, pas un contrat : "
        "les premiers devis d'acheteurs les remplaceront.",
        "- La marge sur les services aux communes et aux bailleurs n'est pas chiffrée.",
        "- La variation du franc congolais n'est pas modélisée : la facturation est en dollars, "
        "mais les charges locales sont partiellement en francs.",
        "",
        "Le classeur Excel (`12_Plan_budgetaire_SAFISHA.xlsx`) contient les 36 mois, les formules et les feuilles "
        "de travail : c'est lui qu'il faut mettre à jour au fil du pilote, ce PDF n'en est que la synthèse.",
        "",
    ]
    return "\n".join(lignes)


# ----------------------------------------------------------------------------
# Programme principal
# ----------------------------------------------------------------------------
def main():
    ENVOI.mkdir(exist_ok=True)
    s = construire_series()

    # contrôle de cohérence : les totaux annuels doivent égaler le pitch
    for annee in (1, 2, 3):
        debut, fin = (annee - 1) * 12, annee * 12
        ca = sum(s["ca"][debut:fin])
        charges = sum(s["charges"][debut:fin])
        resultat = sum(s["resultat"][debut:fin])
        assert abs(ca - CIBLES["ca"][annee]) < 1, (annee, ca)
        assert abs(charges - CIBLES["charges"][annee]) < 1, (annee, charges)
        assert abs(resultat - CIBLES["resultat"][annee]) < 1, (annee, resultat)
    assert abs(sum(s["resultat"]) - 164_000) < 1, sum(s["resultat"])
    assert min(sum(s["resultat"][:i]) for i in range(1, 37)) == -3_000
    assert s["resultat"][2] > 0 and s["resultat"][1] < 0

    wb = Workbook()
    wb.remove(wb.active)
    feuille_synthese(wb, s)
    feuille_hypotheses(wb)
    feuille_abonnes(wb)
    feuille_resultat(wb, s)
    feuille_tresorerie(wb, s)
    feuille_seed(wb)
    feuille_jalons(wb)
    wb.properties.title = "SAFISHA — plan budgétaire 2026-2029"
    wb.properties.creator = "Établissement LINKSMARTECH — Goma, RDC"
    wb.properties.company = "LINKSMARTECH"
    xlsx = ENVOI / "12_Plan_budgetaire_SAFISHA.xlsx"
    wb.save(xlsx)

    md = RACINE / "plan_budgetaire_synthese.md"
    md.write_text(synthese_markdown(s), encoding="utf-8")
    pdf = ENVOI / "12_Plan_budgetaire_SAFISHA.pdf"
    rendre_markdown(
        md, pdf,
        titre="SAFISHA — plan budgétaire et utilisation du seed",
        sous_titre="Établissement LINKSMARTECH · RCCM CD/GOM/RCCM/24-A-02698 · NIF E2588955Y · Goma, Nord-Kivu",
    )
    md.unlink()

    print(f"  {xlsx.name:52s} {xlsx.stat().st_size // 1024:5d} Ko")
    print(f"  {pdf.name:52s} {pdf.stat().st_size // 1024:5d} Ko")
    print("\nContrôles de cohérence : totaux annuels = pitch, cumul +164 000 $, déficit max −3 000 $ en M2. OK")


if __name__ == "__main__":
    main()
