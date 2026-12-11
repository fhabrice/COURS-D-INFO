import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, geometrie, calculer, dimensionnerDalle, dimensionnerPoutre, resistances, CLASSES, ACIERS, valeurProche, combinaisons } from '../js/calculs.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

test('géométrie du plan DXF : 249,5 m² par niveau, 32 poteaux', () => {
  const g = geometrie(DEFAULTS.geometrie);
  assert.equal(g.longueur.toFixed(1), '25.2');
  assert.equal(g.largeur.toFixed(1), '9.9');
  assert.equal(g.surface.toFixed(1), '249.5');
  assert.equal(g.surfaceTotale.toFixed(1), '499.0');
  assert.equal(g.nPoteaux, 32);
  assert.equal(g.nPoutresNiveau, 52);
  assert.equal(g.longueurPoutresNiveau.toFixed(1), '180.0');
});

test('résistances de calcul EC2 pour C25/30 et HA500', () => {
  const r = resistances(DEFAULTS.materiaux);
  assert.ok(Math.abs(r.fcd - 14.1667) < 0.01);
  assert.ok(Math.abs(r.fyd - 434.78) < 0.01);
  assert.ok(r.fctm > 2.5 && r.fctm < 2.7);
});

test('dalle : épaisseur, charge ELU et ferraillage cohérents', () => {
  const dalle = dimensionnerDalle(DEFAULTS);
  assert.equal(dalle.h, 0.15);
  assert.ok(dalle.G > 5.9 && dalle.G < 6.0);   // 0,15×25 + 1,2 + 1,0
  assert.ok(dalle.qu > 12 && dalle.qu < 13);   // 1,35×5,95 + 1,5×3
  assert.ok(dalle.as >= dalle.asMin);
  assert.ok(dalle.kgM2 > 8 && dalle.kgM2 < 40);
});

test('poutre : la section augmente avec le moment', () => {
  const faible = dimensionnerPoutre(40, 30, 4.2, DEFAULTS.materiaux);
  const fort = dimensionnerPoutre(200, 120, 4.2, DEFAULTS.materiaux);
  assert.ok(fort.h * fort.b >= faible.h * faible.b);
  assert.ok(fort.as > faible.as);
  assert.ok(faible.K <= 0.167);
  assert.ok(faible.barres.as >= faible.as);
  assert.ok(faible.vRds > faible.vRdc / 2);
});

test('calcul complet : résultats finis et quantités positives', () => {
  const r = calculer(clone(DEFAULTS));
  assert.ok(Number.isFinite(r.devis.total));
  assert.ok(r.devis.total > 100000 && r.devis.total < 3000000);
  assert.ok(r.quantites.betonTotal > 100);
  assert.ok(r.quantites.acierTotal > 5000);
  assert.ok(r.quantites.coffrageTotal > 500);
  assert.ok(r.poutres.length >= 3);
  assert.ok(r.poteaux.length >= 3);
  assert.equal(r.semelles.length, r.poteaux.length);
  for (const p of r.poteaux) {
    assert.ok(p.utilisation > 0 && p.utilisation < 1.05, `utilisation poteau ${p.utilisation}`);
    assert.ok(p.a >= 0.2);
  }
  for (const s of r.semelles) assert.ok(s.contrainte <= DEFAULTS.sol.portance + 0.01);
  assert.ok(Math.abs(r.quantites.surfaceTotale - 498.96) < 0.01);
});

test('plus de niveaux ⇒ plus de béton, d’acier et un devis plus élevé', () => {
  const a = calculer(clone(DEFAULTS));
  const d = clone(DEFAULTS); d.geometrie.niveaux = 3;
  const b = calculer(d);
  assert.ok(b.quantites.betonTotal > a.quantites.betonTotal);
  assert.ok(b.quantites.acierTotal > a.quantites.acierTotal);
  assert.ok(b.devis.total > a.devis.total);
  assert.ok(b.poteaux[0].nEd > a.poteaux[0].nEd);
});

test('sol plus faible ⇒ semelles plus grandes', () => {
  const a = calculer(clone(DEFAULTS));
  const d = clone(DEFAULTS); d.sol.portance = 80;
  const b = calculer(d);
  assert.ok(b.semelles[0].B > a.semelles[0].B);
  assert.ok(b.quantites.betonSemelles > a.quantites.betonSemelles);
});

test('modifier les prix unitaires modifie le devis mais pas les quantités', () => {
  const a = calculer(clone(DEFAULTS));
  const d = clone(DEFAULTS); d.prix.beton *= 2;
  const b = calculer(d);
  assert.equal(b.quantites.betonTotal, a.quantites.betonTotal);
  assert.ok(b.devis.total > a.devis.total);
});

