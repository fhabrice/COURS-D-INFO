/* ============================================================================
   STRUCTO — Lecteur de plan DXF robuste (sans dépendance)
   ----------------------------------------------------------------------------
   Objectif : accepter le plus de plans possible, pas seulement le plan de démo.

   Ce qui est géré :
     · calques détectés par alias (A-GRID / GRID / AXES / TRAME / REPÈRES…,
       POTEaux / COLS / COLUMNS…, WALLS / MURS…, TEXT / TEXTES…) — insensible
       à la casse, aux tirets et aux accents ;
     · unités : $INSUNITS (mm, cm, m, pouces, pieds) sinon déduction par
       l'ordre de grandeur des coordonnées (mm vs mètres) ;
     · entités : LINE, LWPOLYLINE, TEXT, MTEXT, CIRCLE + INSERT de blocs
       (translation, échelle, rotation) ;
     · grille d'axes : calque d'axes si présent, sinon « longues lignes »
       regroupées par couverture verticale/horizontale (tolère les axes
       dessinés par segments et les plans irréguliers) ;
     · poteaux : calque de colonnes, sinon petits polygones fermés /
       cercles plausibles à l'intérieur de la grille ;
     · deux niveaux dessinés côte à côte : seul le groupe d'axes le plus à
       gauche est retenu ;
     · diagnostic détaillé (calques vus, unités, hypothèses) quand la grille
       n'est pas trouvée → l'application explique et on passe en saisie
       manuelle.
   ========================================================================== */

/* --------------------------------------------------------------- parsing */
function paires(texte) {
  const lignes = texte.replace(/\r/g, '').split('\n');
  const out = [];
  for (let i = 0; i + 1 < lignes.length; i += 2) out.push([lignes[i].trim(), lignes[i + 1].trim()]);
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

function entitesDepuis(p, nomSection) {
  const sec = sections(p).find((s) => s.nom === nomSection);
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
  return out;
}

function finaliser(e) {
  e.couche = (e.codes['8'] || ['0'])[0];
  e.texte = (e.codes['1'] || [''])[0];
  e.num = (k, def = 0) => Number((e.codes[k] || [def])[0]);
  e.liste = (k) => (e.codes[k] || []).map(Number);
  return e;
}

/* --------------------------------------------------------------- blocs */
/** Découpe la section BLOCKS en { nom → entités }. */
function lireBlocs(p) {
  const sec = sections(p).find((s) => s.nom === 'BLOCKS');
  const blocs = new Map();
  if (!sec) return blocs;
  let dansBloc = false;
  let nom = null;
  let courant = null;
  for (const [code, val] of sec.contenu) {
    if (code === '0' && val === 'BLOCK') { dansBloc = true; nom = null; courant = null; continue; }
    if (code === '0' && val === 'ENDBLK') {
      if (nom && courant) blocs.set(nom, courant);
      dansBloc = false; nom = null; courant = null;
      continue;
    }
    if (!dansBloc) continue;
    if (code === '2' && !nom) { nom = val; courant = []; continue; }
    if (code === '0') { if (courant) courant.push({ type: val, codes: {} }); continue; }
    if (courant && courant.length) {
      const e = courant[courant.length - 1];
      (e.codes[code] ||= []).push(val);
    }
  }
  return blocs;
}

const CODES_POINT = ['10', '11', '20', '21', '30', '31'];

/** Transforme une entité brute par (échelle s, rotation θ, translation t). */
function transformer(e, { sx = 1, sy = 1, rot = 0, tx = 0, ty = 0 }) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const nx = new Map();
  for (const [k, vals] of Object.entries(e.codes)) nx.set(k, [...vals]);
  const applique = (kx, ky, idx = 0) => {
    const vx = Number((nx.get(kx) || [])[idx]); const vy = Number((nx.get(ky) || [])[idx]);
    if (!Number.isFinite(vx) || !Number.isFinite(vy)) return;
    const x = sx * vx, y = sy * vy;
    (nx.get(kx))[idx] = String(tx + x * c - y * s);
    (nx.get(ky))[idx] = String(ty + x * s + y * c);
  };
  for (let i = 0; i < (nx.get('10') || []).length; i++) applique('10', '20', i);
  for (let i = 0; i < (nx.get('11') || []).length; i++) applique('11', '21', i);
  if (nx.has('40')) nx.set('40', nx.get('40').map((v) => String(Number(v) * ((Math.abs(sx) + Math.abs(sy)) / 2 || 1))));
  return { type: e.type, codes: Object.fromEntries(nx) };
}

