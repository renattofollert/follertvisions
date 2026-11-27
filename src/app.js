// @ts-check
import { WORKS, VIDEO_WORKS, PHOTO_SERIES, PHOTO_FRAMES, getProjectGallery, getAllPhotos } from './data/works.js';

/**
 * @typedef {import('./data/videos.js').WorkItem} WorkItem
 * @typedef {import('./data/photos.js').PhotoFrame} PhotoFrame
 * @typedef {import('./data/photos.js').PhotoSeries} PhotoSeries
 * @typedef {import('./data/works.js').CatalogPhoto} CatalogPhoto
 */

/**
 * ============================================================================
 * REPRODUCTOR UNIVERSAL INTEGRADO
 * Detecta automáticamente YouTube, Vimeo, Instagram o archivos .mp4/.webm/.mov.
 * ============================================================================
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
    const vimeoId = vimeoMatch[1];
    return {
      platform: 'VIMEO',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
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

/**
 * @param {WorkItem["type"]} type
 * @returns {string}
 */
function formatWorkTypeLabel(type) {
  if (type === 'PHOTO') return 'Fotografía';
  if (type === 'CAMPAIGN') return 'Campaña';
  return 'Video';
}

/**
 * @param {number} indexZeroBased
 * @returns {string}
 */
function formatContactSheetFrameCode(indexZeroBased) {
  const num = String(indexZeroBased + 1).padStart(2, '0');
  return `FRAME ${num}A`;
}

/**
 * @param {WorkItem} work
 * @param {string} filter
 * @returns {boolean}
 */
function matchesVideoFilter(work, filter) {
  if (!filter || filter === 'TODO') return true;
  if (work.platform === filter) return true;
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

/**
 * Wires the Hero ambient video directly to the lead real project reel when a
 * direct MP4/WebM file is present, gracefully falling back to the high-res
 * project poster image on error, mobile data-saver, or external embed URLs.
 */
function initHeroAmbientReelVideo() {
  const videoEl = /** @type {HTMLVideoElement | null} */ (document.getElementById('hero-ambient-video'));
  const fallbackImg = /** @type {HTMLImageElement | null} */ (document.getElementById('hero-backdrop-img'));
  if (!videoEl) return;

  const leadReel = WORKS.find((item) => item.isReel) || VIDEO_WORKS[0];
  if (!leadReel) return;

  if (fallbackImg && leadReel.cover) {
    fallbackImg.src = leadReel.cover;
  }
  if (leadReel.cover) {
    videoEl.poster = leadReel.cover;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const resolved = resolveVideoSource(leadReel.videoUrl);
  if (prefersReducedMotion || !resolved.isDirectVideo || !resolved.embedUrl) {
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
  videoEl.src = resolved.embedUrl;

  videoEl.addEventListener('error', showFallback, { once: true });
  videoEl.addEventListener(
    'canplay',
    () => {
      videoEl.classList.remove('hidden');
      videoEl.play().catch(showFallback);
    },
    { once: true }
  );
}

function initReactiveMarquee() {
  const ribbonSections = Array.from(document.querySelectorAll('.outline-marquee-section'));
  const tracks = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.marquee-track')));
  if (!tracks.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  let lastScrollY = window.scrollY;
  let targetRate = 1;
  let currentRate = 1;
  let resetTimer = 0;
  let easingRaf = 0;

  const isAnyRibbonVisible = () =>
    !ribbonSections.length ||
    ribbonSections.some((sec) => sec.getAttribute('data-in-viewport') !== 'false');

  const applyRate = (/** @type {number} */ rate) => {
    tracks.forEach((track) => {
      if (typeof track.getAnimations === 'function') {
        track.getAnimations().forEach((anim) => {
          if (anim.playbackRate !== rate) {
            anim.playbackRate = rate;
          }
        });
      }
    });
  };

  const stepRate = () => {
    currentRate += (targetRate - currentRate) * 0.16;
    if (Math.abs(targetRate - currentRate) < 0.01) {
      currentRate = targetRate;
      applyRate(currentRate);
      easingRaf = 0;
      return;
    }
    applyRate(currentRate);
    easingRaf = requestAnimationFrame(stepRate);
  };

  window.addEventListener(
    'scroll',
    () => {
      const nextScrollY = window.scrollY;
      const deltaY = Math.abs(nextScrollY - lastScrollY);
      lastScrollY = nextScrollY;

      if (document.hidden || !isAnyRibbonVisible()) return;

      // Subtle boost proportional to scroll speed (clamped 1.15x - 2.2x)
      targetRate = Math.min(2.2, Math.max(1.15, 1 + deltaY * 0.016));
      if (!easingRaf) {
        easingRaf = requestAnimationFrame(stepRate);
      }

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        targetRate = 1;
        if (!easingRaf) {
          easingRaf = requestAnimationFrame(stepRate);
        }
      }, 300);
    },
    { passive: true }
  );
}

function initAnimationVisibilityControl() {
  const animatedContainers = Array.from(
    document.querySelectorAll('.hero-section, .outline-marquee-section, .dark-film-grain, .orange-purple-gradient')
  );
  if (!animatedContainers.length) return;

  const updateTabPause = () => {
    const hidden = document.hidden;
    animatedContainers.forEach((el) => {
      if (hidden) {
        el.classList.add('is-animation-paused');
      } else if (el.getAttribute('data-in-viewport') !== 'false') {
        el.classList.remove('is-animation-paused');
      }
    });
  };

  document.addEventListener('visibilitychange', updateTabPause);

  if (typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const target = entry.target;
          target.setAttribute('data-in-viewport', String(entry.isIntersecting));
          if (!entry.isIntersecting || document.hidden) {
            target.classList.add('is-animation-paused');
          } else {
            target.classList.remove('is-animation-paused');
          }
        });
      },
      { threshold: 0.01 }
    );

    animatedContainers.forEach((el) => observer.observe(el));
  }
}

