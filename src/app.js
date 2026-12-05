// @ts-check
import { initThemeToggle } from './theme.js';
import { initSharedNav, renderMediaBlockHtml, escapeHtml } from './components/ui.js';
import {
  initMotionSystem,
  bindDynamicWorkRows,
  bindDynamicMosaicCards,
  triggerFloatingPreview,
  scrollToTarget,
  lockPageScroll,
  unlockPageScroll,
  refreshScrollTriggers,
  prepareDynamicSplitLines,
  clearDynamicSplitLines,
} from './motion.js';
import { initCustomCursor } from './cursor.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial, SOCIAL_CONFIG } from './config/social.js';
import { WORKS, getProjectGallery, getAllPhotos, getEditorialArchivePhotos } from './data/works.js';
import { VIDEO_WORKS } from './data/videos.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { resolveDetailVideo } from './data/arte-projects.js';
import { openArteLoader } from './arte-loader.js';
import { initPortalSphere } from './portal-sphere.js';

initThemeToggle();
initSharedNav();
initMotionSystem();
initCustomCursor();
initEditorialTransitions();
bindFooterSocial();

/* ============================================================================
   0. INTERACTIVE VIEWFINDER PRELOADER (#fv-home-loader) & ARTE BANNER
   ============================================================================ */
(function initInteractiveHomeLoader() {
  const loader = document.getElementById('fv-home-loader');
  if (!loader) return;

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try {
    seen = sessionStorage.getItem('fv_loader_home') === '1';
  } catch {
    seen = false;
  }

  if (reduced || seen || root.classList.contains('fv-loader-skip')) {
    root.classList.add('fv-loader-skip');
    loader.setAttribute('hidden', '');
    loader.setAttribute('aria-hidden', 'true');
    loader.style.display = 'none';
    return;
  }

  const pctEl = document.getElementById('fv-home-loader-pct');
  const barEl = document.getElementById('fv-home-loader-bar');
  const enterWrap = document.getElementById('fv-home-enter-wrap');
  const enterBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-home-enter-btn'));

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  if (pctEl) pctEl.textContent = '00';
  if (barEl) barEl.style.transform = 'scaleX(0)';

  const readyToEnter = true;
  let leaving = false;
  let autoDismissTimer = 0;

  const dismissLoader = () => {
    if (!readyToEnter || leaving) return;
    leaving = true;
    window.clearTimeout(autoDismissTimer);
    window.removeEventListener('keydown', handleKeydown);

    try {
      sessionStorage.setItem('fv_loader_home', '1');
    } catch {
      // ignore
    }

    loader.classList.add('is-leaving');
    document.body.style.overflow = prevOverflow;

    window.setTimeout(() => {
      root.classList.add('fv-loader-skip');
      loader.setAttribute('hidden', '');
      loader.setAttribute('aria-hidden', 'true');
      loader.style.display = 'none';
    }, 820);
  };

  /** @param {KeyboardEvent} e */
  const handleKeydown = (e) => {
    if (!readyToEnter || document.getElementById('fv-arte-loader')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      dismissLoader();
    }
  };

  enterBtn?.addEventListener('click', dismissLoader);
  loader.addEventListener('click', (e) => {
    if (e.target === loader || (e.target instanceof Element && e.target.closest('#fv-home-enter-btn'))) {
      dismissLoader();
    }
  });
  window.addEventListener('keydown', handleKeydown);

  if (enterWrap) {
    enterWrap.classList.remove('opacity-0', 'translate-y-4', 'pointer-events-none');
    enterWrap.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
  }
  if (enterBtn) {
    enterBtn.disabled = false;
    enterBtn.setAttribute('aria-disabled', 'false');
    enterBtn.classList.remove('pointer-events-none');
    enterBtn.classList.add('pointer-events-auto');
  }

  const DURATION = 1800;
  /** @type {number | null} */
  let startTs = null;
  let lastPct = -1;

  /** @param {number} now */
  const tick = (now) => {
    if (leaving) return;
    if (startTs === null) startTs = now;

    const raw = Math.min(1, (now - startTs) / DURATION);
    const eased = 1 - Math.pow(1 - raw, 3);
    const pct = Math.min(100, Math.round(eased * 100));

    if (pct !== lastPct) {
      lastPct = pct;
      if (pctEl) pctEl.textContent = String(pct).padStart(2, '0');
    }
    if (barEl) barEl.style.transform = `scaleX(${eased.toFixed(4)})`;

    if (raw < 1) {
      requestAnimationFrame(tick);
      return;
    }

    if (pctEl) pctEl.textContent = '100';
    if (barEl) barEl.style.transform = 'scaleX(1)';
    autoDismissTimer = window.setTimeout(dismissLoader, 160);
  };

  requestAnimationFrame(tick);
})();

initPortalSphere({
  onEnterHome: () => {
    const heroEl = document.getElementById('hero') || document.querySelector('.hero-section');
    if (heroEl instanceof HTMLElement) {
      scrollToTarget(heroEl);
      try {
        history.replaceState(null, '', '#hero');
      } catch {
        // ignore
      }
    }
  },
  onOpenFullArte: (targetUrl) => {
    openArteLoader({ mode: 'navigate', targetUrl });
  },
});

const arteBannerBtn = document.getElementById('arte-banner-btn');
arteBannerBtn?.addEventListener('click', (e) => {
  e.preventDefault();
  openArteLoader({ mode: 'navigate', targetUrl: '/arte' });
});

/** @param {string} id */
const byId = (id) => document.getElementById(id);

/* ============================================================================
   1. SMOOTH ANCHOR LINKS ON LANDING (LENIS)
   ============================================================================ */
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = /** @type {HTMLAnchorElement | null} */ (target.closest('a[href]'));
  if (!link) return;

  const href = (link.getAttribute('href') || '').trim();
  if (href === '#') {
    event.preventDefault();
    scrollToTarget(0);
    return;
  }

  if (href.startsWith('#') || href.startsWith('/#')) {
    const hash = href.startsWith('/#') ? href.slice(1) : href;
    const section = document.querySelector(hash);
    if (section instanceof HTMLElement) {
      event.preventDefault();
      scrollToTarget(section);
      try {
        history.replaceState(null, '', hash);
      } catch {
        // ignore
      }
    }
  }
});

/* ============================================================================
   2. HERO AMBIENT VIDEO (VIEWPORT PLAY/PAUSE + BANDWIDTH GUARD)
   ============================================================================ */
