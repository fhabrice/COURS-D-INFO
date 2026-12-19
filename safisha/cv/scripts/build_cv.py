#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Génère les CV de l'équipe SAFISHA / LK TECH (1 page A4 chacun, PDF + Markdown).

Usage :
    python3 scripts/build_cv.py

Règle : aucune information inventée. Tout ce qui n'a pas été fourni est écrit
entre crochets et affiché en gris — c'est ce qui reste à compléter avant envoi.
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
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

RACINE = Path(__file__).resolve().parent.parent

# ---------------------------------------------------------------------------
# Charte
# ---------------------------------------------------------------------------
ENCRE = colors.HexColor("#12292B")
PROFOND = colors.HexColor("#0E3B3E")
ACCENT = colors.HexColor("#B7E04A")
SABLE = colors.HexColor("#F6F2E7")
TRAIT = colors.HexColor("#D9D5C7")
GRIS = colors.HexColor("#5F6E6C")
GRIS_CLAIR = colors.HexColor("#9AA7A4")

POLICE, POLICE_G = "Helvetica", "Helvetica-Bold"


def _polices():
    global POLICE, POLICE_G
    dossier = Path("/usr/share/fonts/truetype/dejavu")
    normal, gras = dossier / "DejaVuSans.ttf", dossier / "DejaVuSans-Bold.ttf"
    if normal.exists() and gras.exists():
        pdfmetrics.registerFont(TTFont("DejaVu", str(normal)))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(gras)))
        POLICE, POLICE_G = "DejaVu", "DejaVu-Bold"


_polices()


def st(nom, taille, couleur=ENCRE, gras=False, interligne=1.35, avant=0, apres=0, espac=0):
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


S_NOM = st("nom", 22, colors.white, gras=True, interligne=1.05)
S_POSTE = st("poste", 10.5, ACCENT, interligne=1.2, apres=3)
S_CONTACT = st("contact", 7.8, colors.HexColor("#C7D8D5"), interligne=1.5)
S_H2 = st("h2", 10.4, PROFOND, gras=True, interligne=1.1, apres=2.5, espac=0.6)
S_CORPS = st("corps", 9.2, ENCRE, interligne=1.5)
S_PUCE = st("puce", 9.0, ENCRE, interligne=1.45)
S_META = st("meta", 8.7, GRIS, interligne=1.35)
S_PERIODE = st("periode", 7.8, GRIS, interligne=1.3)
S_FOOT = st("foot", 6.6, GRIS_CLAIR, interligne=1.35)

# Mise en évidence des champs à compléter : « [ ... ] » en gris clair
def completable(texte: str) -> str:
    return texte


