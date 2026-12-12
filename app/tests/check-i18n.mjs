/* Vérifie la couverture i18n : toute chaîne FR affichée doit être traduite
   (ou exemptée). États testés : démo + note ouverte + géométrie perturbée.
   Usage : node tests/check-i18n.mjs  → 0 = couverture complète */
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { traduire, exemptee } from '../js/i18n.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost:4173/', pretendToBeVisual: true });
const { window } = dom;

global.window = window;
global.document = window.document;
global.localStorage = window.localStorage;
global.Blob = window.Blob;
global.FileReader = window.FileReader;
global.requestAnimationFrame = (cb) => setTimeout(cb, 0);
window.print = () => {};
window.scrollTo = () => {};
global.confirm = () => true;
global.fetch = async (url) => ({ ok: true, text: async () => readFileSync(join(ROOT, String(url)), 'utf8') });

await import(`../js/app.js?t=${Date.now()}`);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
await attendre(300);

const $ = (s) => window.document.querySelector(s);

function collecter(vus) {
  const walker = window.document.createTreeWalker(window.document.body, 4);
  let n;
  while ((n = walker.nextNode())) {
    const p = n.parentElement;
    if (!p) continue;
    if (['SCRIPT', 'STYLE', 'TITLE'].includes(p.tagName)) continue;
    if (p.closest('#btn-langue')) continue;
    const txt = n.textContent.replace(/\s+/g, ' ').trim();
    if (txt) vus.add(txt);
    if (n.data && n.data.trim() && !exemptee(n.data.trim()) && traduire(n.data, 'en') === n.data) {
      vus.add('\u241FRAW:' + n.data); // échec sur le contenu brut (espaces)
    }
  }
  for (const el of window.document.querySelectorAll('[title],[placeholder],[alt],[aria-label]')) {
    if (el.closest('#btn-langue')) continue;
    for (const a of ['title', 'placeholder', 'alt', 'aria-label']) {
      const v = el.getAttribute(a);
      if (v && v.trim()) vus.add(v.trim());
    }
  }
}

const vus = new Set();
// état 1 : démo
collecter(vus);
// état 2 : note de calcul ouverte
$('#btn-note').click();
await attendre(50);
collecter(vus);
$('#btn-note-close').click();
// état 3 : géométrie perturbée (3 niveaux, autre portée)
const niveaux = $('#niveau-nb') || $('input[data-cible="geometrie.niveaux"]') || [...window.document.querySelectorAll('input')].find((i) => /niveau/i.test(i.getAttribute('aria-label') || i.id || ''));
if (niveaux) {
  niveaux.value = '3';
  niveaux.dispatchEvent(new window.Event('input', { bubbles: true }));
  await attendre(120);
  collecter(vus);
}

const nonTraduites = [];
for (const s of vus) {
  if (exemptee(s)) continue;
  const t = traduire(s, 'en');
  if (t === s) { nonTraduites.push(s); continue; }
  // fuite de placeholder : $1 non remplacé (motif sans groupe) ou sortie vide
  if (/\$\d/.test(t) || !t.trim()) nonTraduites.push('FUITE ' + JSON.stringify(t));
}
nonTraduites.sort((a, b) => a.localeCompare(b, 'fr'));
for (const s of nonTraduites) console.log('✗ ' + JSON.stringify(s));
console.error(`TOTAL ${vus.size} · non traduites ${nonTraduites.length}`);
process.exit(nonTraduites.length ? 1 : 0);
