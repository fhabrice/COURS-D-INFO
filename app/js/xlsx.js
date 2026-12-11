/* ============================================================================
   STRUCTO — Générateur XLSX minimal (zéro dépendance)

   Un classeur .xlsx est un ZIP contenant des XML (OPC). On produit ici des
   entrées « stored » (non compressées, méthode 0) avec CRC32, des chaînes
   « inlineStr » (pas de sharedStrings) et un style minimal (0 = normal,
   1 = gras pour les en-têtes). Sufficient pour Excel / LibreOffice / Google
   Sheets. Aucune dépendance, fonctionne dans le navigateur et dans Node.
   ========================================================================== */

const enc = new TextEncoder();

/* ------------------------------------------------------------------ CRC32 */
const CRC_T = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* --------------------------------------------------------------- ZIP (stored) */
function concat(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

/** ZIP d'entrées non compressées (méthode 0). entries : [{ nom, octets }] */
function zipStocke(entries) {
  const chunks = [];
  const centrales = [];
  let offset = 0;
  for (const e of entries) {
    const nom = enc.encode(e.nom);
    const crc = crc32(e.octets);
    const taille = e.octets.length;
    const lh = new Uint8Array(30 + nom.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true); // sig local
    dv.setUint16(4, 20, true);         // version
    dv.setUint16(6, 0, true);          // drapeaux
    dv.setUint16(8, 0, true);          // méthode : stored
    dv.setUint16(10, 0, true);         // heure
    dv.setUint16(12, 0x2158, true);    // date DOS valide
    dv.setUint32(14, crc, true);
    dv.setUint32(18, taille, true);
    dv.setUint32(22, taille, true);
    dv.setUint16(26, nom.length, true);
    dv.setUint16(28, 0, true);
    lh.set(nom, 30);
    chunks.push(lh, e.octets);

    const cd = new Uint8Array(46 + nom.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); // sig central
    cv.setUint16(4, 20, true);         // version créateur
    cv.setUint16(6, 20, true);         // version besoin
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x2158, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, taille, true);
    cv.setUint32(24, taille, true);
    cv.setUint16(28, nom.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nom, 46);
    centrales.push(cd);
    offset += lh.length + taille;
  }
  const centralSize = centrales.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // fin d'archive
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return concat([...chunks, ...centrales, eocd]);
}

/* ------------------------------------------------------------------ XML */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function colName(n) {
  let s = '';
  n += 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Nom de feuille valide Excel : ≤31 caractères, sans \ / ? * [ ] : */
function nomFeuille(nom) {
  return String(nom).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
}

function feuilleXML(entetes, lignes) {
  const cellule = (v, ref, gras) => {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${gras ? ' s="1"' : ''}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${gras ? ' s="1"' : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const rows = [];
  if (entetes?.length) {
    rows.push(`<row r="1">${entetes.map((h, i) => cellule(h, `${colName(i)}1`, true)).join('')}</row>`);
  }
  lignes.forEach((ligne, r) => {
    const rn = (entetes?.length ? r + 2 : r + 1);
    rows.push(`<row r="${rn}">${ligne.map((v, i) => cellule(v, `${colName(i)}${rn}`, false)).join('')}</row>`);
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.join('')}</sheetData></worksheet>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`;

/* -------------------------------------------------------------- classeur */
/**
 * Génère un classeur .xlsx.
 * @param {Array<{nom:string, entetes?:Array, lignes:Array<Array<string|number>>}>} feuilles
 * @returns {Uint8Array}
 */
export function genererXLSX(feuilles) {
  const noms = feuilles.map((f) => nomFeuille(f.nom));
  const entries = [];
  const ctSheets = feuilles.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
  const wbSheets = noms.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');
  const wbRels = feuilles.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
    + `<Relationship Id="rId${feuilles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;

  entries.push(
    { nom: '[Content_Types].xml', octets: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${ctSheets}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`) },
    { nom: '_rels/.rels', octets: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { nom: 'xl/workbook.xml', octets: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets}</sheets></workbook>`) },
    { nom: 'xl/_rels/workbook.xml.rels', octets: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels}</Relationships>`) },
    { nom: 'xl/styles.xml', octets: enc.encode(STYLES) },
  );
  feuilles.forEach((f, i) => {
    entries.push({ nom: `xl/worksheets/sheet${i + 1}.xml`, octets: enc.encode(feuilleXML(f.entetes, f.lignes)) });
  });
  return zipStocke(entries);
}