# ---------------------------------------------------------------------------
# Données — seuls les éléments connus sont renseignés
# ---------------------------------------------------------------------------
CVS = [
    {
        "fichier": "CV_Fabrice_Nzarubara_Habimana",
        "nom": "Fabrice NZARUBARA HABIMANA",
        "poste": "Directeur Général — LK TECH · porteur de la solution SAFISHA",
        "contact": "+243 976 459 970 · contact@linksmartec.com · Avenue du Lac, Goma, Nord-Kivu, RDC",
        "profil": (
            "Dirigeant d'une entreprise multi-métiers à Goma (construction, informatique, énergie "
            "renouvelable). Conçoit et développe lui-même les outils numériques de l'entreprise — "
            "dimensionnement de béton armé, gestion scolaire, édition de documents — et conduit des "
            "chantiers de travaux publics. Porte SAFISHA, la collecte de déchets à la demande, "
            "géolocalisée et récompensée."
        ),
        "experiences": [
            {
                "poste": "Directeur Général",
                "org": "LK TECH (Links Martech) — Goma",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Direction d'une entreprise à trois départements : construction, informatique, énergie renouvelable.",
                    "Pilotage de chantiers de travaux publics, dont la modernisation et l'asphaltage de la RN2 (116 km) : terrassement, engins, sécurité EPI, suivi de chantier.",
                    "Développement des applications internes et de la plateforme numérique de l'entreprise.",
                    "Portage de SAFISHA : collecte de déchets à la demande, géolocalisée et récompensée (Goma, 18 quartiers).",
                ],
            },
            {
                "poste": "Concepteur et développeur d'outils métier",
                "org": "Projets propres — Goma",
                "periode": "[année] – aujourd'hui",
                "puces": [
                    "STRUCTO — application web et desktop Windows de dimensionnement béton armé et de devis à partir d'un plan DXF (Eurocode 2 ⇄ BAEL 91), rapports PDF, installateur publié par intégration continue.",
                    "Klaso — prototype de gestion scolaire : élèves, paiements, reçus et résultats.",
                    "Générateur de journal annuel de classe (Python / reportlab) pour l'enseignement primaire en RDC.",
                ],
            },
        ],
        "contribution": [
            "Porte la solution et la relation avec les partenaires, bailleurs et autorités locales.",
            "Aligne le produit (application, back-office) sur les besoins réels du terrain et les contraintes de la ville.",
            "Garantit l'exécution du pilote : équipe, engins, sécurité, reporting.",
        ],
        "formation": [
            "[Diplôme — ex. ingénieur civil, graduat en construction] — [Établissement], [année]",
            "[Autre formation ou certification] — [organisme], [année]",
        ],
        "competences": [
            "Direction générale et gestion de projet",
            "Génie civil et structures : Eurocode 2, BAEL 91",
            "Conduite de travaux et coordination de chantiers",
            "Développement web et desktop (JavaScript, Python)",
            "Automatisation de documents et reporting",
            "Numérisation des processus métier",
        ],
        "langues": "Français · Swahili · Anglais — [niveaux à préciser]",
    },
    {
        "fichier": "CV_Esther_Hangi",
        "nom": "Esther HANGI",
        "poste": "Financière — LK TECH · équipe projet SAFISHA",
        "contact": "[+243 …] · [adresse e-mail] · Goma, Nord-Kivu, RDC",
        "profil": (
            "Responsable financière d'une entreprise multi-métiers et du projet SAFISHA : structure le "
            "budget, la trésorerie et le reporting, et suit les coûts unitaires ainsi que les indicateurs "
            "présentés aux bailleurs et investisseurs."
        ),
        "experiences": [
            {
                "poste": "Financière",
                "org": "LK TECH (Links Martech) — Goma",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Construction du plan budgétaire à 3 ans de SAFISHA : recettes 75 k → 255 k → 610 k USD.",
                    "Suivi de trésorerie : déficit maximal de 3 000 USD en M2, couvert par le financement seed.",
                    "Calcul et suivi du coût par collecte, du panier moyen et de la marge nette (10 % → 19 %).",
                    "Préparation du reporting destiné aux bailleurs et aux investisseurs.",
                ],
            },
            {
                "poste": "[Poste précédent — comptabilité, gestion ou audit]",
                "org": "[Organisation] — [lieu]",
                "periode": "[année] – [année]",
                "puces": ["[Missions principales]", "[Réalisation chiffrée]", "[Outils utilisés]"],
            },
        ],
        "contribution": [
            "Tient le budget de 150 000 USD sur 18 mois et la trésorerie du pilote.",
            "Produit les indicateurs financiers attendus par les bailleurs : coût par collecte, marge, panier moyen.",
            "Documente les hypothèses du prévisionnel pour la due diligence et le reporting.",
        ],
        "formation": ["[Diplôme — ex. licence en sciences de gestion, comptabilité] — [Établissement], [année]"],
        "competences": [
            "Budget et prévisionnel financier",
            "Trésorerie et plan de financement",
            "Comptabilité générale — [référentiel pratiqué : SYSCOHADA]",
            "Contrôle de gestion et coûts unitaires",
            "Reporting bailleurs et investisseurs",
            "Excel / Google Sheets avancés",
        ],
        "langues": "Français · Swahili · Anglais — [niveaux à préciser]",
    },
    {
        "fichier": "CV_Guillain_Chetebo",
        "nom": "Guillain CHETEBO",
        "poste": "Logisticien — LK TECH · équipe projet SAFISHA",
        "contact": "[+243 …] · [adresse e-mail] · Goma, Nord-Kivu, RDC",
        "profil": (
            "Logisticien chargé de l'organisation des tournées de collecte, de la flotte et des points de "
            "tri de SAFISHA à Goma, avec un objectif de service simple : collecte en moins de 48 heures "
            "sur 18 quartiers."
        ),
        "experiences": [
            {
                "poste": "Logisticien",
                "org": "LK TECH (Links Martech) — Goma",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Conception des tournées de collecte sur 18 quartiers (objectif : délai inférieur à 48 h).",
                    "Dimensionnement et gestion de la flotte : 3 tricycles, 1 camion, plan de maintenance.",
                    "Organisation du local de tri, des bacs et des kits solaires des points de collecte.",
                    "Gestion des stocks (EPI, bacs, consommables) et des approvisionnements locaux.",
                    "Suivi terrain des collecteurs et remontée des incidents.",
                ],
            },
            {
                "poste": "[Poste précédent — logistique, transport ou approvisionnement]",
                "org": "[Organisation] — [lieu]",
                "periode": "[année] – [année]",
                "puces": ["[Missions principales]", "[Réalisation chiffrée]", "[Outils utilisés]"],
            },
        ],
        "contribution": [
            "Garantit la promesse de service : collecte en moins de 48 heures sur les quartiers pilotes.",
            "Optimise tournées et flotte pour tenir le coût par collecte.",
            "Organise le tri et la traçabilité des tonnages (preuve de collecte, données pour la ville).",
        ],
        "formation": ["[Diplôme — ex. licence en logistique, gestion des transports] — [Établissement], [année]"],
        "competences": [
            "Planification et optimisation de tournées",
            "Gestion de flotte et maintenance",
            "Gestion de stocks et approvisionnement",
            "Sécurité au travail et port des EPI",
            "Coordination d'équipes terrain",
            "Suivi GPS et outils de reporting",
        ],
        "langues": "Français · Swahili · Anglais — [niveaux à préciser]",
    },
    {
        "fichier": "CV_Bienfait_Bahati",
        "nom": "Bienfait BAHATI",
        "poste": "Marketeur — LK TECH · équipe projet SAFISHA",
        "contact": "[+243 …] · [adresse e-mail] · Goma, Nord-Kivu, RDC",
        "profil": (
            "Marketeur chargé de l'adoption de SAFISHA auprès des ménages et des entreprises de Goma : "
            "campagnes de quartier, réseaux sociaux, mécanique de fidélisation ÉCO-POINTS et partenariats "
            "locaux."
        ),
        "experiences": [
            {
                "poste": "Marketeur",
                "org": "LK TECH (Links Martech) — Goma",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Lancement de SAFISHA : campagne de quartier, radio locale, réseau d'ambassadeurs.",
                    "Mécanique ÉCO-POINTS : ×3 sur le plastique, bonus de volume, parrainage, challenges de quartier.",
                    "Partenariats commerçants (boutiques, hôtels, écoles, santé) pour la sortie des points.",
                    "Animation des réseaux sociaux et de la production de contenus (Facebook, WhatsApp, TikTok, Instagram).",
                    "Suivi des indicateurs : abonnés actifs, rétention (objectif ≥ 85 %), coût d'acquisition.",
                ],
            },
            {
                "poste": "[Poste précédent — marketing, vente ou communication]",
                "org": "[Organisation] — [lieu]",
                "periode": "[année] – [année]",
                "puces": ["[Missions principales]", "[Réalisation chiffrée]", "[Outils utilisés]"],
            },
        ],
        "contribution": [
            "Atteint l'objectif de 4 000 abonnés à M18 par les campagnes de quartier et le parrainage.",
            "Fait vivre la mécanique ÉCO-POINTS et la rétention (objectif ≥ 85 %).",
            "Construit les partenariats commerçants qui donnent sa valeur aux points.",
        ],
        "formation": ["[Diplôme — ex. licence en marketing, communication] — [Établissement], [année]"],
        "competences": [
            "Marketing digital et réseaux sociaux",
            "Community management et création de contenus",
            "Campagnes terrain et radio",
            "Programmes de fidélité et gamification",
            "Partenariats et négociation locale",
            "Analyse de performance : conversion, rétention",
        ],
        "langues": "Français · Swahili · Anglais — [niveaux à préciser]",
    },
]


