/* ============================================================================
   STRUCTO — Interface utilisateur
   ========================================================================== */
import { DEFAULTS, VERSION, calculer, geometrie, arrondi, CLASSES, ACIERS, valeurProche, combinaisons, resistances } from './calculs.js';
import { lireDXF } from './dxf.js';
import { renduPlanSVG } from './plan.js';
import { boitesProjet, renduSVG3D, DEG } from './visu3d.js';
import { renduDiagrammeMT } from './diagrammes.js';
import { genererXLSX } from './xlsx.js';
import { initI18n, appliquer, basculerLangue, onLangage, langueActuelle } from './i18n.js';

initI18n(); // lit la préférence de langue AVANT le premier rendu

/** Presets d'usage (Eurocode 1, valeurs usuelles) — cliquer remplit la charge Q. */
const PRESETS = [
  { k: 'hotel', l: '🏨 Hôtel', q: 2.0 },
  { k: 'habitation', l: '🏠 Habitation', q: 1.5 },
  { k: 'bureau', l: '💼 Bureau', q: 2.0 },
  { k: 'classe', l: '🏫 Classe', q: 2.5 },
  { k: 'commerce', l: '🏪 Commerce', q: 4.0 },
  { k: 'parking', l: '🚗 Parking', q: 2.5 },
  { k: 'combles', l: '🪜 Combles', q: 1.0 },
  { k: 'entrepot', l: '📦 Entrepôt', q: 5.0 },
];

const CLE = 'structo-projet-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = (v, d = 0) => new Intl.NumberFormat(langueActuelle() === 'en' ? 'en-GB' : 'fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number.isFinite(v) ? v : 0);
const f2 = (v) => nf(v, 2);
const f1 = (v) => nf(v, 1);
const money = (v) => `${nf(v, 0)} ${state.projet.devise || 'USD'}`;
const moneyPu = (v) => `${nf(v, 2)} ${state.projet.devise || 'USD'}`;

function fusion(base, extra) {
  if (!extra || typeof extra !== 'object') return structuredClone(base);
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(extra)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = fusion(base[k], v);
    else out[k] = v;
  }
  return out;
}
const getPath = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
function setPath(o, p, v) {
  const ks = p.split('.'); let x = o;
  for (let i = 0; i < ks.length - 1; i++) x = x[ks[i]];
  x[ks[ks.length - 1]] = v;
}

/* ------------------------------------------------------------------- état */
let sauvegarde = null;
try { sauvegarde = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { /* ignoré */ }
let state = sauvegarde?.donnees ? fusion(DEFAULTS, sauvegarde.donnees) : structuredClone(DEFAULTS);
let planMeta = sauvegarde?.planMeta ?? null;
let sourceNom = sauvegarde?.sourceNom ?? 'Aucun plan importé';
let sourceResume = sauvegarde?.sourceResume ?? '';
let resultats = calculer(state);
let vue = 'structure';
let niveau = 1;
let toastTimer;

function toast(msg, erreur = false) {
  const t = $('#toast'); t.textContent = msg; t.className = `toast show${erreur ? ' error' : ''}`;
  appliquer(t.parentElement || document.body); // traduit le message si EN
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = 'toast'), 3600);
}
function sauvegarder() {
  try { localStorage.setItem(CLE, JSON.stringify({ donnees: state, planMeta, sourceNom, sourceResume, version: VERSION })); }
  catch { /* quota dépassé : on continue en mémoire */ }
}

/* ------------------------------------------------------- schémas de saisie */
const AIDE = {
  finitions: 'Chape, carrelage, faux plafond : charge permanente rapportée au m².',
  cloisons: 'Cloisons légères transformées en charge uniforme équivalente.',
  exploitation: 'Surcharge d’exploitation Q des locaux — l’un des presets ci-dessus remplit ce champ (valeurs usuelles EC1).',
  vb: 'Vitesse de base du vent — zones EC1 (France) : 22 / 24 / 26 / 28 m/s. Ailleurs, reprendre l’étude de vent locale.',
  ag: 'Accélération horizontale de référence au sol (EC8). Pour Goma / Rift, faire valider a_g par une étude sismique locale.',
  sol: 'Classe de sol EC8 (A roche, B sol moyen, C sol tendre) — détermine le spectre T_B/T_C/T_D et le coefficient S.',
  circulation: 'Coursives, halls et escaliers : EC1 catégorie C ≈ 3 à 4 kN/m².',
  toitureG: 'Charpente + couverture légère. Ajoutez la dalle si « dalle pleine » est cochée.',
  toitureQ: 'Charge d’entretien de toiture (non accessible au public).',
  facade: 'Poids linéaire des murs de façade reporté sur les poutres périphériques.',
  fck: 'Résistance caractéristique du béton à 28 jours (C25/30 → 25 MPa).',
  fyk: 'Limite d’élasticité de l’acier d’armature (HA 500 B → 500 MPa).',
  enrobage: 'Enrobage nominal : 30 mm en intérieur, 40 mm au contact du sol.',
  dalleMin: 'Épaisseur minimale pratique : acoustique, Enrobage des gaines, tenue au feu.',
  poteauMin: 'Section minimale conservée même si le calcul donnerait moins (plan : 25×25 cm).',
  densiteBeton: 'Poids volumique du béton armé : 25 kN/m³.',
  etaBAEL: 'Intensité η du bloc de compression du BAEL (0,75 → coefficient net 0,6 ; hauteur λ = 0,8 x).',
  norme: 'Basculer entre Eurocode 2 et BAEL 91 : classes de matériaux et formules adaptées automatiquement.',
  pctPoteau: 'Fraction de la section de béton en acier (0,01 = 1 %, usage courant).',
  coefContinuite: 'M = qL²/10 pour une travée continue ; qL²/8 pour une travée simple.',
  portance: 'Contrainte admissible du sol en service, à confirmer par étude géotechnique.',
  profondeur: 'Profondeur d’assise des semelles / profondeur de fouille.',
  proprete: 'Épaisseur du béton de propreté sous les semelles.',
  gammaG: 'Coefficient partiel sur charges permanentes à l’ELU (EC0 : 1,35).',
  gammaQ: 'Coefficient partiel sur charges variables à l’ELU (EC0 : 1,5).',
  aleas: 'Provision pour imprévus appliquée au sous-total.',
  honoraires: 'Études, maîtrise d’œuvre et contrôle technique.',
  tva: 'Taxes applicables selon le pays du projet (0 % par défaut).',
};

const C = (p, l, u, min, max, step, aide) => ({ p, l, u, min, max, step, aide, t: 'number' });
const SCHEMAS = {
  '#champs-projet': [
    { p: 'projet.nom', l: 'Nom du projet', t: 'text' },
    { p: 'projet.reference', l: 'Référence', t: 'text' },
    { p: 'projet.lieu', l: 'Lieu', t: 'text' },
    { p: 'projet.devise', l: 'Devise', t: 'select', o: ['USD', 'CDF', 'EUR', 'XAF', 'PGK'] },
  ],
  '#champs-batiment': [
    C('geometrie.niveaux', 'Nombre de niveaux', 'niv.', 1, 12, 1),
    C('geometrie.hauteurEtage', "Hauteur d'étage", 'm', 2.4, 6, 0.1),
    { p: 'geometrie.dalleToiture', l: 'Dalle pleine en toiture (sinon charpente légère)', t: 'check' },
  ],
  '#champs-charges': [
    C('charges.finitions', 'Finitions / chape', 'kN/m²', 0, 6, 0.1, AIDE.finitions),
    C('charges.cloisons', 'Cloisons (équivalent)', 'kN/m²', 0, 5, 0.1, AIDE.cloisons),
    C('charges.exploitation', 'Chambres : exploitation Q', 'kN/m²', 0, 10, 0.1, AIDE.exploitation),
    C('charges.circulation', 'Coursive / circulation Q', 'kN/m²', 0, 10, 0.1, AIDE.circulation),
    C('charges.toitureG', 'Toiture : permanent G', 'kN/m²', 0, 8, 0.1, AIDE.toitureG),
    C('charges.toitureQ', 'Toiture : entretien Q', 'kN/m²', 0, 5, 0.1, AIDE.toitureQ),
    C('charges.facade', 'Façade (périphérie)', 'kN/ml', 0, 30, 0.5, AIDE.facade),
  ],
  '#champs-sol': [
    C('sol.portance', 'Contrainte admissible', 'kPa', 50, 600, 10, AIDE.portance),
    C('sol.profondeur', "Profondeur d'assise", 'm', 0.5, 4, 0.1, AIDE.profondeur),
    C('sol.proprete', 'Béton de propreté', 'm', 0.03, 0.20, 0.01, AIDE.proprete),
  ],
  '#champs-horiz': [
    { p: 'horizontal.vb', l: 'Zone de vent v_b', u: 'm/s', t: 'select',
      o: [22, 24, 26, 28], labels: ['Zone 1 — 22 m/s (abrité)', 'Zone 2 — 24 m/s', 'Zone 3 — 26 m/s', 'Zone 4 — 28 m/s (exposé)'], aide: AIDE.vb },
    { p: 'horizontal.ag', l: 'Séisme — accélération a_g', u: 'm/s²', t: 'select',
      o: [0.5, 1, 1.5, 2, 3], labels: ['0,5 — très faible', '1,0 — faible', '1,5 — moyen', '2,0 — fort', '3,0 — très fort'], aide: AIDE.ag },
    { p: 'horizontal.sol', l: 'Séisme — classe de sol', t: 'select',
      o: ['A', 'B', 'C'], labels: ['A — roche (S = 1,0)', 'B — sol moyen (S = 1,2)', 'C — sol tendre (S = 1,5)'], aide: AIDE.sol },
  ],
  '#champs-options': [
    C('options.aleas', 'Aléas & imprévus', '%', 0, 30, 1, AIDE.aleas),
    C('options.honoraires', 'Honoraires / études', '%', 0, 25, 1, AIDE.honoraires),
    C('options.tva', 'TVA / taxes', '%', 0, 25, 1, AIDE.tva),
  ],
};

const NOTES_NORME = {
  EC2: `<strong>Eurocode 2 (EN 1992)</strong> — fcd = 0,85 fck/1,5 (αcc = 0,85) · fyd = fyk/1,15 ·
        bloc de compression η = 1 et λ = 0,8 · classes <strong>C20/25 → C45/55</strong> · aciers B400 / B500.
        Combinaison ELU : 1,35 G + 1,5 Q.`,
  BAEL: `<strong>BAEL 91</strong> — fcd = fck/1,5 (γc = 1,5, sans αcc) · fyd = fyk/1,15 (γs = 1,15) ·
        bloc de compression η = 0,75 (coefficient net 0,6), λ = 0,8 · classes <strong>B20 → B45</strong> avec
        fck = 0,85 × fc28 (B30 ≈ C25/30) · aciers Fe E24 / E38 / E50.
        Combinaison ELU identique (1,35 G + 1,5 Q) ; l'effort tranchant reste traité à l'EC2 (conservateur).`,
};

const MAT_COMMUNS = [
  C('materiaux.enrobage', 'Enrobage', 'mm', 15, 60, 5, AIDE.enrobage),
  C('materiaux.dalleMin', 'Épaisseur min. dalle', 'm', 0.10, 0.35, 0.01, AIDE.dalleMin),
  C('materiaux.poteauMin', 'Section min. poteau', 'm', 0.20, 0.60, 0.05, AIDE.poteauMin),
  C('materiaux.densiteBeton', 'Densité béton', 'kN/m³', 20, 27, 0.5, AIDE.densiteBeton),
];
const AVANCES_COMMUNS = [
  C('charges.gammaG', 'Coefficient γG (ELU)', '×', 1, 1.6, 0.05, AIDE.gammaG),
  C('charges.gammaQ', 'Coefficient γQ (ELU)', '×', 1, 2, 0.05, AIDE.gammaQ),
  C('materiaux.coefContinuite', 'Coefficient de continuité', 'qL²/', 8, 14, 1, AIDE.coefContinuite),
  C('materiaux.pctPoteau', "Taux d'armature poteau", '× Ac', 0.002, 0.04, 0.002, AIDE.pctPoteau),
];

