// @ts-check
import {
  lockBodyScroll,
  unlockBodyScroll,
  trapTabFocus,
  setElementInert,
  registerOverlay,
  unregisterOverlay,
} from './overlay-utils.js';

/**
 * Single authoritative V7.1 shared navigation configuration.
 * Uses the authentic FOLLERTVISIONS PNG/WebP wordmark (2032×556).
 */
export const LOGO_WEBP = '/assets/aistudio/logo-blanco-alta-calidad_05df61b3.webp';
export const LOGO_PNG = '/assets/aistudio/logo-blanco-alta-calidad_05df61b3.png';

export const NAV_ITEMS = [
  { label: 'Trabajo', href: '/#audiovisual', route: 'trabajo' },
  { label: 'Galería', href: '/archivo', route: 'archivo' },
  { label: 'Arte', href: '/arte', route: 'arte' },
  { label: 'Blog', href: '/blog', route: 'blog' },
  { label: 'Perfil', href: '/#perfil', route: 'perfil' },
  { label: 'Portafolio', href: '/portafolio', route: 'portfolio' },
  { label: 'Contacto', href: '/#contacto', route: 'contacto' },
];

let globalBound = false;
/** @type {((open: boolean) => void) | null} */
let activeSetMenuOpen = null;
/** @type {HTMLElement | null} */
let activeOverlayEl = null;
/** @type {HTMLButtonElement | null} */
let activeMenuBtn = null;
let isMenuOpenState = false;

/**
 * Render the authentic FOLLERTVISIONS wordmark preserving exact 2032:556 proportion.
 * Uses CSS mask so it adapts cleanly to Paper/Ink/Ocean surfaces without distortion or inversion.
 * Includes an accessible <img> fallback hidden when mask-image is supported.
 * @param {string} [className]
 * @param {string} [alt]
 */
export function renderBrandLogoHtml(className = '', alt = 'FOLLERTVISIONS') {
  return `
    <span class="fv-wordmark ${className}" role="img" aria-label="${alt}">
      <span class="fv-wordmark__mask" aria-hidden="true"></span>
      <img
        src="${LOGO_WEBP}"
        alt="${alt}"
        width="2032"
        height="556"
        class="fv-wordmark__fallback"
        decoding="async"
      />
    </span>
  `.trim();
}

/**
 * Mount the lightweight shared editorial header without importing any page-specific modules.
 * @param {{ activeRoute?: 'home' | 'archivo' | 'arte' | 'portfolio' | 'blog' }} [options]
 */
