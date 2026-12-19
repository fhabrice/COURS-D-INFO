#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Génère les CV de l'équipe SAFISHA / LK TECH (PDF + Markdown, même charte).

Usage :
    python3 scripts/build_cv.py

État des sources :
  • Fabrice NZARUBARA HABIMANA  → contenu réel, repris de son CV fourni
    (`sources/CV_Fabrice_source_Virunga_2026.pdf`), réorienté vers SAFISHA.
  • Esther BWIRA HANGI          → contenu réel, repris de son CV fourni
    (`sources/CV_Esther_source_2026.pdf`).
  • Guillain CHETEBO et Bienfait BAHATI → aucun CV fourni : squelette à compléter,
    les champs inconnus sont entre crochets.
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


def st(nom, taille, couleur=ENCRE, gras=False, interligne=1.35, apres=0, espac=0):
    return ParagraphStyle(
        nom,
        fontName=POLICE_G if gras else POLICE,
        fontSize=taille,
        leading=taille * interligne,
        textColor=couleur,
        spaceAfter=apres,
        charSpace=espac,
    )


S_NOM = st("nom", 21, colors.white, gras=True, interligne=1.05)
S_POSTE = st("poste", 10.2, ACCENT, interligne=1.2, apres=3)
S_CONTACT = st("contact", 7.8, colors.HexColor("#C7D8D5"), interligne=1.5)
S_H2 = st("h2", 10.2, PROFOND, gras=True, interligne=1.1, apres=2.5, espac=0.6)
S_CORPS = st("corps", 8.8, ENCRE, interligne=1.42)
S_PUCE = st("puce", 8.6, ENCRE, interligne=1.36)
S_META = st("meta", 8.4, GRIS, interligne=1.35)
S_PERIODE = st("periode", 7.6, GRIS, interligne=1.3)