(function initHeroVideo() {
  const hero = document.querySelector('.hero-section');
  const heroVideo = /** @type {HTMLVideoElement | null} */ (byId('hero-ambient-video'));
  if (!hero || !heroVideo) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCompact = window.matchMedia('(max-width: 767px)').matches;
  const navConn = /** @type {any} */ (navigator).connection;
  const saveData = Boolean(navConn && navConn.saveData);

  if (reducedMotion || isCompact || saveData) {
    heroVideo.pause();
    heroVideo.classList.add('hidden');
    return;
  }

  const revealVideo = () => {
    heroVideo.classList.remove('hidden');
  };

  const hideOnError = () => {
    heroVideo.pause();
    heroVideo.classList.add('hidden');
  };

  heroVideo.addEventListener('error', hideOnError, { once: true });
  heroVideo.querySelectorAll('source').forEach((srcEl) => {
    srcEl.addEventListener('error', () => {
      if (heroVideo.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        hideOnError();
      }
    }, { once: true });
  });

  if (heroVideo.readyState >= 2) {
    revealVideo();
  } else {
    heroVideo.addEventListener('canplay', revealVideo, { once: true });
  }

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            heroVideo.play().catch(() => {});
          } else {
            heroVideo.pause();
          }
        });
      },
      { threshold: 0.2 }
    );
    io.observe(hero);
  } else {
    heroVideo.play().catch(() => {});
  }
})();

/* ============================================================================
   3. WORKS INDEX & DISCIPLINE FILTERS (#works-index)
   ============================================================================ */
const worksIndexEl = byId('works-index');
const worksCounterEl = byId('works-counter');
const filterBtns = /** @type {HTMLButtonElement[]} */ (Array.from(document.querySelectorAll('[data-work-filter]')));

let currentWorkFilter = 'TODO';

/** @param {string} filter */
function getFilteredWorks(filter) {
  if (!filter || filter === 'TODO') return VIDEO_WORKS;
  return VIDEO_WORKS.filter(
    (work) => work.platform === filter || (Array.isArray(work.tags) && work.tags.includes(filter))
  );
}

function updateFilterButtonStyles() {
  filterBtns.forEach((btn) => {
    const isActive = (btn.dataset.workFilter || 'TODO') === currentWorkFilter;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.className = `work-filter-btn fv-filter-pill rounded-full ${
      isActive ? 'is-active' : ''
    } px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[40px]`;
  });
}

/** @param {import('./data/videos.js').WorkItem} work */
function buildPreviewPayload(work) {
  const opt = resolveOptimizedImage(work.cover, false);
  const resolved = resolveDetailVideo(work.videoUrl);
  return {
    ...work,
    optimizedCover: opt.src,
    typeLabel: work.projectType || work.platform,
    isDirectVideo: Boolean(resolved && resolved.kind === 'video'),
    embedUrl: resolved && resolved.kind === 'video' ? resolved.src : '',
  };
}

