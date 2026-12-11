/* Génère des exemples de livrables à partir du moteur de calcul.
   Usage : node scripts/generer-exemples.mjs                                  */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, calculer } from '../js/calculs.js';
import { readFileSync } from 'node:fs';
import { lireDXF } from '../js/dxf.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'exemples');
mkdirSync(OUT, { recursive: true });

const dxf = readFileSync(join(ROOT, 'assets/plan_salamaua.dxf'), 'utf8');
const plan = lireDXF(dxf);
const donnees = structuredClone(DEFAULTS);
donnees.geometrie = { ...donnees.geometrie, ...plan.geometrie };
const r = calculer(donnees);
const q = r.quantites, d = r.devis;
const f = (v, n = 1) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n }).format(v);
const nCsv = (v, digits = 2) => Number(v).toFixed(digits).replace('.', ',');

/* ------------------------------------------------------------------ CSV */
const sep = ';';
const L = [
  ['STRUCTO — DEVIS ESTIMATIF (avant-projet)'],
  ['Projet', donnees.projet.nom], ['Référence', donnees.projet.reference],
  ['Surface SHON (m²)', nCsv(q.surfaceTotale)], ['Devise', donnees.projet.devise], [],
  ['Lot', 'Poste', 'Détail', 'Quantité', 'Unité', 'P.U.', 'Montant'],
];
for (const l of [...d.lignes, ...d.complementaires]) L.push([l.lots, l.poste || l.libelle, l.detail || (l.base === 'emprise' ? 'Emprise au sol' : 'SHON'), nCsv(l.quantite), l.unite, nCsv(l.pu), nCsv(l.total)]);
L.push([], ['', 'Sous-total gros œuvre', '', '', '', '', nCsv(d.sousTotalGO)],
  ['', 'Sous-total général', '', '', '', '', nCsv(d.sousTotal)],
  ['', `Aléas (${donnees.options.aleas} %)`, '', '', '', '', nCsv(d.aleas)],
  ['', `Honoraires (${donnees.options.honoraires} %)`, '', '', '', '', nCsv(d.honoraires)],
  ['', `TVA (${donnees.options.tva} %)`, '', '', '', '', nCsv(d.tva)],
  ['', 'TOTAL', '', '', '', '', nCsv(d.total)]);
writeFileSync(join(OUT, 'devis_salamaua.csv'), '\uFEFF' + L.map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(sep)).join('\r\n'), 'utf8');

