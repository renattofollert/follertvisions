// @ts-check
import { WORKS, VIDEO_WORKS, PHOTO_SERIES, PHOTO_FRAMES, getSelectedWorks, getProjectGallery, getAllPhotos } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import {
  escapeHtml,
  renderMediaBlockHtml,
  renderMetaLineHtml,
  renderSelectedWorkHtml,
  initSharedNav,
} from './components/ui.js';
import {
  initMotionSystem,
  scrollToTarget,
  triggerFloatingPreview,
  bindDynamicWorkRows,
  bindDynamicMosaicCards,
  refreshScrollTriggers,
} from './motion.js';
import { initThemeToggle } from './theme.js';

/**
 * @typedef {import('./data/videos.js').WorkItem} WorkItem
 * @typedef {import('./data/photos.js').PhotoFrame} PhotoFrame
 * @typedef {import('./data/works.js').CatalogPhoto} CatalogPhoto
 */

/**
 * Universal video source detector (MP4/WebM, Vimeo, Instagram, YouTube).
 * @param {string} rawInput
 * @returns {{ platform: "YOUTUBE" | "VIMEO" | "INSTAGRAM" | "MP4"; embedUrl: string; isDirectVideo: boolean }}
 */
function resolveVideoSource(rawInput) {
  const value = (rawInput || '').trim();

  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value) || value.startsWith('blob:') || value.startsWith('data:video')) {
    return {
      platform: 'MP4',
      embedUrl: value,
      isDirectVideo: true,
    };
  }

  const vimeoMatch = value.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
  if (vimeoMatch) {
    return {
      platform: 'VIMEO',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?title=0&byline=0&portrait=0`,
      isDirectVideo: false,
    };
  }

  const igMatch = value.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (igMatch) {
    return {
      platform: 'INSTAGRAM',
      embedUrl: `https://www.instagram.com/${igMatch[1]}/${igMatch[2]}/embed/`,
      isDirectVideo: false,
    };
  }

  const ytMatch =
    value.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,15})/i) ||
    value.match(/^([A-Za-z0-9_-]{11})$/);

  const ytId = ytMatch ? ytMatch[1] : value;
  return {
    platform: 'YOUTUBE',
    embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&color=white`,
    isDirectVideo: false,
  };
}

/** @param {WorkItem["type"]} type */
function formatWorkTypeLabel(type) {
  if (type === 'PHOTO') return 'Fotografía';
  if (type === 'CAMPAIGN') return 'Campaña';
  return 'Audiovisual';
}

/** @param {WorkItem} work @param {string} filter */
function matchesWorkFilter(work, filter) {
  if (!filter || filter === 'TODO') return true;
  if (work.platform === filter) return true;
  return Array.isArray(work.tags) && work.tags.includes(filter);
}

/** @type {IntersectionObserver[]} */
let activeObservers = [];
/** @type {IntersectionObserver | null} */
let sharedMosaicImageObserver = null;

/** @param {IntersectionObserver} observer */
function registerObserver(observer) {
  activeObservers.push(observer);
  return observer;
}

export function disconnectAllObservers() {
  activeObservers.forEach((obs) => {
    try {
      obs.disconnect();
    } catch {}
  });
  activeObservers = [];
  sharedMosaicImageObserver = null;
}

/** @param {HTMLImageElement} img */
function loadDeferredMosaicImage(img) {
  const dataSrc = img.getAttribute('data-src');
  if (!dataSrc) return;
  const dataSrcset = img.getAttribute('data-srcset');

  const markLoaded = () => {
    img.classList.add('is-loaded');
  };

  img.addEventListener('load', markLoaded, { once: true });
  img.addEventListener('error', markLoaded, { once: true });
  img.loading = 'eager';

  const picture = img.closest('picture');
  if (picture) {
    picture.querySelectorAll('source[data-srcset]').forEach((source) => {
      const ds = source.getAttribute('data-srcset');
      if (ds) {
        source.setAttribute('srcset', ds);
        source.removeAttribute('data-srcset');
      }
    });
  }

  if (dataSrcset) {
    img.srcset = dataSrcset;
    img.removeAttribute('data-srcset');
  }
  img.src = dataSrc;
  img.removeAttribute('data-src');

  if (typeof img.decode === 'function') {
    img.decode().catch(() => {});
  }
  if (img.complete) markLoaded();
}

/** @param {ParentNode} root */
function observeMosaicImages(root = document) {
  const images = /** @type {HTMLImageElement[]} */ (
    Array.from(root.querySelectorAll('img[data-src]'))
  );
  if (!images.length) return;

  if (typeof IntersectionObserver !== 'function') {
    images.forEach(loadDeferredMosaicImage);
    return;
  }

  if (!sharedMosaicImageObserver) {
    sharedMosaicImageObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const img = /** @type {HTMLImageElement} */ (entry.target);
          loadDeferredMosaicImage(img);
          observer.unobserve(img);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px 320px 0px' }
    );
    registerObserver(sharedMosaicImageObserver);
  }

  images.forEach((img) => {
    const rect = img.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 360) {
      loadDeferredMosaicImage(img);
    } else {
      sharedMosaicImageObserver?.observe(img);
    }
  });
}

function initHeroAmbientReelVideo() {
  const videoEl = /** @type {HTMLVideoElement | null} */ (document.getElementById('hero-ambient-video'));
  const heroSection = document.querySelector('.hero-section');
  if (!videoEl) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = /** @type {{ connection?: { saveData?: boolean } }} */ (navigator).connection?.saveData;
  if (prefersReducedMotion || saveData) {
    videoEl.pause();
    videoEl.classList.add('hidden');
    return;
  }

  const showFallback = () => {
    videoEl.pause();
    videoEl.classList.add('hidden');
  };

  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  videoEl.setAttribute('playsinline', '');
  videoEl.setAttribute('muted', '');

  videoEl.addEventListener('error', showFallback, { once: true });
  videoEl.addEventListener(
    'canplay',
    () => {
      videoEl.classList.remove('hidden');
      videoEl.play().catch(showFallback);
    },
    { once: true }
  );

  // Defer video decode briefly so Hero poster LCP completes uncontested
  window.setTimeout(() => {
    if (heroSection && typeof IntersectionObserver === 'function') {
      let loaded = false;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !document.hidden) {
              if (!loaded) {
                loaded = true;
                videoEl.load();
              }
              videoEl.play().catch(() => {});
            } else {
              videoEl.pause();
            }
          });
        },
        { threshold: 0.1 }
      );
      registerObserver(obs);
      obs.observe(heroSection);
    } else {
      videoEl.load();
    }
  }, 180);
}

function initCrossPageAnchorSmoothScroll() {
  document.querySelectorAll('a[href^="/#"], a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href') || '';
      if (href === '#') {
        event.preventDefault();
        scrollToTarget(0);
        return;
      }
      const hash = href.replace(/^\/#/, '');
      const targetEl = document.getElementById(hash);
      const isLanding =
        window.location.pathname === '/' ||
        window.location.pathname.endsWith('index.html') ||
        window.location.pathname === '';

      if (targetEl && isLanding) {
        event.preventDefault();
        scrollToTarget(targetEl);
        history.pushState(null, '', `/#${hash}`);
      }
    });
  });
}

