// @ts-check
import gsap from 'gsap';
import {
  CATALOG_ITEMS,
  getCatalogItemById,
  resolveVerifiedImage,
  buildPictureHTML,
} from '../data/catalog.js';
import { resolveDetailVideo } from '../data/arte-projects.js';

/**
 * Shared Organic Editorial Project Viewer + Showreel Theater (Capa 4)
 * Replaces rigid <dialog> modals across `/` and `/archivo.html`:
 * - Organic GSAP power3.out clip-path reveal over #060A10
 * - Lenis pause/resume + data-lenis-prevent inertial scroll
 * - Full clean state reset between projects
 * - Wheel-to-horizontal + damped-drag plate rail
 * - Click-to-focus fullscreen image inspector (cubic-bezier(0.22, 1, 0.36, 1))
 * - Silent n-1 / n+1 preloading
 * - Mandatory footer continuation bar: Siguiente caso -> [Título + Preview] + Ver todo en Galería Total ↗
 */

let initialized = false;
/** @type {HTMLElement | null} */
let viewerEl = null;
/** @type {HTMLElement | null} */
let scrollContainer = null;
/** @type {HTMLElement | null} */
let focusOverlay = null;
/** @type {(() => void) | null} */
let railDragCleanup = null;
/** @type {(() => void) | undefined} */
let beforeOpenHook;
/** @type {(() => void) | undefined} */
let afterCloseHook;

/** @type {string | null} */
let activeItemId = null;
let isShowreelMode = false;
/** @type {Array<{ src: string; alt: string; caption: string }>} */
let currentPlates = [];
let activeFocusIndex = 0;

/** @param {string} str */
function escHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Silently preload previous & next catalog item covers/plates for instant navigation.
 * @param {number} currentIndex
 */
function preloadAdjacentCases(currentIndex) {
  if (!CATALOG_ITEMS.length) return;
  const indices = [
    (currentIndex - 1 + CATALOG_ITEMS.length) % CATALOG_ITEMS.length,
    (currentIndex + 1) % CATALOG_ITEMS.length,
  ];
  for (const idx of indices) {
    const candidate = CATALOG_ITEMS[idx];
    if (!candidate) continue;
    const cover = resolveVerifiedImage(candidate.coverBase, false);
    const preloadCover = new Image();
    preloadCover.src = cover.src;

    const firstPlate = candidate.galleryImages?.[0];
    if (firstPlate && firstPlate.base !== candidate.coverBase) {
      const plateRes = resolveVerifiedImage(firstPlate.base, false);
      const preloadPlate = new Image();
      preloadPlate.src = plateRes.src;
    }
  }
}

function lockBackgroundScroll() {
  beforeOpenHook?.();
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
}

function unlockBackgroundScroll() {
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
  afterCloseHook?.();
}

function closeFocusInspector() {
  if (!focusOverlay) return;
  focusOverlay.hidden = true;
  focusOverlay.setAttribute('aria-hidden', 'true');
  const img = /** @type {HTMLImageElement | null} */ (focusOverlay.querySelector('img'));
  if (img) img.src = '';
}

/** @param {number} index */
function openFocusInspector(index) {
  if (!focusOverlay || !currentPlates.length) return;
  const safeIndex = ((index % currentPlates.length) + currentPlates.length) % currentPlates.length;
  activeFocusIndex = safeIndex;
  const plate = currentPlates[safeIndex];

  const img = /** @type {HTMLImageElement | null} */ (focusOverlay.querySelector('[data-focus-img]'));
  const cap = focusOverlay.querySelector('[data-focus-caption]');
  const count = focusOverlay.querySelector('[data-focus-count]');

  if (img) {
    img.src = plate.src;
    img.alt = plate.alt;
  }
  if (cap) cap.textContent = plate.caption;
  if (count) {
    count.textContent = `${String(safeIndex + 1).padStart(2, '0')} / ${String(currentPlates.length).padStart(2, '0')}`;
  }

  focusOverlay.hidden = false;
  focusOverlay.setAttribute('aria-hidden', 'false');
}

