/* ============================================================================
   Mini-ville Mugunga — données du plan (source unique pour le SVG et la 3D)

   Maison d'habitation RDC — Goma / Mugunga — CCLK
   Dessin d'origine : FABRICE NZARUBARA — maître d'ouvrage : links tech innovation
   Plan validé : « plan fab » — **maison 8,00 m × 8,00 m**, **toiture cachée**
   (acrotère, versants V5), véranda 4 × 1 m au sud.
   Toutes cotes sont à vérifier sur site.

   Repère du plan : x vers l'est (droite), y vers le sud (bas),
   origine = angle nord-ouest extérieur de la maison. Unité : mètre.
   ========================================================================== */

/** Épaisseur des murs. */
export const T = 0.15;

/** Axes des murs (lignes de centre), en mètres. */
export const AX = [0, 4, 6, 8];   // verticaux (x)
export const AY = [0, 2, 8];      // horizontaux principaux (y)

/** Cotes principales, en centimètres. */
export const COTES = {
  facade: 800,     // 8,00 m
  bayon: [400, 200, 200], // cuisine | ch enfant | ch visite
  profA: 200,      // bande nord (cuisine + chambres enfants/visite)
  profB: 600,      // bande sud (salon, chambre parents)
  verandaL: 400,   // largeur véranda
  verandaP: 100,   // profondeur véranda
};

/**
 * Pièces — cellules du plan (x, y, l, p) telles que cotées sur le croquis.
 * aire = surface nominale du croquis (les cellules 8 × 8 se recouvrent exactement).
 */
export const PIECES = [
  { id: 'cuisine',   nom: 'Cuisine',               x: 0, y: 0, l: 4, p: 2, couleur: '#f7e1b5', type: 'pièce', aire: 8 },
  { id: 'chenfant',  nom: 'Chambre enfant',        x: 4, y: 0, l: 2, p: 2, couleur: '#cfe3f0', type: 'pièce', aire: 4 },
  { id: 'chvisite',  nom: 'Chambre visite',        x: 6, y: 0, l: 2, p: 2, couleur: '#cfe3f0', type: 'pièce', aire: 4 },
  { id: 'salon',     nom: 'Salle à manger & salon', x: 0, y: 2, l: 4, p: 6, couleur: '#f3d4d0', type: 'pièce', aire: 24 },
  { id: 'distrib',   nom: 'Distribution',          x: 4, y: 2, l: 2, p: 2, couleur: '#efe9dd', type: 'circulation', aire: 4 },
  { id: 'toilette',  nom: 'Toilette & douche',     x: 6, y: 2, l: 2, p: 1, couleur: '#d9e8ef', type: 'sanitaire', aire: 2 },
  { id: 'douchep',   nom: 'Douche parents',        x: 6, y: 3, l: 2, p: 1, couleur: '#d9e8ef', type: 'sanitaire', aire: 2 },
  { id: 'chparent',  nom: 'Chambre parents',       x: 4, y: 4, l: 4, p: 4, couleur: '#cfe3f0', type: 'pièce', aire: 16 },
  { id: 'veranda',   nom: 'Véranda',               x: 0, y: 8, l: 4, p: 1, couleur: '#d8ecd3', type: 'extérieur couvert', aire: 4 },
];

/** Surface d'une pièce (m²). */
export function airePiece(p) {
  if (p.aire != null) return p.aire;
  return Math.round((p.l - T) * (p.p - T) * 100) / 100;
}

/** Murs porteurs / cloisons (segments d'axe). */
export const MURS = [
  { x1: 0, y1: 0, x2: 8, y2: 0, nom: 'façade nord' },
  { x1: 0, y1: 2, x2: 8, y2: 2, nom: 'cloison bande nord' },
  { x1: 6, y1: 3, x2: 8, y2: 3, nom: 'toilette / douche parents' },
  { x1: 4, y1: 4, x2: 8, y2: 4, nom: 'chambre parents nord' },
  { x1: 0, y1: 8, x2: 4, y2: 8, nom: 'façade sud salon' },
  { x1: 4, y1: 8, x2: 8, y2: 8, nom: 'façade sud chambre parents' },
  { x1: 0, y1: 0, x2: 0, y2: 8, nom: 'façade ouest' },
  { x1: 4, y1: 0, x2: 4, y2: 2, nom: 'cuisine / chambre enfant' },
  { x1: 6, y1: 0, x2: 6, y2: 2, nom: 'chambre enfant / chambre visite' },
  { x1: 8, y1: 0, x2: 8, y2: 8, nom: 'façade est' },
  { x1: 6, y1: 2, x2: 6, y2: 4, nom: 'distribution / sanitaires' },
  { x1: 4, y1: 4, x2: 4, y2: 8, nom: 'salon / chambre parents' },
];