function initHeroParallax() {
  const heroWord = document.getElementById('hero-outline-word');
  const sectionWords = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-outline-parallax]'))
  );
  if (!heroWord && !sectionWords.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const resetAll = () => {
    if (heroWord) heroWord.style.setProperty('--hero-word-tx', '0px');
    sectionWords.forEach((el) => el.style.setProperty('--outline-tx', '0px'));
  };

  if (prefersReduced || window.innerWidth < 768) {
    resetAll();
    return;
  }

  let ticking = false;
  const applyParallax = () => {
    ticking = false;
    if (window.innerWidth < 768) {
      resetAll();
      return;
    }

    const scrollY = window.scrollY;
    const vh = window.innerHeight;

    if (heroWord && scrollY <= vh * 1.4) {
      const offsetX = Math.min(180, scrollY * 0.16);
      heroWord.style.setProperty('--hero-word-tx', `-${offsetX.toFixed(1)}px`);
    }

    sectionWords.forEach((el) => {
      const speed = parseFloat(el.getAttribute('data-outline-parallax') || '0.12');
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) return;
      const centerDelta = rect.top + rect.height * 0.5 - vh * 0.5;
      const tx = Math.max(-160, Math.min(160, centerDelta * speed));
      el.style.setProperty('--outline-tx', `${tx.toFixed(1)}px`);
    });
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(applyParallax);
      }
    },
    { passive: true }
  );
  applyParallax();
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

/**
 * Auto-hides navbar on scroll down, reveals on scroll up,
 * and toggles transparent -> blurred dark surface after hero scroll.
 */
