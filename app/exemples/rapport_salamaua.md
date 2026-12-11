# Rapport de prédimensionnement — Salamaua Guest House

> Référence **LKT-SGH-2026** · Salamaua (Papouasie-Nouvelle-Guinée) · généré par **Structo v1.0**
> ⚠️ **Document d'avant-projet** : à faire valider par un ingénieur structure avant toute exécution.

## 1. Plan analysé

Source : `assets/plan_salamaua.dxf` (plan Archicad 27) et `assets/plan_salamaua.png`.

8 axes X × 4 axes Y · 7 travées · 25.20 × 9.90 m · 249.5 m²/niveau · 2 niveau(x) · 32 poteaux · 25 pièces · unités : millimètres

| Donnée | Valeur |
| --- | --- |
| Grille | 1–2–3–4–5–6–7–8 × A–B–C–D |
| Travées X | 3,60 · 3,60 · 3,60 · 3,60 · 3,60 · 3,60 · 3,60 m |
| Portées Y | 4,20 · 1,50 · 4,20 m |
| Emprise | 25,20 × 9,90 m = **249,5 m²** |
| Surface totale | **499,0 m²** (2 niveaux) |
| Hauteur d'étage | 3,20 m |
| Poteaux | 32 par niveau |

## 2. Hypothèses

| Paramètre | Valeur |
| --- | --- |
| Charges permanentes hors dalle | finitions 1.2 + cloisons 1 kN/m² |
| Charges d'exploitation | chambres 2 · coursive 3 kN/m² |
| Toiture | G 0.8 · Q 0.6 kN/m² (charpente légère) |
| Combinaison ELU | 1.35 G + 1.5 Q |
| Norme de calcul | Eurocode 2 (fcd = 0,85 fck/1,5, bloc η = 1) |
| Béton / acier | C25/30 · HA 500 B |
| Sol | contrainte admissible 200 kPa · assise 1.2 m |

## 3. Dimensionnement

| Élément | Section / épaisseur | Ferraillage | Vérification |
| --- | --- | --- | --- |
| Dalle | 15 cm | Ø10 e 200 mm (393 mm²/ml) (2 nappes × 2 sens) | qᵤ = 12,53 kN/m² · M = 16,2 kNm/ml |
| Poutre file Y · 4,20 m | 20×30 cm | 2Ø16 + Ø8 e 150 mm | M = 38,4 kNm · V = 45,7 kN · V/V_Rd,s = 28 % |
| Poutre file X · 3,60 m | 20×30 cm | 2Ø14 + Ø8 e 150 mm | M = 30,3 kNm · V = 42,1 kN · V/V_Rd,s = 25 % |
| Poutre file Y · 1,50 m | 20×30 cm | 2Ø10 + Ø8 e 150 mm | M = 5,3 kNm · V = 17,7 kN · V/V_Rd,s = 10 % |
| Poteau Intérieur (12) | 25×25 cm | 4Ø16 + Ø8 e 200 mm | N_Ed = 345 kN · N_Rd = 1 058 kN · 33 % |
| Poteau Rive (12) | 25×25 cm | 4Ø16 + Ø8 e 200 mm | N_Ed = 251 kN · N_Rd = 1 058 kN · 24 % |
| Poteau Rive (4) | 25×25 cm | 4Ø16 + Ø8 e 200 mm | N_Ed = 179 kN · N_Rd = 1 058 kN · 17 % |
| Poteau Angle (4) | 25×25 cm | 4Ø16 + Ø8 e 200 mm | N_Ed = 132 kN · N_Rd = 1 058 kN · 13 % |
| Semelle Intérieur (12) | 1,2×1,2×0,35 m | Ø10 e 200 mm (393 mm²/ml) | σ = 191 / 200 kPa |
| Semelle Rive (12) | 1,1×1,1×0,35 m | Ø10 e 200 mm (393 mm²/ml) | σ = 166 / 200 kPa |
| Semelle Rive (4) | 0,9×0,9×0,35 m | Ø10 e 200 mm (393 mm²/ml) | σ = 176 / 200 kPa |
| Semelle Angle (4) | 0,8×0,8×0,35 m | Ø10 e 200 mm (393 mm²/ml) | σ = 165 / 200 kPa |

### Méthode

- Descente de charges : 50 % des charges de dalle vers chaque direction ; quarts de panneaux pour les poteaux.
- Dalle : `h ≥ Lx/30`, `M = qᵤLx²/10`, `Aₛ = M/(0,9 d fyd)`, `Aₛ,min = 0,26 fctm/fyk·b·d`.
- Poutres : `h ≥ L/15`, `K = M/(b d² fck) ≤ 0,167`, `z = d(0,5+√(0,25−K/1,134))`, cadres avec `cot θ = 2,5`.
- Poteaux : `A_c ≥ N_Ed/(0,8 fcd + 1 % fyd)`, `N_Rd = 0,8 A_c fcd + Aₛ fyd`, élancement `h/25`.
- Semelles : `A ≥ N_ser/q_adm`, console `M = qᵤ c²/2`, nappe basse 2 sens.
- `fcd = 0,85 fck/1,5`, `fyd = fyk/1,15`.

## 4. Quantitatifs

| Poste | Quantité | Unité |
| Béton dalles | 74,8 | m³ |
| Béton poutres | 10,0 | m³ |
| Béton poteaux | 12,8 | m³ |
| Béton semelles | 13,2 | m³ |
| Béton de propreté | 2,6 | m³ |
| Acier total | 10 390 | kg |
| Coffrages | 828 | m² |
| Terrassement | 96,0 | m³ |
| Ratios | 0,22 m³/m² · 20,8 kg/m² | SHON |

## 5. Devis estimatif (USD)

| Poste | Quantité | P.U. | Montant |
| Béton armé C25/30 prêt à l'emploi, fourni et mis en œuvre | 110,8 m³ | 190,00 | 21 057 |
| Aciers HA 500 B, façonnage et pose | 10 389,5 kg | 1,80 | 18 701 |
| Coffrages et étaiements (dalles, poutres, poteaux, semelles) | 828,0 m² | 22,00 | 18 217 |
| Fouilles en rigole / semelles, remblai et évacuation | 96,0 m³ | 14,00 | 1 344 |
| Béton de propreté sous semelles | 2,6 m³ | 160,00 | 421 |
| Charpente + couverture (toiture légère) | 249,5 m² | 55,00 | 13 721 |
| Maçonnerie & cloisons | 499,0 m² | 45,00 | 22 453 |
| Menuiseries, vitrages & quincaillerie | 499,0 m² | 60,00 | 29 938 |
| Plomberie & sanitaires (25 salles d’eau) | 499,0 m² | 75,00 | 37 422 |
| Électricité & courants faibles | 499,0 m² | 45,00 | 22 453 |
| Peinture, revêtements & finitions | 499,0 m² | 55,00 | 27 443 |

| Agrégat | Montant |
| --- | --- |
| Sous-total gros œuvre | 59 740 USD |
| Sous-total général | 213 170 USD |
| Aléas (10 %) | 21 317 USD |
| Honoraires (8 %) | 18 759 USD |
| TVA (0 %) | 0 USD |
| **TOTAL** | **253 246 USD** |
| Coût au m² SHON | **508 USD/m²** |

Les prix unitaires sont des valeurs indicatives, modifiables dans l'application.

## 6. Limites

Vent, séisme, contreventement, stabilité d'ensemble, poinçonnement, flambement détaillé, tassements,
enrobage au feu et détails d'exécution **ne sont pas calculés**. Ce document sert uniquement à
chiffrer et comparer rapidement des variantes en phase d'esquisse.
