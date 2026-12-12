import { dimensionnerIPE } from './ipe.js';

/* ============================================================================
   STRUCTO — Moteur de calcul (avant-projet béton armé)
   ----------------------------------------------------------------------------
   Toutes les formules sont volontairement simples, explicites et vérifiables.
   Unités : m, kN, kPa (= kN/m²), MPa (= N/mm²), mm pour les armatures.
   Références : Eurocode 0 (1,35 G + 1,5 Q), Eurocode 1 (charges),
                Eurocode 2 (flexion, effort tranchant, flèche, semelles).
   ⚠️ Outil d'AVANT-PROJET : pas de vent, pas de séisme, pas de stabilité
      d'ensemble, pas de descente de charges aux nœuds par raideur réelle.
      Un ingénieur structure doit valider avant exécution.
   ========================================================================== */

export const VERSION = '1.10.0';

/** Jeu du plan d'exemple (Salamaua) — tests + bouton « Plan d'exemple ».
    Le démarrage vierge est construit dans app.js (partirVierge()). */
export const DEFAULTS = {
  norme: 'EC2', // 'EC2' = Eurocode 2 · 'BAEL' = BAEL 91 (France / Afrique francophone)
  projet: {
    nom: 'Salamaua Guest House',
    reference: 'LKT-SGH-2026',
    lieu: 'Salamaua (Papouasie-Nouvelle-Guinée)',
    devise: 'USD',
    auteur: 'Étude préliminaire — Structo',
  },
  geometrie: {
    // 7 travées de 3,60 m et 3 portées 4,20 / 1,50 / 4,20 m (grille du DXF)
    traveesX: [3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6],
    porteesY: [4.2, 1.5, 4.2],
    niveaux: 2,
    hauteurEtage: 3.2,
    dalleToiture: false,
    // Repères lus dans le DXF (pour l'affichage)
    axesX: ['1', '2', '3', '4', '5', '6', '7', '8'],
    axesY: ['A', 'B', 'C', 'D'],
    source: 'Plan DXF « Salamaua_Guest_House_500m2_Archicad27.dxf »',
    surfaceNiveauDXF: 249.5,
  },
  charges: {
    finitions: 1.2,       // kN/m²  chape + carrelage
    cloisons: 1.0,       // kN/m²  équivalent répartition cloisons
    exploitation: 2.0,   // kN/m²  chambres d'hôtel (EC1 cat. A)
    circulation: 3.0,    // kN/m²  coursive / dégagement (EC1 cat. C)
    usage: 'hotel',      // preset d'usage appliqué (voir PRESETS dans app.js)
    toitureG: 0.8,       // kN/m²  charpente + couverture légère
    toitureQ: 0.6,       // kN/m²  entretien
    facade: 8.0,         // kN/ml  façade maçonnée sur files périphériques
    gammaG: 1.35,
    gammaQ: 1.5,
  },
  horizontal: {
    vb: 26,       // m/s   vitesse de base du vent (EC1 : zones 1→4 = 22/24/26/28)
    ag: 1.0,      // m/s²  accélération de référence du sol (EC8)
    sol: 'B',     // classe de sol EC8 : A roche / B moyen / C tendre
  },
  materiaux: {
    fck: 25,             // MPa  C25/30 (Eurocode) — en mode BAEL : fck = 0,85 × classe Bxx
    fyk: 500,            // MPa  acier HA 500 B / Fe E50
    enrobage: 30,        // mm
    densiteBeton: 25,    // kN/m³
    dalleMin: 0.15,      // m     épaisseur minimale pratique (hôtel / acoustique)
    poteauMin: 0.25,     // m     section minimale (250×250 mm sur le plan DXF)
    coefContinuite: 10,  // M = qL²/10 en travée de dalle/poutre continue
    pctPoteau: 0.01,     // taux d'armature de calcul des poteaux
    etaBAEL: 0.75,       // intensité du bloc de compression BAEL (coefficient net 0,6)
  },
  sol: {
    portance: 200,       // kPa  contrainte admissible de service
    profondeur: 1.2,     // m    profondeur d'assise / fouille
    proprete: 0.05,      // m    béton de propreté
  },
  prix: {
    beton: 190,          // USD/m³  béton prêt à l'emploi C25/30 posé
    acier: 1.8,          // USD/kg  acier HA500 façonné et posé
    coffrage: 22,        // USD/m²  coffrage + étaiement
    terrassement: 14,    // USD/m³  fouilles + évacuation
    proprete: 160,       // USD/m³  béton de propreté
  },
  lots: [
    { id: 'couverture', libelle: 'Charpente + couverture (toiture légère)', base: 'emprise', pu: 55, actif: true },
    { id: 'maconnerie', libelle: 'Maçonnerie & cloisons', base: 'shon', pu: 45, actif: true },
    { id: 'menuiserie', libelle: 'Menuiseries, vitrages & quincaillerie', base: 'shon', pu: 60, actif: true },
    { id: 'plomberie', libelle: 'Plomberie & sanitaires (25 salles d’eau)', base: 'shon', pu: 75, actif: true },
    { id: 'electricite', libelle: 'Électricité & courants faibles', base: 'shon', pu: 45, actif: true },
    { id: 'finitions', libelle: 'Peinture, revêtements & finitions', base: 'shon', pu: 55, actif: true },
  ],
  options: {
    aleas: 10,           // %
    honoraires: 8,       // %
    tva: 0,              // %
  },
};

/* ------------------------------------------------------------- utilitaires */
export const arrondi = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;
const plafond = (v, pas) => Math.ceil(v / pas - 1e-9) * pas;
const max = (...v) => Math.max(...v);

/* ------------------------------------------- classes de matériaux par norme */
/** Classes de béton : EC2 → Cxx/yy (fck) ; BAEL → Bxx (fc28 cube, fck = 0,85 × classe). */
export const CLASSES = {
  EC2: [20, 25, 30, 35, 40, 45].map((c) => ({ label: `C${c}/${c === 20 ? 25 : c + 5}`, fck: c })),
  BAEL: [20, 25, 30, 35, 40, 45].map((c) => ({
    label: `B${c} — fck = 0,85×${c} = ${arrondi(0.85 * c, 2)} MPa`,
    fck: arrondi(0.85 * c, 2), classe: c,
  })),
};
/** Aciers : B400/B500 côté EC2 ; Fe E24 / E38 / E50 côté BAEL. */
export const ACIERS = {
  EC2: [{ label: 'B400 (fyk 400 MPa)', fyk: 400 }, { label: 'B500 B (fyk 500 MPa)', fyk: 500 }],
  BAEL: [
    { label: 'Fe E24 (fyk 240 MPa)', fyk: 240 },
    { label: 'Fe E38 (fyk 380 MPa)', fyk: 380 },
    { label: 'Fe E50 / HA 500 (fyk 500 MPa)', fyk: 500 },
  ],
};
/** Valeur d'une liste la plus proche d'une cible (pour basculer d'une norme à l'autre). */
export function valeurProche(cible, options) {
  return options.reduce((a, b) => (Math.abs(b - cible) < Math.abs(a - cible) ? b : a), options[0]);
}

