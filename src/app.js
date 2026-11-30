// @ts-check
import { initThemeToggle } from './theme.js';
import { initSharedNav, renderMediaBlockHtml, escapeHtml } from './components/ui.js';
import {
  initMotionSystem,
  triggerFloatingPreview,
  bindDynamicWorkRows,
  bindDynamicMosaicCards,
  scrollToTarget,
  lockPageScroll,
  unlockPageScroll,
  refreshScrollTriggers,
  prepareDynamicSplitLines,
} from './motion.js';
import { initCustomCursor } from './cursor.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial, SOCIAL_CONFIG } from './config/social.js';
import { WORKS, getProjectGallery, getAllPhotos } from './data/works.js';
import { VIDEO_WORKS } from './data/videos.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { resolveDetailVideo } from './data/arte-projects.js';
import { openArteLoader } from './arte-loader.js';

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
  if (enterBtn) {
    enterBtn.disabled = true;
    enterBtn.setAttribute('aria-disabled', 'true');
    enterBtn.classList.remove('pointer-events-auto');
    enterBtn.classList.add('pointer-events-none');
  }

  let readyToEnter = false;
  let leaving = false;

  const dismissLoader = () => {
    if (!readyToEnter || leaving) return;
    leaving = true;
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
  window.addEventListener('keydown', handleKeydown);

  const DURATION = 1400;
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
    readyToEnter = true;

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
  };

  requestAnimationFrame(tick);
})();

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

function renderWorksIndex() {
  if (!worksIndexEl) return;
  const list = getFilteredWorks(currentWorkFilter);

  if (worksCounterEl) {
    worksCounterEl.textContent = `${String(list.length).padStart(2, '0')} ${list.length === 1 ? 'pieza' : 'piezas'}`;
  }

  worksIndexEl.innerHTML = list
    .map((work, idx) => {
      const title = work.displayTitle || work.title;
      const num = String(idx + 1).padStart(2, '0');
      const mediaHtml = renderMediaBlockHtml({
        rawSrc: work.cover,
        alt: `${title} — ${work.hook}`,
        sizes: '(max-width: 767px) 24vw, 128px',
        preferHi: false,
        frameClass: 'media-frame aspect-video w-16 sm:w-28 shrink-0',
        imgClass: 'media-img media-zoom-target',
        fallbackLabel: title,
      });

      return `
        <article
          class="work-row work-interactive group py-2.5 md:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-5 cursor-pointer"
          data-work-id="${escapeHtml(work.id)}"
          data-cursor="Explorar"
        >
          <button
            type="button"
            data-open-director="${escapeHtml(work.id)}"
            class="w-full flex items-center gap-3 sm:gap-5 min-w-0 text-left flex-1 focus-visible:outline-none cursor-pointer"
            aria-label="Abrir ficha audiovisual de ${escapeHtml(title)}"
          >
            <span class="fv-row-index font-mono text-xs uppercase tracking-[0.16em] fv-accent-text tabular-nums shrink-0">${num}</span>
            ${mediaHtml}
            <div class="fv-row-title-wrap min-w-0 flex-1">
              <h3 class="font-display font-extrabold uppercase text-base sm:text-xl md:text-2xl leading-[1.12] pb-0.5 tracking-[-0.02em] fv-ink-text group-hover:text-[color:var(--fv-accent-world-a)] transition-colors truncate">
                ${escapeHtml(title)}
              </h3>
              <p class="mt-1 font-sans font-light text-xs sm:text-sm fv-muted-text line-clamp-1 max-w-[54ch]">
                ${escapeHtml(work.hook)}
              </p>
            </div>
          </button>

          <div class="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pl-7 sm:pl-0 shrink-0 min-w-0 font-mono text-[11px] uppercase tracking-[0.14em] fv-muted-text">
            <span class="truncate">${escapeHtml(work.client)} · ${escapeHtml(work.year)}</span>
            <button
              type="button"
              data-open-director="${escapeHtml(work.id)}"
              class="editorial-link fv-ink-text cursor-pointer shrink-0 min-h-[44px] inline-flex items-center"
              aria-label="Ver ${escapeHtml(title)}"
            >
              <span>Ver ficha</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  bindDynamicWorkRows(worksIndexEl);
  refreshScrollTriggers();

  worksIndexEl.querySelectorAll('.work-row').forEach((row) => {
    const workId = row.getAttribute('data-work-id');
    const work = VIDEO_WORKS.find((item) => item.id === workId);
    if (!work) return;

    const opt = resolveOptimizedImage(work.cover, false);
    const resolved = resolveDetailVideo(work.videoUrl);
    const payload = {
      ...work,
      optimizedCover: opt.src,
      typeLabel: work.platform,
      isDirectVideo: resolved?.kind === 'video',
      embedUrl: resolved?.kind === 'video' ? resolved.src : '',
    };

    row.addEventListener('mouseenter', (e) => {
      triggerFloatingPreview('show', /** @type {MouseEvent} */ (e), payload);
    });
    row.addEventListener('mousemove', (e) => {
      triggerFloatingPreview('move', /** @type {MouseEvent} */ (e));
    });
    row.addEventListener('mouseleave', () => {
      triggerFloatingPreview('hide');
    });
  });

  worksIndexEl.querySelectorAll('[data-open-director]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-open-director') || '';
      openDirectorModal(id);
    });
  });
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
   4. CURATED PHOTO MOSAIC (#photo-gallery-grid)
   ============================================================================ */
const allCatalogPhotos = getAllPhotos();
const photoGridEl = byId('photo-gallery-grid');
const photoGridEl2 = byId('photo-gallery-grid-2');
const photoCounterEl = byId('photo-counter');

/** @param {string} orientation */
function resolveMosaicCardClass(orientation) {
  if (orientation === '16:9') return 'mosaic-card-wide';
  if (orientation === '4:3') return 'mosaic-card-landscape';
  if (orientation === '1:1') return 'mosaic-card-square';
  return 'mosaic-card-tall';
}

/**
 * @param {any} photo
 * @param {number} idx
 * @param {boolean} [isCurtainTrio]
 */
function renderMosaicCardHtml(photo, idx, isCurtainTrio = false) {
  const globalIdx = allCatalogPhotos.findIndex((item) => item.id === photo.id);
  const cardClass = isCurtainTrio ? 'mosaic-card-tall' : resolveMosaicCardClass(photo.orientation);
  const num = String(idx + 1).padStart(2, '0');
  const mediaHtml = renderMediaBlockHtml({
    rawSrc: photo.src,
    alt: photo.alt || photo.title,
    sizes: '(max-width: 767px) 50vw, 33vw',
    preferHi: false,
    frameClass: 'mosaic-media-frame media-frame media-clip-reveal',
    imgClass: 'mosaic-img media-img media-zoom-target',
    fallbackLabel: photo.title,
  });

  return `
    <button
      type="button"
      data-lightbox-index="${globalIdx >= 0 ? globalIdx : idx}"
      data-cursor="Ampliar"
      class="mosaic-card ${cardClass} group focus-visible:outline-none"
      aria-label="${escapeHtml(photo.title)} — ${num}"
    >
      ${mediaHtml}
      <div class="mosaic-caption">
        <div class="mosaic-caption-row">
          <span class="mosaic-caption-title">${num} — ${escapeHtml(photo.title)}</span>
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
 * @param {boolean} isCurtainTrio
 */
function mountPhotoGrid(container, items, startIndex, isCurtainTrio) {
  if (!container) return;
  container.innerHTML = items.map((photo, i) => renderMosaicCardHtml(photo, startIndex + i, isCurtainTrio)).join('');
  bindDynamicMosaicCards(container);
  container.querySelectorAll('[data-lightbox-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-lightbox-index') || 0);
      openPhotoLightbox(idx);
    });
  });
}

