// @ts-check

/**
 * Authoritative overlay lifecycle utilities (V6.0 §12):
 * - Single overlay stack so Escape closes ONLY the topmost active layer.
 * - Reference-counted body scroll lock (prevents header/viewer/inspector/blog conflicts).
 * - Keyboard Tab focus trapping inside active dialogs.
 * - Safe `inert` toggling so background / underlying dialogs stay hidden from AT & Tab.
 */

let scrollLockCount = 0;
let savedOverflowHtml = '';
let savedOverflowBody = '';
/** @type {string[]} */
const overlayStack = [];

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** @param {string} id */
export function registerOverlay(id) {
  const idx = overlayStack.indexOf(id);
  if (idx >= 0) overlayStack.splice(idx, 1);
  overlayStack.push(id);
}

/** @param {string} id */
export function unregisterOverlay(id) {
  const idx = overlayStack.indexOf(id);
  if (idx >= 0) overlayStack.splice(idx, 1);
}

/** @param {string} id */
export function isTopOverlay(id) {
  return overlayStack.length > 0 && overlayStack[overlayStack.length - 1] === id;
}

export function lockBodyScroll() {
  if (scrollLockCount === 0) {
    savedOverflowHtml = document.documentElement.style.overflow;
    savedOverflowBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.classList.add('fv-scroll-locked');
  }
  scrollLockCount += 1;
}

export function unlockBodyScroll() {
  if (scrollLockCount <= 0) return;
  scrollLockCount -= 1;
  if (scrollLockCount === 0) {
    document.documentElement.style.overflow = savedOverflowHtml;
    document.body.style.overflow = savedOverflowBody;
    document.body.classList.remove('fv-scroll-locked');
  }
}

/**
 * Trap Tab / Shift+Tab navigation inside `container`.
 * @param {HTMLElement} container
 * @param {KeyboardEvent} event
 */
export function trapTabFocus(container, event) {
  if (event.key !== 'Tab') return;
  const focusables = Array.from(
    container.querySelectorAll(
      'a[href], button:not(:disabled):not([hidden]), summary, input:not(:disabled), select:not(:disabled), textarea:not(:disabled), video[controls], iframe, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => {
    if (!(el instanceof HTMLElement)) return false;
    if (el.hidden || el.closest('[hidden]') || el.getAttribute('aria-hidden') === 'true') return false;
    return el.offsetParent !== null || el.getClientRects().length > 0;
  });

  if (!focusables.length) {
    event.preventDefault();
    return;
  }

  const first = /** @type {HTMLElement} */ (focusables[0]);
  const last = /** @type {HTMLElement} */ (focusables[focusables.length - 1]);
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Mark an element inert + aria-hidden safely across modern browsers.
 * @param {HTMLElement | null} el
 * @param {boolean} isInert
 */
export function setElementInert(el, isInert) {
  if (!el) return;
  if (isInert) {
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
  } else {
    el.removeAttribute('inert');
    if (!el.hidden) {
      el.setAttribute('aria-hidden', 'false');
    }
  }
}