/**
 * Résistances de calcul selon la norme.
 *  - Eurocode 2 : fcd = 0,85 fck/1,5 (αcc = 0,85), fyd = fyk/1,15
 *  - BAEL 91    : fcd = fck/1,5 (γc = 1,5, sans αcc), fyd = fyk/1,15
 * Bloc de compression : hauteur λ x, intensité η fcd
 *  - EC2  : η = 1,0 (fck ≤ 50), λ = 0,8
 *  - BAEL : η = 0,75 par défaut (coefficient net 0,6), λ = 0,8
 */
export function resistances(mat, norme = 'EC2') {
  const bael = norme === 'BAEL';
  return {
    fcd: ((bael ? 1 : 0.85) * mat.fck) / 1.5,
    fyd: mat.fyk / 1.15,
    fctm: mat.fck <= 50 ? 0.3 * Math.pow(mat.fck, 2 / 3) : 2.12 * Math.log(1 + (mat.fck + 8) / 10),
    eta: bael ? (mat.etaBAEL ?? 0.75) : 1.0,
    lambda: 0.8,
    coefPoteau: bael ? 1.0 : 0.8,
    norme,
  };
}

/**
 * Flexion simple : résolution par le bloc de compression équivalent.
 * M = η fcd b d² u' (1 − u'/2) avec u' = λ x / d ; z = d (1 − u'/2) ; Aₛ = M/(z fyd).
 * `ok` = section utilisable sans aciers de compression (limite de ductilité).
 */
export function resolutionFlexion(M, b, d, R) {
  const arg = (2 * M * 1e6) / (R.eta * R.fcd * b * d * d);
  const u = 1 - Math.sqrt(Math.max(0, 1 - Math.min(arg, 1)));
  const z = d * (1 - u / 2);
  const x = u / R.lambda;
  return { ok: arg <= 0.6, arg, u, z, x };
}

/** Aire d'un barre HA (mm²) et masse linéaire (kg/m). */
export const aireBarre = (d) => (Math.PI * d * d) / 4;
export const masseBarre = (d) => 0.00617 * d * d; // acier 7850 kg/m³
const DIAMETRES = [8, 10, 12, 14, 16, 20, 25, 32];

/** Choix d'un lit de barres : nØd tel que As_fourni ≥ As_requis. */
export function choisirBarres(asRequis, largeurDispo, enrobage = 30) {
  const combos = [];
  for (const d of DIAMETRES.filter((x) => x >= 10)) {
    const espaceLibre = largeurDispo - 2 * (enrobage + 8);
    const nMax = max(2, Math.floor(espaceLibre / (d + 25)) + 1);
    const n = max(2, Math.ceil(asRequis / aireBarre(d))); // 2 barres minimum en travée
    if (n <= nMax && n <= 10) combos.push({ d, n, as: n * aireBarre(d), nMax });
  }
  combos.sort((a, b) => a.as - b.as || a.d - b.d);
  if (combos.length) {
    const c = combos[0];
    return { ...c, texte: `${c.n}Ø${c.d}`, ok: true };
  }
  const d = 25;
  const n = Math.ceil(asRequis / aireBarre(d));
  return { d, n, as: n * aireBarre(d), texte: `${n}Ø${d} (2 lits à prévoir)`, ok: false };
}

/** Armature symétrique de poteau : 4, 8 ou 12 barres réparties sur les 4 faces. */
export function choisirBarresPoteau(asRequis, cote, enrobage = 30) {
  const combos = [];
  for (const n of [4, 8, 12]) {
    for (const d of DIAMETRES.filter((x) => x >= 12)) {
      const perimetre = 4 * (cote * 1000 - 2 * enrobage - 16 - d);
      const espacement = perimetre / n;
      if (espacement < Math.max(25, d)) continue;
      const as = n * aireBarre(d);
      if (as >= asRequis) combos.push({ n, d, as });
    }
  }
  combos.sort((a, b) => a.as - b.as || a.n - b.n);
  const c = combos[0] || { n: 4, d: 25, as: 4 * aireBarre(25) };
  return { ...c, texte: `${c.n}Ø${c.d}` };
}

/** Choix d'un treillis / lit de barres par mètre : Ø tous les s mm. */
export function choisirTreillis(asRequis) {
  const options = [];
  for (const d of [8, 10, 12, 14, 16, 20]) {
    for (const s of [100, 125, 150, 175, 200]) {
      const as = (aireBarre(d) * 1000) / s;
      if (as >= asRequis) options.push({ d, s, as });
    }
  }
  options.sort((a, b) => a.as - b.as);
  const o = options[0] || { d: 20, s: 100, as: (aireBarre(20) * 1000) / 100 };
  return { ...o, texte: `Ø${o.d} e ${o.s} mm (${Math.round(o.as)} mm²/ml)` };
}

/* --------------------------------------------------------------- géométrie */
export function axesDepuisTravees(travees) {
  const axes = [0];
  for (const t of travees) axes.push(axes[axes.length - 1] + t);
  return axes;
}

export function geometrie(g) {
  const x = axesDepuisTravees(g.traveesX);
  const y = axesDepuisTravees(g.porteesY);
  const longueur = x[x.length - 1];
  const largeur = y[y.length - 1];
  const surface = longueur * largeur;
  return {
    x, y, longueur, largeur, surface,
    surfaceTotale: surface * g.niveaux,
    nPoteaux: x.length * y.length,
    nTraveesX: g.traveesX.length,
    nPorteesY: g.porteesY.length,
    nPoutresNiveau: y.length * g.traveesX.length + x.length * g.porteesY.length,
    longueurPoutresNiveau: y.length * longueur + x.length * largeur,
  };
}

/* ------------------------------------------------------------------- dalle */
/**
 * Prédimensionnement de la dalle :
 *  - flèche : h ≥ Lx/30 (dalle continue sur 4 appuis, EC2 7.4 simplifié)
 *  - flexion : M = q Lx²/10 par mètre, z ≈ 0,9 d, As = M / (0,9 d fyd)
 *  - As,min = max(0,26 fctm/fyk · b · d ; 0,0013 b d)
 */