function renderPhotoMosaic() {
  if (!photoGridEl) return;

  const featured = allCatalogPhotos.filter((p) => p.featured);
  const curated = (featured.length >= 6 ? featured : allCatalogPhotos).slice(0, 6);

  if (photoCounterEl) {
    photoCounterEl.textContent = `Adelanto curado · ${String(curated.length).padStart(2, '0')} de ${String(allCatalogPhotos.length).padStart(2, '0')}`;
  }

  if (photoGridEl2) {
    mountPhotoGrid(photoGridEl, curated.slice(0, 3), 0, true);
    mountPhotoGrid(photoGridEl2, curated.slice(3, 6), 3, true);
  } else {
    mountPhotoGrid(photoGridEl, curated, 0, false);
  }
}

renderPhotoMosaic();

/* ============================================================================
   5. DIRECTOR VIDEO MODAL (#director-modal)
   ============================================================================ */
const directorModal = /** @type {HTMLDialogElement | null} */ (byId('director-modal'));
let activeDirectorIdx = 0;

function clearDirectorPlayer() {
  const playerShell = byId('modal-player-shell');
  if (playerShell) playerShell.innerHTML = '';
}

/** @param {string} workId */
function openDirectorModal(workId) {
  if (!directorModal || !VIDEO_WORKS.length) return;
  const idx = VIDEO_WORKS.findIndex((w) => w.id === workId);
  activeDirectorIdx = idx >= 0 ? idx : 0;
  if (!directorModal.open) {
    lockPageScroll();
    directorModal.showModal();
  }
  renderDirectorModal();
}

