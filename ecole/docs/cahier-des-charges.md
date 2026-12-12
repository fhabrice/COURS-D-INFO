# Cahier des charges — application de gestion scolaire

**Nom de travail : Klaso** (nom provisoire, à vérifier avant toute commercialisation)
**Marché de départ :** écoles primaires et secondaires privées de Goma, RDC
**Version :** 0.1 — 12 décembre 2026

> **Décision produit à valider sur le terrain :** ne pas construire un système scolaire complet avant d'avoir observé le travail réel de plusieurs écoles et obtenu des engagements de pilote. Ce document est un cadrage testable, pas une preuve de demande.

## 1. Résumé du produit

Klaso veut aider une école à tenir, même avec une connexion faible ou intermittente, trois opérations administratives de base :

1. enregistrer les élèves et leurs classes ;
2. suivre les frais scolaires et produire un reçu imprimable ;
3. saisir les notes et préparer un relevé/bulletin imprimable.

Le produit devra être simple à prendre en main, en français, fonctionner en mode déconnecté pour les tâches courantes, et permettre une sauvegarde contrôlée quand la connexion est disponible. Il ne remplace ni le registre officiel, ni la comptabilité agréée, ni les validations réglementaires exigées par l'autorité scolaire.

## 2. Problème et hypothèses à vérifier

Les hypothèses suivantes ne sont **pas encore vérifiées** et doivent être testées avec des directeurs, secrétaires, comptables et enseignants :

- les informations élèves, paiements et notes sont recopiées dans plusieurs cahiers ou fichiers ;
- retrouver rapidement un solde, un reçu ou une moyenne prend du temps ;
- les coupures de réseau rendent une application uniquement en ligne difficile à utiliser ;
- une école accepterait de payer pour réduire les erreurs et le travail administratif.

### Questions de découverte

- Comment l'école inscrit-elle un élève aujourd'hui ? Quels champs et documents sont obligatoires ?
- Comment sont définis les frais (année, trimestre, classe, options, remises, dettes antérieures) ?
- Comment les paiements en espèces, USD, CDF et Mobile Money sont-ils rapprochés ?
- Comment les notes, les maxima, les périodes et les bulletins sont-ils calculés et validés ?
- Qui a le droit de consulter ou modifier chaque information ?
- Quelle est la fréquence des coupures réseau et d'électricité ? Quel équipement existe déjà ?
- Que paie déjà l'école pour ces outils ? Qui décide, qui utilise et qui signe le contrat ?

## 3. Utilisateurs et droits

| Rôle | Besoin principal | Accès envisagé |
| --- | --- | --- |
| Directeur / administrateur | vue de l'école, comptes, classes, rapports, validation | accès complet à son école, gestion des comptes et paramètres |
| Secrétaire / préfet | inscriptions, listes et dossiers élèves | données élèves et classes, sans réglages financiers sensibles si l'école le demande |
| Caissier / comptable | frais, paiements, reçus, soldes et exports financiers | paiements et reçus ; pas de modification des notes |
| Enseignant | listes de ses classes et saisie des évaluations | uniquement les classes/matières qui lui sont attribuées |
| Parent / élève (phase ultérieure) | consultation d'informations partagées | pas dans le MVP ; aucune donnée exposée par défaut |

Un même employé peut cumuler des rôles dans une petite école. En production, les accès doivent être individuels, révocables et journalisés ; aucun compte partagé « admin » ne doit être recommandé.

## 4. Périmètre du MVP

### Inclus dans le prototype livré

- interface web adaptative, en français ;
- données de démonstration synthétiques ;
- stockage local au navigateur pour montrer les parcours hors ligne ;
- ajout et recherche d'élèves ;
- enregistrement local de paiements avec type, méthode et référence saisie manuellement ;
- reçu de démonstration imprimable ;
- saisie de notes simples par élève, matière et période, avec moyenne indicative ;
- export CSV de la liste élèves ;
- réinitialisation des données de démonstration.

### À réaliser / valider avant un pilote réel

- règles et champs de dossiers conformes aux pratiques des écoles ciblées ;
- sauvegarde/restauration fiable, synchronisation multi-appareils, gestion des conflits hors ligne ;
- authentification, comptes nominatifs, rôles et séparation stricte des écoles ;
- gestion des années scolaires, classes, matières, périodes, maxima, coefficients, absences, transferts et archives ;
- paramètres de frais, échéances, remises, soldes antérieurs, paiements partiels, remboursements et annulations avec piste d'audit ;
- reçus numérotés sans doublon, modèle imprimable validé par les écoles ;
- format de bulletin validé par la direction et vérification des règles de calcul ;
- import/export contrôlé et restauration testée ;
- procédures de support, mises à jour, consentement, confidentialité et suppression/archivage.