function initNavbarScrollHide() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  if (!header) return;

  const themedSections = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-header-theme]'))
  );

  let lastScrollY = window.scrollY;
  let isHidden = false;
  let ticking = false;

  const updateAdaptiveTheme = (/** @type {boolean} */ isMobileMenuOpen, /** @type {number} */ currentScrollY) => {
    if (isMobileMenuOpen || currentScrollY <= 40 || !themedSections.length) {
      header.classList.remove('header-theme-light', 'header-theme-orange');
      return;
    }

    const probeY = 36;
    let activeTheme = 'dark';
    for (const sec of themedSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        activeTheme = sec.getAttribute('data-header-theme') || 'dark';
        break;
      }
    }

    header.classList.toggle('header-theme-light', activeTheme === 'light');
    header.classList.toggle('header-theme-orange', activeTheme === 'orange');
  };

  const updateScrollAppearance = () => {
    ticking = false;
    const currentScrollY = window.scrollY;
    const isMobileMenuOpen = Boolean(toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true');

    header.classList.toggle('is-scrolled', Boolean(isMobileMenuOpen || currentScrollY > 40));
    updateAdaptiveTheme(isMobileMenuOpen, currentScrollY);

    // Keep navbar visible if mobile drawer is open or near top of the page
    if (isMobileMenuOpen || currentScrollY <= 80) {
      if (isHidden) {
        header.classList.remove('nav-hidden');
        isHidden = false;
      }
      lastScrollY = currentScrollY;
      return;
    }

    const diff = currentScrollY - lastScrollY;

    // Scrolling down: hide header
    if (diff > 12 && !isHidden && currentScrollY > 120) {
      header.classList.add('nav-hidden');
      isHidden = true;
    }
    // Scrolling up: reveal header
    else if (diff < -8 && isHidden) {
      header.classList.remove('nav-hidden');
      isHidden = false;
    }

    lastScrollY = currentScrollY;
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      requestAnimationFrame(updateScrollAppearance);
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollAppearance);
      }
    },
    { passive: true }
  );
  updateScrollAppearance();
}

function initScrollProgressAndSpy() {
  const progressBar = document.getElementById('scroll-progress');
  const navLinks = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.nav-spy-link'));
  const sectionIds = ['audiovisual', 'perfil', 'contacto'];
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

    if (window.scrollY < 180) {
      navLinks.forEach((link) => {
        link.classList.remove('is-active');
      });
    }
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
          if (window.scrollY < 180) return;
          const activeId = entry.target.id;
          navLinks.forEach((link) => {
            const matches = link.getAttribute('data-nav-target') === activeId;
            link.classList.toggle('is-active', matches);
          });
        });
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: 0 }
    );

    sections.forEach((section) => spyObserver.observe(section));
  }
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
  document.querySelectorAll('a[href^="/#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href') || '';
      const hash = href.replace(/^\/#/, '');
      const targetEl = document.getElementById(hash);
      const isLanding =
        window.location.pathname === '/' ||
        window.location.pathname.endsWith('index.html') ||
        window.location.pathname === '';

      if (targetEl && isLanding) {
        event.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth' });
        history.pushState(null, '', `/#${hash}`);
      }
    });
  });
}

/** @type {IntersectionObserver | null} */
let sharedRevealObserver = null;
/** @type {IntersectionObserver | null} */
let sharedMosaicRevealObserver = null;
/** @type {IntersectionObserver | null} */
let sharedMosaicImageObserver = null;

/**
 * Eagerly assigns src from data-src and marks the mosaic image loaded.
 * @param {HTMLImageElement} img
 */
function loadDeferredMosaicImage(img) {
  const dataSrc = img.getAttribute('data-src');
  if (!dataSrc) return;

  const markLoaded = () => {
    img.classList.add('is-loaded');
  };

  img.addEventListener('load', markLoaded, { once: true });
  img.addEventListener('error', markLoaded, { once: true });
  img.loading = 'eager';
  img.src = dataSrc;
  img.removeAttribute('data-src');

  if (img.complete) {
    markLoaded();
  }
}

/**
 * Aggressive observer so photography mosaic images start loading as soon as they
 * approach/enter the bottom viewport (threshold: 0.1 + 300px bottom margin).
 * @param {ParentNode} [root=document]
 */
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
      { threshold: 0.1, rootMargin: '0px 0px 300px 0px' }
    );
  }

  images.forEach((img) => sharedMosaicImageObserver?.observe(img));
}

/**
 * Observes both static and dynamically rendered reveal elements.
 * @param {ParentNode} [root=document]
 */
