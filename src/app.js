// @ts-check
import { WORKS, VIDEO_WORKS, PHOTO_SERIES, PHOTO_FRAMES, getProjectGallery, getAllPhotos } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import {
  initMotionSystem,
  scrollToTarget,
  triggerFloatingPreview,
  bindDynamicWorkRows,
  bindDynamicMosaicCards,
  refreshScrollTriggers,
} from './motion.js';
import { initBladeRunnerTheme } from './theme.js';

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
  return 'Video';
}

/** @param {number} indexZeroBased */
function formatContactSheetFrameCode(indexZeroBased) {
  return `FRAME ${String(indexZeroBased + 1).padStart(2, '0')}A`;
}

/**
 * @param {WorkItem} work
 * @param {string} filter
 */
function matchesVideoFilter(work, filter) {
  if (!filter || filter === 'TODO') return true;
  if (work.platform === filter) return true;
  return Array.isArray(work.tags) && work.tags.includes(filter);
}

/** @param {string} text */
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Hero ambient 720p silent WebM/MP4 video with WebP poster fallback
 * and IntersectionObserver pause when Hero leaves the viewport.
 */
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

  let canRender = false;
  const showFallback = () => {
    canRender = false;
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
      canRender = true;
      videoEl.classList.remove('hidden');
      videoEl.play().catch(showFallback);
    },
    { once: true }
  );

  // Trigger decode after binding listeners cleanly
  if (videoEl.readyState >= 3) {
    canRender = true;
    videoEl.classList.remove('hidden');
    videoEl.play().catch(showFallback);
  } else {
    videoEl.load();
  }

  let isLoaded = false;
  if (heroSection && typeof IntersectionObserver === 'function') {
    const heroVideoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !document.hidden) {
            if (!isLoaded) {
              isLoaded = true;
              videoEl.load();
            }
            videoEl.play().catch(() => {});
          } else {
            videoEl.pause();
          }
        });
      },
      IO_CONFIG.video
    );
    registerObserver(heroVideoObserver);
    heroVideoObserver.observe(heroSection);
  } else {
    videoEl.load();
  }
}

/**
 * Live local time in Santiago de Chile (America/Santiago).
 */
function initSantiagoLiveClock() {
  const clockEl = document.getElementById('santiago-live-clock');
  if (!clockEl) return;

  const formatter = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const renderTime = () => {
    clockEl.textContent = `${formatter.format(new Date())} CLT`;
  };

  renderTime();
  window.setInterval(renderTime, 1000);
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const panel = document.getElementById('mobile-menu-panel');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');
  const accordionBtn = document.getElementById('mobile-gallery-accordion-btn');
  const accordionPanel = document.getElementById('mobile-gallery-accordion-panel');
  const accordionIcon = document.getElementById('mobile-accordion-icon');

  if (!toggleBtn || !panel || !iconOpen || !iconClose) return;

  const setOpen = (/** @type {boolean} */ open) => {
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');

    if (open) {
      panel.classList.remove('hidden');
      requestAnimationFrame(() => {
        panel.classList.remove('is-closed');
        panel.classList.add('is-open');
      });
    } else {
      panel.classList.remove('is-open');
      panel.classList.add('is-closed');
      window.setTimeout(() => {
        if (toggleBtn.getAttribute('aria-expanded') === 'false') {
          panel.classList.add('hidden');
        }
      }, 200);
    }

    iconOpen.classList.toggle('hidden', open);
    iconClose.classList.toggle('hidden', !open);
  };

  toggleBtn.addEventListener('click', () => {
    const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!expanded);
  });

  if (accordionBtn && accordionPanel) {
    accordionBtn.addEventListener('click', () => {
      const isExpanded = accordionBtn.getAttribute('aria-expanded') === 'true';
      accordionBtn.setAttribute('aria-expanded', String(!isExpanded));
      accordionPanel.classList.toggle('hidden', isExpanded);
      accordionPanel.classList.toggle('flex', !isExpanded);
      if (accordionIcon) {
        accordionIcon.style.transform = isExpanded ? '' : 'rotate(180deg)';
      }
    });
  }

  panel.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggleBtn.focus();
    }
  });
}

