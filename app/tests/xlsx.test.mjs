import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, genererXLSX } from '../js/xlsx.js';

const dec = new TextDecoder();
const dvOf = (u8) => new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

/** Lecteur de ZIP « stored » pour roundtrip. */
function lireZip(u8) {
  const dv = dvOf(u8);
  let i = u8.length - 22;
  while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
  assert.ok(i >= 0, 'en-tête EOCD trouvé');
  const n = dv.getUint16(i + 10, true);
  let off = dv.getUint32(i + 16, true);
  const meta = new Map();
  for (let k = 0; k < n; k++) {
    assert.equal(dv.getUint32(off, true), 0x02014b50, 'signature centrale');
    const taille = dv.getUint32(off + 20, true);
    const nl = dv.getUint16(off + 28, true);
    const el = dv.getUint16(off + 30, true);
    const cl = dv.getUint16(off + 32, true);
    const dep = dv.getUint32(off + 42, true);
    const nom = dec.decode(u8.subarray(off + 46, off + 46 + nl));
    meta.set(nom, { taille, dep });
    off += 46 + nl + el + cl;
  }
  const out = new Map();
  for (const [nom, m] of meta) {
    assert.equal(dv.getUint32(m.dep, true), 0x04034b50, 'signature locale');
    const nl = dv.getUint16(m.dep + 26, true);
    const el = dv.getUint16(m.dep + 28, true);
    const debut = m.dep + 30 + nl + el;
    out.set(nom, dec.decode(u8.subarray(debut, debut + m.taille)));
  }
  return out;
}

test('CRC32 : vecteur de contrôle standard 123456789 → 0xCBF43926', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('générateur XLSX : structure OPC complète et roundtrip', () => {
  const bytes = genererXLSX([
    { nom: 'Hypothèses & sol', entetes: ['Rubrique', 'Valeur'], lignes: [['Projet', 'Hôtel Test'], ['Surface (m²)', 249.5]] },
    { nom: 'Poutres', entetes: ['Sens', 'M (kNm)'], lignes: [['X', 12.34], ['Y', 56.78]] },
  ]);
  assert.equal(bytes[0], 0x50, 'octet P du sigle PK');
  assert.equal(bytes[1], 0x4b);
  const fichiers = lireZip(bytes);
  for (const attendu of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']) {
    assert.ok(fichiers.has(attendu), `entrée ${attendu}`);
  }
  const wb = fichiers.get('xl/workbook.xml');
  assert.ok(wb.includes('Hypothèses &amp; sol'), 'nom de feuille échappé');
  assert.ok(wb.includes('Poutres'));
  const s1 = fichiers.get('xl/worksheets/sheet1.xml');
  assert.ok(s1.includes('s="1"'), 'en-tête en gras (style 1)');
  assert.ok(s1.includes('<v>249.5</v>'), 'nombre en cellule numérique');
  assert.ok(s1.includes('Hôtel Test'), 'texte accentué préservé');
  assert.ok(s1.includes('r="B2"'), 'référence de cellule');
  const s2 = fichiers.get('xl/worksheets/sheet2.xml');
  assert.ok(s2.includes('<v>12.34</v>') && s2.includes('<v>56.78</v>'));
  const ct = fichiers.get('[Content_Types].xml');
  assert.equal((ct.match(/worksheet\+xml/g) || []).length, 2, '2 feuilles déclarées');
});

test('noms de feuilles : caractères interdits neutralisés et longueur ≤ 31', () => {
  const bytes = genererXLSX([
    { nom: 'A/B:C*D[E]F\\G très longue qui dépasse trente et un caractères', lignes: [['x']] },
  ]);
  const wb = lireZip(bytes).get('xl/workbook.xml');
  const m = wb.match(/name="([^"]*)"/);
  assert.ok(m, 'attribut name présent');
  assert.ok(!/[\\/?*[\]:]/.test(m[1]), 'aucun caractère interdit');
  assert.ok(m[1].length <= 31, `longueur ${m[1].length}`);
});
