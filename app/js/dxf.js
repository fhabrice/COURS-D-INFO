/* ============================================================================
   STRUCTO — Lecteur de plan DXF (sans dépendance)
   ----------------------------------------------------------------------------
   Lit uniquement les entités utiles au prédimensionnement :
     A-GRID     : lignes d'axes + bulles (repères 1,2,… / A,B,…)
     A-COLS     : poteaux (LWPOLYLINE carrées)
     A-WALL-EXT : enveloppe extérieure
     A-TEXT     : titres de niveaux, altitudes, surfaces, noms de pièces
   Le plan d'exemple contient DEUX niveaux dessinés côte à côte ; on isole
   automatiquement le premier groupe d'axes (le plus à gauche).
   ========================================================================== */

function paires(texte) {
  const lignes = texte.replace(/\r/g, '').split('\n');
  const out = [];
  for (let i = 0; i + 1 < lignes.length; i += 2) {
    out.push([lignes[i].trim(), lignes[i + 1].trim()]);
  }
  return out;
}

function sections(p) {
  const res = [];
  let courante = null;
  for (let i = 0; i < p.length; i++) {
    const [code, val] = p[i];
    if (code === '0' && val === 'SECTION') {
      courante = { nom: '', contenu: [] };
      if (p[i + 1] && p[i + 1][0] === '2') courante.nom = p[i + 1][1];
      continue;
    }
    if (code === '0' && val === 'ENDSEC') {
      if (courante) res.push(courante);
      courante = null;
      continue;
    }
    if (courante) courante.contenu.push([code, val]);
  }
  return res;
}

function entites(p) {
  const sec = sections(p).find((s) => s.nom === 'ENTITIES');
  if (!sec) return [];
  const out = [];
  let e = null;
  for (const [code, val] of sec.contenu) {
    if (code === '0') {
      if (e) out.push(e);
      e = { type: val, codes: {} };
      continue;
    }
    if (!e) continue;
    (e.codes[code] ||= []).push(val);
  }
  if (e) out.push(e);
  for (const x of out) {
    x.couche = (x.codes['8'] || ['0'])[0];
    x.texte = (x.codes['1'] || [''])[0];
    x.num = (k, def = 0) => Number((x.codes[k] || [def])[0]);
    x.liste = (k) => (x.codes[k] || []).map(Number);
  }
  return out;
}

const uniques = (a, tol = 1) => {
  const s = [...a].sort((x, y) => x - y);
  const out = [];
  for (const v of s) if (!out.length || Math.abs(v - out[out.length - 1]) > tol) out.push(v);
  return out;
};

/** Sépare les groupes d'axes de plusieurs plans dessinés côte à côte. */
function premierGroupe(vals, ecart = 5000) {
  const u = uniques(vals);
  if (!u.length) return [];
  const groupes = [[u[0]]];
  for (let i = 1; i < u.length; i++) {
    if (u[i] - u[i - 1] > ecart) groupes.push([]);
    groupes[groupes.length - 1].push(u[i]);
  }
  // on garde le groupe contenant le plus d'axes, puis le plus à gauche
  groupes.sort((a, b) => b.length - a.length || a[0] - b[0]);
  return groupes[0];
}

function diffs(axes) {
  const d = [];
  for (let i = 1; i < axes.length; i++) d.push(Math.round((axes[i] - axes[i - 1]) / 10) / 100); // mm → m, 1 cm
  return d;
}