/** Schémas de saisie adaptables à la norme active (EC2 / BAEL). */
function schemasCourants() {
  const classes = CLASSES[state.norme] || CLASSES.EC2;
  const aciers = ACIERS[state.norme] || ACIERS.EC2;
  return {
    ...SCHEMAS,
    '#champs-materiaux': [
      { p: 'materiaux.fck', l: state.norme === 'BAEL' ? 'Classe de béton (BAEL)' : 'Classe de béton fck', u: 'MPa', t: 'select',
        o: classes.map((c) => c.fck), labels: classes.map((c) => c.label), aide: AIDE.fck },
      { p: 'materiaux.fyk', l: 'Classe d’acier', u: 'MPa', t: 'select',
        o: aciers.map((a) => a.fyk), labels: aciers.map((a) => a.label), aide: AIDE.fyk },
      ...MAT_COMMUNS,
    ],
    '#champs-avances': [
      ...AVANCES_COMMUNS,
      ...(state.norme === 'BAEL' ? [C('materiaux.etaBAEL', 'Bloc BAEL : intensité η', '×', 0.5, 1, 0.05, AIDE.etaBAEL)] : []),
    ],
  };
}

/* ------------------------------------------------- presets d'usage (EC1) */
function majPresets() {
  const usage = state.charges.usage;
  $$('#usage-presets button').forEach((b) => b.classList.toggle('active', b.dataset.usage === usage));
}

$('#usage-presets').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-usage]');
  if (!b) return;
  const q = Number(b.dataset.q);
  state.charges.exploitation = q;
  state.charges.usage = b.dataset.usage;
  const inp = $('[data-path="charges.exploitation"]');
  if (inp) inp.value = String(q);
  majPresets();
  demanderMAJ();
  const qRetenue = Math.max(q, state.charges.circulation);
  toast(`Usage ${b.textContent.trim()} : Q exploitation = ${String(q).replace('.', ',')} kN/m² — Q retenu au calcul = ${String(qRetenue).replace('.', ',')} kN/m² (max avec la circulation)`);
});

/* --------------------------------------------- combinaisons ELU / ELS */
function renderCombinaisons() {
  const rows = combinaisons(state.charges, resultats.dalle);
  $('#table-combos').innerHTML = `<thead><tr><th>Combinaison</th><th>Formule</th><th class="num">G</th><th class="num">Q</th><th class="num">Résultat</th><th>Sert à</th></tr></thead><tbody>${rows.map((c) => `<tr${c.id === 'elu' ? ' class="sous-total"' : ''}>
    <td><strong>${esc(c.nom)}</strong></td><td><code>${esc(c.formule)}</code></td>
    <td class="num">${f2(resultats.dalle.G)}</td><td class="num">${f2(resultats.dalle.Q)}</td>
    <td class="num"><strong>${f2(c.valeur)} kN/m²</strong></td><td><small>${esc(c.usage)}</small></td></tr>`).join('')}</tbody>`;
}

function champHtml(c) {
  const v = getPath(state, c.p);
  const info = c.aide ? `<i class="info" title="${esc(c.aide)}">ⓘ</i>` : '';
  if (c.t === 'check') return `<div class="champ" style="grid-column:1/-1"><span class="champ-label">${esc(c.l)} ${info}</span><label class="check"><input type="checkbox" data-path="${c.p}" ${v ? 'checked' : ''}> Oui</label></div>`;
  if (c.t === 'select') return `<div class="champ"><span class="champ-label">${esc(c.l)} ${info}</span><span class="champ-input"><select data-path="${c.p}">${c.o.map((o, i) => `<option value="${o}" ${String(o) === String(v) ? 'selected' : ''}>${esc(c.labels?.[i] ?? o)}</option>`).join('')}</select>${c.u ? `<em>${c.u}</em>` : ''}</span></div>`;
  if (c.t === 'text') return `<div class="champ"><span class="champ-label">${esc(c.l)} ${info}</span><span class="champ-input"><input type="text" data-path="${c.p}" value="${esc(v)}"></span></div>`;
  return `<div class="champ"><span class="champ-label" title="${esc(c.aide || '')}">${esc(c.l)} ${info}</span><span class="champ-input"><input type="number" data-path="${c.p}" value="${v}" step="${c.step}" min="${c.min}" max="${c.max}"><em>${esc(c.u)}</em></span></div>`;
}

function renderStatique() {
  for (const [sel, champs] of Object.entries(schemasCourants())) $(sel).innerHTML = champs.map(champHtml).join('');
  majPresets();
  renderGrille();
  renderLots();
  construireTableDevis();
  const niv = Math.max(1, Math.min(12, state.geometrie.niveaux));
  $('#select-niveau').innerHTML = Array.from({ length: niv }, (_, i) => `<option value="${i + 1}">${i === 0 ? 'RDC' : 'R+' + i} · niveau ${i + 1}</option>`).join('');
  if (niveau > niv) niveau = 1;
  $('#select-niveau').value = String(niveau);
  $('#notes-devis').value = state.projet.notes || '';
  $('#img-plan').src = state.projet.imagePlan || 'assets/plan_salamaua.png';
  $('#source-nom').textContent = sourceNom;
  if (planMeta) $('#badge-plan').textContent = 'Plan DXF chargé'; // sinon le badge d'état (partirVierge/import) est conservé
}

