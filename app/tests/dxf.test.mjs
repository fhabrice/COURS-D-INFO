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

/* --------------------------------------------------- DXF synthétiques --- */
function construireDXF({ insunits = null, entites = [], blocs = [] } = {}) {
  const L = [];
  const push = (...v) => L.push(...v.map(String));
  push(0, 'SECTION', 2, 'HEADER');
  if (insunits !== null) push(9, '$INSUNITS', 70, insunits);
  push(0, 'ENDSEC');
  if (blocs.length) {
    push(0, 'SECTION', 2, 'BLOCKS');
    for (const [nom, corps] of blocs) push(0, 'BLOCK', 8, '0', 2, nom, ...corps, 0, 'ENDBLK');
    push(0, 'ENDSEC');
  }
  push(0, 'SECTION', 2, 'ENTITIES', ...entites.flat(), 0, 'ENDSEC', 0, 'EOF');
  return L.join('\n');
}
const ligne = (x1, y1, x2, y2, couche = 'AXES') => [0, 'LINE', 8, couche, 10, x1, 20, y1, 11, x2, 21, y2];
const txt = (contenu, x, y, couche = 'TEXTES', h = 250) => [0, 'TEXT', 8, couche, 10, x, 20, y, 40, h, 1, contenu];
const mtxt = (contenu, x, y, couche = 'TEXTES', h = 350) => [0, 'MTEXT', 8, couche, 10, x, 20, y, 40, h, 1, contenu];
const carre = (x0, y0, c, couche = 'POTEAUX') =>
  [0, 'LWPOLYLINE', 8, couche, 70, 1, 90, 4, 10, x0, 20, y0, 10, x0 + c, 20, y0, 10, x0 + c, 20, y0 + c, 10, x0, 20, y0 + c];

/** Grille 3×3 (travées 3,6 m · portées 4,20 / 1,50 m) + 9 poteaux + titre. */
function planMinimal({ unite = null, coucheAxes = 'AXES', couchePoteaux = 'POTEAUX', titulaire = txt } = {}) {
  const xs = [0, 3.6, 7.2], ys = [0, 4.2, 5.7];
  const ent = [];
  for (const x of xs) ent.push(ligne(x, 0, x, 5.7, coucheAxes));
  for (const y of ys) ent.push(ligne(0, y, 7.2, y, coucheAxes));
  for (const x of xs) for (const y of ys) ent.push(carre(x - 0.125, y - 0.125, 0.25, couchePoteaux));
  ent.push(titulaire('PLAN DE NIVEAU (RDC · +0.000 · 20.3 m2)', -1, 7, 'TEXTES', 350));
  ent.push(txt('G-01', 1, 1));
  return construireDXF({ insunits: unite, entites: ent });
}