export function dimensionnerDalle(d) {
  const { charges: c, materiaux: m } = d;
  const g = geometrie(d.geometrie);
  const R = resistances(m, d.norme);
  const Lx = max(max(...d.geometrie.traveesX), 0.01);
  const hFlex = Lx / 30;
  const h = max(m.dalleMin, plafond(hFlex + 1e-9, 0.01));
  const G = h * m.densiteBeton + c.finitions + c.cloisons;
  const Q = max(c.exploitation, c.circulation);
  const qu = c.gammaG * G + c.gammaQ * Q;
  const qs = G + Q;
  const dMm = (h - m.enrobage / 1000 - 0.006) * 1000;
  const M = (qu * Lx * Lx) / m.coefContinuite; // kNm/ml
  const flex = resolutionFlexion(M, 1000, dMm, R);
  const z = flex.ok ? flex.z : 0.8 * dMm; // plancher de sécurité si section insuffisante
  const asFlex = (M * 1e6) / (z * R.fyd);
  const asMin = max((0.26 * R.fctm / m.fyk) * 1000 * dMm, 0.0013 * 1000 * dMm);
  const as = max(asFlex, asMin);
  const treillis = choisirTreillis(as);
  // kg/m² : 2 nappes (haut + bas) × 2 directions
  const kgM2 = 2 * 2 * treillis.as * 0.00785;
  return {
    h, hFlexion: hFlex, Lx, G, Q, qu, qs, d: dMm, M, z, norme: R.norme,
    asFlex, asMin, as, treillis, kgM2,
    volumeUnitaire: h, // m³/m²
    methode: [
      `Flèche : h ≥ Lx/30 = ${Lx.toFixed(2)}/30 = ${arrondi(hFlex, 3)} m ; minimum pratique ${m.dalleMin} m → h = ${arrondi(h, 2)} m`,
      `G = ${arrondi(h, 2)}×${m.densiteBeton} + ${c.finitions} + ${c.cloisons} = ${arrondi(G, 2)} kN/m² ; Q = ${Q} kN/m²`,
      `qᵤ = ${c.gammaG} G + ${c.gammaQ} Q = ${arrondi(qu, 2)} kN/m²`,
      `M = qᵤ Lx²/${m.coefContinuite} = ${arrondi(M, 2)} kNm/ml ; d = ${Math.round(dMm)} mm`,
      `Bloc de compression (${R.norme === 'BAEL' ? 'BAEL, η = ' + arrondi(R.eta, 2) + ', λ = 0,8' : 'EC2, η = 1, λ = 0,8'}) → z = ${Math.round(z)} mm`,
      `Aₛ = M/(z·fyd) = ${Math.round(asFlex)} mm²/ml ; Aₛ,min = ${Math.round(asMin)} mm²/ml → ${treillis.texte}`,
    ],
  };
}

/* ------------------------------------------------------------------ poutre */
/**
 * Dimensionnement d'une poutre en flexion simple (EC2) :
 *  K = M/(b d² fck) ; z = d(0,5 + √(0,25 − K/1,134)) ≤ 0,95 d ;
 *  As = M/(z fyd) ; Vérification V > V_Rd,c → cadres.
 */
export function dimensionnerPoutre(M, V, L, mat, norme = 'EC2') {
  const R = resistances(mat, norme);
  // Limite de ductilité : sans aciers de compression (EC2 : K ≤ 0,167 ; BAEL : bloc η fcd)
  const kMax = norme === 'BAEL' ? 0.3 * R.eta * (R.fcd / mat.fck) : 0.167;
  const hMin = max(0.30, plafond(L / 15, 0.05));
  const candidats = [];
  for (const b of [0.20, 0.25, 0.30, 0.35, 0.40]) {
    for (let h = hMin; h <= 1.0 + 1e-9; h += 0.05) {
      candidats.push({ b, h: arrondi(h, 2), aire: b * h });
    }
  }
  candidats.sort((a, b) => a.aire - b.aire);
  let retenu = null;
  for (const cand of candidats) {
    const bMm = cand.b * 1000;
    const hMm = cand.h * 1000;
    const d = hMm - mat.enrobage - 8 - 10; // enrobage + cadre Ø8 + Øbarre/2
    const K = (M * 1e6) / (bMm * d * d * mat.fck);
    if (K > kMax) continue; // section trop comprimée → aciers de compression nécessaires
    const flex = resolutionFlexion(M, bMm, d, R);
    if (!flex.ok) continue;
    const z = Math.min(0.95 * d, flex.z);
    const asFlex = (M * 1e6) / (z * R.fyd);
    const asMin = max((0.26 * R.fctm / mat.fyk) * bMm * d, 0.0013 * bMm * d);
    const as = max(asFlex, asMin);
    if (as > 0.02 * bMm * hMm) continue; // trop ferré (>2 %)
    retenu = { ...cand, bMm, hMm, d, K, z, as, asFlex, asMin };
    break;
  }
  if (!retenu) throw new Error(`Aucune section de poutre admissible (${norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2'}) : portée ou charges trop élevées.`);

  const barres = choisirBarres(retenu.as, retenu.bMm, mat.enrobage);
  // Effort tranchant / cadres
  const k = Math.min(2, 1 + Math.sqrt(200 / retenu.d));
  const rho = Math.min(0.02, retenu.as / (retenu.bMm * retenu.d));
  const vRdc = (0.12 * k * Math.cbrt(100 * rho * mat.fck) * retenu.bMm * retenu.d) / 1000; // kN
  const diametreCadre = 8;
  const asw = 2 * aireBarre(diametreCadre);
  const sCalculee = (asw * retenu.z * R.fyd * 2.5) / (V * 1000); // mm (cot θ = 2,5)
  const sCadres = max(75, Math.min(150, Math.floor(Math.min(0.75 * retenu.d, sCalculee) / 25) * 25));
  const vRds = ((asw / sCadres) * retenu.z * R.fyd * 2.5) / 1000; // kN
  const utilisation = V / max(vRds, 0.001);

  return {
    b: retenu.b, h: retenu.h, d: retenu.d, K: retenu.K, z: retenu.z,
    asFlex: retenu.asFlex, asMin: retenu.asMin, as: retenu.as, norme,
    barres, vRdc, vRds, cadre: { d: diametreCadre, s: sCadres, texte: `Ø${diametreCadre} e ${sCadres} mm` },
    utilisation,
    methode: [
      `Norme ${norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2'} — fcd = ${arrondi(R.fcd, 2)} MPa, fyd = ${arrondi(R.fyd, 1)} MPa (fck ${mat.fck}, fyk ${mat.fyk})`,
      `h ≥ L/15 = ${L.toFixed(2)}/15 = ${arrondi(L / 15, 3)} m → section ${Math.round(retenu.b * 100)}×${Math.round(retenu.h * 100)} cm`,
      `d = ${Math.round(retenu.d)} mm ; K = M/(b d² fck) = ${arrondi(retenu.K, 4)} (limite ${arrondi(kMax, 3)} → pas d'aciers comprimés)`,
      `Bloc de compression η = ${arrondi(R.eta, 2)} · λ = 0,8 → z = ${Math.round(retenu.z)} mm ; Aₛ = M/(z·fyd) = ${Math.round(retenu.asFlex)} mm² ; Aₛ,min = ${Math.round(retenu.asMin)} mm²`,
      `Armature retenue : ${barres.texte} = ${Math.round(barres.as)} mm²`,
      `V_Ed = ${arrondi(V, 1)} kN ; V_Rd,c = ${arrondi(vRdc, 1)} kN → cadres ${`Ø${diametreCadre} e ${sCadres}`} (V_Rd,s = ${arrondi(vRds, 1)} kN)`,
    ],
  };
}