function initNavbarGalleryDropdown() {
  const container = document.getElementById('gallery-dropdown-container');
  const btn = document.getElementById('gallery-dropdown-btn');
  const menu = document.getElementById('gallery-dropdown-menu');
  const chevron = document.getElementById('gallery-dropdown-chevron');

  if (!container || !btn || !menu) return;

  let isOpen = false;

  const setDropdownOpen = (/** @type {boolean} */ open) => {
    isOpen = open;
    btn.setAttribute('aria-expanded', String(open));
    if (chevron) {
      chevron.style.transform = open ? 'rotate(180deg)' : '';
      chevron.style.color = open ? 'var(--accent-orange)' : '';
    }

    if (open) {
      menu.classList.remove('hidden');
      requestAnimationFrame(() => {
        menu.classList.remove('is-closed');
        menu.classList.add('is-open');
      });
    } else {
      menu.classList.remove('is-open');
      menu.classList.add('is-closed');
      window.setTimeout(() => {
        if (!isOpen) {
          menu.classList.add('hidden');
        }
      }, 180);
    }
  };

  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    setDropdownOpen(!isOpen);
  });

  document.addEventListener('click', (event) => {
    if (isOpen && !container.contains(/** @type {Node} */ (event.target))) {
      setDropdownOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      setDropdownOpen(false);
      btn.focus();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const firstItem = /** @type {HTMLElement | null} */ (menu.querySelector('[role="menuitem"]'));
      firstItem?.focus();
    }
  });

  const menuItems = Array.from(menu.querySelectorAll('[role="menuitem"]'));
  menuItems.forEach((item, idx) => {
    item.addEventListener('keydown', (event) => {
      const e = /** @type {KeyboardEvent} */ (event);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = menuItems[(idx + 1) % menuItems.length];
        /** @type {HTMLElement} */ (next).focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = menuItems[(idx - 1 + menuItems.length) % menuItems.length];
        /** @type {HTMLElement} */ (prev).focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setDropdownOpen(false);
        btn.focus();
      }
    });

    item.addEventListener('click', () => {
      setDropdownOpen(false);
    });
  });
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

/**
 * @typedef {Object} ObserverConfig
 * @property {number} threshold
 * @property {string} rootMargin
 */

/** @type {Record<string, ObserverConfig>} */
const IO_CONFIG = {
  video: { threshold: 0.1, rootMargin: '0px 0px 0px 0px' },
  image: { threshold: 0.1, rootMargin: '0px 0px 300px 0px' },
};

/** @type {IntersectionObserver[]} */
let activeObservers = [];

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

/** @type {IntersectionObserver | null} */
let sharedMosaicImageObserver = null;

/**
 * Eagerly assigns src & srcset from data-src / data-srcset and marks the mosaic image loaded.
 * @param {HTMLImageElement} img
 */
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
  if (dataSrcset) {
    img.srcset = dataSrcset;
    img.removeAttribute('data-srcset');
  }
  img.src = dataSrc;
  img.removeAttribute('data-src');

  if (typeof img.decode === 'function') {
    img.decode().catch(() => {});
  }

  if (img.complete) {
    markLoaded();
  }
}

/**
 * Aggressive IntersectionObserver for the photography archive mosaic:
 * starts loading images just before/as they enter the bottom viewport (threshold: 0.1).
 * @param {ParentNode} [root=document]
 */
function observeMosaicImages(root = document) {
  const images = /** @type {HTMLImageElement[]} */ (
    Array.from(root.querySelectorAll('.photo-mosaic-grid img[data-src], img[data-src]'))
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
      IO_CONFIG.image
    );
    registerObserver(sharedMosaicImageObserver);
  }

  images.forEach((img) => {
    const rect = img.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 400) {
      loadDeferredMosaicImage(img);
    } else {
      sharedMosaicImageObserver?.observe(img);
    }
  });
}

