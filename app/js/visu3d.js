/* ============================================================================
   STRUCTO — Vue 3D isométrique du bâtiment (SVG pur, sans dépendance)

   Principe : chaque élément (semelle, poteau, poutre, dalle) est une boîte
   axis-parallèle dans le repère monde (z vers le haut). La caméra est
   orthogonale, définie par un azimut θ et une élévation e :
     c = direction vers la caméra, r = droite écran, u = haut écran (orphonormé)
   On projette chaque face visible (normal·c > 0), on la trie par profondeur
   (algorithme du peintre) et on la dessine avec un éclairage selon normal·c.
   ========================================================================== */
import { geometrie, arrondi } from './calculs.js';

export const DEG = Math.PI / 180;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Base caméra orthonormée : c (vers la caméra), r (droite), u (haut). */
export function camera(theta, elev) {
  const c = [Math.cos(elev) * Math.cos(theta), Math.cos(elev) * Math.sin(theta), Math.sin(elev)];
  const r = [-Math.sin(theta), Math.cos(theta), 0];
  const u = [-Math.sin(elev) * Math.cos(theta), -Math.sin(elev) * Math.sin(theta), Math.cos(elev)];
  return { c, r, u };
}

/** Projection d'un point monde → écran (sx, sy) + profondeur (plus grand = plus proche). */
export function projetter(p, cam) {
  return { sx: dot(p, cam.r), sy: -dot(p, cam.u), prof: dot(p, cam.c) };
}

/** Assombrir / éclaircir une couleur #rrggbb par un facteur. */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const boite = (type, x, y, z, dx, dy, dz, couleur, titre, opacite = 1) => ({
  type, min: [x, y, z], max: [x + dx, y + dy, z + dz], couleur, titre, opacite,
});

/* ---------------------------------------------------------------- boîtes */
/**
 * Construit la liste des boîtes du bâtiment à partir des données + résultats.
 * @param {object} d    données du projet (state)
 * @param {object} r    résultats de calculer()
 * @returns {Array}     boîtes { type, min, max, couleur, titre, opacite }
 */
export function boitesProjet(d, r) {
  const geo = geometrie(d.geometrie);
  const H = d.geometrie.hauteurEtage;
  const nDalles = r.quantites.nDalles;
  const hDalle = r.dalle.h;
  const topZ = (nDalles - 1) * H + hDalle;
  const boites = [];

  // repère → indices (i, j)
  const idxRep = new Map();
  for (let i = 0; i < geo.x.length; i++) {
    for (let j = 0; j < geo.y.length; j++) {
      const rep = `${d.geometrie.axesX?.[i] ?? i + 1}${d.geometrie.axesY?.[j] ?? String.fromCharCode(65 + j)}`;
      idxRep.set(rep, [i, j]);
    }
  }

  // ---- semelles (z < 0) ----------------------------------------------------
  const semParRep = new Map();
  for (const s of r.semelles) for (const rep of s.positions) semParRep.set(rep, s);
  for (const [rep, [i, j]] of idxRep) {
    const s = semParRep.get(rep) || r.semelles[0];
    boites.push(boite('semelle',
      geo.x[i] - s.B / 2, geo.y[j] - s.B / 2, -s.h, s.B, s.B, s.h, '#e8a33d',
      `Semelle ${rep} · ${arrondi(s.B, 2)}×${arrondi(s.B, 2)}×${arrondi(s.h, 2)} m · σ ${Math.round(s.contrainte)} kPa · ${s.treillis.texte}`));
  }

  // ---- poteaux (0 → toiture) ----------------------------------------------
  for (const p of r.poteaux) {
    for (const rep of p.positions) {
      const ij = idxRep.get(rep);
      if (!ij) continue;
      const [i, j] = ij;
      const a = p.a;
      boites.push(boite('poteau',
        geo.x[i] - a / 2, geo.y[j] - a / 2, 0, a, a, topZ, '#17324f',
        `Poteau ${rep} (${p.type}) · ${p.sectionTexte} · ${p.barres.texte} · taux ${Math.round(p.utilisation * 100)} %`));
    }
  }

  // ---- poutres (tête affleurante sous chaque dalle de niveau) --------------
  const famX = new Map(), famY = new Map();
  for (const p of r.poutres) (p.direction === 'X' ? famX : famY).set(arrondi(p.portee, 2), p);
  for (let k = 0; k < d.geometrie.niveaux; k++) {
    const top = k * H + hDalle;
    for (let j = 0; j < geo.y.length; j++) {
      for (let i = 0; i < d.geometrie.traveesX.length; i++) {
        const fam = famX.get(arrondi(d.geometrie.traveesX[i], 2));
        if (!fam) continue;
        const b = fam.section.b, h = fam.section.h;
        boites.push(boite('poutre',
          geo.x[i], geo.y[j] - b / 2, top - h, geo.x[i + 1] - geo.x[i], b, h, '#3f7cc0',
          `Poutre file ${d.geometrie.axesY?.[j] ?? j} · travée ${arrondi(d.geometrie.traveesX[i], 2)} m · ${fam.texteSection} · ${fam.section.barres.texte} · niv. ${k + 1}`));
      }
    }
    for (let i = 0; i < geo.x.length; i++) {
      for (let j = 0; j < d.geometrie.porteesY.length; j++) {
        const fam = famY.get(arrondi(d.geometrie.porteesY[j], 2));
        if (!fam) continue;
        const b = fam.section.b, h = fam.section.h;
        boites.push(boite('poutre',
          geo.x[i] - b / 2, geo.y[j], top - h, b, geo.y[j + 1] - geo.y[j], h, '#22527f',
          `Poutre file ${d.geometrie.axesX?.[i] ?? i} · portée ${arrondi(d.geometrie.porteesY[j], 2)} m · ${fam.texteSection} · ${fam.section.barres.texte} · niv. ${k + 1}`));
      }
    }
  }

  // ---- dalles (plancher bas translucide pour voir les semelles) -----------
  for (let k = 0; k < nDalles; k++) {
    boites.push(boite('dalle',
      0, 0, k * H, geo.longueur, geo.largeur, hDalle, '#c7d3e2',
      `Dalle niv. ${k + 1} · ${Math.round(hDalle * 100)} cm${k === 0 ? ' · plancher bas (translucide)' : ''}`,
      k === 0 ? 0.45 : 1));
  }

  return boites;
}

