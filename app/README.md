# STRUCTO — dimensionnement & devis à partir d'un plan

> Une alternative **simple** à Robot Structural Analysis pour la phase d'avant-projet :
> on part d'un plan, on renseigne quelques données, on obtient le **dimensionnement**
> (dalle, poutres, poteaux, semelles, ferraillages) et le **devis** estimatif.

Application web **100 % locale** (HTML/CSS/JavaScript, aucun build, aucun backend, aucune donnée envoyée sur un serveur).
Elle fonctionne hors connexion une fois les fichiers ouverts.
Interface **bilingue français / anglais** : bascule 🇬🇧/🇫🇷 en un clic (dictionnaire exact + motifs regex, zéro dépendance).

---

## 🚀 Démarrer

```bash
cd app
python3 -m http.server 4173 --bind 0.0.0.0      # ou : npm run dev
```

Ouvrir `http://localhost:4173`. L'application démarre sur un **projet vierge** :
déposez votre plan (`.dxf` ou image), ou chargez le plan d'exemple (bouton « ↩ Plan d'exemple »).

> Il faut passer par un petit serveur HTTP (et non ouvrir `index.html` en `file://`)
> pour que le navigateur puisse lire le fichier DXF avec `fetch`.

---

## 🖥️ Application desktop Windows (installateur)

L'application existe aussi en **application installable sur PC** (Electron + NSIS),
qui embarque le serveur local et s'ouvre dans sa propre fenêtre :

```powershell
# Sur un PC Windows (ou via la CI) :
cd app
npm install
npm run dist:win      # → dist\Structo-Setup-1.0.0.exe  (installateur NSIS)
npm run desktop       # ou : lancer l'app sans builder (développement)
```

**Sans rien installer, avec GitHub Actions** : le workflow
`.github/workflows/desktop-windows.yml` construit le même `.exe` sur un runner
Windows (`Actions` → « Application Windows (Setup) » → `Run workflow`) :

- le fichier apparaît en **artifact** (`structo-setup-windows`) sur le run, **et**
- avec l'option *Publier sur la page Releases* (activée par défaut), il est attaché
  à un **release `vX.Y.Z`** téléchargeable depuis la page *Releases* du dépôt.

L'installateur crée le raccourci bureau, le menu Démarrer et la désinstallation
standard de Windows. Ressources : `build/icon.ico`, `build/licence.txt`
(générés par `npm run icone`).

**Téléchargement direct (v1.0.0)** :
<https://github.com/fhabrice/COURS-D-INFO/releases/tag/v1.0.0> → `Structo-Setup-1.0.0.exe`

## 📐 Le plan d'exemple (Salamaua)

Les fichiers du « plan réalisé » proviennent de votre Google Drive et sont fournis dans `assets/` :

