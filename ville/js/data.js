/* ============================================================================
   Mini-ville Mugunga — données du plan (source unique pour le SVG et la 3D)

   Maison d'habitation RDC — Goma / Mugunga — CCLK
   Dessin d'origine : FABRICE NZARUBARA — maître d'ouvrage : links tech innovation
   Dimensions confirmées par le maître d'ouvrage : **8,00 m × 8,00 m**,
   **toiture cachée** (acrotère + versants V5).
   Toutes cotes sont à vérifier sur site.

   Repère du plan : x vers l'est (droite), y vers le sud (bas),
   origine = angle nord-ouest extérieur de la maison. Unité : mètre.
   ========================================================================== */

/** Épaisseur des murs. */
export const T = 0.15;

/** Axes des murs (lignes de centre), en mètres. */
export const AX = [0, 2.51, 3.41, 5.43, 8.0]; // verticaux (x)
export const AY = [0, 4.05, 8.0];             // horizontaux (y)

/** Cotes principales, en centimètres. */
export const COTES = {
  facade: 800,     // 8,00 m
  bayon: [251, 292, 257],
  profA: 405,      // bande nord (cuisine + chambres)
  profB: 395,      // bande sud (véranda + salon + chambre)
  verandaL: 341,   // largeur véranda
};

/**
 * Pièces — cellules entre axes (x, y, l, p) + surfaces intérieures
 * estimées (cellule moins épaisseur des murs).
 */
export const PIECES = [
  { id: 'cuisine',  nom: 'Cuisine',      x: 0,     y: 0,     l: 2.51, p: 4.05, couleur: '#f7e1b5', type: 'pièce' },
  { id: 'chambre1', nom: 'Chambre 1',    x: 2.51,  y: 0,     l: 2.92, p: 4.05, couleur: '#cfe3f0', type: 'pièce' },
  { id: 'chambre2', nom: 'Chambre 2',    x: 5.43,  y: 0,     l: 2.57, p: 4.05, couleur: '#cfe3f0', type: 'pièce' },
  { id: 'veranda',  nom: 'Véranda',      x: 0,     y: 4.05,  l: 3.41, p: 3.95, couleur: '#d8ecd3', type: 'extérieur couvert', aire: 11.0 },
  { id: 'debarras', nom: 'Débarras',     x: 2.3,   y: 4.05,  l: 1.11, p: 1.7,  couleur: '#e4ded2', type: 'débarras', aire: 1.5 },
  { id: 'salon',    nom: 'Salon',        x: 3.41,  y: 4.05,  l: 2.02, p: 3.95, couleur: '#f3d4d0', type: 'pièce' },
  { id: 'chambre3', nom: 'Chambre 3',    x: 5.43,  y: 4.05,  l: 2.57, p: 3.95, couleur: '#cfe3f0', type: 'pièce' },
];

/** Surface intérieure d'une pièce (m²). */
export function airePiece(p) {
  if (p.aire != null) return p.aire;
  return Math.round((p.l - T) * (p.p - T) * 100) / 100;
}

/** Murs porteurs / cloisons (segments d'axe). */
export const MURS = [
  { x1: 0,     y1: 0,     x2: 8.0,  y2: 0,     nom: 'façade nord' },
  { x1: 0,     y1: 4.05,  x2: 8.0,  y2: 4.05,  nom: 'cloison bande' },
  { x1: 3.41,  y1: 8.0,   x2: 8.0,  y2: 8.0,   nom: 'façade sud' },
  { x1: 0,     y1: 0,     x2: 0,    y2: 8.0,   nom: 'façade ouest' },
  { x1: 2.51,  y1: 0,     x2: 2.51, y2: 4.05,  nom: 'cuisine / chambre 1' },
  { x1: 5.43,  y1: 0,     x2: 5.43, y2: 4.05,  nom: 'chambre 1 / chambre 2' },
  { x1: 8.0,   y1: 0,     x2: 8.0,  y2: 8.0,   nom: 'mur mitoyen' },
  { x1: 3.41,  y1: 4.05,  x2: 3.41, y2: 8.0,   nom: 'véranda / salon' },
  { x1: 5.43,  y1: 4.05,  x2: 5.43, y2: 8.0,   nom: 'salon / chambre 3' },
  { x1: 2.3,   y1: 4.05,  x2: 2.3,  y2: 5.75,  nom: 'débarras' },
  { x1: 2.3,   y1: 5.75,  x2: 3.41, y2: 5.75,  nom: 'débarras' },
];