function ensureViewerDom() {
  if (viewerEl && focusOverlay) return;

  viewerEl = document.getElementById('fv-project-viewer');
  if (!viewerEl) {
    viewerEl = document.createElement('div');
    viewerEl.id = 'fv-project-viewer';
    viewerEl.className = 'fv-sheet-viewer';
    viewerEl.hidden = true;
    viewerEl.setAttribute('role', 'dialog');
    viewerEl.setAttribute('aria-modal', 'true');
    viewerEl.setAttribute('aria-labelledby', 'fv-viewer-title');
    viewerEl.setAttribute('data-lenis-prevent', 'true');
    document.body.appendChild(viewerEl);
  }

  viewerEl.innerHTML = `
    <div class="fv-sheet-viewer__topbar">
      <div class="min-w-0 flex items-center gap-3 overflow-hidden">
        <span id="fv-viewer-counter" class="fv-meta-tag text-[var(--accent-cyan)] shrink-0">01 / 15</span>
        <span class="fv-meta-tag text-[var(--text-muted)] truncate" id="fv-viewer-topbar-meta"></span>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-viewer-prev class="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors cursor-pointer" aria-label="Proyecto anterior">
          ‹
        </button>
        <button type="button" data-viewer-next class="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors cursor-pointer" aria-label="Siguiente proyecto">
          ›
        </button>
        <button type="button" data-viewer-close class="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--accent-cyan)] hover:border-[var(--accent-cyan)] hover:text-[var(--bg-void)] fv-meta-tag transition-colors cursor-pointer">
          <span>Cerrar</span>
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    </div>
    <div id="fv-viewer-scroll" class="fv-sheet-viewer__scroll" data-lenis-prevent="true"></div>
  `;

  scrollContainer = document.getElementById('fv-viewer-scroll');

  focusOverlay = document.getElementById('fv-focus-overlay');
  if (!focusOverlay) {
    focusOverlay = document.createElement('div');
    focusOverlay.id = 'fv-focus-overlay';
    focusOverlay.className = 'fv-focus-overlay';
    focusOverlay.hidden = true;
    focusOverlay.setAttribute('aria-hidden', 'true');
    focusOverlay.setAttribute('role', 'dialog');
    focusOverlay.setAttribute('aria-modal', 'true');
    focusOverlay.innerHTML = `
      <div class="w-full max-w-[1240px] flex items-center justify-between mb-4">
        <span data-focus-count class="fv-meta-tag text-[var(--accent-cyan)]">01 / 01</span>
        <div class="flex items-center gap-2">
          <button type="button" data-focus-prev class="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-cyan)] cursor-pointer" aria-label="Imagen anterior">‹</button>
          <button type="button" data-focus-next class="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-cyan)] cursor-pointer" aria-label="Imagen siguiente">›</button>
          <button type="button" data-focus-close class="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--accent-cyan)] hover:text-[var(--bg-void)] fv-meta-tag cursor-pointer">Cerrar ✕</button>
        </div>
      </div>
      <img data-focus-img src="" alt="" />
      <div data-focus-caption class="mt-4 text-sm text-[var(--text-muted)] text-center max-w-[64ch]"></div>
    `;
    document.body.appendChild(focusOverlay);
  }

  viewerEl.querySelector('[data-viewer-close]')?.addEventListener('click', closeProjectViewer);
  viewerEl.querySelector('[data-viewer-prev]')?.addEventListener('click', () => stepCatalog(-1));
  viewerEl.querySelector('[data-viewer-next]')?.addEventListener('click', () => stepCatalog(1));

  focusOverlay.querySelector('[data-focus-close]')?.addEventListener('click', closeFocusInspector);
  focusOverlay.querySelector('[data-focus-prev]')?.addEventListener('click', () =>
    openFocusInspector(activeFocusIndex - 1)
  );
  focusOverlay.querySelector('[data-focus-next]')?.addEventListener('click', () =>
    openFocusInspector(activeFocusIndex + 1)
  );
  focusOverlay.addEventListener('click', (e) => {
    if (e.target === focusOverlay) closeFocusInspector();
  });
}

/** @param {number} dir */
function stepCatalog(dir) {
  if (!CATALOG_ITEMS.length) return;
  const idx = activeItemId ? CATALOG_ITEMS.findIndex((item) => item.id === activeItemId) : -1;
  const baseIdx = idx >= 0 ? idx : 0;
  const nextIdx = (baseIdx + dir + CATALOG_ITEMS.length) % CATALOG_ITEMS.length;
  openProjectViewer(CATALOG_ITEMS[nextIdx].id);
}

/**
 * Binds horizontal wheel redirection & damped drag-to-scroll on the editorial plate rail.
 * @param {HTMLElement} rail
 */