export function initSharedHeader(options = {}) {
  const existing = document.getElementById('site-header');
  const header = existing || document.createElement('header');
  header.id = 'site-header';
  header.className = 'fv-header no-print';
  if (!existing) {
    document.body.prepend(header);
  }

  const activeRoute = options.activeRoute || 'home';
  const desktopNavItems = NAV_ITEMS.filter((i) => i.route !== 'contacto');

  const desktopLinksHtml = desktopNavItems
    .map((item) => {
      const isActive =
        (activeRoute === 'archivo' && item.route === 'archivo') ||
        (activeRoute === 'arte' && item.route === 'arte') ||
        (activeRoute === 'blog' && item.route === 'blog') ||
        (activeRoute === 'portfolio' && item.route === 'portfolio');
      const aria = isActive ? ' aria-current="page"' : '';
      return `<a href="${item.href}" class="fv-header__link${isActive ? ' is-active' : ''}"${aria}>${item.label}</a>`;
    })
    .join('');

  header.innerHTML = `
    <div class="fv-header__inner">
      <a href="/" class="fv-header__brand" aria-label="FOLLERTVISIONS — inicio">
        <svg viewBox="0 0 64 40" width="52" height="36" fill="currentColor" aria-hidden="true"><path d="M10 2H34L31 10H17L15 16H27L24 24H13L9 38H0Z M34 2H44L42 25L54 2H64L43 38H31Z"/></svg>
        <span class="author-name">Renato Follert</span>
      </a>
      <nav class="fv-header__nav" aria-label="Navegación principal">${desktopLinksHtml}</nav>
      <div class="fv-header__actions">
        <a href="/#contacto" class="fv-header__cta">Contacto <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M2 14 14 2M3 2h11v11"/></svg></a>
        <button
          type="button"
          id="fv-mobile-menu-toggle"
          class="fv-header__menu-btn"
          aria-expanded="false"
          aria-controls="fv-mobile-overlay"
        >Menú</button>
      </div>
    </div>
  `;

  let overlay = document.getElementById('fv-mobile-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'fv-mobile-overlay';
    overlay.className = 'fv-mobile-overlay no-print';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Navegación móvil');
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <nav class="flex flex-col" aria-label="Menú principal móvil">
      <a href="/" class="fv-mobile-overlay__link${activeRoute === 'home' ? ' is-active' : ''}"${activeRoute === 'home' ? ' aria-current="page"' : ''}><span>Inicio</span><svg aria-hidden="true" width="21" height="21" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.4" fill="none"><path d="M2 14 14 2M3 2h11v11"/></svg></a>
      ${NAV_ITEMS.map((item) => {
        const isActive = activeRoute === item.route;
        const aria = isActive ? ' aria-current="page"' : '';
        return `<a href="${item.href}" class="fv-mobile-overlay__link${isActive ? ' is-active' : ''}"${aria}><span>${item.label}</span><svg aria-hidden="true" width="21" height="21" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.4" fill="none"><path d="M2 14 14 2M3 2h11v11"/></svg></a>`;
      }).join('')}
    </nav>
    <div class="mt-10 pt-6 border-t border-[color:var(--border-hairline)] flex items-center justify-between gap-4 fv-meta-tag fv-muted-text">
      <span>Santiago · Litoral Central</span>
      <span>renatofollert2@gmail.com</span>
    </div>
  `;

  overlay.inert = true;
  const menuBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-mobile-menu-toggle'));
  const mainEl = document.querySelector('main');
  let ticking = false;

  /** @param {boolean} open */
  const setMenuOpen = (open) => {
    if (isMenuOpenState === open) return;
    isMenuOpenState = open;
    header.classList.toggle('is-menu-open', open);
    if (overlay) overlay.inert = !open;
    overlay?.classList.toggle('is-open', open);
    overlay?.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
    if (menuBtn) menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    setElementInert(mainEl instanceof HTMLElement ? mainEl : null, open);

    syncScroll();
    if (open) {
      registerOverlay('mobile-menu');
      lockBodyScroll();
      const firstLink = /** @type {HTMLElement | null} */ (overlay?.querySelector('a'));
      firstLink?.focus();
    } else {
      unregisterOverlay('mobile-menu');
      unlockBodyScroll();
      menuBtn?.focus();
    }
  };

  activeSetMenuOpen = setMenuOpen;
  activeOverlayEl = overlay;
  activeMenuBtn = menuBtn;

  menuBtn?.addEventListener('click', () => setMenuOpen(!isMenuOpenState));
  overlay.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (isMenuOpenState) setMenuOpen(false);
    });
  });

  const syncScroll = () => {
    const y = window.scrollY || 0;
    header.classList.toggle('is-solid', y > 24);

    const hero = document.getElementById('hero');
    const overHero = Boolean(hero && hero.getBoundingClientRect().bottom > header.offsetHeight);
    header.classList.toggle('over-hero',overHero);
    // Subtle surface awareness when crossing an Ink or Ocean band (zero mix-blend-mode)
    const headerMid = 32;
    let onInk = overHero;
    const inkSections = document.querySelectorAll('[data-surface="ink"], [data-surface="ocean"]');
    for (const section of inkSections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= headerMid && rect.bottom >= headerMid) {
        onInk = true;
        break;
      }
    }
    header.classList.toggle('is-over-dark', onInk && !isMenuOpenState);
  };

  if (!globalBound) {
    globalBound = true;

    document.addEventListener('keydown', (e) => {
      if (!isMenuOpenState || !activeOverlayEl) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        activeSetMenuOpen?.(false);
      } else if (e.key === 'Tab') {
        const links = Array.from(activeOverlayEl.querySelectorAll('a[href]'));
        if (activeMenuBtn && links.length) {
          if (e.shiftKey && document.activeElement === links[0]) {
            e.preventDefault();
            activeMenuBtn.focus();
            return;
          }
          if (!e.shiftKey && document.activeElement === activeMenuBtn && links[0] instanceof HTMLElement) {
            e.preventDefault();
            links[0].focus();
            return;
          }
          if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
            e.preventDefault();
            activeMenuBtn.focus();
            return;
          }
        }
        trapTabFocus(activeOverlayEl, e);
      }
    });

    window.addEventListener(
      'resize',
      () => {
        if (isMenuOpenState && window.innerWidth >= 1024) {
          activeSetMenuOpen?.(false);
        }
        syncScroll();
      },
      { passive: true }
    );

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          syncScroll();
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  syncScroll();
  return { updateScroll: syncScroll };
}
