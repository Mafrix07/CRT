document.addEventListener('DOMContentLoaded', function () {

    /* ---------- AOS INIT ---------- */
    if (typeof AOS !== 'undefined') {
        AOS.init({ duration: 800, easing: 'ease-out-cubic', once: true, offset: 80 });
    }

    /* ---------- PRELOADER ---------- */
    var preloader = document.getElementById('preloader');
    if (preloader) {
        window.addEventListener('load', function () {
            setTimeout(function () { preloader.classList.add('hide'); }, 350);
        });
        setTimeout(function () { preloader.classList.add('hide'); }, 2200);
    }

    /* ---------- SCROLL TO TOP + PROGRESS RING ---------- */
    var scrollTopBtn = document.getElementById('scrollTop');
    var nav = document.getElementById('mainNav');
    var progressCircle = scrollTopBtn ? scrollTopBtn.querySelector('.progress') : null;
    var circumference = 0;

    if (scrollTopBtn && progressCircle) {
        var radius = 23;
        circumference = 2 * Math.PI * radius;
        progressCircle.style.strokeDasharray = circumference;
        progressCircle.style.strokeDashoffset = circumference;

        function scrollToTopHandler() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
        scrollTopBtn.addEventListener('click', scrollToTopHandler);
        scrollTopBtn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollToTopHandler(); }
        });
    }

    function updateScrollProgress() {
        if (!scrollTopBtn || !progressCircle) return;
        var scrollTop = window.scrollY;
        var docHeight = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docHeight > 0 ? scrollTop / docHeight : 0;
        progressCircle.style.strokeDashoffset = circumference - pct * circumference;
        if (scrollTop > 400) scrollTopBtn.classList.add('show');
        else scrollTopBtn.classList.remove('show');
    }

    function onScroll() {
        if (nav) {
            if (window.scrollY > 40) nav.classList.add('scrolled');
            else nav.classList.remove('scrolled');
        }
        updateScrollProgress();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- COLLAPSE MOBILE MENU ON LINK CLICK ---------- */
    document.querySelectorAll('#navMenu .nav-link').forEach(function (link) {
        link.addEventListener('click', function () {
            var collapseEl = document.getElementById('navMenu');
            if (collapseEl && typeof bootstrap !== 'undefined') {
                var bsCollapse = bootstrap.Collapse.getInstance(collapseEl);
                if (bsCollapse) bsCollapse.hide();
            }
        });
    });

    /* ---------- ANIMATED COUNTERS ---------- */
    var counters = document.querySelectorAll('.counter');
    var counted = new WeakSet();
    function animateCounter(el) {
        var target = parseInt(el.getAttribute('data-target'), 10);
        if (isNaN(target)) return;
        var duration = 1600;
        var startTime = null;
        function step(ts) {
            if (!startTime) startTime = ts;
            var progress = Math.min((ts - startTime) / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            var value = Math.floor(eased * target);
            el.textContent = value.toLocaleString('fr-FR');
            if (progress < 1) requestAnimationFrame(step);
            else el.textContent = target.toLocaleString('fr-FR');
        }
        requestAnimationFrame(step);
    }
    if (counters.length > 0) {
        var counterObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting && !counted.has(entry.target)) {
                    counted.add(entry.target);
                    animateCounter(entry.target);
                }
            });
        }, { threshold: 0.4 });
        counters.forEach(function (c) { counterObserver.observe(c); });
    }

    /* ---------- PROGRESS BARS ---------- */
    var progressBars = document.querySelectorAll('.cause-progress-fill');
    if (progressBars.length > 0) {
        var progressObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    var el = entry.target;
                    el.style.width = el.getAttribute('data-progress') + '%';
                    progressObserver.unobserve(el);
                }
            });
        }, { threshold: 0.3 });
        progressBars.forEach(function (bar) { progressObserver.observe(bar); });
    }

    /* ---------- MOUSE-FOLLOW GLOW IN HERO ---------- */
    var heroGlow = document.querySelector('.hero-glow');
    var heroSection = document.querySelector('.hero');
    if (heroSection && heroGlow && window.matchMedia('(pointer:fine)').matches) {
        heroSection.addEventListener('mousemove', function (e) {
            var rect = heroSection.getBoundingClientRect();
            var x = e.clientX - rect.left;
            var y = e.clientY - rect.top;
            heroGlow.style.transform = 'translate(' + (x - 260) * 0.15 + 'px,' + (y - 260) * 0.15 + 'px)';
        });
    }

    /* ---------- CONTACT FORM (CRT) ---------- */
    var form = document.getElementById('contactForm');
    var status = document.getElementById('formStatus');
    if (form && status) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }
            status.innerHTML = '<div class="alert alert-success mt-2 mb-0" style="border-radius:12px;"><i class="bi bi-check-circle-fill me-2"></i>Votre message a bien été transmis aux services de la CRT. Nous vous répondrons dans les meilleurs délais.</div>';
            form.reset();
            form.classList.remove('was-validated');
        });
    }

    /* ---------- INIT ACTUARIAL SIMULATOR IF PRESENT ---------- */
    if (document.getElementById('actu-indice')) {
        calculerActuariat();
    }

    /* ---------- NEWSLETTER DEMO HANDLER ---------- */
    document.querySelectorAll('.newsletter-input button, .nl-form button').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            var container = btn.closest('.newsletter-input, .nl-form');
            var input = container ? container.querySelector('input[type="email"]') : null;
            if (input && input.value.trim()) {
                e.preventDefault();
                showToast('Inscription confirmée aux communiqués officiels de la CRT.');
                input.value = '';
            }
        });
    });

});