/**
 * Charges linéaires d'une poutre, séparées en composantes avant combinaison :
 *   ELU = γG·permanent + γQ·variable ; ELS (flèche) = permanent + variable.
 * Retourne { permanent, variable } en kN/ml.
 */
function chargePoutre(d, dalle, direction, index, jSpan, selfWeight) {
  const { charges: c, geometrie: g } = d;
  const parts = (i, j) => {
    if (i < 0 || j < 0 || i >= g.traveesX.length || j >= g.porteesY.length) return { g: 0, q: 0 };
    const Q = g.porteesY[j] < 2.0 && g.porteesY.length === 3 ? c.circulation : c.exploitation;
    return { g: dalle.G, q: Q };
  };
  let gPart = 0, qPart = 0;
  if (direction === 'X') {
    // file horizontale j, travée i : demi-portée Y de part et d'autre, 50 % vers chaque direction
    if (index > 0) {
      const p = parts(jSpan, index - 1);
      gPart += (g.porteesY[index - 1] / 2) * p.g;
      qPart += (g.porteesY[index - 1] / 2) * p.q;
    }
    if (index < g.porteesY.length) {
      const p = parts(jSpan, index);
      gPart += (g.porteesY[index] / 2) * p.g;
      qPart += (g.porteesY[index] / 2) * p.q;
    }
    gPart *= 0.5; qPart *= 0.5;
    if (index === 0 || index === g.porteesY.length) gPart += c.facade;
  } else {
    // file verticale i, portée j : demi-travée X de part et d'autre, 50 % vers chaque direction
    if (index > 0) {
      const p = parts(index - 1, jSpan);
      gPart += (g.traveesX[index - 1] / 2) * p.g;
      qPart += (g.traveesX[index - 1] / 2) * p.q;
    }
    if (index < g.traveesX.length) {
      const p = parts(index, jSpan);
      gPart += (g.traveesX[index] / 2) * p.g;
      qPart += (g.traveesX[index] / 2) * p.q;
    }
    gPart *= 0.5; qPart *= 0.5;
    if (index === 0 || index === g.traveesX.length) gPart += c.facade;
  }
  return { permanent: gPart + selfWeight, variable: qPart };
}

/** Groupe toutes les poutres par direction + portée et dimensionne le cas le plus chargé. */
export function dimensionnerPoutres(d, dalle) {
  const g = d.geometrie;
  const groupes = new Map();
  const ajouter = (direction, portee, indexFile, indexSpan, charges) => {
    const cle = `${direction}-${arrondi(portee, 2)}`;
    if (!groupes.has(cle)) groupes.set(cle, { direction, portee, nombre: 0, qMax: 0, files: [], exemples: [] });
    const gr = groupes.get(cle);
    gr.nombre += 1;
    gr.files.push({
      indexFile, indexSpan,
      qHorsPoids: d.charges.gammaG * charges.permanent + d.charges.gammaQ * charges.variable,
      qService: charges.permanent + charges.variable,
    });
  };

  for (let j = 0; j <= g.porteesY.length; j++) {
    for (let i = 0; i < g.traveesX.length; i++) {
      ajouter('X', g.traveesX[i], j, i, chargePoutre(d, dalle, 'X', j, i, 0));
    }
  }
  for (let i = 0; i <= g.traveesX.length; i++) {
    for (let j = 0; j < g.porteesY.length; j++) {
      ajouter('Y', g.porteesY[j], i, j, chargePoutre(d, dalle, 'Y', i, j, 0));
    }
  }

  const resultats = [];
  for (const gr of groupes.values()) {
    // deux passes : le poids propre de la poutre dépend de la section retenue
    let h = max(0.30, plafond(gr.portee / 15, 0.05));
    let b = 0.20;
    let q = 0, qS = 0, M = 0, V = 0, sec = null;
    for (let passe = 0; passe < 3; passe++) {
      const poidsPropre = max(0, h - dalle.h) * b * d.materiaux.densiteBeton; // kN/ml
      q = max(...gr.files.map((f) => f.qHorsPoids + d.charges.gammaG * poidsPropre));
      qS = max(...gr.files.map((f) => f.qService + poidsPropre));
      M = (q * gr.portee ** 2) / d.materiaux.coefContinuite;
      V = (q * gr.portee) / 2;
      sec = dimensionnerPoutre(M, V, gr.portee, d.materiaux, d.norme);
      h = sec.h; b = sec.b;
    }
    // Flèche en service (ELS) : poutre isostatique, inertie fissurée simplifiée — δ ≤ L/250
    const Ecm = 22000 * Math.pow(d.materiaux.fck / 10, 0.3); // MPa (EC2 3.1.3)
    const inertie = 0.35 * ((sec.b * sec.h ** 3) / 12); // m⁴ (I_eff ≈ 0,35 I, entre brut et fissuré)
    const fleche = ((5 * qS * gr.portee ** 4) / (384 * (Ecm * 1000) * inertie)) * 1000; // mm
    const flecheLimite = (gr.portee / 250) * 1000; // mm
    const flecheTaux = fleche / max(flecheLimite, 0.001);
    const Lnet = max(0.1, gr.portee - 0.25); // retranche le poteau moyen
    const perimeter = 2 * (b + h - 2 * d.materiaux.enrobage / 1000);
    const masseLong = sec.barres.as * 0.00785 * Lnet * 1.5; // +50 % aciers sur appuis
    const masseCadres = perimeter * (Lnet * 1000 / sec.cadre.s) * masseBarre(sec.cadre.d);
    resultats.push({
      ...gr, q, qS, M, V, section: sec, Lnet,
      fleche, flecheLimite, flecheTaux,
      // Alternative acier EC3 : plus petite IPE pour les mêmes M, V et flèche ELS
      ipe: dimensionnerIPE({ M, V, portee: gr.portee, qSLS: qS }),
      texteSection: `${Math.round(sec.b * 100)}×${Math.round(sec.h * 100)} cm`,
      volumeBeton: b * max(0, h - dalle.h) * Lnet * gr.nombre * d.geometrie.niveaux,
      masseAcier: (masseLong + masseCadres) * gr.nombre * d.geometrie.niveaux,
      coffrage: 2 * max(0, h - dalle.h) * Lnet * gr.nombre * d.geometrie.niveaux,
      methode: [
        `Répartition simplifiée : 50 % des charges de dalle vers chaque direction (dalle bidirectionnelle)`,
        `q = ${arrondi(q, 2)} kN/ml (ELU : ${d.charges.gammaG}·G + ${d.charges.gammaQ}·Q) ; qₛ = ${arrondi(qS, 2)} kN/ml (service)`,
        `M = q L²/${d.materiaux.coefContinuite} = ${arrondi(M, 1)} kNm ; V = q L/2 = ${arrondi(V, 1)} kN`,
        ...sec.methode,
        `Flèche ELS : δ = 5 qₛ L⁴/(384 Ecm I_eff) avec Ecm = ${Math.round(Ecm)} MPa, I_eff = 0,35 I = ${arrondi(inertie * 1000, 1)}·10⁻³ m⁴ → δ = ${arrondi(fleche, 1)} mm ≤ L/250 = ${arrondi(flecheLimite, 1)} mm ${flecheTaux > 1 ? '✗ dépassement' : '✓'}`,
      ],
    });
  }
  return resultats.sort((a, b) => b.portee - a.portee || a.direction.localeCompare(b.direction));
}

