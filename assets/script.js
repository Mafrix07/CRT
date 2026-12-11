/* =========================================================
   Caisse de Retraites du Togo — script de la page d'accueil
   Les autres pages du gabarit utilisent script-legacy.js.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Taille du texte (A- / A / A+) ---------- */
  var root = document.documentElement;
  var fsButtons = document.querySelectorAll('.crt-fontsize button[data-fs]');

  function setFontSize(size) {
    if (size === 'md') root.removeAttribute('data-fs');
    else root.setAttribute('data-fs', size);
    fsButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-fs') === size ? 'true' : 'false');
    });
    try { localStorage.setItem('crt-fs', size); } catch (e) {}
  }
  fsButtons.forEach(function (b) {
    b.addEventListener('click', function () { setFontSize(b.getAttribute('data-fs')); });
  });
  setFontSize(root.getAttribute('data-fs') || 'md');

  /* ---------- Onglets accessibles (parcours et prestations) ---------- */
  function initTabs(list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
    return select;
  }

  var selectors = {};
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var select = initTabs(list);
    list.querySelectorAll('[role="tab"]').forEach(function (t) { selectors[t.id] = select; });
  });

  function openTab(id) {
    var tab = document.getElementById(id);
    if (tab && selectors[id]) selectors[id](tab, false);
  }

  // Liens qui ouvrent directement un onglet : data-tab="tab-remboursement" ou data-journey="3"
  document.querySelectorAll('[data-tab]').forEach(function (a) {
    a.addEventListener('click', function () { openTab(a.getAttribute('data-tab')); });
  });
  document.querySelectorAll('[data-journey]').forEach(function (a) {
    a.addEventListener('click', function () { openTab('etape-' + a.getAttribute('data-journey')); });
  });

  /* ---------- Menu mobile : se referme après un clic ---------- */
  var navMenu = document.getElementById('navMenu');
  if (navMenu && window.bootstrap) {
    navMenu.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (navMenu.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
      });
    });
  }

  /* ---------- Simulateur de pension de retraite ----------
     Paramètres repris de la page « Nos services » de caissederetraites.tg.
     À FAIRE VALIDER par la Direction des Prestations : la page publie la formule
     « indice x point indiciaire x (années x 2) / 100 » mais mentionne aussi
     « 2,5 % par annuité ». */
  var CRT_POINT_INDICE = 2331;        // valeur annuelle du point d'indice (F CFA)
  var CRT_TAUX_PAR_ANNEE = 2;         // % par année de service (formule publiée)
  var CRT_MAJORATION_ENFANT = 17912;  // F CFA par an et par enfant
  var CRT_ENFANTS_MAX = 4;

  var indiceEl = document.getElementById('actu-indice');
  var anneesEl = document.getElementById('actu-annees');
  var enfantsEl = document.getElementById('actu-enfants');

  function fmt(n) { return Math.round(n).toLocaleString('fr-FR'); }
  function setText(id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; }

  function calculer() {
    var indice = parseInt(indiceEl.value, 10);
    var annees = parseInt(anneesEl.value, 10);
    var enfants = parseInt(enfantsEl.value, 10) || 0;

    setText('label-actu-annees', annees + ' ans');

    if (!(indice > 0)) {
      ['actu-res-mensuel', 'actu-res-annuel', 'actu-res-majoration', 'actu-res-taux'].forEach(function (id) { setText(id, '—'); });
      return;
    }

    var taux = annees * CRT_TAUX_PAR_ANNEE;
    var base = indice * CRT_POINT_INDICE * taux / 100;
    var majoration = Math.min(Math.max(enfants, 0), CRT_ENFANTS_MAX) * CRT_MAJORATION_ENFANT;
    var annuel = base + majoration;

    setText('actu-res-mensuel', fmt(annuel / 12));
    setText('actu-res-annuel', fmt(annuel) + ' F CFA');
    setText('actu-res-majoration', fmt(majoration) + ' F CFA / an');
    setText('actu-res-taux', String(taux).replace('.', ',') + ' %');
  }

  if (indiceEl && anneesEl && enfantsEl) {
    [indiceEl, anneesEl, enfantsEl].forEach(function (el) { el.addEventListener('input', calculer); });
    document.getElementById('simulateur-form').addEventListener('submit', function (e) { e.preventDefault(); });
    calculer();
  }

  /* ---------- Compte à rebours de l'enrôlement BIOSECU ----------
     Date du communiqué du 15 novembre 2026. */
  var countdowns = document.querySelectorAll('.crt-countdown[data-deadline]');
  function updateCountdowns() {
    countdowns.forEach(function (el) {
      var end = new Date(el.getAttribute('data-deadline'));
      var days = Math.ceil((end - new Date()) / 86400000);
      if (isNaN(days)) return;
      el.textContent = days > 1 ? 'Plus que ' + days + ' jours'
                     : days === 1 ? 'Dernier jour'
                     : 'Enrôlement clôturé';
      el.hidden = false;
    });
  }
  if (countdowns.length) {
    updateCountdowns();
    setInterval(updateCountdowns, 3600000);
  }
})();