/* ---------- FAQ SEARCH + CATEGORY FILTER ---------- */
var searchInput = document.getElementById('faqSearch');
if (searchInput) {
    var clearBtn = document.getElementById('faqClear');
    var catButtons = document.querySelectorAll('.faq-cat-btn');
    var faqItems = document.querySelectorAll('.faq-item');
    var faqGroups = document.querySelectorAll('.faq-group');
    var emptyState = document.getElementById('faqEmpty');
    var activeCat = 'all';

    function applyFilters() {
        var term = searchInput.value.trim().toLowerCase();
        if (clearBtn) clearBtn.classList.toggle('show', term.length > 0);
        var anyVisible = false;

        faqItems.forEach(function (item) {
            var matchesCat = activeCat === 'all' || item.getAttribute('data-cat') === activeCat;
            var text = item.textContent.toLowerCase();
            var matchesSearch = term === '' || text.indexOf(term) !== -1;
            var visible = matchesCat && matchesSearch;
            item.setAttribute('data-hidden', visible ? 'false' : 'true');
            if (visible) anyVisible = true;
        });

        faqGroups.forEach(function (group) {
            var visibleItems = group.querySelectorAll('.faq-item[data-hidden="false"]');
            group.style.display = visibleItems.length > 0 ? '' : 'none';
        });

        if (emptyState) emptyState.classList.toggle('show', !anyVisible);
    }

    searchInput.addEventListener('input', applyFilters);
    if (clearBtn) {
        clearBtn.addEventListener('click', function () {
            searchInput.value = '';
            applyFilters();
            searchInput.focus();
        });
    }

    catButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            catButtons.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            activeCat = btn.getAttribute('data-cat');
            applyFilters();
        });
    });
}


/* ---------- TOC SCROLLSPY ---------- */
var tocLinks = document.querySelectorAll('#policyToc a');
if (tocLinks.length > 0) {
    var sections = Array.from(tocLinks).map(function (link) {
        return document.getElementById(link.getAttribute('href').substring(1));
    }).filter(Boolean);

    function updateTocActive() {
        if (sections.length === 0) return;
        var scrollPos = window.scrollY + 140;
        var current = sections[0];
        sections.forEach(function (sec) {
            if (sec.offsetTop <= scrollPos) current = sec;
        });
        tocLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + current.id);
        });
    }
    window.addEventListener('scroll', updateTocActive, { passive: true });
    updateTocActive();

    tocLinks.forEach(function (link) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            var target = document.getElementById(link.getAttribute('href').substring(1));
            if (target) window.scrollTo({ top: target.offsetTop - 96, behavior: 'smooth' });
        });
    });
}


