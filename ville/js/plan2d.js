/* ============================================================================
   Mini-ville Mugunga — rendu du plan RDC en SVG interactif (sans dépendance)
   Style plan d'architecte : murs hachurés, arcs de porte, cotations à ticks,
   flèche du nord, échelle graphique et cartouche repris du plan d'origine.
   ========================================================================== */
import {
  T, AX, AY, COTES, PIECES, airePiece, MURS, OUVERTURES,
  PARCELLE, POTEAUX, EXTERIEURS, ARBRES, CARTOUCHE,
} from './data.js?v=20261218';

const S = 48;          // px par mètre
const MG = 120;        // marge gauche (cotations)
const MD = 64;         // marge droite
const MH = 92;         // marge haute (cotations)
const MB = 252;        // marge basse (cartouche)

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (v, n = 1) => v.toFixed(n).replace('.', ',');

const PX0 = PARCELLE.x, PY0 = PARCELLE.y;
const W = Math.round(MG + PARCELLE.l * S + MD);
const H = Math.round(MH + PARCELLE.p * S + MB);

const sx = (x) => MG + (x - PX0) * S;
const sy = (y) => MH + (y - PY0) * S;

/* ------------------------------------------------------------- primitives */

function murRect(x1, y1, x2, y2) {
  const a = Math.min(x1, x2) - T / 2, b = Math.min(y1, y2) - T / 2;
  return { x: sx(a), y: sy(b), w: (Math.abs(x2 - x1) + T) * S, h: (Math.abs(y2 - y1) + T) * S };
}

/** Cotation horizontale à ticks obliques (style du plan d'origine). */
function coteH(yPx, x1m, x2m, label, { ext = 26, petit = false } = {}) {
  const a = sx(x1m), b = sx(x2m);
  const tick = petit ? 6 : 9;
  return `
    <line x1="${a}" y1="${yPx - ext}" x2="${a}" y2="${yPx + tick}" class="cote-ext"/>
    <line x1="${b}" y1="${yPx - ext}" x2="${b}" y2="${yPx + tick}" class="cote-ext"/>
    <line x1="${a}" y1="${yPx}" x2="${b}" y2="${yPx}" class="cote-ligne"/>
    <line x1="${a - tick}" y1="${yPx + tick}" x2="${a + tick}" y2="${yPx - tick}" class="cote-tick"/>
    <line x1="${b - tick}" y1="${yPx + tick}" x2="${b + tick}" y2="${yPx - tick}" class="cote-tick"/>
    <text x="${(a + b) / 2}" y="${yPx - 8}" class="cote-texte" text-anchor="middle">${esc(label)}</text>`;
}

/** Cotation verticale. */
function coteV(xPx, y1m, y2m, label, { ext = 26, petit = false } = {}) {
  const a = sy(y1m), b = sy(y2m);
  const tick = petit ? 6 : 9;
  return `
    <line x1="${xPx - ext}" y1="${a}" x2="${xPx + tick}" y2="${a}" class="cote-ext"/>
    <line x1="${xPx - ext}" y1="${b}" x2="${xPx + tick}" y2="${b}" class="cote-ext"/>
    <line x1="${xPx}" y1="${a}" x2="${xPx}" y2="${b}" class="cote-ligne"/>
    <line x1="${xPx - tick}" y1="${a + tick}" x2="${xPx + tick}" y2="${a - tick}" class="cote-tick"/>
    <line x1="${xPx - tick}" y1="${b + tick}" x2="${xPx + tick}" y2="${b - tick}" class="cote-tick"/>
    <text x="${xPx - 8}" y="${(a + b) / 2}" class="cote-texte" text-anchor="middle"
      transform="rotate(-90 ${xPx - 8} ${(a + b) / 2})">${esc(label)}</text>`;
}