/* -------------------------------------------------------------- grille BA */
function renderGrille() {
  const g = state.geometrie;
  const ligne = (titre, vals, attr) => `<div class="grille-ligne"><span>${titre}</span>${vals.map((v, i) => `<input type="number" step="0.1" min="0.5" max="15" value="${v}" data-${attr}="${i}" aria-label="${titre} ${i + 1}">`).join('')}<button data-add="${attr}" title="Ajouter">+</button><button data-del="${attr}" title="Retirer">−</button></div>`;
  $('#grille-table').innerHTML = ligne('Travées X (m)', g.traveesX, 'travee-x') + ligne('Portées Y (m)', g.porteesY, 'portee-y');
  majGrilleResult();
}
function majGrilleResult() {
  const g = geometrie(state.geometrie);
  $('#grille-result').innerHTML = `↔ ${f2(g.longueur)} m × ↕ ${f2(g.largeur)} m = <strong>${f1(g.surface)} m² / niveau</strong> · ${g.nPoteaux} poteaux · ${g.nPoutresNiveau} travées de poutres / niveau`;
  $('#plan-stats').innerHTML = [
    ['Surface / niveau', `${f1(g.surface)} m²`],
    ['Surface totale (SHON)', `${f1(g.surfaceTotale)} m²`],
    ['Poteaux / niveau', String(g.nPoteaux)],
    ['Poutres / niveau', `${g.nPoutresNiveau} travées`],
    ['Longueur de poutres', `${f1(g.longueurPoutresNiveau)} ml / niv.`],
    ['Pièces identifiées', planMeta?.pieces?.length ? String(planMeta.pieces.length) : '—'],
    ['Niveaux lus', planMeta?.altitudes?.length ? planMeta.altitudes.map((a) => `+${f2(a)}`).join(' / ') : String(state.geometrie.niveaux)],
    ['Source', planMeta ? 'DXF importé' : 'Saisie manuelle'],
  ].map(([a, b]) => `<div class="stat"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join('');
}

/* ---------------------------------------------------------------- plan SVG */
function renderPlan() {
  if (vue !== 'structure') return;
  $('#plan-cadre').innerHTML = renduPlanSVG(state, resultats, {
    niveau, colorer: $('#chk-colorer').checked, etiquettes: $('#chk-pieces').checked,
    semelles: $('#chk-semelles').checked, planMeta,
  });
}

/* -------------------------------------------------------------------- 3D */
let theta3d = Math.PI / 4;   // azimut (rad)
let elev3d = 28 * DEG;       // élévation (rad)
let drag3d = null;
let maj3dPrevue = false;

function render3D() {
  if (vue !== '3d') return;
  const boites = boitesProjet(state, resultats);
  $('#scene3d').innerHTML = renduSVG3D(boites, { theta: theta3d, elev: elev3d });
  const g = resultats.geo;
  const nSem = resultats.semelles.reduce((s, x) => s + x.nombre, 0);
  const haut = (resultats.quantites.nDalles - 1) * state.geometrie.hauteurEtage + resultats.dalle.h;
  $('#stats3d').textContent = `${g.nPoteaux} poteaux · ${g.nPoutresNiveau} travées × ${state.geometrie.niveaux} niv. · ${resultats.quantites.nDalles} dalles · ${nSem} semelles · hauteur ${f2(haut)} m`;
}

function planifier3D() {
  if (maj3dPrevue) return;
  maj3dPrevue = true;
  requestAnimationFrame(() => { maj3dPrevue = false; render3D(); });
}

$('#scene3d').addEventListener('pointerdown', (e) => {
  drag3d = { x: e.clientX, y: e.clientY, t: theta3d, el: elev3d / DEG };
  e.preventDefault();
});
window.addEventListener('pointermove', (e) => {
  if (!drag3d) return;
  theta3d = drag3d.t + (e.clientX - drag3d.x) * 0.008;
  elev3d = Math.max(8, Math.min(80, drag3d.el - (e.clientY - drag3d.y) * 0.25)) * DEG;
  planifier3D();
});
window.addEventListener('pointerup', () => { drag3d = null; });
$('#btn-reset-3d').addEventListener('click', () => {
  theta3d = Math.PI / 4;
  elev3d = 28 * DEG;
  render3D();
});

/* -------------------------------------------------------------------- KPI */
function renderEntete() {
  const q = resultats.quantites, d = resultats.devis, g = resultats.geo;
  $('#kpis').innerHTML = [
    ['Surface totale', f1(q.surfaceTotale), 'm² SHON'],
    ['Niveaux', state.geometrie.niveaux, `${f2(state.geometrie.hauteurEtage)} m / niv.`],
    ['Poteaux', g.nPoteaux * state.geometrie.niveaux, 'éléments'],
    ['Béton', f1(q.betonTotal), 'm³'],
    ['Acier', f1(q.acierTotal / 1000), 'tonnes'],
    ['<span>Devis estimatif</span>', money(d.total), `${money(d.coutM2)} / m²`],
  ].map(([a, b, c], i) => `<div class="kpi${i === 5 ? ' accent' : ''}"><span>${a}</span><strong>${b}</strong><em>${esc(c)}</em></div>`).join('');
  $('#side-nom').textContent = state.projet.nom;
  $('#side-ref').textContent = `Réf. ${state.projet.reference}`;
  $('#side-niveaux').textContent = `${state.geometrie.niveaux} niveau(x)`;
  $('#side-surface').textContent = `${f1(q.surfaceTotale)} m²`;
  const libNorme = state.norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2';
  for (const id of ['badge-norme', 'badge-norme2']) {
    const el = document.getElementById(id); if (el) el.textContent = libNorme;
  }
  const notesNorme = $('#norme-notes'); if (notesNorme) notesNorme.innerHTML = NOTES_NORME[state.norme] || NOTES_NORME.EC2;
  const inpNom = $('#titre-projet-input');
  if (inpNom && document.activeElement !== inpNom) inpNom.value = state.projet.nom;
  const inpNom2 = $('[data-path="projet.nom"]');
  if (inpNom2 && document.activeElement !== inpNom2) inpNom2.value = state.projet.nom;
  $('#sous-titre').textContent = `${state.projet.lieu} · ${state.geometrie.source}`;
  $('#devis-devise').textContent = state.projet.devise;
  const thPu = $('#th-pu'); if (thPu) thPu.textContent = `P.U. (${state.projet.devise})`;
  const notes = $('#notes-imprimees'); if (notes) notes.textContent = state.projet.notes || 'Devis estimatif d’avant-projet — prix unitaires à confirmer selon le marché local.';
  const elSrcNom = $('#source-nom'); if (elSrcNom) elSrcNom.textContent = sourceNom;
  const elVer = document.querySelector('.side-bottom .version');
  if (elVer) elVer.innerHTML = `<span>v${esc(VERSION)}</span> · EC2 simplifié · Structo`;
  $('#source-resume').textContent = sourceResume || (planMeta
    ? `${planMeta.axesXmm.length} axes X × ${planMeta.axesYmm.length} axes Y · ${f2(planMeta.longueur)} × ${f2(planMeta.largeur)} m · ${planMeta.nbPoteaux} poteaux · ${planMeta.nbPieces} pièces`
    : 'Grille saisie manuellement.');
  $('#print-meta').textContent = `${state.projet.nom} · réf. ${state.projet.reference} · ${state.projet.lieu} · ${f1(q.surfaceTotale)} m² · ${state.geometrie.niveaux} niveaux · norme : ${libNorme} · édité le ${new Date().toLocaleDateString('fr-FR')} · devise : ${state.projet.devise}`;
  $('#alertes').innerHTML = resultats.alertes.map((a, i) => `<div class="alerte${i === resultats.alertes.length - 1 ? ' info' : ''}">${a.startsWith('⚠') || a.includes('obligatoire') ? '⚠️' : 'ℹ️'} ${esc(a)}</div>`).join('');
}

/* -------------------------------------------------------- dimensionnement */
function barre(u) {
  const pct = Math.min(100, Math.round(u * 100));
  const cls = u > 0.8 ? 'rouge' : u > 0.5 ? 'orange' : '';
  return `<div class="barre"><i class="${cls}" style="width:${pct}%"></i></div>`;
}
function carte(picto, titre, valeur, sous, classe = '', util = null) {
  return `<div class="resume ${classe}"><span class="picto">${picto}</span><h4>${esc(titre)}</h4><div class="valeur">${valeur}</div><div class="sous">${sous}</div>${util === null ? '' : barre(util)}</div>`;
}
function detailHtml(lignes) {
  return `<details><summary>Détail du calcul</summary><div class="methode"><ul>${lignes.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div></details>`;
}

function renderDimensionnement() {
  const r = resultats, { dalle } = r;
  const pMax = r.poutres.reduce((a, b) => (b.M > a.M ? b : a));
  const cMax = r.poteaux[0], sMax = r.semelles[0];
  $('#resume-dim').innerHTML = [
    carte('▤', 'Dalle pleine', `${nf(dalle.h * 100, 0)} cm`, `qᵤ = ${f2(dalle.qu)} kN/m² · ${esc(dalle.treillis.texte)} · 2 nappes croisées`, 'vert'),
    carte('━', 'Poutre la + chargée', esc(pMax.texteSection), `Portée ${f2(pMax.portee)} m · M = ${f1(pMax.M)} kNm · ${esc(pMax.section.barres.texte)} · cadres ${esc(pMax.section.cadre.texte)} · flèche ${f1(pMax.fleche)} / ${f1(pMax.flecheLimite)} mm`, pMax.flecheTaux > 1 ? 'orange' : '', pMax.section.utilisation),
    carte('▮', 'Poteau le + chargé', esc(cMax.sectionTexte), `N_Ed = ${nf(cMax.nEd, 0)} kN · ${esc(cMax.barres.texte)} · taux ${nf(cMax.utilisation * 100, 0)} %`, 'vert', cMax.utilisation),
    carte('▣', 'Semelle la + grande', esc(sMax.sectionTexte), `N_ser = ${nf(sMax.nSer, 0)} kN · ${f1(sMax.contrainte)} / ${state.sol.portance} kPa · ${esc(sMax.treillis.texte)}`, sMax.risqueChevauchement ? 'orange' : 'vert'),
  ].join('');

  const tableauPoutres = `<div class="card"><div class="card-head"><h3>Poutres — par famille de portée</h3><span class="badge">${r.poutres.length} familles · ${r.geo.nPoutresNiveau} travées / niveau</span></div>
    <div class="table-wrap"><table class="table"><thead><tr><th>Repère</th><th class="num">Portée</th><th class="num">Nb / niv.</th><th class="num">q (kN/ml)</th><th class="num">M (kNm)</th><th class="num">V (kN)</th><th>Section</th><th>Armature</th><th>Cadres</th><th class="num">V/V<sub>Rd,s</sub></th><th class="num">Flèche δ / L/250</th><th class="col-detail">Détail</th></tr></thead><tbody>
    ${r.poutres.map((p) => `<tr>
      <td><span class="tag">File ${esc(p.direction)}</span></td><td class="num">${f2(p.portee)} m</td><td class="num">${p.nombre}</td>
      <td class="num">${f1(p.q)}</td><td class="num">${f1(p.M)}</td><td class="num">${f1(p.V)}</td>
      <td><strong>${esc(p.texteSection)}</strong></td><td>${esc(p.section.barres.texte)} <small>(${nf(p.section.as, 0)} mm²)</small></td>
      <td>${esc(p.section.cadre.texte)}</td><td class="num"><span class="tag ${p.section.utilisation > 0.8 ? 'warn' : 'ok'}">${nf(p.section.utilisation * 100, 0)} %</span></td>
      <td class="num"><span class="tag ${p.flecheTaux > 1 ? 'warn' : 'ok'}">${f1(p.fleche)} mm</span> <small>/ ${f1(p.flecheLimite)}</small></td>
      <td class="col-detail">${detailHtml(p.methode)}</td></tr>`).join('')}
    </tbody></table></div></div>`;

  const carteIpe = `<div class="card"><div class="card-head"><h3>⌁ Poutres en acier IPE — alternative EC3</h3><span class="badge">EN 10034 · S355 · f<sub>y</sub> = 355 MPa</span></div>
    <div class="table-wrap"><table class="table"><thead><tr><th>File</th><th class="num">Portée</th><th class="num">M / M<sub>Rd</sub></th><th class="num">V / V<sub>Rd</sub></th><th>Section IPE</th><th class="num">M<sub>Rd</sub></th><th class="num">V<sub>Rd</sub></th><th class="num">Flèche δ / L/250</th><th class="num">Masse</th></tr></thead><tbody>
    ${r.poutres.map((p) => p.ipe ? `<tr>
      <td><span class="tag">${esc(p.direction)}</span></td><td class="num">${f2(p.portee)} m</td>
      <td class="num"><span class="tag ${p.ipe.tauxM > 0.8 ? 'warn' : 'ok'}">${nf(p.ipe.tauxM * 100, 0)} %</span></td>
      <td class="num"><span class="tag ${p.ipe.tauxV > 0.8 ? 'warn' : 'ok'}">${nf(p.ipe.tauxV * 100, 0)} %</span></td>
      <td><strong>${esc(p.ipe.section)}</strong></td>
      <td class="num">${f1(p.ipe.mrd)} kNm</td><td class="num">${nf(p.ipe.vrd, 0)} kN</td>
      <td class="num"><span class="tag ${p.ipe.tauxFleche > 1 ? 'warn' : 'ok'}">${f1(p.ipe.fleche)} mm</span> <small>/ ${f1(p.ipe.flecheLim)}</small></td>
      <td class="num">${f1(p.ipe.kg)} kg/m</td></tr>` : `<tr>
      <td><span class="tag">${esc(p.direction)}</span></td><td class="num">${f2(p.portee)} m</td>
      <td colspan="7"><span class="tag warn">✗ efforts hors catalogue — section &gt; IPE 600 nécessaire</span></td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint">Alternative à la poutre en béton : <strong>plus petite section IPE</strong> satisfaisant la flexion ELU (classe 1, W<sub>pl</sub> ≈ 1,13 W<sub>el</sub>, γ<sub>M0</sub> = 1), le cisaillement de l'âme (V<sub>Rd</sub> = h<sub>v</sub>·t<sub>w</sub>·f<sub>y</sub>/√3) et la flèche ELS ≤ L/250 (E = 210 GPa, q<sub>SLS</sub> = G + Q). <strong>Mêmes efforts M et V</strong> que la poutre béton du tableau — comparaison directe, pas un remplacement automatique.</p></div>`;

  const diagrammes = `<div class="card"><div class="card-head"><h3>📈 Diagrammes M / T &amp; réactions d'appui</h3><span class="badge">schéma isostatique équivalent · R = qL/2</span></div>
    <div class="diagrammes">${r.poutres.map((p) => `<figure class="diagramme">
      <figcaption>File ${esc(p.direction)} · ${f2(p.portee)} m · ${esc(p.texteSection)} ×${p.nombre} / niv.</figcaption>
      ${renduDiagrammeMT(p)}
      <div class="diag-legend"><span class="c-m">M<sub>max</sub> = ${f1(p.M)} kNm</span><span class="c-t">T = ${f1(p.V)} kN</span><span class="c-r">R appui = ${f1(p.V)} kN</span></div>
    </figure>`).join('')}</div>
    <p class="hint">Parabole de moment (maximum = M du tableau) et tranchant linéaire (de +V à −V) pour la famille de portée la plus chargée. <strong>Réaction par appui R = qL/2 = V</strong> ; cumulée par aire d'influence, elle devient N<sub>Ed</sub> (ELU) puis N<sub>ser</sub> du poteau et enfin la charge de la semelle.</p></div>`;

  const tableauPoteaux = `<div class="card"><div class="card-head"><h3>Poteaux — par aire d'influence</h3><span class="badge">${r.poteaux.reduce((s, p) => s + p.nombre, 0)} poteaux / niveau</span></div>
    <div class="table-wrap"><table class="table"><thead><tr><th>Type</th><th>Repères</th><th class="num">Nb</th><th class="num">Aire infl.</th><th class="num">N<sub>Ed</sub></th><th class="num">Réaction ELS</th><th class="num">N<sub>Rd</sub></th><th>Section</th><th>Armature</th><th>Cadres</th><th class="num">Taux</th><th class="col-detail">Détail</th></tr></thead><tbody>
    ${r.poteaux.map((p) => `<tr>
      <td><span class="tag ${p.type === 'Intérieur' ? '' : 'warn'}">${esc(p.type)}</span></td>
      <td><small>${esc(p.positions.slice(0, 6).join(', '))}${p.positions.length > 6 ? '…' : ''}</small></td>
      <td class="num">${p.nombre}</td><td class="num">${f2(p.aire)} m²</td><td class="num">${nf(p.nEd, 0)} kN</td><td class="num"><span class="tag ok">${nf(p.nS, 0)} kN</span></td><td class="num">${nf(p.nRd, 0)} kN</td>
      <td><strong>${esc(p.sectionTexte)}</strong></td><td>${esc(p.barres.texte)} <small>(${nf(p.asFourni, 0)} mm²)</small></td><td>${esc(p.cadres)}</td>
      <td class="num"><span class="tag ${p.utilisation > 0.8 ? 'warn' : 'ok'}">${nf(p.utilisation * 100, 0)} %</span></td>
      <td class="col-detail">${detailHtml(p.methode)}</td></tr>`).join('')}
    </tbody></table></div></div>`;

  const tableauSemelles = `<div class="card"><div class="card-head"><h3>Semelles isolées — fondations</h3><span class="badge">sol ${state.sol.portance} kPa</span></div>
    <div class="table-wrap"><table class="table"><thead><tr><th>Type poteau</th><th class="num">Nb</th><th class="num">N<sub>ser</sub></th><th class="num">A req.</th><th>Semelle (B×B×h)</th><th class="num">σ sol</th><th>Ferraillage (2 sens)</th><th>Contrôle</th><th class="col-detail">Détail</th></tr></thead><tbody>
    ${r.semelles.map((s) => `<tr>
      <td>${esc(s.type)} <small>(${esc(s.sectionTexte.replace(/×.*/, ''))} poteau)</small></td><td class="num">${s.nombre}</td>
      <td class="num">${nf(s.nSer, 0)} kN</td><td class="num">${f2(s.aireReq)} m²</td><td><strong>${esc(s.sectionTexte)}</strong></td>
      <td class="num">${f1(s.contrainte)} kPa</td><td>${esc(s.treillis.texte)}</td>
      <td>${s.risqueChevauchement ? '<span class="tag warn">⚠ radier à étudier</span>' : '<span class="tag ok">✓ OK</span>'}</td>
      <td class="col-detail">${detailHtml(s.methode)}</td></tr>`).join('')}
    </tbody></table></div></div>`;

  const dalleCard = `<div class="card"><div class="card-head"><h3>Dalle — panneau courant</h3><span class="badge badge-ok">${nf(dalle.h * 100, 0)} cm</span></div>
    <div class="table-wrap"><table class="table table-compact"><tbody>
      <tr><td>Portée de calcul Lx</td><td class="num">${f2(dalle.Lx)} m</td><td>Épaisseur minimale (Lx/30)</td><td class="num">${f2(dalle.hFlexion)} m</td></tr>
      <tr><td>Charge permanente G</td><td class="num">${f2(dalle.G)} kN/m²</td><td>Charge variable Q</td><td class="num">${f2(dalle.Q)} kN/m²</td></tr>
      <tr><td>Charge ELU qᵤ</td><td class="num">${f2(dalle.qu)} kN/m²</td><td>Moment M = qᵤLx²/10</td><td class="num">${f2(dalle.M)} kNm/ml</td></tr>
      <tr><td>Aₛ calculé</td><td class="num">${nf(dalle.as, 0)} mm²/ml</td><td>Ferraillage 2 nappes × 2 sens</td><td class="num">${esc(dalle.treillis.texte)}</td></tr>
      <tr><td>Poids d'acier</td><td class="num">${f1(dalle.kgM2)} kg/m²</td><td>Volume de béton</td><td class="num">${f2(dalle.h)} m³/m²</td></tr>
    </tbody></table></div>${detailHtml(dalle.methode)}</div>`;

  const hor = r.horizontal;
  const tagVerdict = (v) => v === 'ok' ? '<span class="tag ok">✓ OK</span>' : v === 'limite' ? '<span class="tag warn">⚠ limite</span>' : '<span class="tag warn">⚠ à renforcer</span>';
  const carteHoriz = `<div class="card"><div class="card-head"><h3>💨 Charges horizontales — vent &amp; séisme</h3><span class="badge">EC1 · EC8 — statique équivalent</span></div>
    <div class="table-wrap"><table class="table table-compact"><thead><tr><th>Action</th><th>Entrées</th><th class="num">Effort de base</th><th class="num">% du poids</th><th>Verdict</th><th class="col-detail">Détail</th></tr></thead><tbody>
      <tr><td><strong>🌬 Vent (EC1)</strong></td>
        <td>v_b = ${hor.vent.vb} m/s · c_e = ${f2(hor.vent.ce)} · q_p = ${f2(hor.vent.qp)} kN/m²</td>
        <td class="num">H_v = <strong>${nf(hor.vent.hv, 0)} kN</strong><br><small>M_v = ${nf(hor.vent.mv, 0)} kNm</small></td>
        <td class="num">${f1(hor.vent.ratio * 100)} %</td>
        <td>${tagVerdict(hor.vent.verdict)}</td>
        <td class="col-detail">${detailHtml(hor.vent.methode)}</td></tr>
      <tr><td><strong>🌋 Séisme (EC8)</strong></td>
        <td>a_g = ${f1(hor.seisme.ag)} m/s² · sol ${esc(hor.seisme.sol)} (S = ${f1(hor.seisme.S)}) · T₁ = ${f2(hor.seisme.t1)} s · λ = 1 · q = ${hor.seisme.q}</td>
        <td class="num">V_Ed = <strong>${nf(hor.seisme.ved, 0)} kN</strong><br><small>S_d = ${f2(hor.seisme.sd)} m/s²</small></td>
        <td class="num">${f1(hor.seisme.ratio * 100)} %</td>
        <td>${tagVerdict(hor.seisme.verdict)}</td>
        <td class="col-detail">${detailHtml(hor.seisme.methode)}</td></tr>
    </tbody></table></div>
    <p class="hint">Poids permanent estimé W = <strong>${nf(hor.poids, 0)} kN</strong> (G · SHON + façades). Vent : H_v/W ≤ 10 % = OK, ≤ 15 % = limite. Séisme : V_Ed/W ≤ 10 % = OK, ≤ 20 % = limite. Méthode statique équivalente — au-delà de 3 niveaux ou en zone à forte sismicité (ex. Rift kivu : faire valider a_g localement), étude dynamique complète obligatoire.</p></div>`;

  $('#detail-dim').innerHTML = dalleCard + tableauPoutres + carteIpe + diagrammes + tableauPoteaux + tableauSemelles + carteHoriz;
  $('#badge-verif').textContent = `✓ ${r.poutres.length + r.poteaux.length + r.semelles.length + 1} familles calculées`;
  const bael = state.norme === 'BAEL';
  const coefPot = bael ? '1,00' : '0,80';
  $('#methode-generale').innerHTML = `<ul>
    <li><strong>Norme appliquée : ${bael ? 'BAEL 91' : 'Eurocode 2'}</strong> — ${bael
      ? '<code>fcd = fck/1,5</code> (γc = 1,5, sans αcc), <code>fyd = fyk/1,15</code>, bloc de compression <code>η = 0,75</code> (coefficient net 0,6) et <code>λ = 0,8</code>, classes <strong>B20 → B45</strong> avec <code>fck = 0,85 × fc28</code>.'
      : '<code>fcd = 0,85 fck/1,5</code> (αcc = 0,85), <code>fyd = fyk/1,15</code>, bloc de compression <code>η = 1</code> et <code>λ = 0,8</code>, classes <strong>C20/25 → C45/55</strong>.'}</li>
    <li><strong>Descente de charges</strong> : chaque panneau de dalle transmet <code>50 %</code> de sa charge à chaque direction (dalle bidirectionnelle) ; les poteaux reprennent les quarts de panneaux adjacents par aire d'influence.</li>
    <li><strong>Combinaisons</strong> : ELU <code>qᵤ = ${state.charges.gammaG} G + ${state.charges.gammaQ} Q</code> (dimensionnement) ; ELS caractéristique <code>qₛ = G + Q</code> (semelles, flèches) ; quasi-permanent <code>G + 0,3 Q</code> (tassements, fluage) — tableau de l'écran 02.</li>
    <li><strong>Dalle & poutres</strong> : <code>h ≥ Lx/30</code> (flèche), <code>h ≥ L/15</code> (poutres), <code>M = q L²/${state.materiaux.coefContinuite}</code>, résolution <code>M = η fcd b d² u (1 − u/2)</code>, <code>Aₛ = M/(z·fyd)</code>, <code>Aₛ,min = max(0,26 fctm/fyk · b · d ; 0,0013 b d)</code>, cadres calculés avec <code>cot θ = 2,5</code>.</li>
    <li><strong>Flèche des poutres (ELS)</strong> : <code>δ = 5 qₛ L⁴/(384 Ecm I_eff)</code> en poutre isostatique, inertie fissurée simplifiée <code>I_eff = 0,35 I</code>, <code>Ecm = 22000 (fck/10)^0,3</code> — contrôle <code>δ ≤ L/250</code> colonne par colonne du tableau.</li>
    <li><strong>Poteaux</strong> : <code>A_c ≥ N_Ed/(${coefPot} fcd + 1 % fyd)</code>, élancement <code>h/25</code> sans effets du second ordre, <code>N_Rd = ${coefPot} A_c fcd + Aₛ fyd</code>.</li>
    <li><strong>Semelles</strong> : <code>A ≥ N_ser/q_adm</code>, flexion de console <code>M = qᵤ c²/2</code>, ferraillage en nappe basse 2 sens.</li>
    <li><strong>Vent & séisme</strong> : EC1 <code>q_p = 0,613 v_b² c_e</code>, <code>H_v = q_p·A_façade·c_f</code> (c_f = 1) ; EC8 <code>T₁ = 0,075 H^0,75</code>, spectre élastique par branches T_B/T_C/T_D selon le sol, <code>S_d = S_e·λ/q</code> (λ = 1, q = 3), <code>V_Ed = S_d·W/g</code> — zones choisies à l'écran 02.</li>
    <li><strong>Matériaux</strong> : <code>fcd = ${bael ? 'fck/1,5' : '0,85 fck/1,5'}</code>, <code>fyd = fyk/1,15</code>, densité béton ${state.materiaux.densiteBeton} kN/m³.</li>
    ${bael ? '<li><strong>Note BAEL</strong> : l’effort tranchant (cadres) reste calculé selon l’EC2 — hypothèse conservatrice — et les minimums d’armature suivent la règle EC2.</li>' : ''}
    <li><strong>Non traité</strong> : contreventement et stabilité d'ensemble (le vent et le séisme sont estimés en statique équivalent, pas en analyse modale), flèche de dalle, poinçonnement, tassements, enrobage au feu, jonctions et détails d'exécution. Ces résultats sont indicatifs et doivent être repris et validés par un bureau d'études structure.</li>
  </ul>`;
}

/* -------------------------------------------------------------------- devis */
function construireTableDevis() {
  const t = $('#table-devis');
  const lignesGO = [
    ['beton', 'Béton armé fourni & coulé', 'Dalles, poutres, poteaux, semelles'],
    ['acier', 'Aciers HA façonnés & posés', 'Dalles, poutres, poteaux, semelles'],
    ['coffrage', 'Coffrages & étaiements', 'Parements coffrés'],
    ['terrassement', 'Terrassements & évacuation', 'Fouilles des semelles'],
    ['proprete', 'Béton de propreté', 'Sous semelles'],
  ];
  let html = `<thead><tr><th>Poste</th><th>Détail</th><th class="num">Quantité</th><th>Unité</th><th class="num" id="th-pu">P.U. (${esc(state.projet.devise)})</th><th class="num">Montant</th></tr></thead><tbody>`;
  for (const [id, lib, det] of lignesGO) {
    html += `<tr data-ligne="${id}"><td><strong>${esc(lib)}</strong></td><td><small>${esc(det)}</small></td>
      <td class="num" data-qte="${id}">—</td><td data-unite="${id}">—</td>
      <td class="num"><input type="number" min="0" step="0.01" data-price="${id}" value="${state.prix[id]}"></td>
      <td class="num" data-total="${id}"><strong>—</strong></td></tr>`;
  }
  html += `<tr class="sous-total"><td colspan="5"><strong>Sous-total gros œuvre & terrassement</strong></td><td class="num" data-total="sousTotalGO">—</td></tr>`;
  html += `<tr><td colspan="6" style="background:#f8fbff;font-size:11px;font-weight:800;color:var(--muted);letter-spacing:.05em">LOTS COMPLÉMENTAIRES (estimations forfaitaires au m²)</td></tr>`;
  for (const lot of state.lots) {
    html += `<tr data-lot-row="${esc(lot.id)}"><td>${esc(lot.libelle)}</td><td><small>${lot.base === 'emprise' ? "Surface d'emprise au sol" : 'Surface totale SHON'}</small></td>
      <td class="num" data-qte-lot="${esc(lot.id)}">—</td><td>m²</td>
      <td class="num" data-pu-lot="${esc(lot.id)}">—</td><td class="num" data-total-lot="${esc(lot.id)}">—</td></tr>`;
  }
  for (const [cle, lib] of [['sousTotal', 'Sous-total général'], ['aleas', 'Aléas & imprévus'], ['honoraires', 'Honoraires / études'], ['baseHT', 'Total hors taxes'], ['tva', 'TVA / taxes'], ['total', 'TOTAL À PAYER']]) {
    html += `<tr class="${cle === 'total' ? 'total' : ''}"><td colspan="5" style="text-align:right"><strong>${lib}</strong></td><td class="num" data-total="${cle}">—</td></tr>`;
  }
  html += '</tbody>';
  t.innerHTML = html;
}

function majTableDevis() {
  const d = resultats.devis;
  const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
  for (const l of d.lignes) {
    set(`[data-qte="${l.id}"]`, f1(l.quantite));
    set(`[data-unite="${l.id}"]`, l.unite);
    set(`[data-total="${l.id}"]`, money(l.total));
    const inp = $(`[data-price="${l.id}"]`);
    if (inp && document.activeElement !== inp) inp.value = state.prix[l.id];
  }
  const parLot = new Map(d.complementaires.map((l) => [l.id, l]));
  for (const lot of state.lots) {
    const l = parLot.get(lot.id);
    const row = $(`[data-lot-row="${lot.id}"]`);
    if (row) row.style.display = l ? '' : 'none';
    set(`[data-qte-lot="${lot.id}"]`, l ? f1(l.quantite) : '—');
    set(`[data-pu-lot="${lot.id}"]`, nf(lot.pu, 2));
    set(`[data-total-lot="${lot.id}"]`, l ? money(l.total) : '—');
  }
  for (const k of ['sousTotalGO', 'sousTotal', 'aleas', 'honoraires', 'baseHT', 'tva', 'total']) set(`[data-total="${k}"]`, money(d[k]));
  $$('[data-lot-total]').forEach((el) => {
    const l = parLot.get(el.dataset.lotTotal);
    el.textContent = l ? money(l.total) : '—';
  });
  $$('[data-lot-qte]').forEach((el) => {
    const l = parLot.get(el.dataset.lotQte);
    el.textContent = l ? `${f1(l.quantite)} m²` : '—';
  });
}

function renderLots() {
  $('#lots-liste').innerHTML = state.lots.map((l) => `<div class="lot ${l.actif ? '' : 'off'}" data-lot="${esc(l.id)}">
    <label><input type="checkbox" data-lot-actif="${esc(l.id)}" ${l.actif ? 'checked' : ''}> ${esc(l.libelle)}</label>
    <small data-lot-qte="${esc(l.id)}">—</small>
    <input type="number" min="0" step="1" data-lot-pu="${esc(l.id)}" value="${l.pu}" title="Prix unitaire en ${esc(state.projet.devise)}/m²">
    <span class="lot-total" data-lot-total="${esc(l.id)}">—</span>
  </div>`).join('');
}

function renderResumeDevis() {
  const d = resultats.devis, q = resultats.quantites;
  $('#resume-devis').innerHTML = [
    carte('💰', 'Montant total', money(d.total), `${money(d.coutM2)} / m² SHON · ${f1(q.surfaceTotale)} m²`, 'vert'),
    carte('🏗️', 'Gros œuvre seul', money(d.sousTotalGO), `${money(d.coutM2GO)} / m² · ${f1(q.betonTotal)} m³ de béton`, ''),
    carte('📦', 'Lots complémentaires', money(d.sousTotal - d.sousTotalGO), `${d.complementaires.length} lots actifs sur ${state.lots.length}`, ''),
    carte('📐', 'Ratios structure', `${f2(q.betonParM2)} m³/m²`, `${f1(q.acierParM2)} kg d'acier / m² SHON`, ''),
  ].join('');
}

function renderQuantites() {
  const q = resultats.quantites;
  const rows = [
    ['Béton — dalles', q.betonDalles, 'm³'], ['Béton — poutres', q.betonPoutres, 'm³'],
    ['Béton — poteaux', q.betonPoteaux, 'm³'], ['Béton — semelles', q.betonSemelles, 'm³'],
    ['Béton de propreté', q.betonProprete, 'm³'],
    ['Acier — dalles', q.acierDalles, 'kg'], ['Acier — poutres', q.acierPoutres, 'kg'],
    ['Acier — poteaux', q.acierPoteaux, 'kg'], ['Acier — semelles', q.acierSemelles, 'kg'],
    ['Coffrages — dalles', q.coffrageDalles, 'm²'], ['Coffrages — poutres', q.coffragePoutres, 'm²'],
    ['Coffrages — poteaux', q.coffragePoteaux, 'm²'], ['Coffrages — semelles', q.coffrageSemelles, 'm²'],
    ['Terrassement', q.terrassement, 'm³'],
  ];
  $('#table-quantites').innerHTML = `<thead><tr><th>Poste</th><th class="num">Quantité</th><th>Unité</th></tr></thead><tbody>
    ${rows.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td class="num">${f1(b)}</td><td>${c}</td></tr>`).join('')}
    <tr class="sous-total"><td><strong>TOTAL béton / acier / coffrage</strong></td><td class="num"><strong>${f1(q.betonTotal)} / ${nf(q.acierTotal, 0)} / ${f1(q.coffrageTotal)}</strong></td><td>m³ / kg / m²</td></tr>
  </tbody>`;
}

/* -------------------------------------------------------------- orchestrer */
function recalculer() {
  try {
    resultats = calculer(state);
    sauvegarder();
    renderEntete();
    majGrilleResult();
    renderPlan();
    render3D();
    renderDimensionnement();
    renderCombinaisons();
    renderResumeDevis();
    majTableDevis();
    renderQuantites();
    appliquer(); // traduit le DOM si la langue est l'anglais
  } catch (e) {
    console.error(e);
    toast(`Erreur de calcul : ${e.message}`, true);
  }
}

let majPrevue = false;
function demanderMAJ() {
  if (majPrevue) return;
  majPrevue = true;
  requestAnimationFrame(() => { majPrevue = false; recalculer(); });
}

/* --------------------------------------------------------------- exports */
function telecharger(nom, contenu, mime) {
  const blob = new Blob([contenu], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exporterCSV() {
  const d = resultats.devis;
  const sep = ';';
  // Nombres CSV : virgule décimale, aucun séparateur de milliers (compatible Excel FR)
  const n = (v, digits = 2) => Number(v).toFixed(digits).replace('.', ',');
  const lignes = [
    ['STRUCTO — Devis estimatif'],
    ['Projet', state.projet.nom], ['Référence', state.projet.reference], ['Lieu', state.projet.lieu],
    ['Surface SHON (m²)', n(resultats.quantites.surfaceTotale)], ['Devise', state.projet.devise],
    ['Date', new Date().toLocaleDateString('fr-FR')], [],
    ['Lot', 'Poste', 'Détail', 'Quantité', 'Unité', 'P.U.', 'Montant'],
  ];
  for (const l of [...d.lignes, ...d.complementaires]) lignes.push([l.lots || '', l.poste || l.libelle, l.detail || (l.base === 'emprise' ? 'Emprise au sol' : 'Surface SHON'), n(l.quantite), l.unite, n(l.pu), n(l.total)]);
  lignes.push([], ['', 'Sous-total gros œuvre', '', '', '', '', n(d.sousTotalGO)],
    ['', 'Sous-total général', '', '', '', '', n(d.sousTotal)],
    ['', `Aléas (${state.options.aleas} %)`, '', '', '', '', n(d.aleas)],
    ['', `Honoraires (${state.options.honoraires} %)`, '', '', '', '', n(d.honoraires)],
    ['', `TVA (${state.options.tva} %)`, '', '', '', '', n(d.tva)],
    ['', 'TOTAL', '', '', '', '', n(d.total)], [], ['Coût au m² SHON', n(d.coutM2)],
    [], ['Note', 'Estimation d’avant-projet — validation par un ingénieur structure requise.']);
  const csv = '\uFEFF' + lignes.map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(sep)).join('\r\n');
  telecharger(`devis_${state.projet.reference || 'projet'}.csv`, csv, 'text/csv;charset=utf-8');
  toast('Devis CSV téléchargé');
}
function exporterJSON() {
  telecharger(`projet_${state.projet.reference || 'structo'}.json`, JSON.stringify({ format: 'structo-projet', version: VERSION, donnees: state, planMeta, sourceNom, sourceResume }, null, 2), 'application/json');
  toast('Projet JSON téléchargé');
}

/* ------------------------------------- exports détaillés : Excel / CSV */
/** Les 8 feuilles des résultats détaillées (partagées par XLSX et CSV). */
function construireFeuilles() {
  const d = state, r = resultats, g = r.geo, q = r.quantites, dev = r.devis;
  const R = resistances(d.materiaux, d.norme);
  const normeLong = d.norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2';
  const usageLabel = PRESETS.find((p) => p.k === d.charges.usage)?.l ?? 'Personnalisé';
  const dateFr = new Date().toLocaleDateString('fr-FR');

  const projet = {
    nom: 'Projet & hypothèses',
    entetes: ['Rubrique', 'Paramètre', 'Valeur'],
    lignes: [
      ['Projet', 'Nom', d.projet.nom],
      ['', 'Référence', d.projet.reference || ''],
      ['', 'Lieu', d.projet.lieu || ''],
      ['', 'Date', dateFr],
      ['', 'Norme de calcul', normeLong],
      ['', 'Plan source', sourceNom],
      ['', 'Générateur', `Structo v${VERSION}`],
      ['Géométrie', 'Travées X (m)', `${d.geometrie.traveesX.join(' + ')} = ${g.longueur}`],
      ['', 'Portées Y (m)', `${d.geometrie.porteesY.join(' + ')} = ${g.largeur}`],
      ['', 'Niveaux × hauteur étage', `${d.geometrie.niveaux} × ${d.geometrie.hauteurEtage} m`],
      ['', 'Surface / niveau (m²)', g.surface],
      ['', 'SHON (m²)', g.surfaceTotale],
      ['', 'Poteaux', g.nPoteaux],
      ['', 'Travées de poutres / niveau', g.nPoutresNiveau],
      ['Charges', 'Finitions / chape (kN/m²)', d.charges.finitions],
      ['', 'Cloisons (kN/m²)', d.charges.cloisons],
      [`Exploitation (${usageLabel})`, 'Q (kN/m²)', d.charges.exploitation],
      ['', 'Circulation (kN/m²)', d.charges.circulation],
      ['', 'Toiture G / Q (kN/m²)', `${d.charges.toitureG} / ${d.charges.toitureQ}`],
      ['', 'Façade (kN/ml)', d.charges.facade],
      ['Dalle', 'G / Q (kN/m²)', `${r.dalle.G} / ${r.dalle.Q}`],
      ['', 'qᵤ / qₛ (kN/m²)', `${r.dalle.qu} / ${r.dalle.qs}`],
      ['Combinaisons', 'ELU fondamentale', `${r.dalle.qu} kN/m² (γG ${d.charges.gammaG} · γQ ${d.charges.gammaQ})`],
      ['', 'ELS caractéristique', `${r.dalle.qs} kN/m² (G + Q)`],
      ['', 'ELS quasi-permanent', `${r.dalle.G + 0.3 * r.dalle.Q} kN/m² (G + 0,3 Q)`],
      ['Matériaux', 'fck (MPa)', d.materiaux.fck],
      ['', 'fcd (MPa)', Math.round(R.fcd * 100) / 100],
      ['', 'fyk (MPa)', d.materiaux.fyk],
      ['', 'fyd (MPa)', Math.round(R.fyd * 10) / 10],
      ['', 'Enrobage (mm)', d.materiaux.enrobage],
      ['', 'Densité béton (kN/m³)', d.materiaux.densiteBeton],
      ['Sol', 'Portance admissible (kPa)', d.sol.portance],
      ['', 'Profondeur assise (m)', d.sol.profondeur],
      ['', 'Béton de propreté (m)', d.sol.proprete],
      ['Vent & séisme', 'v_b vent (m/s)', d.horizontal.vb],
      ['', 'a_g séisme (m/s²)', d.horizontal.ag],
      ['', 'Classe de sol EC8', d.horizontal.sol],
      ['Devis', 'Devise', d.projet.devise],
      ['', 'Aléas / honoraires / TVA (%)', `${d.options.aleas} / ${d.options.honoraires} / ${d.options.tva}`],
    ],
  };

  const dalle = {
    nom: 'Dalle',
    entetes: ['Paramètre', 'Valeur', 'Unité'],
    lignes: [
      ['Épaisseur h', r.dalle.h, 'm'],
      ['Épaisseur minimale Lx/30', r.dalle.hFlexion, 'm'],
      ['Longueur de calcul Lx', r.dalle.Lx, 'm'],
      ['Permanent G', r.dalle.G, 'kN/m²'],
      ['Exploitation Q', r.dalle.Q, 'kN/m²'],
      ['ELU qᵤ', r.dalle.qu, 'kN/m²'],
      ['Moment M', r.dalle.M, 'kNm/ml'],
      ['Aₛ calculé', Math.round(r.dalle.as), 'mm²/ml'],
      ['Aₛ,min', Math.round(r.dalle.asMin), 'mm²/ml'],
      ['Treillis', r.dalle.treillis.texte, ''],
      ['Poids d’acier', r.dalle.kgM2, 'kg/m²'],
    ],
  };

  const poutres = {
    nom: 'Poutres',
    entetes: ['Sens', 'Portée (m)', 'Nb / niv.', 'q (kN/ml)', 'M (kNm)', 'V (kN)', 'Section', 'Armature', 'Aₛ (mm²)', 'Cadres', 'V/V_Rd,s', 'Flèche δ (mm)', 'Limite L/250 (mm)', 'Taux flèche', 'IPE (alt. EC3)', 'η M IPE', 'IPE (kg/m)'],
    lignes: r.poutres.map((p) => [
      p.direction, p.portee, p.nombre, p.q, p.M, p.V, p.texteSection,
      p.section.barres.texte, Math.round(p.section.as), p.section.cadre.texte,
      Math.round(p.section.utilisation * 100) / 100, Math.round(p.fleche * 10) / 10,
      Math.round(p.flecheLimite * 10) / 10, Math.round(p.flecheTaux * 100) / 100,
      p.ipe ? p.ipe.section : '> IPE 600',
      p.ipe ? Math.round(p.ipe.tauxM * 100) / 100 : 'n/a',
      p.ipe ? p.ipe.kg : 'n/a',
    ]),
  };

  const poteaux = {
    nom: 'Poteaux',
    entetes: ['Type', 'Repères', 'Nb', 'Aire infl. (m²)', 'N_Ed (kN)', 'Réaction ELS (kN)', 'N_Rd (kN)', 'Taux', 'Section', 'Armature', 'Aₛ (mm²)', 'Cadres'],
    lignes: r.poteaux.map((p) => [
      p.type, p.positions.join(' '), p.nombre, p.aire, Math.round(p.nEd), Math.round(p.nS),
      Math.round(p.nRd), Math.round(p.utilisation * 100) / 100, p.sectionTexte,
      p.barres.texte, Math.round(p.asFourni), p.cadres,
    ]),
  };

  const semelles = {
    nom: 'Semelles',
    entetes: ['Type', 'Nb', 'N_ser (kN)', 'A req. (m²)', 'B (m)', 'h (m)', 'σ sol (kPa)', 'Portance (kPa)', 'Ferraillage', 'Contrôle'],
    lignes: r.semelles.map((s) => [
      s.type, s.nombre, Math.round(s.nSer), Math.round(s.aireReq * 100) / 100,
      Math.round(s.B * 100) / 100, Math.round(s.h * 100) / 100, Math.round(s.contrainte),
      d.sol.portance, s.treillis.texte, s.risqueChevauchement ? '⚠ chevauchement → radier' : '✓ OK',
    ]),
  };

  const horiz = {
    nom: 'Charges horizontales',
    entetes: ['Action', 'Paramètre', 'Valeur', 'Unité'],
    lignes: [
      ['Vent EC1', 'v_b', r.horizontal.vent.vb, 'm/s'],
      ['', 'c_e (hauteur)', r.horizontal.vent.ce, '—'],
      ['', 'q_p', Math.round(r.horizontal.vent.qp * 1000) / 1000, 'kN/m²'],
      ['', 'A_façade', Math.round(r.horizontal.vent.aireFacade), 'm²'],
      ['', 'H_v', Math.round(r.horizontal.vent.hv), 'kN'],
      ['', 'M_v', Math.round(r.horizontal.vent.mv), 'kNm'],
      ['', 'H_v / poids', Math.round(r.horizontal.vent.ratio * 1000) / 10, '%'],
      ['', 'Verdict', r.horizontal.vent.verdict, ''],
      ['Séisme EC8', 'a_g', r.horizontal.seisme.ag, 'm/s²'],
      ['', 'Classe de sol / S', `${r.horizontal.seisme.sol} / ${r.horizontal.seisme.S}`, ''],
      ['', 'T₁', Math.round(r.horizontal.seisme.t1 * 100) / 100, 's'],
      ['', 'S_e', Math.round(r.horizontal.seisme.se * 100) / 100, 'm/s²'],
      ['', 'S_d (λ/q)', Math.round(r.horizontal.seisme.sd * 100) / 100, 'm/s²'],
      ['', 'V_Ed', Math.round(r.horizontal.seisme.ved), 'kN'],
      ['', 'V_Ed / poids', Math.round(r.horizontal.seisme.ratio * 1000) / 10, '%'],
      ['', 'Verdict', r.horizontal.seisme.verdict, ''],
      ['', 'Poids permanent W', Math.round(r.horizontal.poids), 'kN'],
    ],
  };

  const quantites = {
    nom: 'Quantités',
    entetes: ['Poste', 'Dalles', 'Poutres', 'Poteaux', 'Semelles', 'Total', 'Unité'],
    lignes: [
      ['Béton', q.betonDalles, q.betonPoutres, q.betonPoteaux, q.betonSemelles, q.betonTotal, 'm³'],
      ['Acier', q.acierDalles, q.acierPoutres, q.acierPoteaux, q.acierSemelles, q.acierTotal, 'kg'],
      ['Coffrage', q.coffrageDalles, q.coffragePoutres, q.coffragePoteaux, q.coffrageSemelles, q.coffrageTotal, 'm²'],
      ['Terrassement', '', '', '', q.terrassement, q.terrassement, 'm³'],
      ['Béton de propreté', '', '', '', q.betonProprete, q.betonProprete, 'm³'],
      ['Ratio béton', '', '', '', '', Math.round(q.betonParM2 * 100) / 100, 'm³/m² SHON'],
      ['Ratio acier', '', '', '', '', Math.round(q.acierParM2 * 100) / 100, 'kg/m² SHON'],
    ],
  };

  const devis = {
    nom: 'Devis',
    entetes: ['Lot', 'Poste', 'Détail', 'Quantité', 'Unité', 'P.U.', 'Montant'],
    lignes: [
      ...[...dev.lignes, ...dev.complementaires].map((l) => [
        l.lots || '', l.poste || l.libelle || '', l.detail || (l.base === 'emprise' ? 'Emprise au sol' : l.base === 'shon' ? 'Surface SHON' : ''),
        Math.round(l.quantite * 100) / 100, l.unite, l.pu, Math.round(l.total * 100) / 100,
      ]),
      ['', 'Sous-total gros œuvre', '', '', '', '', Math.round(dev.sousTotalGO * 100) / 100],
      ['', 'Sous-total général', '', '', '', '', Math.round(dev.sousTotal * 100) / 100],
      ['', `Aléas (${d.options.aleas} %)`, '', '', '', '', Math.round(dev.aleas * 100) / 100],
      ['', `Honoraires (${d.options.honoraires} %)`, '', '', '', '', Math.round(dev.honoraires * 100) / 100],
      ['', `TVA (${d.options.tva} %)`, '', '', '', '', Math.round(dev.tva * 100) / 100],
      ['', 'TOTAL GÉNÉRAL', '', '', '', '', Math.round(dev.total * 100) / 100],
      ['', 'Coût / m² SHON', '', '', '', '', Math.round(dev.coutM2 * 100) / 100],
      ['', 'Note', 'Estimation d’avant-projet — validation par un ingénieur structure requise.', '', '', '', ''],
    ],
  };

  return [projet, dalle, poutres, poteaux, semelles, horiz, quantites, devis];
}

function exporterXLSX() {
  const bytes = genererXLSX(construireFeuilles());
  telecharger(`resultats_${state.projet.reference || 'projet'}.xlsx`, bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  toast('Classeur Excel téléchargé — 8 feuilles (hypothèses → devis)');
}

function exporterCSVResultats() {
  const n = (v, digits = 2) => Number(v).toFixed(digits).replace('.', ',');
  const cell = (c) => (typeof c === 'number' ? n(c) : c);
  const sep = ';';
  const blocs = [];
  for (const f of construireFeuilles()) {
    blocs.push([`— ${f.nom} —`]);
    if (f.entetes) blocs.push(f.entetes);
    for (const l of f.lignes) blocs.push(l.map(cell));
    blocs.push([]);
  }
  const csv = '\uFEFF' + blocs.map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(sep)).join('\r\n');
  telecharger(`resultats_${state.projet.reference || 'projet'}.csv`, csv, 'text/csv;charset=utf-8');
  toast('Résultats CSV téléchargés — 8 sections détaillées');
}

/* --------------------------------------------------------------- événements */
function activerOnglet(tab) {
  $$('.step').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $$('.panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tab}`));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$$('.step').forEach((b) => b.addEventListener('click', () => activerOnglet(b.dataset.tab)));

/* ---------------------------------------------- bascule Eurocode ⇄ BAEL */
$('#norme-switch').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-norme]');
  if (!b) return;
  const norme = b.dataset.norme;
  if (norme === state.norme) return;
  state.norme = norme;
  // on rabat les matériaux sur les classes disponibles dans la norme cible
  state.materiaux.fck = valeurProche(state.materiaux.fck, CLASSES[norme].map((c) => c.fck));
  state.materiaux.fyk = valeurProche(state.materiaux.fyk, ACIERS[norme].map((a) => a.fyk));
  $$('#norme-switch button').forEach((x) => x.classList.toggle('active', x.dataset.norme === norme));
  renderStatique();
  recalculer();
  toast(`Norme ${norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2'} — matériaux adaptés : fck ${state.materiaux.fck} MPa, fyk ${state.materiaux.fyk} MPa`);
});