| Fichier | Rôle |
| --- | --- |
| `assets/plan_salamaua.dxf` | plan Archicad 27 — **source de la géométrie** (lu et analysé par l'application) |
| `assets/plan_salamaua.png` | planche architecturale RDC + R+1 (référence visuelle) |
| proposition PDF `LK-TECH_Proposal_…pdf` | 500 m², 2 niveaux, 25 chambres, honoraires en **USD** |

Ce que l'application extrait toute seule du DXF :

| Donnée lue | Valeur |
| --- | --- |
| Axes | 8 en X (1→8) × 4 en Y (A→D) |
| Travées | 7 × 3,60 m = 25,20 m |
| Portées | 4,20 / 1,50 / 4,20 m = 9,90 m (coursive centrale) |
| Surface | **249,5 m² / niveau**, 499 m² au total |
| Niveaux | 2 · altitudes +0,450 / +3,650 → hauteur d'étage 3,20 m |
| Poteaux | 32 de 250 × 250 mm par niveau |
| Pièces | 25 chambres identifiées par leurs étiquettes |

Résultats indicatifs obtenus avec les valeurs par défaut : dalle **15 cm**, poutres **20 × 30 cm**,
poteaux **25 × 25 cm**, semelles jusqu'à **1,20 × 1,20 × 0,35 m**, environ **111 m³ de béton**,
**10,4 t d'acier**, devis total ≈ **253 000 USD** (≈ 508 USD/m² SHON).

---

## 🧭 Utilisation en 4 écrans

1. **Plan & géométrie** — **le nom du projet est éditable directement dans l'en-tête**
   (et dans l'écran 01). Le DXF déposé est lu automatiquement : on peut en importer un autre `.dxf`,
   afficher le plan image d'origine, changer de niveau, modifier les travées/portées à la main
   (ajout/retrait de travées), le nombre de niveaux et la hauteur d'étage.
   La vue SVG affiche la grille, les poutres, les poteaux (survol = infobulle avec le dimensionnement)
   et les numéros de pièces. Le sélecteur propose aussi le **plan d'origine** et une
   **Vue 3D isométrique** : bâtiment complet (semelles, poteaux, poutres, dalles),
   **glisser pour pivoter** (azimut + élévation), bouton ↺ recentrer, infobulle par élément,
   plancher bas translucide pour garder les semelles visibles.
2. **Hypothèses & charges** — **choix de la norme (Eurocode 2 ⇄ BAEL 91)**, puis charges,
   matériaux, sol, coefficients. Tout est pré-rempli, tout est modifiable,
   tout se recalcule en direct. Un bandeau de **presets d'usage** (hôtel, habitation,
   bureau, classe, commerce, parking, combles, entrepôt — valeurs usuelles EC1) remplit
   la charge d'exploitation en un clic, et le tableau des **combinaisons** affiche
   ELU `1,35·G + 1,5·Q`, ELS caractéristique `G + Q` et quasi-permanent `G + 0,3·Q`
   avec les valeurs en kN/m² et leur usage. La carte **Vent & Séisme** choisit la
   zone de vent EC1 (22 → 28 m/s), l'accélération sismique `a_g` et la classe de
   sol EC8 — les résultats sont calculés à l'écran 03.
3. **Dimensionnement** — synthèse + tableaux détaillés par famille (poutres, poteaux, semelles)
   avec le **détail du calcul** dépliable pour chaque ligne, **diagrammes de moments M
   et tranchants T** par famille de portée (schéma isostatique équivalent, `R = qL/2`),
   la **réaction d'appui** (ELS) colonne par colonne pour chaque poteau, et les
   **charges horizontales** : vent EC1 (`q_p`, `H_v`, `M_v`) et séisme EC8
   (`T₁`, `S_d`, `V_Ed`) avec taux d'utilisation du poids et verdict.
   **Alternative poutres acier IPE** (EC3) : pour chaque famille, la **plus petite section
   IPE** (EN 10034, S355) résistant aux mêmes `M` et `V` — flexion classe 1
   (`W_pl ≈ 1,13 W_el`, `γ_M0 = 1`), cisaillement de l'âme (`V_Rd = h_v·t_w·f_y/√3`) et
   flèche ELS ≤ L/250 (`E = 210 GPa`) — avec taux, `M_Rd`/`V_Rd`, flèche et masse linéaire.
4. **Devis & rapport** — prix unitaires éditables directement dans le tableau, lots complémentaires
   activables, aléas / honoraires / TVA, quantitatifs, export **CSV**, **JSON** et **impression PDF**.
   **Exports détaillés des résultats** : **⬇ Excel (.xlsx)** — classeur **8 feuilles** (projet &
   hypothèses, dalle, poutres, poteaux, semelles, charges horizontales, quantités, devis) généré
   **sans dépendance** (`js/xlsx.js` : OPC minimal, ZIP stocké + CRC32) — et **⬇ Résultats CSV**
   (les mêmes 8 sections, BOM UTF-8, séparateur `;`, décimale virgule FR) à côté du devis CSV.
   Le bouton **📒 Note de calcul** ouvre la **note de calcul détaillée** : hypothèses (géométrie,
   charges, combinaisons, matériaux, sol, vent/séisme), chaque élément avec ses **étapes de calcul
   numérotées** (dalle, poutres, poteaux, semelles — formules et valeurs intermédiaires),
   vérifications flèche/η/vent/séisme avec verdicts, quantités, devis complet et mention de
   validation — **« Imprimer / Enregistrer en PDF »** produit le fichier PDF (Échap ferme).

💾 Le projet est sauvegardé automatiquement dans le navigateur (`localStorage`).
`⬇ Projet JSON` / `⬆ Importer` permettent de l'échanger ou de l'archiver.

---

## ⚖️ Normes : Eurocode 2 ⇄ BAEL 91

Bascule dans l'écran 02 (« Norme de calcul »). Le projet est conservé : seules les
**classes de matériaux** et les **formules** changent, le recalcul est immédiat.

| | Eurocode 2 | BAEL 91 |
| --- | --- | --- |
| Résistance béton | `fcd = 0,85 fck/1,5` (αcc = 0,85) | `fcd = fck/1,5` (γc = 1,5, sans αcc) |
| Acier | `fyd = fyk/1,15` | `fyd = fyk/1,15` (identique) |
| Classes béton | C20/25 → C45/55 (fck) | **B20 → B45** avec `fck = 0,85 × fc28` (B30 ≈ C25/30) |
| Classes acier | B400, B500 B | Fe E24 (240), Fe E38 (380), Fe E50 (500) |
| Bloc de compression | η = 1, λ = 0,8 | η = 0,75 (coefficient net 0,6), λ = 0,8 — **η ajustable** |
| Contribution béton poteau | 0,80 × fcd | 1,00 × fcd |
| Combinaison ELU | 1,35 G + 1,5 Q | identique |

À la bascule, la classe de béton et l'acier sont **rabattus sur la valeur la plus proche**
de la norme cible (ex. C25/30 → B30, B500 → Fe E50). L'effort tranchant (cadres) reste
calculé à l'EC2 dans les deux modes — hypothèse explicitement signalée comme conservatrice.

## 🧮 Moteur de calcul (`js/calculs.js`)

Méthode simplifiée mais explicite, inspirée des Eurocodes 0 / 1 / 2 :

| Élément | Formules |
| --- | --- |
| Combinaisons | ELU `qᵤ = 1,35 G + 1,5 Q` ; ELS `qₛ = G + Q` (fondations) |
| Descente de charges | dalle bidirectionnelle : 50 % vers chaque direction ; poteaux = quarts de panneaux adjacents |
| Dalle | `h ≥ max(Lx/30, h_min)` ; `M = qᵤ Lx²/10` ; `Aₛ = M/(0,9 d fyd)` ; `Aₛ,min = max(0,26 fctm/fyk, 0,0013)·b·d` |
| Poutres | `h ≥ L/15` ; `K = M/(b d² fck) ≤ 0,167` ; `z = d(0,5 + √(0,25 − K/1,134))` ; `Aₛ = M/(z fyd)` ; cadres `Ø8` avec `cot θ = 2,5` ; `V_Rd,c` EC2 ; flèche ELS `δ = 5 qₛ L⁴/(384 Ecm I_eff)` ≤ `L/250` (`I_eff = 0,35 I`) |
| Poteaux | `A_c ≥ N_Ed/(0,8 fcd + 1 % fyd)` ; élancement `h/25` ; `N_Rd = 0,8 A_c fcd + Aₛ fyd` |
| Semelles | `A ≥ N_ser/q_adm` ; `h ≥ max(0,30 ; 0,10 + (B−a)/6)` ; console `M = qᵤ c²/2` ; nappe basse 2 sens |
| Vent (EC1) | `q_p = 0,613 v_b² c_e` (terrain II, `c_e` selon H) ; `H_v = q_p·A_façade·c_f` (c_f = 1) ; `M_v = H_v·H/2` ; verdict `H_v/W` |
| Séisme (EC8) | `T₁ = 0,075 H^0,75` (portiques) ; spectre élastique par branches `T_B/T_C/T_D` (sol A/B/C) ; `S_d = S_e·λ/q` (λ = 1, q = 3) ; `V_Ed = S_d·W/g` ; verdict `V_Ed/W` |
| Matériaux | `fcd = 0,85 fck/1,5` ; `fyd = fyk/1,15` ; béton 25 kN/m³ |
| Quantités | volumes béton par famille, masses d'acier calculées à partir des `Aₛ` (masse linéaire `0,00617 Ø²`), coffrages, terrassement, béton de propreté |

Chaque résultat est accompagné des **lignes de calcul** (numéros intermédiaires compris)
dans les menus « Détail du calcul » : l'outil explique ce qu'il fait au lieu d'être une boîte noire.

**Ferraillage & fondations** : les armatures (barres `nØd`, cadres, treillis), les masses d'acier
et les semelles isolées apparaissent élément par élément à l'étape **03 · Dimensionnement**,
entrent dans les quantités et dans le devis (postes « Aciers HA », « Béton … semelles »,
« Fouilles », « Béton de propreté »). La case **👣 Semelles** de l'étape 01 dessine le
**plan de fondations** (emprises, épaisseurs et treillis au survol de chaque poteau).

### ⚠️ Limites — à lire absolument

**Outil d'avant-projet, pas un logiciel d'exécution.** Le **vent et le séisme sont
estimés en méthode statique équivalente** (pas d'analyse modale ni de combinaison
d'efforts horizontaux) ; restent **non** traités :
contreventement et stabilité d'ensemble, poinçonnement, flambement au second ordre,
flèche de dalle, tassements, durabilité / tenue au feu, joints et détails de ferraillage,
interaction sol-structure, étude géotechnique, effets des ouvertures.
Les prix unitaires et les lots forfaitaires sont des **estimations** à remplacer par des devis fournisseurs.
**Un ingénieur / bureau d'études structure doit valider tout dimensionnement avant construction.**

---

## 📁 Structure

```
app/
├── index.html                  interface (4 écrans)
├── styles.css                  style + feuille d'impression PDF
├── js/
│   ├── calculs.js              moteur de calcul pur, sans DOM (EC2 + BAEL)
│   ├── dxf.js                  lecteur de plan DXF (axes, poteaux, niveaux, pièces)
│   ├── plan.js                 rendu SVG de la grille de structure
│   ├── visu3d.js               vue 3D isométrique (caméra, boîtes, peintre SVG)
│   ├── diagrammes.js           diagrammes M/T et réactions d'appui (SVG)
│   ├── ipe.js                  profilés IPE (EN 10034) : catalogue + dimensionnement EC3
│   ├── xlsx.js                 générateur XLSX sans dépendance (ZIP stocké + CRC32)
│   └── app.js                  état, saisie, résultats, exports, bascule de norme
├── desktop/main.mjs            fenêtre Electron + serveur local (application PC)
├── build/                      icônes (png/ico) et licence de l'installateur
├── assets/                     plan DXF + planche PNG du projet
├── tests/
│   ├── calculs.test.mjs        18 tests du moteur (NaN, normes, flèche, combinaisons, vent/séisme)
│   ├── dxf.test.mjs            8 tests : plan de démo + DXF synthétiques (calques FR, unités, MTEXT, INSERT, échec)
│   ├── visu3d.test.mjs         4 tests : caméra orthonormée, projection, boîtes, rendu SVG
│   ├── diagrammes.test.mjs     2 tests : réactions R = V, diagramme M/T des tableaux
│   ├── xlsx.test.mjs           3 tests : CRC32, structure OPC + roundtrip ZIP, noms de feuilles
│   ├── ipe.test.mjs            5 tests : catalogue EN 10034, M_Rd/V_Rd/flèche, choix de section
│   └── ui.smoke.mjs            test d'intégration de l'interface (jsdom)
├── scripts/
│   ├── generer-exemples.mjs    JSON / CSV / Markdown à partir du moteur
│   └── generer_rapport_pdf.py  rapport PDF (reportlab, optionnel)
└── exemples/                   devis CSV + rapport MD + JSON + PDF du projet de démo
```

## 🌍 Langue : français / anglais

Le bouton **🇬🇧 EN / 🇫🇷 FR** (barre du haut) bascule **toute l'interface** :
panneaux, tableaux, hints, infobulles, note de calcul — les nombres restent
formatés selon la locale (`fr-FR` / `en-GB`). La langue choisie est mémorisée
(`localStorage`) et restaurée au démarrage.

Architecture (moteur maison, `js/i18n.js` + `js/i18n-dict-*.js`, ~600 traductions) :

- **source unique = le FR du code** — pas de `data-i18n` à maintenir ;
- traduction **post-rendu** sur le DOM (text nodes + attributs `title`/`placeholder`),
  état FR conservé node par node pour une restauration exacte ;
- **exemptions** : formules, unités, jetons techniques (IPE 270, Ø10, Lx/30…)
  restent identiques en anglais ;
- **dictionnaire exact** (`i18n-dict-en.js`) puis **motifs regex** (`i18n-dict-motifs.js`)
  pour les chaînes composées (« Poutre 4,20 m » → « Beam 4.20 m ») ;
- tests : `node tests/check-i18n.mjs` (couverture sur démo + note + état perturbé,
  contenu brut et trim) et `node tests/i18n.smoke.mjs` (bascule aller/retour).

> Les exports CSV/XLSX restent en **français** (format de livraison figé).

---

## ✅ Tests

```bash
npm test          # moteur + DXF + 3D + diagrammes + vent/séisme + XLSX + IPE (43 tests)
node tests/check-i18n.mjs   # couverture FR→EN (0 non traduite attendu)
node tests/i18n.smoke.mjs    # bascule 🇬🇧/🇫🇷 aller-retour
npm install       # uniquement pour le test d'interface
npm run smoke     # montage de l'UI, lecture DXF, saisie live, devis, exports Excel/CSV, note de calcul
npm run exemples  # régénère les livrables d'exemple (JSON, CSV, Markdown)
python3 scripts/generer_rapport_pdf.py   # puis : exemples/rapport_salamaua.pdf
```

## 🔧 Importer son propre plan DXF (ou image)

**Glisser-déposer** un fichier dans la zone d'import (écran 01), ou cliquer pour choisir.
Formats : `.dxf` (recommandé), image `.png/.jpg/.webp`, `.dwg` → message d'aide pour l'export DXF.

Ce que le lecteur accepte maintenant :

| Sujets | Comportement |
| --- | --- |
| Noms de calques | reconnus par **alias, insensible casse/accents** : `A-GRID`, `GRID`, `AXES`, `TRAME`, `REPÈRES`… · `POTEaux/POTEAUX/COLS/COLUMNS` · `WALLS/MURS` · `TEXT/TEXTES` |
| Unités | `$INSUNITS` (mm, cm, m, pouces, pieds) ; sinon **déduction** par l'ordre de grandeur (mm vs m) — tout est converti en mm |
| Entités | `LINE`, **`XLINE`**, `LWPOLYLINE`, `TEXT`, **`MTEXT`**, `CIRCLE` + **`INSERT` de blocs** (translation, échelle, rotation, imbrication ≤ 3) |
| Grille | calque d'axes si présent, sinon **longues lignes regroupées par couverture** (tolère segments, pivot ≤ ~2°, `XLINE`), sinon **repli sur les poteaux** : la grille est déduite de leurs positions aux intersections |
| Deux niveaux côte à côte | seul le groupe d'axes le plus à gauche est retenu (comme le plan de démo) |
| Pièces | `G-01`, `F-13`, `RM 101`, `CH-01`… + titres `PLAN DE NIVEAU`, `FLOOR PLAN`, altitudes `+3,20` |

**Diagnostic intégré** : après chaque import, la zone affiche ce qui a été trouvé
(hypothèses, calques détectés, entités, unités). Si la grille n'est pas trouvée ou si la
taille est improbable, un message explique pourquoi **et la géométrie actuelle est conservée**
— on peut toujours saisir la grille à la main dans le tableau de l'écran 01.

Boutons pratiques sous la zone d'import :
- **↩ Plan d'exemple** — charge le plan Salamaua (grille, pièces, noms) ;
- **🧹 Nouveau projet vierge** — vide la géométrie pour partir de zéro (prix et norme conservés).

> Testé sur 53 DXF réels du projet `mozman/ezdxf` (versions R10 → 2018) : aucune erreur
> d'exécution, détection d'unités et diagnostic inchangés sur les fichiers non pertinents.
