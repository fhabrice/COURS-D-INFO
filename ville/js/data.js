/* ============================================================================
   Mini-ville Mugunga — données du plan (source unique pour le SVG et la 3D)

   Relevé indicatif d'après le plan n° 001 « MAISON D'HABITATION »
   (RDC / GOMA / MUGUNGA — CCLK — dessin : FABRICE NZARUBARA —
   maître d'ouvrage : links tech innovation).
   Toutes cotes sont à vérifier sur site.

   Repère du plan : x vers l'est (droite), y vers le sud (bas),
   origine = angle nord-ouest extérieur de la maison. Unité : mètre.
   ========================================================================== */

/** Épaisseur des murs. */
export const T = 0.15;

/** Axes des murs (lignes de centre), en mètres. */
export const AX = [0, 2.27, 3.075, 4.91, 7.205]; // verticaux (x)
export const AY = [0, 2.56, 5.06];               // horizontaux (y)

/** Cotes du plan, en centimètres, telles que relevées. */
export const COTES = {
  facade: 720.5,   // trame avant 227 + 264 + 232
  bayon: [227, 264, 232],
  profA: 256,      // bande nord (cuisine + chambres)
  profB: 250,      // bande sud (véranda + salon + chambre)
  verandaL: 291.5, // largeur véranda
};

/**
 * Pièces — cellules entre axes (x, y, l, p) + surfaces intérieures
 * estimées (cellule moins épaisseur des murs).
 */
export const PIECES = [
  { id: 'cuisine',  nom: 'Cuisine',      x: 0,      y: 0,     l: 2.27,  p: 2.56, couleur: '#f7e1b5', type: 'pièce' },
  { id: 'chambre1', nom: 'Chambre 1',    x: 2.27,   y: 0,     l: 2.64,  p: 2.56, couleur: '#cfe3f0', type: 'pièce' },
  { id: 'chambre2', nom: 'Chambre 2',    x: 4.91,   y: 0,     l: 2.295, p: 2.56, couleur: '#cfe3f0', type: 'pièce' },
  { id: 'veranda',  nom: 'Véranda',      x: 0,      y: 2.56,  l: 3.075, p: 2.5,  couleur: '#d8ecd3', type: 'extérieur couvert', aire: 5.8 },
  { id: 'debarras', nom: 'Débarras',     x: 2.075,  y: 2.56,  l: 1.0,   p: 1.075, couleur: '#e4ded2', type: 'débarras', aire: 0.8 },
  { id: 'salon',    nom: 'Salon',        x: 3.075,  y: 2.56,  l: 1.835, p: 2.5,  couleur: '#f3d4d0', type: 'pièce' },
  { id: 'chambre3', nom: 'Chambre 3',    x: 4.91,   y: 2.56,  l: 2.295, p: 2.5,  couleur: '#cfe3f0', type: 'pièce' },
];

/** Surface intérieure d'une pièce (m²). */
export function airePiece(p) {
  if (p.aire != null) return p.aire;
  return Math.round((p.l - T) * (p.p - T) * 100) / 100;
}

/** Murs porteurs / cloisons (segments d'axe). */
export const MURS = [
  { x1: 0,      y1: 0,     x2: 7.205, y2: 0,     nom: 'façade nord' },
  { x1: 0,      y1: 2.56,  x2: 7.205, y2: 2.56,  nom: 'cloison bande' },
  { x1: 3.075,  y1: 5.06,  x2: 7.205, y2: 5.06,  nom: 'façade sud' },
  { x1: 0,      y1: 0,     x2: 0,     y2: 5.06,  nom: 'façade ouest' },
  { x1: 2.27,   y1: 0,     x2: 2.27,  y2: 2.56,  nom: 'cuisine / chambre 1' },
  { x1: 4.91,   y1: 0,     x2: 4.91,  y2: 2.56,  nom: 'chambre 1 / chambre 2' },
  { x1: 7.205,  y1: 0,     x2: 7.205, y2: 5.06,  nom: 'mur mitoyen' },
  { x1: 3.075,  y1: 2.56,  x2: 3.075, y2: 5.06,  nom: 'véranda / salon' },
  { x1: 4.91,   y1: 2.56,  x2: 4.91,  y2: 5.06,  nom: 'salon / chambre 3' },
  { x1: 2.075,  y1: 2.56,  x2: 2.075, y2: 3.635, nom: 'débarras' },
  { x1: 2.075,  y1: 3.635, x2: 3.075, y2: 3.635, nom: 'débarras' },
];