/** Ouverture (fenêtre ou porte) sur un mur horizontal ou vertical. */
function ouvertureSVG(o) {
  const th = T * S;
  let gap, x, y, w, h, suite = '';
  if (o.sens === 'H') {
    x = sx(o.pos); w = o.l * S; y = sy(o.y) - th / 2; h = th;
  } else {
    y = sy(o.pos); h = o.l * S; x = sx(o.x) - th / 2; w = th;
  }
  gap = `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="ouv-fond"/>`;

  if (o.type === 'fenetre') {
    const m = 2.4;
    if (o.sens === 'H') {
      suite = `<line x1="${x}" y1="${y + th / 2 - m}" x2="${x + w}" y2="${y + th / 2 - m}" class="fenetre"/>
               <line x1="${x}" y1="${y + th / 2 + m}" x2="${x + w}" y2="${y + th / 2 + m}" class="fenetre"/>`;
    } else {
      suite = `<line x1="${x + w / 2 - m}" y1="${y}" x2="${x + w / 2 - m}" y2="${y + h}" class="fenetre"/>
               <line x1="${x + w / 2 + m}" y1="${y}" x2="${x + w / 2 + m}" y2="${y + h}" class="fenetre"/>`;
    }
    return gap + suite;
  }

  // porte(s) : battant(s) + arc(s) — l'arc pivote autour de la charnière
  const total = o.l * S;
  const dir = o.dir ?? (o.sens === 'H' ? 'nord' : 'ouest');
  const feuilles = o.double
    ? [{ pivot: 'gauche', r: total / 2 }, { pivot: 'droite', r: total / 2 }]
    : [{ pivot: o.pivot === 'droite' ? 'droite' : 'gauche', r: total }];
  for (const f of feuilles) {
    const r = f.r;
    let ax, ay, bx, by, cxp, cyp;
    if (o.sens === 'H') {
      const hy = sy(o.y);
      cxp = f.pivot === 'droite' ? x + total : x;
      cyp = hy;
      ax = cxp + (f.pivot === 'droite' ? -r : r); ay = hy;
      bx = cxp;
      by = dir === 'sud' ? hy + r : hy - r;
    } else {
      const hx = sx(o.x);
      cxp = hx;
      cyp = f.pivot === 'droite' ? y + total : y;
      ax = hx; ay = cyp + (f.pivot === 'droite' ? -r : r);
      bx = dir === 'est' ? hx + r : hx - r;
      by = cyp;
    }
    const sweep = ((ax - cxp) * (by - cyp) - (ay - cyp) * (bx - cxp)) < 0 ? 1 : 0;
    suite += `
      <line x1="${cxp}" y1="${cyp}" x2="${bx}" y2="${by}" class="porte-battant"/>
      <path d="M ${ax} ${ay} A ${r} ${r} 0 0 ${sweep} ${bx} ${by}" class="porte-arc"/>`;
  }
  return gap + suite;
}

/* --------------------------------------------------------------- sections */

function fonds() {
  const p = PARCELLE;
  return `
    <rect x="0" y="0" width="${W}" height="${H}" class="papier"/>
    <rect x="${sx(p.x)}" y="${sy(p.y)}" width="${p.l * S}" height="${p.p * S}" class="parcelle"/>`;
}

function cloture() {
  const p = PARCELLE;
  const e = 0.16 * S;
  return `
    <rect x="${sx(p.x)}" y="${sy(p.y)}" width="${p.l * S}" height="${p.p * S}"
      class="cloture" style="stroke-width:${e}"/>`;
}

function mursMaison() {
  let s = '';
  for (const m of MURS) {
    const r = murRect(m.x1, m.y1, m.x2, m.y2);
    s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" class="mur"/>`;
  }
  return s;
}

