// @ts-check
import {
  lockBodyScroll,
  unlockBodyScroll,
  trapTabFocus,
  prefersReducedMotion,
  registerOverlay,
  unregisterOverlay,
  isTopOverlay,
} from './overlay-utils.js';

/**
 * @typedef {{
 *   src: string;
 *   alt: string;
 *   caption?: string;
 * }} InspectorImageItem
 */

const OVERLAY_ID = 'image-inspector';

/** @type {HTMLElement | null} */
let overlayEl = null;
/** @type {HTMLImageElement | null} */
let imgEl = null;
/** @type {HTMLElement | null} */
let countEl = null;
/** @type {HTMLButtonElement | null} */
let closeBtn = null;
/** @type {HTMLButtonElement | null} */
let prevBtn = null;
/** @type {HTMLButtonElement | null} */
let nextBtn = null;

/** @type {InspectorImageItem[]} */
let items = [];
let currentIndex = 0;
let initialized = false;
/** @type {HTMLElement | null} */
let lastFocusedEl = null;
let managesScrollLock = false;
/** @type {(() => void) | null} */
let onCloseCallback = null;
let swipeStartX = 0;
let swipeActive = false;

function ensureDom() {
  if (overlayEl) return;

  overlayEl = document.createElement('div');
  overlayEl.id = 'fv-image-inspector';
  overlayEl.className = 'fv-inspector no-print';
  overlayEl.setAttribute('data-surface', 'ink');
  overlayEl.hidden = true;
  overlayEl.setAttribute('aria-hidden', 'true');
  overlayEl.setAttribute('role', 'dialog');
  overlayEl.setAttribute('aria-modal', 'true');
  overlayEl.setAttribute('aria-label', 'Inspector de imagen');

  overlayEl.innerHTML = `
    <div class="fv-inspector__bar">
      <span id="fv-inspector-count" class="fv-meta-tag tabular-nums">01 / 01</span>
      <button type="button" id="fv-inspector-close" class="fv-inspector__close" aria-label="Cerrar inspector">
        <span>Cerrar</span>
        <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5l14 14M19 5 5 19"/></svg></span>
      </button>
    </div>

    <div class="fv-inspector__stage" id="fv-inspector-stage">
      <button type="button" id="fv-inspector-prev" class="fv-inspector__nav fv-inspector__nav--prev" aria-label="Imagen anterior"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
      <figure class="fv-inspector__figure">
        <img id="fv-inspector-img" alt="" decoding="async" />
      </figure>
      <button type="button" id="fv-inspector-next" class="fv-inspector__nav fv-inspector__nav--next" aria-label="Imagen siguiente"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
    </div>
  `;

  document.body.appendChild(overlayEl);

  imgEl = /** @type {HTMLImageElement | null} */ (document.getElementById('fv-inspector-img'));
  countEl = document.getElementById('fv-inspector-count');
  closeBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-inspector-close'));
  prevBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-inspector-prev'));
  nextBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-inspector-next'));
  const stageEl = document.getElementById('fv-inspector-stage');

  closeBtn?.addEventListener('click', closeImageInspector);
  prevBtn?.addEventListener('click', () => stepInspector(-1));
  nextBtn?.addEventListener('click', () => stepInspector(1));
  overlayEl.addEventListener('click', (e) => {
    if (e.target === overlayEl || e.target === stageEl) closeImageInspector();
  });

  stageEl?.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse') return;
      swipeStartX = e.clientX;
      swipeActive = true;
    },
    { passive: true }
  );
  stageEl?.addEventListener(
    'pointerup',
    (e) => {
      if (!swipeActive) return;
      swipeActive = false;
      const dx = e.clientX - swipeStartX;
      if (Math.abs(dx) > 48) {
        stepInspector(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}

function renderActive(animate = false) {
  if (!items.length) return;
  const safe = ((currentIndex % items.length) + items.length) % items.length;
  currentIndex = safe;
  const item = items[safe];

  if (imgEl) {
    imgEl.src = item.src;
    imgEl.alt = item.alt || item.caption || 'Fotografía';
    if (animate && !prefersReducedMotion() && typeof imgEl.animate === 'function') {
      imgEl.animate([{ opacity: 0.42 }, { opacity: 1 }], {
        duration: 190,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
    }
  }
  if (countEl) {
    countEl.textContent = `${String(safe + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    countEl.hidden = items.length <= 1;
  }

  const single = items.length <= 1;
  if (prevBtn) prevBtn.hidden = single;
  if (nextBtn) nextBtn.hidden = single;

  if (items.length > 1) {
    const next = items[(safe + 1) % items.length];
    const prev = items[(safe - 1 + items.length) % items.length];
    if (next?.src && next.src !== item.src) {
      const preloadNext = new Image();
      preloadNext.src = next.src;
    }
    if (prev?.src && prev.src !== item.src && prev.src !== next?.src) {
      const preloadPrev = new Image();
      preloadPrev.src = prev.src;
    }
  }
}

/** @param {number} dir */
function stepInspector(dir) {
  if (items.length <= 1) return;
  currentIndex += dir;
  renderActive(true);
}

export function isImageInspectorOpen() {
  return Boolean(overlayEl && !overlayEl.hidden);
}

export function closeImageInspector() {
  if (!overlayEl || overlayEl.hidden) return;
  const finish = () => {
    if (!overlayEl) return;
    overlayEl.hidden = true;
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.style.opacity = '';
    if (imgEl) imgEl.removeAttribute('src');
    unregisterOverlay(OVERLAY_ID);
    if (managesScrollLock) {
      unlockBodyScroll();
      managesScrollLock = false;
    }
    const cb = onCloseCallback;
    onCloseCallback = null;
    cb?.();
    lastFocusedEl?.focus?.();
    lastFocusedEl = null;
  };

  if (prefersReducedMotion() || typeof overlayEl.animate !== 'function') {
    finish();
  } else {
    const anim = overlayEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });
    anim.onfinish = () => {
      overlayEl?.getAnimations().forEach((a) => a.cancel());
      finish();
    };
  }
}

/**
 * Open the minimal Ink fullscreen image inspector (zero duplicate project metadata).
 * @param {InspectorImageItem[]} list
 * @param {number} [startIndex]
 * @param {{ manageScrollLock?: boolean; onClose?: () => void; triggerEl?: HTMLElement | null }} [options]
 */
export function openImageInspector(list, startIndex = 0, options = {}) {
  if (!list || !list.length) return;
  initImageInspector();
  if (!overlayEl) return;

  items = list;
  currentIndex = startIndex;
  onCloseCallback = options.onClose || null;
  lastFocusedEl = options.triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null);

  registerOverlay(OVERLAY_ID);
  const shouldLock = options.manageScrollLock !== false;
  if (shouldLock && !managesScrollLock) {
    lockBodyScroll();
    managesScrollLock = true;
  }

  renderActive(false);
  overlayEl.hidden = false;
  overlayEl.setAttribute('aria-hidden', 'false');

  if (!prefersReducedMotion() && typeof overlayEl.animate === 'function') {
    overlayEl.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 200,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }
  closeBtn?.focus();
}

export function initImageInspector() {
  if (initialized) return;
  initialized = true;
  ensureDom();

  document.addEventListener('keydown', (e) => {
    if (!overlayEl || overlayEl.hidden || !isTopOverlay(OVERLAY_ID)) return;
    if (e.key === 'Tab') {
      trapTabFocus(overlayEl, e);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeImageInspector();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepInspector(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepInspector(-1);
    }
  });
}