$$('#vue-switch button').forEach((b) => b.addEventListener('click', () => {
  vue = b.dataset.vue;
  $$('#vue-switch button').forEach((x) => x.classList.toggle('active', x === b));
  $('#plan-cadre').hidden = vue !== 'structure';
  $('#image-cadre').hidden = vue !== 'image';
  $('#cadre-3d').hidden = vue !== '3d';
  renderPlan();
  render3D();
}));

$('#select-niveau').addEventListener('change', (e) => { niveau = Number(e.target.value); renderPlan(); });
$('#chk-colorer').addEventListener('change', renderPlan);
$('#chk-pieces').addEventListener('change', renderPlan);
$('#chk-semelles').addEventListener('change', renderPlan);

// Saisie générique (chemins, prix, lots, grille)
function lireValeur(input) {
  if (input.type === 'checkbox') return input.checked;
  if (input.tagName === 'SELECT' && /^-?\d+(\.\d+)?$/.test(input.value)) return Number(input.value);
  if (input.type === 'number') {
    const v = parseFloat(input.value);
    if (!Number.isFinite(v)) return null;
    return v;
  }
  return input.value;
}
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.path) {
    let v = lireValeur(t);
    if (v === null) return;
    if (t.dataset.path === 'geometrie.niveaux') v = Math.max(1, Math.min(12, Math.round(v)));
    setPath(state, t.dataset.path, v);
    if (t.dataset.path === 'charges.exploitation') {
      state.charges.usage = 'custom'; // saisie manuelle : plus de preset actif
      majPresets();
    }
    if (t.dataset.path === 'geometrie.niveaux') {
      const sel = $('#select-niveau');
      sel.innerHTML = Array.from({ length: v }, (_, i) => `<option value="${i + 1}">${i === 0 ? 'RDC' : 'R+' + i} · niveau ${i + 1}</option>`).join('');
      if (niveau > v) { niveau = 1; sel.value = '1'; }
    }
    if (t.dataset.path.startsWith('projet.')) {
      if (t.dataset.path === 'projet.devise') {
        $('#th-pu').textContent = `P.U. (${v})`;
        renderLots();
      }
      renderEntete();
    }
    demanderMAJ();
    return;
  }
  if (t.dataset.price) {
    const v = parseFloat(t.value); if (Number.isFinite(v)) { state.prix[t.dataset.price] = v; demanderMAJ(); }
    return;
  }
  if (t.dataset.lotPu) {
    const v = parseFloat(t.value); const lot = state.lots.find((l) => l.id === t.dataset.lotPu);
    if (lot && Number.isFinite(v)) { lot.pu = v; demanderMAJ(); }
    return;
  }
  if (t.dataset.lotActif !== undefined) {
    const lot = state.lots.find((l) => l.id === t.dataset.lotActif);
    if (lot) { lot.actif = t.checked; $(`[data-lot="${lot.id}"]`).classList.toggle('off', !lot.actif); demanderMAJ(); }
    return;
  }
  if (t.dataset.traveeX !== undefined || t.dataset.porteeY !== undefined) {
    const estX = t.dataset.traveeX !== undefined;
    const i = Number(estX ? t.dataset.traveeX : t.dataset.porteeY);
    const v = parseFloat(t.value);
    if (Number.isFinite(v) && v >= 0.5) {
      (estX ? state.geometrie.traveesX : state.geometrie.porteesY)[i] = v;
      demanderMAJ();
    }
    return;
  }
  if (t.id === 'notes-devis') { state.projet.notes = t.value; sauvegarder(); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.type === 'checkbox' && t.dataset.path) { setPath(state, t.dataset.path, t.checked); demanderMAJ(); }
});

