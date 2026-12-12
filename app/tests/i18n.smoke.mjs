/* Smoke i18n : bouton 🇬🇧 — bascule EN et retour FR */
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
global.fetch = async (url) => ({ ok: true, text: async () => readFileSync(join(ROOT, String(url)), 'utf8') });

await import(`../js/app.js?t=${Date.now()}`);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
await attendre(300);

const $ = (s) => window.document.querySelector(s);
const corps = () => window.document.body.textContent;
let echecs = 0;
const verif = (ok, lib) => {
  if (!ok) { echecs++; console.log('✗ ' + lib); } else console.log('✓ ' + lib);
};

/* ---- 1. état initial FR ---- */
verif(corps().includes('Nombre de niveaux'), 'FR : Nombre de niveaux');
verif(corps().includes('Dalle pleine en toiture'), 'FR : Dalle pleine en toiture');
verif(corps().includes('Dalle pleine'), 'FR : Dalle pleine');
verif($('#btn-langue').textContent.includes('EN'), 'bouton affiche EN');

/* ---- 2. bascule EN ---- */
$('#btn-langue').click();
await attendre(120);
verif(corps().includes('Number of levels'), 'EN : Number of levels');
verif(corps().includes('Solid slab'), 'EN : Solid slab');
verif(corps().includes('Calculation note'), 'EN : Calculation note');
verif(corps().includes('Wind'), 'EN : Wind (panneau vent)');
verif(corps().includes('Earthquake'), 'EN : Earthquake');
verif(!corps().includes('Nombre de niveaux'), 'EN : plus de « Nombre de niveaux »');
verif(!corps().includes('Dalle pleine'), 'EN : plus de « Dalle pleine »');
verif(!corps().includes('en toiture'), 'EN : plus de « en toiture »');
verif(!corps().includes('Portée'), 'EN : plus de « Portée »');
verif($('#btn-langue').textContent.includes('FR'), 'bouton affiche FR');
/* les chiffres survivent à la bascule */
const chiffres = corps().match(/\d+,\d+/g) || [];
verif(chiffres.length > 5, `EN : nombres présents (${chiffres.length} décimaux)`);

/* ---- 3. note de calcul en EN ---- */
$('#btn-note').click();
await attendre(60);
const note = $('#note-contenu').textContent;
verif(note.includes('Calculation note') || note.includes('calculation note'), 'EN : note traduite');
verif(!note.includes('Hypothèses') || note.includes('Assumptions'), 'EN : hypothèses traduites');
$('#btn-note-close').click();

/* ---- 4. retour FR ---- */
$('#btn-langue').click();
await attendre(120);
verif(corps().includes('Nombre de niveaux'), 'retour FR : Nombre de niveaux');
verif(corps().includes('Dalle pleine en toiture'), 'retour FR : Dalle pleine en toiture');
verif(corps().includes('Dalle pleine'), 'retour FR : Dalle pleine');
verif(!corps().includes('Geometry'), 'retour FR : plus de Geometry');
verif($('#btn-langue').textContent.includes('EN'), 'bouton EN de retour');

/* ---- 5. persistance localStorage ---- */
verif(window.localStorage.getItem('structo.langue') === 'fr', 'localStorage : fr restauré');

console.log(echecs ? `${echecs} ÉCHEC(S)` : 'SMOKE I18N OK');
process.exit(echecs ? 1 : 0);