function pieces() {
  let s = '';
  for (const p of PIECES) {
    const a = airePiece(p);
    const cx = sx(p.x + p.l / 2), cy = sy(p.y + p.p / 2);
    const deco = p.id === 'veranda'
      ? `<rect x="${sx(p.x + T / 2)}" y="${sy(p.y + T / 2)}" width="${(p.l - T) * S}" height="${(p.p - T) * S}" class="veranda-sol"/>` : '';
    s += `
      <g class="piece" data-piece="${p.id}" data-nom="${esc(p.nom)}" data-aire="${fmt(a, 2)}" data-type="${esc(p.type)}">
        <rect x="${sx(p.x + T / 2)}" y="${sy(p.y + T / 2)}" width="${(p.l - T) * S}" height="${(p.p - T) * S}"
          fill="${p.couleur}" class="piece-fond"/>${deco}
        <text x="${cx}" y="${cy - 4}" class="piece-nom" text-anchor="middle">${esc(p.nom)}</text>
        <text x="${cx}" y="${cy + 15}" class="piece-aire" text-anchor="middle">${fmt(a, 2)} m²</text>
      </g>`;
  }
  return s;
}

function exterieurs() {
  const { garage, parking, marches, portailPieton, portailVoiture } = EXTERIEURS;
  let s = '';

  // garage : murs hachurés + toit à pans (diagonales tiretées, comme l'original)
  const gx = sx(garage.x), gy = sy(garage.y), gw = garage.l * S, gh = garage.p * S;
  s += `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" class="mur" data-nom="Garage"/>`;
  s += `<rect x="${gx + 6}" y="${gy + 6}" width="${gw - 12}" height="${gh - 12}" class="toit-pan"/>`;
  s += `<text x="${gx + gw / 2}" y="${gy + gh / 2}" class="piece-nom" text-anchor="middle">Garage</text>
        <text x="${gx + gw / 2}" y="${gy + gh / 2 + 16}" class="piece-aire" text-anchor="middle">${fmt(garage.l * garage.p, 2)} m²</text>`;

  // parking couvert : poteaux + toit tireté
  const px = sx(parking.x), py = sy(parking.y), pw = parking.l * S, ph = parking.p * S;
  s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" class="parking-sol"/>`;
  s += `<line x1="${px}" y1="${py}" x2="${px + pw}" y2="${py + ph}" class="toit-pan"/>
        <line x1="${px + pw}" y1="${py}" x2="${px}" y2="${py + ph}" class="toit-pan"/>`;
  for (const [cx, cy] of [[px + 5, py + 5], [px + pw - 5, py + 5], [px + 5, py + ph - 5], [px + pw - 5, py + ph - 5]]) {
    s += `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" class="poteau"/>`;
  }
  s += `<text x="${px + pw / 2}" y="${py + ph / 2 + 5}" class="piece-aire" text-anchor="middle">Parking couvert</text>`;

  // marches de la véranda
  const mx = sx(marches.x), my = sy(marches.y), mw = marches.l * S, mh = marches.p * S;
  s += `<rect x="${mx}" y="${my}" width="${mw}" height="${mh}" class="marche"/>`;
  s += `<line x1="${mx}" y1="${my + mh / 2}" x2="${mx + mw}" y2="${my + mh / 2}" class="marche-trait"/>`;

  // portails (ouvertures dans la clôture sud)
  const yC = sy(PARCELLE.y + PARCELLE.p);
  for (const g of [portailPieton, portailVoiture]) {
    s += `<rect x="${sx(g.x)}" y="${yC - 0.16 * S / 2}" width="${g.l * S}" height="${0.16 * S}" class="portail"/>`;
    s += `<rect x="${sx(g.x) - 3}" y="${yC - 14}" width="6" height="28" class="poteau"/>
          <rect x="${sx(g.x + g.l) - 3}" y="${yC - 14}" width="6" height="28" class="poteau"/>`;
  }

  // arbres
  for (const a of ARBRES) {
    const r = (a.type === 'buisson' ? 0.5 : 1.0) * S;
    s += `<circle cx="${sx(a.x)}" cy="${sy(a.y)}" r="${r}" class="arbre"/>`;
    if (a.type !== 'buisson') {
      s += `<circle cx="${sx(a.x)}" cy="${sy(a.y)}" r="${r * 0.45}" class="arbre-cour"/>`;
    }
  }
  return s;
}

