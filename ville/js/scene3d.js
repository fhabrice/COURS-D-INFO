/* ============================================================================
   Mini-ville Mugunga — maquette 3D (Three.js, vendored dans vendor/)

   La maison du plan RDC est construite à partir de js/data.js, puis dupliquée
   en jumelle (mur mitoyen à l'est) au sein d'une petite résidence : rue,
   trottoirs, voisins, jardin, garage et parking couvert.
   Repère monde = repère du plan (x est, z sud, y haut).
   ========================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import {
  T, MURS, OUVERTURES, POTEAUX, EXTERIEURS, ARBRES, PARCELLE,
} from './data.js?v=20261220';

const HAUTEUR = 2.85;   // haut des murs (sous les rives)
const RIVE = 0.35;      // débord de toiture
const CRÊTE = 1.35;     // hauteur du toit au faîtage

/* ------------------------------------------------------------- matières */

function palette() {
  return {
    mur: new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.92 }),
    soubassement: new THREE.MeshStandardMaterial({ color: 0x3a373e, roughness: 0.85 }),
    panneau: new THREE.MeshStandardMaterial({ color: 0xded3c0, roughness: 1 }),
    pierre: new THREE.MeshStandardMaterial({ color: 0xb5a288, roughness: 1 }),
    joint: new THREE.MeshStandardMaterial({ color: 0x8f8574, roughness: 1 }),
    toit: new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.82 }),
    toitClair: new THREE.MeshStandardMaterial({ color: 0x5b6169, roughness: 0.82 }),
    verre: new THREE.MeshStandardMaterial({
      color: 0x86b0cf, roughness: 0.12, metalness: 0.25,
      transparent: true, opacity: 0.62, emissive: 0xffb765, emissiveIntensity: 0,
    }),
    bois: new THREE.MeshStandardMaterial({ color: 0x3c4248, roughness: 0.55, metalness: 0.35 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 0.45, metalness: 0.55 }),
    lame: new THREE.MeshStandardMaterial({ color: 0x6b5238, roughness: 0.72, metalness: 0.08 }),
    led: new THREE.MeshStandardMaterial({ color: 0x2f2b26, emissive: 0xffb46e, emissiveIntensity: 0.25, roughness: 0.6 }),
    beton: new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.95 }),
    route: new THREE.MeshStandardMaterial({ color: 0x4b4c50, roughness: 1 }),
    gazon: new THREE.MeshStandardMaterial({ color: 0x79a85f, roughness: 1 }),
    gazonClair: new THREE.MeshStandardMaterial({ color: 0x8ab86a, roughness: 1 }),
    terre: new THREE.MeshStandardMaterial({ color: 0xc7b299, roughness: 1 }),
    cloture: new THREE.MeshStandardMaterial({ color: 0xece3d2, roughness: 0.95 }),
    tronc: new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 }),
    feuillage: new THREE.MeshStandardMaterial({ color: 0x4e8f47, roughness: 1 }),
    feuillage2: new THREE.MeshStandardMaterial({ color: 0x67a352, roughness: 1 }),
    feuillageRouge: new THREE.MeshStandardMaterial({ color: 0x8c3b3b, roughness: 1 }),
    fleurs: new THREE.MeshStandardMaterial({ color: 0xd96a5c, roughness: 0.9 }),
  };
}

/* ------------------------------------------------------------ géométries */

