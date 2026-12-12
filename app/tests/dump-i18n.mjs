/* Inventaire des chaînes FR affichées (text nodes + attributs) pour construire
   le dictionnaire i18n. Usage : node tests/dump-i18n.mjs */
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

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
global.fetch = async (url) => {
  const f = join(ROOT, String(url));
  return { ok: true, text: async () => readFileSync(f, 'utf8') };
};

await import(`../js/app.js?t=${Date.now()}`);
await new Promise((r) => setTimeout(r, 300));

const $ = (s) => window.document.querySelector(s);
// ouvre la note de calcul pour couvrir son contenu aussi
$('#btn-note').click();
await new Promise((r) => setTimeout(r, 50));

const vus = new Set();
const walker = window.document.createTreeWalker(window.document.body, 4 /* SHOW_TEXT */);
let n;
while ((n = walker.nextNode())) {
  const parent = n.parentElement;
  if (!parent) continue;
  if (['SCRIPT', 'STYLE', 'TITLE'].includes(parent.tagName)) continue;
  if (parent.closest('#btn-langue')) continue;
  const txt = n.textContent.replace(/\s+/g, ' ').trim();
  if (txt) vus.add(txt);
}
for (const el of window.document.querySelectorAll('[title],[placeholder],[alt],[aria-label]')) {
  if (el.closest('#btn-langue')) continue;
  for (const a of ['title', 'placeholder', 'alt', 'aria-label']) {
    const v = el.getAttribute(a);
    if (v && v.trim()) vus.add(`⟦${a}⟧ ${v.trim()}`);
  }
}
const liste = [...vus].sort((a, b) => a.localeCompare(b, 'fr'));
for (const s of liste) console.log(JSON.stringify(s));
console.error(`TOTAL: ${liste.length}`);