function poteauxVeranda() {
  let s = '';
  for (const p of POTEAUX) {
    const c = 0.32 * S;
    s += `<rect x="${sx(p.x) - c / 2}" y="${sy(p.y) - c / 2}" width="${c}" height="${c}" class="poteau"/>`;
  }
  return s;
}

function ouvertures() {
  return OUVERTURES.map(ouvertureSVG).join('');
}

function cotations() {
  const [b0, b1, b2, b3] = AX;
  const [h0, h1, h2] = AY;
  const yTop1 = MH - 12, yTop2 = MH - 52;
  const xLeft1 = MG - 14, xLeft2 = MG - 54;
  return `
    ${coteH(yTop1, b0, b1, `${COTES.bayon[0]}`)}
    ${coteH(yTop1, b1, b2, `${COTES.bayon[1]}`)}
    ${coteH(yTop1, b2, b3, `${COTES.bayon[2]}`)}
    ${coteH(yTop2, b0, b3, `${fmt(COTES.facade, 1)} cm`)}
    ${coteV(xLeft1, h0, h1, `${COTES.profA}`)}
    ${coteV(xLeft1, h1, h2, `${COTES.profB}`)}
    ${coteV(xLeft2, h0, h2, `${COTES.profA + COTES.profB}`)}
    ${coteH(sy(9) + 44, AX[0], AX[1], `${COTES.verandaL} (véranda)`, { petit: true, ext: 14 })}
    ${coteV(sx(0) - 34, 8, 9, `${COTES.verandaP} (véranda)`, { petit: true, ext: 14 })}`;
}

function nord() {
  const x = W - 46, y = MH + 18;
  return `
    <g transform="translate(${x} ${y})">
      <circle r="16" class="nord-cercle"/>
      <path d="M 0 -12 L 5 8 L 0 3 L -5 8 Z" class="nord-fleche"/>
      <text x="0" y="-20" class="cote-texte" text-anchor="middle">N</text>
    </g>`;
}

function echelle() {
  const x = MG, y = H - MB + 46;
  const seg = 1 * S;
  let s = `<text x="${x}" y="${y - 10}" class="cote-texte">Échelle graphique (m)</text>`;
  for (let i = 0; i < 4; i++) {
    s += `<rect x="${x + i * seg}" y="${y}" width="${seg}" height="8" class="${i % 2 ? 'ech-clair' : 'ech-sombre'}"/>`;
    s += `<text x="${x + i * seg}" y="${y + 24}" class="cote-texte" text-anchor="middle">${i}</text>`;
  }
  s += `<text x="${x + 4 * seg + 8}" y="${y + 8}" class="cote-texte">4 m</text>`;
  return s;
}

