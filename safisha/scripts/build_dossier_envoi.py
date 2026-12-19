#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Assemble le dossier de soumission SAFISHA / FIKIRI, prêt à envoyer.

Produit, dans safisha/envoi/ :
  • 01_Dossier_de_soumission_SAFISHA.pdf   (couverture + sommaire + fiche + identification
                                            + note sources + les 2 CV, en un seul fichier)
  • 03_CV_Fabrice_Nzarubara_Habimana.pdf
  • 04_CV_Esther_Bwira_Hangi.pdf
  • 05_Fiche_identification_LINKSMARTECH.pdf
  • 06_Note_sources_et_hypotheses.pdf
  • 07_Piece_RCCM_LINKSMARTECH.jpg
  • 08_Piece_carte_electeur.pdf   (optionnel : piece d'identite)
  • 09_Dossier_complet_SAFISHA_FIKIRI.pdf
  • 10_Lettres_intention_4_modeles.pdf
  • 11_Mail_a_envoyer_copier_coller.txt  +  11_Mail_et_checklist.pdf
  • 12_Plan_budgetaire_SAFISHA.xlsx  +  12_Plan_budgetaire_SAFISHA.pdf
  • 13_Demarches_administratives.pdf
  • 00_LIRE_AVANT_ENVOI.txt
  • SAFISHA_FIKIRI_dossier_a_envoyer.zip   (l'ensemble, prêt à joindre / partager)

Usage :
    python3 scripts/build_dossier_envoi.py

Dépendances : reportlab, pypdf (pip install reportlab pypdf).
Le pitch deck (SAFISHA_Pitch.pdf) est repris depuis safisha/sources/ s'il est présent.
"""

import shutil
import sys
import zipfile
from datetime import date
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
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from pypdf import PdfReader, PdfWriter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from md2pdf import _polices as _polices_md2pdf, rendre_markdown  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent
ENVOI = RACINE / "envoi"

ENCRE = colors.HexColor("#12292B")
PROFOND = colors.HexColor("#0E3B3E")
ACCENT = colors.HexColor("#B7E04A")
SABLE = colors.HexColor("#F6F2E7")
TRAIT = colors.HexColor("#D9D5C7")
GRIS = colors.HexColor("#5F6E6C")

POLICE, POLICE_G = "Helvetica", "Helvetica-Bold"


def _polices():
    global POLICE, POLICE_G
    d = Path("/usr/share/fonts/truetype/dejavu")
    if (d / "DejaVuSans.ttf").exists() and (d / "DejaVuSans-Bold.ttf").exists():
        pdfmetrics.registerFont(TTFont("DejaVu", str(d / "DejaVuSans.ttf")))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(d / "DejaVuSans-Bold.ttf")))
        POLICE, POLICE_G = "DejaVu", "DejaVu-Bold"


_polices()
# réenregistre la famille de polices de md2pdf : nos propres TTFont ont écrasé
# le rattachement « DejaVu → DejaVu-Bold », sans quoi le <b> du texte courant sort en normal
_polices_md2pdf()


def st(nom, taille, couleur=ENCRE, gras=False, interligne=1.35, apres=0, espac=0):
    return ParagraphStyle(
        nom, fontName=POLICE_G if gras else POLICE, fontSize=taille,
        leading=taille * interligne, textColor=couleur, spaceAfter=apres, charSpace=espac,
    )


S_TITRE = st("t", 26, colors.white, gras=True, interligne=1.05)
S_SOUS = st("s", 11, ACCENT, interligne=1.3)
S_META = st("m", 8.2, colors.HexColor("#C7D8D5"), interligne=1.6)
S_H2 = st("h2", 10.5, PROFOND, gras=True, interligne=1.15, apres=3, espac=0.5)
S_CORPS = st("c", 8.8, ENCRE, interligne=1.45)
S_PETIT = st("p", 7.8, GRIS, interligne=1.4)

# ---------------------------------------------------------------------------
# Données de référence (une seule source de vérité)
# ---------------------------------------------------------------------------
ID = {
    "nom_commercial": "LINKSMARTECH",
    "usage": "LK TECH",
    "forme": "Entreprise individuelle sous forme d'établissement (personne physique)",
    "rccm": "CD/GOM/RCCM/24-A-02698",
    "rccm_date": "15/10/2024",
    "greffe": "CD-GOM-01-2024-A-002698",
    "nif": "E2588955Y",
    "exploitant": "NZARUBARA HABIMANA Fabrice",
    "naissance": "09/09/1991 à Goma — nationalité congolaise",
    "adresse": "010, Av. de la Conférence, Q. Kyeshero, C/Goma, V/Goma, Nord-Kivu, RDC",
    "tel": "+243 976 459 970",
    "email": "contact@linksmartec.com",
    "email_perso": "fabricenzarubara@gmail.com",
    "site": "www.linksmartec.com",
    "portfolio": "www.linkstechhub.com",
    "salaries": "2 (déclaration initiale)",
}

SOMMAIRE = [
    ("Fiche solution — présentation du projet (3 pages)", "SAFISHA_Fiche_Solution.pdf"),
    ("Fiche d'identification de l'établissement", "identification"),
    ("Note sur les sources et hypothèses", "sources"),
    ("CV — Fabrice Nzarubara Habimana, Directeur Technique & exploitant", "CV_Fabrice_Nzarubara_Habimana.pdf"),
    ("CV — Esther Bwira Hangi, financière", "CV_Esther_Hangi.pdf"),
]


def pied(canvas, doc):
    """Pied commun. La pagination n'est affichée que sur la couverture et le sommaire."""
    largeur, _ = A4
    canvas.saveState()
    canvas.setStrokeColor(TRAIT)
    canvas.setLineWidth(0.6)
    canvas.line(18 * mm, 14 * mm, largeur - 18 * mm, 14 * mm)
    canvas.setFont(POLICE, 6.5)
    canvas.setFillColor(GRIS)
    canvas.drawString(
        18 * mm, 9.5 * mm,
        f"SAFISHA — dossier de soumission FIKIRI · Établissement {ID['nom_commercial']} · "
        f"RCCM {ID['rccm']} · NIF {ID['nif']}",
    )
    if getattr(doc, "_numeroter", False):
        canvas.drawRightString(largeur - 18 * mm, 9.5 * mm, str(doc.page))
    canvas.restoreState()


def page_couverture(story, largeur_utile):
    bandeau = [
        Spacer(1, 14 * mm),
        Paragraph("DOSSIER DE SOUMISSION", st("k", 9, ACCENT, gras=True, espac=1.8, apres=4)),
        Paragraph("SAFISHA", S_TITRE),
        Paragraph("« Nettoyez ! » en swahili — collecte de déchets à la demande, géolocalisée et récompensée",
                  S_SOUS),
        Spacer(1, 6 * mm),
        Paragraph("Plateforme FIKIRI — cartographie des solutions innovantes aux ODD<br/>"
                  "PNUD-RDC · Laboratoire d'accélération · pôle Est (Goma)", S_META),
        Spacer(1, 10 * mm),
    ]
    table = Table([[bandeau]], colWidths=[largeur_utile])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PROFOND),
        ("LEFTPADDING", (0, 0), (-1, -1), 12 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(table)
    story.append(Spacer(1, 8 * mm))

    lignes = [
        ["Porteur de la solution", "Fabrice Nzarubara Habimana — Directeur Technique & exploitant"],
        ["Établissement", f"{ID['nom_commercial']} (usage : {ID['usage']}) — {ID['forme']}"],
        ["RCCM", f"{ID['rccm']} — immatriculé le {ID['rccm_date']} (greffe {ID['greffe']})"],
        ["NIF", ID["nif"]],
        ["Exploitant", f"{ID['exploitant']} — né le {ID['naissance']}"],
        ["Adresse", ID["adresse"]],
        ["Contact", f"{ID['tel']} · {ID['email']} · {ID['site']}"],
        ["Date du dossier", date.today().strftime("%d/%m/%Y")],
    ]
    data = [
        [Paragraph(f"<b>{k}</b>", S_PETIT), Paragraph(v, S_CORPS)]
        for k, v in lignes
    ]
    tbl = Table(data, colWidths=[45 * mm, largeur_utile - 45 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, TRAIT),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 8 * mm))

    story.append(Paragraph(
        "<b>Demande adressée à FIKIRI :</b> un pilote accompagné de <b>6 mois sur 3 quartiers</b> à Goma "
        "(mesure d'impact indépendante) et des mises en relation avec les bailleurs, la filière recyclage "
        "et les opérateurs de mobile money. Levée <i>seed</i> de <b>150 000 USD sur 18 mois</b> engagée "
        "en parallèle.", S_CORPS))


def page_sommaire(story, largeur_utile, debuts):
    story.append(Paragraph("SOMMAIRE", S_H2))
    story.append(Spacer(1, 3 * mm))
    data = []
    for (libelle, _), page in zip(SOMMAIRE, debuts):
        data.append([Paragraph(libelle, S_CORPS), Paragraph(f"page {page}", S_PETIT)])
    tbl = Table(data, colWidths=[largeur_utile - 30 * mm, 30 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, TRAIT),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("PIÈCES FOURNIES SÉPARÉMENT", S_H2))
    for item in [
        "Pitch deck SAFISHA (13 pages, novembre 2026) — fichier 02",
        "CV du porteur et de la financière — fichiers 03 et 04 (également inclus dans ce PDF)",
        "Plan budgétaire SAFISHA (xlsx + synthèse PDF) — fichiers 12",
        "Déclaration d'immatriculation RCCM (scan) — fichier 07",
        "Carte d'électeur de l'exploitant — fichier 08, à ne joindre que sur demande (donnée personnelle)",
        "Démarches en cours (extrait RCCM, marque INAPI) — fichier 13",
        "Dossier complet au format PDF, tous les champs du formulaire — fichier 09",
    ]:
        story.append(Paragraph(f"•&nbsp;&nbsp;{item}", S_CORPS))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("NOTE DE LECTURE", S_H2))
    story.append(Paragraph(
        "Les ordres de grandeur cités (500 t de déchets par jour, plus de 15 % de plastiques, ~20 % de "
        "taux d'assainissement national) proviennent du pitch de novembre 2026 et sont explicitement "
        "signalés comme à confirmer ; la note sur les sources (page suivante) indique, pour chacun, "
        "l'origine déclarée et la méthode de vérification.", S_CORPS))


