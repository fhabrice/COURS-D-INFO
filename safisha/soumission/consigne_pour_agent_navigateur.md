# Consigne à donner à un agent de navigation (pour remplir le formulaire FIKIRI)

> À copier tel quel dans Comet, Claude dans Chrome ou un équivalent. L'agent remplit, **il ne soumet pas** : vous relisez, puis vous cliquez vous-même. C'est la seule façon de garder la main sur ce qui part en votre nom.

## La consigne

```
Ouvre https://fikiri.co et connecte-toi avec mon compte si la session est déjà ouverte
(sinon, arrête-toi et attends que je me connecte moi-même).

Va sur « Proposer une solution » et remplis le formulaire avec les informations du
fichier PDF que je viens d'ouvrir dans un autre onglet : 14_Champs_formulaire_FIKIRI.pdf.

Règles strictes :
- Recopie les textes tels quels, sans reformuler, sans raccourcir, sans corriger le style.
- Si un champ a une limite de caractères plus courte que mon texte, raccourcissez uniquement
  en coupant la dernière phrase, et signale-le moi dans ton récapitulatif.
- Si un champ n'existe pas dans le PDF, laisse-le vide et liste-le à la fin.
- Ne mets aucune donnée inventée : ni chiffre, ni date, ni nom qui ne soit pas dans le PDF.
- Ne téléverse aucun fichier sans me le demander.
- NE SOUMETS PAS le formulaire. Affiche-le rempli et fais-moi un récapitulatif :
  champ par champ, ce que tu as saisi, et ce qui reste vide.

Ensuite, attends mes instructions.
```

## Pourquoi ces garde-fous

| Règle | Ce qu'elle évite |
|---|---|
| « Recopie sans reformuler » | L'agent qui « améliore » le texte et réintroduit le style de synthèse qu'on veut éviter |
| « Raccourcis seulement en coupant la dernière phrase » | Les phrases tronquées en plein milieu qui font mauvais effet |
| « Aucune donnée inventée » | Les agents complètent volontiers un champ vide avec une plausibilité |
| « Ne soumets pas » | Une candidature partie avec une faute, ou avec la mauvaise pièce jointe |
| « Arrête-toi et attends que je me connecte » | Le passage de mot de passe et de code à un agent |

## Après la saisie

1. Relire à l'écran les champs « description » et « défi » : ce sont ceux qu'un curateur lit en premier.
2. Vérifier le téléphone et l'e-mail : une faute et la relance ne vous atteint pas.
3. Envoyer, puis faire une capture d'écran de la fiche créée et la garder avec le journal `suivi_envois.md`.