/* ---------- REPORT DOWNLOAD (CRT) ---------- */
var reportStatus = document.getElementById('reportStatus');
if (reportStatus) {
    document.querySelectorAll('.btn-report').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var name = btn.getAttribute('data-report');
            reportStatus.innerHTML = '<div class="alert alert-primary d-inline-flex align-items-center gap-2 mb-0" style="border-radius:12px;"><i class="bi bi-check-circle-fill"></i>Document <strong>' + name + '</strong> prêt — disponible aux guichets CRT et sur crt.tg.</div>';
            showToast('Document sélectionné : ' + name);
        });
    });
}


/* ============================================
   CRT PORTAL INTERACTIVE FUNCTIONS
============================================ */

/* Accessibilité */
function setFontSize(size) {
    var body = document.body;
    var btnLarge = document.getElementById('btn-font-large');
    var btnNormal = document.getElementById('btn-font-normal');
    if (size === 'large') {
        body.classList.add('font-large');
        if (btnLarge) btnLarge.classList.add('active');
        if (btnNormal) btnNormal.classList.remove('active');
    } else {
        body.classList.remove('font-large');
        if (btnNormal) btnNormal.classList.add('active');
        if (btnLarge) btnLarge.classList.remove('active');
    }
}

function toggleContrast() {
    document.body.classList.toggle('high-contrast');
}

/* Guichet Express */
function verifierPension(e) {
    e.preventDefault();
    var inputEl = document.getElementById('input-matricule');
    var resultBlock = document.getElementById('statut-pension-result');
    var matriculeSpan = document.getElementById('res-matricule');
    if (!inputEl || !resultBlock || !matriculeSpan) return;
    var val = inputEl.value.trim();
    if (val) {
        matriculeSpan.textContent = val.toUpperCase();
        resultBlock.classList.remove('d-none');
        showToast('Dossier trouvé : statut valide pour ' + val.toUpperCase());
    }
}

/* Onglets Démarches */
function switchGovProfile(profileKey, btn) {
    document.querySelectorAll('.crt-profile-tab').forEach(function (b) {
        b.classList.remove('active');
    });
    if (btn) btn.classList.add('active');
    document.querySelectorAll('.gov-profile-panel').forEach(function (panel) {
        panel.classList.add('d-none');
    });
    var active = document.getElementById('gov-profil-' + profileKey);
    if (active) active.classList.remove('d-none');
}

/* Simulateur de pension de retraite
   Paramètres repris de la page « Nos services » de caissederetraites.tg.
   À FAIRE VALIDER par la Direction des Prestations : la page publie la formule
   « indice x point indiciaire x (années x 2) / 100 » mais mentionne aussi
   « 2,5 % par annuité ». */
var CRT_POINT_INDICE = 2331;        // valeur annuelle du point d'indice (F CFA)
var CRT_TAUX_PAR_ANNEE = 2;         // % par année de service (formule publiée)
var CRT_MAJORATION_ENFANT = 17912;  // F CFA par an et par enfant
var CRT_ENFANTS_MAX = 4;

function calculerActuariat() {
    var indiceEl = document.getElementById('actu-indice');
    var anneesEl = document.getElementById('actu-annees');
    var enfantsEl = document.getElementById('actu-enfants');
    if (!indiceEl || !anneesEl) return;

    var indice = parseInt(indiceEl.value, 10);
    var annees = parseInt(anneesEl.value, 10);
    var enfants = enfantsEl ? (parseInt(enfantsEl.value, 10) || 0) : 0;

    var fmt = function (n) { return Math.round(n).toLocaleString('fr-FR'); };
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };

    set('label-actu-annees', annees + ' ans');

    if (!(indice > 0)) {
        set('actu-res-mensuel', '—');
        set('actu-res-annuel', '—');
        set('actu-res-majoration', '—');
        set('actu-res-taux', '—');
        return;
    }

    var taux = annees * CRT_TAUX_PAR_ANNEE;
    var base = indice * CRT_POINT_INDICE * taux / 100;
    var majoration = Math.min(Math.max(enfants, 0), CRT_ENFANTS_MAX) * CRT_MAJORATION_ENFANT;
    var annuel = base + majoration;

    set('actu-res-mensuel', fmt(annuel / 12));
    set('actu-res-annuel', fmt(annuel) + ' F CFA');
    set('actu-res-majoration', fmt(majoration) + ' F CFA / an');
    set('actu-res-taux', String(taux).replace('.', ',') + ' %');
}