/** Remplace les INSERT par le contenu du bloc (récursif, profondeur ≤ 3). */
function developperInserts(entites, blocs, prof = 0) {
  const out = [];
  for (const e of entites) {
    if (e.type === 'INSERT' && prof < 3) {
      const nom = (e.codes['2'] || [''])[0];
      const def = blocs.get(nom);
      if (!def) continue;
      const sx = Number((e.codes['41'] || ['1'])[0]) || 1;
      const sy = Number((e.codes['42'] || e.codes['41'] || ['1'])[0]) || 1;
      const mat = {
        sx,
        sy,
        rot: (Number((e.codes['50'] || [0])[0]) || 0) * Math.PI / 180,
        tx: Number((e.codes['10'] || [0])[0]) || 0,
        ty: Number((e.codes['20'] || [0])[0]) || 0,
      };
      const contenu = def
        .filter((b) => ['LINE', 'XLINE', 'LWPOLYLINE', 'TEXT', 'MTEXT', 'CIRCLE'].includes(b.type))
        .map((b) => transformer(b, mat));
      out.push(...developperInserts(contenu, blocs, prof + 1));
    } else if (e.type !== 'INSERT') {
      out.push(e);
    }
  }
  return out;
}

/* --------------------------------------------------------------- unités */
const ECHELLES_INSUNITS = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };
const NOMS_UNITES = { 1: 'pouces', 2: 'pieds', 4: 'millimètres', 5: 'centimètres', 6: 'mètres' };

/** Échelle vers les millimètres : $INSUNITS si présent, sinon l'ordre de grandeur. */
function resoudreUnite(header, entites) {
  const i = header.findIndex(([c, v]) => c === '9' && v === '$INSUNITS');
  if (i >= 0) {
    const code = Number(header[i + 1]?.[1]);
    if (ECHELLES_INSUNITS[code]) {
      return { echelle: ECHELLES_INSUNITS[code], unite: NOMS_UNITES[code], source: '$INSUNITS' };
    }
  }
  let max = 0;
  for (const e of entites) {
    for (const k of CODES_POINT) for (const v of e.codes[k] || []) max = Math.max(max, Math.abs(Number(v) || 0));
    for (const v of e.codes['40'] || []) max = Math.max(max, Math.abs(Number(v) || 0));
  }
  if (max > 500) return { echelle: 1, unite: 'millimètres', source: 'déduction (coordonnées grandes)' };
  return { echelle: 1000, unite: 'mètres', source: 'déduction (coordonnées petites)' };
}

function appliquerEchelle(entites, s) {
  if (s === 1) return entites;
  return entites.map((e) => {
    const codes = {};
    for (const [k, vals] of Object.entries(e.codes)) {
      codes[k] = CODES_POINT.includes(k) || k === '40' ? vals.map((v) => String((Number(v) || 0) * s)) : [...vals];
    }
    return { type: e.type, codes };
  }).map(finaliser);
}

/* --------------------------------------------------------------- calques */
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function calqueCorrespond(nom, aliases) {
  const n = norm(nom);
  return aliases.some((a) => {
    const an = norm(a);
    return n === an || n.startsWith(an + ' ') || n.endsWith(' ' + an) || n.includes(' ' + an + ' ');
  });
}