test('calques français + unités mètres ($INSUNITS=6) : grille convertie en mm', () => {
  const plan = lireDXF(planMinimal({ unite: 6 }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.equal(plan.diagnostics.unite, 'mètres');
  assert.equal(plan.diagnostics.echelle, 1000);
  assert.deepEqual(plan.geometrie.traveesX, [3.6, 3.6]);
  assert.deepEqual(plan.geometrie.porteesY, [4.2, 1.5]);
  assert.equal(plan.meta.nbPoteaux, 9);
  assert.equal(plan.meta.nbPieces, 1);
  assert.equal(plan.geometrie.niveaux, 1);
});

test('sans $INSUNITS : les petites coordonnées sont déduites en mètres', () => {
  const plan = lireDXF(planMinimal({ unite: null }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.equal(plan.diagnostics.unite, 'mètres');
  assert.deepEqual(plan.geometrie.traveesX, [3.6, 3.6]);
});

test('titres MTEXT et pièces « RM 101 » reconnus', () => {
  const xs = [0, 3.6], ys = [0, 4.2];
  const ent = [];
  for (const x of xs) ent.push(ligne(x, 0, x, 4.2));
  for (const y of ys) ent.push(ligne(0, y, 3.6, y));
  ent.push(mtxt('FIRST FLOOR PLAN (LEVEL 02 · +3.200 · 15.1 m2)', -1, 6));
  ent.push(txt('RM 101', 0.5, 0.5));
  const plan = lireDXF(construireDXF({ insunits: 6, entites: ent }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.equal(plan.meta.nbPieces, 1);
  assert.equal(plan.meta.pieces[0].nom, 'RM 101');
  assert.equal(plan.geometrie.niveaux, 1);
  assert.equal(plan.meta.altitudes[0], 3.2);
});

test('poteaux placés via INSERT de bloc (translation + échelle)', () => {
  const corps = carre(0, 0, 0.25, 'POTEAUX');
  const ent = [];
  for (const x of [0, 3.6]) for (const y of [0, 4.2]) {
    ent.push(ligne(x, 0, x, 4.2, 'GRID'));
    ent.push([0, 'INSERT', 8, '0', 2, 'POTEAU', 10, x, 20, y, 41, 1, 42, 1, 50, 0]);
  }
  ent.push(ligne(0, 0, 7.2, 0, 'GRID'), ligne(0, 4.2, 7.2, 4.2, 'GRID'));
  const plan = lireDXF(construireDXF({ insunits: 6, entites: ent, blocs: [['POTEAU', corps]] }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.equal(plan.meta.nbPoteaux, 4);
});

test('plan sans grille exploitable : ok=false + diagnostic des calques', () => {
  const ent = [];
  for (let i = 0; i < 6; i++) ent.push(ligne(i * 30, 0, i * 30, 120, 'MOBILIER'));
  ent.push(txt('RIEN', 5, 5));
  const plan = lireDXF(construireDXF({ insunits: 4, entites: ent }));
  assert.ok(plan, 'le fichier doit être reconnu comme DXF');
  assert.equal(plan.ok, false);
  assert.match(plan.message, /Grille d’axes introuvable/);
  assert.match(plan.message, /MOBILIER/);
  assert.ok(Array.isArray(plan.diagnostics.calques) && plan.diagnostics.calques.length >= 1);
});

test('sans calque d’axes : grille déduite des poteaux', () => {
  const xs = [0, 3.6, 7.2], ys = [0, 4.2, 5.7];
  const ent = [];
  for (const x of xs) for (const y of ys) ent.push(carre(x - 0.125, y - 0.125, 0.25, 'POTEAUX'));
  // segments trop courts pour servir de grille (mobilier), en mètres
  for (let i = 0; i < 6; i++) ent.push(ligne(i * 0.03, 0, i * 0.03, 0.12, 'MOBILIER'));
  ent.push(txt('PLAN DE NIVEAU (RDC · +0.000 · 20.3 m2)', -1, 7, 'TEXTES', 350));
  const plan = lireDXF(construireDXF({ insunits: 6, entites: ent }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.deepEqual(plan.geometrie.traveesX, [3.6, 3.6]);
  assert.deepEqual(plan.geometrie.porteesY, [4.2, 1.5]);
  assert.equal(plan.meta.nbPoteaux, 9);
  assert.ok(plan.diagnostics.hypothese.some((h) => /poteau/i.test(h)),
    'hypothèse poteaux attendue : ' + plan.diagnostics.hypothese.join(' | '));
});

test('grille dessinée en XLINE (lignes infinies)', () => {
  const xs = [0, 3.6, 7.2], ys = [0, 4.2, 5.7];
  const ent = [];
  for (const x of xs) ent.push([0, 'XLINE', 8, 'AXES', 10, x, 20, 0, 11, 0, 21, 1]);
  for (const y of ys) ent.push([0, 'XLINE', 8, 'AXES', 10, 0, 20, y, 11, 1, 21, 0]);
  ent.push(txt('PLAN DE NIVEAU (RDC · +0.000 · 20.3 m2)', -1, 7, 'TEXTES', 350));
  const plan = lireDXF(construireDXF({ insunits: 6, entites: ent }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.deepEqual(plan.geometrie.traveesX, [3.6, 3.6]);
  assert.deepEqual(plan.geometrie.porteesY, [4.2, 1.5]);
});

test('grille légèrement pivotée (2°) toujours détectée', () => {
  const a = (2 * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  const rot = (x, y) => [x * c - y * sn, x * sn + y * c];
  const ent = [];
  for (const x of [0, 3.6, 7.2]) { const [x1, y1] = rot(x, 0), [x2, y2] = rot(x, 5.7); ent.push(ligne(x1, y1, x2, y2, 'AXES')); }
  for (const y of [0, 4.2, 5.7]) { const [x1, y1] = rot(0, y), [x2, y2] = rot(7.2, y); ent.push(ligne(x1, y1, x2, y2, 'AXES')); }
  ent.push(txt('PLAN DE NIVEAU (RDC · +0.000 · 20.3 m2)', -1, 9, 'TEXTES', 350));
  const plan = lireDXF(construireDXF({ insunits: 6, entites: ent }));
  assert.ok(plan && plan.ok, plan?.message);
  assert.equal(plan.geometrie.traveesX.length, 2);
  assert.equal(plan.geometrie.porteesY.length, 2);
});