function initPortfolioApp() {
  const indexEl = document.getElementById('works-index');
  const counterEl = document.getElementById('works-counter');
  const videoFilterButtons = document.querySelectorAll('.work-filter-btn');

  // Photo Mosaic elements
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

  // Independent Project Gallery Modal elements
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

  // State
  let activeVideoFilter = 'TODO';
  /** @type {WorkItem[]} */
  let filteredVideoWorks = VIDEO_WORKS;
  let currentModalIndex = 0;
  /** @type {WorkItem[]} */
  let galleryModalScope = WORKS;
  let currentGalleryModalIndex = 0;

  /** @type {PhotoFrame[]} */
  let activeLightboxFrames = [...PHOTO_FRAMES];
  let currentLightboxIndex = 0;
  let isZoomed = false;

  // =========================================================================
  // 1. Director Modal (VIDEO & CAMPAIGN)
  // =========================================================================
  const clearDirectorPlayer = () => {
    if (modalPlayerShell) modalPlayerShell.innerHTML = '';
  };

  const renderDirectorModalAt = (/** @type {number} */ index) => {
    if (!directorModal || !modalPlayerShell || !filteredVideoWorks.length) return;
    currentModalIndex = (index + filteredVideoWorks.length) % filteredVideoWorks.length;
    const work = filteredVideoWorks[currentModalIndex];
    const resolved = resolveVideoSource(work.videoUrl);
    const isVertical = work.orientation === '9:16';
    const optPoster = resolveOptimizedImage(work.cover, true);

    if (modalSlateCodeEl) modalSlateCodeEl.textContent = work.id;
    if (modalCategoryLabelEl) {
      modalCategoryLabelEl.textContent = `${formatWorkTypeLabel(work.type)} · ${work.orientation}`;
    }
    if (modalPlatformBadgeEl) modalPlatformBadgeEl.textContent = resolved.platform;
    if (modalTitleEl) modalTitleEl.textContent = work.title;
    if (modalHookEl) modalHookEl.textContent = work.hook;
    if (modalClientEl) modalClientEl.textContent = work.client;
    if (modalRoleEl) modalRoleEl.textContent = work.role;
    if (modalYearEl) modalYearEl.textContent = work.year;
    if (modalFormatEl) modalFormatEl.textContent = work.format;
    if (modalBriefEl) modalBriefEl.textContent = work.brief;
    if (modalExecutionEl) modalExecutionEl.textContent = work.execution;
    if (modalPosCounterEl) {
      modalPosCounterEl.textContent = `${String(currentModalIndex + 1).padStart(2, '0')} / ${String(filteredVideoWorks.length).padStart(2, '0')}`;
    }

    modalPlayerShell.className = isVertical
      ? 'relative aspect-[9/16] max-h-[60svh] w-auto max-w-[340px] mx-auto border border-white/[0.08] bg-[#080808] overflow-hidden rounded-[2px]'
      : 'relative aspect-video w-full border border-white/[0.08] bg-[#080808] overflow-hidden rounded-[2px]';

    if (resolved.isDirectVideo) {
      modalPlayerShell.innerHTML = `
        <video
          src="${escapeHtml(resolved.embedUrl)}"
          poster="${escapeHtml(optPoster.src)}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-contain bg-[#080808]"
        ></video>
      `;
    } else {
      modalPlayerShell.innerHTML = `
        <iframe
          src="${escapeHtml(resolved.embedUrl)}"
          title="${escapeHtml(work.title)}"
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

    const list = filteredVideoWorks.some((item) => item.id === work.id) ? filteredVideoWorks : VIDEO_WORKS;
    filteredVideoWorks = list;
    const foundIdx = filteredVideoWorks.findIndex((item) => item.id === work.id);
    renderDirectorModalAt(foundIdx >= 0 ? foundIdx : 0);

    if (!directorModal.open) {
      if (typeof directorModal.showModal === 'function') {
        directorModal.showModal();
      } else {
        directorModal.setAttribute('open', '');
      }
    }
  };

  const closeDirectorModal = () => {
    if (!directorModal) return;
    if (typeof directorModal.close === 'function') {
      directorModal.close();
    } else {
      directorModal.removeAttribute('open');
    }
    clearDirectorPlayer();
  };

  modalCloseBtn?.addEventListener('click', closeDirectorModal);
  modalPrevBtn?.addEventListener('click', () => renderDirectorModalAt(currentModalIndex - 1));
  modalNextBtn?.addEventListener('click', () => renderDirectorModalAt(currentModalIndex + 1));
  modalOpenGalleryBtn?.addEventListener('click', () => {
    const activeWork = filteredVideoWorks[currentModalIndex];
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
  // 2. Independent Project Gallery Modal (<dialog id="project-gallery-modal">)
  // =========================================================================
  const mapOrientationAspectClass = (/** @type {string} */ orientation) => {
    switch (orientation) {
      case '16:9':
        return 'aspect-video';
      case '4:3':
        return 'aspect-[4/3]';
      case '3:4':
        return 'aspect-[3/4]';
      case '1:1':
        return 'aspect-square';
      case '9:16':
        return 'aspect-[9/16]';
      case '4:5':
      default:
        return 'aspect-[4/5]';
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
    const pattern = ['md:col-span-7', 'md:col-span-5', 'md:col-span-6', 'md:col-span-6', 'md:col-span-4', 'md:col-span-8'];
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
    if (galleryModalYearEl) galleryModalYearEl.textContent = work.year;
    if (galleryModalRoleEl) galleryModalRoleEl.textContent = work.role;
    if (galleryModalTitleEl) galleryModalTitleEl.textContent = work.title;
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
        ? 'relative aspect-[9/16] max-h-[58svh] w-auto max-w-[340px] mx-auto border border-white/[0.08] bg-[#080808] overflow-hidden rounded-md'
        : 'relative aspect-video w-full border border-white/[0.08] bg-[#080808] overflow-hidden rounded-md';

      if (resolved.isDirectVideo) {
        videoWrapper.innerHTML = `
          <div class="${shellClass}">
            <video
              src="${escapeHtml(resolved.embedUrl)}"
              poster="${escapeHtml(optPoster.src)}"
              controls
              playsinline
              preload="metadata"
              class="w-full h-full object-contain bg-[#080808]"
            ></video>
          </div>
        `;
      } else {
        videoWrapper.innerHTML = `
          <div class="${shellClass}">
            <iframe
              src="${escapeHtml(resolved.embedUrl)}"
              title="${escapeHtml(work.title)}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"
              class="w-full h-full max-w-full"
            ></iframe>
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
      project: work.title,
      theme: work.platform || formatWorkTypeLabel(work.type),
      date: work.date || work.year,
      dateLabel: work.dateLabel || work.year,
      year: work.year,
      client: work.client,
      location: matchingSeries ? matchingSeries.location : 'Santiago / Litoral Central',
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
      const frameCode = formatContactSheetFrameCode(idx);
      const isTarget = Boolean(targetSrc && item.src === targetSrc);
      const opt = resolveOptimizedImage(item.src, false);
      const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
      const srcsetAttr = opt.srcset ? `srcset="${escapeHtml(opt.srcset)}" sizes="(max-width: 767px) 95vw, 50vw"` : '';

      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.gallerySrc = item.src;
      card.className = `photo-archive-card group text-left overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none ${spanClass} ${
        isTarget ? 'border-[#FF6A1A]' : ''
      }`;
      card.setAttribute('aria-label', `Ampliar ${frameCode} de ${work.title}`);

      card.innerHTML = `
        <div class="relative ${aspectClass} w-full overflow-hidden bg-[#080808]">
          <img
            src="${escapeHtml(opt.src)}"
            ${srcsetAttr}
            ${dims}
            alt="${escapeHtml(item.alt)}"
            loading="lazy"
            decoding="async"
            class="photo-archive-img"
          />
          <div class="warm-media-overlay" aria-hidden="true"></div>
        </div>
        <div class="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
          <span class="font-sans text-xs text-[#F4F4F0]/90 truncate">${escapeHtml(item.caption)}</span>
          <span class="font-mono text-[10px] uppercase tracking-[0.15em] text-[#FF6A1A] tabular-nums shrink-0">
            ${frameCode} ↗
          </span>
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

  /**
   * @param {WorkItem} work
   * @param {WorkItem[]} [scope]
   * @param {string} [targetSrc]
   */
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
      if (typeof galleryModal.showModal === 'function') {
        galleryModal.showModal();
      } else {
        galleryModal.setAttribute('open', '');
      }
    }
  };

  const closeProjectGalleryModal = () => {
    if (!galleryModal) return;
    if (typeof galleryModal.close === 'function') {
      galleryModal.close();
    } else {
      galleryModal.removeAttribute('open');
    }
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
  // 3. Multi-Photo Dark Contact Sheet Lightbox
  // =========================================================================
  const setZoom = (/** @type {boolean} */ zoomed) => {
    isZoomed = zoomed;
    if (lightboxImageEl) {
      lightboxImageEl.classList.toggle('lightbox-img-zoomed', zoomed);
      lightboxImageEl.classList.toggle('cursor-zoom-in', !zoomed);
    }
    if (lightboxZoomBtn) {
      lightboxZoomBtn.setAttribute('aria-pressed', String(zoomed));
      lightboxZoomBtn.textContent = zoomed ? 'Ajustar −' : 'Zoom +';
    }
  };

  const renderLightboxAt = (/** @type {number} */ index) => {
    if (!activeLightboxFrames.length || !lightboxImageEl) return;
    setZoom(false);
    currentLightboxIndex = (index + activeLightboxFrames.length) % activeLightboxFrames.length;
    const frame = activeLightboxFrames[currentLightboxIndex];
    const sheetCode = formatContactSheetFrameCode(currentLightboxIndex);
    const optHi = resolveOptimizedImage(frame.src, true);

    if (lightboxFrameCodeEl) lightboxFrameCodeEl.textContent = `${sheetCode} · ${frame.id}`;
    if (lightboxCategoryEl) {
      lightboxCategoryEl.textContent = `${frame.theme} · ${frame.dateLabel}`;
    }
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

  /**
   * @param {PhotoFrame[]} framesScope
   * @param {string} targetFrameId
   */
  const openPhotoLightboxByFrames = (framesScope, targetFrameId) => {
    if (!lightbox || !framesScope.length) return;
    triggerFloatingPreview('hide');

    activeLightboxFrames = framesScope;
    const foundIdx = activeLightboxFrames.findIndex((f) => f.id === targetFrameId);
    renderLightboxAt(foundIdx >= 0 ? foundIdx : 0);

    if (typeof lightbox.showModal === 'function') {
      lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
  };

  const closePhotoLightbox = () => {
    if (!lightbox) return;
    setZoom(false);
    if (typeof lightbox.close === 'function') {
      lightbox.close();
    } else {
      lightbox.removeAttribute('open');
    }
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
  // 4. Simplified Audiovisual Works Index + quickTo Floating Preview
  // =========================================================================
  const renderVideoWorksIndex = (/** @type {boolean} */ animate) => {
    if (!indexEl || !counterEl) return;

    filteredVideoWorks = VIDEO_WORKS.filter((work) => matchesVideoFilter(work, activeVideoFilter));
    counterEl.textContent = `${String(filteredVideoWorks.length).padStart(2, '0')} ${filteredVideoWorks.length === 1 ? 'pieza' : 'piezas'}`;

    indexEl.innerHTML = '';
    if (animate) {
      indexEl.classList.remove('archive-fade-in');
      void indexEl.offsetWidth;
      indexEl.classList.add('archive-fade-in');
    }

    if (!filteredVideoWorks.length) {
      indexEl.innerHTML = `
        <div class="py-14 text-center font-mono text-xs uppercase tracking-[0.16em] text-[#8A8A85]">
          No hay piezas audiovisuales bajo esta disciplina.
        </div>
      `;
      bindDynamicWorkRows(indexEl);
      return;
    }

    filteredVideoWorks.forEach((work) => {
      const safeTitle = escapeHtml(work.title);
      const safeHook = escapeHtml(work.hook);
      const safeClient = escapeHtml(work.client);
      const safeYear = escapeHtml(work.year);
      const safeCategory = escapeHtml(work.platform || formatWorkTypeLabel(work.type));
      const galleryCount = getProjectGallery(work).length;
      const optCover = resolveOptimizedImage(work.cover, false);
      const resolvedVideo = work.videoUrl ? resolveVideoSource(work.videoUrl) : null;
      const dims = optCover.width && optCover.height ? `width="${optCover.width}" height="${optCover.height}"` : '';
      const srcsetAttr = optCover.srcset ? `srcset="${escapeHtml(optCover.srcset)}" sizes="(max-width: 1023px) 92vw, 320px"` : '';

      const row = document.createElement('div');
      row.className =
        'work-row group w-full text-left py-9 md:py-12 px-1 md:px-4 flex flex-col gap-3.5 border-b border-white/15';

      row.innerHTML = `
        <!-- Mobile / Tablet Inline Cover -->
        <button
          type="button"
          data-open-director
          aria-label="Reproducir ficha audiovisual ${safeTitle}"
          class="media-clip-reveal lg:hidden relative aspect-video w-full overflow-hidden rounded-md border border-white/15 bg-[#111111] cursor-pointer focus-visible:outline-none"
        >
          <img
            src="${escapeHtml(optCover.src)}"
            ${srcsetAttr}
            ${dims}
            alt="${safeTitle}"
            loading="lazy"
            decoding="async"
            class="w-full h-full object-cover"
          />
        </button>

        <div class="flex flex-col md:flex-row md:items-baseline justify-between gap-4">
          <button
            type="button"
            data-open-director
            aria-label="Reproducir ficha audiovisual ${safeTitle}"
            class="flex items-baseline gap-4 md:gap-6 min-w-0 text-left cursor-pointer focus-visible:outline-none"
          >
            <span class="font-mono text-xs uppercase tracking-[0.16em] text-[#FF6A1A]/85 group-hover:text-[#FF6A1A] transition-colors tabular-nums shrink-0">
              ${work.id} —
            </span>
            <span class="work-row-title inline-flex items-center gap-3 font-display font-extrabold uppercase text-[clamp(1.6rem,3.6vw,3.35rem)] leading-[0.98] tracking-[-0.02em] text-[#F4F4F0]">
              <span>${safeTitle}</span>
              <span class="work-row-hover-arrow font-mono text-xl md:text-2xl shrink-0" aria-hidden="true">↗</span>
              <span class="work-row-dot shrink-0" aria-hidden="true"></span>
            </span>
          </button>

          <div class="flex flex-wrap items-center gap-3 md:gap-5 shrink-0">
            <span class="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8A85] tabular-nums">
              ${safeCategory} · ${safeYear}
            </span>
            <button
              type="button"
              data-open-gallery
              aria-label="Abrir galería de ${safeTitle}"
              class="group/btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-[#111111] hover:border-[#FF6A1A] hover:text-[#FFB347] font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8A85] transition-colors whitespace-nowrap min-h-[44px]"
            >
              <span>GALERÍA${galleryCount > 1 ? ` · ${galleryCount}` : ''}</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
            <button
              type="button"
              data-open-director
              class="link-arrow-hover px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-[#F4F4F0] hover:text-[#FF6A1A] group-hover:text-[#FF6A1A] transition-colors whitespace-nowrap min-h-[44px]"
            >
              <span>VER PIEZA</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 md:pl-14">
          <p class="font-sans font-light text-sm md:text-base leading-[1.6] text-[#8A8A85] max-w-[58ch]">
            ${safeHook}
          </p>
          <span class="font-mono text-[10px] uppercase tracking-[0.15em] text-[#8A8A85]/75 tabular-nums shrink-0">
            ${safeClient}
          </span>
        </div>
      `;

      const previewPayload = {
        ...work,
        optimizedCover: optCover.src,
        typeLabel: formatWorkTypeLabel(work.type),
        isDirectVideo: Boolean(resolvedVideo && resolvedVideo.isDirectVideo),
        embedUrl: resolvedVideo ? resolvedVideo.embedUrl : '',
      };

      row.addEventListener('mouseenter', (event) => triggerFloatingPreview('show', event, previewPayload));
      row.addEventListener('mousemove', (event) => triggerFloatingPreview('move', event));
      row.addEventListener('mouseleave', () => triggerFloatingPreview('hide'));

      row.querySelectorAll('[data-open-director]').forEach((trigger) => {
        trigger.addEventListener('click', () => openDirectorModal(work));
      });
      const galleryBtn = row.querySelector('[data-open-gallery]');
      if (galleryBtn) {
        galleryBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          openProjectGalleryModal(work, WORKS);
        });
      }

      indexEl.appendChild(row);
    });

    bindDynamicWorkRows(indexEl);
    if (animate) refreshScrollTriggers();
  };

  videoFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeVideoFilter = btn.getAttribute('data-work-filter') || 'TODO';
      videoFilterButtons.forEach((item) => {
        const isActive = (item.getAttribute('data-work-filter') || '') === activeVideoFilter;
        item.setAttribute('aria-pressed', String(isActive));
        item.classList.toggle('bg-[#FF6A1A]', isActive);
        item.classList.toggle('border-[#FF6A1A]', isActive);
        item.classList.toggle('text-[#080808]', isActive);
        item.classList.toggle('bg-[#111111]', !isActive);
        item.classList.toggle('border-white/15', !isActive);
        item.classList.toggle('text-[#8A8A85]', !isActive);
      });
      triggerFloatingPreview('hide');
      renderVideoWorksIndex(true);
    });
  });

  // =========================================================================
  // 5. Visual-First Overlaid Landing Photography Mosaic (Excludes Hero Covers)
  // =========================================================================
  const workHasDedicatedGallery = (/** @type {WorkItem | undefined} */ work) => {
    if (!work) return false;
    if (Array.isArray(work.gallery) && work.gallery.length > 0) return true;
    return PHOTO_SERIES.some(
      (series) =>
        series.seriesCode === work.id || (work.projectId && series.projectId === work.projectId)
    );
  };

  /**
   * @param {CatalogPhoto[]} photos
   * @returns {PhotoFrame[]}
   */
  const mapCatalogPhotosToLightboxFrames = (photos) =>
    photos.map((photo, idx) => ({
      id: photo.id,
      seriesCode: photo.workId,
      projectId: photo.projectId,
      project: photo.title,
      theme: photo.theme,
      date: photo.date,
      dateLabel: photo.dateLabel,
      year: photo.year,
      client: photo.client,
      location: 'Santiago / Litoral Central',
      role: photo.role,
      camera: photo.theme,
      src: photo.src,
      caption: photo.caption,
      orientation: photo.orientation,
      frameIndex: idx + 1,
      seriesTotal: photos.length,
    }));

  const getMosaicCardLayout = (/** @type {CatalogPhoto} */ photo, /** @type {number} */ idx) => {
    const isFifthSpecial = idx % 5 === 2;
    const specialShape = isFifthSpecial
      ? Math.floor(idx / 5) % 2 === 0
        ? 'arch'
        : 'circle'
      : 'rect';

    if (specialShape === 'circle') {
      return { sizeClass: 'mosaic-card-square', shapeClass: 'mosaic-card-circle', shape: 'circle' };
    }
    if (specialShape === 'arch') {
      const archBase = photo.orientation === '1:1' ? 'mosaic-card-square' : 'mosaic-card-tall';
      return { sizeClass: archBase, shapeClass: 'mosaic-card-arch', shape: 'arch' };
    }
    if (photo.orientation === '16:9') {
      return {
        sizeClass: idx % 4 === 0 ? 'mosaic-card-wide mosaic-card-wide-lg' : 'mosaic-card-wide',
        shapeClass: '',
        shape: 'rect',
      };
    }
    if (photo.orientation === '4:3') {
      return {
        sizeClass: idx % 4 === 0 ? 'mosaic-card-landscape mosaic-card-wide-lg' : 'mosaic-card-landscape',
        shapeClass: '',
        shape: 'rect',
      };
    }
    if (photo.orientation === '1:1') {
      return { sizeClass: 'mosaic-card-square', shapeClass: '', shape: 'rect' };
    }
    return { sizeClass: 'mosaic-card-tall', shapeClass: '', shape: 'rect' };
  };

  const renderLandingPhotoMosaic = () => {
    if (!photoGridEl) return;

    const heroCoverSrcs = new Set([
      '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
      '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
      '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    ]);

    const allPhotos = getAllPhotos();
    const mosaicPhotos = allPhotos
      .filter((photo) => !heroCoverSrcs.has(photo.src))
      .slice(0, 8);

    if (photoCounterEl) {
      const frameWord = mosaicPhotos.length === 1 ? 'toma' : 'tomas';
      photoCounterEl.textContent = `Adelanto curado · ${String(mosaicPhotos.length).padStart(2, '0')} ${frameWord}`;
    }

    photoGridEl.innerHTML = '';
    if (!mosaicPhotos.length) return;

    const lightboxFrames = mapCatalogPhotosToLightboxFrames(mosaicPhotos);
    photoGridEl.className = 'photo-mosaic-grid pt-10 md:pt-14';

    mosaicPhotos.forEach((photo, idx) => {
      const numCode = String(idx + 1).padStart(2, '0');
      const layout = getMosaicCardLayout(photo, idx);
      const safeTitle = escapeHtml(photo.title);
      const safeClient = escapeHtml(photo.client);
      const safeYear = escapeHtml(photo.year);
      const isCircle = layout.shape === 'circle';
      const opt = resolveOptimizedImage(photo.src, false);
      const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
      const srcsetAttr = opt.srcset ? `data-srcset="${escapeHtml(opt.srcset)}" sizes="(max-width: 767px) 50vw, 33vw"` : '';

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mosaic-card ${layout.sizeClass} ${layout.shapeClass} group focus-visible:outline-none`;
      card.setAttribute('aria-label', `${photo.title} — ${numCode}`);

      card.innerHTML = `
        <div class="mosaic-media-frame media-clip-reveal">
          <img
            data-src="${escapeHtml(opt.src)}"
            ${srcsetAttr}
            ${dims}
            alt="${escapeHtml(photo.alt)}"
            loading="lazy"
            decoding="async"
            class="mosaic-img"
          />
        </div>
        <div class="mosaic-caption ${isCircle ? 'items-center text-center' : ''}">
          <div class="mosaic-caption-row ${isCircle ? 'justify-center' : ''}">
            <span class="mosaic-caption-title">${numCode} — ${safeTitle}</span>
            <span class="mosaic-caption-arrow" aria-hidden="true">↗</span>
          </div>
          <span class="mosaic-caption-meta">${safeClient} · ${safeYear}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        const targetWork =
          WORKS.find((w) => w.id === photo.workId) ||
          WORKS.find((w) => w.projectId === photo.projectId);

        if (workHasDedicatedGallery(targetWork)) {
          openProjectGalleryModal(/** @type {WorkItem} */ (targetWork), WORKS, photo.src);
        } else {
          openPhotoLightboxByFrames(lightboxFrames, photo.id);
        }
      });

      photoGridEl.appendChild(card);
    });

    observeMosaicImages(photoGridEl);
    bindDynamicMosaicCards(photoGridEl);
  };

  renderVideoWorksIndex(false);
  renderLandingPhotoMosaic();
}

function initProfileFallback() {
  const img = document.querySelector('img[data-fallback-target="profile-fallback"]');
  const fallback = document.getElementById('profile-fallback');
  if (!img || !fallback) return;

  img.addEventListener('error', () => {
    img.classList.add('hidden');
    fallback.classList.remove('hidden');
  });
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
      btn.textContent = '[ COPIADO ✓ ]';
      btn.classList.add('bg-[#F4F4F0]', 'text-[#080808]');
      btn.classList.remove('bg-[#080808]', 'text-[#F4F4F0]');

      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('bg-[#F4F4F0]', 'text-[#080808]');
        btn.classList.add('bg-[#080808]', 'text-[#F4F4F0]');
      }, 1800);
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
  btn.innerHTML = `<span class="export-spinner">↻</span> Preparando PDF...`;

  setTimeout(() => {
    window.print();
  }, 120);

  setTimeout(() => {
    btn.innerHTML = originalHtml;
    /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = false;
  }, 1600);
}
/** @type {any} */ (window).triggerExport = triggerExport;

initBladeRunnerTheme();

document.addEventListener('DOMContentLoaded', () => {
  initBladeRunnerTheme();
  initHeroAmbientReelVideo();
  initSantiagoLiveClock();
  initMotionSystem();
  initNavbarGalleryDropdown();
  initCrossPageAnchorSmoothScroll();
  initMobileMenu();
  initPortfolioApp();
  observeMosaicImages(document);
  initProfileFallback();
  initCopyEmail();
  refreshScrollTriggers();
});