/**
 * Ouvertures : sens = 'H' (mur horizontal, y fixe) ou 'V' (mur vertical, x fixe).
 * pos = position absolue le long du mur (x pour H, y pour V), l = largeur.
 * dir = sens d'ouverture de la porte ('nord' | 'sud' | 'est' | 'ouest').
 */
export const OUVERTURES = [
  // --- fenêtres
  { sens: 'H', y: 0, pos: 1.0,  l: 1.2, type: 'fenetre', piece: 'cuisine',  legende: 'F1' },
  { sens: 'H', y: 0, pos: 4.5,  l: 1.0, type: 'fenetre', piece: 'chenfant', legende: 'F2' },
  { sens: 'H', y: 0, pos: 6.5,  l: 1.0, type: 'fenetre', piece: 'chvisite', legende: 'F3' },
  { sens: 'V', x: 0, pos: 2.7,  l: 1.0, type: 'fenetre', piece: 'salon',    legende: 'F4' },
  { sens: 'V', x: 8, pos: 3.2,  l: 0.6, type: 'fenetre', piece: 'douchep',  legende: 'F5' },
  { sens: 'H', y: 8, pos: 5.7,  l: 1.45, type: 'fenetre', piece: 'chparent', legende: 'F6' },
  // --- portes
  { sens: 'H', y: 2, pos: 1.3,  l: 1.6, type: 'porte', piece: 'cuisine',  legende: 'P1', dir: 'nord', double: true },
  { sens: 'H', y: 2, pos: 4.5,  l: 0.8, type: 'porte', piece: 'chenfant', legende: 'P2', dir: 'nord' },
  { sens: 'H', y: 2, pos: 6.5,  l: 0.8, type: 'porte', piece: 'chvisite', legende: 'P3', dir: 'nord' },
  { sens: 'V', x: 6, pos: 2.3,  l: 0.7, type: 'porte', piece: 'toilette', legende: 'P4', dir: 'ouest' },
  { sens: 'H', y: 4, pos: 4.4,  l: 0.9, type: 'porte', piece: 'chparent', legende: 'P5', dir: 'sud' },
  { sens: 'H', y: 4, pos: 6.6,  l: 0.8, type: 'porte', piece: 'douchep',  legende: 'P6', dir: 'sud' },
  { sens: 'H', y: 8, pos: 1.3,  l: 1.6, type: 'porte', piece: 'salon',    legende: 'P7', dir: 'nord', double: true },
];

/* ------------------------------------------------------------- extérieurs */

/** Emprise de la parcelle (rectangles dans le repère du plan). */
export const PARCELLE = { x: -2.05, y: -0.55, l: 11.65, p: 17.9 };

/** Véranda : poteaux carrés au sud (x,y dans le repère du plan) — un poteau à gauche, double poteau au milieu. */
export const POTEAUX = [
  { x: 0.42, y: 8.72 }, { x: 1.76, y: 8.72 }, { x: 2.24, y: 8.72 },
];

/** Garage + parking couvert (sud-est), marches et portails. */
export const EXTERIEURS = {
  garage:   { x: 6.1, y: 10.2, l: 3.5, p: 2.8 },
  parking:  { x: 6.1, y: 13.0, l: 3.5, p: 3.4 },
  marches:  { x: 0.6, y: 9.0, l: 2.8, p: 0.45, n: 2 },
  portailPieton: { x: 0.6, y: 17.35, l: 0.9 },
  portailVoiture: { x: 1.9, y: 17.35, l: 2.6 },
};

/** Quelques arbres de la parcelle (x, y, type). */
export const ARBRES = [
  { x: -1.2, y: 10.0, type: 'fruitier', h: 3.2 },
  { x: 2.4,  y: 12.8, type: 'palmier',  h: 4.2 },
  { x: -1.0, y: 15.2, type: 'fruitier', h: 2.8 },
  { x: 7.8,  y: 11.0, type: 'buisson',  h: 1.1 },
  { x: 3.0,  y: 10.8, type: 'buisson',  h: 0.9 },
  { x: 3.95, y: 9.45, type: 'cordyline', h: 1.25 },
  { x: -0.45, y: 9.5, type: 'cordyline', h: 1.05 },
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