$('#grille-table').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-add],button[data-del]'); if (!b) return;
  const estX = b.dataset.add === 'travee-x' || b.dataset.del === 'travee-x';
  const cle = estX ? 'traveesX' : 'porteesY';
  const ajout = b.dataset.add !== undefined;
  const liste = state.geometrie[cle];
  if (ajout && liste.length < 12) liste.push(liste[liste.length - 1] || 3.6);
  if (!ajout && liste.length > 1) liste.pop();
  state.geometrie.axesX = state.geometrie.traveesX.map((_, i) => String(i + 1));
  state.geometrie.axesY = state.geometrie.porteesY.map((_, i) => String.fromCharCode(65 + i));
  renderGrille(); recalculer();
  toast(ajout ? 'Travée ajoutée' : 'Travée retirée');
});

/* ---------------------------------------------------- import de plans */
function afficherDiagnostics(diag, erreur = null) {
  const box = $('#diag-box');
  if (!box) return;
  if (!diag && !erreur) { box.hidden = true; box.innerHTML = ''; return; }
  const hyp = (diag?.hypothese || []).map((h) => `<li class="ok">✓ ${esc(h)}</li>`).join('');
  const calques = (diag?.calques || []).slice(0, 10)
    .map((c) => `<li><code>${esc(c.nom)}</code> <small>× ${c.n}</small></li>`).join('');
  box.hidden = false;
  box.innerHTML = `
    <div class="diag-titre">${erreur ? '⚠ Analyse incomplète' : '✓ Analyse du plan'}</div>
    <ul class="diag-liste">${hyp}${erreur ? `<li class="err">${esc(erreur)}</li>` : ''}</ul>
    <details><summary>Calques détectés (${(diag?.calques || []).length}) · ${diag?.entites ?? '?'} entités · unités : ${esc(diag?.unite || '?')} (${esc(diag?.sourceUnite || '')})</summary>
      <ul class="diag-calques">${calques}</ul></details>`;
}

