/* Klaso — prototype local de gestion scolaire.
 * Toutes les données sont fictives et restent dans le navigateur.
 * Pas d'authentification, de serveur, de sauvegarde distante ou de paiement mobile.
 */
'use strict';

const STORAGE_KEY = 'klaso-prototype-v1';
const SCHOOL_YEAR = '2026–2027';
const TERMS = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'];
const PAYMENT_METHODS = ['Espèces', 'M-Pesa', 'Airtel Money', 'Autre'];
const FEE_CATEGORIES = ['Frais scolaires · Trimestre 1', 'Frais scolaires · Trimestre 2', 'Frais scolaires · Trimestre 3', 'Inscription', 'Autre'];
const VIEW_TITLES = {
  dashboard: ['Vue d’ensemble', 'TABLEAU DE BORD'],
  students: ['Élèves', 'GESTION DES ÉLÈVES'],
  payments: ['Frais & paiements', 'SUIVI DES FRAIS'],
  grades: ['Notes & bulletins', 'SUIVI DES RÉSULTATS']
};

function demoData() {
  return {
    school: { name: 'École Démo Mwangaza', schoolYear: SCHOOL_YEAR, currency: 'USD' },
    students: [
      { id: 'ST-001', matricule: 'DEMO-001', firstName: 'Aline', lastName: 'Kasereka', className: '6e A', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 360, status: 'Actif' },
      { id: 'ST-002', matricule: 'DEMO-002', firstName: 'David', lastName: 'Mugisho', className: '5e A', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 340, status: 'Actif' },
      { id: 'ST-003', matricule: 'DEMO-003', firstName: 'Grâce', lastName: 'Bahati', className: '6e B', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 360, status: 'Actif' },
      { id: 'ST-004', matricule: 'DEMO-004', firstName: 'Éric', lastName: 'Ndaye', className: '4e A', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 320, status: 'Actif' },
      { id: 'ST-005', matricule: 'DEMO-005', firstName: 'Sarah', lastName: 'Kambale', className: '5e A', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 340, status: 'Actif' },
      { id: 'ST-006', matricule: 'DEMO-006', firstName: 'Patrick', lastName: 'Mateso', className: '3e B', guardian: 'Responsable fictif', guardianPhone: '', annualFee: 300, status: 'Actif' }
    ],
    payments: [
      { id: 'PAY-001', receiptNumber: 'DEMO-R-001', studentId: 'ST-001', date: '2026-09-12', category: 'Frais scolaires · Trimestre 1', amount: 120, method: 'M-Pesa', reference: 'DEMO-REF-01' },
      { id: 'PAY-002', receiptNumber: 'DEMO-R-002', studentId: 'ST-002', date: '2026-09-14', category: 'Frais scolaires · Trimestre 1', amount: 100, method: 'Espèces', reference: '' },
      { id: 'PAY-003', receiptNumber: 'DEMO-R-003', studentId: 'ST-003', date: '2026-09-16', category: 'Frais scolaires · Trimestre 1', amount: 120, method: 'Airtel Money', reference: 'DEMO-REF-03' },
      { id: 'PAY-004', receiptNumber: 'DEMO-R-004', studentId: 'ST-004', date: '2026-09-20', category: 'Inscription', amount: 80, method: 'Espèces', reference: '' },
      { id: 'PAY-005', receiptNumber: 'DEMO-R-005', studentId: 'ST-005', date: '2026-10-02', category: 'Frais scolaires · Trimestre 1', amount: 110, method: 'M-Pesa', reference: 'DEMO-REF-05' }
    ],
    grades: [
      { id: 'GR-001', studentId: 'ST-001', term: 'Trimestre 1', subject: 'Français', assessment: 'Interrogation 1', score: 15, maximum: 20, date: '2026-10-08' },
      { id: 'GR-002', studentId: 'ST-001', term: 'Trimestre 1', subject: 'Mathématiques', assessment: 'Exercice noté', score: 13, maximum: 20, date: '2026-10-11' },
      { id: 'GR-003', studentId: 'ST-001', term: 'Trimestre 1', subject: 'Sciences', assessment: 'Interrogation 1', score: 16, maximum: 20, date: '2026-10-15' },
      { id: 'GR-004', studentId: 'ST-002', term: 'Trimestre 1', subject: 'Français', assessment: 'Interrogation 1', score: 12, maximum: 20, date: '2026-10-08' },
      { id: 'GR-005', studentId: 'ST-002', term: 'Trimestre 1', subject: 'Mathématiques', assessment: 'Exercice noté', score: 17, maximum: 20, date: '2026-10-11' },
      { id: 'GR-006', studentId: 'ST-003', term: 'Trimestre 1', subject: 'Français', assessment: 'Interrogation 1', score: 14, maximum: 20, date: '2026-10-08' }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return demoData();
    const parsed = JSON.parse(raw);
    const fallback = demoData();
    return {
      school: { ...fallback.school, ...(parsed.school || {}) },
      students: Array.isArray(parsed.students) ? parsed.students : fallback.students,
      payments: Array.isArray(parsed.payments) ? parsed.payments : fallback.payments,
      grades: Array.isArray(parsed.grades) ? parsed.grades : fallback.grades
    };
  } catch (error) {
    console.warn('Impossible de lire les données locales de démonstration.', error);
    return demoData();
  }
}

let state = loadState();
let currentView = 'dashboard';
let selectedTerm = TERMS[0];
let selectedGradeStudent = state.students[0]?.id || '';
let toastTimer;

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Échec de sauvegarde locale.', error);
    showToast('La sauvegarde locale a échoué. Les changements peuvent être perdus.', true);
    return false;
  }
}

function localISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return escapeHTML(value);
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(date).replace('.', '');
}

function formatMoney(amount) {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(safeAmount);
}

function formatDecimal(value, digits = 1) {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(value);
}

function fullName(student) {
  return [student?.firstName, student?.lastName].filter(Boolean).join(' ') || 'Élève sans nom';
}

function initials(student) {
  const first = String(student?.firstName || '').trim().charAt(0);
  const last = String(student?.lastName || '').trim().charAt(0);
  return (first + last || 'É').toLocaleUpperCase('fr-FR');
}

function getStudent(id) {
  return state.students.find(student => student.id === id);
}

function studentPaid(studentId) {
  return state.payments
    .filter(payment => payment.studentId === studentId)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
}

function studentBalance(student) {
  return Math.max(0, Number(student?.annualFee || 0) - studentPaid(student?.id));
}

function totalFees() {
  return state.students.reduce((sum, student) => sum + Number(student.annualFee || 0), 0);
}

function totalPaid() {
  return state.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
}

function totalBalance() {
  return state.students.reduce((sum, student) => sum + studentBalance(student), 0);
}

function sortedPayments(payments = state.payments) {
  return [...payments].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
}

function showToast(message, isError = false) {
  const region = $('#toast-region');
  if (!region) return;
  region.replaceChildren();
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  region.append(toast);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.remove(), 3500);
}