function boite(w, h, d, mat, x, y, z, { ombre = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = ombre;
  m.receiveShadow = true;
  return m;
}

/** Toit à quatre pans (hache) : base w×d à y=0, faîtage à y=h. */
function geometrieToit(w, d, h) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  const t = [];
  const push = (a, b, c) => t.push(...a, ...b, ...c);
  if (w >= d) {
    const r = d / 2;
    const rx0 = x0 + r, rx1 = x1 - r;
    const c0 = [rx0, h, 0], c1 = [rx1, h, 0];
    // pans sud / nord
    push([x0, 0, z1], [x1, 0, z1], c1); push([x0, 0, z1], c1, c0);
    push([x1, 0, z0], [x0, 0, z0], c0); push([x1, 0, z0], c0, c1);
    // noues est / ouest
    push([x1, 0, z1], [x1, 0, z0], c1);
    push([x0, 0, z0], [x0, 0, z1], c0);
  } else {
    const r = w / 2;
    const rz0 = z0 + r, rz1 = z1 - r;
    const c0 = [0, h, rz0], c1 = [0, h, rz1];
    push([x1, 0, z0], [x1, 0, z1], c1); push([x1, 0, z0], c1, c0);
    push([x0, 0, z1], [x0, 0, z0], c0); push([x0, 0, z1], c0, c1);
    push([x1, 0, z1], [x0, 0, z1], c1);
    push([x0, 0, z0], [x1, 0, z0], c0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
  g.computeVertexNormals();
  return g;
}

function toit(w, d, h, mat, x, y, z) {
  const m = new THREE.Mesh(geometrieToit(w, d, h), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ---------------------------------------------------------------- maison */

/**
 * Construit la maison du plan.
 * @param {object} M matériaux
 * @param {boolean} jumeau miroir éventuel à l'est (non utilisé : la maison est isolée)
 */
function construireMaison(M, jumeau = false) {
  const g = new THREE.Group();
  const MIROIR = 2 * 8.0; // x' = 16,0 − x (mur mitoyen en x = 8,00)
  const fx = (x) => (jumeau ? MIROIR - x : x);
  const verres = [];

  // --- murs avec ouvertures
  for (const mur of MURS) {
    if (jumeau && mur.x1 === 8.0 && mur.x2 === 8.0) continue; // mur mitoyen partagé

    const x1 = fx(mur.x1), x2 = fx(mur.x2);
    const z1 = mur.y1, z2 = mur.y2;
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const debut = horizontal ? Math.min(x1, x2) : Math.min(z1, z2);
    const fin = horizontal ? Math.max(x1, x2) : Math.max(z1, z2);
    const L = fin - debut;

    // ouvertures de ce mur (pos absolue du plan → position relative au segment)
    const debutOrig = horizontal ? Math.min(mur.x1, mur.x2) : Math.min(mur.y1, mur.y2);
    const finOrig = horizontal ? Math.max(mur.x1, mur.x2) : Math.max(mur.y1, mur.y2);
    const ouvs = OUVERTURES
      .filter((o) => {
        const memeAxe = o.sens === 'H'
          ? (mur.y1 === mur.y2 && Math.abs(o.y - mur.y1) < 1e-6)
          : (mur.x1 === mur.x2 && Math.abs(o.x - mur.x1) < 1e-6);
        return memeAxe && o.pos > debutOrig + 1e-6 && o.pos + o.l < finOrig - 1e-6;
      })
      .map((o) => {
        let rel = o.pos - debutOrig;
        if (jumeau && horizontal) rel = L - rel - o.l;
        return { ...o, rel };
      })
      .sort((a, b) => a.rel - b.rel);

    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const place = (relDebut, relFin, y0, y1, mat, epaisseur = T) => {
      const len = relFin - relDebut;
      const milieu = debut + (relDebut + relFin) / 2;
      if (horizontal) {
        g.add(boite(len, y1 - y0, epaisseur, mat, milieu, (y0 + y1) / 2, cz));
      } else {
        g.add(boite(epaisseur, y1 - y0, len, mat, cx, (y0 + y1) / 2, milieu));
      }
    };

    let curseur = 0;
    for (const o of ouvs) {
      const a = Math.max(0, o.rel), b = Math.min(L, o.rel + o.l);
      if (b - a < 0.05) continue;
      if (a > curseur) place(curseur, a, 0, HAUTEUR, M.mur);
      const len = b - a, milieu = debut + (a + b) / 2;
      if (o.type === 'fenetre') {
        place(a, b, 0, 0.9, M.mur);            // allège
        place(a, b, 2.15, HAUTEUR, M.mur);     // linteau
        const vitre = o.sens === 'H'
          ? boite(len - 0.03, 1.22, 0.1, M.verre, milieu, 1.525, cz)
          : boite(0.1, 1.22, len - 0.03, M.verre, cx, 1.525, milieu);
        verres.push(vitre);
        g.add(vitre);
        const meneau = o.sens === 'H'
          ? boite(0.05, 1.22, 0.13, M.bois, milieu, 1.525, cz)
          : boite(0.13, 1.22, 0.05, M.bois, cx, 1.525, milieu);
        g.add(meneau);
        const traverse = o.sens === 'H'
          ? boite(len - 0.03, 0.05, 0.13, M.bois, milieu, 1.525, cz)
          : boite(0.13, 0.05, len - 0.03, M.bois, cx, 1.525, milieu);
        g.add(traverse);
      } else {
        place(a, b, 2.15, HAUTEUR, M.mur);     // linteau porte
        const porte = o.sens === 'H'
          ? boite(len - 0.08, 2.12, 0.09, M.bois, milieu, 1.06, cz)
          : boite(0.09, 2.12, len - 0.08, M.bois, cx, 1.06, milieu);
        g.add(porte);
      }
      curseur = b;
    }
    if (curseur < L) place(curseur, L, 0, HAUTEUR, M.mur);
  }

  // --- soubassement
  const ext = { x0: fx(-0.075), x1: fx(8.075), z0: -0.075, z1: 8.075 };
  const bx0 = Math.min(ext.x0, ext.x1), bx1 = Math.max(ext.x0, ext.x1);
  g.add(boite(bx1 - bx0 + 0.06, 0.38, ext.z1 - ext.z0 + 0.06, M.soubassement,
    (bx0 + bx1) / 2, 0.19, (ext.z0 + ext.z1) / 2));

  // --- toiture cachée : dalle, acrotère (parapet) et versants V5 en retrait
  const toiture = [];
  const cxM = (bx0 + bx1) / 2, czM = (ext.z0 + ext.z1) / 2;
  const largM = bx1 - bx0, profM = ext.z1 - ext.z0;
  const dalleToit = boite(largM + 0.26, 0.15, profM + 0.26, M.mur, cxM, HAUTEUR + 0.075, czM);
  g.add(dalleToit); toiture.push(dalleToit);
  const HP = 0.62, EP = 0.2, yP = HAUTEUR + 0.15 + HP / 2;
  const parapets = [
    boite(largM + 0.26, HP, EP, M.mur, cxM, yP, ext.z0 + EP / 2),
    boite(largM + 0.26, HP, EP, M.mur, cxM, yP, ext.z1 - EP / 2),
    boite(EP, HP, profM - 2 * EP, M.mur, bx0 + EP / 2, yP, czM),
    boite(EP, HP, profM - 2 * EP, M.mur, bx1 - EP / 2, yP, czM),
  ];
  for (const par of parapets) { g.add(par); toiture.push(par); }
  // bandeau sombre en couronnement (style façade de référence)
  const bandeaux = [
    boite(largM + 0.34, 0.07, EP + 0.1, M.toitClair, cxM, HAUTEUR + 0.15 + HP + 0.035, ext.z0 + EP / 2),
    boite(largM + 0.34, 0.07, EP + 0.1, M.toitClair, cxM, HAUTEUR + 0.15 + HP + 0.035, ext.z1 - EP / 2),
    boite(EP + 0.1, 0.07, profM - 2 * EP, M.toitClair, bx0 + EP / 2, HAUTEUR + 0.15 + HP + 0.035, czM),
    boite(EP + 0.1, 0.07, profM - 2 * EP, M.toitClair, bx1 - EP / 2, HAUTEUR + 0.15 + HP + 0.035, czM),
  ];
  for (const b of bandeaux) { g.add(b); toiture.push(b); }
  const toitCache = toit(largM - 0.7, profM - 0.7, 0.42, M.toit, cxM, HAUTEUR + 0.15, czM);
  g.add(toitCache); toiture.push(toitCache);

  // --- véranda sud (style façade de référence) : porche, poteaux, grille, auvent
  for (const p of POTEAUX) {
    g.add(boite(0.32, 2.66, 0.32, M.mur, fx(p.x), 1.33, p.y));         // poteau blanc
    g.add(boite(0.42, 0.38, 0.42, M.soubassement, fx(p.x), 0.19, p.y)); // socle pierre
  }
  g.add(boite(Math.abs(fx(4) - fx(0)) + 0.6, 0.22, 1.62, M.mur,
    (fx(4) + fx(0)) / 2, 2.66, 8.62));                                  // fascia blanche
  const auvent = boite(Math.abs(fx(4) - fx(0)) + 0.72, 0.08, 1.74, M.toitClair,
    (fx(4) + fx(0)) / 2, 2.81, 8.62);                                   // dalle d'auvent
  g.add(auvent); toiture.push(auvent);
  // grille de sécurité devant la baie vitrée du salon (porte double)
  for (let i = 0; i <= 6; i++) {
    g.add(boite(0.035, 2.32, 0.05, M.metal, fx(1.38 + i * 0.25), 1.21, 8.13));
  }
  g.add(boite(1.6, 0.05, 0.06, M.metal, fx(2.13), 2.32, 8.13));        // traverse haute
  g.add(boite(1.6, 0.05, 0.06, M.metal, fx(2.13), 0.12, 8.13));        // traverse basse
  // panneaux décoratifs texturés sur la façade sud
  const panneauSud = (x0, x1) => {
    const a = fx(x0), b = fx(x1);
    g.add(boite(Math.abs(b - a), 2.0, 0.07, M.panneau, (a + b) / 2, 1.55, 8.1));
  };
  panneauSud(0.25, 1.15);
  panneauSud(4.35, 5.5);

  // --- architecture moderne : fascia lamellé, écrans brise-soleil, bandes LED
  // lames verticales sur le bord de l'auvent (fascia lamellé)
  for (let i = 0; i < 18; i++) {
    g.add(boite(0.09, 0.24, 0.055, M.lame, fx(-0.3 + i * 0.264), 2.66, 9.465, { ombre: false }));
  }
  // écrans de lames verticales encadrant la véranda (brise-soleil)
  for (const xe of [-0.45, 4.52]) {
    for (let i = 0; i < 6; i++) {
      g.add(boite(0.08, 2.36, 0.15, M.lame, fx(xe), 1.28, 8.24 + i * 0.21, { ombre: true }));
    }
    g.add(boite(0.1, 0.07, 1.3, M.lame, fx(xe), 2.5, 8.765, { ombre: false }));
    g.add(boite(0.1, 0.07, 1.3, M.lame, fx(xe), 0.1, 8.765, { ombre: false }));
  }
  // bandes LED architecturales (s'allument en mode nuit)
  g.add(boite(4.62, 0.035, 0.035, M.led, fx(2), 2.525, 9.475, { ombre: false }));
  g.add(boite(bx1 - bx0 + 0.28, 0.035, 0.035, M.led, cxM, 3.595, ext.z1 + 0.04, { ombre: false }));
  g.add(boite(bx1 - bx0 + 0.28, 0.035, 0.035, M.led, cxM, 3.595, ext.z0 - 0.04, { ombre: false }));
  g.add(boite(4.62, 0.035, 0.035, M.led, fx(2), 0.405, 8.155, { ombre: false }));

  const { marches } = EXTERIEURS;
  for (let i = 0; i < marches.n; i++) {
    g.add(boite(marches.l, 0.09, marches.p / marches.n + 0.06, M.soubassement,
      fx(marches.x + marches.l / 2), 0.135 - i * 0.09, marches.y + (i + 0.5) * (marches.p / marches.n)));
  }

  // --- dalle de la maison + terrasse de la véranda (dallage pierre naturelle)
  g.add(boite(bx1 - bx0 + 0.5, 0.14, ext.z1 - ext.z0 + 1.6, M.pierre,
    (bx0 + bx1) / 2, -0.02, (ext.z0 + ext.z1) / 2 + 0.55));
  for (const [jx, jz, jl, jp] of [
    [2.0, 8.35, 4.6, 0.03], [1.6, 8.95, 5.2, 0.03], [2.4, 9.42, 4.4, 0.03],
    [0.85, 8.85, 0.03, 1.5], [3.15, 8.8, 0.03, 1.6],
  ]) {
    g.add(boite(jl, 0.012, jp, M.joint, fx(jx), 0.055, jz, { ombre: false }));
  }

  g.userData.verres = verres;
  g.userData.toiture = toiture;
  return g;
}

/* ------------------------------------------------------- bâtiments annexes */

function construireGarage(M, jumeau = false) {
  const g = new THREE.Group();
  const { garage, parking } = EXTERIEURS;
  const MIROIR = 2 * 8.0;
  const cx = (r) => (jumeau ? MIROIR - (r.x + r.l / 2) : r.x + r.l / 2);

  const gx = cx(garage), gz = garage.y + garage.p / 2;
  g.add(boite(garage.l, 2.35, garage.p, M.mur, gx, 1.175, gz));
  g.add(boite(garage.l + 0.08, 0.35, garage.p + 0.08, M.soubassement, gx, 0.175, gz));
  g.add(toit(garage.l + 0.7, garage.p + 0.7, 1.05, M.toitClair, gx, 2.35, gz));
  // porte de garage (côté rue / ouest pour le jumeau)
  const porteZ = gz + garage.p / 2 + 0.02;
  g.add(boite(2.6, 1.95, 0.1, M.metal, gx, 0.975, porteZ));
  // porte sectionnelle moderne : rainures horizontales + lames de flanc
  for (let i = 1; i <= 4; i++) {
    g.add(boite(2.52, 0.035, 0.02, M.lame, gx, 0.2 + i * 0.38, porteZ + 0.06, { ombre: false }));
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      g.add(boite(0.09, 2.05, 0.06, M.lame, gx + side * (1.42 + i * 0.11), 1.02, porteZ + 0.05, { ombre: false }));
    }
  }

  // parking couvert : 4 poteaux + dalle + toit terrasse
  const px = cx(parking), pz = parking.y + parking.p / 2;
  g.add(boite(parking.l, 0.12, parking.p, M.beton, px, 0.06, pz));
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    g.add(boite(0.18, 2.5, 0.18, M.soubassement, px + ox * (parking.l / 2 - 0.2), 1.25, pz + oz * (parking.p / 2 - 0.2)));
  }
  g.add(boite(parking.l + 0.5, 0.14, parking.p + 0.5, M.toitClair, px, 2.57, pz));
  return g;
}

function voiture(couleur, x, z, rotation = 0) {
  const g = new THREE.Group();
  const carrosserie = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.35, metalness: 0.45 });
  const vitre = new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.2, metalness: 0.3 });
  g.add(boite(1.75, 0.55, 4.0, carrosserie, 0, 0.55, 0));
  g.add(boite(1.6, 0.5, 2.1, vitre, 0, 1.05, -0.15));
  const roue = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.9 });
  for (const [ox, oz] of [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), roue);
    r.rotation.z = Math.PI / 2;
    r.position.set(ox, 0.32, oz);
    r.castShadow = true;
    g.add(r);
  }
  g.position.set(x, 0, z);
  g.rotation.y = rotation;
  return g;
}