function bindPlateRailInteractions(rail) {
  railDragCleanup?.();

  let isDown = false;
  let dragged = false;
  let startX = 0;
  let startScrollLeft = 0;

  const onWheel = (/** @type {WheelEvent} */ e) => {
    if (rail.scrollWidth <= rail.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const atStart = rail.scrollLeft <= 2 && e.deltaY < 0;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2 && e.deltaY > 0;
      if (!atStart && !atEnd) {
        e.preventDefault();
        rail.scrollLeft += e.deltaY * 1.15;
      }
    }
  };

  const onPointerDown = (/** @type {PointerEvent} */ e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDown = true;
    dragged = false;
    startX = e.clientX;
    startScrollLeft = rail.scrollLeft;
  };

  const onPointerMove = (/** @type {PointerEvent} */ e) => {
    if (!isDown) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) dragged = true;
    rail.scrollLeft = startScrollLeft - dx * 1.1;
  };

  const onPointerUp = () => {
    isDown = false;
  };

  const onClickPlate = (/** @type {MouseEvent} */ e) => {
    if (dragged) {
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
      return;
    }
    const target = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-plate-index]') : null);
    if (!target) return;
    const idx = Number(target.getAttribute('data-plate-index') || '0');
    openFocusInspector(idx);
  };

  rail.addEventListener('wheel', onWheel, { passive: false });
  rail.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  rail.addEventListener('click', onClickPlate);

  railDragCleanup = () => {
    rail.removeEventListener('wheel', onWheel);
    rail.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    rail.removeEventListener('click', onClickPlate);
  };
}

/**
 * Reveal viewer sheet organically with GSAP power3.out clip-path when not already open.
 */
function revealViewerSheet() {
  if (!viewerEl) return;
  const wasHidden = viewerEl.hidden;
  viewerEl.hidden = false;
  viewerEl.setAttribute('aria-hidden', 'false');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (wasHidden && !prefersReduced) {
    gsap.fromTo(
      viewerEl,
      { clipPath: 'inset(5% 0% 5% 0%)', opacity: 0.86, scale: 0.98 },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        opacity: 1,
        scale: 1,
        duration: 0.54,
        ease: 'power3.out',
        clearProps: 'clipPath,transform,opacity',
      }
    );
  }
}

/**
 * Renders interactive video stage (native MP4/WebM or click-to-load Vimeo/YouTube embed) inside viewer.
 * @param {string} rawVideo
 * @param {string} coverBase
 * @param {string} title
 * @param {string} aspectRatio
 */
function buildMediaStageHTML(rawVideo, coverBase, title, aspectRatio) {
  const resolvedVideo = resolveDetailVideo(rawVideo);
  if (!resolvedVideo) return '';

  const cover = resolveVerifiedImage(coverBase, true);
  const ratioClass = aspectRatio === '4/5' ? 'aspect-[4/5] max-w-[460px] mx-auto' : 'aspect-video w-full';

  if (resolvedVideo.kind === 'video') {
    return `
      <div class="relative ${ratioClass} rounded-md overflow-hidden bg-[var(--bg-surface)]">
        <video
          id="fv-viewer-video"
          src="${escHtml(resolvedVideo.src)}"
          poster="${escHtml(cover.srcHd)}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-cover"
        ></video>
      </div>
    `;
  }

  return `
    <div id="fv-viewer-embed-stage" class="relative ${ratioClass} rounded-md overflow-hidden bg-[var(--bg-surface)]">
      <button
        type="button"
        id="fv-viewer-embed-trigger"
        data-embed-src="${escHtml(resolvedVideo.src)}"
        class="video-poster-trigger w-full h-full relative block"
        aria-label="Reproducir ${escHtml(title)}"
      >
        <img src="${escHtml(cover.srcHd)}" alt="${escHtml(title)}" class="w-full h-full object-cover" />
        <span class="video-play-badge">
          <span>▶</span>
          <span>Reproducir pieza (${escHtml(resolvedVideo.platform)})</span>
        </span>
      </button>
    </div>
  `;
}

/**
 * Opens an editorial case study sheet inside the shared organic viewer.
 * Completely resets state and scroll before rendering the target project.
 * @param {string} projectId
 * @param {{ focusPlateIndex?: number }} [opts]
 */
