/* Test d'intégration de l'interface (nécessite : npm install)
   Vérifie que la page se monte, que le plan DXF est lu, que les résultats
   s'affichent et que la saisie recalcule bien le dimensionnement et le devis. */
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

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

const erreurs = [];
window.addEventListener('error', (e) => erreurs.push(e.message));
const origError = console.error;
console.error = (...a) => { erreurs.push(a.map(String).join(' ')); origError(...a); };

await import(`../js/app.js?t=${Date.now()}`);
await new Promise((r) => setTimeout(r, 120));

const $ = (s) => window.document.querySelector(s);
const $$ = (s) => [...window.document.querySelectorAll(s)];
assert.equal(erreurs.length, 0, `erreurs JS : ${erreurs.join(' | ')}`);

// 0. Démarrage vierge : aucune démo automatique
assert.equal($('#badge-plan').textContent, 'Aucun plan importé', 'démarrege sans démo');
assert.equal($('#side-nom').textContent, 'Nouveau projet', 'nom de projet neutre');
assert.match($('#source-resume').textContent, /Déposez votre plan/, 'CTA d\'import affiché');

// Chargement explicite du plan d'exemple (bouton)
$('#btn-demo').dispatchEvent(new window.Event('click', { bubbles: true }));
await new Promise((r) => setTimeout(r, 150));

// 1. Le plan DXF de démonstration est bien lu
assert.match($('#source-resume').textContent, /8 axes X × 4 axes Y/);
assert.match($('#plan-stats').textContent, /249,5 m²/);
assert.match($('#grille-result').textContent, /32 poteaux/);

// 2. Vue de structure SVG
const svg = $('#plan-cadre svg');
assert.ok(svg, 'le SVG du plan doit être présent');
assert.match(svg.textContent, /NIVEAU 1/);
assert.ok($$('#plan-cadre svg g > title').length >= 21, 'panneaux, poutres et poteaux avec infobulles');

// 2bis. Vue 3D isométrique (pivot par glisser, infobulles, retour grille)
$('#vue-switch button[data-vue="3d"]').click();
assert.equal($('#cadre-3d').hidden, false, 'cadre 3D affiché');
assert.equal($('#plan-cadre').hidden, true, 'plan masqué en 3D');
const svg3d = $('#scene3d svg');
assert.ok(svg3d, 'SVG 3D présent');
const nbPoly3d = $$('#scene3d polygon').length;
assert.ok(nbPoly3d >= 200, `polygones 3D (${nbPoly3d})`);
assert.match($('#stats3d').textContent, /poteaux/);
assert.match($('#scene3d').innerHTML, /<title>/, 'infobulles 3D');
$('#scene3d').dispatchEvent(new window.MouseEvent('pointerdown', { clientX: 200, clientY: 150 }));
window.dispatchEvent(new window.MouseEvent('pointermove', { clientX: 270, clientY: 130 }));
await new Promise((r) => setTimeout(r, 40)); // rendu différé (rAF)
assert.equal(erreurs.length, 0, `erreurs après rotation 3D : ${erreurs.join(' | ')}`);
window.dispatchEvent(new window.MouseEvent('pointerup', {}));
$('#btn-reset-3d').click();
assert.match($('#scene3d').innerHTML, /<svg/, 'recentrage OK');
$('#vue-switch button[data-vue="structure"]').click();
assert.equal($('#plan-cadre').hidden, false, 'retour à la grille');
assert.equal($('#cadre-3d').hidden, true);
assert.equal(erreurs.length, 0, `erreurs après aller-retour 3D : ${erreurs.join(' | ')}`);

// 3. Résultats de dimensionnement
assert.match($('#resume-dim').textContent, /15 cm/);
assert.match($('#detail-dim').textContent, /Poteau/);
assert.match($('#detail-dim').textContent, /Semelles/);
assert.match($('#methode-generale').textContent, /fcd/);

