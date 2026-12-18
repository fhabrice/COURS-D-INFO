/* ============================================================================
   Mini-ville Mugunga — assemblage de la page
   ========================================================================== */
import { PIECES, airePiece, COTES, CARTOUCHE, EXTERIEURS, PARCELLE } from './data.js?v=20261219';
import { dessinerPlan } from './plan2d.js?v=20261219';
import { creerScene } from './scene3d.js?v=20261219';

const fmt = (v, n = 2) => v.toFixed(n).replace('.', ',');

/* ------------------------------------------------------- plan interactif */
const hotePlan = document.getElementById('plan-svg');
if (hotePlan) dessinerPlan(hotePlan);

/* ------------------------------------------------------ tableau des surfaces */
const corpsTable = document.getElementById('surfaces-corps');
if (corpsTable) {
  let clos = 0, couverts = 0;
  const lignes = PIECES.map((p) => {
    const a = airePiece(p);
    if (p.id === 'veranda') couverts += a;
    else clos += a;
    return `<tr data-piece="${p.id}">
      <td><span class="pastille" style="background:${p.couleur}"></span>${p.nom}</td>
      <td>${fmt(p.l * 100, 0)} × ${fmt(p.p * 100, 0)}</td>
      <td class="num">${fmt(a)} m²</td>
    </tr>`;
  });
  const { garage, parking } = EXTERIEURS;
  const ext = `
    <tr class="ligne-ext"><td>Garage</td><td>${fmt(garage.l * 100, 0)} × ${fmt(garage.p * 100, 0)}</td><td class="num">${fmt(garage.l * garage.p)} m²</td></tr>
    <tr class="ligne-ext"><td>Parking couvert</td><td>${fmt(parking.l * 100, 0)} × ${fmt(parking.p * 100, 0)}</td><td class="num">${fmt(parking.l * parking.p)} m²</td></tr>
    <tr class="ligne-ext"><td>Parcelle</td><td>${fmt(PARCELLE.l * 100, 0)} × ${fmt(PARCELLE.p * 100, 0)}</td><td class="num">${fmt(PARCELLE.l * PARCELLE.p, 1)} m²</td></tr>`;
  corpsTable.innerHTML = lignes.join('') + ext;
  document.getElementById('total-clos').textContent = `${fmt(clos)} m²`;
  document.getElementById('total-veranda').textContent = `${fmt(couverts)} m²`;
  document.getElementById('total-couvert').textContent = `${fmt(clos + couverts)} m²`;
}

/* --------------------------------------------------------------- 3D */
const hote3d = document.getElementById('scene3d');
let scene3d = null;
if (hote3d) {
  try {
    scene3d = creerScene(hote3d);
  } catch (e) {
    hote3d.innerHTML = `<p class="scene-erreur">La vue 3D n'a pas pu démarrer sur ce navigateur (${e.message}). Le plan interactif reste disponible ci-dessus.</p>`;
    console.error(e);
  }
}

document.querySelectorAll('[data-vue]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!scene3d) return;
    document.querySelectorAll('[data-vue]').forEach((b) => b.classList.remove('actif'));
    btn.classList.add('actif');
    scene3d.vue(btn.dataset.vue);
  });
});

function bascule(id, appliquer) {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.addEventListener('click', () => {
    btn.classList.toggle('actif');
    appliquer(btn.classList.contains('actif'));
  });
}
bascule('bascule-toits', (on) => scene3d && scene3d.toits(!on));
bascule('bascule-nuit', (on) => scene3d && scene3d.nuit(on));
bascule('bascule-rotation', (on) => scene3d && scene3d.rotation(on));

/* ------------------------------------------------- carte « plan d'origine » */
const carteScan = document.getElementById('scan-meta');
if (carteScan) {
  carteScan.innerHTML = `
    <strong>${CARTOUCHE.titre}</strong>
    <span>${CARTOUCHE.ouvrage}</span>
    <span>Dessin : ${CARTOUCHE.dessinateur}</span>
    <span>Maître d'ouvrage : ${CARTOUCHE.maitreOuvrage}</span>
    <span>Plan n° ${CARTOUCHE.numero} · Format ${CARTOUCHE.format}</span>
    <span class="mention">${CARTOUCHE.mention}</span>`;
}

/* --------------------------------------------------------- navigation douce */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const cible = document.querySelector(a.getAttribute('href'));
    if (!cible) return;
    e.preventDefault();
    cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ------------------------------------------- chiffres clés dans les cartes */
const cle1 = document.getElementById('cle-surface');
if (cle1) {
  const clos = PIECES.filter((p) => p.id !== 'veranda').reduce((s, p) => s + airePiece(p), 0);
  cle1.textContent = fmt(clos + airePiece(PIECES.find((p) => p.id === 'veranda')));
}
const cle2 = document.getElementById('cle-cotes');
if (cle2) cle2.textContent = `${fmt(COTES.facade / 100, 2)} m`;