# ---------------------------------------------------------------------------
# Données
# ---------------------------------------------------------------------------
CVS = [
    {
        "fichier": "CV_Fabrice_Nzarubara_Habimana",
        "nom": "Fabrice NZARUBARA HABIMANA",
        "poste": "Directeur Général — LK TECH · porteur de la solution SAFISHA",
        "contact": (
            "Goma, Nord-Kivu, RDC · +243 976 459 970 · fabricenzarubara@gmail.com · www.linkstechhub.com"
        ),
        "profil": (
            "Ingénieur support IT et développeur full stack — 8 ans d'expérience en systèmes, réseaux et "
            "développement, dont trois ans en contexte humanitaire au Kenya. Directeur général de LK TECH à "
            "Goma, formateur full stack. Master en hydraulique et environnement ; licence en informatique et "
            "génie civil."
        ),
        "experiences": [
            {
                "poste": "Directeur Général",
                "org": "LK TECH (Linksmartech) — Goma, RDC",
                "periode": "depuis 2024",
                "puces": [
                    "Direction d'une entreprise à trois départements : construction, informatique, énergie renouvelable.",
                    "Direction technique de bout en bout : applications, bases de données, serveurs Linux, cloud, sécurité.",
                    "Supervision des déploiements, revues de code et résolution d'incidents.",
                    "Pilotage de chantiers de travaux publics, dont la modernisation et l'asphaltage de la RN2 (116 km).",
                ],
            },
            {
                "poste": "Lead Formateur Full Stack & Software Engineering",
                "org": "Un Jour Nouveau — Goma, RDC",
                "periode": "depuis 2023",
                "puces": [
                    "Formation d'apprenants en développement logiciel, bases de données et collecte mobile.",
                    "Encadrement de projets en Agile (Scrum / Kanban) et mentorat technique.",
                ],
            },
            {
                "poste": "Développeur Full Stack & Database Engineer",
                "org": "Ets Grecom-RDC — Goma, RDC",
                "periode": "2021 – 2023",
                "puces": [
                    "Développement d'outils de gestion et de reporting automatisés (suivi logistique et opérationnel).",
                    "Modélisation et optimisation des bases de données, tableaux de bord d'aide à la décision.",
                ],
            },
            {
                "poste": "Software Engineer Full Stack PHP",
                "org": "TechPlus SARL — Goma, RDC",
                "periode": "2020 – 2021",
                "puces": [
                    "Applications web sur mesure (PHP / MVC), migrations de bases de données, support technique.",
                ],
            },
            {
                "poste": "IT Systems & Software Support Engineer",
                "org": "Conseil danois pour les réfugiés (DRC) — Kenya",
                "periode": "2015 – 2018",
                "puces": [
                    "Support helpdesk et escalade des incidents de niveau 2 et 3 en contexte humanitaire.",
                    "Administration Linux, serveurs, sauvegardes, Active Directory et firewall.",
                    "Réseaux : TCP/IP, Wi-Fi, routeurs, switches, VSAT, liaisons point à point.",
                    "Formation des utilisateurs à la cybersécurité et à la protection des données.",
                ],
            },
        ],
        "contribution": [
            "Porte la solution et la relation avec les partenaires, bailleurs et autorités locales.",
            "Conçoit l'application et le back-office de SAFISHA : aucun prestataire critique sur le numérique.",
            "Garantit l'exécution du pilote : équipe, engins, sécurité, reporting.",
        ],
        "formation": [
            "Master en hydraulique et environnement — UNITECH, 2023",
            "Licence en informatique et génie civil — IAT, Kenya, 2017",
            "Certificats : ICDL · WASH (INPP) · Logistique & IT (INPP)",
        ],
        "competences": [
            "Support IT, helpdesk et gestion de parc",
            "Systèmes : Windows, macOS, Microsoft 365, Linux, AD, firewall",
            "Réseaux et télécoms : TCP/IP, Wi-Fi, VSAT, PTP, VoIP",
            "Développement : PHP / Symfony, JavaScript, HTML/CSS, API REST",
            "Données : MySQL, PostgreSQL, SIG, KoBo / ODK",
            "Méthodes : Git, Agile (Scrum / Kanban), CI/CD",
        ],
        "langues": "Français : courant professionnel · Anglais : expérience de travail au Kenya · Swahili : [niveau à préciser]",
        "references": [
            "Rosemary Wanjiku — Superviseur, DRC Kenya · +254 721 357 002",
            "Patrick Abedi — CEO, AlphaGroup SARL, RDC · +243 993 328 512",
        ],
    },
    {
        "fichier": "CV_Esther_Hangi",
        "nom": "Esther BWIRA HANGI",
        "poste": "Financière — LK TECH · équipe projet SAFISHA",
        "contact": (
            "Q. Kyeshero, Av. Rivuzimwami, Goma, Nord-Kivu · +243 998 948 819 · bwirahangihb@gmail.com"
        ),
        "profil": (
            "Licenciée en comptabilité (Institut supérieur de commerce), passée par la caisse et les "
            "opérations financières : station-service, stage professionnel à la Caisse d'épargne du Congo "
            "(CADECO). Responsable financière de LK TECH et du projet SAFISHA : budget, trésorerie, coûts "
            "unitaires et reporting aux bailleurs."
        ),
        "experiences": [
            {
                "poste": "Financière",
                "org": "LK TECH (Linksmartech) — Goma, RDC",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Construction du plan budgétaire à 3 ans de SAFISHA : recettes 75 k → 255 k → 610 k USD.",
                    "Suivi de trésorerie : déficit maximal de 3 000 USD en M2, couvert par le financement seed.",
                    "Calcul et suivi du coût par collecte, du panier moyen et de la marge nette (10 % → 19 %).",
                    "Préparation du reporting destiné aux bailleurs et aux investisseurs.",
                ],
            },
            {
                "poste": "Stagiaire professionnelle",
                "org": "Caisse d'épargne du Congo (CADECO), Nord-Kivu",
                "periode": "2024",
                "puces": [
                    "Stage au service financier : [missions et service exacts à préciser].",
                    "Référence professionnelle : M. Kisimba Nduutse Jérémie, comptable à la CADECO Nord-Kivu.",
                ],
            },
            {
                "poste": "Stagiaire caissière",
                "org": "Station-service KASHABANA MWANASAFI Jean (KMJ) — Goma",
                "periode": "2020 – 2023",
                "puces": [
                    "Tenue de la caisse et encaissements au quotidien.",
                    "Contrôle des pièces et rapprochements de caisse — [volumes et outils à préciser].",
                ],
            },
            {
                "poste": "Stagiaire",
                "org": "Office de gestion du fret multimodal (OGEFREM)",
                "periode": "2018",
                "puces": ["Stage découverte : [service et missions à préciser]."],
            },
        ],
        "contribution": [
            "Tient le budget de 150 000 USD sur 18 mois et la trésorerie du pilote.",
            "Produit les indicateurs financiers attendus par les bailleurs : coût par collecte, marge, panier moyen.",
            "Sécurise les encaissements mobile money et les rapprochements de caisse — acquis en station-service et en banque.",
        ],
        "formation": [
            "Licence en comptabilité — Institut supérieur de commerce (ISC), 2021",
            "Grade en comptabilité — Institut supérieur de commerce (ISC), 2019",
            "Diplôme d'État, section commerciale et administrative — 2016",
            "Formation en informatique : Windows, Word, Excel, initiation à internet — 2020",
        ],
        "competences": [
            "Comptabilité générale et contrôle des pièces",
            "Caisse, encaissements et rapprochements",
            "Budget, prévisionnel et trésorerie",
            "Coût unitaire et contrôle de gestion",
            "Reporting bailleurs (tableaux de suivi, justification des dépenses)",
            "Excel / Word — bon niveau d'usage",
        ],
        "langues": "Français : parfaitement · Swahili : parfaitement · Anglais : moyennement",
        "references": [
            "M. Gilbert Kambale — Superviseur du secrétariat, Public TUKO TU Service · +243 895 040 620",
            "Mme Salima Uwzaye — Gérante, station KMJ, Goma · +243 977 298 865",
            "M. Kisimba Nduutse Jérémie — Comptable, CADECO Nord-Kivu · +243 991 613 191",
        ],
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
                "org": "LK TECH (Linksmartech) — Goma",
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
        "formation": [
            "[Diplôme — ex. licence en logistique, gestion des transports] — [Établissement], [année]"
        ],
        "competences": [
            "Planification et optimisation de tournées",
            "Gestion de flotte et maintenance",
            "Gestion de stocks et approvisionnement",
            "Sécurité au travail et port des EPI",
            "Coordination d'équipes terrain",
            "Suivi GPS et outils de reporting",
        ],
        "langues": "Français · Swahili · Anglais — [niveaux à préciser]",
        "references": ["[Références professionnelles à ajouter : nom, fonction, téléphone]"],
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
                "org": "LK TECH (Linksmartech) — Goma",
                "periode": "[mois année] – aujourd'hui",
                "puces": [
                    "Lancement de SAFISHA : campagne de quartier, radio locale, réseau d'ambassadeurs.",
                    "Mécanique ÉCO-POINTS : ×3 sur le plastique, bonus de volume, parrainage, challenges de quartier.",
                    "Partenariats commerçants (boutiques, hôtels, écoles, santé) pour la sortie des points.",
                    "Animation des réseaux sociaux et production de contenus (Facebook, WhatsApp, TikTok, Instagram).",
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
        "references": ["[Références professionnelles à ajouter : nom, fonction, téléphone]"],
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
    canvas.setFont(POLICE, 6.3)
    canvas.setFillColor(GRIS_CLAIR)
    canvas.drawString(
        16 * mm, 8.5 * mm,
        "CV préparé pour la candidature SAFISHA — plateforme FIKIRI (PNUD-RDC).",
    )
    canvas.drawRightString(largeur - 16 * mm, 8.5 * mm, "LK TECH — Goma, Nord-Kivu, RDC")
    canvas.restoreState()


def bandeau(cv, largeur_utile):
    contenu = [
        Spacer(1, 4 * mm),
        Paragraph(cv["nom"], S_NOM),
        Paragraph(cv["poste"], S_POSTE),
        Paragraph(cv["contact"], S_CONTACT),
        Spacer(1, 4 * mm),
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


def ligne_poste(exp, largeur_utile):
    return Table(
        [[
            Paragraph(f"<b>{exp['poste']}</b>", st("p", 9.3, ENCRE, gras=True, interligne=1.2)),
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
    )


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

    e = [bandeau(cv, largeur_utile), Spacer(1, 5 * mm)]

    e.append(KeepTogether([Paragraph("PROFIL", S_H2), Paragraph(cv["profil"], S_CORPS)]))
    e.append(Spacer(1, 5 * mm))

    e.append(Paragraph("EXPÉRIENCE", S_H2))
    for exp in cv["experiences"]:
        bloc = [ligne_poste(exp, largeur_utile), Paragraph(exp["org"], S_META), Spacer(1, 1 * mm)]
        for puce in exp["puces"]:
            bloc.append(Paragraph(f"•&nbsp;&nbsp;{puce}", S_PUCE))
        bloc.append(Spacer(1, 2.4 * mm))
        e.append(KeepTogether(bloc))

    e.append(Paragraph("CONTRIBUTION AU PROJET SAFISHA", S_H2))
    e.append(KeepTogether([Paragraph(f"•&nbsp;&nbsp;{i}", S_PUCE) for i in cv["contribution"]]))
    e.append(Spacer(1, 3.5 * mm))

    deux_colonnes = Table(
        [[
            [Paragraph("FORMATION", S_H2), *[Paragraph(f"•&nbsp;&nbsp;{f}", S_PUCE) for f in cv["formation"]]],
            [Paragraph("COMPÉTENCES", S_H2), *[Paragraph(f"•&nbsp;&nbsp;{c}", S_PUCE) for c in cv["competences"]]],
        ]],
        colWidths=[largeur_utile * 0.44, largeur_utile * 0.56],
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
    e.append(deux_colonnes)
    e.append(Spacer(1, 3 * mm))
    e.append(KeepTogether([
        Paragraph(f"<b>Langues</b> — {cv['langues']}", S_PUCE),
        Spacer(1, 2.5 * mm),
        Paragraph("RÉFÉRENCES", S_H2),
        *[Paragraph(f"•&nbsp;&nbsp;{r}", S_PUCE) for r in cv["references"]],
    ]))

    doc.build(e)
    return doc.filename


def rendre_markdown(cv):
    lignes = [f"# {cv['nom']}", "", f"**{cv['poste']}**", "", cv["contact"], "", "## Profil", "", cv["profil"], "", "## Expérience", ""]
    for exp in cv["experiences"]:
        lignes += [f"### {exp['poste']}", f"*{exp['org']}* — {exp['periode']}", ""]
        lignes += [f"- {p}" for p in exp["puces"]]
        lignes.append("")
    lignes += ["## Contribution au projet SAFISHA", ""]
    lignes += [f"- {c}" for c in cv["contribution"]]
    lignes += ["", "## Formation", ""]
    lignes += [f"- {f}" for f in cv["formation"]]
    lignes += ["", "## Compétences", ""]
    lignes += [f"- {c}" for c in cv["competences"]]
    lignes += ["", f"**Langues** — {cv['langues']}", "", "## Références", ""]
    lignes += [f"- {r}" for r in cv["references"]]
    lignes += ["", "---", "", "*CV préparé pour la candidature SAFISHA — plateforme FIKIRI (PNUD-RDC).*", ""]
    chemin = RACINE / f"{cv['fichier']}.md"
    chemin.write_text("\n".join(lignes), encoding="utf-8")
    return chemin


if __name__ == "__main__":
    for cv in CVS:
        rendre(cv)
        rendre_markdown(cv)
        print(f"✓ {cv['fichier']}.pdf  ·  .md")
