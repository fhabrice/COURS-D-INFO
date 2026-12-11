/* ============================================================================
   STRUCTO — Diagrammes de moments (M) et tranchants (T) par famille de poutre

   Schéma isostatique équivalent, cohérent avec les tableaux de dimensionnement :
     M(x) = 4·M⁺·t(1−t)   (parabole, max = M du tableau, t = x/L)
     T(x) = V·(1−2t)      (linéaire, de +V à −V, max = V du tableau)
     Réaction par appui : R = q·L/2 = V
   SVG sans DOM : testable dans le moteur de tests.
   ========================================================================== */

const fmt = (v, n = 1) => (Number.isFinite(v) ? v : 0).toFixed(n).replace('.', ',');

/** Réaction d'appui d'une famille (kN) — isostatique : R = V = qL/2. */
export function reactionAppui(famille) {
  return famille.V;
}

/**
 * Petit diagramme M/T pour une famille de poutre.
 * @param {object} famille  élément de resultats.poutres { portee, q, M, V, texteSection }
 * @returns {string}        balise <svg>
 */
export function renduDiagrammeMT(famille, { largeur = 268, hauteur = 148 } = {}) {
  const M = famille.M, V = famille.V;
  const x0 = 18, x1 = largeur - 18;
  const span = x1 - x0;
  const yAxe = 64;
  const pM = 44;   // flèche max de la parabole (sous l'axe)
  const pT = 34;   // demi-hauteur du diagramme de tranchant

  // courbe de moment : parabole 4t(1−t), max sous l'axe (flexion simple)
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push(`${(x0 + t * span).toFixed(1)},${(yAxe + 4 * t * (1 - t) * pM).toFixed(1)}`);
  }
  const aireM = `${x0},${yAxe} ${pts.join(' ')} ${x1},${yAxe}`;
  // tranchant : linéaire de +V (gauche) à −V (droite), aire le long de l'axe
  const yT0 = yAxe - pT, yT1 = yAxe + pT;
  const aireT = `${x0},${yT0} ${x1},${yT1} ${x1},${yAxe} ${x0},${yAxe}`;

  return `<svg viewBox="0 0 ${largeur} ${hauteur}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagramme M et T — portée ${fmt(famille.portee, 2)} m" style="width:100%;height:auto;display:block">
    <rect x="0" y="0" width="${largeur}" height="${hauteur}" fill="#fbfdff" rx="6"/>
    <polygon points="${aireT}" fill="rgba(224,123,31,.28)"/>
    <polygon points="${aireM}" fill="rgba(37,99,184,.22)"/>
    <line x1="${x0}" y1="${yAxe}" x2="${x1}" y2="${yAxe}" stroke="#5b7089" stroke-width="1.2"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="#2563b8" stroke-width="2.2"/>
    <line x1="${x0}" y1="${yT0}" x2="${x1}" y2="${yT1}" stroke="#e07b1f" stroke-width="1.8" stroke-dasharray="6 3"/>
    <polygon points="${x0},${yAxe + 7} ${x0},${yAxe - 7} ${x0 + 9},${yAxe}" fill="#94a3b8"/>
    <polygon points="${x1},${yAxe + 7} ${x1},${yAxe - 7} ${x1 - 9},${yAxe}" fill="#94a3b8"/>
    <text x="${x0 + 4}" y="${yT0 - 6}" font-size="11" font-weight="700" fill="#c26a12">T = ${fmt(V)} kN</text>
    <text x="${x1 - 4}" y="${yT1 + 13}" font-size="10.5" text-anchor="end" fill="#c26a12">−${fmt(V)} kN</text>
    <text x="${(x0 + x1) / 2}" y="${yAxe + pM + 17}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#1d4f96">M = ${fmt(M)} kNm</text>
    <text x="${(x0 + x1) / 2}" y="${hauteur - 7}" font-size="10" text-anchor="middle" fill="#5b7089">L = ${fmt(famille.portee, 2)} m · q = ${fmt(famille.q, 2)} kN/ml</text>
  </svg>`;
}
