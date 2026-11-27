// @ts-check
import { initBladeRunnerTheme } from './theme.js';

initBladeRunnerTheme();

/**
 * Progressive enhancement for Follert Creations archival dossier system.
 * Pure CSS handles opening, closing, tabs, paper holes, clip & hover states;
 * JS layers on URL hash sync (#expediente-slug), keyboard arrows/Escape,
 * focus management, and ARIA state updates.
 */
function initFollertCreationsDossiers() {
  const noneRadio = /** @type {HTMLInputElement | null} */ (document.getElementById('dossier-none'));
  const dossierRadios = /** @type {HTMLInputElement[]} */ (
    Array.from(document.querySelectorAll('.dossier-radio[data-slug]'))
  );
  if (!noneRadio || !dossierRadios.length) return;

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @type {Map<string, HTMLInputElement>} */
  const slugMap = new Map();
  dossierRadios.forEach((radio) => {
    const slug = radio.dataset.slug || '';
    if (slug) slugMap.set(slug, radio);
  });

  /** @type {HTMLElement | null} */
  let lastTriggerEl = null;

  /** @param {string | null} activeId */
  const syncAriaAndRail = (activeId) => {
    const allTabs = /** @type {HTMLElement[]} */ (
      Array.from(document.querySelectorAll('[role="tab"][for]'))
    );
    allTabs.forEach((tab) => {
      const targetId = tab.getAttribute('for') || '';
      const isSelected = Boolean(activeId && targetId === activeId);
      tab.setAttribute('aria-selected', String(isSelected));
    });

    if (activeId) {
      const activeRailTab = document.querySelector(`.rail-tab[for="${activeId}"]`);
      if (activeRailTab) {
        activeRailTab.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  };

  /**
   * @param {string} slug
   * @param {{ updateUrl?: boolean; focusSheet?: boolean }} [opts]
   */
  const openDossierBySlug = (slug, opts = {}) => {
    const { updateUrl = true, focusSheet = false } = opts;
    const radio = slugMap.get(slug);
    if (!radio) return false;

    radio.checked = true;
    syncAriaAndRail(radio.id);

    if (updateUrl) {
      const nextHash = `#${slug}`;
      if (window.location.hash !== nextHash) {
        history.pushState({ dossier: slug }, '', nextHash);
      }
    }

    if (focusSheet) {
      const sheet = /** @type {HTMLElement | null} */ (
        document.querySelector(`.dossier-sheet[data-dossier="${slug}"]`)
      );
      const heading = /** @type {HTMLElement | null} */ (sheet?.querySelector('.dossier-title'));
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    return true;
  };

  /** @param {{ updateUrl?: boolean; restoreFocus?: boolean }} [opts] */
  const closeDossier = (opts = {}) => {
    const { updateUrl = true, restoreFocus = false } = opts;
    noneRadio.checked = true;
    syncAriaAndRail(null);

    if (updateUrl && window.location.hash) {
      history.pushState({ dossier: null }, '', window.location.pathname + window.location.search);
    }

    if (restoreFocus && lastTriggerEl && document.contains(lastTriggerEl)) {
      lastTriggerEl.focus({ preventScroll: true });
    }
  };

  const getActiveIndex = () => dossierRadios.findIndex((r) => r.checked);

  /** @param {number} delta */
  const stepDossier = (delta) => {
    const idx = getActiveIndex();
    if (idx < 0) return;
    const nextIdx = (idx + delta + dossierRadios.length) % dossierRadios.length;
    const nextSlug = dossierRadios[nextIdx]?.dataset.slug;
    if (nextSlug) {
      openDossierBySlug(nextSlug, { updateUrl: true, focusSheet: true });
    }
  };

  // Sync URL & ARIA whenever a radio state changes via native <label> click
  noneRadio.addEventListener('change', () => {
    if (noneRadio.checked) {
      syncAriaAndRail(null);
      if (window.location.hash) {
        history.pushState({ dossier: null }, '', window.location.pathname + window.location.search);
      }
    }
  });

  dossierRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const slug = radio.dataset.slug || '';
      syncAriaAndRail(radio.id);
      if (slug && window.location.hash !== `#${slug}`) {
        history.pushState({ dossier: slug }, '', `#${slug}`);
      }
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Track last clicked trigger and enable Enter/Space on focusable <label for="...">
  document.addEventListener('click', (event) => {
    const label = /** @type {HTMLElement | null} */ (
      /** @type {Element | null} */ (event.target)?.closest('label[for]')
    );
    if (!label) return;
    const targetId = label.getAttribute('for') || '';
    if (targetId.startsWith('exp-')) {
      lastTriggerEl = label;
    }
  });

  document.addEventListener('keydown', (event) => {
    const target = /** @type {HTMLElement | null} */ (event.target);

    if ((event.key === 'Enter' || event.key === ' ') && target?.matches('label[for]')) {
      event.preventDefault();
      const targetId = target.getAttribute('for') || '';
      if (targetId === 'dossier-none') {
        closeDossier({ updateUrl: true, restoreFocus: true });
        return;
      }
      if (targetId.startsWith('exp-')) {
        lastTriggerEl = target;
        const radio = /** @type {HTMLInputElement | null} */ (document.getElementById(targetId));
        const slug = radio?.dataset.slug;
        if (slug) openDossierBySlug(slug, { updateUrl: true, focusSheet: true });
      }
      return;
    }

    // Global keyboard shortcuts when an expediente is open
    const activeIdx = getActiveIndex();
    if (activeIdx < 0) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeDossier({ updateUrl: true, restoreFocus: true });
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepDossier(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      stepDossier(-1);
    }
  });

  // Wire Prev/Next buttons inside each sheet topbar
  document.querySelectorAll('[data-dossier-prev]').forEach((btn) => {
    btn.addEventListener('click', () => stepDossier(-1));
  });
  document.querySelectorAll('[data-dossier-next]').forEach((btn) => {
    btn.addEventListener('click', () => stepDossier(1));
  });

  // Hash / browser back-forward navigation sync
  const syncFromHash = () => {
    const raw = window.location.hash.replace(/^#/, '').replace(/^exp-/, '').trim();
    if (raw && slugMap.has(raw)) {
      openDossierBySlug(raw, { updateUrl: false, focusSheet: false });
    } else {
      closeDossier({ updateUrl: false, restoreFocus: false });
    }
  };

  window.addEventListener('hashchange', syncFromHash);
  window.addEventListener('popstate', syncFromHash);

  syncFromHash();
}

initFollertCreationsDossiers();

/** @param {HTMLElement} btn */
function triggerExport(btn) {
  if (!btn) return;
  const originalHtml = btn.innerHTML;
  /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = true;
  btn.innerHTML = `<span class="export-spinner">↻</span> Preparando PDF...`;

  setTimeout(() => {
    window.print();
  }, 120);

  setTimeout(() => {
    btn.innerHTML = originalHtml;
    /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = false;
  }, 1600);
}
/** @type {any} */ (window).triggerExport = triggerExport;