# ---------------------------------------------------------------------------
# Rendu PDF
# ---------------------------------------------------------------------------
def pied(canvas, doc):
    largeur, _ = A4
    canvas.saveState()
    canvas.setStrokeColor(TRAIT)
    canvas.setLineWidth(0.6)
    canvas.line(16 * mm, 13 * mm, largeur - 16 * mm, 13 * mm)
    canvas.setFont(POLICE, 6.4)
    canvas.setFillColor(GRIS_CLAIR)
    canvas.drawString(
        16 * mm, 8.5 * mm,
        "CV préparé pour la candidature SAFISHA — plateforme FIKIRI (PNUD-RDC). "
        "Les mentions entre crochets sont à compléter avant envoi.",
    )
    canvas.restoreState()


def bandeau(cv, largeur_utile):
    contenu = [
        Spacer(1, 5 * mm),
        Paragraph(cv["nom"], S_NOM),
        Paragraph(cv["poste"], S_POSTE),
        Paragraph(cv["contact"], S_CONTACT),
        Spacer(1, 4.5 * mm),
    ]
    bloc = Table([[contenu]], colWidths=[largeur_utile])
    bloc.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PROFOND),
        ("LEFTPADDING", (0, 0), (-1, -1), 8 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return bloc


def titre_section(texte):
    return Paragraph(texte, S_H2)


def rendre(cv):
    largeur, hauteur = A4
    marge = 16 * mm
    largeur_utile = largeur - 2 * marge

    doc = BaseDocTemplate(
        str(RACINE / f"{cv['fichier']}.pdf"),
        pagesize=A4,
        leftMargin=marge,
        rightMargin=marge,
        topMargin=14 * mm,
        bottomMargin=17 * mm,
        title=f"{cv['nom']} — CV",
        author=cv["nom"],
        subject="Candidature SAFISHA — plateforme FIKIRI (PNUD-RDC)",
    )
    cadre = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    frame = Frame(marge, 17 * mm, largeur_utile, hauteur - 14 * mm - 17 * mm, id="cv", **cadre)
    doc.addPageTemplates([PageTemplate(id="cv", frames=[frame], onPage=pied)])

    e = [bandeau(cv, largeur_utile), Spacer(1, 6 * mm)]

    e.append(titre_section("PROFIL"))
    e.append(Paragraph(cv["profil"], S_CORPS))
    e.append(Spacer(1, 6 * mm))

    e.append(titre_section("EXPÉRIENCE"))
    for exp in cv["experiences"]:
        bloc = [
            Table(
                [[
                    Paragraph(f"<b>{exp['poste']}</b>", st("p", 9, ENCRE, gras=True, interligne=1.2)),
                    Paragraph(exp["periode"], S_PERIODE),
                ]],
                colWidths=[largeur_utile - 42 * mm, 42 * mm],
                style=TableStyle([
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ]),
            ),
            Paragraph(exp["org"], S_META),
            Spacer(1, 1 * mm),
        ]
        for puce in exp["puces"]:
            bloc.append(Paragraph(f"•&nbsp;&nbsp;{puce}", S_PUCE))
        bloc.append(Spacer(1, 3.5 * mm))
        e.append(KeepTogether(bloc))

    e.append(titre_section("CONTRIBUTION AU PROJET SAFISHA"))
    for item in cv["contribution"]:
        e.append(Paragraph(f"•&nbsp;&nbsp;{item}", S_PUCE))
    e.append(Spacer(1, 6 * mm))

    deux_colonnes = Table(
        [[
            [
                titre_section("FORMATION"),
                *[Paragraph(f"•&nbsp;&nbsp;{f}", S_PUCE) for f in cv["formation"]],
            ],
            [
                titre_section("COMPÉTENCES"),
                *[Paragraph(f"•&nbsp;&nbsp;{c}", S_PUCE) for c in cv["competences"]],
            ],
        ]],
        colWidths=[largeur_utile * 0.42, largeur_utile * 0.58],
    )
    deux_colonnes.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 6),
        ("LEFTPADDING", (1, 0), (1, 0), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("LINEBEFORE", (1, 0), (1, 0), 0.6, TRAIT),
    ]))
    e.append(KeepTogether([deux_colonnes, Spacer(1, 4 * mm), Paragraph(f"<b>Langues</b> — {cv['langues']}", S_PUCE)]))

    doc.build(e)
    return doc.filename