def construire_ouverture(chemin, debuts):
    largeur, hauteur = A4
    marge = 18 * mm
    largeur_utile = largeur - 2 * marge
    doc = BaseDocTemplate(
        str(chemin), pagesize=A4, leftMargin=marge, rightMargin=marge,
        topMargin=16 * mm, bottomMargin=18 * mm,
        title="SAFISHA — dossier de soumission FIKIRI",
        author=f"{ID['nom_commercial']} — Goma, RDC",
    )
    doc._numeroter = True
    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="p", frames=[Frame(marge, 18 * mm, largeur_utile, hauteur - 16 * mm - 18 * mm, **cadre)],
                     onPage=pied)
    ])
    story = []
    page_couverture(story, largeur_utile)
    story.append(PageBreak())
    page_sommaire(story, largeur_utile, debuts)
    doc.build(story)
    return chemin


def construire_identification(chemin):
    largeur, hauteur = A4
    marge = 18 * mm
    largeur_utile = largeur - 2 * marge
    doc = BaseDocTemplate(
        str(chemin), pagesize=A4, leftMargin=marge, rightMargin=marge,
        topMargin=16 * mm, bottomMargin=18 * mm,
        title="Fiche d'identification — Établissement LINKSMARTECH",
        author=ID["nom_commercial"],
    )
    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="p", frames=[Frame(marge, 18 * mm, largeur_utile, hauteur - 16 * mm - 18 * mm, **cadre)],
                     onPage=pied)
    ])
    story = [Paragraph("FICHE D'IDENTIFICATION DE L'ÉTABLISSEMENT", S_H2), Spacer(1, 3 * mm)]
    lignes = [
        ["Nom commercial", ID["nom_commercial"]],
        ["Nom d'usage", ID["usage"]],
        ["Forme juridique", ID["forme"]],
        ["Numéro RCCM", ID["rccm"]],
        ["Date d'immatriculation", f"{ID['rccm_date']} — greffe {ID['greffe']}"],
        ["NIF", ID["nif"]],
        ["Exploitant", ID["exploitant"]],
        ["Naissance / nationalité", ID["naissance"]],
        ["Adresse de l'établissement", ID["adresse"]],
        ["Salariés déclarés", ID["salaries"]],
        ["Téléphone", ID["tel"]],
        ["E-mail", f"{ID['email']} · {ID['email_perso']}"],
        ["Site web", f"{ID['site']} · portfolio {ID['portfolio']}"],
    ]
    data = [[Paragraph(f"<b>{k}</b>", S_PETIT), Paragraph(v, S_CORPS)] for k, v in lignes]
    tbl = Table(data, colWidths=[48 * mm, largeur_utile - 48 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, 0), SABLE),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, TRAIT),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 6 * mm))

    story.append(Paragraph("ACTIVITÉS DÉCLARÉES AU RCCM — EXTRAITS UTILES", S_H2))
    for item in [
        "<b>Assainissement</b> et <b>travaux hydrauliques</b> : la collecte de déchets entre dans l'objet déclaré.",
        "Construction, réfection et réhabilitation de bâtiments ; matériels et engins de construction.",
        "<b>Technologie et innovation</b>, <b>finance numérique</b>, e-commerce et digitalisation, formation.",
        "Commerce des biens et services, transport, mobilier et immobilier.",
    ]:
        story.append(Paragraph(f"•&nbsp;&nbsp;{item}", S_CORPS))
    story.append(Spacer(1, 6 * mm))

    story.append(Paragraph("PIÈCES ADMINISTRATIVES", S_H2))
    for item in [
        "Déclaration d'immatriculation au RCCM du 15/10/2024 — <b>fournie</b> (fichier 07).",
        "Extrait du registre de commerce — <b>à demander au greffe</b> : la déclaration porte elle-même la "
        "mention « ce document n'est en aucun cas un extrait du registre de commerce ».",
        "ID Nationale de l'exploitant — à joindre.",
        "Attestation NIF, attestation de non-redevance, relevé d'identité bancaire au nom de l'établissement "
        "— à joindre selon la demande du bailleur.",
    ]:
        story.append(Paragraph(f"•&nbsp;&nbsp;{item}", S_CORPS))
    story.append(Spacer(1, 6 * mm))

    story.append(Paragraph(
        "<b>Signature des actes</b> : « Établissement LINKSMARTECH, RCCM CD/GOM/RCCM/24-A-02698, "
        "NIF E2588955Y, représenté par son exploitant, Fabrice Nzarubara Habimana ».", S_CORPS))
    doc.build(story)
    return chemin