/** Compresse une image (max 1600 px, JPEG) pour ne pas saturer la sauvegarde locale. */
function compresserImage(file, maxDim = 1600) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error('lecture du fichier impossible'));
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(lecteur.result);
      img.onload = () => {
        try {
          const s = Math.min(1, maxDim / Math.max(img.width, img.height));
          if (s === 1 && String(lecteur.result).length < 900000) { resolve(lecteur.result); return; }
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * s));
          c.height = Math.max(1, Math.round(img.height * s));
          const ctx = c.getContext('2d');
          if (!ctx) { resolve(lecteur.result); return; }
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch { resolve(lecteur.result); }
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(file);
  });
}

async function importerFichier(f) {
  const nom = f.name.toLowerCase();
  if (nom.endsWith('.dwg')) {
    toast('DWG non lisible directement : ouvrez-le dans AutoCAD / LibreCAD / BricsCAD et enregistrez-le en DXF (Fichier → Enregistrer sous → DXF), puis réimportez.', true);
    return;
  }
  if (nom.endsWith('.dxf')) {
    try {
      const plan = lireDXF(await f.text());
      if (!plan) throw new Error('Fichier non reconnu comme DXF (section ENTITIES absente).');
      sourceNom = f.name;
      if (plan.ok === false) {
        sourceResume = plan.message;
        afficherDiagnostics(plan.diagnostics, plan.message);
        $('#badge-plan').textContent = 'Analyse incomplète';
        $('#badge-plan').classList.remove('badge-ok');
        $('#badge-plan').classList.add('badge-warn');
        renderStatique(); renderEntete();
        toast(plan.message, true);
        return;
      }
      state.geometrie = { ...state.geometrie, ...plan.geometrie, source: `Plan DXF « ${f.name} »` };
      planMeta = plan.meta; sourceResume = plan.resume; niveau = 1;
      $('#badge-plan').textContent = 'Plan DXF importé';
      $('#badge-plan').classList.add('badge-ok');
      $('#badge-plan').classList.remove('badge-warn');
      afficherDiagnostics(plan.diagnostics);
      renderStatique(); recalculer();
      toast(`Plan importé : ${plan.resume}`);
    } catch (err) { toast(`Import impossible : ${err.message}`, true); }
    return;
  }
  if (/\.(png|jpe?g|webp)$/.test(nom)) {
    try {
      const dataUrl = await compresserImage(f);
      state.projet.imagePlan = dataUrl;
      sourceNom = f.name;
      sourceResume = `Image « ${f.name} » affichée comme référence — si ce n'est pas un DXF, saisissez la grille (travées / portées) dans le tableau ci-dessous.`;
      afficherDiagnostics(null);
      vue = 'image';
      $$('#vue-switch button').forEach((x) => x.classList.toggle('active', x.dataset.vue === 'image'));
      $('#plan-cadre').hidden = true; $('#image-cadre').hidden = false;
      renderStatique(); renderEntete(); sauvegarder();
      toast('Plan image affiché — géométrie à saisir manuellement si besoin');
    } catch (err) { toast(`Image illisible : ${err.message}`, true); }
    return;
  }
  toast('Format non pris en charge : utilisez un .dxf ou une image (.png / .jpg / .webp). Pour un .dwg, exportez-le d’abord en DXF.', true);
}