/* ----------------------------------------------------------------- poteaux */
/**
 * Descente de charges par aire d'influence (quart de panneau adjacent).
 * N_Ed = Σ (A_quart · qᵤ) × niveaux + toiture + poids propre + poids poutres/façades.
 * Capacité : N_Rd = 0,8 A_c fcd + A_s fyd avec A_s = 1 % A_c.
 */
export function dimensionnerPoteaux(d, dalle, poutres) {
  const g = d.geometrie;
  const { charges: c, materiaux: m } = d;
  const R = resistances(m, d.norme);
  const geo = geometrie(g);
  const quPanneau = (i, j) => {
    const Q = g.porteesY[j] < 2.0 && g.porteesY.length === 3 ? c.circulation : c.exploitation;
    return c.gammaG * dalle.G + c.gammaQ * Q;
  };
  const qsPanneau = (i, j) => {
    const Q = g.porteesY[j] < 2.0 && g.porteesY.length === 3 ? c.circulation : c.exploitation;
    return dalle.G + Q;
  };
  const quToit = c.gammaG * (c.toitureG + (g.dalleToiture ? dalle.h * m.densiteBeton : 0)) + c.gammaQ * c.toitureQ;
  const qsToit = c.toitureG + (g.dalleToiture ? dalle.h * m.densiteBeton : 0) + c.toitureQ;

  // Charges supplémentaires par niveau (poutres + façades), réparties au prorata des aires d'influence
  const poidsPoutres = poutres.reduce((s, p) => s + p.section.b * max(0, p.section.h - dalle.h) * m.densiteBeton * p.Lnet * p.nombre, 0);
  const longueurFacade = 2 * (geo.longueur + geo.largeur);
  const poidsFacade = longueurFacade * c.facade;
  const extraParNiveau = c.gammaG * (poidsPoutres + poidsFacade);
  const extraServiceParNiveau = poidsPoutres + poidsFacade;

  const groupes = new Map();
  for (let i = 0; i < geo.x.length; i++) {
    for (let j = 0; j < geo.y.length; j++) {
      let aire = 0, chargeU = 0, chargeS = 0;
      for (const di of [-1, 0]) {
        for (const dj of [-1, 0]) {
          const pi = i + di, pj = j + dj;
          if (pi < 0 || pj < 0 || pi >= g.traveesX.length || pj >= g.porteesY.length) continue;
          const quart = (g.traveesX[pi] / 2) * (g.porteesY[pj] / 2);
          aire += quart;
          chargeU += quart * quPanneau(pi, pj);
          chargeS += quart * qsPanneau(pi, pj);
        }
      }
      const part = aire / geo.surface;
      const nU = chargeU * g.niveaux + aire * quToit + (extraParNiveau * part) * g.niveaux;
      const nS = chargeS * g.niveaux + aire * qsToit + (extraServiceParNiveau * part) * g.niveaux;
      const enAngle = (i === 0 || i === geo.x.length - 1) && (j === 0 || j === geo.y.length - 1);
      const enRive = i === 0 || i === geo.x.length - 1 || j === 0 || j === geo.y.length - 1;
      const type = enAngle ? 'Angle' : enRive ? 'Rive' : 'Intérieur';
      const cle = `${arrondi(aire, 3)}`;
      if (!groupes.has(cle)) groupes.set(cle, { aire, nU, nS, nombre: 0, positions: [], type, i, j });
      const gr = groupes.get(cle);
      gr.nU = max(gr.nU, nU); gr.nS = max(gr.nS, nS);
      gr.nombre += 1;
      gr.positions.push(`${d.geometrie.axesX?.[i] ?? i + 1}${d.geometrie.axesY?.[j] ?? String.fromCharCode(65 + j)}`);
    }
  }

  const resultats = [];
  for (const gr of groupes.values()) {
    // itération : poids propre du poteau dépend de sa section
    let a = 0.25, nEd = gr.nU;
    for (let passe = 0; passe < 3; passe++) {
      nEd = gr.nU + c.gammaG * a * a * g.hauteurEtage * m.densiteBeton * g.niveaux;
      const acReq = (nEd * 1000) / (R.coefPoteau * R.fcd + m.pctPoteau * R.fyd); // mm²
      const aReq = Math.sqrt(acReq) / 1000;
      const aElancement = g.hauteurEtage / 25; // λ ≤ 25 → pas de 2ᵈ ordre
      // marge de 10 % sur la section théorique pour rester sous ~80 % d'utilisation
      a = max(0.20, m.poteauMin || 0, plafond(max(aReq * 1.10, aElancement) + 1e-9, 0.05));
    }
    const ac = a * a * 1e6; // mm²
    const as = max(m.pctPoteau * ac, 0.002 * ac);
    const barres = choisirBarresPoteau(as, a, m.enrobage);
    const asFourni = barres.as;
    const nRd = (R.coefPoteau * R.fcd * ac + R.fyd * asFourni) / 1000; // kN
    const utilisation = nEd / nRd;
    const cadres = `Ø8 e ${Math.min(200, Math.max(100, Math.floor((20 * barres.d) / 25) * 25))} mm`;
    const Lnet = g.hauteurEtage;
    const masseLong = asFourni * 0.00785 * Lnet * g.niveaux * 1.08; // recouvrements
    const masseCadres = 4 * a * (Lnet * 1000 / 150) * masseBarre(8) * g.niveaux;
    resultats.push({
      ...gr, nEd, a, ac, as, asFourni, nRd, utilisation,
      barres,
      cadres,
      type: gr.type,
      sectionTexte: `${Math.round(a * 100)}×${Math.round(a * 100)} cm`,
      volumeBeton: a * a * g.hauteurEtage * g.niveaux * gr.nombre,
      masseAcier: (masseLong + masseCadres) * gr.nombre,
      coffrage: 4 * a * g.hauteurEtage * g.niveaux * gr.nombre,
      methode: [
        `Aire d'influence = ${arrondi(gr.aire, 2)} m² ; Σ quarts de panneaux adjacents`,
        `N_Ed = ${arrondi(nEd, 0)} kN (${g.niveaux} niveaux + toiture + poids propre)`,
        `A_c,req = N_Ed / (${arrondi(R.coefPoteau, 2)} fcd + 1 % fyd) = ${Math.round((nEd * 1000) / (R.coefPoteau * R.fcd + m.pctPoteau * R.fyd))} mm² ; élancement h/25 = ${arrondi(g.hauteurEtage / 25, 3)} m`,
        `Section ${Math.round(a * 100)}×${Math.round(a * 100)} cm ; Aₛ = 1 % A_c → ${barres.texte} = ${Math.round(asFourni)} mm²`,
        `N_Rd = ${arrondi(R.coefPoteau, 2)} A_c fcd + Aₛ fyd = ${arrondi(nRd, 0)} kN → taux d'utilisation ${arrondi(utilisation * 100, 0)} %`,
      ],
    });
  }
  return resultats.sort((a, b) => b.nEd - a.nEd);
}

