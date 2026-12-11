import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, calculer } from '../js/calculs.js';
import { renduDiagrammeMT, reactionAppui } from '../js/diagrammes.js';

test('réaction d’appui = V = qL/2 pour chaque famille', () => {
  const r = calculer(structuredClone(DEFAULTS));
  assert.ok(r.poutres.length > 0);
  for (const p of r.poutres) {
    assert.equal(reactionAppui(p), p.V);
    assert.ok(Math.abs(p.V - (p.q * p.portee) / 2) < 1e-9, 'V = qL/2');
  }
});

test('diagramme M/T : SVG cohérent avec les tableaux', () => {
  const r = calculer(structuredClone(DEFAULTS));
  const p = r.poutres[0];
  const svg = renduDiagrammeMT(p);
  assert.match(svg, /<svg viewBox=/);
  assert.ok((svg.match(/<polygon/g) || []).length >= 3, 'aires M, T et appuis');
  const f1 = (v) => v.toFixed(1).replace('.', ',');
  const f2 = (v) => v.toFixed(2).replace('.', ',');
  assert.ok(svg.includes(`M = ${f1(p.M)} kNm`), 'label M = valeur tableau');
  assert.ok(svg.includes(`T = ${f1(p.V)} kN`), 'label T = valeur tableau');
  assert.ok(svg.includes(`L = ${f2(p.portee)} m`), 'label portée');
  assert.ok(svg.includes(`q = ${f2(p.q)} kN/ml`), 'label charge');
});