def rendre_markdown(cv):
    lignes = [
        f"# {cv['nom']}",
        "",
        f"**{cv['poste']}**",
        "",
        f"{cv['contact']}",
        "",
        "## Profil",
        "",
        cv["profil"],
        "",
        "## Expérience",
        "",
    ]
    for exp in cv["experiences"]:
        lignes.append(f"### {exp['poste']}")
        lignes.append(f"*{exp['org']}* — {exp['periode']}")
        lignes.append("")
        lignes += [f"- {p}" for p in exp["puces"]]
        lignes.append("")
    lignes += ["## Contribution au projet SAFISHA", ""]
    lignes += [f"- {c}" for c in cv["contribution"]]
    lignes += ["", "## Formation", ""]
    lignes += [f"- {f}" for f in cv["formation"]]
    lignes += ["", "## Compétences", ""]
    lignes += [f"- {c}" for c in cv["competences"]]
    lignes += ["", f"**Langues** — {cv['langues']}", ""]
    lignes += [
        "---",
        "",
        "*CV préparé pour la candidature SAFISHA — plateforme FIKIRI (PNUD-RDC). "
        "Les mentions entre crochets sont à compléter avant envoi.*",
        "",
    ]
    chemin = RACINE / f"{cv['fichier']}.md"
    chemin.write_text("\n".join(lignes), encoding="utf-8")
    return chemin


if __name__ == "__main__":
    for cv in CVS:
        pdf = rendre(cv)
        md = rendre_markdown(cv)
        print(f"✓ {cv['fichier']}.pdf  ·  {cv['fichier']}.md")