### Hors périmètre du MVP

- intégration automatique à M-Pesa, Airtel Money ou un autre opérateur ;
- collecte ou transfert automatique d'argent ;
- application parentale, SMS/WhatsApp, visioconférence ou apprentissage en ligne ;
- paie, comptabilité générale, achats, bibliothèque, transport, examens nationaux ;
- génération d'un bulletin « officiel » sans validation explicite de l'école et des autorités compétentes.

> Dans le prototype, « M-Pesa » ou « Airtel Money » signifie seulement que l'utilisateur peut choisir une méthode et saisir une référence. **Aucun paiement n'est vérifié ni envoyé à un opérateur.**

## 5. Exigences fonctionnelles

Priorités : **P0** indispensable au premier pilote ; **P1** importante après validation ; **P2** ultérieure.

### A. Établissement et année scolaire

- **F-01 (P0)** Créer un établissement avec nom, année scolaire, devise de travail et classes.
- **F-02 (P0)** Isoler les données de chaque établissement ; un compte d'une école ne doit jamais consulter les données d'une autre.
- **F-03 (P0)** Ouvrir/archiver une année scolaire sans écraser l'historique.

### B. Élèves et classes

- **F-10 (P0)** Ajouter un élève avec matricule unique dans l'école, nom, prénom, classe et statut.
- **F-11 (P0)** Rechercher/filtrer par nom, matricule et classe.
- **F-12 (P0)** Afficher les coordonnées responsables uniquement aux rôles autorisés ; collecter le minimum nécessaire.
- **F-13 (P1)** Importer une liste CSV avec aperçu, validation et rapport des lignes rejetées.
- **F-14 (P1)** Transférer, réinscrire ou archiver un élève avec historique.

### C. Frais et paiements

- **F-20 (P0)** Définir des frais par année, classe et période, avec règles documentées.
- **F-21 (P0)** Saisir un paiement partiel ou complet, date, devise, méthode, référence et utilisateur qui l'a enregistré.
- **F-22 (P0)** Calculer le solde par élève sans mélanger les devises ; afficher séparément USD et CDF tant qu'un taux de conversion explicite et auditable n'est pas choisi.
- **F-23 (P0)** Produire un reçu imprimable avec numéro unique, établissement, élève, détail, devise, montant, date et statut.
- **F-24 (P0)** Corriger/annuler une saisie seulement avec permission et motif ; conserver une trace, ne pas effacer silencieusement.
- **F-25 (P1)** Rapport de caisse par période/méthode et export CSV.
- **F-26 (P2)** Rapprochement d'une transaction Mobile Money via API officielle, seulement après accord contractuel et tests de rapprochement.

### D. Notes et bulletins

- **F-30 (P0)** Paramétrer trimestre/période, matières, évaluations, maxima et coefficients selon l'école.
- **F-31 (P0)** Empêcher la saisie d'une note négative ou supérieure au maximum, sauf exception autorisée et auditée.
- **F-32 (P0)** Calculer les résultats selon une formule affichée et configurable par période ; tester les cas limites avec l'école.
- **F-33 (P0)** Générer un aperçu imprimable clairement marqué « brouillon » avant validation par la direction.
- **F-34 (P1)** Exporter les résultats d'une classe et verrouiller une période validée.
- **F-35 (P2)** Portail parent avec accès limité, uniquement après définition des consentements et de la politique de sécurité.

### E. Fonctionnement et assistance

- **F-40 (P0)** Les parcours essentiels doivent rester utilisables lors d'une coupure d'internet sur l'appareil qui détient les données.
- **F-41 (P0)** Signaler visiblement si les données ne sont pas encore synchronisées/sauvegardées.
- **F-42 (P0)** Fournir une exportation et une procédure de sauvegarde/restauration testée avant tout usage réel.
- **F-43 (P1)** Fournir aide intégrée en français, guide papier/PDF et formation courte.

## 6. Exigences non fonctionnelles