/**
 * Ouvertures : sens = 'H' (mur horizontal, y fixe) ou 'V' (mur vertical, x fixe).
 * pos = position absolue le long du mur (x pour H, y pour V), l = largeur.
 */
export const OUVERTURES = [
  // --- fenêtres
  { sens: 'H', y: 0,    pos: 0.85,  l: 1.2, type: 'fenetre', piece: 'cuisine',  legende: 'F1' },
  { sens: 'H', y: 0,    pos: 3.05,  l: 1.2, type: 'fenetre', piece: 'chambre1', legende: 'F2' },
  { sens: 'H', y: 0,    pos: 6.15,  l: 1.2, type: 'fenetre', piece: 'chambre2', legende: 'F3' },
  { sens: 'V', x: 0,    pos: 0.85,  l: 1.1, type: 'fenetre', piece: 'cuisine',  legende: 'F0' },
  { sens: 'V', x: 0,    pos: 5.3,   l: 1.1, type: 'fenetre', piece: 'veranda',  legende: 'F8' },
  { sens: 'H', y: 8.0,  pos: 6.15,  l: 1.2, type: 'fenetre', piece: 'chambre3', legende: 'F6' },
  { sens: 'H', y: 8.0,  pos: 3.85,  l: 1.1, type: 'fenetre', piece: 'salon',    legende: 'F7' },
  // --- portes
  { sens: 'H', y: 4.05, pos: 0.65,  l: 0.9, type: 'porte', piece: 'cuisine',  legende: 'P1', pivot: 'gauche' },
  { sens: 'H', y: 4.05, pos: 3.05,  l: 0.9, type: 'porte', piece: 'chambre1', legende: 'P2', pivot: 'gauche' },
  { sens: 'H', y: 4.05, pos: 6.15,  l: 0.9, type: 'porte', piece: 'chambre2', legende: 'P3', pivot: 'gauche' },
  { sens: 'V', x: 3.41, pos: 5.5,   l: 1.0, type: 'porte', piece: 'salon',    legende: 'P4 (entrée)', pivot: 'gauche' },
  { sens: 'V', x: 5.43, pos: 5.45,  l: 0.9, type: 'porte', piece: 'chambre3', legende: 'P5', pivot: 'gauche' },
  { sens: 'H', y: 5.75, pos: 2.55,  l: 0.7, type: 'porte', piece: 'debarras', legende: 'P6', pivot: 'droite' },
  // NB : le mur est (x = 8,00) est mitoyen du jumeau — pas d'ouverture.
];

/* ------------------------------------------------------------- extérieurs */

/** Emprise de la parcelle (rectangles dans le repère du plan). */
export const PARCELLE = { x: -2.05, y: -0.55, l: 10.13, p: 17.9 };

/** Véranda : poteaux au sud (x,y dans le repère du plan). */
export const POTEAUX = [
  { x: 0.3, y: 7.72 }, { x: 1.7, y: 7.72 }, { x: 3.1, y: 7.72 },
];

/** Garage + parking couvert (sud-est), marches et portails. */
export const EXTERIEURS = {
  garage:   { x: 4.55, y: 10.2, l: 3.5, p: 2.8 },
  parking:  { x: 4.55, y: 13.0, l: 3.5, p: 3.4 },
  marches:  { x: 1.0, y: 8.15, l: 2.2, p: 0.45, n: 2 },
  portailPieton: { x: 0.6, y: 17.35, l: 0.9 },
  portailVoiture: { x: 1.9, y: 17.35, l: 2.6 },
};

/** Quelques arbres de la parcelle (x, y, type). */
export const ARBRES = [
  { x: -1.0, y: 9.4,  type: 'fruitier', h: 3.2 },
  { x: 2.7,  y: 12.6, type: 'palmier',  h: 4.2 },
  { x: -0.9, y: 15.2, type: 'fruitier', h: 2.8 },
  { x: 6.2,  y: 9.4,  type: 'buisson',  h: 1.1 },
  { x: 2.6,  y: 10.6, type: 'buisson',  h: 0.9 },
];

/** Cartouche du plan (reprise du plan d'origine). */
export const CARTOUCHE = {
  ouvrage: 'RDC / GOMA / MUGUNGA — CCLK',
  dessinateur: 'FABRICE NZARUBARA',
  maitreOuvrage: 'links tech innovation',
  titre: "MAISON D'HABITATION",
  numero: '001',
  format: 'A3',
  mention: 'Maison 8,00 × 8,00 m — toiture cachée (versants V5). Toutes cotes à vérifier sur site.',
};