export function openProjectViewer(projectId, opts = {}) {
  ensureViewerDom();
  if (!viewerEl || !scrollContainer) return;

  const item = getCatalogItemById(projectId) || CATALOG_ITEMS[0];
  if (!item) return;

  const itemIdx = Math.max(0, CATALOG_ITEMS.findIndex((entry) => entry.id === item.id));
  const nextItem = CATALOG_ITEMS[(itemIdx + 1) % CATALOG_ITEMS.length];
  const nextThumb = resolveVerifiedImage(nextItem.coverBase, false);

  activeItemId = item.id;
  isShowreelMode = false;
  closeFocusInspector();

  // Build ordered gallery plates cleanly
  const frames = item.galleryImages?.length
    ? item.galleryImages
    : [{ base: item.coverBase, caption: item.briefShort, aspectRatio: item.aspectRatio, alt: item.alt }];

  currentPlates = frames.map((frame) => {
    const res = resolveVerifiedImage(frame.base, true);
    return {
      src: res.srcHd,
      alt: frame.alt || item.alt,
      caption: frame.caption || item.title,
    };
  });

  const counterEl = document.getElementById('fv-viewer-counter');
  const topMetaEl = document.getElementById('fv-viewer-topbar-meta');
  const prevBtn = /** @type {HTMLButtonElement | null} */ (viewerEl.querySelector('[data-viewer-prev]'));
  const nextBtn = /** @type {HTMLButtonElement | null} */ (viewerEl.querySelector('[data-viewer-next]'));
  if (prevBtn) prevBtn.hidden = false;
  if (nextBtn) nextBtn.hidden = false;
  if (counterEl) {
    counterEl.textContent = `${String(itemIdx + 1).padStart(2, '0')} / ${String(CATALOG_ITEMS.length).padStart(2, '0')}`;
  }
  if (topMetaEl) {
    topMetaEl.textContent = `${item.client} · ${item.year} · ${item.role}`;
  }

  const rawVideo = item.videoSrc || item.videoUrl || '';
  const mediaHtml = buildMediaStageHTML(rawVideo, item.coverBase, item.title, item.aspectRatio);

  const platesHtml = frames
    .map((frame, idx) => {
      const ar = frame.aspectRatio === '16/9' ? 'aspect-video' : frame.aspectRatio === '1/1' ? 'aspect-square' : 'aspect-[4/5]';
      const pic = buildPictureHTML(frame.base, frame.alt || item.alt, {
        sizes: '(max-width: 768px) 84vw, 680px',
        loading: idx === 0 ? 'eager' : 'lazy',
        className: 'w-full h-full object-cover',
      });
      return `
        <figure class="fv-sheet-plate">
          <button
            type="button"
            data-plate-index="${idx}"
            class="fv-sheet-plate__media ${ar} block w-full border-0 p-0 text-left"
            aria-label="Ampliar lámina ${idx + 1}: ${escHtml(frame.caption || item.title)}"
          >
            ${pic}
          </button>
          <figcaption class="flex items-baseline justify-between gap-4 pt-1">
            <span class="text-xs text-[var(--text-muted)] leading-snug">${escHtml(frame.caption || item.title)}</span>
            <span class="fv-meta-tag text-[var(--text-muted)] shrink-0">${String(idx + 1).padStart(2, '0')}</span>
          </figcaption>
        </figure>
      `;
    })
    .join('');

  scrollContainer.scrollTop = 0;
  scrollContainer.innerHTML = `
    <article class="editorial-container py-8 md:py-12">
      <header class="max-w-4xl">
        <div class="fv-meta-tag text-[var(--accent-cyan)] mb-3">
          ${escHtml(item.disciplineLabel)} · ${escHtml(item.client)} · ${escHtml(item.year)}
        </div>
        <h2 id="fv-viewer-title" class="font-display font-extrabold text-[clamp(1.75rem,4.5vw,3.75rem)] leading-[0.96] tracking-[-0.02em] uppercase text-[var(--text-primary)] heading-balance">
          ${escHtml(item.title)}
        </h2>
        <div class="mt-4 fv-meta-tag text-[var(--text-muted)]">
          ${escHtml(item.role)} · ${escHtml(item.tools)}
        </div>
      </header>

      ${mediaHtml ? `<section class="mt-8">${mediaHtml}</section>` : ''}

      <section class="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
        <div>
          <div class="fv-meta-tag text-[var(--text-muted)] mb-2">Propuesta</div>
          <p class="text-[15px] leading-relaxed text-[var(--text-primary)]">${escHtml(item.briefShort)}</p>
        </div>
        <div>
          <div class="fv-meta-tag text-[var(--text-muted)] mb-2">Ejecución</div>
          <p class="text-[15px] leading-relaxed text-[var(--text-muted)]">${escHtml(item.executionShort)}</p>
        </div>
      </section>
    </article>

    <section class="pt-4 pb-8" aria-label="Láminas del proyecto">
      <div class="editorial-container flex items-center justify-between mb-1">
        <span class="fv-meta-tag text-[var(--text-muted)]">Secuencia de láminas — Arrastra o haz clic para ampliar</span>
        <span class="fv-meta-tag text-[var(--text-muted)]">${String(frames.length).padStart(2, '0')} láminas</span>
      </div>
      <div id="fv-sheet-rail" class="fv-sheet-rail">
        ${platesHtml}
      </div>
    </section>

    <footer class="editorial-container py-10 border-t border-[var(--border-hairline)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6">
      <button
        type="button"
        id="fv-next-case-btn"
        data-next-case-id="${escHtml(nextItem.id)}"
        class="group flex items-center gap-4 text-left bg-transparent border-0 p-0 cursor-pointer"
      >
        <div class="w-24 h-16 rounded overflow-hidden bg-[var(--bg-surface)] shrink-0">
          <img src="${escHtml(nextThumb.src)}" alt="${escHtml(nextItem.alt)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
        <div class="min-w-0">
          <div class="fv-meta-tag text-[var(--accent-cyan)] mb-1">Siguiente caso →</div>
          <div class="font-display font-bold text-lg md:text-xl tracking-[-0.02em] text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)] transition-colors truncate">
            ${escHtml(nextItem.title)}
          </div>
        </div>
      </button>

      <a
        href="/archivo.html"
        class="fv-cta-secondary shrink-0 self-start md:self-center"
      >
        Ver todo en Galería Total ↗
      </a>
    </footer>
  `;

  // Wire embed trigger if Vimeo/YouTube
  const embedTrigger = document.getElementById('fv-viewer-embed-trigger');
  const embedStage = document.getElementById('fv-viewer-embed-stage');
  embedTrigger?.addEventListener('click', () => {
    const src = embedTrigger.getAttribute('data-embed-src');
    if (!src || !embedStage) return;
    const iframe = document.createElement('iframe');
    iframe.src = `${src}${src.includes('?') ? '&' : '?'}autoplay=1`;
    iframe.title = item.title;
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'w-full h-full border-0';
    embedStage.replaceChildren(iframe);
  });

  // Wire next case footer CTA
  const nextCaseBtn = document.getElementById('fv-next-case-btn');
  nextCaseBtn?.addEventListener('click', () => {
    openProjectViewer(nextItem.id);
  });

  const rail = document.getElementById('fv-sheet-rail');
  if (rail) bindPlateRailInteractions(rail);

  preloadAdjacentCases(itemIdx);
  lockBackgroundScroll();
  revealViewerSheet();

  if (typeof opts.focusPlateIndex === 'number') {
    openFocusInspector(opts.focusPlateIndex);
  }
}

