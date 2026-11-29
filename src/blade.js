// @ts-check
// Capa ligera de reveals y ambientación sutil en Hero/Perfil/Contacto sin destruir elementos del HTML ni duplicar UI.

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const isArtePage = document.body.classList.contains('arte-page');

if (!isArtePage) {
  const supportsScrollDriven =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()');

  // Asegurar que las secciones de perfil/contacto tengan reveal fluido si el navegador no soporta scroll-driven animations
  if (!supportsScrollDriven) {
    ['#perfil', '#contacto'].forEach((id) => {
      const section = document.querySelector(id);
      if (!section) return;
      const inner = section.querySelector(':scope > div:not(.fv-bridge)') || section;
      const blocks =
        inner === section
          ? [...section.children].filter((c) => !c.classList.contains('fv-bridge'))
          : [...inner.children];
      blocks.forEach((block, i) => {
        if (!(block instanceof HTMLElement)) return;
        if (block.hasAttribute('data-reveal') || block.hasAttribute('data-reveal-lines')) return;
        block.setAttribute('data-reveal', '');
        block.style.transitionDelay = `${Math.min(i, 4) * 80}ms`;
      });
    });
  }

  const revealTargets = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('[data-reveal]')));
  if (reduced || typeof IntersectionObserver !== 'function') {
    revealTargets.forEach((el) => el.classList.add('fv-revealed', 'is-revealed'));
  } else if (revealTargets.length > 0) {
    const revealIo = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('fv-revealed', 'is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.94) {
        el.classList.add('fv-revealed', 'is-revealed');
      } else {
        revealIo.observe(el);
      }
    });
  }

  // Luz sutil siguiendo el puntero en Hero
  const hero = /** @type {HTMLElement | null} */ (document.querySelector('.hero-section'));
  const heroMedia = hero?.querySelector('.absolute.inset-0.z-0');
  if (hero && heroMedia && !document.querySelector('.fv-hero-light')) {
    const light = document.createElement('div');
    light.className = 'fv-hero-light';
    light.setAttribute('aria-hidden', 'true');
    heroMedia.appendChild(light);

    if (canHover && !reduced) {
      let tx = 0;
      let ty = 0;
      let x = 0;
      let y = 0;
      let raf = 0;

      const tick = () => {
        x += (tx - x) * 0.08;
        y += (ty - y) * 0.08;
        hero.style.setProperty('--fv-mx', `${x.toFixed(1)}px`);
        hero.style.setProperty('--fv-my', `${y.toFixed(1)}px`);
        raf = Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? window.requestAnimationFrame(tick) : 0;
      };

      hero.addEventListener(
        'pointermove',
        (e) => {
          const r = hero.getBoundingClientRect();
          tx = e.clientX - r.left;
          ty = e.clientY - r.top;
          if (!raf) raf = window.requestAnimationFrame(tick);
        },
        { passive: true }
      );
    }
  }
}