/* ----------------------------------------------------------------- semelles */
/**
 * Semelle carrée isolée :
 *  A ≥ N_ser / q_adm ; h ≥ max(0,30 ; 0,10 + (B − a)/6) ;
 *  M = q_ult c²/2 en pied de poteau (console) ; Aₛ = M/(0,9 d fyd).
 */
export function dimensionnerSemelles(d, poteaux) {
  const { sol: s, materiaux: m } = d;
  const R = resistances(m, d.norme);
  const portance = max(1, s.portance);
  return poteaux.map((p) => {
    const poidsPoteau = m.densiteBeton * p.a * p.a * d.geometrie.hauteurEtage * d.geometrie.niveaux;
    const nSer = p.nS + poidsPoteau + 0.1 * (p.nS + poidsPoteau); // + 10 % semelle
    const aireReq = nSer / portance;
    let B = plafond(Math.sqrt(aireReq) + 1e-9, 0.1);
    B = max(B, p.a + 0.3, 0.8);
    const h = plafond(max(0.30, 0.10 + (B - p.a) / 6) + 1e-9, 0.05);
    const dF = h * 1000 - 40 - 8; // enrobage semelle 40 mm
    const qUlt = (p.nEd + 0.1 * p.nEd) / (B * B); // kPa
    const c = (B - p.a) / 2;
    const M = (qUlt * c * c) / 2; // kNm/ml
    const asFlex = (M * 1e6) / (0.9 * dF * R.fyd);
    const asMin = 0.0013 * 1000 * dF;
    const as = max(asFlex, asMin);
    const treillis = choisirTreillis(as);
    const contrainte = nSer / (B * B);
    const espaceLibre = Math.min(...d.geometrie.traveesX, ...d.geometrie.porteesY);
    const risqueChevauchement = B > espaceLibre - 0.1;
    const masseAcier = 2 * treillis.as * 0.00785 * B * p.nombre;
    return {
      ...p, B, h, dF, aireReq, nSer, qUlt, M, as, treillis, contrainte,
      sectionTexte: `${String(arrondi(B, 1)).replace('.', ',')}×${String(arrondi(B, 1)).replace('.', ',')}×${String(arrondi(h, 2)).replace('.', ',')} m`,
      risqueChevauchement,
      volumeBeton: B * B * h * p.nombre,
      masseAcier,
      coffrage: 4 * B * h * p.nombre * 0.5, // coffrage partiel (fouille en pleine masse)
      terrassement: (B + 0.5) ** 2 * s.profondeur * p.nombre,
      volumeProprete: (B + 0.2) ** 2 * s.proprete * p.nombre,
      methode: [
        `N_ser = ${arrondi(nSer, 0)} kN (charges de service + 10 % poids propre semelle)`,
        `A_req = N_ser / q_adm = ${arrondi(nSer, 0)}/${portance} = ${arrondi(aireReq, 2)} m² → B = ${arrondi(B, 1)} m`,
        `Contrainte réelle = ${arrondi(contrainte, 0)} kPa ≤ ${portance} kPa`,
        `Console c = (B − a)/2 = ${arrondi(c, 2)} m ; M = qᵤ c²/2 = ${arrondi(M, 1)} kNm/ml`,
        `Aₛ = ${Math.round(as)} mm²/ml → nappe basse 2 sens : ${treillis.texte}`,
        risqueChevauchement ? '⚠️ Semelles très rapprochées : envisager un radier ou des semelles filantes' : 'Semelles espacées : pas de chevauchement',
      ],
    };
  });
}

