// Capa "Blade Runner": luz del hero + puentes de color + hero cinematográfico.
// Inyección progresiva: no toca el HTML base, solo limpia y añade capas.
// Sin librerías. Respeta prefers-reduced-motion.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. HERO CINEMATOGRÁFICO: un solo foco ------------------------- */
const hero = document.querySelector('.hero-section');

if (hero && !hero.dataset.cinematicReady) {
  hero.dataset.cinematicReady = '1';

  // Eliminar elementos que compiten con el reel y el logo
  hero.querySelector('.hero-outline-wrap')?.remove();
  hero.querySelector('.hero-meta-reveal')?.remove();
  hero.querySelector('.hero-counter-reveal')?.remove();
  hero.querySelectorAll('.hero-nav-card')?.forEach((card) => card.remove());

  // Contenedor del bottom bar: si quedó vacío, limpiarlo
  const bottomBar = hero.querySelector('.pb-6.md\\:pb-8');
  if (bottomBar && !bottomBar.querySelector('a, span, div:not([class*="fv-"])')) {
    bottomBar.remove();
  }

  // CTA único bajo el logo
  const caption = hero.querySelector('.hero-caption-reveal');
  if (caption && !hero.querySelector('.fv-hero-cta')) {
    const cta = document.createElement('a');
    cta.href = '/#audiovisual';
    cta.className = 'fv-hero-cta group inline-flex items-center gap-3 mt-8 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F4F0]/85 hover:text-[#FF6A1A] transition-colors';
    cta.setAttribute('aria-label', 'Explorar obras seleccionadas');
    cta.innerHTML = `
      <span>Explorar obras seleccionadas</span>
      <span class="inline-block transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true">↓</span>
    `;
    caption.insertAdjacentElement('afterend', cta);
  }
}

/* ---------- 2. Luz cálida que sigue al cursor en el hero ------------------ */
const heroMedia = hero?.querySelector('.absolute.inset-0.z-0');
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

if (hero && heroMedia && !document.querySelector('.fv-hero-light')) {
  const light = document.createElement('div');
  light.className = 'fv-hero-light';
  light.setAttribute('aria-hidden', 'true');
  heroMedia.appendChild(light);

  if (canHover && !reduced) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;

    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      hero.style.setProperty('--fv-mx', x.toFixed(1) + 'px');
      hero.style.setProperty('--fv-my', y.toFixed(1) + 'px');
      raf = Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  }
}

/* ---------- 3. Puentes de color entre secciones --------------------------- */
const ensureBridge = (sectionSelector, bridgeClass) => {
  const section = document.querySelector(sectionSelector);
  if (!section || section.querySelector(`.${bridgeClass}`)) return;
  const bridge = document.createElement('div');
  bridge.className = `fv-bridge ${bridgeClass}`;
  bridge.setAttribute('aria-hidden', 'true');
  section.prepend(bridge);
};

if (!reduced) {
  ensureBridge('#perfil', 'fv-bridge--haze-top');
  ensureBridge('#contacto', 'fv-bridge--ember-top');
}