function renderWorksIndex() {
  if (!worksIndexEl) return;
  const list = getFilteredWorks(currentWorkFilter);

  if (worksCounterEl) {
    worksCounterEl.textContent = `${String(list.length).padStart(2, '0')} ${list.length === 1 ? 'pieza' : 'piezas'}`;
  }

  const isEditorialShowcase = currentWorkFilter === 'TODO' && list.length >= 3;

  if (isEditorialShowcase) {
    const [leadWork, secondWork, thirdWork, ...restWorks] = list;
    const leadTitle = leadWork.displayTitle || leadWork.title;
    const secondTitle = secondWork.displayTitle || secondWork.title;
    const thirdTitle = thirdWork.displayTitle || thirdWork.title;

    const leadMedia = renderMediaBlockHtml({
      rawSrc: leadWork.cover,
      alt: `${leadTitle} — ${leadWork.hook}`,
      sizes: '(max-width: 1023px) 94vw, 62vw',
      preferHi: true,
      frameClass: 'media-frame media-clip-reveal aspect-video w-full rounded-[16px] overflow-hidden bg-[#13161C]',
      imgClass: 'media-img media-zoom-target',
      fallbackLabel: leadTitle,
    });

    const secondMedia = renderMediaBlockHtml({
      rawSrc: secondWork.cover,
      alt: `${secondTitle} — ${secondWork.hook}`,
      sizes: '(max-width: 1023px) 94vw, 54vw',
      preferHi: true,
      frameClass: 'media-frame media-clip-reveal aspect-[16/10] w-full rounded-[16px] overflow-hidden bg-[#13161C]',
      imgClass: 'media-img media-zoom-target',
      fallbackLabel: secondTitle,
    });

    const thirdMedia = renderMediaBlockHtml({
      rawSrc: thirdWork.cover,
      alt: `${thirdTitle} — ${thirdWork.hook}`,
      sizes: '(max-width: 1023px) 94vw, 38vw',
      preferHi: true,
      frameClass: 'media-frame media-clip-reveal aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-[#13161C]',
      imgClass: 'media-img media-zoom-target',
      fallbackLabel: thirdTitle,
    });

    const restHtml = restWorks.length
      ? `
        <div class="lg:col-span-12 pt-10 mt-2 border-t fv-border-line grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-10">
          ${restWorks
            .map((work) => {
              const title = work.displayTitle || work.title;
              const isVertical = work.orientation === '9:16';
              const mediaHtml = renderMediaBlockHtml({
                rawSrc: work.cover,
                alt: `${title} — ${work.hook}`,
                sizes: '(max-width: 767px) 92vw, 30vw',
                preferHi: true,
                frameClass: 'media-frame media-clip-reveal aspect-video w-full rounded-[14px] overflow-hidden bg-[#13161C]',
                imgClass: `media-img media-zoom-target ${isVertical ? 'object-[50%_20%]' : ''}`.trim(),
                fallbackLabel: title,
              });
              return `
                <button
                  type="button"
                  data-open-director="${escapeHtml(work.id)}"
                  data-work-id="${escapeHtml(work.id)}"
                  data-preview-work-id="${escapeHtml(work.id)}"
                  data-cursor="Explorar"
                  class="work-card group w-full text-left cursor-pointer focus-visible:outline-none"
                  aria-label="Abrir ficha audiovisual de ${escapeHtml(title)}"
                >
                  ${mediaHtml}
                  <div class="pt-3.5 flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <h3 class="font-display font-bold uppercase text-base sm:text-lg leading-[1.1] tracking-[-0.025em] fv-ink-text group-hover:text-[color:var(--accent-red)] transition-colors">
                        ${escapeHtml(title)}
                      </h3>
                      <p class="mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] fv-muted-text">
                        ${escapeHtml(work.client)} · ${escapeHtml(work.year)}
                      </p>
                    </div>
                    <span class="font-mono text-base fv-muted-text group-hover:text-[color:var(--accent-red)] transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5 shrink-0" aria-hidden="true">↗</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    worksIndexEl.innerHTML = `
      <article
        class="lg:col-span-12 pb-10 border-b fv-border-line"
        data-work-id="${escapeHtml(leadWork.id)}"
        data-preview-work-id="${escapeHtml(leadWork.id)}"
      >
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
          <div class="lg:col-span-8">
            <button
              type="button"
              data-open-director="${escapeHtml(leadWork.id)}"
              data-cursor="Explorar"
              class="work-card group block w-full text-left cursor-pointer focus-visible:outline-none"
              aria-label="Abrir ficha audiovisual de ${escapeHtml(leadTitle)}"
            >
              ${leadMedia}
            </button>
          </div>
          <div class="lg:col-span-4 flex flex-col justify-between gap-5">
            <div>
              <p class="font-mono text-[11px] uppercase tracking-[0.08em] fv-muted-text tabular-nums">
                01 · ${escapeHtml(leadWork.client)} · ${escapeHtml(leadWork.year)}
              </p>
              <button
                type="button"
                data-open-director="${escapeHtml(leadWork.id)}"
                class="block w-full text-left cursor-pointer focus-visible:outline-none group"
              >
                <h3 class="mt-2 font-display font-extrabold uppercase text-2xl sm:text-3xl md:text-4xl leading-[0.96] tracking-[-0.03em] fv-ink-text group-hover:text-[color:var(--accent-red)] transition-colors">
                  ${escapeHtml(leadTitle)}
                </h3>
              </button>
              <p class="mt-3 font-sans font-light text-sm md:text-[15px] leading-[1.62] fv-muted-text">
                ${escapeHtml(leadWork.hook)}
              </p>
            </div>
            <div class="pt-4 border-t fv-border-line flex flex-wrap items-center gap-5">
              <button
                type="button"
                data-open-director="${escapeHtml(leadWork.id)}"
                class="link-arrow-hover fv-meta-tag fv-ink-text hover:text-[color:var(--accent-red)] transition-colors cursor-pointer py-1"
              >
                <span>Ver ficha audiovisual</span>
                <span class="arrow-glyph" aria-hidden="true">↗</span>
              </button>
              <button
                type="button"
                data-open-gallery="${escapeHtml(leadWork.id)}"
                class="link-arrow-hover fv-meta-tag fv-muted-text hover:text-[color:var(--accent-red)] transition-colors cursor-pointer py-1"
              >
                <span>Galería</span>
                <span class="arrow-glyph" aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      <button
        type="button"
        data-open-director="${escapeHtml(secondWork.id)}"
        data-work-id="${escapeHtml(secondWork.id)}"
        data-preview-work-id="${escapeHtml(secondWork.id)}"
        data-cursor="Explorar"
        class="work-card group lg:col-span-7 w-full text-left cursor-pointer focus-visible:outline-none"
        aria-label="Abrir ficha audiovisual de ${escapeHtml(secondTitle)}"
      >
        ${secondMedia}
        <div class="pt-4 flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h3 class="font-display font-bold uppercase text-xl sm:text-2xl md:text-3xl leading-[1.04] tracking-[-0.025em] fv-ink-text group-hover:text-[color:var(--accent-red)] transition-colors">
              ${escapeHtml(secondTitle)}
            </h3>
            <p class="mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] fv-muted-text">
              02 · ${escapeHtml(secondWork.client)} · ${escapeHtml(secondWork.year)}
            </p>
          </div>
          <span class="font-mono text-base fv-muted-text group-hover:text-[color:var(--accent-red)] transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5 shrink-0" aria-hidden="true">↗</span>
        </div>
      </button>

      <button
        type="button"
        data-open-director="${escapeHtml(thirdWork.id)}"
        data-work-id="${escapeHtml(thirdWork.id)}"
        data-preview-work-id="${escapeHtml(thirdWork.id)}"
        data-cursor="Explorar"
        class="work-card group lg:col-span-5 w-full text-left cursor-pointer focus-visible:outline-none"
        aria-label="Abrir ficha audiovisual de ${escapeHtml(thirdTitle)}"
      >
        ${thirdMedia}
        <div class="pt-4 flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h3 class="font-display font-bold uppercase text-xl sm:text-2xl leading-[1.06] tracking-[-0.025em] fv-ink-text group-hover:text-[color:var(--accent-red)] transition-colors">
              ${escapeHtml(thirdTitle)}
            </h3>
            <p class="mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] fv-muted-text">
              03 · ${escapeHtml(thirdWork.client)} · ${escapeHtml(thirdWork.year)}
            </p>
          </div>
          <span class="font-mono text-base fv-muted-text group-hover:text-[color:var(--accent-red)] transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5 shrink-0" aria-hidden="true">↗</span>
        </div>
      </button>

      ${restHtml}
    `;
  } else {
    worksIndexEl.innerHTML = list
      .map((work) => {
        const title = work.displayTitle || work.title;
        const isVertical = work.orientation === '9:16';
        const mediaHtml = renderMediaBlockHtml({
          rawSrc: work.cover,
          alt: `${title} — ${work.hook}`,
          sizes: '(max-width: 767px) 92vw, 46vw',
          preferHi: true,
          frameClass: `media-frame media-clip-reveal ${isVertical ? 'aspect-[4/5] max-h-[54svh]' : 'aspect-video'} w-full rounded-[14px] overflow-hidden bg-[#13161C]`,
          imgClass: `media-img media-zoom-target ${isVertical ? 'object-[50%_18%]' : ''}`.trim(),
          fallbackLabel: title,
        });

        return `
          <button
            type="button"
            data-open-director="${escapeHtml(work.id)}"
            data-work-id="${escapeHtml(work.id)}"
            data-preview-work-id="${escapeHtml(work.id)}"
            data-cursor="Explorar"
            class="work-card group lg:col-span-6 w-full text-left cursor-pointer focus-visible:outline-none"
            aria-label="Abrir ficha audiovisual de ${escapeHtml(title)}"
          >
            ${mediaHtml}
            <div class="pt-3.5 flex items-start justify-between gap-4">
              <div class="min-w-0">
                <h3 class="font-display font-bold uppercase text-lg sm:text-xl md:text-2xl leading-[1.08] tracking-[-0.025em] fv-ink-text group-hover:text-[color:var(--accent-red)] transition-colors">
                  ${escapeHtml(title)}
                </h3>
                <p class="mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] fv-muted-text">
                  ${escapeHtml(work.client)} · ${escapeHtml(work.year)}
                </p>
              </div>
              <span class="font-mono text-base fv-muted-text group-hover:text-[color:var(--accent-red)] transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5 shrink-0" aria-hidden="true">↗</span>
            </div>
          </button>
        `;
      })
      .join('');
  }

  worksIndexEl.querySelectorAll('[data-preview-work-id]').forEach((el) => {
    const id = el.getAttribute('data-preview-work-id') || '';
    const work = VIDEO_WORKS.find((item) => item.id === id);
    if (!work) return;
    const payload = buildPreviewPayload(work);
    el.addEventListener('mouseenter', (ev) => {
      triggerFloatingPreview('show', /** @type {MouseEvent} */ (ev), payload);
    });
    el.addEventListener('mousemove', (ev) => {
      triggerFloatingPreview('move', /** @type {MouseEvent} */ (ev));
    });
    el.addEventListener('mouseleave', () => {
      triggerFloatingPreview('hide');
    });
  });

  bindDynamicWorkRows(worksIndexEl);
  refreshScrollTriggers();
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentWorkFilter = btn.dataset.workFilter || 'TODO';
    updateFilterButtonStyles();
    renderWorksIndex();
  });
});

