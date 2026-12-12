/* ============================================================================
   STRUCTO — i18n français ⇄ anglais
   ----------------------------------------------------------------------------
   Stratégie : le code source reste en français (source unique). La traduction
   est appliquée après coup sur le DOM (nœuds de texte + attributs title,
   placeholder, alt, aria-label) via le dictionnaire EN et les motifs (chaînes
   composées contenant des nombres). Les chaînes « exemptées » (nombres,
   unités, ponctuation, sigles) restent telles quelles : la mise en forme des
   nombres suit la langue via Intl (nf dans app.js).
   Zéro dépendance. */
import { EN, MOTIFS } from './i18n-dict.js';

const CLE = 'structo.langue';
let langue = 'fr';
const ecoutes = [];

/* ------------------------------------------------------------- exemption */
/** Jetons « internationaux » (symboles, unités, sigles, codes, termes
 *  identiques en FR et EN). Une chaîne n'est exemptée que si TOUS ses
 *  jetons le sont : tout mot français non répertorié impose une
 *  traduction → échec sûr du test de couverture (jamais de trou silencieux). */
const TECH = new Set([
  'kN', 'kg', 'mm', 'cm', 'ml', 'kPa', 'MPa', 'GPa', 'USD', 'EUR', 'GBP',
  'Eurocode', 'BAEL', 'Structo', 'IPE', 'EN', 'EC', 'OK', 'min', 'max',
  'DXF', 'DWG', 'PDF', 'JSON', 'CSV', 'XLSX', 'NSIS', 'dxf', 'dwg', 'png',
  'jpg', 'json', 'csv', 'xlsx', 'pdf', 'LK', 'LKT', 'SGH', 'TECH',
  'Salamaua', 'Guest', 'House', 'Archicad', 'Rift', 'Kivu', 'Goma',
  'Section', 'section', 'sections', 'Total', 'total', 'totals', 'Type',
  'type', 'Plan', 'plan', 'plans',
  'Structure', 'structure', 'Taxes', 'taxes', 'Ratios', 'ratios', 'tonnes',
  'Lots', 'lots', 'Visa', 'visa', 'Format', 'format', 'Diagnostic',
  'diagnostic', 'Alias', 'alias', 'Axes', 'axes', 'Moment', 'moment',
  'Taxe', 'taxe', 'Zone', 'zone', 'Lx', 'req', 'adm', 'cot', 'cc',
  'fcd', 'fyd', 'fck', 'fyk', 'fctm', 'Ecm', 'eff', 'Ed', 'Rd', 'ser',
  'fin', 'cl', 'INSUNITS', 'kNm', 'qL', 'SLS', 'HA', 'el', 'pl', 'm0',
  'Action', 'Source', 'Verdict', 'STRUCTO', 'quasi-permanent',
  'CDF', 'PGK', 'XAF', 'UGX', 'RWF', 'KES', 'TZS', 'ZAR', 'FCFA',
  'COLS', 'DOOR', 'FURN', 'GLAZ', 'GRID', 'SANITARY', 'STAIR', 'TEXT', 'WALL', 'EXT', 'INT',
  'Excel', 'Ac', 'Parking', 'classes', 'quasi', 'permanent',
]);
const TECH_RE = [/^EC\d+$/, /^B\d+$/, /^C\d+$/, /^HA\d*$/, /^G-?\d+$/, /^LKT/,
  /^IPE\d*$/, /^EN\d+$/, /^S\d+$/, /^Ø\d+$/, /^A-[A-Z]+(?:-[A-Z]+)*$/,
  /^Section\d+$/, /^Archicad\d+$/, /^m\d+$/, /^v\d+(?:\.\d+)*$/, /^M\d$/];
const LETTRE = 'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00FF';
const jetons = (s) => s.match(new RegExp(`[${LETTRE}][${LETTRE}0-9]*|\\d+`, 'g')) || [];

