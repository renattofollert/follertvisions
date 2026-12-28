// @ts-check

const HEADER_NAV_LINKS = [
  { label: 'Proyectos', href: '/#trabajo', routeMatch: 'proyectos' },
  { label: 'Galería', href: '/archivo.html', routeMatch: 'archivo' },
  { label: 'Arte', href: '/arte.html', routeMatch: 'arte' },
  { label: 'Perfil', href: '/#perfil', routeMatch: 'perfil' },
];

/**
 * Mount unified 44px retractile top bar across `/`, `/archivo.html`, and `/arte.html`.
 * - Top (< 40px scroll): transparent + mix-blend-mode: difference
 * - Scrolled (>= 40px): .header--solid (#060A10 @ 86% + blur + hairline border)
 * - Auto-hides on scroll down, reveals on scroll up / menu open / :focus-within
 * - Below 768px collapses to brand + minimalist `Menú` toggle opening full-screen overlay
 * @param {{ activeRoute?: 'home' | 'archivo' | 'arte' }} [options]
 */
export function initSharedHeader(options = {}) {
  const existingHeader = document.getElementById('site-header');
  const header = existingHeader || document.createElement('header');
  header.id = 'site-header';
  header.className = 'fv-header';
  if (!existingHeader) {
    document.body.prepend(header);
  }

  const activeRoute = options.activeRoute || 'home';
  const navHtml = HEADER_NAV_LINKS.map((item) => {
    const isActive =
      (activeRoute === 'archivo' && item.routeMatch === 'archivo') ||
      (activeRoute === 'arte' && item.routeMatch === 'arte');
    return `<a href="${item.href}" class="fv-header__link${isActive ? ' is-active' : ''}">${item.label}</a>`;
  }).join('');

  header.innerHTML = `
    <div class="fv-header__inner">
      <a href="/" class="fv-header__brand" aria-label="FOLLERTVISIONS® Inicio">
        <span>FOLLERTVISIONS®</span>
      </a>
      <nav class="fv-header__nav" aria-label="Navegación principal">
        ${navHtml}
      </nav>
      <button
        type="button"
        id="fv-mobile-menu-toggle"
        class="fv-header__menu-btn"
        aria-expanded="false"
        aria-controls="fv-mobile-overlay"
      >
        Menú
      </button>
    </div>
  `;

  let overlay = document.getElementById('fv-mobile-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'fv-mobile-overlay';
    overlay.className = 'fv-mobile-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <nav class="flex flex-col" aria-label="Navegación móvil">
      ${HEADER_NAV_LINKS.map((item) => {
        const isActive =
          (activeRoute === 'archivo' && item.routeMatch === 'archivo') ||
          (activeRoute === 'arte' && item.routeMatch === 'arte');
        return `<a href="${item.href}" class="fv-mobile-overlay__link${isActive ? ' is-active' : ''}"><span>${item.label}</span><span aria-hidden="true">↗</span></a>`;
      }).join('')}
    </nav>
  `;

  const menuBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-mobile-menu-toggle'));
  let isOpen = false;
  let lastY = window.scrollY || 0;
  let ticking = false;

  const setMenuOpen = (/** @type {boolean} */ open) => {
    isOpen = open;
    header.classList.toggle('header--open', open);
    header.classList.remove('header--hidden');
    overlay?.classList.toggle('is-open', open);
    overlay?.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
    if (menuBtn) {
      menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    }
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };

  menuBtn?.addEventListener('click', () => setMenuOpen(!isOpen));

  overlay.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      setMenuOpen(false);
      menuBtn?.focus();
    }
  });

  const syncHeaderOnScroll = (/** @type {number} */ scrollY) => {
    header.classList.toggle('header--solid', scrollY >= 40);
    if (isOpen || scrollY < 40) {
      header.classList.remove('header--hidden');
      lastY = scrollY;
      return;
    }
    const delta = scrollY - lastY;
    if (delta > 6) {
      header.classList.add('header--hidden');
    } else if (delta < -6) {
      header.classList.remove('header--hidden');
    }
    lastY = scrollY;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        syncHeaderOnScroll(window.scrollY || window.pageYOffset || 0);
        ticking = false;
      });
    },
    { passive: true }
  );

  syncHeaderOnScroll(window.scrollY || 0);

  return {
    updateScroll: syncHeaderOnScroll,
    closeMenu: () => setMenuOpen(false),
  };
}