updateFilterButtonStyles();
renderWorksIndex();

/* ============================================================================
   4. CURATED PHOTO MOSAIC (#photo-gallery-grid — EDITORIAL ONLY, DEDUPLICATED)
   ============================================================================ */
const editorialPhotos = getEditorialArchivePhotos();
const allCatalogPhotos = getAllPhotos();
const photoGridEl = byId('photo-gallery-grid');
const photoGridEl2 = byId('photo-gallery-grid-2');
const photoCounterEl = byId('photo-counter');

/** @param {string} orientation */
function resolveMosaicCardClass(orientation) {
  if (orientation === '16:9') return 'mosaic-card-wide';
  if (orientation === '4:3') return 'mosaic-card-landscape';
  if (orientation === '4:5') return 'mosaic-card-portrait';
  if (orientation === '9:16') return 'mosaic-card-vertical';
  if (orientation === '1:1') return 'mosaic-card-square';
  return 'mosaic-card-tall';
}

/**
 * Compute balanced 12-column desktop spans so authentic photo aspect ratios fit without trailing gaps.
 * @param {any[]} items
 * @returns {string[]}
 */
function resolveTrioColSpans(items) {
  if (items.length !== 3) return items.map(() => '');
  const isWide = (/** @type {any} */ item) => item.orientation === '4:3' || item.orientation === '16:9';
  const hasLandscape = items.some(isWide);
  if (hasLandscape) {
    const hasVertical916 = items.some((item) => item.orientation === '9:16');
    if (hasVertical916) {
      return items.map((item) => {
        if (isWide(item)) return 'md:col-span-5';
        if (item.orientation === '9:16') return 'md:col-span-3';
        return 'md:col-span-4';
      });
    }
    return items.map((item) => (isWide(item) ? 'md:col-span-6' : 'md:col-span-3'));
  }
  return ['md:col-span-4', 'md:col-span-4', 'md:col-span-4'];
}

/**
 * @param {any} photo
 * @param {number} idx
 * @param {string} [colSpanClass]
 */
function renderMosaicCardHtml(photo, idx, colSpanClass = '') {
  const globalIdx = editorialPhotos.findIndex((item) => item.id === photo.id);
  const cardClass = resolveMosaicCardClass(photo.orientation);
  const spanAttr = colSpanClass ? ` ${colSpanClass}` : '';
  const isVertical = photo.orientation === '3:4' || photo.orientation === '4:5' || photo.orientation === '9:16';
  const mediaHtml = renderMediaBlockHtml({
    rawSrc: photo.src,
    alt: photo.alt || photo.title,
    sizes: '(max-width: 767px) 50vw, 33vw',
    preferHi: false,
    frameClass: 'mosaic-media-frame media-frame media-clip-reveal',
    imgClass: `mosaic-img media-img media-zoom-target ${isVertical ? 'object-[50%_20%]' : ''}`.trim(),
    fallbackLabel: photo.title,
  });

  return `
    <button
      type="button"
      data-lightbox-index="${globalIdx >= 0 ? globalIdx : idx}"
      data-cursor="Ampliar"
      class="mosaic-card ${cardClass}${spanAttr} group focus-visible:outline-none"
      aria-label="${escapeHtml(photo.title)}"
    >
      ${mediaHtml}
      <div class="mosaic-caption">
        <div class="mosaic-caption-row">
          <span class="mosaic-caption-title">${escapeHtml(photo.title)}</span>
          <span class="mosaic-caption-arrow arrow-glyph" aria-hidden="true">↗</span>
        </div>
        <span class="mosaic-caption-meta">${escapeHtml(photo.client)} · ${escapeHtml(photo.year)}</span>
      </div>
    </button>
  `;
}

/**
 * @param {HTMLElement | null} container
 * @param {any[]} items
 * @param {number} startIndex
 */
function mountPhotoGrid(container, items, startIndex) {
  if (!container) return;
  const trioSpans = resolveTrioColSpans(items);
  container.innerHTML = items.map((photo, i) => renderMosaicCardHtml(photo, startIndex + i, trioSpans[i] || '')).join('');
  bindDynamicMosaicCards(container);
  container.querySelectorAll('[data-lightbox-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-lightbox-index') || 0);
      openPhotoLightbox(idx, editorialPhotos);
    });
  });
}

function renderPhotoMosaic() {
  if (!photoGridEl) return;

  const featured = editorialPhotos.filter((p) => p.featured);
  const curated = (featured.length >= 6 ? featured : editorialPhotos).slice(0, 6);

  if (photoCounterEl) {
    photoCounterEl.textContent = `${String(curated.length).padStart(2, '0')} de ${String(editorialPhotos.length).padStart(2, '0')} fotografías`;
  }

  if (photoGridEl2) {
    mountPhotoGrid(photoGridEl, curated.slice(0, 3), 0);
    mountPhotoGrid(photoGridEl2, curated.slice(3, 6), 3);
  } else {
    mountPhotoGrid(photoGridEl, curated, 0);
  }
}

renderPhotoMosaic();

/* ============================================================================
   4B. DOCUMENT-LEVEL PROJECT TRIGGER DELEGATION
   ============================================================================ */
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const directorTrigger = target.closest('[data-open-director]');
  if (directorTrigger instanceof HTMLElement) {
    event.preventDefault();
    event.stopPropagation();
    const workId = directorTrigger.getAttribute('data-open-director') || '';
    if (workId) openDirectorModal(workId);
    return;
  }

  const galleryTrigger = target.closest('[data-open-gallery]');
  if (galleryTrigger instanceof HTMLElement) {
    event.preventDefault();
    event.stopPropagation();
    const workId = galleryTrigger.getAttribute('data-open-gallery') || '';
    if (workId) openProjectGalleryModal(workId);
    return;
  }

  const workRow = target.closest('.work-row[data-work-id]');
  if (workRow instanceof HTMLElement && !target.closest('a, button')) {
    const workId = workRow.getAttribute('data-work-id') || '';
    if (workId) openDirectorModal(workId);
  }
});

