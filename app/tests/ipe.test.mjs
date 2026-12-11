import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGUE_IPE, MRd, VRd, Wpl, flecheIPE, dimensionnerIPE, FY_DEFAUT } from '../js/ipe.js';

test('catalogue IPE : 18 tailles croissantes EN 10034, bornes IPE 80 → IPE 600', () => {
  assert.equal(CATALOGUE_IPE.length, 18);
  assert.equal(CATALOGUE_IPE[0].nom, 'IPE 80');
  assert.equal(CATALOGUE_IPE[17].nom, 'IPE 600');
  for (let i = 1; i < CATALOGUE_IPE.length; i++) {
    assert.ok(CATALOGUE_IPE[i].h > CATALOGUE_IPE[i - 1].h, `hauteur croissante à l'index ${i}`);
  }
  // quelques valeurs de référence EN 10034
  const ipe300 = CATALOGUE_IPE.find((s) => s.nom === 'IPE 300');
  assert.equal(ipe300.h, 300);
  assert.equal(ipe300.kg, 42.2);
  assert.equal(ipe300.W, 557.1);
});

test('résistances EC3 : IPE 300 f_y 355 → M_Rd ≈ 223 kNm, V_Rd ≈ 396 kN', () => {
  const s = CATALOGUE_IPE.find((x) => x.nom === 'IPE 300');
  assert.ok(Math.abs(Wpl(s) - 629.5) < 1, `W_pl ≈ 1,13 W_el = ${Wpl(s).toFixed(1)} cm³`);
  const mrd = MRd(s, 355);
  assert.ok(mrd > 215 && mrd < 230, `M_Rd = ${mrd.toFixed(1)} kNm`);
  const vrd = VRd(s, 355);
  assert.ok(vrd > 380 && vrd < 410, `V_Rd = ${vrd.toFixed(0)} kN`);
  // flèche de contrôle : IPE 300, 20 kN/m sur 6 m → δ ≈ 19,2 mm
  const d = flecheIPE(s, 20, 6);
  assert.ok(d > 15 && d < 25, `δ = ${d.toFixed(1)} mm`);
});

test('dimensionnement : petite charge — la flèche gouverne les petites sections', () => {
  // M = 5 kNm et V = 5 kN passent dès IPE 80, mais δ = 31 mm > L/250 = 12 mm
  // → le plus petit profil satisfaisant les 3 critères est l'IPE 120 (δ ≈ 8 mm).
  const res = dimensionnerIPE({ M: 5, V: 5, portee: 3, qSLS: 5 });
  assert.ok(res, 'une section convient');
  assert.equal(res.section, 'IPE 120');
  assert.ok(res.tauxM <= 1 && res.tauxV <= 1 && res.tauxFleche <= 1);
  assert.ok(res.mrd >= 5 && res.vrd >= 5);
  assert.equal(res.kg, 10.4);
});

test('dimensionnement : cas réaliste gouverné par la flèche — la section échouée est écartée', () => {
  // M = 100 kNm, V = 60 kN, L = 6 m, q_SLS = 15 kN/m → IPE 270 (flèche de l'IPE 240 dépasserait L/250)
  const res = dimensionnerIPE({ M: 100, V: 60, portee: 6, qSLS: 15 });
  assert.ok(res, 'une section convient');
  assert.ok(['IPE 240', 'IPE 270', 'IPE 300'].includes(res.section), `section retenue : ${res.section}`);
  assert.ok(res.tauxM <= 1 && res.tauxV <= 1 && res.tauxFleche <= 1, 'tous les taux ≤ 100 %');
  assert.ok(res.fleche <= res.flecheLim, `δ = ${res.fleche.toFixed(1)} ≤ ${res.flecheLim.toFixed(1)} mm`);
  // la section précédente doit échouer à au moins un critère (logique « plus petite »)
  const idx = CATALOGUE_IPE.findIndex((s) => s.nom === res.section);
  if (idx > 0) {
    const prec = CATALOGUE_IPE[idx - 1];
    const echec = MRd(prec) < 100 || VRd(prec) < 60 || flecheIPE(prec, 15, 6) > 6000 / 250;
    assert.ok(echec, `la section précédente ${prec.nom} doit échouer`);
  }
});

test('hors catalogue : effort énorme → null (> IPE 600)', () => {
  assert.equal(dimensionnerIPE({ M: 5000, V: 2000, portee: 12, qSLS: 80 }), null);
  assert.equal(FY_DEFAUT, 355);
});
