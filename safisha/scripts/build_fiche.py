#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Génère la fiche solution SAFISHA (2 pages A4) à joindre à la soumission FIKIRI.

Usage :
    python3 scripts/build_fiche.py            # -> SAFISHA_Fiche_Solution.pdf

Toutes les données sont centralisées dans DONNEES : une mise à jour du pitch
(montants, cibles, contacts) se fait ici, et nulle part ailleurs.
"""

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
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

# ---------------------------------------------------------------------------
# Données (source : SAFISHA_Pitch.pdf, novembre 2026)
# ---------------------------------------------------------------------------
DONNEES = {
    "nom": "SAFISHA",
    "signification": "« Nettoyez ! » en swahili",
    "accroche": "La collecte de déchets à la demande, un clic géolocalisé.",
    "porteur": "LK TECH (Links Martech) — Département Énergie Renouvelable & Assainissement",
    "porteur_nom": "Fabrice Nzarubara Habimana",
    "porteur_role": "Directeur Général, LK TECH",
    "lieu": "Goma, Nord-Kivu, République démocratique du Congo · 18 quartiers",
    "site": "www.linksmartec.com",
    "email": "contact@linksmartec.com",
    "tel": "+243 976 459 970",
    "kpis": [
        ("~500 t", "de déchets produits chaque jour à Goma"),
        ("> 75 t", "de plastiques par jour (plus de 15 %)"),
        ("~20 %", "taux d'assainissement national estimé"),
        ("0", "point de collecte fiable et géolocalisé"),
    ],
    "defi": [
        "Pollution du lac Kivu : les campagnes ciblent déjà les sachets plastiques.",
        "Risques sanitaires : choléra et autres maladies hydriques.",
        "Cadre de vie dégradé : tourisme et activités économiques bloqués.",
        "Aucun point de collecte géolocalisé : pas de suivi, pas de preuve, pas de données.",
        "~3 kg de déchets par ménage et par jour (Université de Goma, 2023).",
    ],
    "gestes": [
        ("Cliquer", "Ouvrir la carte de Goma et appuyer sur « Collecter »."),
        ("Géolocaliser", "Type de déchets + photo : les coordonnées GPS partent au back-office."),
        ("Suivre", "Push/SMS « collecteur en route », puis « collecté » + preuve photo."),
        ("Éco-pointer", "Points crédités, ×3 sur le plastique, échangeables."),
    ],
    "fonctions": [
        "carte précise",
        "mode hors-ligne",
        "SMS / USSD",
        "français & swahili",
        "back-office tournées & pesées",
        "API partenaires",
    ],
    "eco": [
        "×3 points sur chaque kilo de plastique déposé",
        "Bonus de volume : 1 kg · 5 kg · 10 kg",
        "Challenges de quartier et classement mensuel",
        "Parrainage : gagner des points en invitant un voisin",
    ],
    "eco_sortie": [
        "Crédit téléphonique (airtime)",
        "Mobile money : M-Pesa · Orange Money · Airtel Money",
        "Réductions partenaires : boutiques, hôtels, écoles, santé",
        "Lots mensuels : paniers, kits d'hygiène, fournitures",
    ],
    "marche": [
        ("B2C — ménages", "2 à 5 USD/mois", "Goma : 780 000 habitants (2024), jusqu'à 2 M avec les mouvements de population"),
        ("B2B — hôtels, écoles, cliniques", "30 à 500 USD/mois", "18 quartiers en phase 1, banlieue et Bukavu en phase 2"),
        ("Institutionnel — ville, ONG, bailleurs", "Conventions", "500 t/jour à collecter, soit ~180 000 t/an"),
    ],
    "pourquoi": [
        "Taux d'assainissement national ~20 % : besoin massif et durable.",
        "Le plastique est un gisement revendable qui finance lui-même l'incitation.",
        "Smartphone et mobile money en forte croissance à l'Est de la RDC.",
    ],
    "concurrence": (
        "Ramasseurs informels (aucun point de collecte stable, aucune traçabilité) · service municipal "
        "sous-équipé · RecycleMoi (recyclage) · Ecoki (Kinshasa). Positionnement : premier service de "
        "collecte géolocalisée avec preuve de suivi et récompense systématique du plastique à Goma."
    ),
    "impact": [
        ("ODD 11", "Villes durables", "Points chauds cartographiés, délai de collecte < 48 h"),
        ("ODD 12", "Consommation responsable", "Tri à la source, PET/HDPE/métaux/carton valorisés"),
        ("ODD 14", "Vie aquatique", "Plastique retiré du bassin versant du lac Kivu"),
        ("ODD 6", "Eau et assainissement", "Moins de foyers d'infection hydrique"),
        ("ODD 8", "Travail décent", "40 à 60 emplois directs à 18 mois"),
        ("ODD 13", "Climat", "Moins de plastique brûlé ou enfoui"),
    ],
    "revenus": [
        ("Abonnements ménages", "2 à 5 USD/mois · ARPU retenu 3 USD"),
        ("Contrats B2B", "30 à 500 USD/mois (hôtels, écoles, cliniques)"),
        ("Publics & ONG", "Ville, projets lac Kivu, bailleurs"),
        ("Vente de recyclables", "15 k → 60 k → 150 k USD sur 3 ans"),
        ("Sponsoring & publicité", "Marques, opérateurs télécom"),
        ("Services & ménage", "Commission 15 à 20 %"),
    ],
    "previsionnel": [
        ("Recettes", "75 000 $", "255 000 $", "610 000 $"),
        ("Charges", "67 800 $", "211 200 $", "497 000 $"),
        ("Résultat", "+7 200 $", "+43 800 $", "+113 000 $"),
        ("Marge nette", "10 %", "17 %", "19 %"),
    ],
    "photos": [
        (
            "images/terrain_volontaires.jpg",
            "Travaux de terrain avec les volontaires — Goma, Nord-Kivu",
            "Mobilisation communautaire et préparation de site : une équipe encadrée, "
            "sur un terrain réel, avec des moyens simples.",
        ),
        (
            "images/chantier_rn2.jpg",
            "Chantier de modernisation et asphaltage de la RN2 (116 km)",
            "Travaux publics : terrassement, engins, sécurité EPI et suivi de chantier "
            "en zone urbaine dense.",
        ),
    ],
    "capacite": [
        "Mobiliser et encadrer une équipe sur site, y compris des volontaires du quartier.",
        "Maîtriser la logistique de chantier (terrassement, engins, EPI, sécurité).",
        "Tenir un suivi de chantier et un reporting — la culture des KPI SAFISHA.",
        "S'ancrer à Goma : recrutement local, relations communautaires, autorisations.",
    ],
    "equipe": [
        ("Fabrice Nzarubara Habimana", "Directeur Général, LK TECH — porteur de la solution"),
        ("LK TECH — informatique", "Application, back-office, cybersécurité"),
        ("LK TECH — énergie", "Kits solaires des points de collecte et du tri"),
        ("LK TECH — construction", "Local de tri, bacs, infrastructures"),
    ],
    "seed": ("150 000 USD", "18 mois de déploiement"),
    "allocation": [
        ("Équipement & logistique", 35),
        ("Application & plateforme", 25),
        ("Équipe & fonctionnement", 25),
        ("Marketing & adoption", 10),
        ("Juridique & réglementaire", 5),
    ],
    "jalons": (
        "M1–M3 structuration & MVP · M4–M6 pilote 3 quartiers · "
        "M7–M12 18 quartiers & centre de tri · M13–M18 4 000 abonnés"
    ),
    "risques": [
        ("Adoption lente des ménages", "Pilote 3 quartiers, ambassadeurs et radio locale ; palier de 4 000 abonnés à M18."),
        ("Coût par collecte trop élevé", "Tournées optimisées par quartier, tricycles, pesée au point de tri, KPI mensuels."),
        ("Concurrence informelle", "Intégration des ramasseurs dans les tournées, pas d'affrontement."),
        ("Accès et saison des pluies", "Mode hors-ligne, tournées planifiées, points relais de dépôt."),
    ],
    "demande": [
        "Un pilote accompagné de 6 mois sur 3 quartiers, avec mesure d'impact indépendante.",
        "La mise en relation avec les bailleurs et partenaires de l'écosystème.",
        "L'appui du pôle Est (Goma) pour documenter puis répliquer à Bukavu.",
        "La visibilité d'une fiche cartographiée sur fikiri.co.",
    ],
}

# ---------------------------------------------------------------------------
# Charte graphique
# ---------------------------------------------------------------------------
ENCRE = colors.HexColor("#12292B")
PROFOND = colors.HexColor("#0E3B3E")
ACCENT = colors.HexColor("#B7E04A")
SABLE = colors.HexColor("#F6F2E7")
VERT_PALE = colors.HexColor("#EFF4E4")
BORD_VERT = colors.HexColor("#D3E0B4")
TRAIT = colors.HexColor("#D9D5C7")
GRIS = colors.HexColor("#5F6E6C")

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "SAFISHA_Fiche_Solution.pdf"

POLICE, POLICE_G = "Helvetica", "Helvetica-Bold"

# Nombre de pages du document (structure fixe : voir construire()).
TOTAL_PAGES = 3


def _enregistrer_polices():
    """DejaVu si disponible : accents et guillemets français plus sûrs."""
    global POLICE, POLICE_G
    dossier = Path("/usr/share/fonts/truetype/dejavu")
    normal, gras = dossier / "DejaVuSans.ttf", dossier / "DejaVuSans-Bold.ttf"
    if normal.exists() and gras.exists():
        pdfmetrics.registerFont(TTFont("DejaVu", str(normal)))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(gras)))
        POLICE, POLICE_G = "DejaVu", "DejaVu-Bold"


_enregistrer_polices()


def st(nom, taille, couleur=ENCRE, gras=False, interligne=1.28, avant=0, apres=0, espac=0):
    return ParagraphStyle(
        nom,
        fontName=POLICE_G if gras else POLICE,
        fontSize=taille,
        leading=taille * interligne,
        textColor=couleur,
        spaceBefore=avant,
        spaceAfter=apres,
        charSpace=espac,
    )


S_TITRE = st("titre", 30, colors.white, gras=True, interligne=1.02, apres=1)
S_SIGNIF = st("signif", 11, ACCENT, interligne=1.2, apres=4)
S_ACCROCHE = st("accroche", 10.5, colors.white, interligne=1.35, apres=5)
S_META = st("meta", 8, colors.HexColor("#C7D8D5"), interligne=1.55)
S_H2 = st("h2", 11, PROFOND, gras=True, interligne=1.15, apres=3, espac=0.5)
S_CORPS = st("corps", 8.8, ENCRE, interligne=1.42)
S_PUCE = st("puce", 8.4, ENCRE, interligne=1.4)
S_PETIT = st("petit", 7.5, GRIS, interligne=1.38)
S_KPI_N = st("kpin", 17, PROFOND, gras=True, interligne=1.1, apres=1)
S_KPI_L = st("kpil", 7.2, GRIS, interligne=1.3)
S_CASE_T = st("caset", 8.8, PROFOND, gras=True, interligne=1.2, apres=2)
S_CASE_C = st("casec", 7.7, ENCRE, interligne=1.35)
S_NUM = st("num", 14, PROFOND, gras=True, interligne=1.0)


def puces(items, style=S_PUCE, largeur_retrait=0):
    return [Paragraph(f"•&nbsp;&nbsp;{t}", style, bulletText=None) for t in items]


def pied(canvas, doc):
    largeur, _ = A4
    canvas.saveState()
    canvas.setStrokeColor(TRAIT)
    canvas.setLineWidth(0.6)
    canvas.line(18 * mm, 15 * mm, largeur - 18 * mm, 15 * mm)
    canvas.setFont(POLICE, 6.6)
    canvas.setFillColor(GRIS)
    canvas.drawString(
        18 * mm, 10.5 * mm,
        "SAFISHA × LK TECH — Goma, Nord-Kivu — chiffres issus du pitch de novembre 2026, à confirmer en due diligence",
    )
    canvas.drawRightString(largeur - 18 * mm, 10.5 * mm, f"{doc.page} / {TOTAL_PAGES}")
    canvas.restoreState()


def bandeau(largeur_utile):
    barre = Table([[""]], colWidths=[largeur_utile], rowHeights=[2.6 * mm])
    barre.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), ACCENT),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))

    contenu = [
        Spacer(1, 6 * mm),
        Paragraph(DONNEES["nom"], S_TITRE),
        Paragraph(DONNEES["signification"], S_SIGNIF),
        Paragraph(DONNEES["accroche"], S_ACCROCHE),
        Paragraph(DONNEES["porteur"], S_META),
        Paragraph(f"Présenté par <b>{DONNEES['porteur_nom']}</b> — {DONNEES['porteur_role']}", S_META),
        Paragraph(DONNEES["lieu"], S_META),
        Paragraph(f"{DONNEES['tel']} · {DONNEES['email']} · {DONNEES['site']}", S_META),
        Spacer(1, 5 * mm),
    ]
    bloc = Table([[contenu]], colWidths=[largeur_utile])
    bloc.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PROFOND),
        ("LEFTPADDING", (0, 0), (-1, -1), 9 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))

    return [barre, bloc]


def bloc_kpi(kpis, largeur_utile):
    cellules = [[Paragraph(v, S_KPI_N), Paragraph(l, S_KPI_L)] for v, l in kpis]
    table = Table([cellules], colWidths=[largeur_utile / len(kpis)] * len(kpis))
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SABLE),
        ("BOX", (0, 0), (-1, -1), 0.6, TRAIT),
        ("INNERGRID", (0, 0), (-1, -1), 1.6, colors.white),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return table


def cartes_gestes(gestes, largeur_utile):
    cellules = []
    for i, (titre, texte) in enumerate(gestes, start=1):
        cellules.append([
            Paragraph(f"{i}", S_NUM),
            Paragraph(titre, S_CASE_T),
            Paragraph(texte, S_CASE_C),
        ])
    table = Table([cellules], colWidths=[largeur_utile / len(gestes)] * len(gestes))
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SABLE),
        ("INNERGRID", (0, 0), (-1, -1), 1.6, colors.white),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return table


def tableau_eco(largeur_utile):
    gauche = [Paragraph("MÉCANIQUE", S_CASE_T)] + puces(DONNEES["eco"], S_PETIT)
    droite = [Paragraph("SORTIE DES POINTS", S_CASE_T)] + puces(DONNEES["eco_sortie"], S_PETIT)
    table = Table([[gauche, droite]], colWidths=[largeur_utile / 2] * 2)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), VERT_PALE),
        ("BOX", (0, 0), (-1, -1), 0.6, BORD_VERT),
        ("LINEBEFORE", (1, 0), (1, 0), 0.6, BORD_VERT),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return table


def tableau_simple(lignes, largeurs, entete_sable=True, aligne_droite=False):
    table = Table([lignes[0], *lignes[1:]], colWidths=largeurs)
    style = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -2), 0.4, TRAIT),
        ("LINEBELOW", (0, 0), (-1, 0), 0.9, PROFOND),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    if entete_sable:
        style.append(("BACKGROUND", (0, 0), (-1, 0), SABLE))
    if aligne_droite:
        style.append(("ALIGN", (1, 0), (-1, -1), "RIGHT"))
    table.setStyle(TableStyle(style))
    return table



def bloc_photos(largeur_utile, hauteur_max=78 * mm):
    """Deux photos de terrain côte à côte, légendées."""
    from reportlab.platypus import Image

    cellules = []
    largeur_col = largeur_utile / 2
    for fichier, titre, legende in DONNEES["photos"]:
        chemin = RACINE / fichier
        contenu = []
        if chemin.exists():
            image = Image(str(chemin))
            ratio = image.imageHeight / image.imageWidth
            largeur_img = largeur_col - 8
            hauteur_img = largeur_img * ratio
            if hauteur_img > hauteur_max:
                hauteur_img = hauteur_max
                largeur_img = hauteur_img / ratio
            image.drawWidth, image.drawHeight = largeur_img, hauteur_img
            image.hAlign = "CENTER"
            contenu += [image, Spacer(1, 2.5 * mm)]
        contenu += [
            Paragraph(f"<b>{titre}</b>", st("legende", 8, PROFOND, gras=True, interligne=1.25, apres=1)),
            Paragraph(legende, st("legende2", 7.3, GRIS, interligne=1.35)),
        ]
        cellules.append(contenu)

    table = Table([[cellules[0], cellules[1]]], colWidths=[largeur_col] * 2)
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, -1), SABLE),
        ("LINEBEFORE", (1, 0), (1, 0), 2.4, colors.white),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return [table]


def bandeau_cloture(largeur_utile):
    cloture = [
        Spacer(1, 4 * mm),
        Paragraph("« Safisha ! » — nettoyez Goma, un clic à la fois.",
                  st("cloture", 12, colors.white, gras=True, interligne=1.2, apres=3)),
        Paragraph(
            f"{DONNEES['porteur']} · Avenue du Lac, Goma, Nord-Kivu, RDC<br/>"
            f"{DONNEES['tel']} · {DONNEES['email']} · {DONNEES['site']}",
            st("cloturemeta", 8.2, colors.HexColor("#C7D8D5"), interligne=1.5)),
        Spacer(1, 4 * mm),
    ]
    bande = Table([[cloture]], colWidths=[largeur_utile])
    bande.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PROFOND),
        ("LEFTPADDING", (0, 0), (-1, -1), 9 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return bande


def construire():
    largeur, hauteur = A4
    marge = 18 * mm
    largeur_utile = largeur - 2 * marge
    haut_page1 = 14 * mm

    doc = BaseDocTemplate(
        str(SORTIE),
        pagesize=A4,
        leftMargin=marge,
        rightMargin=marge,
        topMargin=haut_page1,
        bottomMargin=20 * mm,
        title="SAFISHA — fiche solution FIKIRI",
        author="LK TECH — Goma, Nord-Kivu, RDC",
        subject="Collecte de déchets à la demande, géolocalisée et récompensée",
        keywords="SAFISHA, FIKIRI, ODD, déchets, Goma, RDC, LK TECH",
    )

    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    frame1 = Frame(marge, 20 * mm, largeur_utile, hauteur - haut_page1 - 20 * mm, id="p1", **cadre)
    frame2 = Frame(marge, 20 * mm, largeur_utile, hauteur - 14 * mm - 20 * mm, id="p2", **cadre)
    doc.addPageTemplates([
        PageTemplate(id="premiere", frames=[frame1], onPage=pied),
        PageTemplate(id="suite", frames=[frame2], onPage=pied),
    ])

    e = []

    # ---- Page 1 ----------------------------------------------------------
    e += bandeau(largeur_utile)
    e.append(Spacer(1, 5 * mm))
    e.append(bloc_kpi(DONNEES["kpis"], largeur_utile))
    e.append(Spacer(1, 6 * mm))

    e.append(KeepTogether([Paragraph("LE DÉFI", S_H2)] + puces(DONNEES["defi"])))
    e.append(Spacer(1, 6 * mm))

    e.append(KeepTogether([
        Paragraph("LA SOLUTION — UN CLIC, UNE COLLECTE GÉOLOCALISÉE", S_H2),
        cartes_gestes(DONNEES["gestes"], largeur_utile),
        Spacer(1, 2 * mm),
        Paragraph("Fonctionnalités clés : " + " · ".join(DONNEES["fonctions"]), S_PETIT),
    ]))
    e.append(Spacer(1, 6 * mm))

    e.append(KeepTogether([
        Paragraph("« JETER PROPREMENT PAIE ! » — LE PLASTIQUE DEVIENT UNE MONNAIE D'ÉCHANGE", S_H2),
        tableau_eco(largeur_utile),
    ]))
    e.append(Spacer(1, 6 * mm))

    # Marché et positionnement
    lignes = [[Paragraph("<b>Segment</b>", S_PETIT), Paragraph("<b>Prix</b>", S_PETIT),
               Paragraph("<b>Base adressée</b>", S_PETIT)]]
    for segment, prix, base in DONNEES["marche"]:
        lignes.append([Paragraph(f"<b>{segment}</b>", S_PUCE), Paragraph(prix, S_PUCE),
                       Paragraph(base, S_PUCE)])
    e.append(KeepTogether([
        Paragraph("MARCHÉ ET POSITIONNEMENT", S_H2),
        tableau_simple(lignes, [55 * mm, 32 * mm, 87 * mm]),
        Spacer(1, 2.5 * mm),
        Paragraph("Pourquoi maintenant : " + " ".join(DONNEES["pourquoi"]), S_PETIT),
        Spacer(1, 1.5 * mm),
        Paragraph(f"Concurrence : {DONNEES['concurrence']}", S_PETIT),
    ]))

    # ---- Page 2 ----------------------------------------------------------
    e.append(NextPageTemplate("suite"))
    e.append(PageBreak())

    e.append(Paragraph("IMPACT ET ALIGNEMENT ODD", S_H2))
    lignes = [[Paragraph("<b>ODD</b>", S_PETIT), Paragraph("<b>Axe</b>", S_PETIT),
               Paragraph("<b>Contribution mesurable</b>", S_PETIT)]]
    for odd, axe, contribution in DONNEES["impact"]:
        lignes.append([Paragraph(f"<b>{odd}</b>", S_PUCE), Paragraph(axe, S_PUCE),
                       Paragraph(contribution, S_PUCE)])
    e.append(tableau_simple(lignes, [17 * mm, 44 * mm, 113 * mm]))
    e.append(Spacer(1, 2 * mm))
    e.append(Paragraph(
        "KPI de pilotage : collectes/semaine · tonnes de plastique · abonnés actifs · "
        "rétention ≥ 85 % · coût par collecte · délai de collecte < 48 h.", S_PETIT))
    e.append(Spacer(1, 4 * mm))

    e.append(Paragraph("MODÈLE ÉCONOMIQUE", S_H2))
    lignes = [[Paragraph("<b>Source de revenus</b>", S_PETIT), Paragraph("<b>Prix / hypothèse</b>", S_PETIT)]]
    for source, prix in DONNEES["revenus"]:
        lignes.append([Paragraph(f"<b>{source}</b>", S_PUCE), Paragraph(prix, S_PUCE)])
    e.append(tableau_simple(lignes, [64 * mm, 110 * mm]))
    e.append(Spacer(1, 4 * mm))

    lignes = [[Paragraph("<b>Prévisionnel (hypothèses)</b>", S_PETIT),
               Paragraph("<b>An 1</b>", S_PETIT), Paragraph("<b>An 2</b>", S_PETIT),
               Paragraph("<b>An 3</b>", S_PETIT)]]
    for libelle, a1, a2, a3 in DONNEES["previsionnel"]:
        lignes.append([Paragraph(libelle, S_PUCE), Paragraph(a1, S_PUCE),
                       Paragraph(a2, S_PUCE), Paragraph(a3, S_PUCE)])
    e.append(tableau_simple(lignes, [70 * mm, 34 * mm, 34 * mm, 36 * mm], aligne_droite=True))
    e.append(Spacer(1, 1.8 * mm))
    e.append(Paragraph(
        "Rentable dès l'An 1 · break-even mensuel dès M3 · résultat cumulé +164 000 $ fin An 3 · "
        "déficit de trésorerie maximal −3 000 $ en M2, couvert par le seed. Impôts non modélisés.", S_PETIT))
    e.append(Spacer(1, 4 * mm))

    gauche = [Paragraph("CE QUE SAFISHA DEMANDE À FIKIRI", S_H2)] + puces(DONNEES["demande"])
    gauche += [
        Spacer(1, 3 * mm),
        Paragraph(
            "Levier humain : LK TECH réunit en interne informatique, énergie solaire et construction — "
            "application, kits solaires des points de tri et local de tri sont réalisés sans prestataire "
            "critique. 40 à 60 emplois directs visés à 18 mois, avec intégration des ramasseurs informels.",
            S_PETIT),
    ]
    droite = [
        Paragraph("LEVÉE SEED", S_H2),
        Paragraph(f"<b>{DONNEES['seed'][0]}</b> — {DONNEES['seed'][1]}",
                  st("seed", 9.5, PROFOND, interligne=1.3, apres=4)),
    ]
    for libelle, part in DONNEES["allocation"]:
        droite.append(Paragraph(f"{libelle} — <b>{part} %</b>", S_PETIT))
    table_dem = Table([[gauche, droite]], colWidths=[100 * mm, 74 * mm])
    table_dem.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 6),
        ("LEFTPADDING", (1, 0), (1, 0), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("LINEBEFORE", (1, 0), (1, 0), 0.6, TRAIT),
    ]))
    e.append(table_dem)
    e.append(Spacer(1, 3 * mm))
    e.append(Paragraph(f"<b>Échéancier 18 mois</b> — {DONNEES['jalons']}", S_PETIT))

    # Bandeau de clôture
    e.append(bandeau_cloture(largeur_utile))

    # ---- Page 3 : références terrain ------------------------------------
    e.append(PageBreak())

    e.append(Paragraph("RÉFÉRENCES TERRAIN ET CAPACITÉ D'EXÉCUTION", S_H2))
    e.append(Spacer(1, 2 * mm))
    e.append(Paragraph(
        "SAFISHA n'est pas un projet sur papier : l'équipe travaille déjà à Goma, sur des sites réels, "
        "avec des équipes, des engins et des volontaires. Ces références documentent la capacité à "
        "exécuter un pilote de collecte et de tri.", S_CORPS))
    e.append(Spacer(1, 4 * mm))
    e.extend(bloc_photos(largeur_utile))
    e.append(Spacer(1, 6 * mm))

    gauche = [Paragraph("CE QUE CES RÉFÉRENCES DÉMONTRENT", S_H2)] + puces(DONNEES["capacite"])
    gauche += [
        Spacer(1, 3 * mm),
        Paragraph(
            "Le projet s'appuie sur une entreprise qui construit elle-même ses outils : application, "
            "back-office et cybersécurité ; kits solaires des points de collecte et du tri ; local de tri, "
            "bacs et infrastructures. Aucun prestataire critique sur les trois briques du modèle.", S_PETIT),
    ]

    lignes_equipe = []
    for nom, role in DONNEES["equipe"]:
        lignes_equipe.append([Paragraph(f"<b>{nom}</b>", S_PUCE), Paragraph(role, S_PUCE)])
    droite = [
        Paragraph("ÉQUIPE ET GOUVERNANCE", S_H2),
        tableau_simple(lignes_equipe, [34 * mm, 36 * mm], entete_sable=False),
        Spacer(1, 3 * mm),
        Paragraph(
            "À compléter avant envoi : CV courts, statut juridique de LK TECH (RCCM, ID Nat., NIF), "
            "dépôt de marque INAPI, lettres d'intention des partenaires pilotes. Les comités FIKIRI et "
            "les bailleurs évaluent systématiquement la capacité de l'équipe.", S_PETIT),
    ]

    table_bas = Table([[gauche, droite]], colWidths=[100 * mm, 74 * mm])
    table_bas.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 6),
        ("LEFTPADDING", (1, 0), (1, 0), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("LINEBEFORE", (1, 0), (1, 0), 0.6, TRAIT),
    ]))
    e.append(table_bas)
    e.append(Spacer(1, 5 * mm))

    lignes = [[Paragraph("<b>Risque</b>", S_PETIT), Paragraph("<b>Réponse prévue</b>", S_PETIT)]]
    for risque, reponse in DONNEES["risques"]:
        lignes.append([Paragraph(f"<b>{risque}</b>", S_PUCE), Paragraph(reponse, S_PUCE)])
    e.append(KeepTogether([
        Paragraph("RISQUES ET MITIGATION", S_H2),
        tableau_simple(lignes, [58 * mm, 116 * mm]),
    ]))

    doc.build(e)
    return SORTIE


if __name__ == "__main__":
    chemin = construire()
    print(f"Fiche générée : {chemin}")
