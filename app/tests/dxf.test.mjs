import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireDXF } from '../js/dxf.js';
import { calculer, DEFAULTS, geometrie } from '../js/calculs.js';

const texte = readFileSync(new URL('../assets/plan_salamaua.dxf', import.meta.url), 'utf8');

test('lecture du plan DXF fourni', () => {
  const plan = lireDXF(texte);
  assert.ok(plan, 'le DXF doit être décodé');
  assert.equal(plan.geometrie.traveesX.length, 7);
  assert.equal(plan.geometrie.traveesX[0], 3.6);
  assert.deepEqual(plan.geometrie.porteesY, [4.2, 1.5, 4.2]);
  assert.equal(plan.geometrie.niveaux, 2);
  assert.equal(plan.geometrie.hauteurEtage, 3.2);
  assert.equal(plan.meta.nbPoteaux, 32);
  assert.equal(plan.meta.nbPieces, 25);
  assert.equal(plan.meta.surfaceCalculee, 249.5);
  assert.equal(plan.geometrie.surfaceNiveauDXF, 249.5);
  assert.deepEqual(plan.geometrie.axesX, ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.deepEqual(plan.geometrie.axesY, ['A', 'B', 'C', 'D']);
});

test('la géométrie importée alimente le moteur de calcul', () => {
  const plan = lireDXF(texte);
  const d = structuredClone(DEFAULTS);
  d.geometrie = plan.geometrie;
  const r = calculer(d);
  assert.equal(geometrie(d.geometrie).surface.toFixed(1), '249.5');
  assert.ok(r.devis.total > 0);
  assert.equal(r.geo.nPoteaux, 32);
});

test('un DXF sans entités renvoie null', () => {
  assert.equal(lireDXF('0\nEOF\n'), null);
});
