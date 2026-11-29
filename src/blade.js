// Capa "Blade Runner": luz del hero + puentes de color entre secciones.
// Inyección progresiva: no toca el HTML base, solo añade capas decorativas.
// Sin librerías. Respeta prefers-reduced-motion.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Luz cálida que sigue al cursor en el hero ------------------ */
const hero = document.querySelector('.hero-section');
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

/* ---------- 2. Puentes de color entre secciones --------------------------- */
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