- **N-01 — Simplicité :** tâches quotidiennes en quelques écrans ; tester avec un utilisateur non technique.
- **N-02 — Offline-first :** saisie locale résistante aux coupures, file de synchronisation et résolution de conflit explicite ; ne jamais écraser silencieusement des données.
- **N-03 — Sécurité :** connexion sécurisée, mots de passe correctement hachés, permissions serveur par établissement, chiffrement en transit et au repos, limitation de sessions, journal d'audit, sauvegardes chiffrées et test de restauration.
- **N-04 — Confidentialité :** minimiser les données d'enfants, expliquer les usages, limiter l'accès, fixer une durée de conservation et une procédure de rectification/suppression conforme aux obligations applicables.
- **N-05 — Résilience :** prévoir coupures d'électricité, perte de téléphone/ordinateur, navigateur effacé, mauvaise saisie et panne serveur.
- **N-06 — Compatibilité :** tester au minimum sur les appareils et navigateurs effectivement présents dans les écoles pilotes avant de fixer la matrice cible.
- **N-07 — Langue :** français simple ; permettre plus tard un vocabulaire/format adapté aux écoles utilisatrices.
- **N-08 — Traçabilité :** paiements, changements de notes, exports et validations doivent pouvoir être attribués à un compte dans la version de production.

## 7. Données et calculs à convenir avec les écoles

Les entités minimales sont : établissement, année scolaire, classe, utilisateur/rôle, élève, responsable légal, matière, période, frais dus, paiement, évaluation, note, reçu et journal d'audit.

Avant l'implémentation réelle, faire signer/valider un dictionnaire des données : noms des champs, formats, identifiant d'élève, devises, règles de frais, arrondis, coefficients, formules, signatures et mentions d'impression. Ne jamais supposer que toutes les écoles utilisent la même formule de bulletin.

## 8. Critères d'acceptation du prototype

Le prototype actuel est accepté comme **maquette fonctionnelle**, pas comme logiciel de production, si :

1. la page s'ouvre sans dépendance à un service externe ;
2. l'utilisateur peut ajouter/rechercher un élève et les données persistent dans ce navigateur ;
3. il peut saisir un paiement lié à un élève et imprimer un reçu portant une mention de démonstration ;
4. il peut saisir une note, voir le calcul indicatif et imprimer un aperçu de bulletin ;
5. les totaux et soldes se recalculent après chaque saisie ;
6. un bouton réinitialise les exemples ;
7. un avertissement indique de ne pas y saisir de vraies données d'élèves.

## 9. Plan de réalisation conditionnel (4 semaines)

Ce calendrier commence **après** validation de la demande et disponibilité des écoles pilotes ; il ne garantit pas un produit de production en quatre semaines.

| Semaine | Travail | Livrable / porte de décision |
| --- | --- | --- |
| 0 | 12–15 entretiens, observation des formulaires et workflow dans 3–5 écoles | problèmes répétés, décideur identifié, prix et pilotes possibles ; sinon revoir l'idée |
| 1 | prototypage des champs, frais et bulletin avec données fictives ; test en présence de 5 utilisateurs | parcours compris sans assistance lourde ; règle de calcul approuvée |
| 2 | version pilote : inscriptions, frais, reçus, notes, imports/exports ; sécurité et sauvegardes de base | tests de flux et restauration, pas seulement démo visuelle |
| 3 | pilote limité dans 1–2 écoles, formation, accompagnement et suivi des erreurs | autorisation écrite, données minimales, procédure de retour arrière |
| 4 | mesurer usage, erreurs, temps gagné, support et intention de renouveler | décider de corriger, facturer, étendre ou arrêter |

## 10. Risques et mesures

| Risque | Mesure |
| --- | --- |
| Les écoles préfèrent les cahiers ou ne veulent pas payer | entretiens et test de paiement/engagement avant développement approfondi |
| Saisie erronée d'un paiement ou double reçu | numéro unique, annulation tracée, sauvegarde et rapprochement quotidien |
| Perte d'appareil ou suppression des données locales | pas de données réelles dans le prototype ; en production, sauvegarde chiffrée et restauration testée |
| Exposition des données d'enfants | minimisation, rôles, consentement/procédures, revue de sécurité et accès par école |
| Coupures et conflits de synchronisation | file locale, indicateur d'état, essais hors ligne/réseau faible, conflits explicites |
| Calcul de bulletin inadapté | formule validée par chaque école, jeux de tests, brouillon et validation humaine |
| Paiement mobile non accessible techniquement ou contractuellement | saisie manuelle d'une référence au départ ; intégration seulement après accord et test |
| Support terrain coûteux | formation standard, documentation, limites de service et mesure du coût par école |

## 11. Limites du prototype dans ce dépôt

Le dossier `ecole/app/` est une démonstration statique. Il n'a ni authentification, ni sauvegarde serveur, ni partage multi-utilisateur, ni chiffrement applicatif, ni intégration Mobile Money. Le stockage du navigateur peut être lu ou supprimé par la personne qui utilise l'appareil. **N'y inscris aucune information réelle d'élève, de parent ou de paiement.**
