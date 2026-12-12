/* Génère le squelette de i18n-dict.js à partir d'un dump de chaînes FR
   (tests/dump-i18n.mjs). Les chaînes exemptées sont ignorées ; celles
   contenant des chiffres deviennent des MOTIFS (captures regénérées),
   les autres des entrées EN exactes. Les valeurs restent en français
   (non traduites) tant que la couverture n'est pas complète.
   Usage : node tests/dump-i18n.mjs > /tmp/dump.txt && node tests/gen-dict.mjs /tmp/dump.txt */
import { readFileSync, writeFileSync } from 'node:fs';
import { exemptee } from '../js/i18n.js';

const fichier = process.argv[2] || '/tmp/i18n-strings.txt';
const sorties = readFileSync(fichier, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const RUN = /\d+(?:[.,\s  ]*\d+)*/y;

/** Construit une regex ancrée : chaque run de chiffres → capture générique. */
function versMotif(s) {
  let re = '';
  let n = 0;
  let i = 0;
  while (i < s.length) {
    RUN.lastIndex = i;
    const m = RUN.exec(s);
    if (m && m.index === i && m[0].length) {
      n++;
      re += '(\\d+(?:[.,\\s  ]*\\d+)*)';
      i += m[0].length;
    } else {
      re += escapeRe(s[i]);
      i++;
    }
  }
  return { re: `^${re}$`, n };
}

/** Remplacement par défaut : chiffres regénérés via $1..$n, mots FR inchangés. */
function remplacementDefaut(s) {
  let out = '';
  let n = 0;
  let i = 0;
  while (i < s.length) {
    RUN.lastIndex = i;
    const m = RUN.exec(s);
    if (m && m.index === i && m[0].length) {
      n++;
      out += `$${n}`;
      i += m[0].length;
    } else {
      out += s[i];
      i++;
    }
  }
  return out;
}

const entrees = [];
const motifs = [];
const vus = new Set();
for (const brut of sorties) {
  const s = brut.replace(/^⟦\w+⟧ /, '');
  if (vus.has(s)) continue;
  vus.add(s);
  if (exemptee(s)) continue;
  if (/\d/.test(s.replace(/^⟦\w+⟧ /, ''))) {
    const { re } = versMotif(s);
    motifs.push({ re, def: remplacementDefaut(s), src: s });
  } else {
    entrees.push(s);
  }
}

entrees.sort((a, b) => a.localeCompare(b, 'fr'));
motifs.sort((a, b) => a.src.localeCompare(b.src, 'fr'));

const js = `/* Dictionnaire FR → EN et motifs de traduction (généré puis traduit à la main).
   Clés = texte français source (nœuds de texte / attributs du DOM).
   MOTIFS = chaînes composées (nombres variables) : [regex, remplacement]. */
export const EN = {
${entrees.map((s) => `  ${JSON.stringify(s)}: ${JSON.stringify(s)},`).join('\n')}
};

export const MOTIFS = [
${motifs.map((m) => `  [/${m.re}/, ${JSON.stringify(m.def)}], // ⟦À TRADUIRE⟧ ${JSON.stringify(m.src)}`).join('\n')}
];
`;
writeFileSync(new URL('../js/i18n-dict.js', import.meta.url), js);
console.error(`EN: ${entrees.length} entrées · MOTIFS: ${motifs.length} · exemptées: ${sorties.length - entrees.length - motifs.length}`);
