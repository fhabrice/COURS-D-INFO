# Mini-ville Mugunga — plan RDC + maquette 3D

À partir du plan n° **001 « MAISON D'HABITATION »** (RDC / Goma / Mugunga — CCLK,
dessin : **Fabrice Nzarubara**, maître d'ouvrage : **links tech innovation**),
cette page met en scène le rez-de-chaussée d'une maison de **8,00 m × 8,00 m**
à **toiture cachée** (acrotère, versants V5), avec véranda 4 × 1 m :

1. **Le plan interactif** — retracé en SVG fidèle au croquis (cuisine 4 × 2,
   chambre enfant 2 × 2, chambre visite 2 × 2, salle à manger & salon 4 × 6,
   chambre parents 4 × 4, toilette & douche, douche parents, véranda), avec
   murs hachurés, arcs de porte, cotations, cartouche et infobulles au survol ;
2. **La mini-ville en 3D** — la maison est construite à partir des mêmes
   données (toiture cachée derrière l'acrotère), avec véranda, garage, parking
   couvert, jardin, clôtures, rue et voisins ; vues guidées, retrait de la
   toiture, ambiance du soir ;
3. **Le programme** — surfaces, pièces de vie, extérieurs.
4. **Les rendus** — plan moderne A3 coté et meublé (`assets/plan-moderne.png`),
   plan isométrique 3D coupé à 1 m (`assets/plan-3d.png`), rendu de la façade
   sud avec la véranda-porche (`assets/rendu-facade.jpg`) et la photo de
   référence qui l'a inspirée (`assets/facade-reference.jpg`), puis les vues 3D des trois
   autres façades et des intérieurs (salon, cuisine, chambres). Les plans sont
   regénérables avec `scripts/rendus.py` (Pillow).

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
| `scripts/rendus.py` | Générateur des images de rendu (Pillow) : plan moderne + plan 3D |
| `vendor/` | Three.js 0.187 + OrbitControls (embarqués, aucune connexion requise) |
| `assets/plan-moderne.png` | Plan moderne A3 du RDC (coté, meublé, cartouche) |
| `assets/plan-moderne.pdf` | Le même plan, au format PDF A3 paysage, prêt à imprimer |
| `assets/plan-3d.png` | Plan isométrique 3D coupé à 1 m (meublé) |
| `assets/rendu-facade.jpg` | Rendu de la façade sud — architecture moderne (lames composite, LED, véranda-porche) |
| `assets/facade-reference.jpg` | Photo de référence fournie par le maître d'ouvrage (inspiration véranda) |
| `assets/facade-nord.jpg` | Vue 3D de la façade nord |
| `assets/facade-est.jpg` | Vue 3D de la façade est (garage + parking) |
| `assets/facade-ouest.jpg` | Vue 3D de la façade ouest |
| `assets/interieur-salon.jpg` | Intérieur — salon & salle à manger 24 m² |
| `assets/interieur-cuisine.jpg` | Intérieur — cuisine 8 m² |
| `assets/interieur-chambre-parents.jpg` | Intérieur — chambre des parents 16 m² |
| `assets/interieur-chambre-enfant.jpg` | Intérieur — chambre enfant 4 m² |
| `assets/interieur-chambre-visite.jpg` | Intérieur — chambre visite 4 m² |
| `assets/plan-scan.jpg` | Scan du plan d'origine |
| `assets/hero.jpg` | Illustration d'ambiance (générée) |

## Notes

- Plan validé (croquis « plan fab ») : maison **8,00 × 8,00 m** + véranda
  **4 × 1 m** au sud, **toiture cachée** (dalle + acrotère, versants V5 en
  retrait, invisibles depuis le sol). Le bouton « Ôter la toiture cachée »
  révèle le plan en volume.
- Trame : façade 800 cm (400 + 200 + 200) ; profondeurs 200 + 600.
  Surfaces nominales du croquis : cuisine 8, chambre enfant 4, chambre visite 4,
  salle à manger & salon 24, distribution 4, toilette & douche 2, douche parents
  2, chambre parents 16 → 64 m² au RDC (+ 4 m² de véranda).
  **Toutes cotes sont à vérifier sur site** — relevé indicatif.
- Maison isolée (fenêtres sur les 4 façades), entourée de ses voisins dans la
  mini-ville.
- Pensé pour un futur étage : la maquette 3D peut retirer la toiture
  pour laisser place à un R+1.