def construire_sources(chemin):
    largeur, hauteur = A4
    marge = 18 * mm
    largeur_utile = largeur - 2 * marge
    doc = BaseDocTemplate(
        str(chemin), pagesize=A4, leftMargin=marge, rightMargin=marge,
        topMargin=16 * mm, bottomMargin=18 * mm,
        title="Note sur les sources et hypothèses — SAFISHA",
        author=ID["nom_commercial"],
    )
    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="p", frames=[Frame(marge, 18 * mm, largeur_utile, hauteur - 16 * mm - 18 * mm, **cadre)],
                     onPage=pied)
    ])
    story = [Paragraph("NOTE SUR LES SOURCES ET HYPOTHÈSES", S_H2), Spacer(1, 2 * mm)]
    story.append(Paragraph(
        "Par transparence méthodologique : les ordres de grandeur ci-dessous sont ceux du pitch de "
        "novembre 2026. Ils sont donnés comme estimations et feront l'objet d'une vérification "
        "documentée (autorités urbaines, université, caractérisation de terrain pendant le pilote).", S_CORPS))
    story.append(Spacer(1, 4 * mm))

    lignes = [
        ("~500 t de déchets/jour à Goma", "Kivu entrepreneur / Journée de l'environnement 2022", "À confirmer par la division provinciale de l'environnement (Nord-Kivu)"),
        ("> 15 % de plastiques (> 75 t/j)", "même famille de sources", "Caractérisation sur 3 jours dans 3 quartiers"),
        ("~3 kg de déchets/ménage/jour", "Université de Goma (Himbi), 2023", "Obtenir l'étude ou mesurer poids total / ménages desservis"),
        ("~20 % de taux d'assainissement national", "Ministère de l'Environnement RDC", "Citer le document de stratégie nationale (titre, année, page)"),
        ("780 000 habitants (2024)", "estimation locale", "Projection INS / ONU la plus récente, ou fourchette assumée"),
        ("18 quartiers", "découpage communal de Goma", "Liste des quartiers en annexe"),
        ("Recettes 75 k → 255 k → 610 k USD", "plan budgétaire SAFISHA (hypothèses)", "Fichier de calcul joint au dossier"),
        ("4 000 abonnés à M18 · 5 850 abonnés moyens en An 3", "objectifs du pitch", "Expliciter la montée en charge (4 000 à M18 → ~7 000 en An 3)"),
        ("40 à 60 emplois directs à 18 mois", "estimation", "Démontrer : collecteurs par tournée × nombre de tournées"),
    ]
    data = [[
        Paragraph("<b>Chiffre</b>", S_PETIT),
        Paragraph("<b>Origine déclarée</b>", S_PETIT),
        Paragraph("<b>Vérification prévue</b>", S_PETIT),
    ]]
    for chiffre, origine, verif in lignes:
        data.append([Paragraph(chiffre, S_CORPS), Paragraph(origine, S_PETIT), Paragraph(verif, S_PETIT)])
    tbl = Table(data, colWidths=[46 * mm, 52 * mm, largeur_utile - 98 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, 0), SABLE),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, TRAIT),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph(
        "<b>Ce qui est ferme</b> : les prix (abonnements ménages 2–5 USD/mois, contrats B2B 30–500 USD/mois), "
        "le besoin de financement (150 000 USD sur 18 mois, ventilation 25 / 35 / 25 / 10 / 5 %) et la "
        "capacité d'exécution (chantiers et mobilisation de terrain documentés dans la fiche).", S_CORPS))
    doc.build(story)
    return chemin


