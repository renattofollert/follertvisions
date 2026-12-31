// @ts-check
import './sala.css';
import { WORKS, getProjectGallery } from '../data/works.js';
import { isVideoApproved } from '../data/edicion.js';
import { resolveOptimizedImage } from '../data/image-meta.js';
import { resolveDetailVideo } from '../utils/video-url.js';
import { escapeHtml } from './ui.js';
import { openImageInspector, closeImageInspector } from './image-inspector.js';
import {
  lockBodyScroll,
  unlockBodyScroll,
  trapTabFocus,
  setElementInert,
  prefersReducedMotion,
  registerOverlay,
  unregisterOverlay,
  isTopOverlay,
} from './overlay-utils.js';

/**
 * @typedef {{
 *   kind: 'video-embed' | 'video-file' | 'image';
 *   src: string;
 *   thumbSrc: string;
 *   posterSrc?: string;
 *   platform?: string;
 *   alt: string;
 *   caption: string;
 *   orientation: string;
 * }} ViewerMediaSlide
 */

const OVERLAY_ID = 'project-viewer';

let initialized = false;
/** @type {HTMLElement | null} */
let rootEl = null;
/** @type {HTMLElement | null} */
let panelEl = null;
/** @type {HTMLElement | null} */
let stageViewportEl = null;
/** @type {HTMLElement | null} */
let thumbsEl = null;
/** @type {HTMLElement | null} */
let metaRailEl = null;
/** @type {HTMLElement | null} */
let mediaCountEl = null;
/** @type {HTMLButtonElement | null} */
let mediaPrevBtn = null;
/** @type {HTMLButtonElement | null} */
let mediaNextBtn = null;
/** @type {HTMLButtonElement | null} */
let expandBtn = null;
/** @type {HTMLElement | null} */
let captionEl = null;

/** @type {(() => void) | undefined} */
let onBeforeOpenHook;
/** @type {(() => void) | undefined} */
let onAfterCloseHook;
/** @type {HTMLElement | null} */
let lastFocusedEl = null;
let scrollLocked = false;
let isClosing = false;
let savedScrollY = 0;

let activeWorkIndex = -1;
let sequence = WORKS.map((_,i)=>i);
let activeSlideIndex = 0;
/** @type {ViewerMediaSlide[]} */
let activeSlides = [];
/** @type {Array<{ src: string; alt: string; caption: string }>} */
let inspectorImages = [];
let swipeStartX = 0;
let swipeActive = false;
let swipeStartY = 0;
let suppressTapUntil = 0;
let changeDirection = 1;

/** @param {HTMLElement} el @param {number} dx @param {number} dy */
function reveal(el, dx, dy) {
  if (prefersReducedMotion() || !el.animate) return;
  el.getAnimations().forEach(animation => animation.cancel());
  el.animate([
    {opacity: 0, transform: `translate3d(${dx}px,${dy}px,0)`},
    {opacity: 1, transform: 'translate3d(0,0,0)'}
  ], {duration: 350, easing: 'cubic-bezier(.2,.7,.18,1)'});
}


/** @returns {HTMLElement[]} */
function getPageBackgroundNodes() {
  /** @type {HTMLElement[]} */
  const nodes = [];
  const main = document.querySelector('main');
  const header = document.getElementById('site-header');
  if (main instanceof HTMLElement) nodes.push(main);
  if (header instanceof HTMLElement) nodes.push(header);
  return nodes;
}

/** @param {boolean} isInert */
function setPageInert(isInert) {
  getPageBackgroundNodes().forEach((el) => setElementInert(el, isInert));
}

function stopActiveVideos() {
  if (!stageViewportEl) return;
  stageViewportEl.querySelectorAll('video').forEach((v) => {
    v.pause();
    v.removeAttribute('src');
    v.load();
  });
  stageViewportEl.querySelectorAll('iframe').forEach((frame) => {
    frame.src = 'about:blank';
    frame.remove();
  });
}