/**
 * Ouvertures : sens = 'H' (mur horizontal, y fixe) ou 'V' (mur vertical, x fixe).
 * pos = position le long du mur, l = largeur de l'ouverture.
 */
export const OUVERTURES = [
  // --- fenêtres (pos = coordonnée absolue le long du mur)
  { sens: 'H', y: 0,    pos: 0.75,  l: 1.0,  type: 'fenetre',  piece: 'cuisine',  legende: 'F1' },
  { sens: 'H', y: 0,    pos: 2.85,  l: 1.0,  type: 'fenetre',  piece: 'chambre1', legende: 'F2' },
  { sens: 'H', y: 0,    pos: 5.55,  l: 1.0,  type: 'fenetre',  piece: 'chambre2', legende: 'F3' },
  { sens: 'V', x: 0,    pos: 0.75,  l: 0.9,  type: 'fenetre',  piece: 'cuisine',  legende: 'F0' },
  { sens: 'H', y: 5.06, pos: 5.55,  l: 1.0,  type: 'fenetre',  piece: 'chambre3', legende: 'F6' },
  { sens: 'H', y: 5.06, pos: 3.45,  l: 0.9,  type: 'fenetre',  piece: 'salon',    legende: 'F7' },
  { sens: 'V', x: 0,    pos: 3.4,   l: 0.9,  type: 'fenetre',  piece: 'veranda',  legende: 'F8' },
  // NB : le mur est (x = 7,205) est mitoyen du jumeau — pas d'ouverture.
  // --- portes (pos = début de l'ouverture le long du mur)
  { sens: 'H', y: 2.56, pos: 0.55,  l: 0.8,  type: 'porte', piece: 'cuisine',  legende: 'P1', pivot: 'gauche' },
  { sens: 'H', y: 2.56, pos: 2.85,  l: 0.8,  type: 'porte', piece: 'chambre1', legende: 'P2', pivot: 'gauche' },
  { sens: 'H', y: 2.56, pos: 5.55,  l: 0.8,  type: 'porte', piece: 'chambre2', legende: 'P3', pivot: 'gauche' },
  { sens: 'V', x: 3.075, pos: 3.35, l: 0.9,  type: 'porte', piece: 'salon',    legende: 'P4 (entrée)', pivot: 'gauche' },
  { sens: 'V', x: 4.91, pos: 3.3,   l: 0.8,  type: 'porte', piece: 'chambre3', legende: 'P5', pivot: 'gauche' },
  { sens: 'H', y: 3.635, pos: 2.2,  l: 0.6,  type: 'porte', piece: 'debarras', legende: 'P6', pivot: 'droite' },
];

/* ------------------------------------------------------------- extérieurs */

/** Emprise de la parcelle (rectangles dans le repère du plan). */
export const PARCELLE = { x: -1.85, y: -0.55, l: 9.13, p: 17.9 };

/** Véranda : poteaux au sud (x,y dans le repère du plan). */
export const POTEAUX = [
  { x: 0.28, y: 4.83 }, { x: 1.5, y: 4.83 }, { x: 2.72, y: 4.83 },
];

/** Garage + parking couvert (sud-est), marches et portails. */
export const EXTERIEURS = {
  garage:   { x: 3.68, y: 10.2, l: 3.6, p: 2.8 },
  parking:  { x: 3.68, y: 13.0, l: 3.6, p: 3.4 },
  marches:  { x: 0.9, y: 5.21, l: 2.2, p: 0.45, n: 2 },
  portailPieton: { x: 0.6, y: 17.35, l: 0.9 },
  portailVoiture: { x: 1.9, y: 17.35, l: 2.6 },
};

/** Quelques arbres de la parcelle (x, y, type). */
export const ARBRES = [
  { x: -1.0, y: 8.2, type: 'fruitier', h: 3.2 },
  { x: 2.7,  y: 12.6, type: 'palmier', h: 4.2 },
  { x: -0.9, y: 15.2, type: 'fruitier', h: 2.8 },
  { x: 5.4,  y: 7.4, type: 'buisson', h: 1.1 },
  { x: 2.6,  y: 8.0, type: 'buisson', h: 0.9 },
];

/** Cartouche du plan (reprise du plan d'origine). */
export const CARTOUCHE = {
  ouvrage: 'RDC / GOMA / MUGUNGA — CCLK',
  dessinateur: 'FABRICE NZARUBARA',
  maitreOuvrage: 'links tech innovation',
  titre: "MAISON D'HABITATION",
  numero: '001',
  format: 'A3',
  mention: 'Toutes cotes sont à vérifier sur site — relevé indicatif.',
};
