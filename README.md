# COURS-D-INFO

Dépôt de ressources pédagogiques et d'outils.

## Contenu

| Dossier | Description |
| --- | --- |
| [`app/`](app/README.md) | **STRUCTO** — application (web + **desktop Windows installable**) de dimensionnement béton armé & devis à partir d'un plan DXF, normes **Eurocode 2 ⇄ BAEL 91** (alternative simple à Robot Structural Analysis pour l'avant-projet). Exemple de livrable : [`app/exemples/rapport_salamaua.pdf`](app/exemples/rapport_salamaua.pdf). |
| [`ville/`](ville/README.md) | **Mini-ville Mugunga** — démo visuelle à partir du plan n° 001 « Maison d'habitation » (RDC, Goma/Mugunga) : plan SVG interactif coté + **maquette 3D** de la maison 8 × 8 m à toiture cachée, dans son quartier (Three.js embarqué). Lancer `python3 -m http.server 4175` dans `ville/`. |
| [`ecole/`](ecole/README.md) | **Klaso** — nom de travail d'un prototype local de gestion scolaire (élèves, paiements, reçus et résultats) + cahier des charges et plan d'affaires hypothétique. **Maquette uniquement : ne pas utiliser de vraies données d'élèves.** |
| [`.github/workflows/desktop-windows.yml`](.github/workflows/desktop-windows.yml) | Build GitHub Actions : produit l'installateur `Structo-Setup-x.y.z.exe` (NSIS, x64) et le publie sur la page *Releases*. |
| `journal_annuel/` | Générateur (`reportlab`) du journal annuel de classe 2026–2027 (enseignement primaire, RDC) + PDF produit. |

## Démarrage rapide — Structo

```bash
cd app
python3 -m http.server 4173 --bind 0.0.0.0
```

Puis ouvrir `http://localhost:4173`. Voir [`app/README.md`](app/README.md) pour le mode d'emploi,
les formules de calcul, les tests et les limites (outil d'avant-projet, validation par un ingénieur requise).

## Prototype de gestion scolaire — Klaso

```bash
cd ecole/app
python3 -m http.server 4174 --bind 0.0.0.0
```

Ouvrir `http://localhost:4174`. Le cahier des charges et le plan d'affaires provisoire sont dans [`ecole/docs/`](ecole/docs/).
**La maquette stocke les exemples dans le navigateur : n'y saisir aucune vraie donnée d'élève.**

### 📦 Téléchargement direct (installateur prêt)

**https://github.com/fhabrice/COURS-D-INFO/releases/tag/v1.0.0** → `Structo-Setup-1.0.0.exe`
(double-clic, raccourci bureau créé — Windows x64).

### Application Windows installable

```powershell
cd app
npm install
npm run dist:win      # → dist\Structo-Setup-1.0.0.exe
```

ou sans rien installer : **Actions → « Application Windows (Setup) » → Run workflow**
dans GitHub — l'installateur est publié en artifact et sur la page *Releases*
(cf. [`.github/workflows/desktop-windows.yml`](.github/workflows/desktop-windows.yml)).