const ALIAS = {
  grille: ['a grid', 'grid', 'grille', 'grilles', 'axes', 'axe', 'axis', 'trame', 'references', 'reference', 'repere', 'reperes', 'gridlines', 'structure grid', 'structural grid', 'a axes', 'grille d axes', 'axes batiment', 'datum', 'datums'],
  colonnes: ['a cols', 'cols', 'col', 'columns', 'column', 'poteaux', 'poteau', 'colonnes', 'colonne', 'struct cols', 'piers', 'columns concrete'],
  murs: ['a wall ext', 'wall ext', 'walls', 'wall', 'murs', 'mur', 'enveloppe', 'exterior walls', 'facade', 'facades'],
  textes: ['a text', 'text', 'textes', 'texts', 'annotation', 'annotations', 'labels', 'etiquette', 'etiquettes'],
  ignorer: ['door', 'furn', 'furniture', 'sanitary', 'stair', 'glaz', 'roof', 'elev', 'sect', 'hatch', 'dimension', 'dims', 'cotation', 'plumbing', 'electric', 'mep', 'duct', 'water', 'hvac', 'electricite', 'sanitaire', 'escalier', 'menuiserie', 'couverture'],
};

/* ---------------------------------------------------------- géométrie outil */
const uniques = (a, tol = 20) => {
  const s = [...a].sort((x, y) => x - y);
  const out = [];
  for (const v of s) if (!out.length || v - out[out.length - 1] > tol) out.push(v);
  return out;
};

/** Segments (orthogonaux) extraits des entités — tolère les tracés légèrement
    pivotés (≤ ~2,3°) et les XLINE (lignes infinies, courantes pour les axes). */
function segments(entites) {
  // bornes du contenu : servent à couper les XLINE
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const e of entites) {
    for (const [kx, ky] of [['10', '20'], ['11', '21']]) {
      const xs = e.liste(kx), ys = e.liste(ky);
      for (let i = 0; i < xs.length; i++) {
        if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) continue;
        bx0 = Math.min(bx0, xs[i]); bx1 = Math.max(bx1, xs[i]);
        by0 = Math.min(by0, ys[i]); by1 = Math.max(by1, ys[i]);
      }
    }
  }
  const M = Number.isFinite(bx0) ? Math.max(1000, Math.hypot(bx1 - bx0, by1 - by0)) : 1e6;
  const vert = [], horiz = [];
  const push = (x1, y1, x2, y2, couche) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (Math.abs(dy) > 20 && Math.abs(dx) <= Math.max(5, len * 0.04)) vert.push({ x: (x1 + x2) / 2, y1: Math.min(y1, y2), y2: Math.max(y1, y2), couche });
    else if (Math.abs(dx) > 20 && Math.abs(dy) <= Math.max(5, len * 0.04)) horiz.push({ y: (y1 + y2) / 2, x1: Math.min(x1, x2), x2: Math.max(x1, x2), couche });
  };
  for (const e of entites) {
    if (e.type === 'LINE') push(e.num('10'), e.num('20'), e.num('11'), e.num('21'), e.couche);
    if (e.type === 'XLINE') {
      const bx = e.num('10'), by = e.num('20');
      let dx = e.num('11'), dy = e.num('21');
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      push(bx - dx * M, by - dy * M, bx + dx * M, by + dy * M, e.couche);
    }
    if (e.type === 'LWPOLYLINE') {
      const xs = e.liste('10'), ys = e.liste('20');
      const fermee = ((e.codes['70'] || [0])[0] & 1) === 1;
      if (fermee && xs.length) {
        const l = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
        if (l <= 1600 && h <= 1600) continue; // poteau / mobilier : ce n'est pas un axe
      }
      for (let i = 1; i < xs.length; i++) push(xs[i - 1], ys[i - 1], xs[i], ys[i], e.couche);
      if (xs.length === 2 && (e.codes['70'] || [])[0] === '1') { /* fermé mais 2 pts : ignoré */ }
    }
  }
  return { vert, horiz };
}