/** Chaînes sans aucun contenu français : formules, nombres, unités, codes. */
export function exemptee(s) {
  const t = String(s).trim();
  if (!t) return true;
  if (/^[\d\s.,%×x+−–—–:·()\[\]\/²³°º…|→✓✗⚠⚙Ø=≈<>≤≥~«»'"’]+$/.test(t)) return true;
  const mots = jetons(t);
  if (!mots.length) return true;
  return mots.every((w) => /^\d+$/.test(w) || w.length === 1 || TECH.has(w) || TECH_RE.some((r) => r.test(w)));
}

/* -------------------------------------------------------------- traduction */
/** Traduit s vers l'anglais si langue === 'en' (pur, sans effet de bord). */
export function traduire(s, lg = langue) {
  if (lg !== 'en') return s;
  const src = String(s ?? '');
  const coeur = src.trim();
  if (!coeur) return src;
  if (exemptee(coeur)) return src;
  const debut = src.slice(0, src.length - src.trimStart().length);
  const fin = src.slice(src.trimEnd().length);
  const plat = coeur.replace(/\s+/g, ' '); // nodes multi-lignes (indentation HTML)
  if (EN[coeur] !== undefined) return debut + EN[coeur] + fin;
  if (EN[plat] !== undefined) return debut + EN[plat] + fin;
  for (const [re, rep] of MOTIFS) {
    if (re.test(plat)) return debut + plat.replace(re, rep) + fin;
  }
  return src;
}

export function langueActuelle() { return langue; }

/* --------------------------------------------------------------- DOM walk */
function majTexte(n) {
  const st = n.__i18n || (n.__i18n = {});
  if (langue === 'en') {
    if (st.en !== undefined && n.data === st.en) return; // déjà anglais
    st.src = n.data;                                     // contenu neuf (FR)
    st.en = traduire(st.src);
    if (n.data !== st.en) n.data = st.en;
  } else if (st.src !== undefined && n.data !== st.src) {
    n.data = st.src;                                     // restauration FR
  }
}

function majAttribut(el, attr) {
  const st = (el.__i18nA || (el.__i18nA = {}))[attr] || ((el.__i18nA ||= {})[attr] = {});
  const cur = el.getAttribute(attr);
  if (cur == null) return;
  if (langue === 'en') {
    if (st.en !== undefined && cur === st.en) return;
    st.src = cur;
    st.en = traduire(st.src);
    if (cur !== st.en) el.setAttribute(attr, st.en);
  } else if (st.src !== undefined && cur !== st.src) {
    el.setAttribute(attr, st.src);
  }
}

/** Applique la langue courante à tout le DOM (idempotent). */
export function appliquer(racine = document) {
  const corps = racine.body ?? racine;
  const walker = document.createTreeWalker(corps, 4 /* NodeFilter.SHOW_TEXT */);
  let n;
  while ((n = walker.nextNode())) {
    const p = n.parentElement;
    if (!p) continue;
    const tag = p.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TITLE') continue;
    if (p.closest && p.closest('#btn-langue')) continue;
    majTexte(n);
  }
  for (const el of (racine.querySelectorAll ? racine.querySelectorAll('[title],[placeholder],[alt],[aria-label]') : [])) {
    if (el.closest && el.closest('#btn-langue')) continue;
    for (const a of ['title', 'placeholder', 'alt', 'aria-label']) majAttribut(el, a);
  }
  // titre du document
  if (typeof document !== 'undefined' && document.title) {
    const st = (document.__i18nT ||= {});
    if (langue === 'en') {
      if (!(st.en !== undefined && document.title === st.en)) {
        st.src = document.title;
        st.en = traduire(st.src);
        document.title = st.en;
      }
    } else if (st.src !== undefined && document.title !== st.src) {
      document.title = st.src;
    }
  }
}

/* ---------------------------------------------------------- bouton langue */
function majBouton() {
  const b = document.getElementById('btn-langue');
  if (!b) return;
  if (langue === 'fr') {
    b.textContent = '🇬🇧 EN';
    b.title = 'Switch the interface to English';
    b.setAttribute('aria-label', 'Switch the interface to English');
  } else {
    b.textContent = '🇫🇷 FR';
    b.title = 'Passer l’interface en français';
    b.setAttribute('aria-label', 'Passer l’interface en français');
  }
}

/* ------------------------------------------------------------- cycle de vie */
export function onLangage(cb) { ecoutes.push(cb); }

export function setLangue(l) {
  if (l !== 'fr' && l !== 'en' || l === langue) { if (l === langue) majBouton(); return; }
  langue = l;
  try { localStorage.setItem(CLE, l); } catch { /* stockage indisponible */ }
  majBouton();
  for (const cb of ecoutes) { try { cb(l); } catch (e) { console.error(e); } }
  appliquer();
}

export function basculerLangue() { setLangue(langue === 'fr' ? 'en' : 'fr'); }

/** À appeler au démarrage (avant le premier rendu) : lit la préférence. */
export function initI18n() {
  try {
    const s = localStorage.getItem(CLE);
    if (s === 'en' || s === 'fr') langue = s;
  } catch { /* stockage indisponible */ }
  majBouton();
}