function setView(view) {
  if (!VIEW_TITLES[view]) return;
  currentView = view;
  $$('.view').forEach(section => {
    const isSelected = section.id === `view-${view}`;
    section.classList.toggle('is-visible', isSelected);
    section.hidden = !isSelected;
  });
  $$('.nav-link[data-view]').forEach(button => {
    const selected = button.dataset.view === view;
    button.classList.toggle('is-active', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const [title, breadcrumb] = VIEW_TITLES[view];
  $('#page-title').textContent = title;
  $('#breadcrumb').innerHTML = `ÉCOLE DÉMO MWANGAZA <span>/</span> ${breadcrumb}`;
  if (view === 'grades') renderGrades();
  if (view === 'students') renderStudents();
  if (view === 'payments') renderPayments();
}

function statCard(label, value, icon, tone, foot, trend = '') {
  return `<article class="stat-card">
    <div class="stat-top"><span class="stat-label">${escapeHTML(label)}</span><span class="stat-icon ${tone}" aria-hidden="true">${icon}</span></div>
    <div class="stat-value">${escapeHTML(value)}</div>
    <div class="stat-foot">${trend ? `<span class="stat-trend">${escapeHTML(trend)}</span>` : ''}${escapeHTML(foot)}</div>
  </article>`;
}

function paymentRow(payment, compact = false) {
  const student = getStudent(payment.studentId);
  const name = student ? fullName(student) : 'Élève archivé';
  const methodClass = String(payment.method || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const receiptButton = `<button class="row-action" type="button" data-action="reprint-receipt" data-id="${escapeHTML(payment.id)}">Reçu ↗</button>`;
  return `<tr>
    <td>${escapeHTML(formatDate(payment.date))}</td>
    <td><span class="student-cell"><span class="student-avatar">${escapeHTML(initials(student))}</span><span class="student-name"><strong>${escapeHTML(name)}</strong>${!compact ? `<small>${escapeHTML(student?.matricule || '')}</small>` : ''}</span></span></td>
    ${compact ? '' : `<td>${escapeHTML(payment.category || 'Autre')}</td>`}
    <td><span class="method-pill method-${escapeHTML(methodClass)}">${escapeHTML(payment.method || 'Autre')}</span></td>
    <td class="amount-strong">${escapeHTML(formatMoney(payment.amount))}</td>
    ${compact ? '' : `<td>${escapeHTML(payment.receiptNumber || '—')}</td><td>${receiptButton}</td>`}
  </tr>`;
}

function emptyTable(message, detail, colspan = 5) {
  return `<div class="empty-state" role="status"><div><strong>${escapeHTML(message)}</strong>${escapeHTML(detail)}</div></div>`;
}

function renderDashboard() {
  const classCount = new Set(state.students.map(student => student.className).filter(Boolean)).size;
  const amountDue = totalFees();
  const collected = totalPaid();
  const remaining = totalBalance();
  const rate = amountDue > 0 ? Math.round((collected / amountDue) * 100) : 0;
  $('#dashboard-stats').innerHTML = [
    statCard('Élèves inscrits', String(state.students.length), '♙', 'blue', `${classCount} classe${classCount === 1 ? '' : 's'} dans la démo`),
    statCard('Encaissements saisis', formatMoney(collected), '$', 'green', `${state.payments.length} paiement${state.payments.length === 1 ? '' : 's'} enregistré${state.payments.length === 1 ? '' : 's'}`),
    statCard('Frais annuels déclarés', formatMoney(amountDue), '▤', 'violet', 'Montant fictif à titre indicatif'),
    statCard('Solde restant', formatMoney(remaining), '↗', 'amber', `${rate}% des frais déclarés saisis`, rate ? `${rate}%` : '')
  ].join('');

  const recent = sortedPayments().slice(0, 5);
  $('#dashboard-payments').innerHTML = recent.length ? `<table class="data-table">
    <thead><tr><th>Date</th><th>Élève</th><th>Méthode</th><th>Montant</th></tr></thead>
    <tbody>${recent.map(payment => paymentRow(payment, true)).join('')}</tbody>
  </table>` : emptyTable('Aucun paiement', 'Les paiements ajoutés apparaîtront ici.', 4);

  const progress = amountDue > 0 ? Math.min(100, Math.round((collected / amountDue) * 100)) : 0;
  $('#fee-progress').innerHTML = `<div class="progress-topline"><strong>${progress}%</strong><span>des frais annuels saisis</span></div>
    <div class="progress-track" role="progressbar" aria-label="Part des frais déclarés encaissée" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><div class="progress-fill" style="width:${progress}%"></div></div>
    <div class="progress-legend"><span>Encaissé <strong>${escapeHTML(formatMoney(collected))}</strong></span><span>Déclaré <strong>${escapeHTML(formatMoney(amountDue))}</strong></span></div>`;

  const outstanding = state.students.map(student => ({ student, balance: studentBalance(student) }))
    .filter(item => item.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 4);
  $('#balance-list').innerHTML = outstanding.length ? outstanding.map(({ student, balance }) => `<div class="balance-item">
    <div><strong>${escapeHTML(fullName(student))}</strong><small>${escapeHTML(student.className)} · ${escapeHTML(student.matricule)}</small></div>
    <span class="balance-amount">${escapeHTML(formatMoney(balance))}</span>
  </div>`).join('') : `<div class="empty-state" style="min-height:64px">Aucun solde restant dans la démo.</div>`;
}

function updateClassOptions() {
  const select = $('#class-filter');
  if (!select) return;
  const oldValue = select.value;
  const classes = [...new Set(state.students.map(student => student.className).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  select.innerHTML = `<option value="">Toutes les classes</option>${classes.map(className => `<option value="${escapeHTML(className)}">${escapeHTML(className)}</option>`).join('')}`;
  if (classes.includes(oldValue)) select.value = oldValue;
}

function renderStudents() {
  updateClassOptions();
  const query = ($('#student-search')?.value || '').trim().toLocaleLowerCase('fr-FR');
  const className = $('#class-filter')?.value || '';
  const filtered = [...state.students].filter(student => {
    const searchable = `${fullName(student)} ${student.matricule || ''} ${student.className || ''} ${student.guardian || ''}`.toLocaleLowerCase('fr-FR');
    return (!query || searchable.includes(query)) && (!className || student.className === className);
  }).sort((a, b) => fullName(a).localeCompare(fullName(b), 'fr'));

  $('#student-results-count').textContent = `${filtered.length} élève${filtered.length === 1 ? '' : 's'}`;
  $('#nav-student-count').textContent = String(state.students.length);
  if (!filtered.length) {
    $('#students-table').innerHTML = emptyTable(state.students.length ? 'Aucun résultat' : 'Aucun élève inscrit', state.students.length ? 'Essaie un autre nom ou une autre classe.' : 'Ajoute un élève pour commencer.', 7);
    return;
  }
  $('#students-table').innerHTML = `<table class="data-table">
    <thead><tr><th>Élève / matricule</th><th>Classe</th><th>Responsable (démo)</th><th>Frais annuels</th><th>Déjà payé</th><th>Solde</th><th></th></tr></thead>
    <tbody>${filtered.map(student => {
      const paid = studentPaid(student.id);
      const balance = studentBalance(student);
      return `<tr>
        <td><span class="student-cell"><span class="student-avatar">${escapeHTML(initials(student))}</span><span class="student-name"><strong>${escapeHTML(fullName(student))}</strong><small>${escapeHTML(student.matricule || '—')}</small></span></span></td>
        <td><span class="class-pill">${escapeHTML(student.className || 'Non assigné')}</span></td>
        <td>${escapeHTML(student.guardian || '—')}</td>
        <td>${escapeHTML(formatMoney(student.annualFee))}</td>
        <td class="amount-positive">${escapeHTML(formatMoney(paid))}</td>
        <td class="${balance > 0 ? '' : 'amount-positive'}">${escapeHTML(formatMoney(balance))}</td>
        <td><button class="row-action" type="button" data-action="view-student" data-id="${escapeHTML(student.id)}">Détails</button></td>
      </tr>`;
    }).join('')}</tbody>
  </table>`;
}

function renderPayments() {
  const methodSelect = $('#payment-method-filter');
  const method = methodSelect?.value || '';
  const filtered = sortedPayments().filter(payment => !method || payment.method === method);
  const count = state.payments.length;
  const total = totalPaid();
  const average = count ? total / count : 0;
  $('#payment-stats').innerHTML = [
    statCard('Total enregistré', formatMoney(total), '$', 'green', 'Montant de démonstration'),
    statCard('Nombre de paiements', String(count), '↗', 'blue', 'Toutes méthodes confondues'),
    statCard('Montant moyen', formatMoney(average), '◷', 'amber', 'Calcul indicatif par saisie')
  ].join('');
  if (!filtered.length) {
    $('#payments-table').innerHTML = emptyTable(state.payments.length ? 'Aucun paiement pour ce filtre' : 'Aucun paiement enregistré', state.payments.length ? 'Choisis une autre méthode de paiement.' : 'Utilise le bouton « Enregistrer un paiement » pour tester le parcours.', 7);
    return;
  }
  $('#payments-table').innerHTML = `<table class="data-table">
    <thead><tr><th>Date</th><th>Élève</th><th>Motif</th><th>Méthode</th><th>Montant</th><th>N° reçu</th><th></th></tr></thead>
    <tbody>${filtered.map(payment => paymentRow(payment, false)).join('')}</tbody>
  </table>`;
}

function updateGradeStudentOptions() {
  const select = $('#grade-student-select');
  if (!select) return;
  const current = select.value || selectedGradeStudent;
  select.innerHTML = state.students.length
    ? state.students.map(student => `<option value="${escapeHTML(student.id)}">${escapeHTML(fullName(student))} · ${escapeHTML(student.className)}</option>`).join('')
    : '<option value="">Aucun élève</option>';
  if (state.students.some(student => student.id === current)) select.value = current;
  else select.value = state.students[0]?.id || '';
  selectedGradeStudent = select.value;
}

function gradeRecords(studentId, term) {
  return state.grades.filter(grade => grade.studentId === studentId && grade.term === term)
    .sort((a, b) => String(a.subject).localeCompare(String(b.subject), 'fr') || String(a.date).localeCompare(String(b.date)));
}

function calculateAverage(records) {
  const maximum = records.reduce((sum, grade) => sum + Number(grade.maximum || 0), 0);
  const score = records.reduce((sum, grade) => sum + Number(grade.score || 0), 0);
  return maximum > 0 ? (score / maximum) * 20 : null;
}

function renderGrades() {
  const termSelect = $('#grade-term-select');
  if (termSelect) {
    if (TERMS.includes(selectedTerm)) termSelect.value = selectedTerm;
    selectedTerm = termSelect.value || TERMS[0];
  }
  updateGradeStudentOptions();
  const student = getStudent(selectedGradeStudent);
  const averageElement = $('#grade-average');
  if (!student) {
    averageElement.innerHTML = '<span>Aucune donnée élève</span>';
    $('#grades-table').innerHTML = emptyTable('Aucun élève disponible', 'Ajoute un élève avant de saisir une note.', 5);
    return;
  }
  const records = gradeRecords(student.id, selectedTerm);
  const average = calculateAverage(records);
  averageElement.innerHTML = `<span>Moyenne indicative</span><strong>${average === null ? '—' : `${formatDecimal(average)} / 20`}</strong><small>${records.length} note${records.length === 1 ? '' : 's'}</small>`;
  if (!records.length) {
    $('#grades-table').innerHTML = emptyTable('Aucune note pour cette période', 'Saisis une évaluation pour afficher l’aperçu.', 5);
    return;
  }
  $('#grades-table').innerHTML = `<table class="data-table">
    <thead><tr><th>Matière</th><th>Évaluation</th><th>Date</th><th>Note obtenue</th><th>Résultat / 20</th></tr></thead>
    <tbody>${records.map(grade => {
      const normalized = Number(grade.maximum) > 0 ? Number(grade.score) / Number(grade.maximum) * 20 : 0;
      return `<tr><td class="amount-strong">${escapeHTML(grade.subject)}</td><td>${escapeHTML(grade.assessment || 'Évaluation')}</td><td>${escapeHTML(formatDate(grade.date))}</td><td>${escapeHTML(formatDecimal(Number(grade.score), 2))} / ${escapeHTML(formatDecimal(Number(grade.maximum), 2))}</td><td class="grade-score">${escapeHTML(formatDecimal(normalized))} / 20</td></tr>`;
    }).join('')}</tbody>
  </table>`;
}

function renderAll() {
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#today-label').textContent = today.charAt(0).toLocaleUpperCase('fr-FR') + today.slice(1);
  $('#nav-student-count').textContent = String(state.students.length);
  renderDashboard();
  renderStudents();
  renderPayments();
  renderGrades();
  setView(currentView);
}

function openModal(title, description, body, extraClass = '') {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-overlay" data-action="close-modal">
    <section class="modal-dialog ${extraClass}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="modal-header"><div><h2 id="modal-title">${escapeHTML(title)}</h2><p>${escapeHTML(description)}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Fermer">×</button></header>
      ${body}
    </section>
  </div>`;
  document.body.classList.add('modal-open');
  const firstInput = $('input:not([type="hidden"]), select', root);
  if (firstInput) setTimeout(() => firstInput.focus(), 30);
}

function closeModal() {
  $('#modal-root').replaceChildren();
  document.body.classList.remove('modal-open');
}

function openStudentForm() {
  const classes = [...new Set([...state.students.map(student => student.className).filter(Boolean), '1re A', '2e A', '3e A', '4e A', '5e A', '6e A'])]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const body = `<form class="modal-form" data-form="student" novalidate>
    <div class="form-grid">
      <div class="form-field"><label for="student-first">Prénom *</label><input id="student-first" name="firstName" required maxlength="60" autocomplete="off" placeholder="Ex. Aline"></div>
      <div class="form-field"><label for="student-last">Nom *</label><input id="student-last" name="lastName" required maxlength="60" autocomplete="off" placeholder="Ex. Kasereka"></div>
      <div class="form-field"><label for="student-class">Classe *</label><select id="student-class" name="className" required>${classes.map(item => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join('')}<option value="Autre">Autre</option></select></div>
      <div class="form-field"><label for="student-fee">Frais annuels déclarés (USD) *</label><input id="student-fee" name="annualFee" type="number" min="0" step="0.01" required value="0"></div>
      <div class="form-field"><label for="student-guardian">Responsable (facultatif)</label><input id="student-guardian" name="guardian" maxlength="80" autocomplete="off" placeholder="Nom du responsable"></div>
      <div class="form-field"><label for="student-phone">Téléphone (facultatif)</label><input id="student-phone" name="guardianPhone" type="tel" maxlength="30" autocomplete="off" placeholder="À saisir seulement si nécessaire"></div>
      <div class="form-field full"><span class="form-help">Le matricule de démonstration sera généré automatiquement. Les montants et données restent dans ce navigateur.</span></div>
      <div class="form-field full"><div class="inline-warning">Prototype local : n’utilise pas les vraies coordonnées d’un enfant ou d’un parent.</div></div>
    </div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Annuler</button><button class="button button-primary" type="submit">Ajouter l’élève</button></div>
  </form>`;
  openModal('Nouvelle inscription', 'Ajoute un élève fictif au répertoire de démonstration.', body);
}

function openPaymentForm(preselectedStudentId = '') {
  if (!state.students.length) {
    showToast('Ajoute d’abord un élève à la démo.', true);
    setView('students');
    return;
  }
  const selected = state.students.some(student => student.id === preselectedStudentId) ? preselectedStudentId : state.students[0].id;
  const body = `<form class="modal-form" data-form="payment" novalidate>
    <div class="form-grid">
      <div class="form-field full"><label for="payment-student">Élève *</label><select id="payment-student" name="studentId" required>${state.students.map(student => `<option value="${escapeHTML(student.id)}" ${student.id === selected ? 'selected' : ''}>${escapeHTML(fullName(student))} · ${escapeHTML(student.className)}</option>`).join('')}</select></div>
      <div class="form-field"><label for="payment-category">Motif *</label><select id="payment-category" name="category" required>${FEE_CATEGORIES.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join('')}</select></div>
      <div class="form-field"><label for="payment-amount">Montant (USD) *</label><input id="payment-amount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></div>
      <div class="form-field"><label for="payment-date">Date *</label><input id="payment-date" name="date" type="date" required value="${localISODate()}"></div>
      <div class="form-field"><label for="payment-method">Méthode *</label><select id="payment-method" name="method" required>${PAYMENT_METHODS.map(method => `<option value="${escapeHTML(method)}">${escapeHTML(method)}</option>`).join('')}</select></div>
      <div class="form-field full"><label for="payment-reference">Référence de transaction (facultatif)</label><input id="payment-reference" name="reference" maxlength="80" autocomplete="off" placeholder="Référence saisie manuellement, si applicable"><span class="form-help">Choisir M-Pesa/Airtel Money et saisir une référence ne vérifie ni n’envoie un paiement.</span></div>
      <div class="form-field full"><div class="inline-warning">Le reçu généré est une maquette imprimable, pas un reçu fiscal officiel.</div></div>
    </div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Annuler</button><button class="button button-primary" type="submit">Enregistrer dans la démo</button></div>
  </form>`;
  openModal('Enregistrer un paiement', 'Saisie manuelle pour tester le suivi des frais.', body);
}

function nextReceiptNumber() {
  const year = new Date().getFullYear();
  const sequence = state.payments.length + 1;
  return `DEMO-R-${year}-${String(sequence).padStart(4, '0')}`;
}

function openReceipt(paymentId) {
  const payment = state.payments.find(item => item.id === paymentId);
  if (!payment) return;
  const student = getStudent(payment.studentId);
  const receiptNo = payment.receiptNumber || 'DEMO';
  const body = `<div class="receipt-content">
    <div class="print-sheet" id="print-sheet">
      <div class="print-brand"><div><h2>${escapeHTML(state.school.name)}</h2><p>Année scolaire ${escapeHTML(state.school.schoolYear || SCHOOL_YEAR)}</p></div><div><div class="print-doc-label">Reçu de paiement</div><div class="print-number">N° ${escapeHTML(receiptNo)}</div></div></div>
      <div class="print-warning">DOCUMENT DE DÉMONSTRATION — NON OFFICIEL · Paiement non vérifié par un opérateur</div>
      <div class="print-details">
        <div class="print-detail"><span>Élève</span><strong>${escapeHTML(student ? fullName(student) : 'Élève archivé')}</strong></div>
        <div class="print-detail"><span>Matricule</span><strong>${escapeHTML(student?.matricule || '—')}</strong></div>
        <div class="print-detail"><span>Classe</span><strong>${escapeHTML(student?.className || '—')}</strong></div>
        <div class="print-detail"><span>Date</span><strong>${escapeHTML(formatDate(payment.date))}</strong></div>
        <div class="print-detail"><span>Motif</span><strong>${escapeHTML(payment.category || 'Autre')}</strong></div>
        <div class="print-detail"><span>Méthode saisie</span><strong>${escapeHTML(payment.method || 'Autre')}</strong></div>
        <div class="print-detail"><span>Référence saisie</span><strong>${escapeHTML(payment.reference || 'Non renseignée')}</strong></div>
      </div>
      <div class="print-amount-box"><span>Montant enregistré (USD)</span><strong>${escapeHTML(formatMoney(payment.amount))}</strong></div>
      <div class="print-signatures"><div>Signature du caissier</div><div>Signature du responsable</div></div>
      <div class="print-footer">Cette impression provient d'une maquette locale. Elle ne certifie pas la réception effective des fonds et ne remplace pas les documents officiels de l'établissement.</div>
    </div>
    <div class="form-actions no-print"><button class="button button-secondary" type="button" data-action="close-modal">Fermer</button><button class="button button-primary" type="button" data-action="print-current">Imprimer / PDF</button></div>
  </div>`;
  openModal('Aperçu du reçu', 'Reçu fictif à des fins de démonstration uniquement.', body, 'receipt-modal');
}

function openGradeForm() {
  if (!state.students.length) {
    showToast('Ajoute d’abord un élève à la démo.', true);
    setView('students');
    return;
  }
  const students = [...state.students].sort((a, b) => fullName(a).localeCompare(fullName(b), 'fr'));
  const body = `<form class="modal-form" data-form="grade" novalidate>
    <div class="form-grid">
      <div class="form-field full"><label for="grade-student">Élève *</label><select id="grade-student" name="studentId" required>${students.map(student => `<option value="${escapeHTML(student.id)}" ${student.id === selectedGradeStudent ? 'selected' : ''}>${escapeHTML(fullName(student))} · ${escapeHTML(student.className)}</option>`).join('')}</select></div>
      <div class="form-field"><label for="grade-term">Période *</label><select id="grade-term" name="term">${TERMS.map(term => `<option ${term === selectedTerm ? 'selected' : ''}>${escapeHTML(term)}</option>`).join('')}</select></div>
      <div class="form-field"><label for="grade-date">Date *</label><input id="grade-date" name="date" type="date" required value="${localISODate()}"></div>
      <div class="form-field"><label for="grade-subject">Matière *</label><input id="grade-subject" name="subject" maxlength="60" required placeholder="Ex. Français"></div>
      <div class="form-field"><label for="grade-assessment">Évaluation</label><input id="grade-assessment" name="assessment" maxlength="60" placeholder="Ex. Interrogation 1"></div>
      <div class="form-field"><label for="grade-score">Note obtenue *</label><input id="grade-score" name="score" type="number" min="0" step="0.01" required placeholder="0"></div>
      <div class="form-field"><label for="grade-maximum">Note maximale *</label><input id="grade-maximum" name="maximum" type="number" min="0.01" step="0.01" required value="20"></div>
      <div class="form-field full"><div class="inline-warning">Le calcul est un aperçu simple. La direction doit valider les coefficients et les règles de bulletin propres à l’école.</div></div>
    </div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Annuler</button><button class="button button-primary" type="submit">Enregistrer la note</button></div>
  </form>`;
  openModal('Saisir une note', 'Ajoute une évaluation fictive à un élève.', body);
}

function openStudentDetails(studentId) {
  const student = getStudent(studentId);
  if (!student) return;
  const paid = studentPaid(student.id);
  const balance = studentBalance(student);
  const body = `<div class="receipt-content">
    <div class="print-details">
      <div class="print-detail"><span>Élève</span><strong>${escapeHTML(fullName(student))}</strong></div>
      <div class="print-detail"><span>Matricule démo</span><strong>${escapeHTML(student.matricule || '—')}</strong></div>
      <div class="print-detail"><span>Classe</span><strong>${escapeHTML(student.className || '—')}</strong></div>
      <div class="print-detail"><span>Statut</span><strong>${escapeHTML(student.status || 'Actif')}</strong></div>
      <div class="print-detail"><span>Frais annuels déclarés</span><strong>${escapeHTML(formatMoney(student.annualFee))}</strong></div>
      <div class="print-detail"><span>Montant saisi</span><strong>${escapeHTML(formatMoney(paid))}</strong></div>
      <div class="print-detail"><span>Solde indicatif</span><strong>${escapeHTML(formatMoney(balance))}</strong></div>
      <div class="print-detail"><span>Responsable (fictif)</span><strong>${escapeHTML(student.guardian || 'Non renseigné')}</strong></div>
    </div>
    <div class="inline-warning">Informations de démonstration locales. Pas de sauvegarde sécurisée.</div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Fermer</button><button class="button button-primary" type="button" data-action="open-payment" data-student-id="${escapeHTML(student.id)}">Enregistrer un paiement</button></div>
  </div>`;
  openModal('Fiche élève (démo)', 'Aperçu des informations et frais de démonstration.', body);
}

function reportRowsFor(studentId, term) {
  const records = gradeRecords(studentId, term);
  const bySubject = new Map();
  records.forEach(grade => {
    const key = String(grade.subject || 'Autre').trim();
    const current = bySubject.get(key) || { subject: key, score: 0, maximum: 0, assessments: 0 };
    current.score += Number(grade.score || 0);
    current.maximum += Number(grade.maximum || 0);
    current.assessments += 1;
    bySubject.set(key, current);
  });
  return [...bySubject.values()].sort((a, b) => a.subject.localeCompare(b.subject, 'fr')).map(item => ({
    ...item,
    average: item.maximum > 0 ? item.score / item.maximum * 20 : 0
  }));
}

function openReportCard() {
  const student = getStudent(selectedGradeStudent);
  if (!student) {
    showToast('Sélectionne un élève pour préparer un aperçu.', true);
    return;
  }
  const rows = reportRowsFor(student.id, selectedTerm);
  const records = gradeRecords(student.id, selectedTerm);
  const average = calculateAverage(records);
  const body = `<div class="receipt-content">
    <div class="print-sheet" id="print-sheet">
      <div class="print-brand"><div><h2>${escapeHTML(state.school.name)}</h2><p>Année scolaire ${escapeHTML(state.school.schoolYear || SCHOOL_YEAR)}</p></div><div><div class="print-doc-label">Relevé de résultats</div><div class="print-number">${escapeHTML(selectedTerm)}</div></div></div>
      <div class="print-warning">APERÇU DE DÉMONSTRATION — NON OFFICIEL · À valider par la direction</div>
      <div class="print-details">
        <div class="print-detail"><span>Élève</span><strong>${escapeHTML(fullName(student))}</strong></div>
        <div class="print-detail"><span>Matricule démo</span><strong>${escapeHTML(student.matricule || '—')}</strong></div>
        <div class="print-detail"><span>Classe</span><strong>${escapeHTML(student.className || '—')}</strong></div>
        <div class="print-detail"><span>Période</span><strong>${escapeHTML(selectedTerm)}</strong></div>
      </div>
      ${rows.length ? `<table class="report-table"><thead><tr><th>Matière</th><th>Moyenne / 20</th><th>Évaluations saisies</th></tr></thead><tbody>${rows.map(row => `<tr><td>${escapeHTML(row.subject)}</td><td>${escapeHTML(formatDecimal(row.average))} / 20</td><td>${escapeHTML(String(row.assessments))}</td></tr>`).join('')}</tbody></table>
      <div class="report-average"><span>Moyenne indicative de la période</span><strong>${average === null ? '—' : `${escapeHTML(formatDecimal(average))} / 20`}</strong></div>` : emptyTable('Aucune note saisie', 'Aucun résultat ne peut être calculé pour cette période.', 3)}
      <div class="print-signatures"><div>Enseignant(e)</div><div>Direction</div></div>
      <div class="print-footer">Aperçu produit par une maquette. Les règles de calcul, coefficients, appréciations et mentions officielles doivent être validés par l'établissement.</div>
    </div>
    <div class="form-actions no-print"><button class="button button-secondary" type="button" data-action="close-modal">Fermer</button><button class="button button-primary" type="button" data-action="print-current">Imprimer / PDF</button></div>
  </div>`;
  openModal('Aperçu du relevé', 'Ce document ne constitue pas un bulletin officiel.', body, 'receipt-modal');
}

function downloadStudentsCSV() {
  const rows = [['Matricule démo', 'Prénom', 'Nom', 'Classe', 'Responsable (démo)', 'Frais annuels USD', 'Paiements saisis USD', 'Solde indicatif USD']];
  state.students.forEach(student => rows.push([
    student.matricule || '', student.firstName || '', student.lastName || '', student.className || '',
    student.guardian || '', Number(student.annualFee || 0).toFixed(2), studentPaid(student.id).toFixed(2), studentBalance(student).toFixed(2)
  ]));
  const csv = '\uFEFF' + rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'klaso-eleves-demo.csv';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Export CSV de démonstration téléchargé.');
}

function handleStudentSubmit(form) {
  const data = new FormData(form);
  const firstName = String(data.get('firstName') || '').trim();
  const lastName = String(data.get('lastName') || '').trim();
  const className = String(data.get('className') || '').trim();
  const annualFeeRaw = String(data.get('annualFee') || '').trim();
  const annualFee = Number(annualFeeRaw);
  if (!firstName || !lastName || !className || !annualFeeRaw || !Number.isFinite(annualFee) || annualFee < 0) {
    showToast('Vérifie le prénom, le nom, la classe et les frais saisis.', true);
    return;
  }
  const sequence = state.students.length + 1;
  const matricule = `DEMO-${String(sequence).padStart(3, '0')}`;
  const student = {
    id: `ST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    matricule,
    firstName,
    lastName,
    className,
    guardian: String(data.get('guardian') || '').trim(),
    guardianPhone: String(data.get('guardianPhone') || '').trim(),
    annualFee,
    status: 'Actif'
  };
  state.students.push(student);
  saveState();
  closeModal();
  renderAll();
  showToast(`${fullName(student)} a été ajouté à la démo.`);
}

function handlePaymentSubmit(form) {
  const data = new FormData(form);
  const studentId = String(data.get('studentId') || '');
  const amount = Number(data.get('amount'));
  const date = String(data.get('date') || '');
  if (!getStudent(studentId) || !Number.isFinite(amount) || amount <= 0 || !date) {
    showToast('Sélectionne un élève, un montant supérieur à zéro et une date valide.', true);
    return;
  }
  const payment = {
    id: `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    receiptNumber: nextReceiptNumber(),
    studentId,
    date,
    category: String(data.get('category') || 'Autre'),
    amount,
    method: String(data.get('method') || 'Autre'),
    reference: String(data.get('reference') || '').trim()
  };
  state.payments.push(payment);
  saveState();
  renderAll();
  openReceipt(payment.id);
  showToast('Paiement ajouté à la démonstration — aucune transaction opérateur n’a été vérifiée.');
}

function handleGradeSubmit(form) {
  const data = new FormData(form);
  const studentId = String(data.get('studentId') || '');
  const subject = String(data.get('subject') || '').trim();
  const score = Number(data.get('score'));
  const maximum = Number(data.get('maximum'));
  const date = String(data.get('date') || '');
  if (!getStudent(studentId) || !subject || !Number.isFinite(score) || !Number.isFinite(maximum) || maximum <= 0 || score < 0 || score > maximum || !date) {
    showToast('Vérifie les champs : la note doit être comprise entre zéro et le maximum.', true);
    return;
  }
  const grade = {
    id: `GR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    term: String(data.get('term') || TERMS[0]),
    subject,
    assessment: String(data.get('assessment') || '').trim() || 'Évaluation',
    score,
    maximum,
    date
  };
  state.grades.push(grade);
  selectedGradeStudent = studentId;
  selectedTerm = grade.term;
  saveState();
  closeModal();
  renderAll();
  setView('grades');
  showToast('Note ajoutée à la démonstration.');
}

function resetDemo() {
  const confirmed = window.confirm('Réinitialiser la démo ? Les changements enregistrés dans ce navigateur seront effacés et les données fictives seront rechargées.');
  if (!confirmed) return;
  state = demoData();
  selectedGradeStudent = state.students[0]?.id || '';
  selectedTerm = TERMS[0];
  try { localStorage.removeItem(STORAGE_KEY); } catch (error) { console.warn(error); }
  closeModal();
  renderAll();
  showToast('La démonstration a été réinitialisée.');
}

document.addEventListener('click', event => {
  const viewTrigger = event.target.closest('[data-view], [data-view-link]');
  if (viewTrigger) {
    event.preventDefault();
    setView(viewTrigger.dataset.view || viewTrigger.dataset.viewLink);
    return;
  }

  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const action = trigger.dataset.action;
  switch (action) {
    case 'add-student': openStudentForm(); break;
    case 'open-payment':
      closeModal();
      openPaymentForm(trigger.dataset.studentId || '');
      break;
    case 'add-grade': openGradeForm(); break;
    case 'view-student': openStudentDetails(trigger.dataset.id); break;
    case 'reprint-receipt': openReceipt(trigger.dataset.id); break;
    case 'print-report': openReportCard(); break;
    case 'print-current': window.print(); break;
    case 'export-students': downloadStudentsCSV(); break;
    case 'reset-demo': resetDemo(); break;
    case 'close-modal':
      if (trigger.classList.contains('modal-overlay') && event.target !== trigger) return;
      closeModal();
      break;
    default: break;
  }
});

document.addEventListener('submit', event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === 'student') handleStudentSubmit(form);
  if (form.dataset.form === 'payment') handlePaymentSubmit(form);
  if (form.dataset.form === 'grade') handleGradeSubmit(form);
});

document.addEventListener('input', event => {
  if (event.target.id === 'student-search') renderStudents();
});

document.addEventListener('change', event => {
  if (event.target.id === 'class-filter') renderStudents();
  if (event.target.id === 'payment-method-filter') renderPayments();
  if (event.target.id === 'grade-student-select') {
    selectedGradeStudent = event.target.value;
    renderGrades();
  }
  if (event.target.id === 'grade-term-select') {
    selectedTerm = event.target.value;
    renderGrades();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#modal-root .modal-overlay')) closeModal();
});

renderAll();