/**
 * Positions d'axes : regroupe les segments par position, calcule la couverture
 * (union des intervalles) et garde ceux qui couvrent ≥ 60 % de la meilleure
 * couverture — filtre le mobilier et tolère les axes dessinés en segments.
 */
function positionsAxes(segs, cle) {
  const groupes = new Map();
  for (const s of segs) {
    const pos = s[cle];
    const cleG = Math.round(pos / 20);
    if (!groupes.has(cleG)) groupes.set(cleG, []);
    groupes.get(cleG).push(s);
  }
  const calc = [];
  for (const [, liste] of groupes) {
    const bornes = liste.map((s) => (cle === 'x' ? [s.y1, s.y2] : [s.x1, s.x2])).sort((a, b) => a[0] - b[0]);
    let couv = 0, deb = bornes[0][0], fin = bornes[0][1];
    for (const [a, b] of bornes.slice(1)) {
      if (a > fin) { couv += fin - deb; deb = a; fin = b; } else fin = Math.max(fin, b);
    }
    couv += fin - deb;
    const pos = liste.reduce((s, x) => s + x[cle], 0) / liste.length;
    calc.push({ pos, couv });
  }
  if (!calc.length) return [];
  const maxCouv = Math.max(...calc.map((c) => c.couv));
  if (maxCouv < 400) return [];
  return calc.filter((c) => c.couv >= 0.6 * maxCouv).map((c) => c.pos).sort((a, b) => a - b);
}

/** Sépare les groupes d'axes de plusieurs plans dessinés côte à côte. */
function premierGroupe(vals, ecart = 5000) {
  const u = uniques(vals, 20);
  if (!u.length) return [];
  const groupes = [[u[0]]];
  for (let i = 1; i < u.length; i++) {
    if (u[i] - u[i - 1] > ecart) groupes.push([]);
    groupes[groupes.length - 1].push(u[i]);
  }
  groupes.sort((a, b) => b.length - a.length || a[0] - b[0]);
  return groupes[0];
}

const diffs = (axes) => {
  const d = [];
  for (let i = 1; i < axes.length; i++) d.push(Math.round((axes[i] - axes[i - 1]) / 10) / 100);
  return d;
};