function initPortfolioApp() {
  const selectedWorksEl = document.getElementById('selected-works-list');
  const indexEl = document.getElementById('works-index');
  const counterEl = document.getElementById('works-counter');
  const filterButtons = document.querySelectorAll('.work-filter-btn');
  const photoGridEl = document.getElementById('photo-gallery-grid');
  const photoCounterEl = document.getElementById('photo-counter');

  // Director Modal elements
  const directorModal = /** @type {HTMLDialogElement | null} */ (document.getElementById('director-modal'));
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalPrevBtn = document.getElementById('modal-prev-btn');
  const modalNextBtn = document.getElementById('modal-next-btn');
  const modalPosCounterEl = document.getElementById('modal-position-counter');
  const modalPlayerShell = document.getElementById('modal-player-shell');
  const modalSlateCodeEl = document.getElementById('modal-slate-code');
  const modalCategoryLabelEl = document.getElementById('modal-category-label');
  const modalPlatformBadgeEl = document.getElementById('modal-platform-badge');
  const modalTitleEl = document.getElementById('modal-project-title');
  const modalHookEl = document.getElementById('modal-project-hook');
  const modalClientEl = document.getElementById('modal-client');
  const modalRoleEl = document.getElementById('modal-role');
  const modalYearEl = document.getElementById('modal-year');
  const modalFormatEl = document.getElementById('modal-format');
  const modalBriefEl = document.getElementById('modal-brief');
  const modalExecutionEl = document.getElementById('modal-execution');
  const modalOpenGalleryBtn = document.getElementById('modal-open-gallery-btn');

  // Project Gallery Modal elements
  const galleryModal = /** @type {HTMLDialogElement | null} */ (document.getElementById('project-gallery-modal'));
  const galleryModalCloseBtn = document.getElementById('gallery-modal-close-btn');
  const galleryModalPrevBtn = document.getElementById('gallery-modal-prev-btn');
  const galleryModalNextBtn = document.getElementById('gallery-modal-next-btn');
  const galleryModalScrollBody = document.getElementById('gallery-modal-scroll-body');
  const galleryModalCodeEl = document.getElementById('gallery-modal-code');
  const galleryModalClientEl = document.getElementById('gallery-modal-client');
  const galleryModalYearEl = document.getElementById('gallery-modal-year');
  const galleryModalRoleEl = document.getElementById('gallery-modal-role');
  const galleryModalTitleEl = document.getElementById('gallery-modal-title');
  const galleryModalHookEl = document.getElementById('gallery-modal-hook');
  const galleryModalGridEl = document.getElementById('gallery-modal-grid');
  const galleryModalBriefEl = document.getElementById('gallery-modal-brief');
  const galleryModalExecutionEl = document.getElementById('gallery-modal-execution');
  const galleryModalCounterEl = document.getElementById('gallery-modal-counter');

  // Photo Lightbox elements
  const lightbox = /** @type {HTMLDialogElement | null} */ (document.getElementById('photo-lightbox'));
  const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
  const lightboxPrevBtn = document.getElementById('lightbox-prev-btn');
  const lightboxNextBtn = document.getElementById('lightbox-next-btn');
  const lightboxZoomBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('lightbox-zoom-btn'));
  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxBackdropZone = document.getElementById('lightbox-backdrop-zone');
  const lightboxFrameCodeEl = document.getElementById('lightbox-frame-code');
  const lightboxCategoryEl = document.getElementById('lightbox-category');
  const lightboxCounterEl = document.getElementById('lightbox-counter');
  const lightboxImageEl = /** @type {HTMLImageElement | null} */ (document.getElementById('lightbox-image'));
  const lightboxTitleEl = document.getElementById('lightbox-title');
  const lightboxCaptionEl = document.getElementById('lightbox-caption');
  const lightboxMetaEl = document.getElementById('lightbox-meta');

  let activeFilter = 'TODO';
  /** @type {WorkItem[]} */
  let filteredWorks = VIDEO_WORKS;
  let currentModalIndex = 0;
  /** @type {WorkItem[]} */
  let galleryModalScope = WORKS;
  let currentGalleryModalIndex = 0;
  /** @type {PhotoFrame[]} */
  let activeLightboxFrames = [...PHOTO_FRAMES];
  let currentLightboxIndex = 0;
  let isZoomed = false;

  // =========================================================================
  // 1. Director Modal
  // =========================================================================
  const clearDirectorPlayer = () => {
    if (modalPlayerShell) modalPlayerShell.innerHTML = '';
  };

  const renderDirectorModalAt = (/** @type {number} */ index) => {
    if (!directorModal || !modalPlayerShell || !filteredWorks.length) return;
    currentModalIndex = (index + filteredWorks.length) % filteredWorks.length;
    const work = filteredWorks[currentModalIndex];
    const resolved = resolveVideoSource(work.videoUrl);
    const isVertical = work.orientation === '9:16';
    const optPoster = resolveOptimizedImage(work.cover, true);

    if (modalSlateCodeEl) modalSlateCodeEl.textContent = work.id;
    if (modalCategoryLabelEl) {
      modalCategoryLabelEl.textContent = `${formatWorkTypeLabel(work.type)} · ${work.orientation}`;
    }
    if (modalPlatformBadgeEl) modalPlatformBadgeEl.textContent = resolved.platform;
    if (modalTitleEl) modalTitleEl.textContent = work.displayTitle || work.title;
    if (modalHookEl) modalHookEl.textContent = work.hook;
    if (modalClientEl) modalClientEl.textContent = work.client;
    if (modalRoleEl) modalRoleEl.textContent = work.role;
    if (modalYearEl) modalYearEl.textContent = work.dateLabel || work.year;
    if (modalFormatEl) modalFormatEl.textContent = work.format;
    if (modalBriefEl) modalBriefEl.textContent = work.brief;
    if (modalExecutionEl) modalExecutionEl.textContent = work.execution;
    if (modalPosCounterEl) {
      modalPosCounterEl.textContent = `${String(currentModalIndex + 1).padStart(2, '0')} / ${String(filteredWorks.length).padStart(2, '0')}`;
    }

    modalPlayerShell.className = isVertical
      ? 'relative aspect-[9/16] max-h-[60svh] w-auto max-w-[340px] mx-auto border border-[var(--line-hairline)] bg-[#0B0B0A] overflow-hidden rounded-[2px]'
      : 'relative aspect-video w-full border border-[var(--line-hairline)] bg-[#0B0B0A] overflow-hidden rounded-[2px]';

    if (resolved.isDirectVideo) {
      modalPlayerShell.innerHTML = `
        <video
          src="${escapeHtml(resolved.embedUrl)}"
          poster="${escapeHtml(optPoster.src)}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-contain bg-[#0B0B0A]"
        ></video>
      `;
    } else {
      modalPlayerShell.innerHTML = `
        <iframe
          src="${escapeHtml(resolved.embedUrl)}"
          title="${escapeHtml(work.displayTitle || work.title)}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          referrerpolicy="strict-origin-when-cross-origin"
          class="w-full h-full max-w-full"
        ></iframe>
      `;
    }
  };

  const openDirectorModal = (/** @type {WorkItem} */ work) => {
    if (!directorModal) return;
    triggerFloatingPreview('hide');

    if (!work.videoUrl || !work.videoUrl.trim()) {
      openProjectGalleryModal(work, WORKS);
      return;
    }

    const list = filteredWorks.some((item) => item.id === work.id) ? filteredWorks : VIDEO_WORKS;
    filteredWorks = list;
    const foundIdx = filteredWorks.findIndex((item) => item.id === work.id);
    renderDirectorModalAt(foundIdx >= 0 ? foundIdx : 0);

    if (!directorModal.open) {
      directorModal.showModal?.() ?? directorModal.setAttribute('open', '');
    }
  };

  const closeDirectorModal = () => {
    if (!directorModal) return;
    directorModal.close?.() ?? directorModal.removeAttribute('open');
    clearDirectorPlayer();
  };

  modalCloseBtn?.addEventListener('click', closeDirectorModal);
  modalPrevBtn?.addEventListener('click', () => renderDirectorModalAt(currentModalIndex - 1));
  modalNextBtn?.addEventListener('click', () => renderDirectorModalAt(currentModalIndex + 1));
  modalOpenGalleryBtn?.addEventListener('click', () => {
    const activeWork = filteredWorks[currentModalIndex];
    if (!activeWork) return;
    closeDirectorModal();
    openProjectGalleryModal(activeWork, WORKS);
  });

  if (directorModal) {
    directorModal.addEventListener('click', (event) => {
      if (event.target === directorModal) closeDirectorModal();
    });
    directorModal.addEventListener('close', clearDirectorPlayer);
  }

  // =========================================================================
  // 2. Project Gallery Modal
  // =========================================================================
  const mapOrientationAspectClass = (/** @type {string} */ orientation) => {
    switch (orientation) {
      case '16:9': return 'aspect-video';
      case '4:3': return 'aspect-[4/3]';
      case '3:4': return 'aspect-[3/4]';
      case '1:1': return 'aspect-square';
      case '9:16': return 'aspect-[9/16]';
      default: return 'aspect-[4/5]';
    }
  };

  const getGalleryGridColClass = (/** @type {number} */ idx, /** @type {number} */ total, /** @type {string} */ orientation) => {
    if (total === 1) {
      return orientation === '9:16' || orientation === '4:5' || orientation === '3:4'
        ? 'md:col-span-8 md:col-start-3'
        : 'md:col-span-12';
    }
    if (total === 2) return idx === 0 ? 'md:col-span-7' : 'md:col-span-5';
    if (total === 3) return idx === 0 ? 'md:col-span-12' : 'md:col-span-6';
    const pattern = ['md:col-span-7', 'md:col-span-5', 'md:col-span-6', 'md:col-span-6'];
    return pattern[idx % pattern.length];
  };

  const clearProjectGalleryMedia = () => {
    if (galleryModalGridEl) galleryModalGridEl.innerHTML = '';
  };

  /**
   * @param {number} index
   * @param {string} [targetSrc]
   */
  const renderProjectGalleryAt = (index, targetSrc = '') => {
    if (!galleryModal || !galleryModalGridEl || !galleryModalScope.length) return;
    currentGalleryModalIndex = (index + galleryModalScope.length) % galleryModalScope.length;
    const work = galleryModalScope[currentGalleryModalIndex];
    const galleryItems = getProjectGallery(work);

    if (galleryModalCodeEl) galleryModalCodeEl.textContent = work.id;
    if (galleryModalClientEl) galleryModalClientEl.textContent = work.client;
    if (galleryModalYearEl) galleryModalYearEl.textContent = work.dateLabel || work.year;
    if (galleryModalRoleEl) galleryModalRoleEl.textContent = work.role;
    if (galleryModalTitleEl) galleryModalTitleEl.textContent = work.displayTitle || work.title;
    if (galleryModalHookEl) galleryModalHookEl.textContent = work.hook;
    if (galleryModalBriefEl) galleryModalBriefEl.textContent = work.brief;
    if (galleryModalExecutionEl) galleryModalExecutionEl.textContent = work.execution;
    if (galleryModalCounterEl) {
      galleryModalCounterEl.textContent = `${String(currentGalleryModalIndex + 1).padStart(2, '0')} / ${String(galleryModalScope.length).padStart(2, '0')}`;
    }

    galleryModalGridEl.innerHTML = '';

    if (work.videoUrl && work.videoUrl.trim()) {
      const resolved = resolveVideoSource(work.videoUrl);
      const isVertical = work.orientation === '9:16';
      const optPoster = resolveOptimizedImage(work.cover, true);
      const videoWrapper = document.createElement('div');
      videoWrapper.className = 'md:col-span-12';

      const shellClass = isVertical
        ? 'relative aspect-[9/16] max-h-[58svh] w-auto max-w-[340px] mx-auto border border-[var(--line-hairline)] bg-[#0B0B0A] overflow-hidden rounded-[2px]'
        : 'relative aspect-video w-full border border-[var(--line-hairline)] bg-[#0B0B0A] overflow-hidden rounded-[2px]';

      if (resolved.isDirectVideo) {
        videoWrapper.innerHTML = `
          <div class="${shellClass}">
            <video src="${escapeHtml(resolved.embedUrl)}" poster="${escapeHtml(optPoster.src)}" controls playsinline preload="metadata" class="w-full h-full object-contain bg-[#0B0B0A]"></video>
          </div>
        `;
      } else {
        videoWrapper.innerHTML = `
          <div class="${shellClass}">
            <iframe src="${escapeHtml(resolved.embedUrl)}" title="${escapeHtml(work.displayTitle || work.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" class="w-full h-full max-w-full"></iframe>
          </div>
        `;
      }
      galleryModalGridEl.appendChild(videoWrapper);
    }

    const matchingSeries = PHOTO_SERIES.find(
      (series) => series.seriesCode === work.id || (work.projectId && series.projectId === work.projectId)
    );

    /** @type {PhotoFrame[]} */
    const projectLightboxFrames = galleryItems.map((item, idx) => ({
      id: `${work.id}-${String(idx + 1).padStart(2, '0')}`,
      seriesCode: work.id,
      projectId: work.projectId || work.id,
      project: work.displayTitle || work.title,
      theme: work.platform || formatWorkTypeLabel(work.type),
      date: work.date || work.year,
      dateLabel: work.dateLabel || work.year,
      year: work.year,
      client: work.client,
      location: work.location || (matchingSeries ? matchingSeries.location : 'Santiago / Litoral Central'),
      role: work.role,
      camera: work.format,
      src: item.src,
      caption: item.caption,
      orientation: item.orientation,
      frameIndex: idx + 1,
      seriesTotal: galleryItems.length,
    }));

    /** @type {HTMLButtonElement | null} */
    let targetPlateBtn = null;

    galleryItems.forEach((item, idx) => {
      const spanClass = getGalleryGridColClass(idx, galleryItems.length, item.orientation);
      const aspectClass = mapOrientationAspectClass(item.orientation);
      const frameNum = String(idx + 1).padStart(2, '0');
      const isTarget = Boolean(targetSrc && item.src === targetSrc);

      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.gallerySrc = item.src;
      card.className = `work-interactive group text-left flex flex-col cursor-pointer focus-visible:outline-none ${spanClass}`;
      card.setAttribute('aria-label', `Ampliar lámina ${frameNum} de ${work.displayTitle || work.title}`);

      card.innerHTML = `
        ${renderMediaBlockHtml({
          rawSrc: item.src,
          alt: item.alt,
          sizes: '(max-width: 767px) 94vw, 48vw',
          frameClass: `media-frame ${aspectClass} w-full ${isTarget ? 'border-[var(--accent-primary)]' : ''}`,
          fallbackLabel: item.caption,
        })}
        <div class="pt-3 flex items-baseline justify-between gap-3 text-xs">
          <span class="text-[var(--ink-primary)] truncate">${escapeHtml(item.caption)}</span>
          <span class="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">${frameNum} ↗</span>
        </div>
      `;

      card.addEventListener('click', () => {
        openPhotoLightboxByFrames(projectLightboxFrames, projectLightboxFrames[idx].id);
      });

      if (isTarget) targetPlateBtn = card;
      galleryModalGridEl.appendChild(card);
    });

    if (galleryModalScrollBody) {
      if (targetPlateBtn) {
        requestAnimationFrame(() => {
          targetPlateBtn?.scrollIntoView({ block: 'center', behavior: 'auto' });
        });
      } else {
        galleryModalScrollBody.scrollTop = 0;
      }
    }
  };

  /** @param {WorkItem} work @param {WorkItem[]} [scope] @param {string} [targetSrc] */
  const openProjectGalleryModal = (work, scope = WORKS, targetSrc = '') => {
    if (!galleryModal) return;
    triggerFloatingPreview('hide');

    galleryModalScope = scope.length ? scope : WORKS;
    let foundIdx = galleryModalScope.findIndex((item) => item.id === work.id);
    if (foundIdx < 0) {
      galleryModalScope = WORKS;
      foundIdx = galleryModalScope.findIndex((item) => item.id === work.id);
    }

    renderProjectGalleryAt(foundIdx >= 0 ? foundIdx : 0, targetSrc);

    if (!galleryModal.open) {
      galleryModal.showModal?.() ?? galleryModal.setAttribute('open', '');
    }
  };

  const closeProjectGalleryModal = () => {
    if (!galleryModal) return;
    galleryModal.close?.() ?? galleryModal.removeAttribute('open');
    clearProjectGalleryMedia();
  };

  galleryModalCloseBtn?.addEventListener('click', closeProjectGalleryModal);
  galleryModalPrevBtn?.addEventListener('click', () => renderProjectGalleryAt(currentGalleryModalIndex - 1));
  galleryModalNextBtn?.addEventListener('click', () => renderProjectGalleryAt(currentGalleryModalIndex + 1));

  if (galleryModal) {
    galleryModal.addEventListener('click', (event) => {
      if (event.target === galleryModal) closeProjectGalleryModal();
    });
    galleryModal.addEventListener('close', clearProjectGalleryMedia);
  }

  // =========================================================================
  // 3. Lightbox Fotográfico
  // =========================================================================
  const setZoom = (/** @type {boolean} */ zoomed) => {
    isZoomed = zoomed;
    if (lightboxImageEl) {
      lightboxImageEl.classList.toggle('lightbox-img-zoomed', zoomed);
      lightboxImageEl.classList.toggle('cursor-zoom-in', !zoomed);
    }
    if (lightboxZoomBtn) {
      lightboxZoomBtn.setAttribute('aria-pressed', String(zoomed));
      lightboxZoomBtn.textContent = zoomed ? 'Ajustar −' : 'Ampliar +';
    }
  };

  const renderLightboxAt = (/** @type {number} */ index) => {
    if (!activeLightboxFrames.length || !lightboxImageEl) return;
    setZoom(false);
    currentLightboxIndex = (index + activeLightboxFrames.length) % activeLightboxFrames.length;
    const frame = activeLightboxFrames[currentLightboxIndex];
    const optHi = resolveOptimizedImage(frame.src, true);

    if (lightboxFrameCodeEl) lightboxFrameCodeEl.textContent = `Lámina ${String(currentLightboxIndex + 1).padStart(2, '0')}`;
    if (lightboxCategoryEl) lightboxCategoryEl.textContent = `${frame.theme} · ${frame.dateLabel}`;
    if (lightboxCounterEl) {
      lightboxCounterEl.textContent = `${String(currentLightboxIndex + 1).padStart(2, '0')} / ${String(activeLightboxFrames.length).padStart(2, '0')}`;
    }
    if (lightboxTitleEl) lightboxTitleEl.textContent = frame.project;
    if (lightboxCaptionEl) lightboxCaptionEl.textContent = frame.caption;
    if (lightboxMetaEl) {
      lightboxMetaEl.textContent = `${frame.client} · ${frame.year} · ${frame.location} · ${frame.camera}`;
    }

    lightboxImageEl.src = optHi.src;
    if (optHi.width && optHi.height) {
      lightboxImageEl.width = optHi.width;
      lightboxImageEl.height = optHi.height;
    }
    lightboxImageEl.alt = `${frame.project} — ${frame.caption}`;
  };

  /** @param {PhotoFrame[]} framesScope @param {string} targetFrameId */
  const openPhotoLightboxByFrames = (framesScope, targetFrameId) => {
    if (!lightbox || !framesScope.length) return;
    triggerFloatingPreview('hide');

    activeLightboxFrames = framesScope;
    const foundIdx = activeLightboxFrames.findIndex((f) => f.id === targetFrameId);
    renderLightboxAt(foundIdx >= 0 ? foundIdx : 0);
    lightbox.showModal?.() ?? lightbox.setAttribute('open', '');
  };

  const closePhotoLightbox = () => {
    if (!lightbox) return;
    setZoom(false);
    lightbox.close?.() ?? lightbox.removeAttribute('open');
  };

  lightboxZoomBtn?.addEventListener('click', () => setZoom(!isZoomed));
  lightboxImageEl?.addEventListener('click', (event) => {
    event.stopPropagation();
    setZoom(!isZoomed);
  });

  if (lightboxCloseBtn && lightbox) {
    lightboxCloseBtn.addEventListener('click', closePhotoLightbox);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox || event.target === lightboxStage || event.target === lightboxBackdropZone) {
        closePhotoLightbox();
      }
    });
    lightbox.addEventListener('close', () => setZoom(false));
  }

  lightboxPrevBtn?.addEventListener('click', () => renderLightboxAt(currentLightboxIndex - 1));
  lightboxNextBtn?.addEventListener('click', () => renderLightboxAt(currentLightboxIndex + 1));

  document.addEventListener('keydown', (event) => {
    if (lightbox && lightbox.open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePhotoLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightboxAt(currentLightboxIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightboxAt(currentLightboxIndex + 1);
      }
      return;
    }

    if (galleryModal && galleryModal.open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeProjectGalleryModal();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderProjectGalleryAt(currentGalleryModalIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderProjectGalleryAt(currentGalleryModalIndex + 1);
      }
      return;
    }

    if (directorModal && directorModal.open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDirectorModal();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderDirectorModalAt(currentModalIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderDirectorModalAt(currentModalIndex + 1);
      }
    }
  });

  // =========================================================================
  // 4. Selected Work (3 real flagship pieces)
  // =========================================================================
  const renderSelectedWorks = () => {
    if (!selectedWorksEl) return;
    const selected = getSelectedWorks();
    selectedWorksEl.innerHTML = selected.map((work, idx) => renderSelectedWorkHtml(work, idx)).join('');

    selectedWorksEl.querySelectorAll('[data-open-director]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-director');
        const target = WORKS.find((w) => w.id === id);
        if (target) openDirectorModal(target);
      });
    });

    selectedWorksEl.querySelectorAll('[data-open-gallery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-gallery');
        const target = WORKS.find((w) => w.id === id);
        if (target) openProjectGalleryModal(target, WORKS);
      });
    });

    refreshScrollTriggers();
  };

  // =========================================================================
  // 5. Archivo / Trabajo Index
  // =========================================================================
  const renderWorksIndex = () => {
    if (!indexEl || !counterEl) return;

    const allArchiveWorks = WORKS.filter((work) => matchesWorkFilter(work, activeFilter));
    filteredWorks = allArchiveWorks.filter((w) => Boolean(w.videoUrl));
    counterEl.textContent = `${String(allArchiveWorks.length).padStart(2, '0')} ${allArchiveWorks.length === 1 ? 'obra' : 'obras'}`;

    indexEl.innerHTML = '';

    if (!allArchiveWorks.length) {
      indexEl.innerHTML = `
        <div class="py-12 text-center text-sm text-[var(--local-muted)]">
          No hay obras registradas bajo esta disciplina.
        </div>
      `;
      return;
    }

    allArchiveWorks.forEach((work) => {
      const displayTitle = work.displayTitle || work.title;
      const safeTitle = escapeHtml(displayTitle);
      const safeHook = escapeHtml(work.hook);
      const metaText = renderMetaLineHtml([work.client, work.platform || formatWorkTypeLabel(work.type), work.dateLabel || work.year]);
      const galleryCount = getProjectGallery(work).length;
      const optCover = resolveOptimizedImage(work.cover, false);
      const resolvedVideo = work.videoUrl ? resolveVideoSource(work.videoUrl) : null;

      const row = document.createElement('div');
      row.className = 'work-row group flex flex-col md:flex-row md:items-baseline justify-between gap-4';

      row.innerHTML = `
        <div class="min-w-0 flex-1">
          <button
            type="button"
            data-open-primary
            aria-label="Abrir ${safeTitle}"
            class="flex items-baseline gap-4 text-left cursor-pointer focus-visible:outline-none w-full"
          >
            <span class="font-mono text-xs tabular-nums text-[var(--local-muted)] shrink-0">${escapeHtml(work.id)}</span>
            <span class="font-display text-2xl md:text-3xl font-normal tracking-[-0.015em] group-hover:text-[var(--local-accent-text)] transition-colors">
              ${safeTitle}
            </span>
          </button>
          <p class="mt-2 md:pl-8 text-sm text-[var(--local-muted)] max-w-[54ch]">
            ${safeHook}
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-between md:justify-end gap-5 shrink-0 md:pl-6">
          <div class="text-xs text-[var(--local-muted)] flex items-center flex-wrap">
            ${metaText}
          </div>
          <div class="flex items-center gap-5">
            ${
              work.videoUrl
                ? `<button type="button" data-open-primary class="editorial-link cursor-pointer">
                     <span>Ver pieza</span>
                     <span class="arrow-glyph" aria-hidden="true">↗</span>
                   </button>`
                : ''
            }
            <button type="button" data-open-gallery class="editorial-link cursor-pointer text-[var(--local-muted)]">
              <span>Galería${galleryCount > 1 ? ` (${galleryCount})` : ''}</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      `;

      const previewPayload = {
        ...work,
        optimizedCover: optCover.src,
        typeLabel: formatWorkTypeLabel(work.type),
        isDirectVideo: Boolean(resolvedVideo && resolvedVideo.isDirectVideo),
        embedUrl: resolvedVideo ? resolvedVideo.embedUrl : '',
      };

      row.querySelectorAll('[data-open-primary]').forEach((btn) => {
        btn.addEventListener('click', () => openDirectorModal(work));
      });
      row.querySelector('[data-open-gallery]')?.addEventListener('click', () => {
        openProjectGalleryModal(work, WORKS);
      });

      row.addEventListener('mouseenter', (event) => triggerFloatingPreview('show', event, previewPayload));
      row.addEventListener('mousemove', (event) => triggerFloatingPreview('move', event));
      row.addEventListener('mouseleave', () => triggerFloatingPreview('hide'));

      indexEl.appendChild(row);
    });

    bindDynamicWorkRows(indexEl);
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFilter = btn.getAttribute('data-work-filter') || 'TODO';
      if (nextFilter === activeFilter) return;
      activeFilter = nextFilter;

      filterButtons.forEach((item) => {
        const isCurrent = item === btn;
        item.setAttribute('aria-pressed', String(isCurrent));
      });

      renderWorksIndex();
    });
  });

  // =========================================================================
  // 6. Curated Photo Archive Preview (6 clean rectangular frames)
  // =========================================================================
  const mapCatalogPhotosToLightboxFrames = (/** @type {CatalogPhoto[]} */ catalogList) =>
    catalogList.map((photo, idx) => {
      const matchingWork =
        WORKS.find((w) => w.id === photo.workId) ||
        WORKS.find((w) => w.projectId === photo.projectId);
      const matchingSeries = PHOTO_SERIES.find(
        (s) => s.seriesCode === photo.workId || s.projectId === photo.projectId
      );

      return {
        id: photo.id,
        seriesCode: photo.workId,
        projectId: photo.projectId,
        project: photo.displayTitle || photo.title,
        theme: photo.theme,
        date: photo.date,
        dateLabel: photo.dateLabel,
        year: photo.year,
        client: photo.client,
        location: matchingWork?.location || matchingSeries?.location || 'Santiago / Litoral Central',
        role: photo.role,
        camera: matchingSeries?.camera || matchingWork?.format || 'Fotografía editorial',
        src: photo.src,
        caption: photo.caption,
        orientation: photo.orientation,
        frameIndex: idx + 1,
        seriesTotal: catalogList.length,
      };
    });

  const renderLandingPhotoMosaic = () => {
    if (!photoGridEl) return;

    const mosaicPhotos = getAllPhotos().slice(0, 6);
    if (photoCounterEl) {
      photoCounterEl.textContent = `${String(mosaicPhotos.length).padStart(2, '0')} láminas seleccionadas`;
    }

    photoGridEl.innerHTML = '';
    if (!mosaicPhotos.length) return;

    const lightboxFrames = mapCatalogPhotosToLightboxFrames(mosaicPhotos);

    mosaicPhotos.forEach((photo, idx) => {
      const numCode = String(idx + 1).padStart(2, '0');
      const sizeClass =
        photo.orientation === '16:9'
          ? 'mosaic-card-wide'
          : photo.orientation === '4:3'
            ? 'mosaic-card-landscape'
            : photo.orientation === '1:1'
              ? 'mosaic-card-square'
              : 'mosaic-card-tall';

      const displayTitle = photo.displayTitle || photo.title;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mosaic-card work-interactive ${sizeClass} group focus-visible:outline-none`;
      card.setAttribute('aria-label', `${displayTitle} — ${numCode}`);

      card.innerHTML = `
        <div class="w-full" data-reveal="media">
          ${renderMediaBlockHtml({
            rawSrc: photo.src,
            alt: photo.alt,
            sizes: '(max-width: 767px) 48vw, 32vw',
            deferred: true,
            fallbackLabel: displayTitle,
          })}
        </div>
        <div class="pt-3 flex flex-col gap-1">
          <div class="flex items-baseline justify-between gap-3">
            <span class="text-sm font-medium text-[var(--local-ink)] truncate">${escapeHtml(displayTitle)}</span>
            <span class="arrow-glyph font-mono text-xs text-[var(--local-muted)] shrink-0" aria-hidden="true">↗</span>
          </div>
          <span class="text-xs text-[var(--local-muted)] truncate">${renderMetaLineHtml([photo.client, photo.year])}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        const targetWork =
          WORKS.find((w) => w.id === photo.workId) ||
          WORKS.find((w) => w.projectId === photo.projectId);
        if (targetWork && getProjectGallery(targetWork).length > 1) {
          openProjectGalleryModal(targetWork, WORKS, photo.src);
        } else {
          openPhotoLightboxByFrames(lightboxFrames, photo.id);
        }
      });

      photoGridEl.appendChild(card);
    });

    observeMosaicImages(photoGridEl);
    bindDynamicMosaicCards(photoGridEl);
  };

  renderSelectedWorks();
  renderWorksIndex();
  renderLandingPhotoMosaic();
}

function initCopyEmail() {
  const btn = document.getElementById('copy-email-btn');
  if (!btn) return;
  const email = 'renatofollert2@gmail.com';

  btn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      const original = btn.textContent;
      btn.textContent = 'Correo copiado ✓';
      window.setTimeout(() => {
        btn.textContent = original;
      }, 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });
}

/** @param {HTMLElement} btn */
function triggerExport(btn) {
  if (!btn) return;
  const originalHtml = btn.innerHTML;
  /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = true;
  btn.innerHTML = `<span class="export-spinner">↻</span> Preparando PDF`;

  window.setTimeout(() => {
    window.print();
  }, 120);

  window.setTimeout(() => {
    btn.innerHTML = originalHtml;
    /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = false;
  }, 1600);
}
/** @type {any} */ (window).triggerExport = triggerExport;

initThemeToggle();

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initSharedNav();
  initHeroAmbientReelVideo();
  initMotionSystem();
  initCrossPageAnchorSmoothScroll();
  initPortfolioApp();
  observeMosaicImages(document);
  initCopyEmail();
  refreshScrollTriggers();
});