/* ------------------------------------------------------------ quantitatifs */
export function quantites(d, dalle, poutres, poteaux, semelles) {
  const geo = geometrie(d.geometrie);
  const nDalles = d.geometrie.niveaux + (d.geometrie.dalleToiture ? 1 : 0);
  const volumeDalles = geo.surface * dalle.h * nDalles;
  const volumePoutres = poutres.reduce((s, p) => s + p.volumeBeton, 0);
  const volumePoteaux = poteaux.reduce((s, p) => s + p.volumeBeton, 0);
  const volumeSemelles = semelles.reduce((s, p) => s + p.volumeBeton, 0);
  const volumeProprete = semelles.reduce((s, p) => s + p.volumeProprete, 0);
  const acierDalles = geo.surface * dalle.kgM2 * nDalles;
  const acierPoutres = poutres.reduce((s, p) => s + p.masseAcier, 0);
  const acierPoteaux = poteaux.reduce((s, p) => s + p.masseAcier, 0);
  const acierSemelles = semelles.reduce((s, p) => s + p.masseAcier, 0);
  const coffrageDalles = geo.surface * nDalles;
  const coffragePoutres = poutres.reduce((s, p) => s + p.coffrage, 0);
  const coffragePoteaux = poteaux.reduce((s, p) => s + p.coffrage, 0);
  const coffrageSemelles = semelles.reduce((s, p) => s + p.coffrage, 0);
  const terrassement = semelles.reduce((s, p) => s + p.terrassement, 0);
  return {
    nDalles,
    betonDalles: volumeDalles, betonPoutres: volumePoutres,
    betonPoteaux: volumePoteaux, betonSemelles: volumeSemelles,
    betonProprete: volumeProprete,
    betonTotal: volumeDalles + volumePoutres + volumePoteaux + volumeSemelles,
    acierDalles, acierPoutres, acierPoteaux, acierSemelles,
    acierTotal: acierDalles + acierPoutres + acierPoteaux + acierSemelles,
    coffrageDalles, coffragePoutres, coffragePoteaux, coffrageSemelles,
    coffrageTotal: coffrageDalles + coffragePoutres + coffragePoteaux + coffrageSemelles,
    terrassement,
    surface: geo.surface, surfaceTotale: geo.surfaceTotale,
    betonParM2: (volumeDalles + volumePoutres + volumePoteaux + volumeSemelles) / geo.surfaceTotale,
    acierParM2: (acierDalles + acierPoutres + acierPoteaux + acierSemelles) / geo.surfaceTotale,
  };
}

/* -------------------------------------------------------------------- devis */
export function devis(d, q) {
  const p = d.prix;
  const lignes = [
    { id: 'beton', poste: `Béton armé C${d.materiaux.fck}/${d.materiaux.fck + 5} prêt à l'emploi, fourni et mis en œuvre`, detail: `dalles ${arrondi(q.betonDalles, 1)} + poutres ${arrondi(q.betonPoutres, 1)} + poteaux ${arrondi(q.betonPoteaux, 1)} + semelles ${arrondi(q.betonSemelles, 1)} m³`, quantite: q.betonTotal, unite: 'm³', pu: p.beton, lots: 'Gros œuvre' },
    { id: 'acier', poste: `Aciers HA ${d.materiaux.fyk} B, façonnage et pose`, detail: `dalles ${Math.round(q.acierDalles)} + poutres ${Math.round(q.acierPoutres)} + poteaux ${Math.round(q.acierPoteaux)} + semelles ${Math.round(q.acierSemelles)} kg`, quantite: q.acierTotal, unite: 'kg', pu: p.acier, lots: 'Gros œuvre' },
    { id: 'coffrage', poste: 'Coffrages et étaiements (dalles, poutres, poteaux, semelles)', detail: `${arrondi(q.coffrageTotal, 0)} m² de parement coffré`, quantite: q.coffrageTotal, unite: 'm²', pu: p.coffrage, lots: 'Gros œuvre' },
    { id: 'terrassement', poste: 'Fouilles en rigole / semelles, remblai et évacuation', detail: `${geoInfo(d)}`, quantite: q.terrassement, unite: 'm³', pu: p.terrassement, lots: 'Terrassement' },
    { id: 'proprete', poste: 'Béton de propreté sous semelles', detail: `ép. ${Math.round(d.sol.proprete * 100)} cm`, quantite: q.betonProprete, unite: 'm³', pu: p.proprete, lots: 'Gros œuvre' },
  ];
  for (const l of lignes) l.total = l.quantite * l.pu;

  const complementaires = d.lots.filter((l) => l.actif).map((l) => {
    const quantite = l.base === 'emprise' ? q.surface : q.surfaceTotale;
    return { ...l, quantite, unite: 'm²', total: quantite * l.pu, lots: 'Lots complémentaires (forfait)' };
  });

  const sousTotalGO = lignes.reduce((s, l) => s + l.total, 0);
  const sousTotal = sousTotalGO + complementaires.reduce((s, l) => s + l.total, 0);
  const aleas = (sousTotal * d.options.aleas) / 100;
  const honoraires = ((sousTotal + aleas) * d.options.honoraires) / 100;
  const baseHT = sousTotal + aleas + honoraires;
  const tva = (baseHT * d.options.tva) / 100;
  const total = baseHT + tva;
  return {
    lignes, complementaires, sousTotalGO, sousTotal, aleas, honoraires, baseHT, tva, total,
    coutM2: total / q.surfaceTotale,
    coutM2GO: sousTotalGO / q.surfaceTotale,
  };
}

function geoInfo(d) {
  const g = geometrie(d.geometrie);
  return `fouilles à ${d.sol.profondeur} m, ${g.nPoteaux} semelles`;
}

/* ------------------------------------------- charges horizontales (EC1/EC8) */
/**
 * Vent (EC1, méthode simplifiée) et séisme (EC8, statique équivalent).
 *  - Vent : q_p = 0,613 v_b² c_e (kN/m², terrain catégorie II) ;
 *    H_v = q_p · A_façade · c_f (c_f = 1,0 pression nette) ; M_v = H_v · H/2.
 *  - Séisme : T₁ = 0,075 H^0,75 (portiques béton, EC8) ;
 *    spectre élastique S_e(T₁) par branches (T_B/T_C/T_D selon le sol, η = 1) ;
 *    S_d = S_e · λ / q (λ = 1, q = 3,0) ; V_Ed = S_d · W / g.
 * Poids permanent W estimé : G · SHON + façades.
 */