def fusionner(chemin, parties):
    writer = PdfWriter()
    for fichier in parties:
        reader = PdfReader(str(fichier))
        for page in reader.pages:
            writer.add_page(page)
    with open(chemin, "wb") as f:
        writer.write(f)
    return chemin


def compter(chemin):
    return len(PdfReader(str(chemin)).pages)


MAIL = """Objet : Solution SAFISHA (Goma) - collecte de dechets geolocalisee, candidature FIKIRI

Madame, Monsieur,

Nous soumettons a la plateforme FIKIRI la solution SAFISHA, portee par l'etablissement
LINKSMARTECH (RCCM CD/GOM/RCCM/24-A-02698, NIF E2588955Y) a Goma : une collecte de dechets
a la demande et geolocalisee, avec preuve photo de chaque collecte et des ECO-POINTS - trois
fois plus pour le plastique - echangeables en credit telephonique, mobile money ou reductions
chez des commercants partenaires.

Le constat est documente : environ 500 tonnes de dechets par jour a Goma, plus de 15 % de
plastiques, un taux d'assainissement national estime a 20 % et, aujourd'hui, aucun point de
collecte fiable et geolocalise. SAFISHA apporte le service, la tracabilite et la donnee.

Le projet s'appuie sur une entreprise qui execute deja a Goma : construction, informatique et
energie solaire realisees en interne (chantier de modernisation et asphaltage de la RN2,
mobilisation de volontaires sur site). Quatre fonctions sont couvertes - direction technique,
finances, logistique, marche - et le modele est rentable des la premiere annee.

Ce que nous sollicitons aupres de FIKIRI : un pilote accompagne de 6 mois sur 3 quartiers,
avec mesure d'impact independante, et des mises en relation avec les bailleurs, la filiere
recyclage et les operateurs de mobile money. Une levee seed de 150 000 USD sur 18 mois est
engagee en parallele.

Pieces jointes :
01_Dossier_de_soumission_SAFISHA.pdf
02_Pitch_deck_SAFISHA_2026-11.pdf
03_CV_Fabrice_Nzarubara_Habimana.pdf
04_CV_Esther_Bwira_Hangi.pdf
05_Fiche_identification_LINKSMARTECH.pdf
06_Note_sources_et_hypotheses.pdf
07_Piece_RCCM_LINKSMARTECH.jpg
09_Dossier_complet_SAFISHA_FIKIRI.pdf  (tous les champs detailles, pour le comite)
Plan_budgetaire_SAFISHA.xlsx - a joindre par l'equipe
Carte d'electeur de l'exploitant - uniquement sur demande (piece d'identite)

Nous sommes disponibles pour un echange a votre convenance, a Goma ou en visioconference.

Bien cordialement,

Fabrice Nzarubara Habimana
Directeur Technique & exploitant - Etablissement LINKSMARTECH
010, Av. de la Conference, Q. Kyeshero, Goma, Nord-Kivu, RDC
+243 976 459 970 - contact@linksmartec.com - www.linksmartec.com
"""