function observeScrollReveals(root = document) {
  const revealItems = Array.from(root.querySelectorAll('.reveal-item, .footer-reveal, .perfil-stagger-group'));
  const inviewItems = Array.from(
    root.querySelectorAll('.section-border-sweep, .line-reveal-group, .media-clip-reveal')
  );

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof IntersectionObserver !== 'function') {
    revealItems.forEach((el) => el.classList.add('is-visible'));
    inviewItems.forEach((el) => el.classList.add('is-inview'));
    return;
  }

  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          if (
            target.classList.contains('reveal-item') ||
            target.classList.contains('footer-reveal') ||
            target.classList.contains('perfil-stagger-group')
          ) {
            target.classList.add('is-visible');
          }
          if (
            target.classList.contains('section-border-sweep') ||
            target.classList.contains('line-reveal-group') ||
            target.classList.contains('media-clip-reveal')
          ) {
            target.classList.add('is-inview');
          }
          sharedRevealObserver?.unobserve(target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );
  }

  if (!sharedMosaicRevealObserver) {
    sharedMosaicRevealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-inview');
          sharedMosaicRevealObserver?.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px 80px 0px' }
    );
  }

  revealItems.forEach((el) => {
    if (!el.classList.contains('is-visible')) sharedRevealObserver?.observe(el);
  });
  inviewItems.forEach((el) => {
    if (el.classList.contains('is-inview')) return;
    if (el.classList.contains('mosaic-media-frame')) {
      sharedMosaicRevealObserver?.observe(el);
    } else {
      sharedRevealObserver?.observe(el);
    }
  });
}

function initScrollReveals() {
  observeScrollReveals(document);
  observeMosaicImages(document);
}

/**
 * Custom white circle follower (mix-blend-mode: difference) on fine pointers only.
 */