$('#input-plan').addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (f) importerFichier(f);
});

/* glisser-déposer */
const zoneDepot = $('#zone-depot');
if (zoneDepot) {
  ['dragenter', 'dragover'].forEach((ev) => zoneDepot.addEventListener(ev, (e) => {
    e.preventDefault(); zoneDepot.classList.add('survol');
  }));
  ['dragleave', 'drop'].forEach((ev) => zoneDepot.addEventListener(ev, (e) => {
    e.preventDefault(); zoneDepot.classList.remove('survol');
  }));
  zoneDepot.addEventListener('drop', (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f) importerFichier(f);
  });
}
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

/* ------------------------------------------------ note de calcul (PDF) */
/** Génère la note de calcul détaillée (HTML imprimable → PDF via le navigateur). */
function genererNote() {
  const d = state, r = resultats, g = r.geo, q = r.quantites, dev = r.devis;
  const R = resistances(d.materiaux, d.norme);
  const normeLong = d.norme === 'BAEL' ? 'BAEL 91' : 'Eurocode 2';
  const usageLabel = PRESETS.find((p) => p.k === d.charges.usage)?.l ?? 'Personnalisé';
  const dateFr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  const sec = (n, titre, corps) => `<section class="note-sec"><h2>${n}. ${titre}</h2>${corps}</section>`;
  const tr = (cells, nums = []) => `<tr>${cells.map((c, i) => `<td${nums.includes(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`;
  const tbl = (heads, rows, nums = []) => `<table class="note-table"><thead><tr>${heads.map((h, i) => `<th${nums.includes(i) ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const ol = (lignes) => `<ol class="note-calc">${lignes.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`;
  const verdictTxt = (v) => v === 'ok' ? '<span class="note-verdict ok">✓ OK</span>' : v === 'limite' ? '<span class="note-verdict warn">⚠ limite</span>' : '<span class="note-verdict warn">⚠ à renforcer</span>';

  // ---- 1. hypothèses ------------------------------------------------------
  const hGeo = tbl(['Paramètre', 'Valeur'], [
    tr(['Travées (sens X)', `${d.geometrie.traveesX.map((v) => f2(v)).join(' + ')} = <strong>${f2(g.longueur)} m</strong>`]),
    tr(['Portées (sens Y)', `${d.geometrie.porteesY.map((v) => f2(v)).join(' + ')} = <strong>${f2(g.largeur)} m</strong>`]),
    tr(['Niveaux × hauteur d’étage', `${d.geometrie.niveaux} × ${f2(d.geometrie.hauteurEtage)} m${d.geometrie.dalleToiture ? ' + dalle de toiture' : ''}`]),
    tr(['Surface / niveau — SHON', `${f1(g.surface)} m² — ${f1(g.surfaceTotale)} m²`]),
    tr(['Poteaux / poutres', `${g.nPoteaux} poteaux — ${g.nPoutresNiveau} travées par niveau`]),
    tr(['Source du plan', esc(sourceNom)]),
  ]);
  const hCharges = tbl(['Charge', 'Symbole', 'Valeur'], [
    tr(['Finitions / chape', 'G_fin', `${f2(d.charges.finitions)} kN/m²`]),
    tr(['Cloisons (équivalent)', 'G_cl', `${f2(d.charges.cloisons)} kN/m²`]),
    tr([`Exploitation (${usageLabel})`, 'Q', `${f2(d.charges.exploitation)} kN/m²`]),
    tr(['Circulation / coursive', 'Q_c', `${f2(d.charges.circulation)} kN/m²`]),
    tr(['Toiture — permanent / entretien', 'G_t / Q_t', `${f2(d.charges.toitureG)} / ${f2(d.charges.toitureQ)} kN/m²`]),
    tr(['Façade (périphérie)', 'g_f', `${f2(d.charges.facade)} kN/ml`]),
    tr(['Dalle courante — permanent / exploitation', 'G / Q', `${f2(r.dalle.G)} / ${f2(r.dalle.Q)} kN/m²`]),
    tr(['Dalle courante — ELU / ELS', 'qᵤ / qₛ', `${f2(r.dalle.qu)} / ${f2(r.dalle.qs)} kN/m²`]),
  ], [2]);
  const hComb = tbl(['Combinaison', 'Formule', 'Résultat', 'Usage'],
    combinaisons(d.charges, r.dalle).map((c) => tr([esc(c.nom), `<code>${esc(c.formule)}</code>`, `<strong>${f2(c.valeur)} kN/m²</strong>`, esc(c.usage)])), [2]);
  const hMat = tbl(['Paramètre', 'Valeur'], [
    tr(['Norme de calcul', `<strong>${normeLong}</strong>`]),
    tr(['Béton', `fck = ${d.materiaux.fck} MPa → fcd = ${arrondi(R.fcd, 2)} MPa ; fctm = ${arrondi(R.fctm, 2)} MPa ; λ = ${R.lambda}, η = ${arrondi(R.eta, 2)}`]),
    tr(['Acier d’armature', `fyk = ${d.materiaux.fyk} MPa → fyd = ${arrondi(R.fyd, 1)} MPa`]),
    tr(['Enrobage / densité béton', `${d.materiaux.enrobage} mm — ${d.materiaux.densiteBeton} kN/m³`]),
    tr(['Sol (portance / assise / propreté)', `${d.sol.portance} kPa — ${f2(d.sol.profondeur)} m — ${Math.round(d.sol.proprete * 100)} cm`]),
    tr(['Vent & séisme', `v_b = ${d.horizontal.vb} m/s (EC1) — a_g = ${f1(d.horizontal.ag)} m/s², sol EC8 ${d.horizontal.sol} (EC8)`]),
  ]);

  // ---- 2. dalle -----------------------------------------------------------
  const hDalle = tbl(['Élément', 'Valeur'], [
    tr(['Épaisseur — longueur de calcul', `<strong>${Math.round(r.dalle.h * 100)} cm</strong> — Lx = ${f2(r.dalle.Lx)} m (h min Lx/30 = ${f2(r.dalle.hFlexion)} m)`]),
    tr(['Ferraillage', `${esc(r.dalle.treillis.texte)} — Aₛ = ${nf(r.dalle.as, 0)} mm²/ml (min ${nf(r.dalle.asMin, 0)}) — ${f1(r.dalle.kgM2)} kg/m²`]),
  ]);

  // ---- 3. poutres ---------------------------------------------------------
  const hPoutres = r.poutres.map((p) => `<h3>File ${esc(p.direction)} · portée ${f2(p.portee)} m · ${p.nombre} éléments / niveau · ${esc(p.texteSection)}</h3>` +
    tbl(['q (kN/ml)', 'M (kNm)', 'V (kN)', 'Section', 'Armature', 'Cadres', 'V/V_Rd,s', 'Flèche δ / L/250'],
      [tr([f2(p.q), f1(p.M), f1(p.V), `<strong>${esc(p.texteSection)}</strong>`, `${esc(p.section.barres.texte)} (${nf(p.section.as, 0)} mm²)`,
        esc(p.section.cadre.texte), `${nf(p.section.utilisation * 100, 0)} %`, `${f1(p.fleche)} / ${f1(p.flecheLimite)} mm`],
      [0, 1, 2, 7])], [0, 1, 2, 7]) + ol(p.methode)).join('');
  const hPoutresIpe = `<p class="note-small"><strong>Alternative acier — profilés IPE (EN 10034, S355, f<sub>y</sub> = 355 MPa, E = 210 GPa ; flexion classe 1, W<sub>pl</sub> ≈ 1,13 W<sub>el</sub> ; cisaillement de l'âme ; flèche ELS ≤ L/250) :</strong> ` +
    r.poutres.map((p) => `File ${esc(p.direction)} ${f2(p.portee)} m → ${p.ipe ? `<strong>${esc(p.ipe.section)}</strong> (${nf(p.ipe.tauxM * 100, 0)} % flexion, ${nf(p.ipe.tauxV * 100, 0)} % cisaillement, flèche ${f1(p.ipe.fleche)} / ${f1(p.ipe.flecheLim)} mm)` : '✗ hors catalogue (&gt; IPE 600)'}`).join(' · ') + '.</p>';

  // ---- 4. poteaux ---------------------------------------------------------
  const hPoteaux = r.poteaux.map((p) => `<h3>${esc(p.type)} · ${p.nombre} poteaux (${esc(p.sectionTexte)}) — repères ${esc(p.positions.slice(0, 8).join(', '))}${p.positions.length > 8 ? '…' : ''}</h3>` +
    tbl(['N_Ed (kN)', 'Réaction ELS (kN)', 'N_Rd (kN)', 'Taux', 'Armature', 'Cadres'],
      [tr([nf(p.nEd, 0), nf(p.nS, 0), nf(p.nRd, 0), `${nf(p.utilisation * 100, 0)} %`, `${esc(p.barres.texte)} (${nf(p.asFourni, 0)} mm²)`, esc(p.cadres)], [0, 1, 2, 3])],
      [0, 1, 2, 3]) + ol(p.methode)).join('');

  // ---- 5. semelles --------------------------------------------------------
  const hSemelles = r.semelles.map((s) => `<h3>Semelles ${esc(s.type)} · ${s.nombre} unités — ${esc(s.sectionTexte)}</h3>` +
    tbl(['N_ser (kN)', 'A req. (m²)', 'σ sol (kPa)', 'Ferraillage', 'Contrôle'],
      [tr([nf(s.nSer, 0), f2(s.aireReq), `${f1(s.contrainte)} / ${d.sol.portance}`, esc(s.treillis.texte),
        s.risqueChevauchement ? '⚠ chevauchement → radier à étudier' : '✓ espacement OK'], [0, 1, 2])], [0, 1, 2]) + ol(s.methode)).join('');

  // ---- 6. charges horizontales -------------------------------------------
  const hHoriz = `<h3>🌬 Vent — EC1 (méthode simplifiée)</h3>` +
    tbl(['Entrée / résultat', 'Valeur'], [
      tr(['v_b — c_e — q_p', `${r.horizontal.vent.vb} m/s — ${f2(r.horizontal.vent.ce)} — <strong>${f1(r.horizontal.vent.qp)} kN/m²</strong>`]),
      tr(['H_v — M_v — taux du poids', `<strong>${nf(r.horizontal.vent.hv, 0)} kN</strong> — ${nf(r.horizontal.vent.mv, 0)} kNm — ${f1(r.horizontal.vent.ratio * 100)} % ${verdictTxt(r.horizontal.vent.verdict)}`]),
    ], [1]) + ol(r.horizontal.vent.methode) +
    `<h3>🌋 Séisme — EC8 (statique équivalent)</h3>` +
    tbl(['Entrée / résultat', 'Valeur'], [
      tr(['a_g — sol — T₁', `${f1(r.horizontal.seisme.ag)} m/s² — ${esc(r.horizontal.seisme.sol)} (S = ${f1(r.horizontal.seisme.S)}) — T₁ = ${f2(r.horizontal.seisme.t1)} s`]),
      tr(['S_e — S_d — V_Ed — taux', `${f2(r.horizontal.seisme.se)} — ${f2(r.horizontal.seisme.sd)} m/s² — <strong>${nf(r.horizontal.seisme.ved, 0)} kN</strong> — ${f1(r.horizontal.seisme.ratio * 100)} % ${verdictTxt(r.horizontal.seisme.verdict)}`]),
    ], [1]) + ol(r.horizontal.seisme.methode) +
    `<p class="note-small">Poids permanent de référence W = ${nf(r.horizontal.poids, 0)} kN (G · SHON + façades).</p>`;

  // ---- 7. quantités -------------------------------------------------------
  const hQuant = tbl(['Poste', 'Dalles', 'Poutres', 'Poteaux', 'Semelles', 'Total'], [
    tr(['Béton (m³)', f1(q.betonDalles), f1(q.betonPoutres), f1(q.betonPoteaux), f1(q.betonSemelles), `<strong>${f1(q.betonTotal)}</strong>`], [1, 2, 3, 4, 5]),
    tr(['Acier (kg)', nf(q.acierDalles, 0), nf(q.acierPoutres, 0), nf(q.acierPoteaux, 0), nf(q.acierSemelles, 0), `<strong>${nf(q.acierTotal, 0)}</strong>`], [1, 2, 3, 4, 5]),
    tr(['Coffrage (m²)', f1(q.coffrageDalles), f1(q.coffragePoutres), f1(q.coffragePoteaux), f1(q.coffrageSemelles), `<strong>${f1(q.coffrageTotal)}</strong>`], [1, 2, 3, 4, 5]),
    tr(['Terrassement (m³)', '—', '—', '—', f1(q.terrassement), `<strong>${f1(q.terrassement)}</strong>`], [1, 2, 3, 4, 5]),
    tr(['Ratios', `${f2(q.betonParM2)} m³/m² SHON`, `${f2(q.acierParM2)} kg/m²`, '—', '—', `Béton ${f1(q.betonTotal)} m³ · acier ${f1(q.acierTotal / 1000)} t`], []),
  ]);

  // ---- 8. devis -----------------------------------------------------------
  const lignesDevis = dev.lignes.map((l) => tr([
    `<strong>${esc(l.poste)}</strong><br><small>${esc(l.detail)}</small>`,
    `${f1(l.quantite)} ${l.unite}`, moneyPu(l.pu), `<strong>${money(l.total)}</strong>`], [1, 2, 3]));
  const lotsDevis = dev.complementaires.map((l) => tr([
    esc(l.poste), `${f1(l.quantite)} ${l.unite}`, moneyPu(l.pu), `<strong>${money(l.total)}</strong>`], [1, 2, 3]));
  const hDevis = tbl(['Poste', 'Quantité', 'P.U.', 'Total'], lignesDevis.concat(lotsDevis), [1, 2, 3]) +
    tbl([], [
      tr(['Sous-total gros œuvre + lots', '', '', `<strong>${money(dev.sousTotal)}</strong>`], [3]),
      tr([`Aléas & imprévus (${d.options.aleas} %)`, '', '', money(dev.aleas)], [3]),
      tr([`Honoraires / études (${d.options.honoraires} %)`, '', '', money(dev.honoraires)], [3]),
      tr([`TVA / taxes (${d.options.tva} %)`, '', '', money(dev.tva)], [3]),
      tr(['<strong>TOTAL GÉNÉRAL HT</strong>', '', '', `<strong>${money(dev.total)}</strong>`], [3]),
      tr(['Coût / m² SHON', '', '', money(dev.coutM2)], [3]),
    ], [3]);

  // ---- 9. observations ----------------------------------------------------
  const hObs = `<ul class="note-calc">${r.alertes.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
    <p class="note-small">Note d’avant-projet établie selon une <strong>méthode simplifiée</strong> (Eurocodes 0/1/2 ou BAEL 91) :
    répartitions de charges approximatives, poutres isostatiques équivalentes, vent et séisme en statique équivalent.
    Toute construction doit faire l’objet d’une <strong>étude d’exécution validée par un ingénieur structure</strong>
    (bureau d’études), des relevés de terrain et une étude géotechnique.</p>`;

  return `<h1>Note de calcul — ${esc(d.projet.nom)}</h1>
    <div class="note-meta">Réf. ${esc(d.projet.reference || '—')}${d.projet.lieu ? ` · ${esc(d.projet.lieu)}` : ''} · ${dateFr} · <strong>${normeLong}</strong> · plan : ${esc(sourceNom)}<br>
    Dimensionnement béton armé, fondations & devis — généré par <strong>Structo v${VERSION}</strong></div>
    ${sec(1, 'Hypothèses de calcul', hGeo + hCharges + hComb + hMat)}
    ${sec(2, 'Dalle pleine', hDalle + ol(r.dalle.methode))}
    ${sec(3, 'Poutres — par famille de portée', hPoutres + hPoutresIpe)}
    ${sec(4, 'Poteaux — descente de charges', hPoteaux)}
    ${sec(5, 'Fondations — semelles isolées', hSemelles)}
    ${sec(6, 'Charges horizontales — vent & séisme', hHoriz)}
    ${sec(7, 'Quantités', hQuant)}
    ${sec(8, 'Devis estimatif', hDevis)}
    ${sec(9, 'Observations & validations', hObs)}
    <div class="note-sign"><div>Établi par (nom, fonction)</div><div>Vérifié par</div><div>Visa ingénieur structure</div></div>`;
}

function fermerNote() {
  $('#note-overlay').hidden = true;
  document.body.classList.remove('note-open');
}

$('#btn-note').addEventListener('click', () => {
  $('#note-contenu').innerHTML = genererNote();
  appliquer($('#note-contenu'));
  $('#note-overlay').hidden = false;
  document.body.classList.add('note-open');
  $('#note-overlay').scrollTop = 0;
});
$('#btn-langue').addEventListener('click', basculerLangue);
onLangage(() => {
  if (!$('#note-overlay').hidden) { $('#note-contenu').innerHTML = genererNote(); appliquer($('#note-contenu')); }
  recalculer();
});
$('#btn-note-close').addEventListener('click', fermerNote);
$('#btn-note-print').addEventListener('click', () => window.print());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#note-overlay').hidden) fermerNote(); });

$('#btn-export-json').addEventListener('click', exporterJSON);
$('#btn-json2').addEventListener('click', exporterJSON);
$('#btn-csv').addEventListener('click', exporterCSV);
$('#btn-csv2').addEventListener('click', exporterCSV);
$('#btn-csv-res').addEventListener('click', exporterCSVResultats);
$('#btn-xlsx').addEventListener('click', exporterXLSX);
$('#btn-xlsx3').addEventListener('click', exporterXLSX);
['#btn-print', '#btn-print2', '#btn-print3'].forEach((s) => $(s).addEventListener('click', () => window.print()));
$('#btn-import-json').addEventListener('click', () => $('#input-json').click());
$('#input-json').addEventListener('change', async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    const donnees = obj.donnees || obj;
    if (!donnees.geometrie || !donnees.prix) throw new Error('fichier de projet Structo invalide');
    state = fusion(DEFAULTS, donnees);
    planMeta = obj.planMeta ?? planMeta;
    sourceNom = obj.sourceNom ?? sourceNom; sourceResume = obj.sourceResume ?? '';
    renderStatique(); recalculer();
    toast('Projet importé');
  } catch (err) { toast(`Import impossible : ${err.message}`, true); }
  e.target.value = '';
});
$('#btn-demo').addEventListener('click', async () => {
  await chargerDemo(true);
  renderStatique(); recalculer();
  toast('Plan de démonstration rechargé (Salamaua Guest House)');
});

/** Étât vierge réaliste : aucune donnée démo. Prix, norme et matériaux conservés. */
function partirVierge() {
  state.geometrie = {
    ...structuredClone(DEFAULTS.geometrie),
    traveesX: [4, 4], porteesY: [4, 4], axesX: ['1', '2', '3'], axesY: ['A', 'B', 'C'],
    source: 'Saisie manuelle', surfaceNiveauDXF: null,
  };
  state.projet = { ...structuredClone(DEFAULTS.projet), nom: 'Nouveau projet', reference: '', lieu: '' };
  // preset d'usage neutre (pas le preset hôtel de la démo)
  state.charges = { ...structuredClone(DEFAULTS.charges), usage: 'habitation', exploitation: 1.5, circulation: 1.5 };
  planMeta = null;
  sourceNom = 'Aucun plan importé';
  sourceResume = 'Déposez votre plan (.dxf) ou une image ci-dessous — axes, travées et poteaux sont lus automatiquement. À défaut, saisissez la grille à la main.';
  niveau = 1;
  afficherDiagnostics(null);
  const b = $('#badge-plan');
  b.textContent = 'Aucun plan importé';
  b.classList.remove('badge-ok', 'badge-warn');
}

$('#btn-vierge').addEventListener('click', () => {
  if (!confirm('Partir sur un nouveau projet vierge ? Géométrie, nom et usage remis à zéro — vos prix et norme sont conservés.')) return;
  partirVierge();
  renderStatique(); recalculer();
  toast('Nouveau projet vierge — saisissez votre grille');
});

$('#btn-reset').addEventListener('click', () => {
  if (!confirm('Tout réinitialiser ? Le projet sauvegardé sera effacé et on repart d\'un projet vierge (prix et norme par défaut).')) return;
  localStorage.removeItem(CLE);
  sauvegarde = null;
  state = structuredClone(DEFAULTS);
  partirVierge();
  renderStatique(); recalculer(); sauvegarder();
  toast('Projet réinitialisé — déposez votre plan ou chargez l\'exemple');
});

/* ------------------------------------------------------------ initialisation */
async function chargerDemo(forcer = false) {
  try {
    const rep = await fetch('assets/plan_salamaua.dxf');
    if (!rep.ok) throw new Error('fichier introuvable');
    const plan = lireDXF(await rep.text());
    if (!plan || plan.ok === false) throw new Error('analyse DXF impossible');
    planMeta = plan.meta;
    sourceNom = 'Salamaua_Guest_House_500m2_Archicad27.dxf';
    sourceResume = plan.resume;
    afficherDiagnostics(plan.diagnostics);
    // Session neuve ou rechargement volontaire : on applique la géométrie lue dans le plan
    if (forcer || !sauvegarde) {
      state.geometrie = { ...state.geometrie, ...plan.geometrie, source: `Plan DXF « ${sourceNom} »` };
      if (forcer) {
        state.projet = structuredClone(DEFAULTS.projet);
        niveau = 1;
      }
    }
    $('#badge-plan').textContent = 'Plan DXF chargé';
    $('#badge-plan').classList.add('badge-ok');
    $('#badge-plan').classList.remove('badge-warn');
  } catch (e) {
    console.warn('Plan de démonstration indisponible :', e);
    sourceResume = 'Plan DXF non chargé — grille de démonstration saisie manuellement.';
    $('#badge-plan').textContent = 'Grille manuelle';
    $('#badge-plan').classList.remove('badge-ok');
  }
}

if (sauvegarde) {
  const b = $('#badge-plan');
  b.textContent = 'Projet restauré';
  b.classList.add('badge-ok');
  b.classList.remove('badge-warn');
} else {
  partirVierge(); // démarrage réaliste : aucun plan importé, aucune démo automatique
}
renderStatique();
recalculer();
