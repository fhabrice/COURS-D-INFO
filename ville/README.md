# Mini-ville Mugunga — plan RDC + maquette 3D

À partir du plan n° **001 « MAISON D'HABITATION »** (RDC / Goma / Mugunga — CCLK,
dessin : **Fabrice Nzarubara**, maître d'ouvrage : **links tech innovation**),
cette page met en scène le rez-de-chaussée d'une maison de **8,00 m × 8,00 m**
à **toiture cachée** (acrotère, versants V5) :

1. **Le plan interactif** — retracé en SVG dans le style du dessin d'origine
   (murs hachurés, arcs de porte, cotations à ticks, cartouche), avec surfaces
   calculées et infobulles au survol ;
2. **La mini-ville en 3D** — la maison est construite à partir des mêmes
   données, jumelée à son miroir (demi-villa, mur mitoyen à l'est), avec
   véranda, garage, parking couvert, jardin, clôtures, rue et voisins ;
   vues guidées, retrait de la toiture, ambiance du soir ;
3. **Le programme** — surfaces, pièces de vie, extérieurs.

## Démarrage

```bash
cd ville
python3 -m http.server 4175 --bind 0.0.0.0
```

Puis ouvrir `http://localhost:4175`.

## Contenu

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page (français) |
| `styles.css` | Habillage « papier d'architecte » |
| `js/data.js` | **Source unique** : axes, murs, ouvertures, parcelle, cartouche |
| `js/plan2d.js` | Rendu SVG interactif du plan |
| `js/scene3d.js` | Maquette Three.js de la mini-ville |
| `js/app.js` | Assemblage de la page |
| `vendor/` | Three.js 0.187 + OrbitControls (embarqués, aucune connexion requise) |
| `assets/plan-scan.jpg` | Scan du plan d'origine |
| `assets/hero.jpg` | Illustration d'ambiance (générée) |

## Notes

- Dimensions confirmées par le maître d'ouvrage : **8,00 m × 8,00 m**, à
  **toiture cachée** (dalle + acrotère, versants V5 en retrait, invisibles depuis
  le sol). Le bouton « Ôter la toiture cachée » révèle le plan en volume.
- Cotes de la trame : façade 800 cm (251 + 292 + 257) ; profondeurs 405 + 395 ;
  véranda 341 × 395. **Toutes cotes sont à vérifier sur site** — relevé indicatif.
- Le mur est (x = 8,00 m) est dessiné **mitoyen** : la maison est conçue pour
  être jumelée à son miroir (« demi-villa »).
- Pensé pour un futur étage : la maquette 3D peut retirer la toiture
  pour laisser place à un R+1.
