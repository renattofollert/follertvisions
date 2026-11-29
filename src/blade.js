// Capa "Blade Runner": luz del hero + puentes de color + hero cinematográfico
// + optimización de video + crossfade de atmósfera por obra.
// Inyección progresiva, sin librerías. Respeta prefers-reduced-motion.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 767px)').matches;
const saveData = navigator.connection && navigator.connection.saveData;

/* ---------- 1. HERO CINEMATOGRÁFICO: un solo foco ------------------------- */
const hero = document.querySelector('.hero-section');

if (hero && !hero.dataset.cinematicReady) {
  hero.dataset.cinematicReady = '1';

  hero.querySelector('.hero-outline-wrap')?.remove();
  hero.querySelector('.hero-meta-reveal')?.remove();
  hero.querySelector('.hero-counter-reveal')?.remove();
  hero.querySelectorAll('.hero-nav-card')?.forEach((card) => card.remove());

  const bottomBar = hero.querySelector('.pb-6.md\\:pb-8');
  if (bottomBar && !bottomBar.querySelector('a, span, div:not([class*="fv-"])')) {
    bottomBar.remove();
  }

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

/* ---------- 2. VIDEO DEL HERO: diferir en mobile / saveData / reduced ----- */
const heroVideo = document.getElementById('hero-ambient-video');

if (heroVideo) {
  const shouldDefer = isMobile || saveData || reduced;

  if (shouldDefer) {
    heroVideo.pause?.();
    heroVideo.removeAttribute('autoplay');
  } else if (!reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          heroVideo.play?.().catch(() => {});
        } else {
          heroVideo.pause?.();
        }
      });
    }, { threshold: 0.25 });
    io.observe(hero);
  }
}

/* ---------- 3. CROSSFADE DE ATMÓSFERA POR OBRA (Selected Work) ------------ */
// Paletas por obra (2-3 tonos reales), según el plan estratégico.
const AMBIENT_PALETTES = [
  ['#2E261F', '#8C5A3C', '#141311'], // Zona Boulder — Casa Rengo
  ['#2B2014', '#7A4F21', '#12100E'], // Escudo — ¿Te la jugai?
  ['#16232B', '#4A5D68', '#D8CFC2'], // Titanes del Mar
];

const workSection = document.getElementById('audiovisual');
const workRows = workSection?.querySelectorAll('.work-row');

if (workSection && workRows && workRows.length > 0 && !reduced) {
  const applyAmbient = (palette) => {
    if (!palette) {
      workSection.style.setProperty('--ambient-tint', 'transparent');
      return;
    }
    // Mezcla sutil: 60% tono medio, 40% sombra, al 12% de opacidad
    const [mid, shadow] = palette;
    workSection.style.setProperty('--ambient-tint', `linear-gradient(135deg, ${mid} 0%, ${shadow} 100%)`);
  };

  workRows.forEach((row, idx) => {
    const palette = AMBIENT_PALETTES[idx % AMBIENT_PALETTES.length];

    row.addEventListener('mouseenter', () => applyAmbient(palette));
    row.addEventListener('focusin', () => applyAmbient(palette));
    row.addEventListener('mouseleave', () => applyAmbient(null));
    row.addEventListener('focusout', () => applyAmbient(null));
  });
}

/* ---------- 4. Luz cálida que sigue al cursor en el hero ------------------ */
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

/* ---------- 5. Puentes de color entre secciones --------------------------- */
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
