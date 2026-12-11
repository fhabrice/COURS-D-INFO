/* ============================================================================
   STRUCTO — Rendu du plan de structure en SVG (sans dépendance)
   ========================================================================== */
import { geometrie, arrondi } from './calculs.js';

const S = 30;           // pixels par mètre
const M = 68;           // marge gauche / haut
const DROITE = 100;     // marge droite (cotations)
const BAS = 56;         // marge basse (légende)
const HAUT = 72;        // marge haute (cotations)

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (v, n = 2) => arrondi(v, n).toFixed(n).replace('.', ',');

function couleurUtilisation(u) {
  if (u < 0.5) return '#1e9e6a';
  if (u < 0.8) return '#e0a020';
  return '#d64545';
}

/**
 * @param {object} d        données du projet
 * @param {object} r        résultats de calculer()
 * @param {object} options  { niveau, colorer, etiquettes, planMeta }
 * @returns {string}        balise <svg> complète
 */
export function renduPlanSVG(d, r, options = {}) {
  const { niveau = 1, colorer = false, etiquettes = true, planMeta = null, semelles = false } = options;
  const geo = geometrie(d.geometrie);
  const L = geo.longueur, H = geo.largeur;
  const W = M + L * S + DROITE;
  const TOT_H = HAUT + H * S + BAS;
  const X = (m) => M + m * S;
  const Y = (m) => HAUT + (H - m) * S;
  const o = [];

  o.push(`<svg viewBox="0 0 ${W} ${TOT_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plan de structure du niveau ${niveau}" style="max-width:${W}px">`);
  o.push(`<defs>
    <pattern id="grille" width="${S}" height="${S}" patternUnits="userSpaceOnUse">
      <path d="M ${S} 0 L 0 0 0 ${S}" fill="none" stroke="#eaf0f6" stroke-width="1"/>
    </pattern>
    <marker id="fleche" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
      <path d="M0,4 L8,1 L8,7 z" fill="#5b7089"/>
    </marker>
  </defs>`);
  o.push(`<rect width="${W}" height="${TOT_H}" fill="#ffffff"/>`);
  o.push(`<rect x="${X(0)}" y="${Y(H)}" width="${L * S}" height="${H * S}" fill="url(#grille)" stroke="#94a3b8" stroke-width="1"/>`);

  // ---- panneaux de dalle ----------------------------------------------------
  for (let i = 0; i < d.geometrie.traveesX.length; i++) {
    for (let j = 0; j < d.geometrie.porteesY.length; j++) {
      const corridor = d.geometrie.porteesY[j] < 2;
      const x = X(geo.x[i]), y = Y(geo.y[j + 1]);
      const w = d.geometrie.traveesX[i] * S, h = d.geometrie.porteesY[j] * S;
      o.push(`<g><title>Panneau ${i + 1}${String.fromCharCode(65 + j)} · ${fmt(w / S)} × ${fmt(h / S)} m · dalle ${fmt(r.dalle.h * 100, 0)} cm</title><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${corridor ? '#fff7e8' : '#f4f8fd'}" stroke="#dde7f1" stroke-width="1"/></g>`);
    }
  }

  // ---- semelles (plan de fondations) ---------------------------------------
  if (semelles) {
    const parRepereSem = new Map();
    for (const s of r.semelles) for (const rep of s.positions) parRepereSem.set(rep, s);
    for (let i = 0; i < geo.x.length; i++) {
      for (let j = 0; j < geo.y.length; j++) {
        const rep = `${d.geometrie.axesX?.[i] ?? i + 1}${d.geometrie.axesY?.[j] ?? String.fromCharCode(65 + j)}`;
        const s = parRepereSem.get(rep) || r.semelles[0];
        const c = s.B * S;
        o.push(`<g><title>Semelle ${esc(rep)} · ${fmt(s.B)}×${fmt(s.B)}×${fmt(s.h)} m · σ = ${Math.round(s.contrainte)} kPa · ${esc(s.treillis.texte)}</title>
          <rect x="${X(geo.x[i]) - c / 2}" y="${Y(geo.y[j]) - c / 2}" width="${c}" height="${c}" fill="#f6c453" fill-opacity="0.4" stroke="#b7791f" stroke-width="1.6" stroke-dasharray="5 3"/></g>`);
      }
    }
  }

  // ---- axes -----------------------------------------------------------------
  for (let i = 0; i < geo.x.length; i++) {
    const x = X(geo.x[i]);
    o.push(`<line x1="${x}" y1="${HAUT - 24}" x2="${x}" y2="${Y(0) + 16}" stroke="#9db0c4" stroke-width="1" stroke-dasharray="7 4 2 4"/>`);
    o.push(`<circle cx="${x}" cy="${HAUT - 34}" r="11" fill="#fff" stroke="#2c5282" stroke-width="1.5"/>`);
    o.push(`<text x="${x}" y="${HAUT - 30}" text-anchor="middle" font-size="11" font-weight="700" fill="#2c5282">${esc(d.geometrie.axesX?.[i] ?? i + 1)}</text>`);
  }
  for (let j = 0; j < geo.y.length; j++) {
    const y = Y(geo.y[j]);
    o.push(`<line x1="${M - 24}" y1="${y}" x2="${X(L) + 16}" y2="${y}" stroke="#9db0c4" stroke-width="1" stroke-dasharray="7 4 2 4"/>`);
    o.push(`<circle cx="${M - 34}" cy="${y}" r="11" fill="#fff" stroke="#2c5282" stroke-width="1.5"/>`);
    o.push(`<text x="${M - 34}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#2c5282">${esc(d.geometrie.axesY?.[j] ?? String.fromCharCode(65 + j))}</text>`);
  }

  // ---- poutres --------------------------------------------------------------
  const sections = {};
  for (const p of r.poutres) sections[`${p.direction}-${arrondi(p.portee, 2)}`] = p;
  for (let j = 0; j < geo.y.length; j++) {
    for (let i = 0; i < d.geometrie.traveesX.length; i++) {
      const p = sections[`X-${arrondi(d.geometrie.traveesX[i], 2)}`];
      const y = Y(geo.y[j]);
      o.push(`<g><title>Poutre file ${esc(d.geometrie.axesY?.[j] ?? j)} · travée ${fmt(d.geometrie.traveesX[i])} m · ${p ? esc(p.texteSection) : ''} · ${p ? esc(p.section.barres.texte) : ''}</title>
        <line x1="${X(geo.x[i])}" y1="${y}" x2="${X(geo.x[i + 1])}" y2="${y}" stroke="#3f7cc0" stroke-width="5" stroke-linecap="butt"/></g>`);
    }
  }
  for (let i = 0; i < geo.x.length; i++) {
    for (let j = 0; j < d.geometrie.porteesY.length; j++) {
      const p = sections[`Y-${arrondi(d.geometrie.porteesY[j], 2)}`];
      const x = X(geo.x[i]);
      o.push(`<g><title>Poutre file ${esc(d.geometrie.axesX?.[i] ?? i + 1)} · portée ${fmt(d.geometrie.porteesY[j])} m · ${p ? esc(p.texteSection) : ''} · ${p ? esc(p.section.barres.texte) : ''}</title>
        <line x1="${x}" y1="${Y(geo.y[j])}" x2="${x}" y2="${Y(geo.y[j + 1])}" stroke="#22527f" stroke-width="5" stroke-linecap="butt"/></g>`);
    }
  }

  // ---- poteaux --------------------------------------------------------------
  const parRepere = new Map();
  for (const p of r.poteaux) for (const rep of p.positions) parRepere.set(rep, p);
  for (let i = 0; i < geo.x.length; i++) {
    for (let j = 0; j < geo.y.length; j++) {
      const rep = `${d.geometrie.axesX?.[i] ?? i + 1}${d.geometrie.axesY?.[j] ?? String.fromCharCode(65 + j)}`;
      const p = parRepere.get(rep) || r.poteaux[0];
      const c = Math.max(10, p.a * S);
      const fill = colorer ? couleurUtilisation(p.utilisation) : '#17324f';
      o.push(`<g><title>Poteau ${esc(rep)} (${esc(p.type)}) · N_Ed = ${Math.round(p.nEd)} kN · ${esc(p.sectionTexte)} · ${esc(p.barres.texte)} · taux ${Math.round(p.utilisation * 100)} %</title>
        <rect x="${X(geo.x[i]) - c / 2}" y="${Y(geo.y[j]) - c / 2}" width="${c}" height="${c}" rx="1.5" fill="${fill}" stroke="#fff" stroke-width="1"/></g>`);
    }
  }

  // ---- étiquettes des pièces ------------------------------------------------
  if (etiquettes && planMeta?.pieces?.length) {
    for (const piece of planMeta.pieces.filter((p) => p.niveau === niveau)) {
      if (piece.x < -0.5 || piece.x > L || piece.y < 0 || piece.y > H) continue;
      o.push(`<text x="${X(piece.x) + 5}" y="${Y(piece.y) - 6}" font-size="9.5" font-weight="700" fill="#43566b">${esc(piece.nom)}</text>`);
    }
  }

  // ---- cotations ------------------------------------------------------------
  const yCote = HAUT - 56;
  o.push(`<line x1="${X(0)}" y1="${yCote}" x2="${X(L)}" y2="${yCote}" stroke="#5b7089" stroke-width="1" marker-start="url(#fleche)" marker-end="url(#fleche)"/>`);
  o.push(`<rect x="${X(L) / 2 + M / 2 - 34}" y="${yCote - 13}" width="68" height="16" fill="#fff"/>`);
  o.push(`<text x="${(X(0) + X(L)) / 2}" y="${yCote - 1}" text-anchor="middle" font-size="11" font-weight="700" fill="#2c5282">${fmt(L)} m</text>`);
  for (let i = 0; i < d.geometrie.traveesX.length; i++) {
    const x1 = X(geo.x[i]), x2 = X(geo.x[i + 1]);
    o.push(`<line x1="${x1}" y1="${yCote}" x2="${x1}" y2="${Y(H) - 4}" stroke="#c3d0de" stroke-width="0.7"/>`);
    o.push(`<text x="${(x1 + x2) / 2}" y="${HAUT - 8}" text-anchor="middle" font-size="9.5" fill="#5b7089">${fmt(d.geometrie.traveesX[i])}</text>`);
  }
  const xCote = X(L) + 34;
  o.push(`<line x1="${xCote}" y1="${Y(H)}" x2="${xCote}" y2="${Y(0)}" stroke="#5b7089" stroke-width="1" marker-start="url(#fleche)" marker-end="url(#fleche)"/>`);
  o.push(`<text transform="translate(${xCote + 15},${(Y(0) + Y(H)) / 2}) rotate(-90)" text-anchor="middle" font-size="11" font-weight="700" fill="#2c5282">${fmt(H)} m</text>`);
  for (let j = 0; j < d.geometrie.porteesY.length; j++) {
    o.push(`<text transform="translate(${xCote - 8},${(Y(geo.y[j]) + Y(geo.y[j + 1])) / 2}) rotate(-90)" text-anchor="middle" font-size="9.5" fill="#5b7089">${fmt(d.geometrie.porteesY[j])}</text>`);
  }

  // ---- légende --------------------------------------------------------------
  const ly = HAUT + H * S + 26;
  o.push(`<text x="${M}" y="${ly}" font-size="11" font-weight="700" fill="#2c5282">NIVEAU ${niveau} · ${esc(d.projet.nom)}</text>`);
  const legendes = [
    ['#17324f', `Poteaux ${fmt(r.poteaux[0].a * 100, 0)}×${fmt(r.poteaux[0].a * 100, 0)} cm`],
    ['#22527f', 'Poutres files 1–8'],
    ['#3f7cc0', 'Poutres files A–D'],
    ['#fff7e8', 'Coursive 1,40 m'],
  ];
  if (semelles) legendes.push(['#f6c453', `Semelles ${fmt(r.semelles[0].B)}×${fmt(r.semelles[0].B)} m`]);
  let lx = M + 300;
  for (const [c, t] of legendes) {
    o.push(`<rect x="${lx}" y="${ly - 9}" width="11" height="11" rx="2" fill="${c}" stroke="#c3d0de"/>`);
    o.push(`<text x="${lx + 16}" y="${ly}" font-size="10" fill="#5b7089">${esc(t)}</text>`);
    lx += 18 + t.length * 5.7;
  }
  o.push(`</svg>`);
  return o.join('\n');
}