function cartouche() {
  const c = CARTOUCHE;
  const x = MG - 60, y = H - MB + 82, w = W - (MG - 60) - 28, h = 138;
  const c1 = x + w * 0.42, c2 = x + w * 0.62, c3 = x + w * 0.82;
  const y1 = y + 34, y2 = y + 74, y3 = y + 108;
  return `
    <g class="cartouche">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" class="cart-fond"/>
      <line x1="${x}" y1="${y1}" x2="${x + w}" y2="${y1}"/>
      <line x1="${x}" y1="${y2}" x2="${x + w}" y2="${y2}"/>
      <line x1="${x}" y1="${y3}" x2="${x + w}" y2="${y3}"/>
      <line x1="${c1}" y1="${y1}" x2="${c1}" y2="${y2}"/>
      <line x1="${c2}" y1="${y1}" x2="${c2}" y2="${y}"/>
      <line x1="${c3}" y1="${y1}" x2="${c3}" y2="${y3}"/>
      <line x1="${c1}" y1="${y3}" x2="${c1}" y2="${y + h}"/>

      <text x="${x + 10}" y="${y + 14}" class="cart-petit">Ouvrage :</text>
      <text x="${x + 10}" y="${y + 30}" class="cart-grand">${esc(c.ouvrage)}</text>
      <text x="${c1 + 10}" y="${y + 14}" class="cart-petit">Dessiné / Conçu :</text>
      <text x="${c1 + 10}" y="${y + 30}" class="cart-grand">${esc(c.dessinateur)}</text>
      <text x="${c2 + 10}" y="${y + 14}" class="cart-petit">Maître d'ouvrage :</text>
      <text x="${c2 + 10}" y="${y + 30}" class="cart-grand">${esc(c.maitreOuvrage)}</text>

      <text x="${x + 10}" y="${y1 + 18}" class="cart-petit">N° de plan</text>
      <text x="${x + 10}" y="${y1 + 38}" class="cart-num">${esc(c.numero)}</text>
      <text x="${c1 + 10}" y="${y1 + 22}" class="cart-titre">${esc(c.titre)}</text>
      <text x="${c1 + 10}" y="${y1 + 38}" class="cart-petit">Échelle : relevé indicatif</text>
      <text x="${c3 + 10}" y="${y1 + 18}" class="cart-petit">Format</text>
      <text x="${c3 + 10}" y="${y1 + 38}" class="cart-num">${esc(c.format)}</text>
      <text x="${x + 10}" y="${y2 + 22}" class="cart-petit">RDC — rez-de-chaussée (R+0)</text>
      <text x="${c1 + 10}" y="${y2 + 22}" class="cart-petit">Mini-ville Mugunga — démo 3D</text>
      <text x="${c3 + 10}" y="${y2 + 22}" class="cart-petit">Plan ${esc(c.numero)}</text>
      <text x="${x + 10}" y="${y3 + 18}" class="cart-petit">${esc(c.mention)}</text>
    </g>`;
}

/* ------------------------------------------------------------------ rendu */

/**
 * Construit le SVG complet du plan.
 * @param {HTMLElement} conteneur élément hôte (position:relative requis pour l'infobulle)
 */
export function dessinerPlan(conteneur) {
  const svg = `
  <svg viewBox="0 0 ${W} ${H}" class="plan-svg" role="img"
       aria-label="Plan du rez-de-chaussée de la maison d'habitation de Mugunga">
    <defs>
      <pattern id="hachures" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="7" height="7" fill="#ffffff"/>
        <line x1="0" y1="0" x2="0" y2="7" stroke="#4a4a4a" stroke-width="1.1"/>
      </pattern>
    </defs>
    ${fonds()}
    ${cloture()}
    ${exterieurs()}
    ${pieces()}
    ${mursMaison()}
    ${ouvertures()}
    ${poteauxVeranda()}
    ${cotations()}
    ${nord()}
    ${echelle()}
    ${cartouche()}
  </svg>`;

  conteneur.innerHTML = svg + `<div class="plan-bulle" hidden></div>`;

  // infobulle au survol des pièces
  const bulle = conteneur.querySelector('.plan-bulle');
  conteneur.querySelectorAll('.piece').forEach((g) => {
    g.addEventListener('mouseenter', () => {
      bulle.innerHTML = `<strong>${g.dataset.nom}</strong><span>${g.dataset.aire} m² · ${g.dataset.type}</span>`;
      bulle.hidden = false;
      g.classList.add('survol');
    });
    g.addEventListener('mousemove', (e) => {
      const r = conteneur.getBoundingClientRect();
      bulle.style.left = `${e.clientX - r.left + 14}px`;
      bulle.style.top = `${e.clientY - r.top + 14}px`;
    });
    g.addEventListener('mouseleave', () => {
      bulle.hidden = true;
      g.classList.remove('survol');
    });
  });
}
