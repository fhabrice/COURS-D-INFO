# Mini-ville Mugunga — plan RDC + maquette 3D

À partir du plan n° **001 « MAISON D'HABITATION »** (RDC / Goma / Mugunga — CCLK,
dessin : **Fabrice Nzarubara**, maître d'ouvrage : **links tech innovation**),
cette page met en scène le rez-de-chaussée :

1. **Le plan interactif** — retracé en SVG dans le style du dessin d'origine
   (murs hachurés, arcs de porte, cotations à ticks, cartouche), avec surfaces
   calculées et infobulles au survol ;
2. **La mini-ville en 3D** — la maison est construite à partir des mêmes
   données, jumelée à son miroir (demi-villa, mur mitoyen à l'est), avec
   véranda, garage, parking couvert, jardin, clôtures, rue et voisins ;
   vues guidées, retrait des toits, ambiance du soir ;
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

- Les cotes reprises du plan sont en centimètres (trame avant 720,5 = 227 + 264 +
  232 ; profondeurs 256 + 250 ; véranda 291,5 × 250). **Toutes cotes sont à
  vérifier sur site** — relevé indicatif.
- Le mur est (x = 7,205 m) est dessiné **mitoyen** : la maison est conçue pour
  être jumelée à son miroir (« demi-villa »).
- Pensé pour un futur étage : la maquette 3D peut retirer les toits
  (bouton « Ôter les toits ») pour laisser place à un R+1.