export function chargesHorizontales(d, dalle, qte) {
  const g = geometrie(d.geometrie);
  const h = d.horizontal;
  const hTot = (qte.nDalles - 1) * d.geometrie.hauteurEtage + dalle.h;
  const perimetre = 2 * (g.longueur + g.largeur);
  const poids = dalle.G * qte.surfaceTotale + d.charges.facade * perimetre * d.geometrie.niveaux; // kN

  // ---- vent ---------------------------------------------------------------
  const ce = Math.min(1.4, Math.max(0.8, 0.9 + 0.02 * (hTot - 6)));
  const qp = (0.613 * h.vb * h.vb * ce) / 1000; // kN/m²
  const aireFacade = perimetre * hTot;           // m² (façades totales)
  const hv = qp * aireFacade;                    // kN (c_f = 1,0)
  const mv = (hv * hTot) / 2;                    // kNm
  const ratioVent = hv / poids;

  // ---- séisme -------------------------------------------------------------
  const S = { A: 1.0, B: 1.2, C: 1.5 }[h.sol] ?? 1.2;
  const branches = { A: { tb: 0.15, tc: 0.4, td: 1.6 }, B: { tb: 0.2, tc: 0.6, td: 2.0 }, C: { tb: 0.2, tc: 0.8, td: 2.0 } }[h.sol]
    ?? { tb: 0.2, tc: 0.6, td: 2.0 };
  const t1 = 0.075 * Math.pow(hTot, 0.75); // s
  const eta = 1.0, qComportement = 3.0, lambdaI = 1.0;
  let se;
  if (t1 <= branches.tb) se = h.ag * S * (1 + (t1 / branches.tb) * (2.5 * eta - 1));
  else if (t1 <= branches.tc) se = 2.5 * h.ag * S * eta;
  else if (t1 <= branches.td) se = 2.5 * h.ag * S * eta * (branches.tc / t1);
  else se = (2.5 * h.ag * S * eta * branches.tc * branches.td) / (t1 * t1);
  const sd = (se * lambdaI) / qComportement;              // m/s²
  const ved = (sd * poids) / 9.81;                         // kN
  const ratioSeisme = ved / poids;

  return {
    poids, hTot,
    vent: {
      vb: h.vb, ce, qp, aireFacade, hv, mv, ratio: ratioVent,
      verdict: verdict(ratioVent, 0.1, 0.15),
      methode: [
        `Vent EC1 (terrain II) : q_p = 0,613 v_b² c_e avec v_b = ${h.vb} m/s et c_e = ${arrondi(ce, 2)} (hauteur ${arrondi(hTot, 2)} m) → q_p = ${arrondi(qp, 3)} kN/m²`,
        `A_façade = 2(L+L')·H = ${Math.round(aireFacade)} m² ; H_v = q_p · A · c_f (c_f = 1,0) = ${Math.round(hv)} kN`,
        `M_v au pied = H_v · H/2 = ${Math.round(mv)} kNm ; poids permanent W ≈ ${Math.round(poids)} kN → H_v/W = ${arrondi(ratioVent * 100, 1)} %`,
      ],
    },
    seisme: {
      ag: h.ag, sol: h.sol, S, t1, se, sd, q: qComportement, lambda: lambdaI,
      ved, ratio: ratioSeisme,
      verdict: verdict(ratioSeisme, 0.1, 0.2),
      methode: [
        `EC8 : a_g = ${h.ag} m/s², sol ${h.sol} (S = ${S}, T_B/T_C/T_D = ${branches.tb}/${branches.tc}/${branches.td} s), λ = ${lambdaI}, q = ${qComportement} (poteaux-poutres)`,
        `Période fondamentale T₁ = 0,075 H^0,75 = 0,075 × ${arrondi(hTot, 2)}^0,75 = ${arrondi(t1, 2)} s`,
        `Spectre élastique S_e(T₁) = ${arrondi(se, 2)} m/s² ; S_d = S_e λ/q = ${arrondi(sd, 2)} m/s²`,
        `V_Ed = S_d · W/g = ${arrondi(sd, 2)} × ${Math.round(poids)}/9,81 = ${Math.round(ved)} kN → ${arrondi(ratioSeisme * 100, 1)} % du poids`,
      ],
    },
  };
}

function verdict(ratio, seuilOk, seuilLimite) {
  if (ratio <= seuilOk) return 'ok';
  if (ratio <= seuilLimite) return 'limite';
  return 'warn';
}

/* ----------------------------------------------------- combinaisons EC0 */
/**
 * Combinaisons de charges d'avant-projet (EC0 / EC1) pour la dalle courante :
 *  - ELU fondamentale : γG·G + γQ·Q → dimensionnement
 *  - ELS caractéristique : G + Q → fondations (N_ser), flèches
 *  - ELS quasi-permanent : G + ψ₂·Q (ψ₂ = 0,3) → tassements, fluage
 */
export function combinaisons(charges, dalle) {
  const g = String(charges.gammaG).replace('.', ',');
  const q = String(charges.gammaQ).replace('.', ',');
  return [
    { id: 'elu', nom: 'ELU fondamentale', formule: `${g}·G + ${q}·Q`, valeur: dalle.qu, usage: 'Dalle, poutres, poteaux — dimensionnement' },
    { id: 'els', nom: 'ELS caractéristique', formule: 'G + Q', valeur: dalle.qs, usage: 'Semelles (N_ser), flèches L/250' },
    { id: 'qp', nom: 'ELS quasi-permanent', formule: 'G + 0,3·Q', valeur: dalle.G + 0.3 * dalle.Q, usage: 'Tassements, fluage, flèches longue durée' },
  ];
}

/* ------------------------------------------------------------ orchestration */
/** Calcule l'ensemble du projet. Retourne un objet immuable, sans effet de bord. */
export function calculer(donnees) {
  const d = donnees;
  const geo = geometrie(d.geometrie);
  const dalle = dimensionnerDalle(d);
  const poutres = dimensionnerPoutres(d, dalle);
  const poteaux = dimensionnerPoteaux(d, dalle, poutres);
  const semelles = dimensionnerSemelles(d, poteaux);
  const q = quantites(d, dalle, poutres, poteaux, semelles);
  const estimation = devis(d, q);
  const horizontal = chargesHorizontales(d, dalle, q);
  const alertes = [];
  if (semelles.some((s) => s.risqueChevauchement)) alertes.push('Certaines semelles se chevauchent : prévoir un radier ou des semelles filantes.');
  if (poteaux.some((p) => p.utilisation > 1)) alertes.push('Poteau surchargé : augmenter la section ou la résistance du béton.');
  if (poutres.some((p) => p.section.utilisation > 1)) alertes.push('Effort tranchant insuffisant sur une poutre : rapprocher les cadres.');
  if (poutres.some((p) => p.flecheTaux > 1)) alertes.push('Flèche supérieure à L/250 sur une poutre : augmenter la hauteur ou prévoir une contre-fleche.');
  if (horizontal.vent.ratio > 0.15) alertes.push('Vent : force de base > 15 % du poids — contreventement à renforcer (rideaux métalliques ou voiles).');
  if (horizontal.seisme.ratio > 0.2) alertes.push('Séisme : effort de base > 20 % du poids — étude dynamique ou ductilité renforcée à prévoir.');
  if (d.geometrie.niveaux > 3) alertes.push('Bâtiment > 3 niveaux : valider vent et séisme par une étude dynamique (méthode statique équivalente ci-dessous).');
  alertes.push('Étude d’avant-projet : contreventement, stabilité d’ensemble, tassements et dynamique du sol non traités — validation par un ingénieur obligatoire.');
  return { date: new Date().toISOString(), version: VERSION, norme: d.norme, geo, dalle, poutres, poteaux, semelles, quantites: q, devis: estimation, horizontal, alertes };
}