function bounding(e) {
  const xs = e.liste('10'), ys = e.liste('20');
  if (!xs.length) return null;
  if (e.type === 'LWPOLYLINE') {
    const x1 = e.liste('11'), y1 = e.liste('21');
    const tous = [...xs, ...x1], tousY = [...ys, ...y1];
    return { x0: Math.min(...tous), y0: Math.min(...tousY), x1: Math.max(...tous), y1: Math.max(...tousY) };
  }
  if (e.type === 'CIRCLE') {
    const r = e.num('40');
    return { x0: xs[0] - r, y0: ys[0] - r, x1: xs[0] + r, y1: ys[0] + r };
  }
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/* ------------------------------------------------------- lecture complète */
/**
 * @param {string} texte contenu d'un fichier .dxf
 * @returns {object|null} { ok:true, geometrie, meta, resume, diagnostics }
 *                        { ok:false, message, diagnostics }
 *                        null si ce n'est pas un DXF exploitable
 */
export function lireDXF(texte) {
  if (typeof texte === 'string' && texte.startsWith('AutoCAD Binary DXF')) {
    return {
      ok: false,
      message: 'Ce fichier est un DXF binaire, non lisible ici. Ouvrez-le dans AutoCAD / LibreCAD et enregistrez-le en DXF ASCII (Fichier → Enregistrer sous → DXF).',
      diagnostics: { calques: [], entites: 0, unite: '?', sourceUnite: '', hypothese: [] },
    };
  }
  let p;
  try { p = paires(texte); } catch { return null; }
  const brut = entitesDepuis(p, 'ENTITIES');
  if (!brut.length) return null;

  const header = sections(p).find((s) => s.nom === 'HEADER')?.contenu || [];
  const blocs = lireBlocs(p);
  const develops = developperInserts(brut.map(finaliser), blocs);
  const { echelle, unite, source } = resoudreUnite(header, develops);
  const E = appliquerEchelle(develops, echelle).map(finaliser);

  const calques = new Map();
  for (const e of E) calques.set(e.couche, (calques.get(e.couche) || 0) + 1);
  const listeCalques = [...calques.entries()].sort((a, b) => b[1] - a[1]).map(([nom, n]) => ({ nom, n }));

  const hypothese = (m) => hypothese.liste.push(m);
  hypothese.liste = [];

  // ---- poteaux : candidats (avant la grille — sert aussi de repli) ---------
  const calqueColonnes = listeCalques.find((c) => calqueCorrespond(c.nom, ALIAS.colonnes))?.nom || null;
  const estIgnorable = (c) => ALIAS.ignorer.some((a) => calqueCorrespond(c, [a]));
  const boitesCand = E
    .filter((e) => (e.type === 'LWPOLYLINE' || e.type === 'CIRCLE')
      && (calqueColonnes ? e.couche === calqueColonnes : !estIgnorable(e.couche)))
    .map((e) => bounding(e))
    .filter((b) => b && (b.x1 - b.x0) >= 120 && (b.x1 - b.x0) <= 1600 && (b.y1 - b.y0) >= 120 && (b.y1 - b.y0) <= 1600
      && (b.x1 - b.x0) / Math.max(1, b.y1 - b.y0) <= 4 && (b.y1 - b.y0) / Math.max(1, b.x1 - b.x0) <= 4);

  // ---- axes -----------------------------------------------------------------
  const { vert, horiz } = segments(E);
  const calqueGrille = listeCalques.find((c) => calqueCorrespond(c.nom, ALIAS.grille))?.nom || null;
  const segV = calqueGrille ? vert.filter((s) => s.couche === calqueGrille) : vert;
  const segH = calqueGrille ? horiz.filter((s) => s.couche === calqueGrille) : horiz;
  let axesXmm = premierGroupe(positionsAxes(segV, 'x'));
  let axesYmm = premierGroupe(positionsAxes(segH, 'y'), 10000);
  if (calqueGrille) hypothese(`Axes lus sur le calque « ${calqueGrille} »`);
  else if (axesXmm.length >= 2) hypothese('Aucun calque d’axes : grille déduite des longues lignes du plan');

  if (axesXmm.length < 2 || axesYmm.length < 2) {
    // —— repli : grille déduite des poteaux posés aux intersections ——
    const cxs = uniques(boitesCand.map((b) => (b.x0 + b.x1) / 2), 300);
    const cys = uniques(boitesCand.map((b) => (b.y0 + b.y1) / 2), 300);
    if (cxs.length >= 2 && cys.length >= 2
      && cxs[cxs.length - 1] - cxs[0] >= 2000 && cys[cys.length - 1] - cys[0] >= 2000
      && (cxs[cxs.length - 1] - cxs[0]) * (cys[cys.length - 1] - cys[0]) >= 6e6) {
      axesXmm = cxs; axesYmm = cys;
      hypothese(`Grille déduite des ${boitesCand.length} poteau(x) (calque d'axes absent)`);
    }
  }
  if (axesXmm.length < 2 || axesYmm.length < 2) {
    const vus = listeCalques.slice(0, 10).map((c) => `${c.nom} (${c.n})`).join(' · ') || 'aucun';
    return {
      ok: false,
      message: `Grille d’axes introuvable dans « ${'ce fichier'} » : ni calque d’axes (A-GRID, GRID, AXES, TRAME…), ni lignes orthogonales suffisamment longues. Calques détectés : ${vus}. → Saisissez les travées/portées manuellement (écran 01) ou exportez le plan avec un calque d’axes (ou de colonnes).`,
      diagnostics: {
        unite, echelle, sourceUnite: source, entites: E.length,
        calques: listeCalques, segments: { verticaux: vert.length, horizontaux: horiz.length },
        colonnes: 0, textes: 0, hypothese: hypothese.liste,
      },
    };
  }

  const xmin = axesXmm[0], xmax = axesXmm[axesXmm.length - 1];
  const ymin = axesYmm[0], ymax = axesYmm[axesYmm.length - 1];

  // ---- repères de grille ----------------------------------------------------
  const textesGrille = E.filter((e) => calqueCorrespond(e.couche, ALIAS.grille) && e.type === 'TEXT');
  const axesX = textesGrille
    .filter((e) => /^\d+$/.test(e.texte) && e.num('10') >= xmin - 300 && e.num('10') <= xmax + 300)
    .sort((a, b) => a.num('10') - b.num('10')).map((e) => e.texte);
  const axesY = textesGrille
    .filter((e) => /^[A-Za-z]$/.test(e.texte) && e.num('10') < xmin)
    .sort((a, b) => a.num('20') - b.num('20')).map((e) => e.texte.toUpperCase());

  // ---- niveaux / altitudes / surfaces --------------------------------------
  const titres = E.filter((e) => e.type === 'TEXT' || e.type === 'MTEXT'
    ? /floor\s*plan|plan\s*(de\s*)?niveau|plan\b.*(level|niveau)|level\s*\d|niveau\s*\d/i.test(e.texte)
    : false);
  const altitudes = titres.map((t) => {
    const m = t.texte.match(/([+-])\s?(\d{1,2})[.,](\d{2,3})/);
    return m ? Number(`${m[1]}${m[2]}.${m[3]}`) : null;
  }).filter((v) => v !== null);
  let hauteurEtage = 3.2;
  if (altitudes.length >= 2) hauteurEtage = Math.abs(altitudes[1] - altitudes[0]);
  const niveaux = Math.max(1, titres.length || altitudes.length || 1);
  const surfaceMatch = titres[0]?.texte.match(/([\d]+(?:[.,]\d+)?)\s*m2/i);
  const surfaceNiveauDXF = surfaceMatch ? Number(surfaceMatch[1].replace(',', '.')) : null;
  if (titres.length) hypothese(`${titres.length} titre(s) de niveau détecté(s)${altitudes.length ? ` — altitudes ${altitudes.join(' / ')}` : ''}`);

  // ---- poteaux --------------------------------------------------------------
  const boites = boitesCand
    .filter((b) => b.x0 >= xmin - 900 && b.x1 <= xmax + 900 && b.y0 >= ymin - 900 && b.y1 <= ymax + 900);
  const taille = boites.length ? Math.round((boites[0].x1 - boites[0].x0) / 10) / 100 : 0.25;
  const positionsPoteaux = boites.map((b) => ({
    x: Math.round(((b.x0 + b.x1) / 2 - xmin) / 10) / 100,
    y: Math.round(((b.y0 + b.y1) / 2 - ymin) / 10) / 100,
  }));
  if (calqueColonnes) hypothese(`Poteaux lus sur le calque « ${calqueColonnes} » (${positionsPoteaux.length})`);
  else if (positionsPoteaux.length) hypothese(`Aucun calque de colonnes : ${positionsPoteaux.length} poteau(x) déduit(s) des petits polygones/cercles`);

  // ---- enveloppe extérieure -------------------------------------------------
  const calqueMurs = listeCalques.find((c) => calqueCorrespond(c.nom, ALIAS.murs))?.nom || null;
  const murs = E.filter((e) => e.type === 'LWPOLYLINE' && calqueMurs && e.couche === calqueMurs)
    .map(bounding).filter(Boolean).filter((b) => b.x0 >= xmin - 1500 && b.x1 <= xmax + 1500);
  const enveloppe = murs.length ? {
    x0: Math.min(...murs.map((m) => m.x0)), y0: Math.min(...murs.map((m) => m.y0)),
    x1: Math.max(...murs.map((m) => m.x1)), y1: Math.max(...murs.map((m) => m.y1)),
  } : null;

  // ---- pièces ---------------------------------------------------------------
  const textes = E.filter((e) => e.type === 'TEXT' || e.type === 'MTEXT')
    .filter((e) => !calqueCorrespond(e.couche, ALIAS.grille));
  const decalageNiveau2 = titres.length > 1
    ? Math.round((titres[1].num('10') - titres[0].num('10')) / 10) / 100 : 0;
  const pieces = textes
    .filter((e) => /^([A-Za-z]{1,3}-\d{2,3}|RM\s?\d{2,4}|CH-?\d{2,3}|R\d{2,3})$/.test(e.texte.trim()))
    .map((e) => {
      const niveau = decalageNiveau2 && e.num('10') > xmin + (decalageNiveau2 * 1000) / 2 ? 2 : 1;
      const xBrut = (e.num('10') - xmin) / 1000 - (niveau === 2 ? decalageNiveau2 : 0);
      return {
        nom: e.texte.trim().toUpperCase(),
        x: Math.round(xBrut * 100) / 100,
        y: Math.round(((e.num('20') - ymin) / 1000) * 100) / 100,
        niveau,
      };
    });

  const traveesX = diffs(axesXmm).map((v) => Math.max(0.1, v));
  const porteesY = diffs(axesYmm).map((v) => Math.max(0.1, v));
  const longueur = traveesX.reduce((a, b) => a + b, 0);
  const largeur = porteesY.reduce((a, b) => a + b, 0);

  // Garde-fou : une grille de bâtiment fait quelques mètres au minimum.
  if (longueur < 2 || largeur < 2 || longueur * largeur < 6) {
    const vus = listeCalques.slice(0, 10).map((c) => `${c.nom} (${c.n})`).join(' · ') || 'aucun';
    return {
      ok: false,
      message: `Grille détectée mais taille improbable : ${longueur.toFixed(2)} × ${largeur.toFixed(2)} m. `
        + `Le plan est probablement en autre unité, ou il ne s'agit pas d'un plan de bâtiment `
        + `(calques vus : ${vus}). → Vérifiez le fichier ou saisissez la grille à la main (écran 01).`,
      diagnostics: {
        unite, echelle, sourceUnite: source, entites: E.length,
        calques: listeCalques, segments: { verticaux: vert.length, horizontaux: horiz.length },
        colonnes: positionsPoteaux.length, textes: textes.length, hypothese: hypothese.liste,
      },
    };
  }

  if (unite === 'mètres' && longueur < 40) hypothese('⚠ Coordonnées petites : vérifiez que le plan est bien en mètres');

  const diagnostics = {
    unite, echelle, sourceUnite: source, entites: E.length,
    calques: listeCalques,
    calquesTrouves: { grille: calqueGrille, colonnes: calqueColonnes, murs: calqueMurs },
    segments: { verticaux: vert.length, horizontaux: horiz.length },
    colonnes: positionsPoteaux.length, textes: textes.length, pieces: pieces.length,
    hypothese: hypothese.liste,
  };

  return {
    ok: true,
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
      altitudes, titres: titres.map((t) => t.texte),
    },
    diagnostics,
    resume: `${axesXmm.length} axes X × ${axesYmm.length} axes Y · ${traveesX.length} travées · ${longueur.toFixed(2)} × ${largeur.toFixed(2)} m · ${Math.round(longueur * largeur * 10) / 10} m²/niveau · ${niveaux} niveau(x) · ${positionsPoteaux.length} poteaux · ${pieces.length} pièces · unités : ${unite}`,
  };
}