/* ============================================================================
   5. DIRECTOR VIDEO MODAL (#director-modal)
   ============================================================================ */
const directorModal = /** @type {HTMLDialogElement | null} */ (byId('director-modal'));
/** @type {import('./data/videos.js').WorkItem | null} */
let selectedDirectorProject = null;
let activeDirectorIdx = -1;

function clearDirectorPlayer() {
  const playerShell = byId('modal-player-shell');
  if (!playerShell) return;
  playerShell.querySelectorAll('video').forEach((video) => {
    video.pause();
    video.removeAttribute('src');
  });
  playerShell.querySelectorAll('iframe').forEach((frame) => {
    frame.src = 'about:blank';
  });
  playerShell.innerHTML = '';
}

function resetDirectorModalState() {
  selectedDirectorProject = null;
  activeDirectorIdx = -1;
  if (directorModal) delete directorModal.dataset.projectKey;
  clearDirectorPlayer();

  const titleEl = byId('modal-project-title');
  if (titleEl) clearDynamicSplitLines(titleEl);

  const textIds = [
    'modal-slate-code',
    'modal-category-label',
    'modal-platform-badge',
    'modal-project-hook',
    'modal-client',
    'modal-role',
    'modal-year',
    'modal-format',
    'modal-brief',
    'modal-execution',
    'modal-position-counter',
  ];
  textIds.forEach((id) => {
    const el = byId(id);
    if (el) el.textContent = '';
  });
}

/**
 * @param {HTMLElement} shell
 * @param {string} posterSrc
 * @param {string} titleText
 * @param {string} badgeText
 */
function renderModalPlayerFallback(shell, posterSrc, titleText, badgeText) {
  shell.innerHTML = `
    <div class="relative block w-full h-full bg-[#090A0D]">
      <img
        src="${escapeHtml(posterSrc)}"
        alt="${escapeHtml(titleText)}"
        decoding="async"
        onerror="this.style.opacity='0';"
        class="w-full h-full object-cover opacity-60"
      />
      <span class="absolute inset-0 bg-gradient-to-t from-[#090A0D]/85 via-[#090A0D]/35 to-transparent pointer-events-none"></span>
      <span class="rounded-full absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center px-4 sm:px-5 py-3 max-w-[calc(100%-1.5rem)] text-center border border-white/25 bg-[#090A0D]/90 font-mono text-[11px] uppercase tracking-[0.08em] text-[#E8E8E2]/90">
        <span>${escapeHtml(badgeText)}</span>
      </span>
    </div>
  `;
}

/** @param {string} workId */
function openDirectorModal(workId) {
  if (!directorModal || !VIDEO_WORKS.length) return;
  const idx = VIDEO_WORKS.findIndex((w) => w.id === workId || w.projectId === workId);
  const nextIdx = idx >= 0 ? idx : 0;
  const nextProject = VIDEO_WORKS[nextIdx] || null;
  if (!nextProject) return;

  resetDirectorModalState();
  activeDirectorIdx = nextIdx;
  selectedDirectorProject = nextProject;

  if (!directorModal.open) {
    lockPageScroll();
    directorModal.showModal();
  }
  renderDirectorModal();
}

function renderDirectorModal() {
  const work = selectedDirectorProject || (activeDirectorIdx >= 0 ? VIDEO_WORKS[activeDirectorIdx] : null);
  if (!work || !directorModal) return;

  const title = work.displayTitle || work.title;
  directorModal.dataset.projectKey = work.id;

  const slateEl = byId('modal-slate-code');
  const catEl = byId('modal-category-label');
  const badgeEl = byId('modal-platform-badge');
  const titleEl = byId('modal-project-title');
  const hookEl = byId('modal-project-hook');
  const clientEl = byId('modal-client');
  const roleEl = byId('modal-role');
  const yearEl = byId('modal-year');
  const formatEl = byId('modal-format');
  const briefEl = byId('modal-brief');
  const execEl = byId('modal-execution');
  const counterEl = byId('modal-position-counter');
  const playerShell = byId('modal-player-shell');
  const scrollBody = byId('director-modal-scroll-body');

  if (slateEl) slateEl.textContent = String(activeDirectorIdx + 1).padStart(2, '0');
  if (catEl) catEl.textContent = work.type === 'CAMPAIGN' ? 'Campaña' : 'Dirección audiovisual';
  if (badgeEl) badgeEl.textContent = work.platform;
  if (titleEl) {
    clearDynamicSplitLines(titleEl);
    titleEl.textContent = title;
    titleEl.setAttribute('data-split-lines', '');
    prepareDynamicSplitLines(titleEl, true, false);
    requestAnimationFrame(() => titleEl.classList.add('is-revealed'));
  }
  if (hookEl) hookEl.textContent = work.hook;
  if (clientEl) clientEl.textContent = work.client;
  if (roleEl) roleEl.textContent = work.role;
  if (yearEl) yearEl.textContent = work.year;
  if (formatEl) formatEl.textContent = work.format;
  if (briefEl) briefEl.textContent = work.brief;
  if (execEl) execEl.textContent = work.execution;
  if (counterEl) {
    counterEl.textContent = `${String(activeDirectorIdx + 1).padStart(2, '0')} / ${String(VIDEO_WORKS.length).padStart(2, '0')}`;
  }

  if (playerShell) {
    clearDirectorPlayer();
    const opt = resolveOptimizedImage(work.cover, true);
    const resolved = resolveDetailVideo(work.videoUrl);
    const ratioClass = work.orientation === '9:16' ? 'aspect-[9/16] max-h-[58svh] mx-auto w-auto' : 'aspect-video w-full';

    playerShell.className = `fv-dialog-stage fv-border-line rounded-2xl relative ${ratioClass} border overflow-hidden`;

    if (!resolved) {
      renderModalPlayerFallback(playerShell, opt.src, title, 'Video no disponible en este archivo');
    } else {
      playerShell.innerHTML = `
        <button
          type="button"
          id="modal-play-trigger"
          data-cursor="Ver"
          class="video-poster-trigger group relative block w-full h-full cursor-pointer text-left"
          aria-label="Reproducir ${escapeHtml(title)}"
        >
          <img
            src="${escapeHtml(opt.src)}"
            alt="${escapeHtml(title)}"
            decoding="async"
            onerror="this.style.opacity='0';"
            class="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-500"
          />
          <span class="absolute inset-0 bg-gradient-to-t from-[#090A0D]/70 via-transparent to-transparent pointer-events-none"></span>
          <span class="rounded-full absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center gap-2.5 px-4 sm:px-5 py-3 max-w-[calc(100%-1.5rem)] text-center border border-white/50 bg-[#090A0D]/88 group-hover:bg-[color:var(--accent-red)] group-hover:border-[color:var(--accent-red)] group-hover:text-white font-mono text-[11px] uppercase tracking-[0.08em] text-[#E8E8E2] transition-colors">
            <span>▶ Reproducir · ${escapeHtml(resolved.platform)}</span>
          </span>
        </button>
      `;

      const playBtn = byId('modal-play-trigger');
      playBtn?.addEventListener('click', () => {
        if (resolved.kind === 'video') {
          playerShell.innerHTML = `
            <video controls autoplay playsinline preload="metadata" poster="${escapeHtml(opt.src)}" class="w-full h-full object-contain bg-black">
              <source src="${escapeHtml(resolved.src)}" />
            </video>
          `;
          const vidEl = playerShell.querySelector('video');
          const srcEl = playerShell.querySelector('source');
          const onVideoError = () => {
            renderModalPlayerFallback(playerShell, opt.src, title, 'No fue posible reproducir el video');
          };
          vidEl?.addEventListener('error', onVideoError, { once: true });
          srcEl?.addEventListener('error', onVideoError, { once: true });
        } else {
          const sep = resolved.src.includes('?') ? '&' : '?';
          playerShell.innerHTML = `
            <iframe
              src="${escapeHtml(`${resolved.src}${sep}autoplay=1`)}"
              title="${escapeHtml(title)}"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowfullscreen
              class="w-full h-full border-0"
            ></iframe>
          `;
        }
      });
    }
  }

  if (scrollBody) scrollBody.scrollTop = 0;
}