test('régression : une grille à une seule travée ne produit aucun NaN', () => {
  const d = clone(DEFAULTS);
  d.geometrie.traveesX = [4]; d.geometrie.porteesY = [4];
  d.geometrie.axesX = ['1', '2']; d.geometrie.axesY = ['A', 'B'];
  const r = calculer(d);
  const valeurs = [r.dalle.G, r.devis.total, r.quantites.betonTotal, r.poutres[0].M, r.semelles[0].B];
  assert.ok(valeurs.every(Number.isFinite), `valeurs invalides : ${valeurs}`);
  assert.ok(r.devis.total > 0);
});

test('régression : la plus grande travée commande l’épaisseur de dalle', () => {
  const d = clone(DEFAULTS);
  d.geometrie.traveesX = [2.5, 5, 3, 4.2];
  const dalle = dimensionnerDalle(d);
  assert.equal(dalle.Lx, 5);
  assert.ok(dalle.h >= 5 / 30);
});

test('régression : beaucoup de niveaux ⇒ poteaux et semelles plus gros', () => {
  const a = calculer(clone(DEFAULTS));
  const d = clone(DEFAULTS); d.geometrie.niveaux = 10;
  const b = calculer(d);
  assert.ok(b.poteaux[0].a > a.poteaux[0].a);
  assert.ok(b.semelles[0].B > a.semelles[0].B);
  assert.ok(b.poteaux[0].utilisation < 0.9);
});

test('désactiver les lots optionnels réduit le total', () => {
  const a = calculer(clone(DEFAULTS));
  const d = clone(DEFAULTS); d.lots.forEach((l) => (l.actif = false));
  const b = calculer(d);
  assert.ok(b.devis.total < a.devis.total);
  assert.equal(b.devis.complementaires.length, 0);
});

test('BAEL 91 : fcd sans αcc, bloc η = 0,75 et ferraillage différent de l’EC2', () => {
  const bael = { ...structuredClone(DEFAULTS.materiaux), fck: 25.5 }; // classe B30
  const rB = resistances(bael, 'BAEL');
  const rE = resistances(DEFAULTS.materiaux, 'EC2');
  assert.ok(Math.abs(rB.fcd - 25.5 / 1.5) < 0.01);        // fcd = fck/1,5 (sans 0,85)
  assert.ok(Math.abs(rE.fcd - (0.85 * 25) / 1.5) < 0.01); // fcd = 0,85 fck/1,5
  assert.equal(rB.eta, 0.75);
  assert.equal(rE.eta, 1);
  assert.equal(rB.coefPoteau, 1);
  assert.equal(rE.coefPoteau, 0.8);
  assert.equal(rB.fyd, rE.fyd); // γs identique

  const pE = dimensionnerPoutre(60, 40, 4.2, DEFAULTS.materiaux, 'EC2');
  const pB = dimensionnerPoutre(60, 40, 4.2, bael, 'BAEL');
  assert.equal(pE.norme, 'EC2');
  assert.equal(pB.norme, 'BAEL');
  assert.notEqual(pB.as, pE.as);
  assert.ok(pB.methode[0].includes('BAEL'));
});

test('BAEL 91 : calcul complet fini et devis cohérent', () => {
  const d = structuredClone(DEFAULTS);
  d.norme = 'BAEL';
  d.materiaux.fck = 0.85 * 30; // B30
  d.materiaux.fyk = 500;       // Fe E50
  const r = calculer(d);
  assert.equal(r.norme, 'BAEL');
  assert.ok(Number.isFinite(r.devis.total) && r.devis.total > 0);
  assert.ok(Number.isFinite(r.quantites.betonTotal));
  assert.ok(r.poutres.every((p) => p.section.norme === 'BAEL'));
  assert.ok(r.dalle.norme === 'BAEL');
  // fcd plus élevé sans αcc + B30 (fck 25,5) : sections au moins aussi bonnes qu’en EC2 par défaut
  const rEC2 = calculer(structuredClone(DEFAULTS));
  assert.ok(r.quantites.betonTotal > 0 && rEC2.quantites.betonTotal > 0);
});

test('Bascule de norme : classes adaptées par valeur la plus proche', () => {
  assert.equal(valeurProche(25, CLASSES.BAEL.map((c) => c.fck)), 25.5);   // C25/30 → B30
  assert.equal(valeurProche(25.5, CLASSES.EC2.map((c) => c.fck)), 25);    // B30 → C25/30
  assert.equal(valeurProche(500, ACIERS.BAEL.map((a) => a.fyk)), 500);    // B500 → Fe E50
  assert.equal(valeurProche(400, ACIERS.BAEL.map((a) => a.fyk)), 380);    // B400 → Fe E38
  assert.ok(CLASSES.BAEL.length === 6 && ACIERS.BAEL.length === 3);
});