LIRE = """SAFISHA - DOSSIER A ENVOYER (FIKIRI / PNUD-RDC)
================================================

CONTENU
  00  Ce lisez-moi (version PDF : 00_LIRE_AVANT_ENVOI.pdf)
  01  Dossier de soumission assemble (PDF, 9 pages) : couverture, sommaire, fiche solution
      3 pages, fiche d'identification, note sur les sources, les 2 CV.
  02  Pitch deck SAFISHA (novembre 2026).
  03  CV Fabrice Nzarubara Habimana (Directeur Technique & exploitant).
  04  CV Esther Bwira Hangi (financiere).
  05  Fiche d'identification de l'etablissement (1 page, a joindre aussi au formulaire).
  06  Note sur les sources et hypotheses (1 page).
  07  Declaration d'immatriculation RCCM (scan).
  08  Carte d'electeur de l'exploitant (piece d'identite, scan).
  09  Dossier de soumission complet, version longue (PDF) : tous les champs du formulaire,
      le defi, l'impact, le modele economique, la forme juridique, le pitch 60 s, les
      questions du comite, les e-mails types.
  10  Les 4 modeles de lettres d'intention (PDF).
  11  Mail d'envoi + check-list, version PDF (le .txt reste fourni pour le copier-coller).
  12  Plan budgetaire SAFISHA : classeur Excel (36 mois, formules) + synthese PDF.
  13  Demarches administratives : lettre de demande d'extrait RCCM au greffe, dossier
      de marque INAPI (4 classes), carte d'identite nationale.
  14  Champs du formulaire FIKIRI, en version courte (aide a la saisie sur fikiri.co).

A FAIRE AVANT D'ENVOYER
  [ ] Demander l'extrait RCCM au greffe (lettre prete dans la piece 13)
  [ ] Deposer la marque SAFISHA a l'INAPI (checklist dans la piece 13)
  [ ] Verifier que le poids total reste sous 10 Mo (sinon compresser le pitch)
  [ ] Completer le mail : nom du destinataire, date, formule d'appel
  [ ] Deposer la fiche sur https://fikiri.co (bouton "Proposer une solution")
  [ ] Envoyer le mail au pole Est (Hub Un Jour Nouveau, Goma) et a Cinolu

DEUX ARCHIVES
  SAFISHA_FIKIRI_dossier_a_envoyer.zip          -> la version recommandee, SANS piece d'identite.
  SAFISHA_FIKIRI_dossier_AVEC_piece_identite.zip -> avec la carte d'electeur (08), a envoyer
      uniquement si FIKIRI, le bailleur ou le greffe la demande expressement.

DONNEE PERSONNELLE - CARTE D'ELECTEUR (piece 08)
  C'est une piece d'identite, pas une piece commerciale.
  - Ne jamais la publier sur fikiri.co ni dans un depot public : envoi par mail prive seulement.
  - La carte n'est pas versionnee dans le depot (voir .gitignore) : elle reste dans ce dossier local.

A DEMANDER AU GREFFE (piece manquante pour une due diligence)
  - Extrait du registre de commerce (la declaration fournie n'est pas un extrait)
  - ID Nationale de l'exploitant
  La lettre de demande est prete dans la piece 13 (copier-coller sur papier libre).

REGLE DE COHERENCE
  Toujours : "Etablissement LINKSMARTECH" - jamais "SARL", "Directeur General" ou "CEO".
  Titre : "Fabrice Nzarubara Habimana - Directeur Technique & exploitant".
  Chiffres : 150 000 USD / 18 mois - 3 quartiers en pilote - 4 000 abonnes a M18 - delai < 48 h.
"""