byId('modal-close-btn')?.addEventListener('click', () => {
  directorModal?.close();
  resetDirectorModalState();
});
byId('modal-prev-btn')?.addEventListener('click', () => {
  if (!VIDEO_WORKS.length) return;
  activeDirectorIdx = (activeDirectorIdx - 1 + VIDEO_WORKS.length) % VIDEO_WORKS.length;
  selectedDirectorProject = VIDEO_WORKS[activeDirectorIdx] || null;
  renderDirectorModal();
});
byId('modal-next-btn')?.addEventListener('click', () => {
  if (!VIDEO_WORKS.length) return;
  activeDirectorIdx = (activeDirectorIdx + 1) % VIDEO_WORKS.length;
  selectedDirectorProject = VIDEO_WORKS[activeDirectorIdx] || null;
  renderDirectorModal();
});
byId('modal-open-gallery-btn')?.addEventListener('click', () => {
  const targetId = selectedDirectorProject?.id || VIDEO_WORKS[activeDirectorIdx]?.id;
  directorModal?.close();
  resetDirectorModalState();
  if (targetId) openProjectGalleryModal(targetId);
});
directorModal?.addEventListener('close', () => {
  resetDirectorModalState();
  unlockPageScroll();
});
directorModal?.addEventListener('click', (e) => {
  if (e.target === directorModal) {
    directorModal.close();
    resetDirectorModalState();
  }
});

/* ============================================================================
   6. PROJECT GALLERY MODAL (#project-gallery-modal)
   ============================================================================ */
const projectGalleryModal = /** @type {HTMLDialogElement | null} */ (byId('project-gallery-modal'));
/** @type {import('./data/videos.js').WorkItem | null} */
let selectedGalleryProject = null;
let activeGalleryWorkIdx = -1;

function resetProjectGalleryModalState() {
  selectedGalleryProject = null;
  activeGalleryWorkIdx = -1;
  if (projectGalleryModal) delete projectGalleryModal.dataset.projectKey;

  const titleEl = byId('gallery-modal-title');
  if (titleEl) clearDynamicSplitLines(titleEl);

  const gridEl = byId('gallery-modal-grid');
  if (gridEl) gridEl.innerHTML = '';

  const textIds = [
    'gallery-modal-code',
    'gallery-modal-client',
    'gallery-modal-year',
    'gallery-modal-role',
    'gallery-modal-hook',
    'gallery-modal-brief',
    'gallery-modal-execution',
    'gallery-modal-counter',
  ];
  textIds.forEach((id) => {
    const el = byId(id);
    if (el) el.textContent = '';
  });
}

/** @param {string} workId */
function openProjectGalleryModal(workId) {
  if (!projectGalleryModal || !WORKS.length) return;
  const idx = WORKS.findIndex((w) => w.id === workId || w.projectId === workId);
  activeGalleryWorkIdx = idx >= 0 ? idx : 0;
  selectedGalleryProject = WORKS[activeGalleryWorkIdx] || null;
  if (!selectedGalleryProject) return;

  if (!projectGalleryModal.open) {
    lockPageScroll();
    projectGalleryModal.showModal();
  }
  renderProjectGalleryModal();
}