test('flèche des poutres : contrôle ELS L/250 documenté', () => {
  const r = calculer(structuredClone(DEFAULTS));
  assert.ok(r.poutres.length > 0);
  for (const p of r.poutres) {
    assert.ok(Number.isFinite(p.fleche) && p.fleche > 0, 'flèche calculée et positive');
    assert.ok(Math.abs(p.flecheLimite - (p.portee / 250) * 1000) < 0.01, 'limite = L/250');
    assert.ok(Math.abs(p.flecheTaux - p.fleche / p.flecheLimite) < 1e-9, 'taux = δ / (L/250)');
    assert.ok(p.qS > 0 && p.qS <= p.q + 1e-9, 'charge de service ≤ ELU (γ ≥ 1)');
    assert.ok(p.methode.some((l) => l.includes('Flèche ELS')), 'détail du calcul de flèche');
  }
  // le plan de démonstration respecte la limite
  assert.ok(r.poutres.every((p) => p.flecheTaux <= 1), 'démo sans dépassement de flèche');
  // et une alerte apparaît si une poutre dépasse (grande portée + surcharge entrepôt)
  const sursize = structuredClone(DEFAULTS);
  sursize.geometrie.traveesX = [12];
  sursize.geometrie.porteesY = [9.9];
  sursize.geometrie.axesX = [1, 2];
  sursize.geometrie.axesY = ['A', 'B', 'C', 'D'];
  sursize.charges.exploitation = 10;
  const r2 = calculer(sursize);
  assert.ok(r2.poutres.some((p) => p.flecheTaux > 1), 'grande portée + surcharge → dépassement');
  assert.ok(r2.alertes.some((a) => a.includes('L/250')), 'alerte de flèche émise');
});

test('combinaisons ELU / ELS / quasi-permanent (EC0)', () => {
  const d = structuredClone(DEFAULTS);
  const dalle = dimensionnerDalle(d);
  const rows = combinaisons(d.charges, dalle);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].id, 'elu');
  assert.ok(rows[0].formule.includes('1,35') && rows[0].formule.includes('1,5'), 'γ dynamiques en décimale française');
  assert.ok(Math.abs(rows[0].valeur - (d.charges.gammaG * dalle.G + d.charges.gammaQ * dalle.Q)) < 1e-9, 'qᵤ = γG·G + γQ·Q');
  assert.equal(rows[1].id, 'els');
  assert.ok(Math.abs(rows[1].valeur - (dalle.G + dalle.Q)) < 1e-9, 'qₛ = G + Q');
  assert.equal(rows[2].id, 'qp');
  assert.ok(Math.abs(rows[2].valeur - (dalle.G + 0.3 * dalle.Q)) < 1e-9, 'quasi-permanent = G + 0,3·Q');
  assert.ok(rows.every((r) => r.nom && r.usage && r.valeur > 0), 'chaque combinaison est documentée');
});

test('charges horizontales : vent EC1 et séisme EC8 (statique équivalent)', () => {
  const r = calculer(structuredClone(DEFAULTS));
  const h = r.horizontal;
  // --- vent
  const ce = Math.min(1.4, Math.max(0.8, 0.9 + 0.02 * (h.hTot - 6)));
  assert.ok(Math.abs(h.vent.qp - (0.613 * 26 * 26 * ce) / 1000) < 1e-9, 'q_p = 0,613 vb² ce');
  assert.ok(Math.abs(h.vent.hv - h.vent.qp * h.vent.aireFacade) < 1e-9, 'H_v = q_p · A');
  assert.ok(Math.abs(h.vent.mv - (h.vent.hv * h.hTot) / 2) < 1e-9, 'M_v = H_v H/2');
  assert.ok(h.vent.ratio > 0 && h.vent.ratio < 0.3, 'vent raisonnable (% du poids)');
  // --- séisme
  const t1 = 0.075 * Math.pow(h.hTot, 0.75);
  assert.ok(Math.abs(h.seisme.t1 - t1) < 1e-12, 'T1 = 0,075 H^0,75');
  if (t1 > 0.2 && t1 <= 0.6) assert.ok(Math.abs(h.seisme.se - 2.5 * 1.0 * 1.2) < 1e-9, 'branche plateau sol B, a_g 1');
  assert.ok(Math.abs(h.seisme.ved - (h.seisme.sd * h.poids) / 9.81) < 1e-9, 'V_Ed = Sd W/g');
  assert.ok(h.seisme.ratio > 0 && h.seisme.ratio < 0.5);
  assert.ok(['ok', 'limite', 'warn'].includes(h.vent.verdict));
  assert.ok(['ok', 'limite', 'warn'].includes(h.seisme.verdict));
  assert.ok(h.vent.methode.length >= 3 && h.seisme.methode.length >= 4, 'méthodes détaillées');
  // --- monotonie : zone plus forte → efforts plus forts
  const d2 = structuredClone(DEFAULTS);
  d2.horizontal.vb = 28;
  d2.horizontal.ag = 2.0;
  const r2 = calculer(d2);
  assert.ok(r2.horizontal.vent.hv > h.vent.hv, 'vent zone 4 > zone 3');
  assert.ok(r2.horizontal.seisme.ved > h.seisme.ved, 'a_g 2,0 > 1,0');
  // --- sol tendre
  const d3 = structuredClone(DEFAULTS);
  d3.horizontal.sol = 'C';
  const r3 = calculer(d3);
  assert.equal(r3.horizontal.seisme.S, 1.5);
});
