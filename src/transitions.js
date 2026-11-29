// @ts-check
/**
 * Transiciones editoriales entre páginas con cortina de color suave (wipe vertical)
 * + progreso hacia View Transitions API donde esté disponible.
 * Respeta prefers-reduced-motion y reinicia limpio con bfcache (pageshow).
 */

const TRANSITION_KEY = 'fv_curtain_transition';

const ROUTE_VEIL_COLORS = {
  '/arte': '#0B1D30',
  '/archivo': '#080808',
  '/portafolio': '#F4F4F0',
  '/': '#080808',
};

let stylesInjected = false;
let bound = false;

function injectCurtainStyles() {
  if (stylesInjected || document.getElementById('fv-curtain-styles')) {
    stylesInjected = true;
    return;
  }
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'fv-curtain-styles';
  style.textContent = `
    .fv-curtain,
    #page-transition-curtain {
      position: fixed !important;
      inset: 0 !important;
      z-index: 99990 !important;
      background-color: var(--transition-veil, #080808) !important;
      pointer-events: none;
      opacity: 1 !important;
      visibility: hidden;
      transform: scaleY(0) translateZ(0);
      transform-origin: bottom center;
      transition: transform 340ms cubic-bezier(0.76, 0, 0.24, 1), visibility 0ms linear 340ms;
      will-change: transform;
    }

    .fv-curtain.is-active,
    #page-transition-curtain.is-active {
      visibility: visible;
      pointer-events: auto;
      transform: scaleY(1) translateZ(0);
      transform-origin: bottom center;
      transition: transform 340ms cubic-bezier(0.76, 0, 0.24, 1), visibility 0ms;
    }

    .fv-curtain.is-entering,
    #page-transition-curtain.is-entering {
      visibility: visible;
      transform: scaleY(1) translateZ(0);
      transform-origin: top center;
      transition: none;
    }

    .fv-curtain.is-entering.is-revealed,
    #page-transition-curtain.is-entering.is-revealed {
      visibility: hidden;
      transform: scaleY(0) translateZ(0);
      transform-origin: top center;
      transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms linear 360ms;
    }

    @media (prefers-reduced-motion: reduce) {
      .fv-curtain,
      #page-transition-curtain {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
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

/** @param {string} pathname */
function resolveVeilForRoute(pathname) {
  const clean = pathname.toLowerCase();
  const isDay = document.documentElement.classList.contains('theme-day');
  if (clean.includes('arte')) return isDay ? '#48709B' : ROUTE_VEIL_COLORS['/arte'];
  if (clean.includes('archivo')) return isDay ? '#EDEAE3' : ROUTE_VEIL_COLORS['/archivo'];
  if (clean.includes('portafolio') || clean.includes('portfolio')) {
    return isDay ? '#F4F4F0' : '#111110';
  }
  return isDay ? '#F4F4F0' : ROUTE_VEIL_COLORS['/'];
}

/**
 * Inicializa la cortina de transición entre rutas (`/`, `/archivo`, `/arte`, `/portafolio`).
 */
export function initEditorialTransitions() {
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  injectCurtainStyles();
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

  // Reveal gently if arriving from an internal route wipe
  try {
    const incomingColor = sessionStorage.getItem(TRANSITION_KEY);
    sessionStorage.removeItem(TRANSITION_KEY);
    if (incomingColor) {
      if (!window.location.hash) {
        window.scrollTo(0, 0);
      }
      curtain.style.setProperty('--transition-veil', incomingColor);
      curtain.classList.add('is-entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curtain.classList.add('is-revealed');
        });
      });
      window.setTimeout(clearCurtain, 420);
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
    }, 340);
  });
}
