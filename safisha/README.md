# SAFISHA × FIKIRI — soumettre la solution sur la plateforme

Ce dossier sert à **faire cartographier et présenter SAFISHA** (collecte de déchets à la demande,
LK TECH, Goma) sur la plateforme d'innovation **FIKIRI** portée par le laboratoire d'accélération
du **PNUD-RDC**.

| Fichier | Usage |
| --- | --- |
| [`SAFISHA_Dossier_Fikiri.md`](SAFISHA_Dossier_Fikiri.md) | Dossier complet : tous les champs du formulaire prêts à copier-coller, pitch 60 s, réponses au comité, e-mails types, check-list |
| [`SAFISHA_Fiche_Solution.pdf`](SAFISHA_Fiche_Solution.pdf) | Fiche solution 3 pages, à joindre à la soumission (accroche & solution / impact & économie / références terrain) |
| `images/terrain_volontaires.jpg` | Photo de terrain — mobilisation des volontaires (Goma) |
| `images/chantier_rn2.jpg` | Photo de terrain — chantier de modernisation et asphaltage de la RN2 (116 km) |
| `images/safisha_card.png` | Illustration de secours, au format paysage (carte + tricycle), sans photo réelle |
| [`scripts/build_fiche.py`](scripts/build_fiche.py) | Générateur de la fiche PDF (`python3 scripts/build_fiche.py`) |
| [`scripts/build_plan_budgetaire.py`](scripts/build_plan_budgetaire.py) | Plan budgétaire : classeur Excel 36 mois (7 feuilles, formules) + synthèse PDF, calé sur les totaux du pitch (`python3 scripts/build_plan_budgetaire.py`) |
| [`scripts/md2pdf.py`](scripts/md2pdf.py) | Convertisseur Markdown → PDF maison (aucune dépendance hors reportlab) : titres, listes, cases à cocher, citations, tableaux, blocs de code, pied de page (`python3 scripts/md2pdf.py entree.md sortie.pdf`) |
| [`envoi/`](envoi/00_LIRE_AVANT_ENVOI.pdf) | **Dossier prêt à envoyer, tout en PDF** : `01_Dossier_de_soumission_SAFISHA.pdf` (9 pages : couverture, sommaire, fiche, identification, sources, CV), pitch, CV, fiche d'identification, note sources, scan RCCM, carte d'électeur (pièce d'identité optionnelle), dossier complet 9 pages, 4 lettres d'intention, mail + check-list, plan budgétaire (xlsx + PDF), démarches administratives, et deux archives : `SAFISHA_FIKIRI_dossier_a_envoyer.zip` (sans pièce d'identité, version recommandée) et `SAFISHA_FIKIRI_dossier_AVEC_piece_identite.zip` (avec la carte d'électeur, à n'envoyer que sur demande) |
| [`soumission/`](soumission/README.md) | **Paquet de soumission** : ordre des pièces, mail d'envoi (3 versions), fiche d'identification de l'établissement (RCCM, NIF + scan), 4 modèles de lettres d'intention, note sur les sources des chiffres |
| [`cv/`](cv/README.md) | **CV joints au dossier** : Fabrice Nzarubara Habimana (directeur technique & exploitant de l'établissement LINKSMARTECH) et Esther Bwira Hangi (financière) — 1 page chacun, PDF + Markdown, établis à partir de leurs CV réels |

---

## 1. Comprendre l'écosystème FIKIRI (trois entrées distinctes)

| Entrée | Ce que c'est | Lien |
| --- | --- | --- |
| **fikiri.co** | Plateforme nationale de **cartographie des solutions innovantes** répondant aux ODD. On y dépose une solution ; elle est analysée (impact, faisabilité, pertinence) puis classifiée. Phase 1 *Cartographie* → 2 *Expérimentation* → 3 *Exploration*. | https://fikiri.co → « Proposer une solution » |
| **Festival de l'Innovation FIKIRI (FIF)** | Événement annuel : marché des **solutions**, des **talents**, des **compétences**. Édition 2026 : **21–23 décembre 2026**, Maison de l'entrepreneuriat de l'ANADEC, Kinshasa. | https://festival.fikiri.co |
| **FIKIRI Club RDC** | Réseau professionnel des jeunes (messagerie, opportunités, événements). | https://club.fikiri.org |

Le projet est **initié par le laboratoire d'accélération du PNUD-RDC** et mis en œuvre avec le
**Centre d'innovation de Lubumbashi (Cinolu)**, avec des ambassadeurs régionaux :
**Ingenious City** (pôle Ouest, Kinshasa) et **Hub Un Jour Nouveau** (pôle Est, **Goma**) —
c'est ce dernier qui compte pour SAFISHA.

---

## 2. Où déposer SAFISHA, concrètement

### A. En priorité — fikiri.co (ouvert en continu)

1. Ouvrir https://fikiri.co et cliquer sur **« Proposer une solution »**.
2. Créer le compte (connexion par e-mail).
3. Recopier les champs depuis `SAFISHA_Dossier_Fikiri.md` § 1, coller la présentation (§ 2)
   et le défi (§ 3), téléverser le visuel, joindre `SAFISHA_Fiche_Solution.pdf`.
4. Noter la date d'envoi et le contact ; relancer poliment après 3 semaines si pas d'accusé.

C'est la voie la plus durable : la cartographie alimente la base utilisée par les décideurs,
les incubateurs et les bailleurs, et conditionne l'entrée dans les phases *Expérimentation*
puis *Exploration*.

### B. Si un appel à solutions est ouvert — festival.fikiri.co

- Page d'inscription innovateur : https://festival.fikiri.co/rejoindre/innovateur
  (un seul compte par e-mail, connexion **sans mot de passe** par code).
- Pour l'édition 2026, la **clôture des candidatures « solutions innovantes » était fixée au
  15 novembre 2026** et la génération du **badge participant au 30 novembre 2026** : à vérifier
  sur le site avant de saisir, et à considérer comme la cible pour l'édition suivante.
- Le FIF reste un lieu de **rencontres B2B, investisseurs et recruteurs** : si un déplacement
  à Kinshasa n'est pas possible, demander explicitement une **mise en relation à distance**
  (le dossier § 12 fournit le message type).

### C. En parallèle — le pôle Est (Goma)

Contacter **Hub Un Jour Nouveau** (ambassadeur régional FIKIRI pour l'Est) et **Cinolu**.
Un pilote à Goma intéresse directement le pôle Est : c'est le meilleur point d'entrée local.

### D. Autres portes utiles (même écosystème)

- **Volontariat en ligne VNU / PNUD** : des appels paraissent régulièrement (campagne FIF,
  vulgarisation du Code du Numérique, contribution à l'écosystème numérique FIKIRI pour des
  profils développeurs). Dépôt via https://app.unv.org — vérifier la date de clôture de chaque avis.
- **Stages PNUD « Digital, IA & Innovation Hub »** : appels annuels, dates variables.

---

## 3. Calendrier réaliste

| Quand | Action |
| --- | --- |
| Cette semaine | Déposer la fiche sur fikiri.co + envoyer le message au pôle Est (Goma) |
| Semaine suivante | Compléter : sources des chiffres, équipe, statut juridique, lettres d'intention |
| Janvier | Relance + demande de rendez-vous ; viser un pilote 3 quartiers / 6 mois |
| T2 | Candidater à l'appel à solutions du FIF suivant avec le pilote documenté |
| Continu | Boucler le seed 150 000 USD / 18 mois (FIKIRI = crédibilité, pas financement direct) |

**Point clé :** FIKIRI **ne finance pas** directement un projet — il **cartographie, expérimente
et connecte**. La demande à formuler est donc : *un pilote accompagné + des mises en relation*,
le financement venant des bailleurs et investisseurs présentés par l'écosystème.

---

## 4. Règles de sécurité

- **Jamais de frais** : ni le PNUD, ni les VNU, ni FIKIRI ne facturent une candidature, un
  dossier, une formation ou un entretien. Une demande de paiement = arnaque.
- **Domaines officiels uniquement** : `fikiri.co`, `festival.fikiri.co`, `club.fikiri.org`,
  `undp.org`, `app.unv.org`.
- **Pas de pièces d'identité ni de coordonnées bancaires** dans un premier message.

---

## 5. Régénérer la fiche PDF

```bash
cd safisha
python3 -m pip install reportlab     # une seule fois
python3 scripts/build_fiche.py       # → SAFISHA_Fiche_Solution.pdf
```

Le script lit tout dans son dictionnaire `DONNEES` (chiffres, photos et légendes, équipe, contacts) :
une mise à jour du pitch se fait à un seul endroit. La fiche fait 3 pages — la constante
`TOTAL_PAGES` en tête de script doit être ajustée si la structure change.

### Assembler le dossier final à envoyer

```bash
cd safisha
python3 scripts/build_dossier_envoi.py    # → envoi/ (PDF fusionné + pièces + zip)
```

Le script assemble la couverture, le sommaire paginé, la fiche, la fiche d'identification, la note
sur les sources et les deux CV en **un seul PDF de 9 pages**, copie le pitch et les pièces séparées,
écrit le mail prêt à copier-coller, convertit en PDF tous les documents restés en Markdown
(dossier complet, 4 lettres d'intention, mail + check-list, lisez-moi) via `scripts/md2pdf.py`,
puis compresse le tout dans `envoi/SAFISHA_FIKIRI_dossier_a_envoyer.zip`.

> **Rappel** : les chiffres proviennent du pitch SAFISHA de novembre 2026 et sont, dans le
> document d'origine, « à confirmer en due diligence ». La fiche PDF le mentionne en pied de page.
