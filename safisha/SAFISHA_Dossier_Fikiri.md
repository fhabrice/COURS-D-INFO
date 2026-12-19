# SAFISHA — Dossier de soumission à la plateforme FIKIRI

> **Objet :** faire cartographier SAFISHA sur **fikiri.co** (plateforme nationale d'innovation / ODD du PNUD-RDC) et la présenter au **Festival de l'Innovation FIKIRI (FIF)**.
> **Porteur :** établissement **LINKSMARTECH** (nom d'usage : LK TECH) — Goma, Nord-Kivu · énergie renouvelable & assainissement.
> **Porteur de la solution :** Fabrice Nzarubara Habimana, **Directeur Technique et exploitant** de l'établissement **LINKSMARTECH** (entreprise individuelle).
> **Identification légale :** RCCM **CD/GOM/RCCM/24-A-02698** du 15/10/2024 · NIF **E2588955Y** · 010, Av. de la Conférence, Q. Kyeshero, Goma · www.linksmartec.com
> **Source :** `SAFISHA_Pitch.pdf` (novembre 2026, 13 pages) + `SAFISHA_Plan_Budgetaire.xlsx`.
> **Règle de rédaction :** tous les chiffres viennent du pitch ; ceux marqués **⚠ à sourcer** doivent être vérifiés/justifiés avant l'envoi (le comité FIKIRI et les bailleurs demandent des sources) — voir [`soumission/sources_et_hypotheses.md`](soumission/sources_et_hypotheses.md).

---

## 1. Champs de la fiche — version à copier-coller

### Nom de la solution
```
SAFISHA — collecte de déchets à la demande, géolocalisée et récompensée
```

### Accroche (une phrase, ≤ 160 caractères)
```
« Safisha ! » : un clic géolocalisé pour faire collecter ses déchets à Goma — et des ÉCO-POINTS ×3 pour chaque kilo de plastique déposé.
```

### Résumé (≈ 480 caractères, pour les champs « description courte »)
```
SAFISHA est le premier service de collecte de déchets à la demande et géolocalisé de Goma. Le citoyen ouvre la carte, appuie sur « Collecter », envoie type de déchet + photo : un collecteur est notifié, la tournée est suivie jusqu'à la preuve photo de collecte. Chaque kilo déposé rapporte des ÉCO-POINTS (×3 pour le plastique), échangeables en airtime, mobile money ou réductions partenaires. Opéré par LK TECH, SAFISHA combine application, logistique, centre de tri et emplois de proximité.
```

### Catégorie / secteur
```
Environnement & assainissement · Économie circulaire · Numérique & données urbaines · Emploi des jeunes
```

### Localisation
```
Goma, Nord-Kivu, République démocratique du Congo — 18 quartiers (phase 1) · Bukavu en phase 2
```

### ODD couverts (prioritaires puis secondaires)
| Priorité | ODD | Contribution directe |
|---|---|---|
| Principal | **ODD 11** — Villes et communautés durables | Collecte géolocalisée, points chauds cartographiés, cadre de vie |
| Principal | **ODD 12** — Consommation et production responsables | Tri à la source, valorisation PET/HDPE/métaux/carton |
| Principal | **ODD 14** — Vie aquatique | Plastique retiré du bassin versant du lac Kivu |
| Secondaire | **ODD 6** — Eau propre et assainissement | Assainissement urbain, réduction des risques hydriques |
| Secondaire | **ODD 8** — Travail décent | 40–60 emplois directs à 18 mois + intégration des ramasseurs informels |
| Secondaire | **ODD 13** — Lutte contre les changements climatiques | Moins de plastique brûlé ou enfoui, économie circulaire locale |

### Stade de maturité
```
Pré-amorçage — concept validé sur le terrain, MVP à financer (développement interne LK TECH, M1–M3 du plan d'usage des fonds)
```

### Porteur / organisation
```
Fabrice Nzarubara Habimana — Directeur Technique & exploitant
Établissement LK TECH (entreprise individuelle) — Avenue du Lac, Goma
LK TECH (Links Martech) — Avenue du Lac, Goma, Nord-Kivu, RDC
www.linksmartec.com · contact@linksmartec.com · +243 976 459 970
Trois métiers intégrés : construction · informatique · énergie renouvelable
```

### Visuel de la fiche
Deux photos de terrain sont désormais disponibles et **préférables à l'illustration** pour un dossier de candidature :

| Fichier | Légende proposée |
|---|---|
| `images/terrain_volontaires.jpg` | Travaux de terrain avec les volontaires — Goma, Nord-Kivu |
| `images/chantier_rn2.jpg` | Chantier de modernisation et asphaltage de la RN2 (116 km) |
| `images/safisha_card.png` | Illustration de secours (visuel de carte, sans photo réelle) |

> ⚠ **Relire les légendes** : elles décrivent ce que montrent les photos (mobilisation de volontaires sur un site ; chantier de travaux publics). Si la scène ou le chantier a un intitulé officiel différent, l'ajuster — une légende fausse se retourne contre le candidat en entretien.

---

## 2. Présentation — « À propos de la solution »

> Champ long de la fiche FIKIRI. Texte prêt à coller (≈ 2 200 caractères).

**SAFISHA (« Nettoyez ! » en swahili) transforme la collecte de déchets en service urbain de base, commandé en un clic et payé en retour au citoyen.**

Goma produit environ **500 tonnes de déchets par jour**, dont plus de **15 % de plastiques (plus de 75 t/jour)**. Une grande partie finit dans les caniveaux, les parcelles vides et le bassin du **lac Kivu** ; le taux d'assainissement national est estimé à **20 %**. Il n'existe aujourd'hui **aucun point de collecte fiable et géolocalisé**, donc aucun suivi, aucune donnée, aucune incitation.

SAFISHA répond par quatre gestes :
1. **Cliquer** — le citoyen ouvre la carte de Goma et appuie sur « Collecter » ;
2. **Géolocaliser** — type de déchets + photo ; les coordonnées GPS partent au back-office ;
3. **Suivre** — notification push/SMS « collecteur en route », puis « collecté » avec **preuve photo** ;
4. **ÉCO-POINTER** — points crédités, **×3 sur le plastique**, échangeables en crédit téléphonique, **mobile money (M-Pesa, Orange Money, Airtel Money)**, réductions chez des commerçants partenaires ou lots mensuels.

Techniquement, l'application fonctionne **en mode hors-ligne**, propose un canal **SMS/USSD** pour les téléphones simples, une interface **français/swahili**, un **back-office de tournées et de pesées** et une **API partenaires**. Le dispositif est opéré par **LK TECH**, qui assure en interne l'application et la cybersécurité, les kits solaires des points de collecte et les infrastructures de tri : la solution est donc **réalisable sans dépendance externe critique**.

Au-delà de la collecte, **SAFISHA Services** propose la main-d'œuvre à la demande (ménage, jardinage, déménagement, petits travaux), réservable journalièrement ou mensuellement, payée en mobile money, avec une commission de 15–20 % : chaque agent remonte aussi les déchets vers le tri. Le projet vise **40 à 60 emplois directs à 18 mois** et l'**intégration des ramasseurs informels** dans une chaîne de valeur traçable.

Le modèle est **rentable dès l'An 1** (revenus d'abonnements, contrats B2B, vente de recyclables, sponsoring, services), ce qui permet à l'impact environnemental de se financer lui-même plutôt que de dépendre indéfiniment d'une subvention.

---

## 3. « Le défi » — problème résolu

> Second champ long de la fiche FIKIRI.

Le défi n'est pas seulement de ramasser des déchets : c'est de faire tenir ensemble **quatre acteurs qui ne se parlent pas** — le ménage qui produit, le collecteur informel qui ramasse, la filière recyclage qui achète, et la ville qui ne dispose ni de données ni de moyens de contrôle.

| Constat | Ordre de grandeur | Ce que cela bloque |
|---|---|---|
| Déchets produits à Goma | ~500 t/jour → ~180 000 t/an | Saturation des exutoires, brûlage sauvage |
| Part de plastiques | > 15 % → > 75 t/jour | Pollution du lac Kivu, caniveaux bouchés, inondations |
| Production par ménage | ~3 kg/jour *(Univ. de Goma, Himbi — 2023)* ⚠ à sourcer | Aucune redevance ni service fiable côté ménage |
| Taux d'assainissement national | ~20 % | Risques sanitaires : choléra, fièvre typhoïde, maladies hydriques |
| Quartiers concernés | 18, du lac aux zones denses | Pas de carte des points chauds, pas de priorisation |
| Points de collecte géolocalisés | **aucun** | Pas de suivi, pas de preuve, pas de donnée exploitable |

Les conséquences sont connues : **pollution du lac Kivu**, **risques sanitaires** (choléra et maladies hydriques), **dégradation du cadre de vie** qui freine le tourisme et l'activité économique, et **absence totale de données** utilisables par la ville, les chercheurs et les bailleurs.

---

## 4. Fonctionnement et innovation

**Parcours utilisateur (4 étapes)** — Cliquer → Géolocaliser → Suivre → ÉCO-POINTER.

**Ce qui est nouveau à Goma :**
- **La preuve** : chaque collecte est horodatée, géolocalisée et photographiée. C'est ce qui manque au ramassage informel comme au service municipal.
- **L'incitation systématique** : le plastique devient une **monnaie d'échange** (×3 points), avec bonus de volume (1 kg / 5 kg / 10 kg), challenges de quartier, classement mensuel et parrainage.
- **L'inclusion** : mode hors-ligne, SMS/USSD, français/swahili — la solution n'exclut ni les téléphones simples ni les zones à faible connectivité.
- **La donnée urbaine** : cartographie des points chauds, tonnages, délais, coût par collecte — utilisable par la ville, les universités et les programmes des bailleurs.
- **L'intégration verticale** : application + tricycles/camion + local de tri + kits solaires + recyclables revendus, portés par une entreprise qui a déjà les trois métiers en interne.

**ÉCO-POINTS — mécanique et sortie**

| Mécanique | Sortie des points |
|---|---|
| ×3 points par kilo de plastique | Crédit téléphonique (airtime) |
| Bonus de volume : 1 kg · 5 kg · 10 kg | Mobile money : M-Pesa · Orange Money · Airtel Money |
| Challenges de quartier & classement mensuel | Réductions partenaires : boutiques, hôtels, écoles, santé |
| Parrainage d'un voisin | Lots mensuels : paniers, kits d'hygiène, fournitures |

> *« Jeter proprement paie ! »* — le plastique devient une monnaie d'échange pour le citoyen.

---

## 5. Impact et indicateurs

**Impact attendu (à 18 mois)**

| Axe | Effet visé | Indicateur de suivi |
|---|---|---|
| Santé | Moins de déchets éparpillés, moins de foyers d'infection (choléra, typhoïde) | Points chauds assainis / quartier, incidents signalés |
| Environnement | Plastique retiré des rues et du bassin du lac Kivu | **Tonnes de plastique collectées** (KPI cœur) |
| Emploi | 40–60 emplois directs + intégration des ramasseurs informels | Emplois créés, revenus moyens des collecteurs |
| Données | Cartographie des points chauds pour la ville, les chercheurs, les bailleurs | Collectes/semaine, délai → collecte, coût par collecte |
| Ménages | Service régulier, traçable, récompensé | **Abonnés actifs**, rétention mensuelle ≥ 85 % |

**Cibles opérationnelles :** 3 quartiers en pilote (M4–M6), 18 quartiers + centre de tri (M7–M12), **4 000 abonnés** (M13–M18) ; **délai de collecte < 48 h**.

---

## 6. Modèle économique

| Source de revenus | Prix / hypothèse | Cible |
|---|---|---|
| Abonnements ménages | 2–5 USD/mois (ARPU retenu : **3 USD/mois**) | 5 850 abonnés moyens en An 3 |
| Contrats B2B | 30–500 USD/mois (hôtels, écoles, cliniques, entreprises) | Portefeuille récurrent |
| Publics & ONG | Accords ville, projets assainissement, protection du lac Kivu | Conventions pluriannuelles |
| Vente de recyclables | PET, HDPE, métaux, carton | 15 k → 60 k → **150 k USD** sur 3 ans |
| Sponsoring & publicité | Marques, opérateurs télécom (app + promotion plastique) | Campagnes saisonnières |
| Services & ménage (SAFISHA Services) | Journalier ou mensuel, commission **15–20 %** | 4 catégories d'offres |

**Prévisionnel (hypothèses du pitch, impôts non modélisés)**

| Rubrique | An 1 | An 2 | An 3 |
|---|---|---|---|
| Recettes | 75 000 $ | 255 000 $ | 610 000 $ |
| Charges | 67 800 $ | 211 200 $ | 497 000 $ |
| Résultat | **+7 200 $** | **+43 800 $** | **+113 000 $** |
| Marge nette | 10 % | 17 % | 19 % |

Rentabilité dès l'An 1 · *break-even* mensuel dès M3 · résultat cumulé **+164 000 $** fin An 3 · déficit de trésorerie maximal **−3 000 $** en M2, couvert par le seed.
⚠ Ces hypothèses doivent être présentées comme telles (elles sont explicitement « à confirmer en due diligence » dans le pitch) : joindre `SAFISHA_Plan_Budgetaire.xlsx`.

---

## 7. Demande à FIKIRI — ce que le projet sollicite

**1. Une expérimentation terrain accompagnée (cœur de la valeur FIKIRI).**
FIKIRI sait financer et encadrer des pilotes à petite échelle avant passage à l'échelle. SAFISHA propose un pilote **3 quartiers / 6 mois**, avec mesure d'impact indépendante (tonnes, abonnés, délai, rétention) et critères de sortie clairs.

**2. La mise en relation avec les partenaires de l'écosystème.**
Bailleurs et institutions (PNUD-RDC, ANADEC, GIZ, Enabel, Fondation Roi Baudouin), opérateurs de mobile money, acheteurs de recyclables, autorités urbaines de Goma.

**3. L'accès au réseau régional Est.**
Le pôle Est de l'écosystème FIKIRI est ancré à Goma : c'est l'échelle naturelle pour valider, documenter et répliquer SAFISHA à Bukavu, puis dans d'autres villes.

**4. La visibilité et la crédibilité.**
Une fiche cartographiée sur fikiri.co et une présentation au FIF donnent au projet une **caution technique et institutionnelle** utile face aux investisseurs privés.

**Financement recherché par ailleurs :** levée *seed* de **150 000 USD sur 18 mois**

| Poste | Montant | Part |
|---|---|---|
| Application & plateforme (MVP, back-office, carte, SMS, maintenance 6 mois) | 37 500 $ | 25 % |
| Équipement & logistique (3 tricycles, camion, local de tri, kit solaire, broyeur) | 52 500 $ | 35 % |
| Équipe & fonctionnement (salaires 6 mois, frais généraux, imprévus) | 37 500 $ | 25 % |
| Marketing & adoption (ambassadeurs, radio, amorçage ÉCO-POINTS) | 15 000 $ | 10 % |
| Juridique & réglementaire (marque SAFISHA/INAPI, comptabilité, assurances) | 7 500 $ | 5 % |

**Échéancier 18 mois :** M1–M3 structuration & MVP · M4–M6 pilote 3 quartiers · M7–M12 18 quartiers & centre de tri · M13–M18 4 000 abonnés.

---

## 8. Équipe et capacités de mise en œuvre

**Fabrice Nzarubara Habimana, Directeur Technique et exploitant de l'établissement LINKSMARTECH (entreprise individuelle, RCCM CD/GOM/RCCM/24-A-02698),** porte la solution. Son profil combine **génie civil / travaux** et **développement d'outils numériques** : c'est exactement l'intersection dont SAFISHA a besoin (une app de collecte adossée à un métier d'infrastructures et de logistique).

**Équipe projet**

| Membre | Fonction | Périmètre sur SAFISHA |
|---|---|---|
| **Fabrice Nzarubara Habimana** | Directeur Technique & exploitant, LINKSMARTECH — porteur de la solution · Master en hydraulique et environnement, licence en informatique et génie civil, 8 ans d'expérience IT | Vision, partenariats, exécution du pilote, relation bailleurs |
| **Esther Bwira Hangi** | Financière · licence en comptabilité (ISC), caisse et stage professionnel à la CADECO | Budget, trésorerie, coût par collecte, reporting aux bailleurs |
| **Guillain Chetebo** | Logisticien | Tournées, tricycles et camion, équipements, points de collecte, centre de tri |
| **Bienfait Bahati** | Marketeur | Adoption des ménages, mécanique ÉCO-POINTS, communication et partenaires |

> **Point d'entrée à exploiter** : Fabrice est **Lead Formateur à Un Jour Nouveau (Goma)** depuis 2023 — or la documentation FIKIRI cite « Hub Un Jour Nouveau » comme ambassadeur du **pôle Est** de l'écosystème. À mentionner explicitement dans le message de soumission (⚠ vérifier qu'il s'agit bien de la même structure) : c'est un lien direct avec l'équipe qui instruit les dossiers de la région.
>
> Quatre fonctions couvertes — direction, finances, logistique, marché — c'est exactement le quatuor qu'un comité cherche avant de financer un pilote. 

LK TECH (Links Martech), Goma — Avenue du Lac — est un opérateur multi-métiers :

| Métier | Rôle dans SAFISHA |
|---|---|
| **Informatique** | Application, back-office, cybersécurité développés **en interne** |
| **Énergie renouvelable** | Kits solaires pour les points de collecte et le tri hors-réseau |
| **Construction** | Local de tri, bacs et infrastructures réalisés en interne |

Cette intégration verticale réduit le risque d'exécution : pas de prestataire critique pour l'app, l'énergie ou le génie civil. **40 à 60 emplois directs à 18 mois**, avec priorité aux jeunes du quartier pour SAFISHA Services.

**Forme juridique : entreprise individuelle sous forme d'établissement**

LK TECH n'est pas une société : c'est un **établissement** exploité par une personne physique,
**Fabrice Nzarubara Habimana**. Ce que cela change concrètement dans le dossier :

| Point | Ce que cela implique |
|---|---|
| Dénomination | Nom commercial déclaré au RCCM : **LINKSMARTECH**. À écrire « **Établissement LINKSMARTECH (LK TECH)** » sur la fiche, les factures et les conventions — jamais « SARL ». |
| Immatriculation | **RCCM CD/GOM/RCCM/24-A-02698** depuis le **15/10/2024** (greffe CD-GOM-01-2024-A-002698) · **NIF E2588955Y**. |
| Objet déclaré | **Assainissement** et **travaux hydrauliques** y figurent explicitement, ainsi que technologie et innovation, finance numérique et formation : la collecte de déchets entre dans l'objet social. |
| Titre du porteur | Ni gérant (SARL) ni directeur général (SA) : le terme exact est **exploitant**. Formulation retenue : **« Directeur Technique & exploitant »**. |
| Personnalité morale | L'établissement **n'a pas de patrimoine distinct** de celui de l'exploitant : responsabilité **illimitée**. |
| Signature | « Établissement LINKSMARTECH, RCCM CD/GOM/RCCM/24-A-02698, NIF E2588955Y, représenté par son exploitant, Fabrice Nzarubara Habimana ». |
| Gouvernance | Pas d'assemblée ni de conseil : la décision est celle de l'exploitant. Esther, Guillain et Bienfait sont des **collaborateurs**, à formaliser par contrat ou lettre de mission. |
| Financement | Un établissement **ne peut pas céder d'actions ni entrer au capital**. Un investisseur en *equity* exigera une **SARL** : c'est la limite à connaître avant toute levée. |
| Continuité | L'activité peut être **transmise** par cession de fonds de commerce (ou apport en nature) vers une SARL, sans repartir de zéro : c'est la voie propre si la levée se concrétise. |
| Bailleurs et marchés | L'établissement peut contracter, à condition d'avoir **RCCM, ID Nat., NIF et un compte bancaire au nom de l'établissement**. |

**Recommandation** : déposer la fiche FIKIRI au nom de l'**établissement LINKSMARTECH** — c'est le titulaire réel (RCCM et NIF actifs), et une entreprise individuelle est parfaitement recevable par le PNUD pour un pilote et des marchés. La question de la SARL ne se pose qu'au moment où un investisseur veut entrer au capital (ou si un bailleur l'exige explicitement).

**Références terrain (pièces à joindre)**

| Référence | Ce qu'elle démontre pour SAFISHA |
|---|---|
| Travaux de terrain avec les volontaires (Goma) | Capacité à mobiliser et encadrer une équipe, y compris des volontaires de quartier, sur un site réel |
| Chantier de modernisation et asphaltage de la RN2 (116 km) | Maîtrise des travaux publics : terrassement, engins, sécurité EPI, suivi de chantier en zone urbaine dense |

Ces deux références répondent à l'objection classique des comités (« avez-vous déjà exécuté ? ») : elles ne prouvent pas la collecte de déchets, mais elles prouvent la **capacité opérationnelle** — engins, équipes, sécurité, reporting — qui est le vrai facteur de risque d'un pilote.

> **CV joints au dossier : Fabrice et Esther uniquement** ([`cv/`](cv/README.md)), établis à partir de leurs CV réels. Guillain et Bienfait sont présentés par leur fonction, sans pièce individuelle. À compléter avant envoi : statut juridique de LK TECH (RCCM, ID Nat., NIF), références chiffrées des chantiers (maître d'ouvrage, montant, durée), lettres d'intention des partenaires pilotes. Les comités FIKIRI/PNUD évaluent systématiquement la capacité de l'équipe.

---

## 9. Concurrence et positionnement

- **Ramasseurs informels** : aucun point de collecte stable, aucune traçabilité, revenus irréguliers → SAFISHA les **intègre** au lieu de les affronter.
- **Service municipal** : sous-équipé, sans outil de suivi → SAFISHA apporte la **donnée** qui manque à la ville.
- **RecycleMoi** (recyclage) et **Ecoki** (Kinshasa) : positionnés sur le recyclage ou hors de la région → SAFISHA est le **premier service de collecte géolocalisée avec preuve de suivi et récompense systématique du plastique** à Goma.

**Pourquoi maintenant :** taux d'assainissement national ~20 % (besoin massif et durable) · le plastique est un **gisement revendable** qui finance lui-même l'incitation · smartphone et mobile money en forte croissance à l'Est de la RDC.

---

## 10. Pitch de 60 secondes (FIF, partenaires, bailleurs)

> À Goma, 500 tonnes de déchets sont produites chaque jour — et il n'existe aucun point de collecte fiable et géolocalisé. Résultat : du plastique dans le lac Kivu, des caniveaux bouchés, du choléra, et aucune donnée pour agir.
>
> SAFISHA, c'est un clic. J'ouvre la carte, j'appuie sur « Collecter », j'envoie une photo : un collecteur est notifié, je suis la tournée jusqu'à la preuve photo. Et chaque kilo de plastique me rapporte des ÉCO-POINTS — trois fois plus pour le plastique — que je transforme en crédit téléphonique, en mobile money ou en réductions chez des partenaires.
>
> Derrière l'application, il y a une entreprise de Goma, LK TECH, qui construit elle-même l'app, les kits solaires des points de tri et le local de tri. Nous visons 40 à 60 emplois directs à 18 mois, en intégrant les ramasseurs informels.
>
> Le modèle est rentable dès la première année : abonnements ménages, contrats B2B, vente de recyclables. Nous cherchons 150 000 dollars pour 18 mois, et un pilote de 6 mois sur 3 quartiers — avec FIKIRI, pour mesurer, prouver, puis passer à l'échelle à Bukavu.
>
> **« Safisha ! » — Nettoyez Goma, un clic à la fois.**

---

## 11. Questions probables du comité — réponses courtes

**« Pourquoi les gens paieraient-ils, alors que jeter est gratuit ? »**
Parce qu'aujourd'hui « gratuit » signifie surtout *pas de service* : les déchets restent devant la parcelle, dans le caniveau, ou sont brûlés. SAFISHA vend un service régulier avec preuve et un retour tangible (ÉCO-POINTS, airtime, mobile money). L'abonnement B2C (2–5 USD/mois) est complété par le B2B et par la revente du plastique : trois moteurs de revenus, pas un seul.

**« Quel est votre vrai avantage face aux ramasseurs informels ? »**
La traçabilité et la régularité. Nous ne les remplaçons pas : nous leur donnons des tournées optimisées, un revenu mobile money et une couverture. C'est aussi ce qui rend le projet socialement acceptable dans les quartiers.

**« Avez-vous déjà des utilisateurs ? »**
Non : le MVP est financé par le seed (M1–M3). Ce qui existe déjà, c'est la capacité de le construire en interne (LK TECH), le diagnostic de terrain sur 18 quartiers et les accords à formaliser avec les partenaires de tri. ⚠ *À ajuster avec la réalité du terrain : si des tests, pilotes ou lettres d'intention existent, les mettre en avant dès la première ligne.*

**« Comment garantissez-vous la qualité de la collecte ? »**
Preuve photo horodatée + géolocalisée, notation des collecteurs, back-office de pesées, KPI mensuels (délai < 48 h, coût par collecte, rétention ≥ 85 %).

**« Et l'assainissement réglementaire ? »**
Enregistrement de la marque (INAPI), comptabilité et assurances prévus dans le seed ; conventions à formaliser avec la ville et les services techniques. ⚠ Préciser le cadre légal applicable à la collecte de déchets à Goma.

**« Pourquoi 150 000 USD et pas moins ? »**
Parce que la collecte est un métier d'actifs : 35 % du seed part en équipement (tricycles, camion, local de tri, broyeur, solaire). En dessous, on ne peut pas tenir la promesse des 48 h sur 18 quartiers.

**« Quelle réplicabilité ? »**
Le trio application + tournées + tri est indépendant de la ville : Bukavu en phase 2, puis les capitales provinciales. Les données et le back-office sont mutualisables.

---

## 12. Modèles de messages

**E-mail de soumission / de contact (FIKIRI, pôle Est, partenaires)**

> **Objet : Soumission de solution — SAFISHA, collecte de déchets géolocalisée à Goma (LK TECH)**
>
> Madame, Monsieur,
>
> Nous souhaitons soumettre à la plateforme FIKIRI la solution **SAFISHA**, portée par LK TECH à Goma : une collecte de déchets **à la demande, géolocalisée et récompensée** (ÉCO-POINTS ×3 sur le plastique), avec preuve photo de chaque collecte.
>
> Le contexte est documenté : environ 500 tonnes de déchets par jour à Goma, plus de 15 % de plastiques, un taux d'assainissement national estimé à 20 %, et aucun point de collecte géolocalisé. SAFISHA apporte le service, la traçabilité et la donnée, avec un modèle rentable dès la première année (abonnements, B2B, vente de recyclables) et 40 à 60 emplois directs visés à 18 mois.
>
> Nous recherchons un **pilote accompagné de 6 mois sur 3 quartiers**, ainsi que des mises en relation avec les partenaires de l'écosystème (bailleurs, opérateurs mobile money, filière recyclage, autorités urbaines). Une levée *seed* de 150 000 USD sur 18 mois est par ailleurs en cours.
>
> Vous trouverez ci-joint la fiche solution (2 pages) et le pitch deck. Nous restons disponibles pour un échange à votre convenance.
>
> Bien cordialement,
> **Fabrice Nzarubara Habimana, Directeur Technique & exploitant** — Établissement LINKSMARTECH (RCCM CD/GOM/RCCM/24-A-02698 · NIF E2588955Y), Avenue du Lac, Goma, Nord-Kivu, RDC
> +243 976 459 970 · contact@linksmartec.com · www.linksmartec.com

**Message court (WhatsApp / LinkedIn, ≤ 500 caractères)**

> Bonjour [Prénom], je porte SAFISHA (LK TECH, Goma) : la collecte de déchets à la demande, géolocalisée, avec preuve photo et ÉCO-POINTS ×3 sur le plastique. 500 t/jour à Goma, aucun point de collecte géolocalisé aujourd'hui. Nous cherchons un pilote de 6 mois sur 3 quartiers via FIKIRI. Puis-je vous envoyer la fiche de 2 pages ? Merci !

---

## 13. Check-list avant envoi

> Le paquet complet, l'ordre des pièces et les messages d'envoi sont dans [`soumission/`](soumission/README.md).

- [ ] **Compte créé** sur `fikiri.co` (bouton « Proposer une solution ») et, si l'appel est encore ouvert, sur `festival.fikiri.co/rejoindre/innovateur`.
- [x] **Photos de terrain** fournies (`images/terrain_volontaires.jpg`, `images/chantier_rn2.jpg`) — relire les légendes.
- [ ] **Fiche 3 pages** (`SAFISHA_Fiche_Solution.pdf`) prête à joindre (accroche + solution / impact + économie / références terrain).
- [ ] **Accord écrit** des personnes reconnaissables sur les photos avant diffusion publique (droit à l'image).
- [ ] **Pitch deck** renommé `SAFISHA_Pitch_LKTECH_2026-12.pdf` (éviter « novembre 2026 » si vous envoyez en décembre).
- [ ] **Budget** `SAFISHA_Plan_Budgetaire.xlsx` — vérifier que les chiffres correspondent au deck (recettes 75 k / 255 k / 610 k).
- [ ] **Sources** ajoutées pour : 500 t/jour, > 15 % plastique, 3 kg/ménage/jour, 20 % assainissement, 780 000 habitants.
- [ ] **Équipe** : noms, rôles, CV courts ou LinkedIn.
- [x] **Statut juridique** : RCCM CD/GOM/RCCM/24-A-02698 (15/10/2024) et NIF E2588955Y fournis.
- [ ] **Extrait du RCCM** à demander au greffe (la déclaration fournie n'est pas un extrait) + **ID Nationale** de l'exploitant.
- [ ] **Dépôt de marque INAPI** pour « SAFISHA » (prévu au poste juridique du seed).
- [ ] **Structure demain** : établissement vs SARL — à trancher uniquement si un investisseur veut entrer au capital (voir § 8).
- [ ] **Lettres d'intention** éventuelles : mairie de Goma, hôtels/écoles pilotes, acheteur de recyclables, opérateur mobile money.
- [ ] **Cohérence des chiffres** : le pitch indique 5 850 abonnés moyens en An 3 et 610 k USD de CA — vérifier le calcul (abonnements + B2B + recyclables).
- [ ] **Contact unique** désigné pour répondre aux sollicitations (e-mail + WhatsApp).
- [ ] **Fiche d'identification** de l'établissement remplie : [`soumission/fiche_identification_etablissement.md`](soumission/fiche_identification_etablissement.md).
- [ ] **Au moins une lettre d'intention** signée : [`soumission/lettres_intention/`](soumission/lettres_intention/README.md).
- [ ] **Mail d'envoi** prêt : [`soumission/mail_soumission.md`](soumission/mail_soumission.md).
- [ ] **Aucun frais** : FIKIRI/PNUD ne facturent jamais une candidature (voir §14).

---

## 14. Sécurité et bonnes pratiques

- **Aucun paiement.** Le PNUD, les VNU et les organisateurs du FIF ne demandent **jamais** de frais de candidature, de dossier, de formation ou d'entretien. Toute sollicitation de ce type est une tentative d'escroquerie : ne pas y donner suite.
- **Vérifier les liens.** N'utiliser que les domaines officiels : `fikiri.co`, `festival.fikiri.co`, `club.fikiri.org`, `undp.org`, `app.unv.org`.
- **Interlocuteurs.** Les « facilitateurs » qui promettent une sélection contre rémunération n'existent pas dans ce dispositif.
- **Données sensibles.** Ne transmettre ni pièces d'identité scannées ni coordonnées bancaires dans un premier message : seulement si un partenaire institutionnel le demande via un canal officiel et documenté.

---

*Dossier préparé à partir du pitch SAFISHA (novembre 2026). Les ordres de grandeur issus du pitch sont conservés tels quels et signalés « à sourcer » lorsqu'ils doivent être étayés avant soumission.*