function renderProjectGalleryModal() {
  const work = selectedGalleryProject || (activeGalleryWorkIdx >= 0 ? WORKS[activeGalleryWorkIdx] : null);
  if (!work || !projectGalleryModal) return;

  const title = work.displayTitle || work.title;
  projectGalleryModal.dataset.projectKey = work.id;

  const items = getProjectGallery(work);
  const codeEl = byId('gallery-modal-code');
  const clientEl = byId('gallery-modal-client');
  const yearEl = byId('gallery-modal-year');
  const roleEl = byId('gallery-modal-role');
  const titleEl = byId('gallery-modal-title');
  const hookEl = byId('gallery-modal-hook');
  const briefEl = byId('gallery-modal-brief');
  const execEl = byId('gallery-modal-execution');
  const counterEl = byId('gallery-modal-counter');
  const gridEl = byId('gallery-modal-grid');
  const scrollBody = byId('gallery-modal-scroll-body');

  if (codeEl) codeEl.textContent = String(activeGalleryWorkIdx + 1).padStart(2, '0');
  if (clientEl) clientEl.textContent = work.client;
  if (yearEl) yearEl.textContent = work.year;
  if (roleEl) roleEl.textContent = work.role;
  if (titleEl) {
    clearDynamicSplitLines(titleEl);
    titleEl.textContent = title;
    titleEl.setAttribute('data-split-lines', '');
    prepareDynamicSplitLines(titleEl, true, false);
    requestAnimationFrame(() => titleEl.classList.add('is-revealed'));
  }
  if (hookEl) hookEl.textContent = work.hook;
  if (briefEl) briefEl.textContent = work.brief;
  if (execEl) execEl.textContent = work.execution;
  if (counterEl) {
    counterEl.textContent = `${String(activeGalleryWorkIdx + 1).padStart(2, '0')} / ${String(WORKS.length).padStart(2, '0')}`;
  }

  if (gridEl) {
    gridEl.innerHTML = items
      .map((item, idx) => {
        const colSpan = item.orientation === '16:9' || items.length === 1 ? 'md:col-span-12' : 'md:col-span-6';
        const aspect =
          item.orientation === '16:9'
            ? 'aspect-video'
            : item.orientation === '4:3'
            ? 'aspect-[4/3]'
            : item.orientation === '1:1'
            ? 'aspect-square'
            : 'aspect-[4/5]';
        const mediaHtml = renderMediaBlockHtml({
          rawSrc: item.src,
          alt: item.alt || title,
          sizes: '(max-width: 767px) 92vw, 46vw',
          preferHi: false,
          frameClass: `media-frame ${aspect} w-full`,
          imgClass: 'media-img media-zoom-target',
          fallbackLabel: title,
        });

        return `
          <figure class="${colSpan} flex flex-col gap-2">
            <button
              type="button"
              data-gallery-photo-src="${escapeHtml(item.src)}"
              data-cursor="Ampliar"
              class="group block w-full text-left cursor-pointer focus-visible:outline-none"
              aria-label="Ampliar lámina ${idx + 1} de ${escapeHtml(title)}"
            >
              ${mediaHtml}
            </button>
            <figcaption class="font-mono text-[10px] uppercase tracking-[0.08em] fv-muted-text">
              ${String(idx + 1).padStart(2, '0')} · ${escapeHtml(item.caption)}
            </figcaption>
          </figure>
        `;
      })
      .join('');

    gridEl.querySelectorAll('[data-gallery-photo-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-gallery-photo-src') || '';
        let matchIdx = allCatalogPhotos.findIndex((p) => p.src === src);
        if (matchIdx < 0) {
          matchIdx = allCatalogPhotos.findIndex((p) => p.workId === work.id || p.projectId === (work.projectId || work.id));
        }
        projectGalleryModal?.close();
        if (matchIdx >= 0) {
          openPhotoLightbox(matchIdx, allCatalogPhotos);
        }
      });
    });
  }

  if (scrollBody) scrollBody.scrollTop = 0;
}

byId('gallery-modal-close-btn')?.addEventListener('click', () => {
  projectGalleryModal?.close();
  resetProjectGalleryModalState();
});
byId('gallery-modal-prev-btn')?.addEventListener('click', () => {
  if (!WORKS.length) return;
  activeGalleryWorkIdx = (activeGalleryWorkIdx - 1 + WORKS.length) % WORKS.length;
  selectedGalleryProject = WORKS[activeGalleryWorkIdx] || null;
  renderProjectGalleryModal();
});
byId('gallery-modal-next-btn')?.addEventListener('click', () => {
  if (!WORKS.length) return;
  activeGalleryWorkIdx = (activeGalleryWorkIdx + 1) % WORKS.length;
  selectedGalleryProject = WORKS[activeGalleryWorkIdx] || null;
  renderProjectGalleryModal();
});
projectGalleryModal?.addEventListener('close', () => {
  resetProjectGalleryModalState();
  unlockPageScroll();
});
projectGalleryModal?.addEventListener('click', (e) => {
  if (e.target === projectGalleryModal) {
    projectGalleryModal.close();
    resetProjectGalleryModalState();
  }
});

/* ============================================================================
   7. MULTI-PHOTO LIGHTBOX (#photo-lightbox)
   ============================================================================ */
const photoLightbox = /** @type {HTMLDialogElement | null} */ (byId('photo-lightbox'));
const lightboxImg = /** @type {HTMLImageElement | null} */ (byId('lightbox-image'));
const lightboxZoomBtn = byId('lightbox-zoom-btn');
let activeLightboxPool = editorialPhotos;
/** @type {(import('./data/works.js').CatalogPhoto & { displayTitle: string; ambientPalette: [string, string, string] }) | null} */
let selectedLightboxPhoto = null;
let activeLightboxIdx = -1;
let isLightboxZoomed = false;

function resetPhotoLightboxState() {
  selectedLightboxPhoto = null;
  activeLightboxIdx = -1;
  activeLightboxPool = editorialPhotos;
  setLightboxZoom(false);
  if (photoLightbox) delete photoLightbox.dataset.projectKey;
  if (lightboxImg) {
    lightboxImg.removeAttribute('src');
    lightboxImg.alt = '';
  }
  ['lightbox-frame-code', 'lightbox-category', 'lightbox-counter', 'lightbox-title', 'lightbox-caption', 'lightbox-meta'].forEach((id) => {
    const el = byId(id);
    if (el) el.textContent = '';
  });
}

/** @param {boolean} zoomed */
function setLightboxZoom(zoomed) {
  isLightboxZoomed = zoomed;
  if (lightboxImg) {
    lightboxImg.classList.toggle('lightbox-img-zoomed', zoomed);
    lightboxImg.style.cursor = zoomed ? 'zoom-out' : 'zoom-in';
  }
  if (lightboxZoomBtn) {
    lightboxZoomBtn.setAttribute('aria-pressed', String(zoomed));
    lightboxZoomBtn.textContent = zoomed ? 'Zoom −' : 'Zoom +';
  }
}

/**
 * @param {number} idx
 * @param {typeof editorialPhotos} [pool]
 */
function openPhotoLightbox(idx, pool) {
  if (pool && pool.length) {
    activeLightboxPool = pool;
  }
  const sourceList = activeLightboxPool.length ? activeLightboxPool : editorialPhotos;
  if (!photoLightbox || !sourceList.length) return;
  activeLightboxIdx = ((idx % sourceList.length) + sourceList.length) % sourceList.length;
  selectedLightboxPhoto = sourceList[activeLightboxIdx] || null;
  if (!selectedLightboxPhoto) return;

  setLightboxZoom(false);
  if (!photoLightbox.open) {
    lockPageScroll();
    photoLightbox.showModal();
  }
  renderPhotoLightbox();
}

