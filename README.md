# COURS-D-INFO

Dépôt de ressources pédagogiques et d'outils.

## Contenu

| Dossier | Description |
| --- | --- |
| [`app/`](app/README.md) | **STRUCTO** — application web de dimensionnement béton armé & devis à partir d'un plan DXF (alternative simple à Robot Structural Analysis pour l'avant-projet). Exemple de livrable : [`app/exemples/rapport_salamaua.pdf`](app/exemples/rapport_salamaua.pdf). |
| `journal_annuel/` | Générateur (`reportlab`) du journal annuel de classe 2026–2027 (enseignement primaire, RDC) + PDF produit. |

## Démarrage rapide — Structo

```bash
cd app
python3 -m http.server 4173 --bind 0.0.0.0
```

Puis ouvrir `http://localhost:4173`. Voir [`app/README.md`](app/README.md) pour le mode d'emploi,
les formules de calcul, les tests et les limites (outil d'avant-projet, validation par un ingénieur requise).
