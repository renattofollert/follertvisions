// @ts-check
/**
 * Clean CSS-driven editorial curtain transitions using the 3-color design system.
 * Zero injected !important style tags; respects prefers-reduced-motion and bfcache.
 */

const TRANSITION_KEY = 'fv_curtain_transition';
let bound = false;

/** @param {string} pathname */
function resolveVeilForRoute(pathname) {
  const clean = pathname.toLowerCase();
  if (clean.includes('arte')) {
    return '#101D31';
  }
  return '#F6F0DF';
}

/** @returns {HTMLElement} */
function ensureCurtainElement() {
  let curtain = document.getElementById('page-transition-curtain');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.id = 'page-transition-curtain';
    curtain.className = 'fv-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.prepend(curtain);
  } else {
    curtain.classList.add('fv-curtain');
  }
  return curtain;
}

export function initEditorialTransitions() {
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const curtain = ensureCurtainElement();

  const clearCurtain = () => {
    curtain.classList.remove('is-active', 'is-entering', 'is-revealed');
  };

  if (reducedMotion) {
    clearCurtain();
    try {
      sessionStorage.removeItem(TRANSITION_KEY);
    } catch {
      // ignore
    }
    return;
  }

  try {
    const incomingColor = sessionStorage.getItem(TRANSITION_KEY);
    sessionStorage.removeItem(TRANSITION_KEY);
    if (incomingColor) {
      if (!window.location.hash) window.scrollTo(0, 0);
      curtain.style.setProperty('--transition-veil', incomingColor);
      curtain.classList.add('is-entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curtain.classList.add('is-revealed');
        });
      });
      window.setTimeout(clearCurtain, 360);
    } else {
      clearCurtain();
    }
  } catch {
    clearCurtain();
  }

  if (bound) return;
  bound = true;

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) clearCurtain();
  });

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const rawTarget = event.target;
    if (!(rawTarget instanceof Element)) return;
    const link = /** @type {HTMLAnchorElement | null} */ (rawTarget.closest('a[href]'));
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download') || link.getAttribute('aria-disabled') === 'true') return;

    const hrefAttr = (link.getAttribute('href') || '').trim();
    if (!hrefAttr || hrefAttr.startsWith('#') || hrefAttr.startsWith('mailto:') || hrefAttr.startsWith('tel:')) {
      return;
    }

    let url;
    try {
      url = new URL(link.href, window.location.origin);
    } catch {
      return;
    }

    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;
    if (url.href === window.location.href) return;

    const veilColor = link.getAttribute('data-veil-color') || resolveVeilForRoute(url.pathname);
    curtain.style.setProperty('--transition-veil', veilColor);
    try {
      sessionStorage.setItem(TRANSITION_KEY, veilColor);
    } catch {
      // ignore
    }

    event.preventDefault();
    curtain.classList.remove('is-entering', 'is-revealed');
    curtain.classList.add('is-active');

    window.setTimeout(() => {
      window.location.href = url.href;
    }, 280);
  });
}