function renderPhotoLightbox() {
  const sourceList = activeLightboxPool.length ? activeLightboxPool : editorialPhotos;
  const photo = selectedLightboxPhoto || (activeLightboxIdx >= 0 ? sourceList[activeLightboxIdx] : null);
  if (!photo || !photoLightbox) return;
  photoLightbox.dataset.projectKey = photo.id;

  const opt = resolveOptimizedImage(photo.src, true);

  const frameEl = byId('lightbox-frame-code');
  const catEl = byId('lightbox-category');
  const counterEl = byId('lightbox-counter');
  const titleEl = byId('lightbox-title');
  const captionEl = byId('lightbox-caption');
  const metaEl = byId('lightbox-meta');
  const scrollZone = byId('lightbox-backdrop-zone');

  if (frameEl) frameEl.textContent = `FRAME ${String(activeLightboxIdx + 1).padStart(2, '0')}`;
  if (catEl) catEl.textContent = photo.theme;
  if (counterEl) {
    counterEl.textContent = `${String(activeLightboxIdx + 1).padStart(2, '0')} / ${String(sourceList.length).padStart(2, '0')}`;
  }
  if (lightboxImg) {
    lightboxImg.src = opt.src;
    if (opt.width && opt.height) {
      lightboxImg.width = opt.width;
      lightboxImg.height = opt.height;
    }
    lightboxImg.alt = photo.alt || photo.title;
  }
  if (titleEl) titleEl.textContent = photo.title;
  if (captionEl) captionEl.textContent = photo.caption;
  if (metaEl) metaEl.textContent = `${photo.client} · ${photo.role} · ${photo.year}`;
  if (scrollZone) scrollZone.scrollTop = 0;
}

lightboxZoomBtn?.addEventListener('click', () => setLightboxZoom(!isLightboxZoomed));
lightboxImg?.addEventListener('click', () => setLightboxZoom(!isLightboxZoomed));
byId('lightbox-close-btn')?.addEventListener('click', () => photoLightbox?.close());
byId('lightbox-prev-btn')?.addEventListener('click', () => {
  setLightboxZoom(false);
  openPhotoLightbox(activeLightboxIdx - 1);
});
byId('lightbox-next-btn')?.addEventListener('click', () => {
  setLightboxZoom(false);
  openPhotoLightbox(activeLightboxIdx + 1);
});
photoLightbox?.addEventListener('close', () => {
  resetPhotoLightboxState();
  unlockPageScroll();
});
photoLightbox?.addEventListener('click', (e) => {
  if (e.target === photoLightbox) photoLightbox.close();
});

document.addEventListener('keydown', (e) => {
  if (photoLightbox?.open) {
    if (e.key === 'ArrowLeft') openPhotoLightbox(activeLightboxIdx - 1);
    else if (e.key === 'ArrowRight') openPhotoLightbox(activeLightboxIdx + 1);
    return;
  }
  if (directorModal?.open) {
    if (e.key === 'ArrowLeft') {
      activeDirectorIdx = (activeDirectorIdx - 1 + VIDEO_WORKS.length) % VIDEO_WORKS.length;
      selectedDirectorProject = VIDEO_WORKS[activeDirectorIdx] || null;
      renderDirectorModal();
    } else if (e.key === 'ArrowRight') {
      activeDirectorIdx = (activeDirectorIdx + 1) % VIDEO_WORKS.length;
      selectedDirectorProject = VIDEO_WORKS[activeDirectorIdx] || null;
      renderDirectorModal();
    }
    return;
  }
  if (projectGalleryModal?.open) {
    if (e.key === 'ArrowLeft') {
      activeGalleryWorkIdx = (activeGalleryWorkIdx - 1 + WORKS.length) % WORKS.length;
      selectedGalleryProject = WORKS[activeGalleryWorkIdx] || null;
      renderProjectGalleryModal();
    } else if (e.key === 'ArrowRight') {
      activeGalleryWorkIdx = (activeGalleryWorkIdx + 1) % WORKS.length;
      selectedGalleryProject = WORKS[activeGalleryWorkIdx] || null;
      renderProjectGalleryModal();
    }
  }
});

/* ============================================================================
   8. CONTACT COPY & PORTFOLIO EXPORT
   ============================================================================ */
const copyEmailBtn = byId('copy-email-btn');
if (copyEmailBtn) {
  const defaultText = copyEmailBtn.textContent || 'Copiar correo';
  copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(SOCIAL_CONFIG.email);
      copyEmailBtn.textContent = 'Correo copiado ✓';
      window.setTimeout(() => {
        copyEmailBtn.textContent = defaultText;
      }, 2200);
    } catch {
      copyEmailBtn.textContent = SOCIAL_CONFIG.email;
    }
  });
}

/** @param {HTMLElement} [btn] */
function triggerExport(btn) {
  if (btn) {
    const htmlBtn = /** @type {HTMLButtonElement} */ (btn);
    htmlBtn.disabled = true;
    btn.innerHTML = `<span class="export-spinner">↻</span> Abriendo portafolio...`;
  }

  const curtain = byId('page-transition-curtain');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetUrl = '/portafolio?print=1';

  if (curtain && !reduced) {
    curtain.style.setProperty('--transition-veil', '#090A0D');
    curtain.classList.remove('is-entering', 'is-revealed');
    curtain.classList.add('is-active');
    window.setTimeout(() => {
      window.location.href = targetUrl;
    }, 320);
  } else {
    window.location.href = targetUrl;
  }
}

/** @type {any} */ (window).triggerExport = triggerExport;

/* ============================================================================
   9. HERO BACKDROP IMAGE CAROUSEL (ROTATING ATTACHED PHOTOS)
   ============================================================================ */
(function initHeroBackdropCarousel() {
  const backdropImg = /** @type {HTMLImageElement | null} */ (document.getElementById('hero-backdrop-img'));
  if (!backdropImg) return;

  const slides = [
    { src: '/assets/aistudio/IMG_0984_a27c49e6.jpg', width: 3456, height: 5184, focus: 'object-[50%_38%]' },
    { src: '/assets/aistudio/IMG_0900_55f0a756.jpg', width: 5184, height: 3456, focus: 'object-center' },
    { src: '/assets/aistudio/IMG_2237_739ce7c7.JPG', width: 5184, height: 3456, focus: 'object-center' },
  ];

  const applySlideMeta = (/** @type {{ src: string; width: number; height: number; focus: string }} */ slide) => {
    backdropImg.width = slide.width;
    backdropImg.height = slide.height;
    backdropImg.classList.remove('object-[50%_38%]', 'object-center');
    backdropImg.classList.add(slide.focus);
  };

  let currentIndex = 0;
  applySlideMeta(slides[0]);
  backdropImg.src = slides[0].src;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  slides.slice(1).forEach((slide) => {
    const pre = new Image();
    pre.src = slide.src;
  });

  window.setInterval(() => {
    const nextIndex = (currentIndex + 1) % slides.length;
    const nextSlide = slides[nextIndex];
    backdropImg.style.transition = 'opacity 0.8s ease';
    backdropImg.style.opacity = '0.2';
    window.setTimeout(() => {
      currentIndex = nextIndex;
      backdropImg.onerror = () => {
        backdropImg.onerror = null;
        backdropImg.style.opacity = '0.9';
      };
      applySlideMeta(nextSlide);
      backdropImg.src = nextSlide.src;
      backdropImg.style.opacity = '0.9';
    }, 800);
  }, 6000);
})();