// @ts-check
import { WORKS } from './data/works.js';

/**
 * @typedef {import('./data/videos.js').WorkItem} WorkItem
 */

/**
 * ============================================================================
 * REPRODUCTOR UNIVERSAL INTEGRADO
 * Detecta automáticamente YouTube, Vimeo, Instagram o archivos .mp4/.webm/.mov.
 * ============================================================================
 * @param {string} rawInput
 * @returns {{ platform: "YOUTUBE" | "VIMEO" | "INSTAGRAM" | "MP4"; embedUrl: string; previewEmbedUrl: string | null; isDirectVideo: boolean }}
 */
function resolveVideoSource(rawInput) {
  const value = (rawInput || '').trim();

  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value) || value.startsWith('blob:') || value.startsWith('data:video')) {
    return {
      platform: 'MP4',
      embedUrl: value,
      previewEmbedUrl: value,
      isDirectVideo: true,
    };
  }

  const vimeoMatch = value.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
  if (vimeoMatch) {
    const vimeoId = vimeoMatch[1];
    return {
      platform: 'VIMEO',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
      previewEmbedUrl: `https://player.vimeo.com/video/${vimeoId}?background=1&autoplay=1&muted=1&loop=1`,
      isDirectVideo: false,
    };
  }

  const igMatch = value.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (igMatch) {
    const type = igMatch[1];
    const code = igMatch[2];
    return {
      platform: 'INSTAGRAM',
      embedUrl: `https://www.instagram.com/${type}/${code}/embed/`,
      previewEmbedUrl: null,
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
    previewEmbedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytId}&playsinline=1&modestbranding=1`,
    isDirectVideo: false,
  };
}

/**
 * @param {WorkItem["type"]} type
 * @returns {string}
 */
function formatWorkTypeLabel(type) {
  if (type === 'PHOTO') return 'FOTOGRAFÍA';
  if (type === 'CAMPAIGN') return 'CAMPAÑA';
  return 'VIDEO';
}

/**
 * @param {WorkItem} work
 * @param {string} filter
 * @returns {boolean}
 */
function matchesWorkFilter(work, filter) {
  if (!filter || filter === 'TODO') return true;
  if (filter === 'VIDEO') return work.type === 'VIDEO';
  if (filter === 'FOTOGRAFÍA') return work.type === 'PHOTO';
  if (filter === 'CAMPAÑAS') return work.type === 'CAMPAIGN';
  return Array.isArray(work.tags) && work.tags.includes(filter);
}

/**
 * @param {string} text
 * @returns {string}
 */
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initHeroAmbientVideo() {
  const videoEl = /** @type {HTMLVideoElement | null} */ (document.getElementById('hero-ambient-video'));
  if (!videoEl) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallMobile = window.matchMedia('(max-width: 767px)').matches;
  if (prefersReducedMotion || isSmallMobile) return;

  const canvas = /** @type {HTMLCanvasElement & { captureStream?: (frameRate?: number) => MediaStream }} */ (
    document.createElement('canvas')
  );
  if (typeof canvas.captureStream !== 'function') return;

  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let t = 0;
  let rafId = 0;
  const drawFrame = () => {
    t += 0.012;
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const x1 = canvas.width * (0.5 + 0.28 * Math.cos(t));
    const y1 = canvas.height * (0.45 + 0.2 * Math.sin(t * 0.8));
    const grad = ctx.createRadialGradient(x1, y1, 10, x1, y1, 240);
    grad.addColorStop(0, 'rgba(91, 33, 182, 0.22)');
    grad.addColorStop(0.55, 'rgba(15, 37, 71, 0.22)');
    grad.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    rafId = requestAnimationFrame(drawFrame);
  };

  try {
    drawFrame();
    const stream = canvas.captureStream(24);
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.play().catch(() => {
      cancelAnimationFrame(rafId);
    });
  } catch {
    cancelAnimationFrame(rafId);
  }
}

/** @type {() => void} */
let refreshParallaxLayers = () => {};

function initSubtleParallax() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  let ticking = false;
  const updateParallax = () => {
    ticking = false;
    const vh = window.innerHeight || 800;
    const isDesktop = window.innerWidth >= 768;
    const maxShift = isDesktop ? 38 : 16;
    const layers = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-parallax-speed]'));

    layers.forEach((el) => {
      const speed = Number(el.getAttribute('data-parallax-speed') || '0.08');
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 || rect.bottom < -140 || rect.top > vh + 140) return;

      const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5;
      const shift = Math.max(-maxShift, Math.min(maxShift, -centerOffset * speed));
      el.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
    });
  };

  refreshParallaxLayers = updateParallax;

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', updateParallax, { passive: true });
  updateParallax();
}

function initScrollProgressAndSpy() {
  const progressBar = document.getElementById('scroll-progress');
  const navLinks = document.querySelectorAll('.nav-spy-link');
  const sectionIds = ['obras', 'perfil', 'contacto'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter((el) => el !== null);

  let ticking = false;
  const updateProgress = () => {
    ticking = false;
    if (!progressBar) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    },
    { passive: true }
  );
  updateProgress();

  if (sections.length && navLinks.length && typeof IntersectionObserver === 'function') {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = entry.target.id;
          navLinks.forEach((link) => {
            const matches = link.getAttribute('data-nav-target') === activeId;
            link.classList.toggle('text-[#F5F5F7]', matches);
            link.classList.toggle('text-[#8E8E98]', !matches);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    sections.forEach((section) => spyObserver.observe(section));
  }
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const panel = document.getElementById('mobile-menu-panel');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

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
      }, 190);
    }

    iconOpen.classList.toggle('hidden', open);
    iconClose.classList.toggle('hidden', !open);
  };

  toggleBtn.addEventListener('click', () => {
    const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!expanded);
  });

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

function initScrollReveals() {
  const items = document.querySelectorAll('.reveal-item, .footer-reveal');
  if (!items.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver !== 'function') {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: '0px 0px -10% 0px',
    }
  );

  items.forEach((el) => observer.observe(el));
}

function initReactiveMarquee() {
  const tracks = document.querySelectorAll('.marquee-track');
  if (!tracks.length) return;

  let scrollTimer = 0;
  window.addEventListener(
    'scroll',
    () => {
      tracks.forEach((track) => {
        /** @type {HTMLElement} */ (track).style.setProperty('--marquee-duration', '22s');
      });
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        tracks.forEach((track, idx) => {
          /** @type {HTMLElement} */ (track).style.setProperty('--marquee-duration', idx === 0 ? '36s' : '40s');
        });
      }, 300);
    },
    { passive: true }
  );
}

/**
 * Sets up the unified Editorial Works Index, Desktop Floating Preview,
 * Repeating Hover Title Marquee, Director Modal & Photo Lightbox.
 */
function initWorksExperience() {
  const indexEl = document.getElementById('works-index');
  const counterEl = document.getElementById('works-counter');
  const sectionEyebrowEl = document.getElementById('works-section-eyebrow');
  const sectionTitleEl = document.getElementById('works-section-title');
  const filterButtons = document.querySelectorAll('.work-filter-btn');
  const quickFilterLinks = document.querySelectorAll('[data-quick-filter]');

  // Floating desktop preview elements
  const floatingPreview = document.getElementById('floating-work-preview');
  const floatingFrame = document.getElementById('floating-preview-frame');
  const floatingImg = /** @type {HTMLImageElement | null} */ (document.getElementById('floating-preview-img'));
  const floatingVideo = /** @type {HTMLVideoElement | null} */ (document.getElementById('floating-preview-video'));
  const floatingMeta = document.getElementById('floating-preview-meta');
  const floatingType = document.getElementById('floating-preview-type');

  // Video & Campaign Director Modal elements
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
  const lightboxMetaEl = document.getElementById('lightbox-meta');

  if (!indexEl || !counterEl) return;

  let activeFilter = 'TODO';
  /** @type {WorkItem[]} */
  let filteredWorks = WORKS;
  /** @type {WorkItem[]} */
  let activeVideoList = WORKS.filter((item) => item.type !== 'PHOTO');
  let currentModalIndex = 0;
  /** @type {WorkItem[]} */
  let activePhotoList = WORKS.filter((item) => item.type === 'PHOTO');
  let currentPhotoIndex = 0;
  let isZoomed = false;

  // =========================================================================
  // Floating Preview State (Desktop hover pointer-fine only)
  // =========================================================================
  const canUseDesktopPreview =
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let previewVisible = false;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let previewRafId = 0;

  const stopPreviewRaf = () => {
    if (previewRafId) {
      cancelAnimationFrame(previewRafId);
      previewRafId = 0;
    }
  };

  const animateFloatingPreview = () => {
    if (!floatingPreview || !previewVisible) {
      previewRafId = 0;
      return;
    }
    currentX += (targetX - currentX) * 0.18;
    currentY += (targetY - currentY) * 0.18;
    floatingPreview.style.setProperty('--preview-x', `${currentX.toFixed(1)}px`);
    floatingPreview.style.setProperty('--preview-y', `${currentY.toFixed(1)}px`);
    previewRafId = requestAnimationFrame(animateFloatingPreview);
  };

  const updatePreviewCoords = (/** @type {MouseEvent} */ event, /** @type {boolean} */ snap) => {
    if (!floatingPreview) return;
    const previewWidth = floatingPreview.offsetWidth || 320;
    const previewHeight = floatingPreview.offsetHeight || 220;
    const minRightSideX = Math.round(window.innerWidth * 0.56);

    targetX = Math.min(window.innerWidth - previewWidth - 24, Math.max(minRightSideX, event.clientX + 36));
    targetY = Math.max(92, Math.min(window.innerHeight - previewHeight - 24, event.clientY - previewHeight * 0.45));

    if (floatingImg) {
      const vh = window.innerHeight || 800;
      const ratio = (event.clientY / vh - 0.5) * -18;
      floatingImg.style.setProperty('--preview-parallax-y', `${ratio.toFixed(1)}px`);
    }

    if (snap) {
      currentX = targetX;
      currentY = targetY;
      floatingPreview.style.setProperty('--preview-x', `${currentX.toFixed(1)}px`);
      floatingPreview.style.setProperty('--preview-y', `${currentY.toFixed(1)}px`);
    }
  };

  const showFloatingPreview = (/** @type {WorkItem} */ work, /** @type {MouseEvent} */ event) => {
    if (!canUseDesktopPreview || !floatingPreview || !floatingFrame || !floatingImg || window.innerWidth < 1024) {
      return;
    }

    const typeLabel = formatWorkTypeLabel(work.type);
    const resolved = work.videoUrl ? resolveVideoSource(work.videoUrl) : null;

    if (work.orientation === '3:4') {
      floatingFrame.className = 'relative aspect-[3/4] max-h-[300px] w-full overflow-hidden bg-[#070709]';
    } else if (work.orientation === '1:1') {
      floatingFrame.className = 'relative aspect-square max-h-[280px] w-full overflow-hidden bg-[#070709]';
    } else if (work.orientation === '9:16') {
      floatingFrame.className = 'relative aspect-[9/14] max-h-[320px] w-full overflow-hidden bg-[#070709]';
    } else {
      floatingFrame.className = 'relative aspect-video w-full overflow-hidden bg-[#070709]';
    }

    floatingImg.src = work.cover;
    floatingImg.alt = work.title;
    if (floatingMeta) floatingMeta.textContent = `${work.client} · ${work.year}`;
    if (floatingType) floatingType.textContent = typeLabel;

    if (floatingVideo) {
      if (resolved && resolved.isDirectVideo) {
        floatingVideo.src = resolved.embedUrl;
        floatingVideo.classList.remove('hidden');
        floatingVideo.play().catch(() => {
          floatingVideo.classList.add('hidden');
        });
      } else {
        floatingVideo.pause();
        floatingVideo.removeAttribute('src');
        floatingVideo.classList.add('hidden');
      }
    }

    const shouldSnap = !previewVisible;
    updatePreviewCoords(event, shouldSnap);
    previewVisible = true;
    floatingPreview.style.opacity = '1';
    floatingPreview.classList.add('is-active');

    if (!previewRafId) {
      previewRafId = requestAnimationFrame(animateFloatingPreview);
    }
  };

  const hideFloatingPreview = () => {
    previewVisible = false;
    stopPreviewRaf();
    if (floatingPreview) {
      floatingPreview.style.opacity = '0';
      floatingPreview.classList.remove('is-active');
    }
    if (floatingVideo) {
      floatingVideo.pause();
      floatingVideo.removeAttribute('src');
      floatingVideo.classList.add('hidden');
    }
  };

  window.addEventListener('scroll', hideFloatingPreview, { passive: true });

  // =========================================================================
  // Director Modal (VIDEO & CAMPAIGN)
  // =========================================================================
  const clearDirectorPlayer = () => {
    if (modalPlayerShell) modalPlayerShell.innerHTML = '';
  };

  const renderDirectorModalAt = (/** @type {number} */ index) => {
    if (!directorModal || !modalPlayerShell || !activeVideoList.length) return;
    currentModalIndex = (index + activeVideoList.length) % activeVideoList.length;
    const work = activeVideoList[currentModalIndex];
    const resolved = resolveVideoSource(work.videoUrl);
    const isVertical = work.orientation === '9:16';

    if (modalSlateCodeEl) modalSlateCodeEl.textContent = work.id;
    if (modalCategoryLabelEl) {
      modalCategoryLabelEl.textContent = `${formatWorkTypeLabel(work.type)} · ${work.orientation}`;
    }
    if (modalPlatformBadgeEl) modalPlatformBadgeEl.textContent = resolved.platform;
    if (modalTitleEl) modalTitleEl.textContent = work.title;
    if (modalHookEl) modalHookEl.textContent = `“${work.hook}”`;
    if (modalClientEl) modalClientEl.textContent = work.client;
    if (modalRoleEl) modalRoleEl.textContent = work.role;
    if (modalYearEl) modalYearEl.textContent = work.year;
    if (modalFormatEl) modalFormatEl.textContent = work.format;
    if (modalBriefEl) modalBriefEl.textContent = work.brief;
    if (modalExecutionEl) modalExecutionEl.textContent = work.execution;
    if (modalPosCounterEl) {
      modalPosCounterEl.textContent = `${String(currentModalIndex + 1).padStart(2, '0')} / ${String(activeVideoList.length).padStart(2, '0')}`;
    }

    modalPlayerShell.className = isVertical
      ? 'relative aspect-[9/16] max-h-[60svh] w-auto max-w-[340px] mx-auto border border-white/[0.08] bg-[#070709] overflow-hidden'
      : 'relative aspect-video w-full border border-white/[0.08] bg-[#070709] overflow-hidden';

    if (resolved.isDirectVideo) {
      modalPlayerShell.innerHTML = `
        <video
          src="${escapeHtml(resolved.embedUrl)}"
          poster="${escapeHtml(work.cover)}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-contain bg-[#070709]"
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
    hideFloatingPreview();

    const scopedList = filteredWorks.filter((item) => item.type !== 'PHOTO');
    activeVideoList = scopedList.length ? scopedList : WORKS.filter((item) => item.type !== 'PHOTO');
    const foundIdx = activeVideoList.findIndex((item) => item.id === work.id);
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

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeDirectorModal);
  if (modalPrevBtn) modalPrevBtn.addEventListener('click', () => renderDirectorModalAt(currentModalIndex - 1));
  if (modalNextBtn) modalNextBtn.addEventListener('click', () => renderDirectorModalAt(currentModalIndex + 1));

  if (directorModal) {
    directorModal.addEventListener('click', (event) => {
      if (event.target === directorModal) closeDirectorModal();
    });
    directorModal.addEventListener('close', clearDirectorPlayer);
  }

  // =========================================================================
  // Photo Lightbox (PHOTO)
  // =========================================================================
  const setZoom = (/** @type {boolean} */ zoomed) => {
    isZoomed = zoomed;
    if (lightboxImageEl) {
      lightboxImageEl.classList.toggle('lightbox-img-zoomed', zoomed);
      lightboxImageEl.classList.toggle('cursor-zoom-in', !zoomed);
    }
    if (lightboxZoomBtn) {
      lightboxZoomBtn.setAttribute('aria-pressed', String(zoomed));
      lightboxZoomBtn.textContent = zoomed ? 'AJUSTAR −' : 'ZOOM +';
    }
  };

  const renderLightboxAt = (/** @type {number} */ index) => {
    if (!activePhotoList.length || !lightboxImageEl) return;
    setZoom(false);
    currentPhotoIndex = (index + activePhotoList.length) % activePhotoList.length;
    const item = activePhotoList[currentPhotoIndex];

    if (lightboxFrameCodeEl) lightboxFrameCodeEl.textContent = item.id;
    if (lightboxCategoryEl) lightboxCategoryEl.textContent = `${item.platform} · ${item.role}`;
    if (lightboxCounterEl) {
      lightboxCounterEl.textContent = `${String(currentPhotoIndex + 1).padStart(2, '0')} / ${String(activePhotoList.length).padStart(2, '0')}`;
    }
    if (lightboxTitleEl) lightboxTitleEl.textContent = item.title;
    if (lightboxMetaEl) lightboxMetaEl.textContent = `${item.hook} · ${item.client} · ${item.year}`;

    lightboxImageEl.src = item.cover;
    lightboxImageEl.alt = item.title;
  };

  const openPhotoLightbox = (/** @type {WorkItem} */ work) => {
    if (!lightbox) return;
    hideFloatingPreview();

    const scopedList = filteredWorks.filter((item) => item.type === 'PHOTO');
    activePhotoList = scopedList.length ? scopedList : WORKS.filter((item) => item.type === 'PHOTO');
    const foundIdx = activePhotoList.findIndex((item) => item.id === work.id);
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

  if (lightboxZoomBtn) lightboxZoomBtn.addEventListener('click', () => setZoom(!isZoomed));
  if (lightboxImageEl) {
    lightboxImageEl.addEventListener('click', (event) => {
      event.stopPropagation();
      setZoom(!isZoomed);
    });
  }

  if (lightboxCloseBtn && lightbox) {
    lightboxCloseBtn.addEventListener('click', closePhotoLightbox);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox || event.target === lightboxStage || event.target === lightboxBackdropZone) {
        closePhotoLightbox();
      }
    });
    lightbox.addEventListener('close', () => setZoom(false));
  }

  if (lightboxPrevBtn) lightboxPrevBtn.addEventListener('click', () => renderLightboxAt(currentPhotoIndex - 1));
  if (lightboxNextBtn) lightboxNextBtn.addEventListener('click', () => renderLightboxAt(currentPhotoIndex + 1));

  // Global keyboard support for active <dialog>
  document.addEventListener('keydown', (event) => {
    if (directorModal && directorModal.open) {
      if (event.key === 'Escape') {
        closeDirectorModal();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderDirectorModalAt(currentModalIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderDirectorModalAt(currentModalIndex + 1);
      }
      return;
    }

    if (lightbox && lightbox.open) {
      if (event.key === 'Escape') {
        closePhotoLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightboxAt(currentPhotoIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightboxAt(currentPhotoIndex + 1);
      }
    }
  });

  // =========================================================================
  // Editorial Works Index Renderer
  // =========================================================================
  const renderWorksIndex = (/** @type {boolean} */ animateFilterTransition) => {
    filteredWorks = WORKS.filter((work) => matchesWorkFilter(work, activeFilter));
    counterEl.textContent = `${String(filteredWorks.length).padStart(2, '0')} ${filteredWorks.length === 1 ? 'OBRA' : 'OBRAS'}`;

    indexEl.innerHTML = '';
    if (animateFilterTransition) {
      indexEl.classList.remove('works-index-fade');
      void indexEl.offsetWidth;
      indexEl.classList.add('works-index-fade');
    }

    if (!filteredWorks.length) {
      indexEl.innerHTML = `
        <div class="py-16 text-center font-mono text-xs uppercase tracking-[0.2em] text-[#8E8E98]">
          NO HAY OBRAS EN ESTA CATEGORÍA.
        </div>
      `;
      return;
    }

    filteredWorks.forEach((work) => {
      const typeLabel = formatWorkTypeLabel(work.type);
      const safeTitle = escapeHtml(work.title);
      const safeHook = escapeHtml(work.hook);
      const safeClient = escapeHtml(work.client);
      const safeRole = escapeHtml(work.role);
      const safePlatform = escapeHtml(work.platform);
      const safeYear = escapeHtml(work.year);

      const marqueeChunk = `
        <span class="inline-flex items-center whitespace-nowrap">
          <span class="text-[#F5F5F7]">${safeTitle}</span>
          <span class="mx-4 text-[#5B21B6]" aria-hidden="true">·</span>
          <span class="text-[#7C3AED]">${safeTitle}</span>
          <span class="mx-4 text-[#0F2547]" aria-hidden="true">·</span>
        </span>
      `;

      const row = document.createElement('button');
      row.type = 'button';
      row.className =
        'work-row group w-full text-left py-8 md:py-10 px-2 md:px-5 flex flex-col gap-5 cursor-pointer focus-visible:outline-none min-h-[88px]';
      row.setAttribute('aria-label', `Abrir obra ${work.title} (${typeLabel})`);

      row.innerHTML = `
        <!-- Mobile / Tablet Inline Cover Thumbnail with Scroll Parallax -->
        <div class="lg:hidden relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-white/[0.08] bg-[#0B0B0E]">
          <img
            src="${escapeHtml(work.cover)}"
            alt="${safeTitle}"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            data-parallax-speed="0.06"
            class="mobile-work-cover work-cover-parallax w-full h-full object-cover"
          />
          <div class="mobile-work-fallback hidden absolute inset-0 flex-col items-center justify-center p-4 text-center bg-[#0B0B0E] font-mono text-[10px] uppercase tracking-widest text-[#8E8E98]">
            <span class="text-[#F5F5F7]">${safeTitle}</span>
            <span class="mt-1">${safeClient} · ${safeYear}</span>
          </div>
          <span class="absolute top-3 left-3 px-2.5 py-1 bg-[#070709]/85 border border-white/15 font-mono text-[9px] uppercase tracking-[0.18em] text-[#F5F5F7]">
            ${work.id} · ${typeLabel}
          </span>
        </div>

        <!-- Top Metadata Line -->
        <div class="flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-[#8E8E98]">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="text-[#F5F5F7] tabular-nums">${work.id}</span>
            <span aria-hidden="true">—</span>
            <span class="px-2 py-0.5 border border-white/15 text-[#F5F5F7]/90">${typeLabel}</span>
            <span class="hidden sm:inline">${safePlatform}</span>
          </div>
          <span class="tabular-nums">${safeClient} · ${safeYear}</span>
        </div>

        <!-- Giant Editorial Title + Repeating Hover Marquee -->
        <div class="work-title-stage w-full py-1">
          <h3 class="work-title-static font-display font-semibold uppercase text-[clamp(1.65rem,4.1vw,4.15rem)] leading-[0.98] tracking-[0.02em] text-[#F5F5F7]">
            ${safeTitle}
          </h3>

          <div class="work-title-marquee" aria-hidden="true">
            <div class="work-title-track font-display font-semibold uppercase text-[clamp(1.65rem,4.1vw,4.15rem)] leading-[0.98] tracking-[0.02em]">
              <div class="flex items-center">${marqueeChunk}${marqueeChunk}</div>
              <div class="flex items-center">${marqueeChunk}${marqueeChunk}</div>
            </div>
          </div>
        </div>

        <!-- Bottom Hook, Role & Action -->
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
          <p class="text-sm md:text-base font-light text-[#F5F5F7]/75 max-w-[56ch]">
            “${safeHook}”
          </p>

          <div class="flex flex-wrap items-center justify-between md:justify-end gap-4 md:gap-8 shrink-0">
            <span class="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.16em] text-[#8E8E98]">
              ${safeRole}
            </span>
            <span class="inline-flex items-center gap-2 font-mono text-[10px] md:text-[11px] uppercase tracking-[0.18em] text-[#F5F5F7] group-hover:text-[#7C3AED] transition-colors duration-200 whitespace-nowrap">
              <span>VER PIEZA</span>
              <span class="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">↗</span>
            </span>
          </div>
        </div>
      `;

      const mobileImg = row.querySelector('.mobile-work-cover');
      const mobileFallback = row.querySelector('.mobile-work-fallback');
      if (mobileImg && mobileFallback) {
        mobileImg.addEventListener('error', () => {
          mobileImg.classList.add('hidden');
          mobileFallback.classList.remove('hidden');
          mobileFallback.classList.add('flex');
        });
      }

      row.addEventListener('mouseenter', (event) => showFloatingPreview(work, event));
      row.addEventListener('mousemove', (event) => {
        if (previewVisible) updatePreviewCoords(event, false);
      });
      row.addEventListener('mouseleave', hideFloatingPreview);

      row.addEventListener('click', () => {
        if (work.type === 'PHOTO') {
          openPhotoLightbox(work);
        } else {
          openDirectorModal(work);
        }
      });

      indexEl.appendChild(row);
    });

    requestAnimationFrame(() => refreshParallaxLayers());
  };

  /**
   * Keeps section heading coherent with selected editorial archive lens.
   * @param {string} filter
   */
  const syncArchiveHeading = (filter) => {
    if (!sectionEyebrowEl || !sectionTitleEl) return;
    const videoFilters = ['VIDEO', 'CAMPAÑAS', 'DIRECCIÓN & VIDEO', 'ARTE & CAMPAÑAS'];
    const photoFilters = ['FOTOGRAFÍA', 'PRODUCTO', 'RETRATO'];

    let eyebrowText = '[01] ARCHIVO AUDIOVISUAL · [02] ARCHIVO FOTOGRÁFICO';
    let titleText = 'DIRECCIÓN, CAMPAÑAS & STILL FRAMES';

    if (videoFilters.includes(filter)) {
      eyebrowText = '[01] ARCHIVO AUDIOVISUAL';
      titleText = 'DIRECCIÓN, CAMPAÑAS & REELS';
    } else if (photoFilters.includes(filter)) {
      eyebrowText = '[02] ARCHIVO FOTOGRÁFICO';
      titleText = 'STILL FRAMES & EDITORIAL';
    }

    sectionEyebrowEl.textContent = eyebrowText;
    const innerSpan = sectionTitleEl.querySelector('.line-reveal-wrap > span');
    if (innerSpan) {
      innerSpan.textContent = titleText;
    } else {
      sectionTitleEl.textContent = titleText;
    }
  };

  // =========================================================================
  // Filter Activation & Navbar Quick-Filters
  // =========================================================================
  const setActiveFilter = (/** @type {string} */ nextFilter, /** @type {boolean} */ animate) => {
    activeFilter = nextFilter || 'TODO';
    filterButtons.forEach((btn) => {
      const isActive = (btn.getAttribute('data-work-filter') || '') === activeFilter;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.classList.toggle('border-white/30', isActive);
      btn.classList.toggle('bg-white/[0.07]', isActive);
      btn.classList.toggle('text-[#F5F5F7]', isActive);
      btn.classList.toggle('border-white/[0.08]', !isActive);
      btn.classList.toggle('text-[#8E8E98]', !isActive);
    });
    syncArchiveHeading(activeFilter);
    hideFloatingPreview();
    renderWorksIndex(animate);
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.getAttribute('data-work-filter') || 'TODO';
      setActiveFilter(selected, true);
    });
  });

  quickFilterLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const quickFilter = link.getAttribute('data-quick-filter') || 'TODO';
      setActiveFilter(quickFilter, true);
    });
  });

  renderWorksIndex(false);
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
      btn.textContent = 'COPIADO ✓';
      btn.classList.add('border-[#5B21B6]');

      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('border-[#5B21B6]');
      }, 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroAmbientVideo();
  initSubtleParallax();
  initScrollProgressAndSpy();
  initMobileMenu();
  initScrollReveals();
  initReactiveMarquee();
  initWorksExperience();
  initProfileFallback();
  initCopyEmail();
});