function ensureDom() {
  if (rootEl) return;

  rootEl = document.createElement('div');
  rootEl.id = 'fv-project-viewer';
  rootEl.className = 'fv-viewer no-print';
  rootEl.hidden = true;
  rootEl.setAttribute('aria-hidden', 'true');
  rootEl.setAttribute('role', 'dialog');
  rootEl.setAttribute('aria-modal', 'true');
  rootEl.setAttribute('aria-labelledby', 'fv-viewer-title');
  rootEl.setAttribute('data-lenis-prevent', 'true');

  // Papel (#F6F0DF) panel over restrained translucent Tinta (#101D31) backdrop.
  // Desktop ~70% media / ~30% info. Clear next-project flow with zero dead ends.
  rootEl.innerHTML = `
    <div class="fv-viewer__backdrop" data-viewer-backdrop="true"></div>
    <div class="fv-viewer__panel" data-surface="paper" role="document">
      <div class="fv-viewer__topbar">
        <span class="case-author">Renato Follert</span>
        <span id="case-position" aria-live="polite" class="fv-meta-tag"></span>
        <button type="button" data-viewer-close class="fv-viewer__close" aria-label="Cerrar proyecto">
          <span>Cerrar</span>
          <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5l14 14M19 5 5 19"/></svg></span>
        </button>
      </div>

      <div class="fv-viewer__body">
        <div class="fv-viewer__media-col">
          <div id="fv-viewer-stage" class="fv-viewer__stage">
            <div id="fv-viewer-stage-viewport" class="fv-viewer__stage-viewport"></div>
          </div>
          <div class="case-controls">
            <div class="case-steps">
            <button type="button" id="fv-viewer-media-prev" class="fv-viewer__stage-nav fv-viewer__stage-nav--prev" aria-label="Lámina anterior"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
              <span id="fv-viewer-media-count" aria-live="polite" class="fv-meta-tag tabular-nums"></span>
            <button type="button" id="fv-viewer-media-next" class="fv-viewer__stage-nav fv-viewer__stage-nav--next" aria-label="Lámina siguiente"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
            </div>
            <button type="button" id="fv-viewer-expand" class="fv-viewer__expand" aria-label="Ampliar imagen">
              <span>Ampliar</span>
              <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
            </button>
          </div>
          <div class="fv-viewer__stage-footer">
            <p id="fv-viewer-caption" class="fv-viewer__caption"></p>

          </div>

          <div id="fv-viewer-thumbs" class="fv-viewer__thumbs" role="group" aria-label="Secuencia del proyecto"></div>
        </div>

        <aside id="fv-viewer-meta" class="fv-viewer__meta-col"></aside>
      </div>

      <nav class="fv-viewer__project-nav" aria-label="Navegar entre proyectos">
        <button type="button" data-viewer-prev-project class="fv-viewer__nav-btn" aria-label="Proyecto anterior">
          <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12H4m7-7-7 7 7 7"/></svg></span>
          <span>Proyecto anterior</span>
        </button>
        <button type="button" data-viewer-next-project class="fv-viewer__nav-btn fv-viewer__nav-btn--primary" aria-label="Siguiente proyecto">
          <span>Siguiente proyecto</span>
          <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></span>
        </button>
      </nav>
    </div>
  `;

  document.body.appendChild(rootEl);

  panelEl = /** @type {HTMLElement | null} */ (rootEl.querySelector('.fv-viewer__panel'));
  stageViewportEl = document.getElementById('fv-viewer-stage-viewport');
  thumbsEl = document.getElementById('fv-viewer-thumbs');
  metaRailEl = document.getElementById('fv-viewer-meta');
  mediaCountEl = document.getElementById('fv-viewer-media-count');
  mediaPrevBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-viewer-media-prev'));
  mediaNextBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-viewer-media-next'));
  expandBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-viewer-expand'));
  captionEl = document.getElementById('fv-viewer-caption');

  rootEl.querySelector('[data-viewer-close]')?.addEventListener('click', closeProjectViewer);
  rootEl.querySelector('[data-viewer-backdrop]')?.addEventListener('click', closeProjectViewer);
  rootEl.querySelector('[data-viewer-prev-project]')?.addEventListener('click', () => stepWork(-1));
  rootEl.querySelector('[data-viewer-next-project]')?.addEventListener('click', () => stepWork(1));
  mediaPrevBtn?.addEventListener('click', () => stepSlide(-1));
  mediaNextBtn?.addEventListener('click', () => stepSlide(1));
  expandBtn?.addEventListener('click', openActiveImageInInspector);

  thumbsEl?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-slide-index]') : null;
    if (!btn) return;
    setActiveSlide(Number(btn.getAttribute('data-slide-index') || '0'), true);
  });

  stageViewportEl?.addEventListener('pointercancel', () => { swipeActive = false; });
  stageViewportEl?.addEventListener('click', e => {
    if (e.detail && performance.now() < suppressTapUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  stageViewportEl?.addEventListener(
    'pointerdown',
    (e) => {
      swipeActive = false;
      suppressTapUntil = 0;
      if (!e.isPrimary || e.pointerType === 'mouse') return;
      if (!(e.target instanceof Element) || !e.target.closest('#fv-viewer-stage-img-btn')) return;
      swipeStartY = e.clientY;
      swipeStartX = e.clientX;
      swipeActive = true;
    },
    { passive: true }
  );
  stageViewportEl?.addEventListener(
    'pointerup',
    (e) => {
      if (!swipeActive) return;
      swipeActive = false;
      const dx = e.clientX - swipeStartX;
      if (Math.abs(dx) > Math.max(44, Math.abs(e.clientY - swipeStartY)*1.3) && activeSlides.length > 1) {
        suppressTapUntil = performance.now() + 400;
        stepSlide(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}

function openActiveImageInInspector() {
  const slide = activeSlides[activeSlideIndex];
  if (!slide || slide.kind !== 'image' || !inspectorImages.length) return;
  const imgIdx = inspectorImages.findIndex((img) => img.src === slide.src);
  const start = imgIdx >= 0 ? imgIdx : 0;
  const trigger = /** @type {HTMLElement | null} */ (document.activeElement instanceof HTMLElement ? document.activeElement : expandBtn);

  setElementInert(rootEl, true);
  openImageInspector(inspectorImages, start, {
    manageScrollLock: false,
    triggerEl: trigger,
    onClose: () => {
      setElementInert(rootEl, false);
    },
  });
}

/** @param {number} idx */
function setActiveSlide(idx, animate = false) {
  if (!stageViewportEl || !activeSlides.length) return;
  const safe = ((idx % activeSlides.length) + activeSlides.length) % activeSlides.length;
  const direction = idx < activeSlideIndex ? -1 : 1;
  const keepFocus = stageViewportEl.contains(document.activeElement);
  const old = stageViewportEl.querySelector('img');
  activeSlideIndex = safe;
  const slide = activeSlides[safe];

  stopActiveVideos();

  if (slide.kind === 'video-file') {
    const ratioClass = slide.orientation === '9:16' ? 'fv-viewer__video--vertical' : 'fv-viewer__video--wide';
    stageViewportEl.innerHTML = `
      <div class="fv-viewer__video ${ratioClass}">
        <video
          src="${escapeHtml(slide.src)}"
          poster="${escapeHtml(slide.posterSrc || slide.thumbSrc)}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-cover"
        ></video>
      </div>
    `;
  } else if (slide.kind === 'video-embed') {
    const ratioClass = slide.orientation === '9:16' ? 'fv-viewer__video--vertical' : 'fv-viewer__video--wide';
    stageViewportEl.innerHTML = `
      <div id="fv-viewer-embed-wrap" class="fv-viewer__video ${ratioClass}">
        <button
          type="button"
          id="fv-viewer-embed-play"
          class="video-poster-trigger w-full h-full relative block"
          aria-label="Reproducir ${escapeHtml(slide.alt)}"
        >
          <img src="${escapeHtml(slide.posterSrc || slide.thumbSrc)}" alt="${escapeHtml(slide.alt)}" class="w-full h-full object-cover" />
          <span class="video-play-badge">
            <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8"><path d="M6 4v16l14-8Z"/></svg></span>
            <span>Reproducir (${escapeHtml(slide.platform || 'Video')})</span>
          </span>
        </button>
      </div>
    `;
    const playBtn = document.getElementById('fv-viewer-embed-play');
    const wrap = document.getElementById('fv-viewer-embed-wrap');
    playBtn?.addEventListener('click', () => {
      if (!wrap) return;
      const iframe = document.createElement('iframe');
      iframe.src = `${slide.src}${slide.src.includes('?') ? '&' : '?'}autoplay=1`;
      iframe.title = slide.alt;
      iframe.allow = 'autoplay; fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      iframe.className = 'w-full h-full border-0';
      wrap.replaceChildren(iframe);
    });
  } else {
    stageViewportEl.innerHTML = `
      <button type="button" id="fv-viewer-stage-img-btn" class="fv-viewer__stage-img-btn" aria-label="Ampliar: ${escapeHtml(slide.caption || slide.alt)}">
        <img src="${escapeHtml(slide.src)}" alt="${escapeHtml(slide.alt)}" decoding="async" class="fv-viewer__stage-img" />
      </button>
    `;
    document.getElementById('fv-viewer-stage-img-btn')?.addEventListener('click', openActiveImageInInspector);
  }

  const image = stageViewportEl.querySelector('img');
  if (keepFocus) (stageViewportEl.querySelector('button') || stageViewportEl.querySelector('video'))?.focus({preventScroll:true});
  if (image && slide.kind === 'image') {
    const viewport = stageViewportEl;
    const trigger = lastFocusedEl?.querySelector('img');
    const preview = animate ? old : trigger;
    const from = preview?.getBoundingClientRect();
    if (preview?.naturalWidth && !image.complete) {
      const still = new Image();
      still.src = preview.currentSrc || preview.src;
      still.alt = '';
      still.className = 'case-still';
      viewport.append(still);
    }
    const ready = () => {
      if (image.parentElement?.parentElement !== viewport) return;
      viewport.querySelector('.case-still')?.remove();
      if (!image.naturalWidth) {
        const note = document.createElement('p');
        note.textContent = 'No se pudo cargar esta imagen.';
        viewport.replaceChildren(note);
        if (expandBtn) expandBtn.hidden = true;
        return;
      }
      if (prefersReducedMotion() || !image.animate) return;
      const box = image.getBoundingClientRect();
      if (!animate && from?.width && from.bottom > 0 && from.top < innerHeight) {
        const x = from.left + from.width/2 - box.left - box.width/2;
        const y = from.top + from.height/2 - box.top - box.height/2;
        const scale = Math.max(.45, Math.min(1, from.width / Math.max(1,box.width)));
        image.animate([
          {opacity:.5, transform:`translate3d(${x}px,${y}px,0) scale(${scale})`},
          {opacity:1, transform:'translate3d(0,0,0) scale(1)'}
        ], {duration:440,easing:'cubic-bezier(.2,.78,.2,1)'});
      } else {
        reveal(image, animate ? direction * 32 : 0, animate ? 0 : 10);
      }
    };
    if (image.complete) ready();
    else {
      image.addEventListener('load', ready, {once:true});
      image.addEventListener('error', ready, {once:true});
    }
  }
  if (expandBtn) expandBtn.hidden = slide.kind !== 'image';
  if (captionEl) captionEl.textContent = slide.caption || slide.alt || '';
  if (mediaCountEl) {
    mediaCountEl.textContent = activeSlides.length > 1
      ? `${String(safe + 1).padStart(2, '0')} / ${String(activeSlides.length).padStart(2, '0')}`
      : '';
  }

  const single = activeSlides.length <= 1;
  if (mediaPrevBtn) mediaPrevBtn.hidden = single;
  if (mediaNextBtn) mediaNextBtn.hidden = single;

  if (thumbsEl) {
    thumbsEl.querySelectorAll('[data-slide-index]').forEach((btn, i) => {
      const current = i === safe;
      btn.classList.toggle('is-active', current);
      btn.setAttribute('aria-pressed', String(current));
      if (current && btn instanceof HTMLElement) {
        const rail = btn.parentElement;
        if (rail) rail.scrollLeft = btn.offsetLeft - (rail.clientWidth - btn.offsetWidth)/2;
      }
    });
  }


}

/** @param {number} dir */
function stepSlide(dir) {
  if (activeSlides.length <= 1) return;
  setActiveSlide(activeSlideIndex + dir, true);
}

/** @param {number} dir */
function stepWork(dir) {
  if (sequence.length < 2) return;
  changeDirection = dir;
  const base = sequence.indexOf(activeWorkIndex);
  openProjectByIndex(sequence[(base + dir + sequence.length) % sequence.length], 0);
}

/**
 * @param {import('../data/videos.js').WorkItem} work
 * @param {boolean} [includeVideo]
 * @returns {ViewerMediaSlide[]}
 */
function buildSlides(work, includeVideo = true) {
  /** @type {ViewerMediaSlide[]} */
  const slides = [];
  const videoAllowed = includeVideo && isVideoApproved(work.projectId);
  const rawVideo = videoAllowed ? work.videoUrl || '' : '';
  const resolved = rawVideo ? resolveDetailVideo(rawVideo) : null;
  const coverHi = resolveOptimizedImage(work.cover, true);
  const coverSm = resolveOptimizedImage(work.cover, false);

  if (resolved) {
    slides.push({
      kind: resolved.kind === 'video' ? 'video-file' : 'video-embed',
      src: resolved.src,
      posterSrc: coverHi.src,
      thumbSrc: coverSm.src,
      platform: resolved.kind === 'video' ? 'Video' : resolved.platform,
      alt: work.displayTitle || work.title,
      caption: work.hook || work.title,
      orientation: work.orientation || '16:9',
    });
  }

  const gallery = getProjectGallery(work);
  gallery.forEach((frame) => {
    const hi = resolveOptimizedImage(frame.src, true);
    const sm = resolveOptimizedImage(frame.src, false);
    slides.push({
      kind: 'image',
      src: hi.src,
      thumbSrc: sm.src,
      alt: frame.alt,
      caption: frame.caption,
      orientation: frame.orientation || work.orientation || '16:9',
    });
  });

  return slides;
}

/**
 * @param {number} idx
 * @param {number} [initialSlide]
 * @param {HTMLElement | null} [triggerEl]
 */
function openProjectByIndex(idx, initialSlide = 0, triggerEl = null) {
  ensureDom();
  if (!rootEl || !panelEl || !metaRailEl || !thumbsEl || !WORKS.length) return;

  const safeIdx = ((idx % WORKS.length) + WORKS.length) % WORKS.length;
  const work = WORKS[safeIdx];
  const wasHidden = rootEl.hidden;

  activeWorkIndex = safeIdx;
  const position = sequence.indexOf(safeIdx);
  const counter = rootEl.querySelector('#case-position');
  if (counter) counter.textContent = sequence.length > 1 ? `Proyecto ${position+1} de ${sequence.length}` : '';
  const next = WORKS[sequence[(position+1)%sequence.length]];
  const nextLabel = rootEl.querySelector('[data-viewer-next-project] span:first-child');
  if (nextLabel && next) nextLabel.textContent = next.displayTitle || next.title;
  rootEl.querySelector('[data-viewer-next-project]')?.setAttribute('aria-label', 'Siguiente proyecto, ' + nextLabel?.textContent);
  const body = rootEl.querySelector('.fv-viewer__body');
  if (body) body.scrollTop = 0;
  metaRailEl.scrollTop = 0;
  rootEl.querySelectorAll('[data-viewer-next-project],[data-viewer-prev-project]').forEach(btn=>{
    if (btn instanceof HTMLButtonElement) btn.disabled = sequence.length < 2;
  });
  if (wasHidden) {
    savedScrollY = window.scrollY || 0;
    lastFocusedEl = triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  }

  activeSlides = buildSlides(work, true);
  inspectorImages = activeSlides
    .filter((s) => s.kind === 'image')
    .map((s) => ({ src: s.src, alt: s.alt, caption: s.caption }));

  thumbsEl.hidden = activeSlides.length <= 1;
  thumbsEl.innerHTML = activeSlides
    .map((slide, i) => {
      const isVideo = slide.kind !== 'image';
      return `
        <button
          type="button"

          data-slide-index="${i}"
          aria-pressed="${String(i === initialSlide)}"
          aria-label="${isVideo ? `Video: ${escapeHtml(slide.alt)}` : `Lámina ${i + 1}: ${escapeHtml(slide.caption)}`}"
          class="fv-viewer__thumb ${i === initialSlide ? 'is-active' : ''}"
        >
          <img src="${escapeHtml(slide.thumbSrc)}" alt="" loading="lazy" decoding="async" />
          ${isVideo ? '<span class="fv-viewer__thumb-play" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8"><path d="M6 4v16l14-8Z"/></svg></span>' : ''}
        </button>
      `;
    })
    .join('');

  const disciplines = (work.disciplines && work.disciplines.length ? work.disciplines : [work.projectType || work.type]).join(' · ');
  const hasPendingVideo = Boolean(work.videoUrl) && !isVideoApproved(work.projectId);
  const briefText = work.brief || work.hook || '';
  const ideaText = work.strategy && work.strategy !== briefText ? work.strategy : '';
  const executionText = work.execution || '';
  const hasCaseFields = Boolean(work.role || briefText || ideaText || executionText);
  const hasExtended = Boolean(work.credits || work.format || work.location || work.client);

  metaRailEl.innerHTML = `
    <div class="fv-viewer__meta-inner">
      <p class="fv-meta-tag fv-accent-text tabular-nums">
        ${escapeHtml(work.year)} · ${escapeHtml(disciplines)}
      </p>
      <h2 id="fv-viewer-title" class="fv-viewer__title">
        ${escapeHtml(work.displayTitle || work.title)}
      </h2>

      ${
        hasCaseFields
          ? `
        <dl class="fv-viewer__case-fields">
          ${work.role ? `<div><dt>Aporte</dt><dd>${escapeHtml(work.role)}</dd></div>` : ''}
          ${briefText ? `<div><dt>Proyecto</dt><dd>${escapeHtml(briefText)}</dd></div>` : ''}
          ${ideaText ? `<div><dt>Idea</dt><dd>${escapeHtml(ideaText)}</dd></div>` : ''}
          ${executionText ? `<div><dt>Ejecución</dt><dd>${escapeHtml(executionText)}</dd></div>` : ''}
        </dl>
      `
          : ''
      }

      ${
        hasPendingVideo
          ? `<p class="fv-viewer__note">Fotografías de la competencia.</p>`
          : ''
      }

      ${
        hasExtended
          ? `
        <details class="fv-viewer__details">
          <summary class="fv-viewer__summary">Créditos y ficha técnica</summary>
          <dl class="fv-viewer__credits">
            ${work.client ? `<div><dt>Cliente / contexto</dt><dd>${escapeHtml(work.client)}</dd></div>` : ''}
            ${work.credits ? `<div><dt>Créditos</dt><dd>${escapeHtml(work.credits)}</dd></div>` : ''}
            ${work.location ? `<div><dt>Ubicación</dt><dd>${escapeHtml(work.location)}</dd></div>` : ''}
            ${work.format ? `<div><dt>Formato</dt><dd>${escapeHtml(work.format)}</dd></div>` : ''}
          </dl>
        </details>
      `
          : ''
      }
    </div>
  `;

  if (!wasHidden) {
    reveal(metaRailEl, 20 * changeDirection, 0);
    if (!rootEl.contains(document.activeElement)) rootEl.querySelector('button')?.focus({preventScroll:true});
  }
  if (!wasHidden) setActiveSlide(initialSlide, true);

  if (wasHidden) {
    isClosing = false;
    onBeforeOpenHook?.();
    registerOverlay(OVERLAY_ID);
    if (!scrollLocked) {
      lockBodyScroll();
      scrollLocked = true;
    }
    setPageInert(true);
    rootEl.hidden = false;
    rootEl.setAttribute('aria-hidden', 'false');
    rootEl.removeAttribute('inert');

    setActiveSlide(initialSlide);
    reveal(rootEl, 0, 0);
    reveal(metaRailEl, 0, 16);
    const closeBtn = /** @type {HTMLElement | null} */ (rootEl.querySelector('[data-viewer-close]'));
    closeBtn?.focus();
  }
}

/**
 * Open a project in the Paper editorial overlay panel by `id` or `projectId`.
 * @param {string} idOrProjectId
 * @param {{ initialSlide?: number; frameSrc?: string; projectIds?: string[]; triggerEl?: HTMLElement | null }} [options]
 */
export function openProjectViewer(idOrProjectId, options = {}) {
  initProjectViewer();
  const idx = WORKS.findIndex((w) => w.id === idOrProjectId || w.projectId === idOrProjectId);
  if (idx < 0) return;
  sequence = options.projectIds
    ? [...new Set(options.projectIds.map(id => WORKS.findIndex(w=>w.projectId===id || w.id===id)).filter(i=>i>=0))]
    : WORKS.map((_,i)=>i);
  if (!sequence.includes(idx)) sequence.push(idx);
  const slides = options.frameSrc ? buildSlides(WORKS[idx]) : [];
  const frame = options.frameSrc ? resolveOptimizedImage(options.frameSrc,true).src : '';
  const selected = slides.findIndex(item => item.kind === 'image' && item.src === frame);
  openProjectByIndex(idx, selected >= 0 ? selected : options.initialSlide || 0, options.triggerEl || null);
}

export function closeProjectViewer() {
  if (!rootEl || !panelEl || rootEl.hidden || isClosing) return;
  isClosing = true;
  closeImageInspector();
  stopActiveVideos();

  const finishClose = () => {
    if (!rootEl || !panelEl) return;
    if (stageViewportEl) stageViewportEl.innerHTML = '';
    if (thumbsEl) thumbsEl.innerHTML = '';
    if (metaRailEl) metaRailEl.innerHTML = '';
    activeWorkIndex = -1;
    activeSlideIndex = 0;
    activeSlides = [];
    inspectorImages = [];
    rootEl.hidden = true;
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.style.opacity = '';
    panelEl.style.opacity = '';
    panelEl.style.transform = '';
    unregisterOverlay(OVERLAY_ID);
    setPageInert(false);
    if (scrollLocked) {
      unlockBodyScroll();
      scrollLocked = false;
    }
    onAfterCloseHook?.();
    if (Math.abs((window.scrollY || 0) - savedScrollY) > 4) {
      window.scrollTo(0, savedScrollY);
    }
    isClosing = false;
    lastFocusedEl?.focus({preventScroll:true});
    lastFocusedEl = null;
  };

  if (prefersReducedMotion() || typeof rootEl.animate !== 'function') {
    finishClose();
  } else {
    panelEl.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
      ],
      { duration: 170, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
    );
    const anim = rootEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 185,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });
    anim.onfinish = () => {
      rootEl?.getAnimations().forEach((a) => a.cancel());
      panelEl?.getAnimations().forEach((a) => a.cancel());
      finishClose();
    };
  }
}

/**
 * @param {{ onBeforeOpen?: () => void; onAfterClose?: () => void }} [opts]
 */
export function initProjectViewer(opts = {}) {
  onBeforeOpenHook = opts.onBeforeOpen;
  onAfterCloseHook = opts.onAfterClose;
  if (initialized) return;
  initialized = true;
  ensureDom();

  document.addEventListener('keydown', (e) => {
    if (!rootEl || rootEl.hidden || isClosing || !isTopOverlay(OVERLAY_ID)) return;
    if (e.key === 'Tab') {
      trapTabFocus(rootEl, e);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closeProjectViewer();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (activeSlides.length > 1) stepSlide(1);
      else stepWork(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (activeSlides.length > 1) stepSlide(-1);
      else stepWork(-1);
    }
  });
}
