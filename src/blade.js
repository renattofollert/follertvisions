// Capa "Blade Runner": paquete completo de efectos
// Todo respeta prefers-reduced-motion. Sin librerías.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 767px)').matches;
const saveData = navigator.connection && navigator.connection.saveData;

/* ---------- 0. TRANSICIÓN DE PÁGINA (View Transitions API) ---------------- */
if (!reduced && 'startViewTransition' in document) {
  document.documentElement.classList.add('fv-view-transitions');
}

/* ---------- 0a. MARQUEE EN EL HOME (entre Perfil y Selected Work) ---------- */
const perfil = document.getElementById('perfil');
const audiovisual = document.getElementById('audiovisual');

if (perfil && audiovisual && !document.querySelector('[data-marquee]')) {
  const marquee = document.createElement('div');
  marquee.className = 'fv-marquee';
  marquee.setAttribute('data-marquee', '');
  marquee.setAttribute('aria-label', 'Dirección audiovisual y archivo fotográfico');

  const track = document.createElement('div');
  track.className = 'fv-marquee-track';

  const phrase = 'Dirección audiovisual · Archivo fotográfico · Santiago / Litoral Central · ';
  for (let i = 0; i < 2; i++) {
    const span = document.createElement('span');
    span.textContent = phrase.repeat(3);
    if (i === 1) span.setAttribute('aria-hidden', 'true');
    track.appendChild(span);
  }

  marquee.appendChild(track);
  perfil.insertAdjacentElement('afterend', marquee);
}

/* ---------- 0a2. CONECTAR BOTÓN "EXPORTAR PORTAFOLIO" POR TEXTO ----------- */
// Busca por texto visible (más robusto que depender de un selector específico).
const exportCandidates = [...document.querySelectorAll('button, a')].filter((el) =>
  /exportar portafolio/i.test(el.textContent || '')
);

exportCandidates.forEach((el) => {
  if (el.tagName === 'A') {
    el.setAttribute('href', '/portafolio');
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  } else {
    // Convertir button en link (envolver o reemplazar)
    const link = document.createElement('a');
    link.href = '/portafolio';
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = el.className;
    link.innerHTML = el.innerHTML;
    link.setAttribute('aria-label', el.getAttribute('aria-label') || 'Exportar portafolio');
    el.replaceWith(link);
  }
});

/* ---------- 0b. ASIGNAR EFECTOS A SECCIONES -------------------------------- */
const heroTitle = document.querySelector('.hero-section h1');
if (heroTitle && !heroTitle.classList.contains('sr-only') && !heroTitle.querySelector('img')) {
  heroTitle.setAttribute('data-kinetic', '');
}

['#perfil', '#contacto'].forEach((id) => {
  const section = document.querySelector(id);
  if (!section) return;
  const inner = section.querySelector(':scope > div:not(.fv-bridge)') || section;
  const blocks = inner === section
    ? [...section.children].filter((c) => !c.classList.contains('fv-bridge'))
    : [...inner.children];
  blocks.forEach((block, i) => {
    if (block.hasAttribute('data-reveal')) return;
    block.setAttribute('data-reveal', '');
    block.style.transitionDelay = `${Math.min(i, 5) * 90}ms`;
  });
});

/* ---------- 1. TIPOGRAFÍA CINÉTICA POR LETRA ------------------------------ */
const kineticTargets = document.querySelectorAll('[data-kinetic]');

kineticTargets.forEach((el) => {
  if (el.dataset.kineticReady) return;
  el.dataset.kineticReady = '1';

  const text = el.textContent.trim();
  el.textContent = '';
  el.setAttribute('aria-label', text);

  [...text].forEach((char, i) => {
    const span = document.createElement('span');
    span.className = 'fv-kinetic-char';
    span.textContent = char === ' ' ? '\u00A0' : char;
    span.style.setProperty('--fv-delay', `${i * 40}ms`);
    span.setAttribute('aria-hidden', 'true');
    el.appendChild(span);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        el.classList.add('fv-kinetic-in');
        io.unobserve(el);
      }
    });
  }, { threshold: 0.3 });
  io.observe(el);
});

/* ---------- 2. REVEALS AL SCROLL ------------------------------------------ */
const revealTargets = document.querySelectorAll('[data-reveal]');

if (!reduced && revealTargets.length > 0) {
  const revealIo = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fv-revealed');
        revealIo.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });

  revealTargets.forEach((el) => revealIo.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('fv-revealed'));
}

/* ---------- 3. MARQUEE SUTIL CON PAUSA (accesible) ------------------------ */
const marqueeHost = document.querySelector('[data-marquee]');

if (marqueeHost && !marqueeHost.dataset.marqueeReady) {
  marqueeHost.dataset.marqueeReady = '1';

  const track = marqueeHost.querySelector('.fv-marquee-track');
  if (track) {
    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'fv-marquee-pause';
    pauseBtn.setAttribute('aria-label', 'Pausar marquee');
    pauseBtn.setAttribute('aria-pressed', 'false');
    pauseBtn.textContent = '\u275a\u275a';
    marqueeHost.appendChild(pauseBtn);

    pauseBtn.addEventListener('click', () => {
      const paused = marqueeHost.classList.toggle('fv-marquee-paused');
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.setAttribute('aria-label', paused ? 'Reanudar marquee' : 'Pausar marquee');
      pauseBtn.textContent = paused ? '\u25b6' : '\u275a\u275a';
    });

    if (reduced) {
      marqueeHost.classList.add('fv-marquee-paused');
      pauseBtn.setAttribute('aria-pressed', 'true');
    }
  }
}

/* ---------- 4. HOVER REVEAL EN OBRAS (imagen flotante) -------------------- */
const workSection = document.getElementById('audiovisual');
const workRows = workSection?.querySelectorAll('.work-row');

if (workSection && workRows && workRows.length > 0 && !reduced) {
  const preview = document.createElement('div');
  preview.className = 'fv-work-preview';
  preview.setAttribute('aria-hidden', 'true');
  document.body.appendChild(preview);

  const previewImg = document.createElement('img');
  previewImg.alt = '';
  previewImg.loading = 'lazy';
  preview.appendChild(previewImg);

  workRows.forEach((row) => {
    const img = row.querySelector('img');
    if (!img) return;

    row.addEventListener('mouseenter', () => {
      previewImg.src = img.src;
      preview.classList.add('fv-work-preview--active');
    });

    row.addEventListener('mouseleave', () => {
      preview.classList.remove('fv-work-preview--active');
    });

    row.addEventListener('mousemove', (e) => {
      preview.style.left = `${e.clientX + 24}px`;
      preview.style.top = `${e.clientY + 24}px`;
    }, { passive: true });
  });
}

/* ---------- 5. CURSOR CUSTOM REFINADO (escala al hover) ------------------- */
const cursor = document.getElementById('custom-cursor');
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

if (cursor && canHover && !reduced) {
  const interactive = 'a, button, [role="button"], input, textarea, select';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactive)) {
      cursor.classList.add('fv-cursor--active');
    }
  }, { passive: true });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(interactive)) {
      cursor.classList.remove('fv-cursor--active');
    }
  }, { passive: true });
}

/* ---------- 6. HERO CINEMATOGRÁFICO + VIDEO + LUZ + PUENTES ---------------- */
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
      <span class="inline-block transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true">\u2193</span>
    `;
    caption.insertAdjacentElement('afterend', cta);
  }
}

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

const heroMedia = hero?.querySelector('.absolute.inset-0.z-0');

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
