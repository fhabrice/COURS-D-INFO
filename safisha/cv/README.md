# CV de l'équipe SAFISHA / LK TECH

Un CV d'une page par membre, au même format, à joindre au dossier de soumission FIKIRI
(et à toute candidature : bailleurs, incubateurs, appels à projets).

| Membre | Fonction | Base du CV | Fichiers |
| --- | --- | --- | --- |
| Fabrice Nzarubara Habimana | Directeur Général — porteur de la solution | **CV réel** fourni (`sources/CV_Fabrice_source_Virunga_2026.pdf`), réorienté SAFISHA | [`PDF`](CV_Fabrice_Nzarubara_Habimana.pdf) · [`.md`](CV_Fabrice_Nzarubara_Habimana.md) |
| Esther Bwira Hangi | Financière | **CV réel** fourni (`sources/CV_Esther_source_2026.pdf`) | [`PDF`](CV_Esther_Hangi.pdf) · [`.md`](CV_Esther_Hangi.md) |
| Guillain Chetebo | Logisticien | squelette — aucun CV fourni | [`PDF`](CV_Guillain_Chetebo.pdf) · [`.md`](CV_Guillain_Chetebo.md) |
| Bienfait Bahati | Marketeur | squelette — aucun CV fourni | [`PDF`](CV_Bienfait_Bahati.pdf) · [`.md`](CV_Bienfait_Bahati.md) |

Les CV d'origine sont conservés tels quels dans [`sources/`](sources/) : ce sont les pièces de
référence, les versions SAFISHA en sont la mise en forme pour la candidature FIKIRI.

Générateur : [`scripts/build_cv.py`](scripts/build_cv.py) — `python3 scripts/build_cv.py`
(régénère les 4 PDF et les 4 fichiers Markdown d'un coup).

---

## Principe : rien d'inventé

Seuls les éléments **connus** sont renseignés (fonctions chez LK TECH, missions sur SAFISHA,
réalisations de Fabrice). Tout le reste est écrit **entre crochets** et affiché en gris clair :

```
[Diplôme — ex. licence en marketing, communication] — [Établissement], [année]
[+243 …] · [adresse e-mail]
[Poste précédent — marketing, vente ou communication]
```

C'est volontaire : un CV vérifié en entretien ne supporte pas l'approximation. Un jury PNUD
ou un bailleur appelle les références.

## À compléter pour chacun (≈ 15 minutes par CV)

1. **Contact** : numéro WhatsApp, e-mail professionnel, LinkedIn si disponible.
2. **Formation** : diplôme exact, établissement, année.
3. **Expérience précédente** : poste, organisation, période, 2 à 3 réalisations **chiffrées**.
4. **Langues** : niveaux réels (français, swahili, anglais).
5. **Photo** (facultative en RDC, souvent attendue) : portrait récent, fond neutre — à ajouter
   en haut à droite si vous le souhaitez.

## Règles de rédaction à respecter en complétant

- **Un chiffre par réalisation** (« suivi de 3 chantiers », « budget de 150 000 USD », « 4 000 abonnés »).
- **Verbe d'action** en début de puce : conçu, piloté, réduit, négocié, recruté.
- **Pas plus d'une page** : si ça débordé, couper l'expérience la plus ancienne, pas les chiffres.
- **Cohérence** : les dates et fonctions doivent correspondre à ce qui est écrit dans la fiche
  solution et le dossier FIKIRI. Un écart entre deux pièces du même dossier coûte cher.

## Régénérer après modification

```bash
cd safisha/cv
python3 -m pip install reportlab      # une seule fois
python3 scripts/build_cv.py
```

Les données sont dans le dictionnaire `CVS` du script : une modification se fait à un seul endroit,
et les deux formats (PDF + Markdown) sont régénérés ensemble.