def main():
    ENVOI.mkdir(exist_ok=True)
    fiche = RACINE / "SAFISHA_Fiche_Solution.pdf"
    cv_f = RACINE / "cv" / "CV_Fabrice_Nzarubara_Habimana.pdf"
    cv_e = RACINE / "cv" / "CV_Esther_Hangi.pdf"
    for f in (fiche, cv_f, cv_e):
        if not f.exists():
            raise SystemExit(f"Fichier manquant : {f} — lancer d'abord build_fiche.py et build_cv.py")

    # 1. Annexes générées
    ident = ENVOI / "05_Fiche_identification_LINKSMARTECH.pdf"
    sources = ENVOI / "06_Note_sources_et_hypotheses.pdf"
    construire_identification(ident)
    construire_sources(sources)

    # 2. Ouverture (couverture + sommaire) avec pagination réelle
    nb = {k: compter(p) for k, p in [("fiche", fiche), ("ident", ident), ("sources", sources),
                                     ("cvf", cv_f), ("cve", cv_e)]}
    debuts = []
    page = 3
    for _, cle in SOMMAIRE:
        debuts.append(page)
        page += {"SAFISHA_Fiche_Solution.pdf": nb["fiche"], "identification": nb["ident"],
                 "sources": nb["sources"],
                 "CV_Fabrice_Nzarubara_Habimana.pdf": nb["cvf"],
                 "CV_Esther_Hangi.pdf": nb["cve"]}[cle]
    ouverture = ENVOI / "_ouverture.pdf"
    construire_ouverture(ouverture, debuts)

    # 3. Dossier fusionné
    dossier = ENVOI / "01_Dossier_de_soumission_SAFISHA.pdf"
    fusionner(dossier, [ouverture, fiche, ident, sources, cv_f, cv_e])
    ouverture.unlink()

    # 4. Pièces séparées
    shutil.copy2(cv_f, ENVOI / "03_CV_Fabrice_Nzarubara_Habimana.pdf")
    shutil.copy2(cv_e, ENVOI / "04_CV_Esther_Bwira_Hangi.pdf")
    rccm = RACINE / "soumission" / "pieces" / "RCCM_LINKSMARTECH_2024-10-15.jpg"
    if rccm.exists():
        shutil.copy2(rccm, ENVOI / "07_Piece_RCCM_LINKSMARTECH.jpg")
    pitch = RACINE / "sources" / "SAFISHA_Pitch.pdf"
    if pitch.exists():
        shutil.copy2(pitch, ENVOI / "02_Pitch_deck_SAFISHA_2026-11.pdf")

    carte = RACINE / "soumission" / "pieces" / "Carte_electeur_Fabrice_Nzarubara.pdf"
    if carte.exists():
        shutil.copy2(carte, ENVOI / "08_Piece_carte_electeur.pdf")

    (ENVOI / "11_Mail_a_envoyer_copier_coller.txt").write_text(MAIL, encoding="utf-8")
    (ENVOI / "00_LIRE_AVANT_ENVOI.txt").write_text(LIRE, encoding="utf-8")

    # Documents Markdown → PDF (tout le dossier au format PDF)
    rendre_markdown(
        RACINE / "SAFISHA_Dossier_Fikiri.md",
        ENVOI / "09_Dossier_complet_SAFISHA_FIKIRI.pdf",
        titre="SAFISHA — dossier de soumission à la plateforme FIKIRI",
        sous_titre="Établissement LINKSMARTECH · RCCM CD/GOM/RCCM/24-A-02698 · NIF E2588955Y · Goma, Nord-Kivu",
    )
    lettres = RACINE / "soumission" / "lettres_intention"
    tmp_lettres = ENVOI / "_lettres.md"
    morceaux = [(lettres / "README.md").read_text(encoding="utf-8")]
    for nom in ("01_mairie_goma.md", "02_entreprise_pilote.md", "03_acheteur_recyclables.md", "04_mobile_money.md"):
        morceaux.append((lettres / nom).read_text(encoding="utf-8"))
    tmp_lettres.write_text("\n\n".join(morceaux), encoding="utf-8")
    rendre_markdown(
        tmp_lettres,
        ENVOI / "10_Lettres_intention_4_modeles.pdf",
        titre="SAFISHA — lettres d'intention à faire signer",
        sous_titre="Quatre modèles : mairie de Goma, entreprise pilote, acheteur de recyclables, mobile money",
    )
    tmp_lettres.unlink()

    tmp_mail = ENVOI / "_mail.md"
    tmp_mail.write_text(
        "# Mail d'envoi et conduite à tenir\n\n```\n" + MAIL + "```\n\n\\pagebreak\n\n## Avant d'envoyer\n\n```\n" + LIRE + "```\n",
        encoding="utf-8",
    )
    rendre_markdown(
        tmp_mail,
        ENVOI / "11_Mail_et_checklist.pdf",
        titre="SAFISHA — mail d'envoi et check-list",
        sous_titre="À copier-coller dans votre messagerie, puis vérifier les points de la check-list",
    )
    tmp_mail.unlink()

    rendre_markdown(
        RACINE / "soumission" / "demarches_administratives.md",
        ENVOI / "13_Demarches_administratives.pdf",
        titre="SAFISHA — démarches administratives",
        sous_titre="Extrait RCCM au greffe · marque SAFISHA à l'INAPI · pièce d'identité de l'exploitant",
    )

    rendre_markdown(
        ENVOI / "00_LIRE_AVANT_ENVOI.txt",
        ENVOI / "00_LIRE_AVANT_ENVOI.pdf",
        titre="SAFISHA — lire avant envoi",
        sous_titre="Contenu du dossier, actions avant envoi, pièces manquantes, règle de cohérence",
    )

    # 5. Archive prête à envoyer
    archive = ENVOI / "SAFISHA_FIKIRI_dossier_a_envoyer.zip"
    # 1) archive « à envoyer » : sans pièce d'identité (c'est la version recommandée)
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for fichier in sorted(ENVOI.iterdir()):
            if fichier.name.endswith(".zip") or fichier.name.startswith("_") or fichier.name.startswith("08_Piece"):
                continue
            z.write(fichier, f"SAFISHA_FIKIRI_{date.today():%Y-%m}/{fichier.name}")

    # 2) archive « avec pièce d'identité » : à garder en local, à n'envoyer que sur demande
    if (ENVOI / "08_Piece_carte_electeur.pdf").exists():
        archive_id = ENVOI / "SAFISHA_FIKIRI_dossier_AVEC_piece_identite.zip"
        with zipfile.ZipFile(archive_id, "w", zipfile.ZIP_DEFLATED) as z:
            for fichier in sorted(ENVOI.iterdir()):
                if fichier.name.endswith(".zip") or fichier.name.startswith("_"):
                    continue
                z.write(fichier, f"SAFISHA_FIKIRI_{date.today():%Y-%m}/{fichier.name}")

    for f in sorted(ENVOI.iterdir()):
        print(f"  {f.name:52s} {f.stat().st_size // 1024:5d} Ko")
    print(f"\nDossier prêt : {archive}")


if __name__ == "__main__":
    main()
