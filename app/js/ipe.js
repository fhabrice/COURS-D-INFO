/* ------------------------------------------------------------- IPE (EC3) —
 * Profilés IPE normalisés EN 10034 — alternative acier Eurocode 3 aux
 * poutres en béton (avant-projet : classe de flexion 1, âme non renforcée).
 * Zéro dépendance. Données : h, b, e (âme), t (ailette), masse linéaire,
 * moment quadratique I (cm⁴) et module élastique W_el (cm³). */

export const FY_DEFAUT = 355;  // MPa (S355)
export const E_ACIER = 210e6; // kN/m²
export const RATIO_WPL = 1.13; // W_pl ≈ 1,13 · W_el (profilés IPE, approximation)

export const CATALOGUE_IPE = [
  { nom: 'IPE 80',   h: 80,  b: 46,  e: 3.8, t: 5.2,  kg: 6.0,  I: 80.1,   W: 20.0 },
  { nom: 'IPE 100',  h: 100, b: 55,  e: 4.1, t: 5.7,  kg: 8.1,  I: 171,    W: 34.2 },
  { nom: 'IPE 120',  h: 120, b: 64,  e: 4.4, t: 6.3,  kg: 10.4, I: 308,    W: 51.3 },
  { nom: 'IPE 140',  h: 140, b: 73,  e: 4.7, t: 6.9,  kg: 12.9, I: 517,    W: 73.9 },
  { nom: 'IPE 160',  h: 160, b: 82,  e: 5.0, t: 7.4,  kg: 15.8, I: 869,    W: 108.6 },
  { nom: 'IPE 180',  h: 180, b: 91,  e: 5.3, t: 8.0,  kg: 18.8, I: 1317,   W: 146.3 },
  { nom: 'IPE 200',  h: 200, b: 100, e: 5.6, t: 8.5,  kg: 22.4, I: 1943,   W: 194.3 },
  { nom: 'IPE 220',  h: 220, b: 110, e: 6.0, t: 9.2,  kg: 26.2, I: 2773,   W: 252.1 },
  { nom: 'IPE 240',  h: 240, b: 120, e: 6.2, t: 9.8,  kg: 30.7, I: 3892,   W: 324.3 },
  { nom: 'IPE 270',  h: 270, b: 135, e: 6.6, t: 10.2, kg: 36.1, I: 5790,   W: 428.9 },
  { nom: 'IPE 300',  h: 300, b: 150, e: 7.0, t: 10.7, kg: 42.2, I: 8356,   W: 557.1 },
  { nom: 'IPE 330',  h: 330, b: 160, e: 7.5, t: 11.5, kg: 49.1, I: 11770,  W: 713.4 },
  { nom: 'IPE 360',  h: 360, b: 170, e: 8.0, t: 12.7, kg: 57.1, I: 16270,  W: 903.9 },
  { nom: 'IPE 400',  h: 400, b: 180, e: 8.6, t: 13.5, kg: 66.3, I: 23130,  W: 1156.4 },
  { nom: 'IPE 450',  h: 450, b: 190, e: 9.4, t: 14.6, kg: 77.6, I: 33740,  W: 1499.6 },
  { nom: 'IPE 500',  h: 500, b: 200, e: 10.2, t: 16.0, kg: 90.7, I: 48200, W: 1927.9 },
  { nom: 'IPE 550',  h: 550, b: 210, e: 11.1, t: 17.2, kg: 103,  I: 67100,  W: 2441 },
  { nom: 'IPE 600',  h: 600, b: 220, e: 12.0, t: 18.0, kg: 118,  I: 92100,  W: 3069 },
];

/** Module plastique approximatif (cm³). */
export const Wpl = (s) => s.W * RATIO_WPL;

/** Moment résistant ELU en flexion simple (kNm) : classe 1, γ_M0 = 1. */
export const MRd = (s, fy = FY_DEFAUT) => (fy * Wpl(s)) / 1000;

/** Cisaillement résistant de l'âme (kN) : α = 1, V_Rd = h_v·t_w·f_y/(√3·γ_M0). */
export const VRd = (s, fy = FY_DEFAUT) => ((s.h - 2 * s.t) * s.e * fy) / (Math.sqrt(3) * 1000);

/** Flèche élastique sous charge répartie (mm) : δ = 5qL⁴/(384·E·I). */
export function flecheIPE(s, q, portee) {
  const I = s.I * 1e-8; // cm⁴ → m⁴
  return ((5 * q * portee ** 4) / (384 * E_ACIER * I)) * 1000;
}

/**
 * Plus petite section IPE satisfaisant flexion ELU, cisaillement ELU et
 * flèche ELS (≤ portée/limite). `qSLS` en kN/m (charge de service).
 * @returns {object|null} section + taux — null si > IPE 600.
 */
export function dimensionnerIPE({ M, V, portee, qSLS, fy = FY_DEFAUT, limite = 250 }) {
  const flecheLim = (portee * 1000) / limite;
  for (const s of CATALOGUE_IPE) {
    const mrd = MRd(s, fy);
    const vrd = VRd(s, fy);
    const fleche = flecheIPE(s, qSLS, portee);
    if (M <= mrd && V <= vrd && fleche <= flecheLim) {
      return {
        section: s.nom, kg: s.kg, mrd, vrd, fleche, flecheLim,
        tauxM: M / mrd, tauxV: V / vrd, tauxFleche: fleche / flecheLim,
        masse: s.kg * portee, // kg par poutre
      };
    }
  }
  return null;
}