function maisonVoisine(M, x, z, w, d, opts = {}) {
  const g = new THREE.Group();
  const h = opts.h ?? 2.7;
  const mur = new THREE.MeshStandardMaterial({ color: opts.couleur ?? 0xe8d9c2, roughness: 0.95 });
  g.add(boite(w, h, d, mur, x, h / 2, z));
  g.add(boite(w + 0.1, 0.35, d + 0.1, M.soubassement, x, 0.175, z));
  g.add(toit(w + 0.7, d + 0.7, 1.1, opts.toit ?? M.toitClair, x, h, z));
  // fenêtres + porte côté rue (z + d/2)
  const face = z + d / 2 + 0.03;
  for (const ox of [-w / 2 + 1.1, w / 2 - 1.1]) {
    g.add(boite(1.1, 1.15, 0.08, M.verre, x + ox, 1.55, face));
    g.add(boite(1.25, 1.3, 0.1, M.bois, x + ox, 1.55, face - 0.02));
  }
  g.add(boite(0.95, 2.05, 0.09, M.bois, x, 1.03, face));
  return g;
}

function arbre(M, x, z, type = 'fruitier', h = 3) {
  const g = new THREE.Group();
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, h * 0.45, 8), M.tronc);
  tronc.position.y = h * 0.225;
  tronc.castShadow = true;
  g.add(tronc);
  if (type === 'palmier') {
    for (let i = 0; i < 7; i++) {
      const feuille = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 5), M.feuillage2);
      feuille.position.set(0, h * 0.62, 0);
      feuille.rotation.set(Math.PI / 2.6, 0, (i / 7) * Math.PI * 2);
      feuille.position.x = Math.cos((i / 7) * Math.PI * 2) * 0.85;
      feuille.position.z = Math.sin((i / 7) * Math.PI * 2) * 0.85;
      feuille.castShadow = true;
      g.add(feuille);
    }
    const houpp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), M.feuillage2);
    houpp.position.y = h * 0.62;
    g.add(houpp);
  } else if (type === 'buisson') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(h * 0.55, 10, 8), M.feuillage2);
    b.position.y = h * 0.45;
    b.castShadow = true;
    g.add(b);
  } else if (type === 'cordyline') {
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h * 0.55, 8), M.tronc);
    t2.position.y = h * 0.275;
    const b = new THREE.Mesh(new THREE.SphereGeometry(h * 0.42, 10, 8), M.feuillageRouge);
    b.position.y = h * 0.72;
    b.scale.set(1, 1.25, 1);
    b.castShadow = true;
    g.add(t2, b);
  } else {
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(h * 0.42, 12, 10), M.feuillage);
    b1.position.y = h * 0.62;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(h * 0.3, 10, 8), M.feuillage2);
    b2.position.set(h * 0.22, h * 0.78, h * 0.12);
    b1.castShadow = b2.castShadow = true;
    g.add(b1, b2);
  }
  g.position.set(x, 0, z);
  return g;
}