function initCustomCursor() {
  const cursor = document.getElementById('custom-cursor');
  if (!cursor) return;

  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || prefersReduced) {
    cursor.style.display = 'none';
    return;
  }

  let targetX = -100;
  let targetY = -100;
  let currentX = -100;
  let currentY = -100;
  let targetScale = 1;
  let currentScale = 1;
  let rafId = 0;
  let hasMoved = false;

  const interactiveSelector = 'a, button, [role="button"], .work-row, .mosaic-card, .hero-nav-card, input, select';

  const tick = () => {
    currentX += (targetX - currentX) * 0.24;
    currentY += (targetY - currentY) * 0.24;
    currentScale += (targetScale - currentScale) * 0.22;

    cursor.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) scale(${currentScale.toFixed(3)})`;

    if (
      Math.abs(targetX - currentX) > 0.15 ||
      Math.abs(targetY - currentY) > 0.15 ||
      Math.abs(targetScale - currentScale) > 0.01
    ) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const ensureTick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  document.addEventListener(
    'mousemove',
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!hasMoved) {
        hasMoved = true;
        currentX = targetX;
        currentY = targetY;
      }
      cursor.classList.add('is-visible');
      const targetEl = /** @type {Element | null} */ (event.target);
      targetScale = targetEl && targetEl.closest(interactiveSelector) ? 2.8 : 1;
      ensureTick();
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });
}

function initPortfolioApp() {
  const heroGalleryEl = document.getElementById('hero-gallery');
  const indexEl = document.getElementById('works-index');
  const counterEl = document.getElementById('works-counter');
  const videoFilterButtons = document.querySelectorAll('.work-filter-btn');

  // Floating desktop preview (Audiovisual Index)
  const floatingPreview = document.getElementById('floating-work-preview');
  const floatingFrame = document.getElementById('floating-preview-frame');
  const floatingImg = /** @type {HTMLImageElement | null} */ (document.getElementById('floating-preview-img'));
  const floatingVideo = /** @type {HTMLVideoElement | null} */ (document.getElementById('floating-preview-video'));
  const floatingMeta = document.getElementById('floating-preview-meta');
  const floatingType = document.getElementById('floating-preview-type');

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
  // 1. Floating Preview for Audiovisual Index (Desktop pointer-fine only)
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
    currentX += (targetX - currentX) * 0.2;
    currentY += (targetY - currentY) * 0.2;
    floatingPreview.style.setProperty('--preview-x', `${currentX.toFixed(1)}px`);
    floatingPreview.style.setProperty('--preview-y', `${currentY.toFixed(1)}px`);
    previewRafId = requestAnimationFrame(animateFloatingPreview);
  };

  const updatePreviewCoords = (/** @type {MouseEvent} */ event, /** @type {boolean} */ snap) => {
    if (!floatingPreview) return;
    const previewWidth = floatingPreview.offsetWidth || 320;
    const previewHeight = floatingPreview.offsetHeight || 220;
    const minRightSideX = Math.round(window.innerWidth * 0.58);

    targetX = Math.min(window.innerWidth - previewWidth - 24, Math.max(minRightSideX, event.clientX + 32));
    targetY = Math.max(90, Math.min(window.innerHeight - previewHeight - 24, event.clientY - previewHeight * 0.45));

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

    if (work.orientation === '9:16') {
      floatingFrame.className = 'relative aspect-[9/14] max-h-[300px] w-full overflow-hidden bg-[#080808]';
    } else {
      floatingFrame.className = 'relative aspect-video w-full overflow-hidden bg-[#080808]';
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
  // 2. Director Modal (VIDEO & CAMPAIGN)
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
          poster="${escapeHtml(work.cover)}"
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
    hideFloatingPreview();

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

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeDirectorModal);
  if (modalPrevBtn) modalPrevBtn.addEventListener('click', () => renderDirectorModalAt(currentModalIndex - 1));
  if (modalNextBtn) modalNextBtn.addEventListener('click', () => renderDirectorModalAt(currentModalIndex + 1));
  if (modalOpenGalleryBtn) {
    modalOpenGalleryBtn.addEventListener('click', () => {
      const activeWork = filteredVideoWorks[currentModalIndex];
      if (!activeWork) return;
      closeDirectorModal();
      openProjectGalleryModal(activeWork, WORKS);
    });
  }

  if (directorModal) {
    directorModal.addEventListener('click', (event) => {
      if (event.target === directorModal) closeDirectorModal();
    });
    directorModal.addEventListener('close', clearDirectorPlayer);
  }

  // =========================================================================
  // 2B. Independent Project Gallery Modal (<dialog id="project-gallery-modal">)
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
    if (total === 2) {
      return idx === 0 ? 'md:col-span-7' : 'md:col-span-5';
    }
    if (total === 3) {
      return idx === 0 ? 'md:col-span-12' : 'md:col-span-6';
    }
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

    // 1. If project has videoUrl, render embedded universal player as first element
    if (work.videoUrl && work.videoUrl.trim()) {
      const resolved = resolveVideoSource(work.videoUrl);
      const isVertical = work.orientation === '9:16';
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
              poster="${escapeHtml(work.cover)}"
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

    // 2. Build project-scoped PhotoFrame[] for Lightbox navigation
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

    // 3. Render editorial gallery plates with varied proportions
    /** @type {HTMLButtonElement | null} */
    let targetPlateBtn = null;

    galleryItems.forEach((item, idx) => {
      const spanClass = getGalleryGridColClass(idx, galleryItems.length, item.orientation);
      const aspectClass = mapOrientationAspectClass(item.orientation);
      const frameCode = formatContactSheetFrameCode(idx);
      const isTarget = Boolean(targetSrc && item.src === targetSrc);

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
            src="${escapeHtml(item.src)}"
            alt="${escapeHtml(item.alt)}"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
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

      if (isTarget) {
        targetPlateBtn = card;
      }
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
    hideFloatingPreview();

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

  if (galleryModalCloseBtn) galleryModalCloseBtn.addEventListener('click', closeProjectGalleryModal);
  if (galleryModalPrevBtn) {
    galleryModalPrevBtn.addEventListener('click', () => renderProjectGalleryAt(currentGalleryModalIndex - 1));
  }
  if (galleryModalNextBtn) {
    galleryModalNextBtn.addEventListener('click', () => renderProjectGalleryAt(currentGalleryModalIndex + 1));
  }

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

    lightboxImageEl.src = frame.src;
    lightboxImageEl.alt = `${frame.project} — ${frame.caption}`;
  };

  /**
   * @param {PhotoFrame[]} framesScope
   * @param {string} targetFrameId
   */
  const openPhotoLightboxByFrames = (framesScope, targetFrameId) => {
    if (!lightbox || !framesScope.length) return;
    hideFloatingPreview();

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

  if (lightboxPrevBtn) lightboxPrevBtn.addEventListener('click', () => renderLightboxAt(currentLightboxIndex - 1));
  if (lightboxNextBtn) lightboxNextBtn.addEventListener('click', () => renderLightboxAt(currentLightboxIndex + 1));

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
  // 4. Overlapping Asymmetric Hero CSS Grid Collage (6 Pieces, Zero Libraries)
  // =========================================================================
  const getHeroPickedWorks = () => {
    if (!WORKS.length) return [];

    const leadReel =
      WORKS.find((item) => item.isReel) ||
      WORKS.find((item) => item.type === 'VIDEO') ||
      WORKS[0];

    const otherVideos = WORKS.filter((item) => item.id !== leadReel.id && item.type !== 'PHOTO');
    const photoWorks = WORKS.filter((item) => item.id !== leadReel.id && item.type === 'PHOTO');

    /** @type {(WorkItem | undefined)[]} */
    const candidateSlots = [
      leadReel,
      photoWorks[0],
      otherVideos[0],
      photoWorks[1],
      photoWorks[3] || photoWorks[2],
      otherVideos[3] || otherVideos[2] || otherVideos[1],
    ];

    /** @type {WorkItem[]} */
    const picked = [];
    const seenIds = new Set();
    for (const item of candidateSlots) {
      if (item && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        picked.push(item);
      }
    }
    for (const item of WORKS) {
      if (picked.length >= 6) break;
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        picked.push(item);
      }
    }

    return picked.slice(0, 6);
  };

  const renderHeroGallery = () => {
    if (!heroGalleryEl || !WORKS.length) return;
    const picked = getHeroPickedWorks();
    if (!picked.length) return;

    heroGalleryEl.className = 'hero-collage-grid grid md:grid-cols-12';
    heroGalleryEl.innerHTML = '';

    const collageSpecs = [
      { slotClass: 'hero-collage-slot-1', shape: 'rect', rot: '-1.5deg', mobRot: '-0.6deg', depth: '0.028', delay: '0.58s' },
      { slotClass: 'hero-collage-slot-2', shape: 'arch', rot: '2.5deg', mobRot: '0.7deg', depth: '-0.036', delay: '0.66s' },
      { slotClass: 'hero-collage-slot-3', shape: 'rect', rot: '-3deg', mobRot: '-0.7deg', depth: '0.044', delay: '0.74s' },
      { slotClass: 'hero-collage-slot-4', shape: 'circle', rot: '2deg', mobRot: '0deg', depth: '-0.042', delay: '0.82s' },
      { slotClass: 'hero-collage-slot-5', shape: 'arch', rot: '-2.5deg', mobRot: '0.6deg', depth: '0.034', delay: '0.90s' },
      { slotClass: 'hero-collage-slot-6', shape: 'rect', rot: '1.5deg', mobRot: '-0.5deg', depth: '-0.024', delay: '0.98s' },
    ];

    picked.slice(0, 6).forEach((work, index) => {
      const isLead = index === 0;
      const spec = collageSpecs[index] || collageSpecs[0];
      const safeTitle = escapeHtml(work.title);

      const slot = document.createElement('div');
      slot.className = `hero-collage-slot ${spec.slotClass}`;
      slot.style.setProperty('--stagger-delay', spec.delay);

      const shapeClass =
        spec.shape === 'arch'
          ? 'hero-collage-card-arch'
          : spec.shape === 'circle'
            ? 'hero-collage-card-circle'
            : '';

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `hero-collage-card ${shapeClass} group cursor-pointer focus-visible:outline-none`;
      card.setAttribute('aria-label', `Abrir obra ${work.id} ${work.title}`);
      card.dataset.parallaxDepth = spec.depth;
      card.style.setProperty('--card-rot', spec.rot);
      card.style.setProperty('--card-rot-mobile', spec.mobRot);

      const labelPosClass =
        spec.shape === 'circle'
          ? 'bottom-4 left-1/2 -translate-x-1/2 max-w-[82%]'
          : 'bottom-3 left-3 max-w-[calc(100%-1.5rem)]';

      card.innerHTML = `
        <img
          src="${escapeHtml(work.cover)}"
          alt="${safeTitle}"
          loading="eager"
          fetchpriority="${isLead ? 'high' : 'auto'}"
          decoding="async"
          referrerpolicy="no-referrer"
          class="hero-collage-media"
        />
        <div class="warm-media-overlay" aria-hidden="true"></div>
        <div class="absolute inset-0 bg-gradient-to-t from-[#080808]/80 via-transparent to-transparent pointer-events-none"></div>
        <span
          class="absolute ${labelPosClass} inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#080808]/85 nav-surface border border-white/15 group-hover:border-[#FF6A1A]/70 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F4F0] transition-colors pointer-events-none"
        >
          <span class="text-[#FF6A1A] tabular-nums shrink-0">${escapeHtml(work.id)}</span>
          <span class="truncate">${safeTitle}</span>
        </span>
      `;

      const elevateSlot = () => {
        if (!canUseDesktopPreview) return;
        heroGalleryEl.classList.add('hero-collage-has-hover');
        slot.classList.add('is-elevated');
      };

      const resetSlot = () => {
        heroGalleryEl.classList.remove('hero-collage-has-hover');
        slot.classList.remove('is-elevated');
      };

      card.addEventListener('mouseenter', elevateSlot);
      card.addEventListener('mouseleave', resetSlot);
      card.addEventListener('focus', elevateSlot);
      card.addEventListener('blur', resetSlot);

      card.addEventListener('click', () => {
        if (work.type === 'PHOTO') {
          openProjectGalleryModal(work, WORKS);
        } else {
          openDirectorModal(work);
        }
      });

      slot.appendChild(card);
      heroGalleryEl.appendChild(slot);
    });
  };

  // =========================================================================
  // 5. Simplified Audiovisual Works Index (Number, Title, Hook, Client·Year, VER PIEZA ↗)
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
      return;
    }

    filteredVideoWorks.forEach((work) => {
      const safeTitle = escapeHtml(work.title);
      const safeHook = escapeHtml(work.hook);
      const safeClient = escapeHtml(work.client);
      const safeYear = escapeHtml(work.year);
      const safeCategory = escapeHtml(work.platform || formatWorkTypeLabel(work.type));
      const galleryCount = getProjectGallery(work).length;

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
            src="${escapeHtml(work.cover)}"
            alt="${safeTitle}"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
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

      row.addEventListener('mouseenter', (event) => showFloatingPreview(work, event));
      row.addEventListener('mousemove', (event) => {
        if (previewVisible) updatePreviewCoords(event, false);
      });
      row.addEventListener('mouseleave', hideFloatingPreview);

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
    observeScrollReveals(indexEl);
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
      hideFloatingPreview();
      renderVideoWorksIndex(true);
    });
  });

  // =========================================================================
  // 6. Visual-First Overlaid Landing Photography Mosaic (Excludes Hero Covers)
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
      return {
        sizeClass: 'mosaic-card-square',
        shapeClass: 'mosaic-card-circle',
        shape: 'circle',
      };
    }

    if (specialShape === 'arch') {
      const archBase =
        photo.orientation === '1:1' ? 'mosaic-card-square' : 'mosaic-card-tall';
      return {
        sizeClass: archBase,
        shapeClass: 'mosaic-card-arch',
        shape: 'arch',
      };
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
      return {
        sizeClass: 'mosaic-card-square',
        shapeClass: '',
        shape: 'rect',
      };
    }

    return {
      sizeClass: 'mosaic-card-tall',
      shapeClass: '',
      shape: 'rect',
    };
  };

  const renderLandingPhotoMosaic = () => {
    if (!photoGridEl) return;

    const heroCoverSrcs = new Set(
      getHeroPickedWorks()
        .map((work) => (work.cover || '').trim())
        .filter(Boolean)
    );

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

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mosaic-card ${layout.sizeClass} ${layout.shapeClass} group focus-visible:outline-none`;
      card.setAttribute('aria-label', `${photo.title} — ${numCode}`);

      card.innerHTML = `
        <div class="mosaic-media-frame media-clip-reveal">
          <img
            data-src="${escapeHtml(photo.src)}"
            alt="${escapeHtml(photo.alt)}"
            decoding="async"
            referrerpolicy="no-referrer"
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
    observeScrollReveals(photoGridEl);
  };

  // Initial Renders
  renderHeroGallery();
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

document.addEventListener('DOMContentLoaded', () => {
  initHeroAmbientReelVideo();
  initSantiagoLiveClock();
  initReactiveMarquee();
  initAnimationVisibilityControl();
  initNavbarScrollHide();
  initScrollProgressAndSpy();
  initNavbarGalleryDropdown();
  initCrossPageAnchorSmoothScroll();
  initMobileMenu();
  initPortfolioApp();
  initScrollReveals();
  initHeroParallax();
  initCustomCursor();
  initProfileFallback();
  initCopyEmail();
});