/**
 * Dedicated Cinema Showreel Viewer triggered by Hero CTA (`#showreel-trigger`).
 */
export function openShowreelViewer() {
  ensureViewerDom();
  if (!viewerEl || !scrollContainer) return;

  activeItemId = null;
  isShowreelMode = true;
  currentPlates = [];
  closeFocusInspector();

  const counterEl = document.getElementById('fv-viewer-counter');
  const topMetaEl = document.getElementById('fv-viewer-topbar-meta');
  const prevBtn = /** @type {HTMLButtonElement | null} */ (viewerEl.querySelector('[data-viewer-prev]'));
  const nextBtn = /** @type {HTMLButtonElement | null} */ (viewerEl.querySelector('[data-viewer-next]'));
  if (prevBtn) prevBtn.hidden = true;
  if (nextBtn) nextBtn.hidden = true;
  if (counterEl) counterEl.textContent = 'SHOWREEL 2026';
  if (topMetaEl) topMetaEl.textContent = 'FOLLERTVISIONS® · DIRECCIÓN & MONTAJE';

  const firstCase = CATALOG_ITEMS[0];
  const firstThumb = resolveVerifiedImage(firstCase.coverBase, false);

  scrollContainer.scrollTop = 0;
  scrollContainer.innerHTML = `
    <article class="editorial-container py-8 md:py-12 max-w-6xl">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div class="fv-meta-tag text-[var(--accent-cyan)] mb-2">Dirección Audiovisual · 2025 — 2026</div>
          <h2 id="fv-viewer-title" class="font-display font-extrabold text-[clamp(1.75rem,4vw,3.25rem)] leading-[0.96] tracking-[-0.02em] uppercase text-[var(--text-primary)]">
            Reel de Dirección
          </h2>
        </div>
        <button
          type="button"
          id="fv-showreel-sound-btn"
          class="fv-cta-secondary shrink-0"
        >
          Sonido: Activado
        </button>
      </div>

      <div class="relative aspect-video w-full rounded-md overflow-hidden bg-[var(--bg-surface)]">
        <video
          id="fv-showreel-video"
          poster="/media/hero-poster-1600w.webp"
          controls
          autoplay
          playsinline
          preload="auto"
          class="w-full h-full object-cover"
        >
          <source src="/media/hero-reel-720p.webm" type="video/webm" />
          <source src="/media/hero-reel-720p.mp4" type="video/mp4" />
        </video>
      </div>

      <footer class="mt-10 pt-8 border-t border-[var(--border-hairline)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6">
        <button
          type="button"
          id="fv-next-case-btn"
          class="group flex items-center gap-4 text-left bg-transparent border-0 p-0 cursor-pointer"
        >
          <div class="w-24 h-16 rounded overflow-hidden bg-[var(--bg-surface)] shrink-0">
            <img src="${escHtml(firstThumb.src)}" alt="${escHtml(firstCase.alt)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          </div>
          <div>
            <div class="fv-meta-tag text-[var(--accent-cyan)] mb-1">Siguiente caso →</div>
            <div class="font-display font-bold text-lg md:text-xl tracking-[-0.02em] text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)] transition-colors">
              ${escHtml(firstCase.title)}
            </div>
          </div>
        </button>

        <a href="/archivo.html" class="fv-cta-secondary shrink-0 self-start md:self-center">
          Ver todo en Galería Total ↗
        </a>
      </footer>
    </article>
  `;

  const video = /** @type {HTMLVideoElement | null} */ (document.getElementById('fv-showreel-video'));
  const soundBtn = document.getElementById('fv-showreel-sound-btn');

  if (video && soundBtn) {
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      soundBtn.textContent = 'Activar sonido';
      video.play().catch(() => {});
    });

    soundBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      soundBtn.textContent = video.muted ? 'Activar sonido' : 'Sonido: Activado';
    });
  }

  document.getElementById('fv-next-case-btn')?.addEventListener('click', () => {
    openProjectViewer(firstCase.id);
  });

  lockBackgroundScroll();
  revealViewerSheet();
}