function bounding(e) {
  const xs = e.liste('10'), ys = e.liste('20');
  if (!xs.length) return null;
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/**
 * @param {string} texte contenu du fichier .dxf
 * @returns {object|null} géométrie exploitable par le moteur de calcul
 */
export function lireDXF(texte) {
  const E = entites(paires(texte));
  if (!E.length) return null;

  // ---- axes -----------------------------------------------------------------
  const lignesGrille = E.filter((e) => e.couche === 'A-GRID' && e.type === 'LINE');
  const verticales = lignesGrille
    .filter((e) => Math.abs(e.num('10') - e.num('11')) < 1)
    .map((e) => e.num('10'));
  const horizontales = lignesGrille
    .filter((e) => Math.abs(e.num('20') - e.num('21')) < 1)
    .map((e) => e.num('20'));
  const axesXmm = premierGroupe(verticales);
  // Les deux niveaux sont dessinés côte à côte et partagent les mêmes Y :
  // on ne regroupe les horizontales que si les plans sont empilés (> 10 m d'écart).
  const axesYmm = premierGroupe(horizontales, 10000);
  if (axesXmm.length < 2 || axesYmm.length < 2) return null;
  const xmin = axesXmm[0], xmax = axesXmm[axesXmm.length - 1];
  const ymin = axesYmm[0], ymax = axesYmm[axesYmm.length - 1];

  // ---- repères de grille ----------------------------------------------------
  const textesGrille = E.filter((e) => e.couche === 'A-GRID' && e.type === 'TEXT');
  const axesX = textesGrille
    .filter((e) => /^\d+$/.test(e.texte) && e.num('10') >= xmin - 200 && e.num('10') <= xmax + 200)
    .sort((a, b) => a.num('10') - b.num('10')).map((e) => e.texte);
  const axesY = textesGrille
    .filter((e) => /^[A-Z]$/.test(e.texte) && e.num('10') < xmin)
    .sort((a, b) => a.num('20') - b.num('20')).map((e) => e.texte);

  // ---- niveaux / altitudes / surfaces --------------------------------------
  const titres = E.filter((e) => e.couche === 'A-TEXT' && /FLOOR PLAN/i.test(e.texte));
  const altitudes = titres.map((t) => {
    const m = t.texte.match(/\+\s*([\d.]+)/);
    return m ? Number(m[1]) : null;
  }).filter((v) => v !== null);
  let hauteurEtage = 3.2;
  if (altitudes.length >= 2) hauteurEtage = Math.abs(altitudes[1] - altitudes[0]);
  const niveaux = Math.max(1, titres.length || altitudes.length);
  const surfaceMatch = titres[0]?.texte.match(/([\d.]+)\s*m2/i);
  const surfaceNiveauDXF = surfaceMatch ? Number(surfaceMatch[1]) : null;

  // ---- poteaux --------------------------------------------------------------
  const poteaux = E.filter((e) => e.couche === 'A-COLS' && e.type === 'LWPOLYLINE')
    .map(bounding).filter(Boolean)
    .filter((b) => b.x0 >= xmin - 400 && b.x1 <= xmax + 400 && b.y0 >= ymin - 400 && b.y1 <= ymax + 400);
  const taille = poteaux.length ? Math.round((poteaux[0].x1 - poteaux[0].x0) / 10) / 100 : 0.25; // m
  const positionsPoteaux = poteaux.map((b) => ({
    x: Math.round(((b.x0 + b.x1) / 2 - xmin) / 10) / 100,
    y: Math.round(((b.y0 + b.y1) / 2 - ymin) / 10) / 100,
  }));

  // ---- enveloppe extérieure -------------------------------------------------
  const murs = E.filter((e) => e.couche === 'A-WALL-EXT' && e.type === 'LWPOLYLINE')
    .map(bounding).filter(Boolean).filter((b) => b.x0 >= xmin - 1000 && b.x1 <= xmax + 1000);
  const enveloppe = murs.length ? {
    x0: Math.min(...murs.map((m) => m.x0)), y0: Math.min(...murs.map((m) => m.y0)),
    x1: Math.max(...murs.map((m) => m.x1)), y1: Math.max(...murs.map((m) => m.y1)),
  } : null;

  // ---- pièces ---------------------------------------------------------------
  const textes = E.filter((e) => e.couche === 'A-TEXT' && e.type === 'TEXT');
  const decalageNiveau2 = titres.length > 1
    ? Math.round((titres[1].num('10') - titres[0].num('10')) / 10) / 100 : 0; // m
  const pieces = textes.filter((e) => /^[A-Z]+-\d{2}$/.test(e.texte.trim())).map((e) => {
    const niveau = decalageNiveau2 && e.num('10') > xmin + (decalageNiveau2 * 1000) / 2 ? 2 : 1;
    const xBrut = (e.num('10') - xmin) / 1000 - (niveau === 2 ? decalageNiveau2 : 0);
    return {
      nom: e.texte.trim(),
      x: Math.round(xBrut * 100) / 100,
      y: Math.round(((e.num('20') - ymin) / 1000) * 100) / 100,
      niveau,
    };
  });

  const traveesX = diffs(axesXmm).map((v) => Math.max(0.1, v));
  const porteesY = diffs(axesYmm).map((v) => Math.max(0.1, v));
  const longueur = traveesX.reduce((a, b) => a + b, 0);
  const largeur = porteesY.reduce((a, b) => a + b, 0);

  return {
    geometrie: {
      traveesX, porteesY, niveaux,
      hauteurEtage: Math.round(hauteurEtage * 100) / 100,
      dalleToiture: false,
      axesX: axesX.length === axesXmm.length ? axesX : axesXmm.map((_, i) => String(i + 1)),
      axesY: axesY.length === axesYmm.length ? axesY : axesYmm.map((_, i) => String.fromCharCode(65 + i)),
      surfaceNiveauDXF,
      source: 'Plan DXF importé',
    },
    meta: {
      nbEntites: E.length,
      nbPoteaux: positionsPoteaux.length,
      taillePoteau: taille,
      nbPieces: pieces.length,
      axesXmm, axesYmm, positionsPoteaux, pieces, enveloppe,
      longueur, largeur, surfaceCalculee: Math.round(longueur * largeur * 10) / 10,
      altitudes, decalageNiveau2, titres: titres.map((t) => t.texte),
    },
    resume: `${axesXmm.length} axes X × ${axesYmm.length} axes Y · ${traveesX.length} travées · ${longueur.toFixed(2)} × ${largeur.toFixed(2)} m · ${Math.round(longueur * largeur * 10) / 10} m²/niveau · ${niveaux} niveau(x) · ${positionsPoteaux.length} poteaux · ${pieces.length} pièces`,
  };
}