// 3bis. Ferraillage & fondations visibles (armatures, cadres, semelles, flèche)
assert.match($('#detail-dim').textContent, /\d+Ø\d+/, 'armatures de poutre/poteau affichées');
assert.match($('#detail-dim').textContent, /Ø8 e \d+ mm/, 'cadres affichés');
assert.match($('#detail-dim').textContent, /mm²\/ml/, 'ferraillage de dalle/semelle affiché');
assert.match($('#detail-dim').textContent, /Flèche δ/, 'colonne de contrôle en flèche présente');
assert.match($('#detail-dim').textContent, /Flèche ELS/, 'détail du calcul de flèche présent');
assert.match($('#detail-dim').textContent, /Poutres en acier IPE/, 'carte alternative IPE affichée');
assert.match($('#detail-dim').textContent, /IPE \d+/, 'section IPE retenue par famille');
assert.match($('#methode-generale').textContent, /L\/250/);
// plan de fondations : les semelles apparaissent sous les poteaux
const titresAvant = $$('#plan-cadre svg g > title').length;
$('#chk-semelles').checked = true;
$('#chk-semelles').dispatchEvent(new window.Event('change'));
assert.match($('#plan-cadre svg').innerHTML, /Semelle /, 'semelles dessinées sur le plan');
assert.match($('#plan-cadre svg').textContent, /Semelles/, 'légende des semelles présente');
assert.ok($$('#plan-cadre svg g > title').length >= titresAvant + 32, 'une semelle par poteau');
$('#chk-semelles').checked = false;
$('#chk-semelles').dispatchEvent(new window.Event('change'));
assert.equal(erreurs.length, 0, `erreurs après plan de fondations : ${erreurs.join(' | ')}`);

// 3ter. Presets d'usage, combinaisons ELU/ELS et diagrammes M/T
$('#usage-presets button[data-usage="commerce"]').click();
assert.equal($('[data-path="charges.exploitation"]').value, '4', 'preset commerce → Q exploitation = 4');
assert.ok($('#usage-presets button[data-usage="commerce"]').classList.contains('active'), 'preset actif');
assert.equal(erreurs.length, 0, `erreurs après preset : ${erreurs.join(' | ')}`);
assert.match($('#table-combos').textContent, /ELU fondamentale/);
assert.match($('#table-combos').textContent, /ELS quasi-permanent/);
assert.match($('#table-combos').textContent, /1,35/, 'γG en décimale française');
assert.match($('#table-combos').textContent, /G \+ 0,3·Q/, 'formule quasi-permanente');
const figs = $$('#detail-dim .diagramme');
assert.ok(figs.length >= 2, `diagrammes M/T affichés (${figs.length})`);
assert.match($('#detail-dim').textContent, /R appui/, 'réaction d’appui par famille');
assert.match($('#detail-dim').textContent, /Réaction ELS/, 'colonne réaction par poteau');
// saisie manuelle : le preset se désactive
const inpExp = $('[data-path="charges.exploitation"]');
inpExp.value = '2';
inpExp.dispatchEvent(new window.Event('input', { bubbles: true }));
assert.ok(!$('#usage-presets button[data-usage="commerce"]').classList.contains('active'), 'saisie manuelle → preset désactivé');
assert.equal(erreurs.length, 0, `erreurs après combos/diagrammes : ${erreurs.join(' | ')}`);

// 4. Devis complet, sans valeur « — »
assert.match($('#resume-devis').textContent, /USD/);
assert.ok($$('#table-devis [data-total]').every((e) => e.textContent !== '—'));
assert.match($('#table-devis').textContent, /Aciers HA/, 'poste d’acier (ferraillage) au devis');
assert.match($('#table-devis').textContent, /semelles/, 'détail des semelles au devis');
assert.match($('#table-quantites').textContent, /TOTAL béton/);
assert.equal($$('#lots-liste .lot').length, 6);

const totalInitial = $('#kpis .kpi.accent strong').textContent;
assert.match(totalInitial, /USD/);