/* -------------------------------------------------------------- rendu SVG */
const FACES = [
  { n: [0, 0, 1], q: [4, 5, 6, 7] },  // dessus
  { n: [0, 0, -1], q: [0, 3, 2, 1] }, // dessous
  { n: [0, -1, 0], q: [0, 1, 5, 4] },
  { n: [1, 0, 0], q: [1, 2, 6, 5] },
  { n: [0, 1, 0], q: [2, 3, 7, 6] },
  { n: [-1, 0, 0], q: [3, 0, 4, 7] },
];

/**
 * Rendu SVG isométrique (algorithme du peintre).
 * @param {Array}  boites  liste de boîtes (boitesProjet)
 * @param {object} opts    { theta (azimut), elev (élévation), titre }
 * @returns {string}       balise <svg> complète
 */
export function renduSVG3D(boites, { theta = Math.PI / 4, elev = 28 * DEG, titre = 'Vue 3D du bâtiment' } = {}) {
  const cam = camera(theta, elev);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const faces = [];

  for (const b of boites) {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max;
    const coins = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ];
    const pts = coins.map((p) => projetter(p, cam));
    for (const p of pts) {
      if (p.sx < minX) minX = p.sx;
      if (p.sx > maxX) maxX = p.sx;
      if (p.sy < minY) minY = p.sy;
      if (p.sy > maxY) maxY = p.sy;
    }
    for (const f of FACES) {
      const ndc = dot(f.n, cam.c);
      if (ndc <= 0.0001) continue; // face cachée
      const quad = f.q.map((i) => pts[i]);
      const prof = (quad[0].prof + quad[1].prof + quad[2].prof + quad[3].prof) / 4;
      faces.push({ quad, prof, ndc, couleur: b.couleur, titre: b.titre, opacite: b.opacite });
    }
  }
  faces.sort((a, b) => a.prof - b.prof); // du plus loin au plus proche

  const spanX = Math.max(maxX - minX, 0.1), spanY = Math.max(maxY - minY, 0.1);
  const pad = 0.05 * Math.max(spanX, spanY);
  const viewBox = `${(minX - pad).toFixed(2)} ${(minY - pad).toFixed(2)} ${(spanX + 2 * pad).toFixed(2)} ${(spanY + 2 * pad).toFixed(2)}`;

  const o = [];
  o.push(`<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(titre)}">`);
  o.push(`<rect x="${(minX - pad).toFixed(2)}" y="${(minY - pad).toFixed(2)}" width="${(spanX + 2 * pad).toFixed(2)}" height="${(spanY + 2 * pad).toFixed(2)}" fill="#f7fafd"/>`);
  for (const f of faces) {
    const lum = 0.58 + 0.42 * f.ndc; // éclairage selon l'orientation
    const fill = shade(f.couleur, lum);
    const pts = f.quad.map((p) => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`).join(' ');
    o.push(`<polygon points="${pts}" fill="${fill}" fill-opacity="${f.opacite}" stroke="#12263a" stroke-width="0.7" stroke-opacity="0.35"><title>${esc(f.titre)}</title></polygon>`);
  }
  o.push(`</svg>`);
  return o.join('\n');
}