export function closeProjectViewer() {
  if (!viewerEl || viewerEl.hidden) return;
  closeFocusInspector();

  const videoEls = viewerEl.querySelectorAll('video');
  videoEls.forEach((v) => {
    v.pause();
    v.removeAttribute('src');
  });

  railDragCleanup?.();
  railDragCleanup = null;

  if (scrollContainer) {
    scrollContainer.innerHTML = '';
  }

  activeItemId = null;
  isShowreelMode = false;
  currentPlates = [];

  viewerEl.hidden = true;
  viewerEl.setAttribute('aria-hidden', 'true');
  unlockBackgroundScroll();
}

/**
 * Initialize viewer singleton & keyboard listeners once per page.
 * @param {{ onBeforeOpen?: () => void; onAfterClose?: () => void }} [opts]
 */
export function initProjectViewer(opts = {}) {
  beforeOpenHook = opts.onBeforeOpen;
  afterCloseHook = opts.onAfterClose;
  if (initialized) return;
  initialized = true;

  ensureViewerDom();

  document.addEventListener('keydown', (e) => {
    if (focusOverlay && !focusOverlay.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeFocusInspector();
      } else if (e.key === 'ArrowRight') {
        openFocusInspector(activeFocusIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        openFocusInspector(activeFocusIndex - 1);
      }
      return;
    }

    if (viewerEl && !viewerEl.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeProjectViewer();
      } else if (!isShowreelMode && e.key === 'ArrowRight') {
        stepCatalog(1);
      } else if (!isShowreelMode && e.key === 'ArrowLeft') {
        stepCatalog(-1);
      }
    }
  });
}