function lampadaire(M, x, z) {
  const g = new THREE.Group();
  g.add(boite(0.12, 3.4, 0.12, M.metal, x, 1.7, z));
  const ampoule = new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffc46b, emissiveIntensity: 0.2 });
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), ampoule);
  tete.position.set(x, 3.5, z);
  g.add(tete);
  g.userData.ampoule = ampoule;
  return g;
}

/* ------------------------------------------------------------------ scène */

export function creerScene(hote) {
  const M = palette();

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  hote.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cielJour = new THREE.Color(0xcfe6f5);
  const cielNuit = new THREE.Color(0x27335c);
  scene.background = cielJour.clone();
  scene.fog = new THREE.Fog(cielJour.clone(), 80, 210);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
  camera.position.set(27, 20, 38);

  const controles = new OrbitControls(camera, renderer.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.06;
  controles.maxPolarAngle = Math.PI * 0.47;
  controles.minDistance = 6;
  controles.maxDistance = 95;
  controles.target.set(3.5, 1.2, 9);
  controles.autoRotateSpeed = 0.45;

  /* ---- lumières */
  const hemi = new THREE.HemisphereLight(0xd9e9ff, 0x8d7c5e, 0.95);
  scene.add(hemi);
  const soleil = new THREE.DirectionalLight(0xfff2dd, 2.35);
  soleil.position.set(22, 30, 16);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  soleil.shadow.camera.left = -32;
  soleil.shadow.camera.right = 32;
  soleil.shadow.camera.top = 32;
  soleil.shadow.camera.bottom = -32;
  soleil.shadow.camera.near = 1;
  soleil.shadow.camera.far = 110;
  soleil.shadow.bias = -0.0006;
  scene.add(soleil);

  /* ---- sol général, route, trottoirs */
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.gazon);
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = -0.05;
  sol.receiveShadow = true;
  scene.add(sol);

  const route = new THREE.Mesh(new THREE.PlaneGeometry(220, 5), M.route);
  route.rotation.x = -Math.PI / 2;
  route.position.set(6, 0.005, 20.9);
  route.receiveShadow = true;
  scene.add(route);

  for (const z of [17.87, 23.92]) {
    const trot = new THREE.Mesh(new THREE.PlaneGeometry(220, 1.06), M.beton);
    trot.rotation.x = -Math.PI / 2;
    trot.position.set(6, 0.03, z);
    trot.receiveShadow = true;
    scene.add(trot);
    const bord = boite(220, 0.12, 0.14, M.beton, 6, 0.06, z + (z < 20 ? 0.53 : -0.53), { ombre: false });
    scene.add(bord);
  }
  // marquage au sol
  for (let x = -90; x < 110; x += 4.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.14), new THREE.MeshStandardMaterial({ color: 0xe8e4d8 }));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.015, 20.9);
    scene.add(dash);
  }

  /* ---- parcelle : sol, allée, haies */
  const p = PARCELLE;
  const solParcelle = new THREE.Mesh(new THREE.PlaneGeometry(p.l, p.p), M.gazonClair);
  solParcelle.rotation.x = -Math.PI / 2;
  solParcelle.position.set(p.x + p.l / 2, 0.02, p.y + p.p / 2);
  solParcelle.receiveShadow = true;
  scene.add(solParcelle);

  const allee = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 7.9), M.terre);
  allee.rotation.x = -Math.PI / 2;
  allee.position.set(1.05, 0.035, 13.4);
  allee.receiveShadow = true;
  scene.add(allee);

  /* ---- clôture (hors portails sud) */
  const H_CL = 1.65, EP = 0.16;
  const pile = (x, z) => boite(0.34, H_CL + 0.28, 0.34, M.soubassement, x, (H_CL + 0.28) / 2, z);
  const pan = (x1, z1, x2, z2) => {
    const w = Math.abs(x2 - x1) || EP, d = Math.abs(z2 - z1) || EP;
    scene.add(boite(w, H_CL, d, M.cloture, (x1 + x2) / 2, H_CL / 2, (z1 + z2) / 2));
  };
  // limites ouest / nord / est / sud avec portails
  pan(p.x, p.y, p.x, p.y + p.p);                      // ouest
  pan(p.x, p.y, p.x + p.l, p.y);                       // nord
  pan(p.x + p.l, p.y, p.x + p.l, EXTERIEURS.garage.y); // est (nord du garage)
  pan(p.x + p.l, EXTERIEURS.parking.y + EXTERIEURS.parking.p, p.x + p.l, p.y + p.p); // est (sud du parking)
  const pv = EXTERIEURS.portailVoiture;
  const pp = EXTERIEURS.portailPieton;
  pan(p.x, p.y + p.p, pp.x, p.y + p.p);                // sud : à l'ouest du portail piéton
  pan(pp.x + pp.l, p.y + p.p, pv.x, p.y + p.p);        // sud : entre les deux portails
  pan(pv.x + pv.l, p.y + p.p, p.x + p.l, p.y + p.p);   // sud : à l'est du portail voiture
  for (const x of [p.x, p.x + p.l, pv.x, pv.x + pv.l, pp.x, pp.x + pp.l]) {
    scene.add(pile(x, p.y + p.p));
  }
  // portails métalliques
  scene.add(boite(pv.l, 1.5, 0.06, M.metal, pv.x + pv.l / 2, 0.78, p.y + p.p, { ombre: true }));
  scene.add(boite(pp.l, 1.6, 0.07, M.metal, pp.x + pp.l / 2, 0.8, p.y + p.p));
  // lames horizontales des portails (style moderne)
  for (let i = 0; i < 9; i++) {
    scene.add(boite(pv.l - 0.08, 0.1, 0.075, M.lame, pv.x + pv.l / 2, 0.16 + i * 0.155, p.y + p.p, { ombre: false }));
  }
  for (let i = 0; i < 10; i++) {
    scene.add(boite(pp.l - 0.08, 0.1, 0.085, M.lame, pp.x + pp.l / 2, 0.16 + i * 0.155, p.y + p.p, { ombre: false }));
  }
  // marches du portail piéton
  scene.add(boite(1.15, 0.1, 0.55, M.beton, pp.x + 0.45, 0.05, p.y + p.p + 0.32, { ombre: false }));

  /* ---- maison + annexes */
  const maison = construireMaison(M, false);
  scene.add(maison);
  const verres = [...maison.userData.verres];

  scene.add(construireGarage(M, false));

  scene.add(voiture(0xb7472a, EXTERIEURS.parking.x + EXTERIEURS.parking.l / 2, EXTERIEURS.parking.y + 1.7));

  /* ---- arbres & fleurs de la parcelle */
  for (const a of ARBRES) scene.add(arbre(M, a.x, a.y, a.type, a.h));
  for (const [fx0, fz0] of [[2.4, 10.4], [0.4, 11.6], [3.2, 13.2], [-0.6, 14.4]]) {
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.fleurs);
      f.position.set(fx0 + Math.sin(i * 2.1) * 0.55, 0.12, fz0 + Math.cos(i * 1.7) * 0.55);
      scene.add(f);
    }
  }

  /* ---- quartier : voisins à l'ouest / est, maisons d'en face */
  scene.add(maisonVoisine(M, -5.6, 2.4, 6.6, 5.2, { couleur: 0xdcc7a8 }));
  scene.add(maisonVoisine(M, 14.2, 2.4, 6.6, 5.2, { couleur: 0xe3c9a6 }));

  const couleursVoisins = [0xe3c9a6, 0xd9b98f, 0xeadbc2, 0xd3b9a2];
  const xs = [-10, -1.5, 7, 15.5];
  xs.forEach((x, i) => {
    scene.add(maisonVoisine(M, x, 29.6, 7, 5.6, { couleur: couleursVoisins[i % 4] }));
    scene.add(pile(x - 3.9, 24.4));
    scene.add(pile(x + 3.9, 24.4));
    scene.add(boite(7.8, 1.25, 0.16, M.cloture, x, 0.62, 24.4));
    const arbreRue = arbre(M, x + 2.6, 23.1, 'fruitier', 2.6 + (i % 2) * 0.8);
    scene.add(arbreRue);
  });

  /* ---- rue : lampadaires, arbres, voiture stationnée */
  const lampadaires = [];
  for (const x of [-8, 2, 12, 22]) {
    const l = lampadaire(M, x, 18.2);
    lampadaires.push(l.userData.ampoule);
    scene.add(l);
    scene.add(arbre(M, x - 3.2, 17.75, 'palmier', 4.1));
    scene.add(arbre(M, x + 3.4, 24.35, 'fruitier', 3));
  }
  scene.add(voiture(0x7d8a96, -4.5, 21.9, Math.PI / 2));

  /* ---- collines lointaines */
  for (const [hx, hz, hr, hh] of [[-70, -95, 65, 18], [30, -110, 80, 24], [120, -90, 60, 16], [-150, -80, 70, 14]]) {
    const colline = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 24), M.feuillage);
    colline.position.set(hx, hh / 2 - 2, hz);
    scene.add(colline);
  }

  /* ------------------------------------------------- vues & ambiances */
  const vues = {
    ensemble: { pos: [28, 22, 41], cible: [3.5, 1, 9] },
    maison: { pos: [17, 9.5, 22], cible: [4, 1.6, 5.5] },
    jardin: { pos: [1.5, 8, 20], cible: [3.5, 1, 7.5] },
    rue: { pos: [-3, 2.3, 30], cible: [4, 2, 8] },
    nord: { pos: [4, 8, -19], cible: [4, 1.5, 3] },
    est: { pos: [29, 8, 13], cible: [7.5, 1.5, 7] },
    ouest: { pos: [-22, 8, 12], cible: [1.5, 1.5, 7] },
    toit: { pos: [23, 38, 28], cible: [3.5, 0, 9] },
  };

  let tween = null;
  function vue(nom) {
    const v = vues[nom];
    if (!v) return;
    tween = {
      t: 0,
      p0: camera.position.clone(),
      p1: new THREE.Vector3(...v.pos),
      c0: controles.target.clone(),
      c1: new THREE.Vector3(...v.cible),
    };
  }

  function toits(visibles) {
    for (const m of maison.userData.toiture ?? []) m.visible = visibles;
  }

  function nuit(active) {
    const cibleBg = active ? cielNuit : cielJour;
    scene.background.copy(cibleBg);
    scene.fog.color.copy(cibleBg);
    soleil.intensity = active ? 0.55 : 2.35;
    soleil.color.setHex(active ? 0xff9a5c : 0xfff2dd);
    soleil.position.set(active ? -24 : 22, active ? 12 : 30, active ? -10 : 16);
    hemi.intensity = active ? 0.35 : 0.95;
    renderer.toneMappingExposure = active ? 1.25 : 1.06;
    for (const v of verres) v.material.emissiveIntensity = active ? 0.85 : 0;
    for (const l of lampadaires) l.emissiveIntensity = active ? 1.6 : 0.2;
    M.led.emissiveIntensity = active ? 1.9 : 0.25;
    M.feuillage.color.setHex(active ? 0x2c4e33 : 0x4e8f47);
    M.feuillage2.color.setHex(active ? 0x355c3c : 0x67a352);
    M.gazon.color.setHex(active ? 0x3f5c3c : 0x79a85f);
    M.gazonClair.color.setHex(active ? 0x476544 : 0x8ab86a);
  }

  function rotation(active) {
    controles.autoRotate = active;
  }

  /* --------------------------------------------------------- boucle */
  const horloge = new THREE.Clock();
  function redimensionner() {
    const w = hote.clientWidth, h = hote.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  new ResizeObserver(redimensionner).observe(hote);
  redimensionner();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(horloge.getDelta(), 0.05);
    if (tween) {
      tween.t = Math.min(1, tween.t + dt * 1.15);
      const k = tween.t * tween.t * (3 - 2 * tween.t);
      camera.position.lerpVectors(tween.p0, tween.p1, k);
      controles.target.lerpVectors(tween.c0, tween.c1, k);
      if (tween.t >= 1) tween = null;
    }
    controles.update();
    renderer.render(scene, camera);
  });

  return { vue, toits, nuit, rotation };
}