/* Filtre Actualités & Blog */
function filtrerGovNews(cat, btn) {
    document.querySelectorAll('.crt-news-filter-btn, .blog-filter button').forEach(function (b) {
        b.classList.remove('active');
    });
    if (btn) btn.classList.add('active');
    document.querySelectorAll('.gov-news-card').forEach(function (card) {
        var cardCat = card.getAttribute('data-news-cat');
        if (cat === 'all' || cardCat === cat) {
            card.classList.remove('d-none');
        } else {
            card.classList.add('d-none');
        }
    });
}

/* Modales BIOSECU & Communiqués */
function openBiosecuModal() {
    var badge = document.getElementById('crtModalBadge');
    var title = document.getElementById('crtModalTitle');
    var body = document.getElementById('crtModalBody');
    var cta = document.getElementById('crtModalCta');
    var modalEl = document.getElementById('crtInfoModal');
    if (badge) badge.textContent = 'BIOSECU-CRT';
    if (title) title.textContent = 'Contrôle de vie biométrique';
    if (body) body.textContent = "Vous allez être redirigé vers l'interface biométrique officielle de la CRT (crt.tg). Parcours : 1) Numéro de pension → 2) Code SMS → 3) Photo pièce d'identité + selfie → 4) Récépissé électronique. Campagne ouverte jusqu'au 16 février 2027.";
    if (cta) cta.classList.remove('d-none');
    if (modalEl && typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
}

function openArticleModal(titleText, contentText) {
    var badge = document.getElementById('crtModalBadge');
    var title = document.getElementById('crtModalTitle');
    var body = document.getElementById('crtModalBody');
    var cta = document.getElementById('crtModalCta');
    var modalEl = document.getElementById('crtInfoModal');
    if (badge) badge.textContent = 'Communiqué Officiel CRT';
    if (title) title.textContent = titleText;
    if (body) body.textContent = contentText;
    if (cta) cta.classList.add('d-none');
    if (modalEl && typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
}

/* Toast Notification */
var toastTimer = null;
function showToast(msg) {
    var toast = document.getElementById('crtToast');
    var textEl = document.getElementById('crtToastText');
    if (!toast || !textEl) return;
    textEl.textContent = msg;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.remove('show');
    }, 3500);
}


/* ============================================
   ACCESSIBILITÉ CRT — TAILLE DE TEXTE (A / A+)
============================================ */
function setFontSize(mode) {
  var html = document.documentElement;
  var btnNormal = document.getElementById('btn-font-normal');
  var btnLarge = document.getElementById('btn-font-large');
  if (mode === 'large') {
    html.classList.add('font-size-lg');
    if (btnLarge) btnLarge.classList.add('active');
    if (btnNormal) btnNormal.classList.remove('active');
    try { localStorage.setItem('crt_font_size', 'large'); } catch (e) {}
  } else {
    html.classList.remove('font-size-lg');
    if (btnNormal) btnNormal.classList.add('active');
    if (btnLarge) btnLarge.classList.remove('active');
    try { localStorage.setItem('crt_font_size', 'normal'); } catch (e) {}
  }
}

document.addEventListener('DOMContentLoaded', function () {
  try {
    if (localStorage.getItem('crt_font_size') === 'large') {
      setFontSize('large');
    }
  } catch (e) {}
});

/* Compte à rebours de l'enrôlement BIOSECU (date du communiqué du 15 novembre 2026) */
(function () {
    var els = document.querySelectorAll('.crt-countdown[data-deadline]');
    if (!els.length) return;
    function update() {
        els.forEach(function (el) {
            var end = new Date(el.getAttribute('data-deadline'));
            var days = Math.ceil((end - new Date()) / 86400000);
            if (isNaN(days)) return;
            el.textContent = days > 1 ? 'Plus que ' + days + ' jours'
                           : days === 1 ? 'Dernier jour'
                           : 'Enrôlement clôturé';
            el.hidden = false;
        });
    }
    update();
    setInterval(update, 3600000);
})();
