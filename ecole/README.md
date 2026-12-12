# Klaso — prototype de gestion scolaire

Klaso est un nom de travail. L'objectif est de tester une application simple pour l'administration scolaire en RDC : élèves, frais/reçus et notes/relevés, avec une expérience en français et des parcours utilisables sans internet.

## Ouvrir le prototype

Le prototype est une page statique sans dépendances externes :

```bash
cd ecole/app
python3 -m http.server 4174 --bind 0.0.0.0
```

Puis ouvre `http://localhost:4174`.

## Ce que la démo sait faire

- rechercher et ajouter un élève ;
- enregistrer localement un paiement et imprimer un reçu de démonstration ;
- saisir des notes indicatives et imprimer un aperçu de relevé ;
- exporter la liste des élèves en CSV ;
- recalculer les totaux et soldes à partir des données de démonstration.

Les données sont enregistrées dans le `localStorage` de ce navigateur. Il n'y a ni compte utilisateur, ni serveur, ni synchronisation, ni sauvegarde distante, ni connexion Mobile Money. Les références M-Pesa/Airtel Money ne sont que des champs de saisie manuelle.

> **Ne saisis aucune donnée réelle d'élève, de parent ou de paiement dans cette maquette.** Le stockage local n'est pas un stockage sécurisé ni une sauvegarde.

## Documents

- [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) — besoins, périmètre, critères d'acceptation et risques.
- [`docs/business-plan.md`](docs/business-plan.md) — hypothèses tarifaires, scénarios, validation terrain et indicateurs.

Les prix et prévisions sont des hypothèses à vérifier auprès des écoles de Goma, pas des données de marché vérifiées.
