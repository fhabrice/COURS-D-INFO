import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, calculer, geometrie } from '../js/calculs.js';
import { camera, projetter, boitesProjet, renduSVG3D, DEG } from '../js/visu3d.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

test('caméra : base orthonormée (c, r, u)', () => {
  const cam = camera(Math.PI / 4, 28 * DEG);
  for (const v of [cam.c, cam.r, cam.u]) {
    assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-12, 'vecteurs unitaires');
  }
  assert.ok(Math.abs(dot(cam.c, cam.r)) < 1e-12);
  assert.ok(Math.abs(dot(cam.c, cam.u)) < 1e-12);
  assert.ok(Math.abs(dot(cam.r, cam.u)) < 1e-12);
});

test('projection : conservation des distances² et z vers le haut', () => {
  const cam = camera(0.7, 0.5);
  const p = [3, -2, 5];
  const q = projetter(p, cam);
  assert.ok(Math.abs(q.sx ** 2 + q.sy ** 2 + q.prof ** 2 - (9 + 4 + 25)) < 1e-9, 'isométrie conservatrice');
  const haut = projetter([0, 0, 1], cam);
  const bas = projetter([0, 0, 0], cam);
  assert.ok(haut.sy < bas.sy, 'z croissant → écran vers le haut');
});

test('boîtes du projet de démonstration : 32 semelles, 32 poteaux, poutres × niveaux', () => {
  const r = calculer(structuredClone(DEFAULTS));
  const b = boitesProjet(DEFAULTS, r);
  const g = geometrie(DEFAULTS.geometrie);
  const sem = b.filter((x) => x.type === 'semelle');
  const pot = b.filter((x) => x.type === 'poteau');
  const pou = b.filter((x) => x.type === 'poutre');
  const dal = b.filter((x) => x.type === 'dalle');
  assert.equal(sem.length, g.nPoteaux);
  assert.equal(pot.length, g.nPoteaux);
  assert.equal(pou.length, g.nPoutresNiveau * DEFAULTS.geometrie.niveaux);
  assert.equal(dal.length, r.quantites.nDalles);
  // semelles sous le sol, dalles à chaque niveau, poteaux jusqu'au haut
  assert.ok(sem.every((s) => s.max[2] <= 1e-9), 'semelles sous z = 0');
  assert.ok(dal.every((d, k) => Math.abs(d.min[2] - k * DEFAULTS.geometrie.hauteurEtage) < 1e-9), 'dalles à k·H');
  assert.ok(pot.every((p) => p.max[2] > (r.quantites.nDalles - 2) * DEFAULTS.geometrie.hauteurEtage), 'poteaux atteignent les hauts niveaux');
  assert.ok(b.every((x) => x.titre && x.titre.length > 3), 'chaque boîte a une infobulle');
});

test('rendu SVG 3D : faces visibles, infobulles, dépend de l’azimut', () => {
  const r = calculer(structuredClone(DEFAULTS));
  const b = boitesProjet(DEFAULTS, r);
  const svg = renduSVG3D(b);
  assert.match(svg, /<svg viewBox=/);
  const polys = (svg.match(/<polygon/g) || []).length;
  assert.ok(polys >= b.length, `au moins la face supérieure de chaque boîte (${polys} ≥ ${b.length})`);
  assert.ok(polys <= b.length * 6);
  assert.ok(svg.includes('<title>'), 'infobulles sur les faces');
  const svg2 = renduSVG3D(b, { theta: Math.PI * 0.75, elev: 60 * DEG });
  assert.notEqual(svg, svg2, 'le rendu change avec la caméra');
  // viewBox numérique
  assert.match(svg, /viewBox="[-\d.]+ [-\d.]+ [\d.]+ [\d.]+"/);
});