// 5. Modifier une charge recalcule le projet
const champ = $('[data-path="charges.exploitation"]');
champ.value = '5';
champ.dispatchEvent(new window.Event('input', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.equal(erreurs.length, 0, `erreurs après saisie : ${erreurs.join(' | ')}`);
assert.notEqual($('#kpis .kpi.accent strong').textContent, totalInitial, 'le devis doit évoluer avec les charges');

// 6. Modifier un prix unitaire recalcule le devis
const avant = $('#kpis .kpi.accent strong').textContent;
const pu = $('[data-price="beton"]');
pu.value = '500';
pu.dispatchEvent(new window.Event('input', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.notEqual($('#kpis .kpi.accent strong').textContent, avant, 'le devis doit évoluer avec les prix');

// 7. Onglets, ajout de travée et lots
$$('.step')[3].dispatchEvent(new window.Event('click', { bubbles: true }));
assert.ok($('#panel-devis').classList.contains('active'));
$$('.step')[0].dispatchEvent(new window.Event('click', { bubbles: true }));
const nbAvant = $$('[data-travee-x]').length;
$('[data-add="travee-x"]').dispatchEvent(new window.Event('click', { bubbles: true }));
assert.equal($$('[data-travee-x]').length, nbAvant + 1);
assert.match($('#grille-result').textContent, /m² \/ niveau/);
const totalAvantLot = $('#kpis .kpi.accent strong').textContent;
$$('[data-lot-actif]').forEach((c) => { c.checked = false; c.dispatchEvent(new window.Event('input', { bubbles: true })); });
await new Promise((r) => setTimeout(r, 80));
assert.notEqual($('#kpis .kpi.accent strong').textContent, totalAvantLot);
assert.equal(erreurs.length, 0, `erreurs finales : ${erreurs.join(' | ')}`);

// 8. Nom du projet éditable depuis l'en-tête
const nom = $('#titre-projet-input');
assert.ok(nom, 'champ nom du projet présent');
nom.value = 'Hôtel Test Kivu';
nom.dispatchEvent(new window.Event('input', { bubbles: true }));
await new Promise((r) => setTimeout(r, 60));
assert.equal($('#side-nom').textContent, 'Hôtel Test Kivu');
assert.equal($('#titre-projet-input').value, 'Hôtel Test Kivu');

// 9. Bascule Eurocode ⇄ BAEL
assert.equal($('#badge-norme').textContent, 'Eurocode 2');
$('#norme-switch [data-norme="BAEL"]').dispatchEvent(new window.Event('click', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.equal(erreurs.length, 0, `erreurs après bascule BAEL : ${erreurs.join(' | ')}`);
assert.equal($('#badge-norme').textContent, 'BAEL 91');
assert.equal($('#badge-norme2').textContent, 'BAEL 91');
assert.match($('#champs-materiaux').textContent, /B30/);
assert.match($('#norme-notes').textContent, /BAEL 91/);
assert.match($('#methode-generale').textContent, /BAEL/);
assert.match($('#detail-dim').textContent, /BAEL/);
assert.ok($('[data-path="materiaux.fck"]').value === '25.5');
// retour Eurocode
$('#norme-switch [data-norme="EC2"]').dispatchEvent(new window.Event('click', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.equal($('#badge-norme').textContent, 'Eurocode 2');
assert.equal(erreurs.length, 0, `erreurs après retour EC2 : ${erreurs.join(' | ')}`);

// 10. Zone d'import : diagnostic affiché, boutons démo / vierge présents
const diag = $('#diag-box');
assert.ok(diag && !diag.hidden, 'le diagnostic d’analyse doit être visible');
assert.match(diag.textContent, /Axes lus sur le calque/);
assert.ok($('#zone-depot'), 'zone de glisser-déposer présente');
assert.ok($('#btn-demo') && $('#btn-vierge'), 'boutons démonstration / vierge présents');

// 11. Nouveau projet vierge puis retour démonstration
$('#btn-vierge').dispatchEvent(new window.Event('click', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.equal($('#side-nom').textContent, 'Nouveau projet');
assert.match($('#grille-result').textContent, /64,0 m² \/ niveau/); // grille vierge 8 × 8 m
assert.equal($('#badge-plan').textContent, 'Aucun plan importé');
assert.equal(erreurs.length, 0, `erreurs après vierge : ${erreurs.join(' | ')}`);

$('#btn-demo').dispatchEvent(new window.Event('click', { bubbles: true }));
await new Promise((r) => setTimeout(r, 150));
assert.match($('#grille-result').textContent, /249,5 m² \/ niveau/);
assert.equal($('#side-nom').textContent, 'Salamaua Guest House');
assert.equal(erreurs.length, 0, `erreurs après démo : ${erreurs.join(' | ')}`);

// 8. Vent & séisme (saisie écran 02 → résultats écran 03)
assert.match($('#champs-horiz').textContent, /Zone de vent/, 'champ zone de vent présent');
assert.match($('#champs-horiz').textContent, /accélération/, 'champ a_g présent');
assert.match($('#detail-dim').textContent, /Charges horizontales/);
assert.match($('#detail-dim').textContent, /Vent \(EC1\)/);
assert.match($('#detail-dim').textContent, /Séisme \(EC8\)/);
assert.match($('#detail-dim').textContent, /H_v =/);
assert.match($('#detail-dim').textContent, /V_Ed =/);
assert.match($('#detail-dim').textContent, /statique équivalent/);
const selVb = $('[data-path="horizontal.vb"]');
selVb.value = '28';
selVb.dispatchEvent(new window.Event('input', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.match($('#detail-dim').textContent, /v_b = 28 m\/s/, 'zone de vent 28 m/s appliquée');
const selSol = $('[data-path="horizontal.sol"]');
selSol.value = 'C';
selSol.dispatchEvent(new window.Event('input', { bubbles: true }));
await new Promise((r) => setTimeout(r, 80));
assert.match($('#detail-dim').textContent, /sol C \(S = 1,5\)/, 'sol tendre appliqué');
assert.equal(erreurs.length, 0, `erreurs après vent/séisme : ${erreurs.join(' | ')}`);

// 9. Note de calcul détaillée (impression → PDF)
$('#btn-note').click();
assert.equal($('#note-overlay').hidden, false, 'note affichée');
assert.ok(document.body.classList.contains('note-open'), 'mode note actif');
const note = $('#note-contenu').textContent;
assert.match(note, /Note de calcul — Salamaua/, 'titre + nom du projet');
assert.match(note, /Hypothèses de calcul/);
assert.match(note, /Bloc de compression/, 'détail du calcul de dalle');
assert.match(note, /ELU fondamentale/, 'combinaisons incluses');
assert.match(note, /Alternative acier/, 'alternative IPE dans la note');
assert.match(note, /Flèche ELS/, 'flèche des poutres incluse');
assert.match(note, /V_Ed/, 'vent/séisme inclus');
assert.match(note, /Réaction ELS/, 'réactions des poteaux incluses');
assert.match(note, /TOTAL GÉNÉRAL/, 'devis inclus');
assert.match(note, /ingénieur structure/, 'mention de validation');
assert.match(note, /Structo v/, 'version du générateur');
assert.ok($('#note-contenu').querySelectorAll('.note-table').length >= 10, 'tableaux de la note');
assert.ok($('#note-contenu').querySelectorAll('ol li').length >= 40, 'étapes de calcul détaillées');
assert.equal(erreurs.length, 0, `erreurs note : ${erreurs.join(' | ')}`);
$('#btn-note-close').click();
assert.equal($('#note-overlay').hidden, true, 'note fermée');
assert.ok(!document.body.classList.contains('note-open'));
assert.equal(erreurs.length, 0, `erreurs après fermeture note : ${erreurs.join(' | ')}`);

// 10. Exports Excel / CSV des résultats détaillés
// Le realm page voit l'URL de Node (pas window.URL) : on stub côté interne.
window.eval('URL.createObjectURL = () => "blob:structo-test"; URL.revokeObjectURL = () => {};');
$('#btn-xlsx').click();
assert.match($('#toast').textContent, /Classeur Excel téléchargé/, 'toast export XLSX');
assert.match($('#toast').textContent, /8 feuilles/);
$('#btn-xlsx3').click();
assert.match($('#toast').textContent, /Classeur Excel/);
$('#btn-csv-res').click();
assert.match($('#toast').textContent, /Résultats CSV téléchargés/, 'toast export CSV résultats');
assert.match($('#toast').textContent, /8 sections/);
assert.equal(erreurs.length, 0, `erreurs exports : ${erreurs.join(' | ')}`);

console.log('✓ Interface : montage, lecture DXF, SVG, dimensionnement, devis, saisie live, onglets, lots, nom du projet, norme EC2⇄BAEL, import/diagnostic, démo ⇄ vierge, vent/séisme, note de calcul, exports Excel/CSV');