function renderDirectorModal() {
  const work = VIDEO_WORKS[activeDirectorIdx];
  if (!work) return;

  const title = work.displayTitle || work.title;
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
    titleEl.textContent = title;
    titleEl.setAttribute('data-split-lines', '');
    prepareDynamicSplitLines(titleEl, true);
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
    const opt = resolveOptimizedImage(work.cover, true);
    const resolved = resolveDetailVideo(work.videoUrl);
    const ratioClass = work.orientation === '9:16' ? 'aspect-[9/16] max-h-[58svh] mx-auto w-auto' : 'aspect-video w-full';

    playerShell.className = `fv-dialog-stage fv-border-line rounded-2xl relative ${ratioClass} border overflow-hidden`;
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
          class="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-500"
        />
        <span class="absolute inset-0 bg-gradient-to-t from-[#080808]/70 via-transparent to-transparent pointer-events-none"></span>
        <span class="rounded-full absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center gap-2.5 px-4 sm:px-5 py-3 max-w-[calc(100%-1.5rem)] text-center border border-white/50 bg-[#080808]/88 group-hover:bg-[color:var(--fv-accent-world-a)] group-hover:border-[color:var(--fv-accent-world-a)] group-hover:text-[#080808] font-mono text-[11px] uppercase tracking-[0.08em] text-[#F2F2EE] transition-colors">
          <span>▶ Reproducir${resolved ? ` · ${escapeHtml(resolved.platform)}` : ''}</span>
        </span>
      </button>
    `;

    const playBtn = byId('modal-play-trigger');
    playBtn?.addEventListener('click', () => {
      if (!resolved) return;
      if (resolved.kind === 'video') {
        playerShell.innerHTML = `
          <video controls autoplay playsinline preload="metadata" poster="${escapeHtml(opt.src)}" class="w-full h-full object-contain bg-black">
            <source src="${escapeHtml(resolved.src)}" />
          </video>
        `;
      } else {
        const sep = resolved.src.includes('?') ? '&' : '?';
        playerShell.innerHTML = `
          <iframe
            src="${escapeHtml(`${resolved.src}${sep}autoplay=1`)}"
            title="${escapeHtml(title)}"
            allow="autoplay; fullscreen; picture-in-picture"
            allowfullscreen
            class="w-full h-full border-0"
          ></iframe>
        `;
      }
    });
  }

  if (scrollBody) scrollBody.scrollTop = 0;
}

byId('modal-close-btn')?.addEventListener('click', () => directorModal?.close());
byId('modal-prev-btn')?.addEventListener('click', () => {
  activeDirectorIdx = (activeDirectorIdx - 1 + VIDEO_WORKS.length) % VIDEO_WORKS.length;
  renderDirectorModal();
});
byId('modal-next-btn')?.addEventListener('click', () => {
  activeDirectorIdx = (activeDirectorIdx + 1) % VIDEO_WORKS.length;
  renderDirectorModal();
});
byId('modal-open-gallery-btn')?.addEventListener('click', () => {
  const work = VIDEO_WORKS[activeDirectorIdx];
  if (work) openProjectGalleryModal(work.id);
  directorModal?.close();
});
directorModal?.addEventListener('close', () => {
  clearDirectorPlayer();
  unlockPageScroll();
});
directorModal?.addEventListener('click', (e) => {
  if (e.target === directorModal) directorModal.close();
});

/* ============================================================================
   6. PROJECT GALLERY MODAL (#project-gallery-modal)
   ============================================================================ */
const projectGalleryModal = /** @type {HTMLDialogElement | null} */ (byId('project-gallery-modal'));
let activeGalleryWorkIdx = 0;

/** @param {string} workId */
function openProjectGalleryModal(workId) {
  if (!projectGalleryModal || !WORKS.length) return;
  const idx = WORKS.findIndex((w) => w.id === workId || w.projectId === workId);
  activeGalleryWorkIdx = idx >= 0 ? idx : 0;
  if (!projectGalleryModal.open) {
    lockPageScroll();
    projectGalleryModal.showModal();
  }
  renderProjectGalleryModal();
}

function renderProjectGalleryModal() {
  const work = WORKS[activeGalleryWorkIdx];
  if (!work) return;

  const title = work.displayTitle || work.title;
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
    titleEl.textContent = title;
    titleEl.setAttribute('data-split-lines', '');
    prepareDynamicSplitLines(titleEl, true);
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
          imgClass: 'media-img',
          fallbackLabel: title,
        });

        return `
          <figure class="${colSpan} flex flex-col gap-2">
            <button
              type="button"
              data-gallery-photo-src="${escapeHtml(item.src)}"
              data-cursor="Ampliar"
              class="block w-full text-left cursor-pointer focus-visible:outline-none"
              aria-label="Ampliar lámina ${idx + 1} de ${escapeHtml(title)}"
            >
              ${mediaHtml}
            </button>
            <figcaption class="font-mono text-[10px] uppercase tracking-[0.08em] fv-muted-text">
              [ ${String(idx + 1).padStart(2, '0')} ] · ${escapeHtml(item.caption)}
            </figcaption>
          </figure>
        `;
      })
      .join('');

    gridEl.querySelectorAll('[data-gallery-photo-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-gallery-photo-src') || '';
        const matchIdx = allCatalogPhotos.findIndex((p) => p.src === src);
        if (matchIdx >= 0) {
          openPhotoLightbox(matchIdx);
        }
        projectGalleryModal?.close();
      });
    });
  }

  if (scrollBody) scrollBody.scrollTop = 0;
}

byId('gallery-modal-close-btn')?.addEventListener('click', () => projectGalleryModal?.close());
byId('gallery-modal-prev-btn')?.addEventListener('click', () => {
  activeGalleryWorkIdx = (activeGalleryWorkIdx - 1 + WORKS.length) % WORKS.length;
  renderProjectGalleryModal();
});
byId('gallery-modal-next-btn')?.addEventListener('click', () => {
  activeGalleryWorkIdx = (activeGalleryWorkIdx + 1) % WORKS.length;
  renderProjectGalleryModal();
});
projectGalleryModal?.addEventListener('close', unlockPageScroll);
projectGalleryModal?.addEventListener('click', (e) => {
  if (e.target === projectGalleryModal) projectGalleryModal.close();
});

/* ============================================================================
   7. MULTI-PHOTO LIGHTBOX (#photo-lightbox)
   ============================================================================ */
const photoLightbox = /** @type {HTMLDialogElement | null} */ (byId('photo-lightbox'));
const lightboxImg = /** @type {HTMLImageElement | null} */ (byId('lightbox-image'));
const lightboxZoomBtn = byId('lightbox-zoom-btn');
let activeLightboxIdx = 0;
let isLightboxZoomed = false;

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

/** @param {number} idx */
function openPhotoLightbox(idx) {
  if (!photoLightbox || !allCatalogPhotos.length) return;
  activeLightboxIdx = ((idx % allCatalogPhotos.length) + allCatalogPhotos.length) % allCatalogPhotos.length;
  setLightboxZoom(false);
  if (!photoLightbox.open) {
    lockPageScroll();
    photoLightbox.showModal();
  }
  renderPhotoLightbox();
}

function renderPhotoLightbox() {
  const photo = allCatalogPhotos[activeLightboxIdx];
  if (!photo) return;
  const opt = resolveOptimizedImage(photo.src, true);

  const frameEl = byId('lightbox-frame-code');
  const catEl = byId('lightbox-category');
  const counterEl = byId('lightbox-counter');
  const titleEl = byId('lightbox-title');
  const captionEl = byId('lightbox-caption');
  const metaEl = byId('lightbox-meta');
  const scrollZone = byId('lightbox-backdrop-zone');

  if (frameEl) frameEl.textContent = `[ FRAME ${String(activeLightboxIdx + 1).padStart(2, '0')} ]`;
  if (catEl) catEl.textContent = photo.theme;
  if (counterEl) {
    counterEl.textContent = `${String(activeLightboxIdx + 1).padStart(2, '0')} / ${String(allCatalogPhotos.length).padStart(2, '0')}`;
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
photoLightbox?.addEventListener('close', unlockPageScroll);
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
      renderDirectorModal();
    } else if (e.key === 'ArrowRight') {
      activeDirectorIdx = (activeDirectorIdx + 1) % VIDEO_WORKS.length;
      renderDirectorModal();
    }
    return;
  }
  if (projectGalleryModal?.open) {
    if (e.key === 'ArrowLeft') {
      activeGalleryWorkIdx = (activeGalleryWorkIdx - 1 + WORKS.length) % WORKS.length;
      renderProjectGalleryModal();
    } else if (e.key === 'ArrowRight') {
      activeGalleryWorkIdx = (activeGalleryWorkIdx + 1) % WORKS.length;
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
    const isDay = document.documentElement.classList.contains('theme-day');
    curtain.style.setProperty('--transition-veil', isDay ? '#F2F2EE' : '#080808');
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

  const images = [
    '/assets/aistudio/IMG_0984_a27c49e6.jpg',
    '/assets/aistudio/IMG_0900_55f0a756.jpg',
    '/assets/aistudio/IMG_2237_739ce7c7.JPG'
  ];

  let currentIndex = 0;
  backdropImg.src = images[0];

  setInterval(() => {
    currentIndex = (currentIndex + 1) % images.length;
    backdropImg.style.transition = 'opacity 0.8s ease';
    backdropImg.style.opacity = '0.2';
    setTimeout(() => {
      backdropImg.src = images[currentIndex];
      backdropImg.style.opacity = '0.75';
    }, 800);
  }, 6000);
})();