/* ------------------------------------------------------------- Rapport MD */
const tab = (lignes) => lignes.map((l) => `| ${l.join(' | ')} |`).join('\n');
const md = `# Rapport de prédimensionnement — ${donnees.projet.nom}

> Référence **${donnees.projet.reference}** · ${donnees.projet.lieu} · généré par **Structo v1.0**
> ⚠️ **Document d'avant-projet** : à faire valider par un ingénieur structure avant toute exécution.

## 1. Plan analysé

Source : \`assets/plan_salamaua.dxf\` (plan Archicad 27) et \`assets/plan_salamaua.png\`.

${plan.resume}

| Donnée | Valeur |
| --- | --- |
| Grille | ${donnees.geometrie.axesX.join('–')} × ${donnees.geometrie.axesY.join('–')} |
| Travées X | ${donnees.geometrie.traveesX.map((v) => f(v, 2)).join(' · ')} m |
| Portées Y | ${donnees.geometrie.porteesY.map((v) => f(v, 2)).join(' · ')} m |
| Emprise | ${f(r.geo.longueur, 2)} × ${f(r.geo.largeur, 2)} m = **${f(r.geo.surface)} m²** |
| Surface totale | **${f(q.surfaceTotale)} m²** (${donnees.geometrie.niveaux} niveaux) |
| Hauteur d'étage | ${f(donnees.geometrie.hauteurEtage, 2)} m |
| Poteaux | ${r.geo.nPoteaux} par niveau |

## 2. Hypothèses

| Paramètre | Valeur |
| --- | --- |
| Charges permanentes hors dalle | finitions ${donnees.charges.finitions} + cloisons ${donnees.charges.cloisons} kN/m² |
| Charges d'exploitation | chambres ${donnees.charges.exploitation} · coursive ${donnees.charges.circulation} kN/m² |
| Toiture | G ${donnees.charges.toitureG} · Q ${donnees.charges.toitureQ} kN/m² (charpente légère) |
| Combinaison ELU | ${donnees.charges.gammaG} G + ${donnees.charges.gammaQ} Q |
| Norme de calcul | ${donnees.norme === 'BAEL' ? 'BAEL 91 (fcd = fck/1,5, bloc η = 0,75, classes Bxx)' : 'Eurocode 2 (fcd = 0,85 fck/1,5, bloc η = 1)'} |
| Béton / acier | ${donnees.norme === 'BAEL' ? `B${Math.round(donnees.materiaux.fck / 0.85)} (fck ${donnees.materiaux.fck} MPa) · Fe E50 (${donnees.materiaux.fyk} MPa)` : `C${donnees.materiaux.fck}/${donnees.materiaux.fck + 5} · HA ${donnees.materiaux.fyk} B`} |
| Sol | contrainte admissible ${donnees.sol.portance} kPa · assise ${donnees.sol.profondeur} m |

## 3. Dimensionnement

| Élément | Section / épaisseur | Ferraillage | Vérification |
| --- | --- | --- | --- |
| Dalle | ${f(r.dalle.h * 100, 0)} cm | ${r.dalle.treillis.texte} (2 nappes × 2 sens) | qᵤ = ${f(r.dalle.qu, 2)} kN/m² · M = ${f(r.dalle.M, 1)} kNm/ml |
${tab(r.poutres.map((p) => [`Poutre file ${p.direction} · ${f(p.portee, 2)} m`, p.texteSection, `${p.section.barres.texte} + ${p.section.cadre.texte}`, `M = ${f(p.M, 1)} kNm · V = ${f(p.V, 1)} kN · V/V_Rd,s = ${f(p.section.utilisation * 100, 0)} %`]))}
${tab(r.poteaux.map((p) => [`Poteau ${p.type} (${p.nombre})`, p.sectionTexte, `${p.barres.texte} + ${p.cadres}`, `N_Ed = ${f(p.nEd, 0)} kN · N_Rd = ${f(p.nRd, 0)} kN · ${f(p.utilisation * 100, 0)} %`]))}
${tab(r.semelles.map((s) => [`Semelle ${s.type} (${s.nombre})`, s.sectionTexte, s.treillis.texte, `σ = ${f(s.contrainte, 0)} / ${donnees.sol.portance} kPa${s.risqueChevauchement ? ' · ⚠ radier à étudier' : ''}`]))}

### Méthode

- Descente de charges : 50 % des charges de dalle vers chaque direction ; quarts de panneaux pour les poteaux.
- Dalle : \`h ≥ Lx/30\`, \`M = qᵤLx²/10\`, \`Aₛ = M/(0,9 d fyd)\`, \`Aₛ,min = 0,26 fctm/fyk·b·d\`.
- Poutres : \`h ≥ L/15\`, \`K = M/(b d² fck) ≤ 0,167\`, \`z = d(0,5+√(0,25−K/1,134))\`, cadres avec \`cot θ = 2,5\`.
- Poteaux : \`A_c ≥ N_Ed/(0,8 fcd + 1 % fyd)\`, \`N_Rd = 0,8 A_c fcd + Aₛ fyd\`, élancement \`h/25\`.
- Semelles : \`A ≥ N_ser/q_adm\`, console \`M = qᵤ c²/2\`, nappe basse 2 sens.
- \`fcd = 0,85 fck/1,5\`, \`fyd = fyk/1,15\`.

## 4. Quantitatifs

${tab([
  ['Poste', 'Quantité', 'Unité'],
  ['Béton dalles', f(q.betonDalles), 'm³'],
  ['Béton poutres', f(q.betonPoutres), 'm³'],
  ['Béton poteaux', f(q.betonPoteaux), 'm³'],
  ['Béton semelles', f(q.betonSemelles), 'm³'],
  ['Béton de propreté', f(q.betonProprete), 'm³'],
  ['Acier total', f(q.acierTotal, 0), 'kg'],
  ['Coffrages', f(q.coffrageTotal, 0), 'm²'],
  ['Terrassement', f(q.terrassement), 'm³'],
  ['Ratios', `${f(q.betonParM2, 2)} m³/m² · ${f(q.acierParM2, 1)} kg/m²`, 'SHON'],
])}

## 5. Devis estimatif (${donnees.projet.devise})

${tab([
  ['Poste', 'Quantité', 'P.U.', 'Montant'],
  ...d.lignes.map((l) => [l.poste, `${f(l.quantite)} ${l.unite}`, f(l.pu, 2), f(l.total, 0)]),
  ...d.complementaires.map((l) => [l.libelle, `${f(l.quantite)} m²`, f(l.pu, 2), f(l.total, 0)]),
])}

| Agrégat | Montant |
| --- | --- |
| Sous-total gros œuvre | ${f(d.sousTotalGO, 0)} ${donnees.projet.devise} |
| Sous-total général | ${f(d.sousTotal, 0)} ${donnees.projet.devise} |
| Aléas (${donnees.options.aleas} %) | ${f(d.aleas, 0)} ${donnees.projet.devise} |
| Honoraires (${donnees.options.honoraires} %) | ${f(d.honoraires, 0)} ${donnees.projet.devise} |
| TVA (${donnees.options.tva} %) | ${f(d.tva, 0)} ${donnees.projet.devise} |
| **TOTAL** | **${f(d.total, 0)} ${donnees.projet.devise}** |
| Coût au m² SHON | **${f(d.coutM2, 0)} ${donnees.projet.devise}/m²** |

Les prix unitaires sont des valeurs indicatives, modifiables dans l'application.

## 6. Limites

Vent, séisme, contreventement, stabilité d'ensemble, poinçonnement, flambement détaillé, tassements,
enrobage au feu et détails d'exécution **ne sont pas calculés**. Ce document sert uniquement à
chiffrer et comparer rapidement des variantes en phase d'esquisse.
`;
writeFileSync(join(OUT, 'rapport_salamaua.md'), md, 'utf8');
writeFileSync(join(OUT, 'rapport_data.json'), JSON.stringify({ donnees, plan, resultats: r, genereLe: new Date().toISOString() }, null, 2), 'utf8');
console.log('✓ Exemples générés dans app/exemples/ : devis_salamaua.csv, rapport_salamaua.md, rapport_data.json');
