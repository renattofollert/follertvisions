// @ts-check
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initEditorialTransitions } from './transitions.js';

gsap.registerPlugin(ScrollTrigger);

/** @type {Lenis | null} */
let lenis = null;
let initialized = false;
let prefersReducedMotion = false;

/** @type {((scrollPos: number) => void) | null} */
let externalHeaderUpdater = null;

/** @type {((e: MouseEvent, work: any) => void) | null} */
let floatingShowHandler = null;
/** @type {((e: MouseEvent) => void) | null} */
let floatingMoveHandler = null;
/** @type {(() => void) | null} */
let floatingHideHandler = null;

/** @type {IntersectionObserver | null} */
let revealObserver = null;

/** @type {IntersectionObserver | null} */
let sectionObserver = null;

/** @type {IntersectionObserver | null} */
let mediaFallbackObserver = null;

/** @type {ResizeObserver | null} */
let stickyResizeObserver = null;

let scrollLockDepth = 0;
let savedScrollY = 0;

/**
 * Pause Lenis smooth scrolling cleanly (e.g. when a native modal <dialog> or 3D project view opens).
 */
export function stopLenis() {
  if (lenis) {
    lenis.stop();
  }
}

/**
 * Resume Lenis smooth scrolling cleanly after modal closes.
 */
export function startLenis() {
  if (lenis && !prefersReducedMotion) {
    lenis.start();
  }
}

/**
 * Lock background page scroll without losing or jumping window.scrollY.
 * Nested locks are ref-counted so switching between dialogs never unlocks prematurely.
 */
export function lockPageScroll() {
  scrollLockDepth += 1;
  if (scrollLockDepth === 1) {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    stopLenis();
    document.documentElement.classList.add('fv-scroll-locked');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
}

/**
 * Release background page scroll lock and restore exact prior scrollY.
 */
export function unlockPageScroll() {
  if (scrollLockDepth <= 0) return;
  scrollLockDepth -= 1;
  if (scrollLockDepth === 0) {
    document.documentElement.classList.remove('fv-scroll-locked');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (lenis) {
      lenis.scrollTo(savedScrollY, { immediate: true, force: true });
      startLenis();
    } else {
      window.scrollTo(0, savedScrollY);
    }
    requestAnimationFrame(() => {
      ScrollTrigger.update();
    });
  }
}

/**
 * Compute natural document flow offsetTop for a section even when position: sticky is active.
 * @param {HTMLElement} targetEl
 * @returns {number}
 */
function computeNaturalFlowTop(targetEl) {
  const main = document.querySelector('main');
  if (!main || !main.contains(targetEl)) {
    return targetEl.getBoundingClientRect().top + window.scrollY;
  }
  const sheet = targetEl.closest('.fv-curtain-sheet') || targetEl;
  if (sheet instanceof HTMLElement && sheet.parentElement === main) {
    let offset = main.offsetTop;
    let prev = sheet.previousElementSibling;
    while (prev) {
      if (prev instanceof HTMLElement) {
        offset += prev.offsetHeight;
      }
      prev = prev.previousElementSibling;
    }
    if (sheet !== targetEl) {
      const sheetRect = sheet.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      offset += Math.max(0, targetRect.top - sheetRect.top);
    }
    return offset;
  }
  return targetEl.getBoundingClientRect().top + window.scrollY;
}

/**
 * Scroll smoothly to a target element or Y coordinate using Lenis (or native fallback).
 * Correctly resolves sticky curtain sections from both above and below.
 * @param {string | HTMLElement | number} target
 */
export function scrollToTarget(target) {
  let destination = target;
  if (typeof target === 'string') {
    const el = /** @type {HTMLElement | null} */ (document.querySelector(target));
    if (!el) return;
    destination = computeNaturalFlowTop(el);
  } else if (target instanceof HTMLElement) {
    destination = computeNaturalFlowTop(target);
  }

  if (prefersReducedMotion || !lenis) {
    if (typeof destination === 'number') {
      window.scrollTo({ top: destination, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    return;
  }
  lenis.scrollTo(destination, { duration: 1.05 });
}

export function refreshScrollTriggers() {
  syncStickyCurtainOffsets();
  observeReveals(document);
  observeSections();
  initMediaClipChoreography();
  ScrollTrigger.refresh();
}

/* ============================================================================
   1. STICKY CURTAIN STACKING OFFSET SYNC (ALLOWS TALL SECTIONS TO SCROLL FULL)
   ============================================================================ */

export function syncStickyCurtainOffsets() {
  const sheets = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('.fv-curtain-sheet'))
  );
  if (!sheets.length) return;

  const winH = window.innerHeight || document.documentElement.clientHeight || 800;
  const isDesktop = window.innerWidth >= 768;

  sheets.forEach((sec) => {
    if (!isDesktop) {
      sec.style.removeProperty('--sticky-top');
      return;
    }
    const h = sec.offsetHeight;
    // If section is taller than viewport, lock at (winH - h) so full content is read before next curtain slides over it
    const stickyTop = h > winH ? Math.round(winH - h) : 0;
    sec.style.setProperty('--sticky-top', `${stickyTop}px`);
  });
}

function initStickyCurtains() {
  syncStickyCurtainOffsets();
  const sheets = Array.from(document.querySelectorAll('.fv-curtain-sheet'));
  if (!sheets.length) return;

  if (typeof ResizeObserver === 'function' && !stickyResizeObserver) {
    let rafId = 0;
    stickyResizeObserver = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        syncStickyCurtainOffsets();
        ScrollTrigger.refresh();
      });
    });
    sheets.forEach((sec) => stickyResizeObserver?.observe(sec));
  }

  window.addEventListener(
    'resize',
    () => {
      syncStickyCurtainOffsets();
    },
    { passive: true }
  );
}

/* ============================================================================
   2. LINE SPLIT & PURE MASK REVEAL CHOREOGRAPHY (NO FADE SLOP)
   ============================================================================ */

/**
 * Split element text into clipped horizontal line wrappers (`translateY(110% -> 0%)`).
 * @param {HTMLElement} el
 * @param {boolean} [forceReset]
 */
export function prepareDynamicSplitLines(el, forceReset = false) {
  if (!el) return;
  if (forceReset) {
    delete el.dataset.linesPrepared;
    el.classList.remove('is-revealed');
  }
  if (el.dataset.linesPrepared === '1') return;
  el.dataset.linesPrepared = '1';

  /** @type {{ html: string; isBreak: boolean }[]} */
  const tokens = [];
  const walk = (/** @type {Node} */ node, /** @type {string} */ inheritClass) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const words = (node.textContent || '').split(/(\s+)/);
      words.forEach((part) => {
        if (!part || /^\s+$/.test(part)) return;
        const safe = part
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        const clsAttr = inheritClass ? ` class="${inheritClass}"` : '';
        tokens.push({ html: `<span style="display:inline-block"${clsAttr}>${safe}</span>`, isBreak: false });
      });
      return;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = /** @type {HTMLElement} */ (node);
      if (elem.tagName === 'BR') {
        tokens.push({ html: '<br data-line-break="true">', isBreak: true });
        return;
      }
      const nextClass = [inheritClass, elem.getAttribute('class') || ''].filter(Boolean).join(' ');
      Array.from(elem.childNodes).forEach((child) => walk(child, nextClass));
    }
  };

  Array.from(el.childNodes).forEach((child) => walk(child, ''));

  el.innerHTML = tokens
    .map((t, i) => (t.isBreak ? t.html : (i > 0 && !tokens[i - 1].isBreak ? ' ' : '') + t.html))
    .join('');

  const wordEls = /** @type {HTMLElement[]} */ (Array.from(el.children).filter((c) => c.tagName !== 'BR'));
  if (!wordEls.length) return;

  const fontSize = parseFloat(window.getComputedStyle(el).fontSize || '28');
  const tolerance = Math.max(4, fontSize * 0.34);

  /** @type {HTMLElement[][]} */
  const lines = [];
  /** @type {HTMLElement[]} */
  let currentLine = [];
  let currentTop = wordEls[0].getBoundingClientRect().top;

  wordEls.forEach((word) => {
    const prev = word.previousElementSibling;
    const forcedBreak = Boolean(prev && prev.getAttribute('data-line-break') === 'true');
    const top = word.getBoundingClientRect().top;

    if (forcedBreak || (currentLine.length && Math.abs(top - currentTop) > tolerance)) {
      lines.push(currentLine);
      currentLine = [word];
      currentTop = top;
    } else {
      currentLine.push(word);
    }
  });
  if (currentLine.length) lines.push(currentLine);

  const frag = document.createDocumentFragment();
  lines.forEach((words, idx) => {
    const clip = document.createElement('span');
    clip.className = 'reveal-line-clip';

    const inner = document.createElement('span');
    inner.className = 'reveal-line-inner';
    inner.style.transitionDelay = `${idx * 70}ms`;

    words.forEach((w, wIdx) => {
      if (wIdx > 0) inner.appendChild(document.createTextNode(' '));
      inner.appendChild(w);
    });

    clip.appendChild(inner);
    frag.appendChild(clip);
  });

  el.innerHTML = '';
  el.appendChild(frag);
}

/** @param {ParentNode} root */
function observeReveals(root = document) {
  const lineTargets = /** @type {HTMLElement[]} */ (
    Array.from(root.querySelectorAll('[data-reveal-lines], [data-split-lines]'))
  );
  lineTargets.forEach((el) => prepareDynamicSplitLines(el));

  const targets = /** @type {HTMLElement[]} */ (
    Array.from(
      root.querySelectorAll(
        '[data-reveal], [data-reveal-lines], [data-split-lines], .reveal-item, .perfil-stagger-item, .work-row, .mosaic-card'
      )
    )
  );
  if (!targets.length) return;

  if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
    );
  }

  targets.forEach((el) => {
    if (el.classList.contains('is-revealed')) return;
    if (el.closest('dialog[open]')) {
      el.classList.add('is-revealed');
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94 && rect.bottom >= 0) {
      el.classList.add('is-revealed');
    } else {
      revealObserver?.observe(el);
    }
  });
}

function observeSections() {
  const sections = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('.section-border-sweep'))
  );
  if (!sections.length) return;

  if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
    sections.forEach((sec) => sec.classList.add('is-section-entered'));
    return;
  }

  if (!sectionObserver) {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-section-entered');
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
    );
  }

  sections.forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96) {
      sec.classList.add('is-section-entered');
    } else {
      sectionObserver?.observe(sec);
    }
  });
}

/* ============================================================================
   3. CLIP-PATH MEDIA OPENING (GSAP SCROLLTRIGGER + INTERSECTION FALLBACK)
   ============================================================================ */

function initMediaClipChoreography() {
  const mediaFrames = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('.media-clip-reveal'))
  );
  if (!mediaFrames.length) return;

  if (prefersReducedMotion) {
    mediaFrames.forEach((frame) => {
      frame.classList.add('is-revealed');
      frame.style.clipPath = 'inset(0% 0% 0% 0%)';
    });
    return;
  }

  if (!mediaFallbackObserver && typeof IntersectionObserver === 'function') {
    mediaFallbackObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = /** @type {HTMLElement} */ (entry.target);
          el.classList.add('is-revealed');
          el.style.clipPath = 'inset(0% 0% 0% 0%)';
          obs.unobserve(el);
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );
  }

  mediaFrames.forEach((frame) => {
    if (frame.dataset.clipBound === '1') return;
    frame.dataset.clipBound = '1';

    if (frame.closest('dialog')) {
      frame.classList.add('is-revealed');
      frame.style.clipPath = 'inset(0% 0% 0% 0%)';
      return;
    }

    const rect = frame.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.9 && rect.bottom >= 0) {
      frame.classList.add('is-revealed');
      frame.style.clipPath = 'inset(0% 0% 0% 0%)';
      return;
    }

    // Use GSAP ScrollTrigger scrub for tactile viewport-driven opening without opacity fades
    try {
      gsap.fromTo(
        frame,
        { clipPath: 'inset(15% 15% 15% 15%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'none',
          scrollTrigger: {
            trigger: frame,
            start: 'top 92%',
            end: 'top 46%',
            scrub: 0.35,
            once: true,
            onEnter: () => frame.classList.add('is-revealed'),
            onLeave: () => frame.classList.add('is-revealed'),
          },
        }
      );
    } catch {
      mediaFallbackObserver?.observe(frame);
    }
  });
}

function initHeroReveal() {
  const hero = document.querySelector('.hero-section');
  if (!hero) return;
  if (prefersReducedMotion) {
    hero.classList.add('is-revealed');
    return;
  }
  requestAnimationFrame(() => {
    hero.classList.add('is-revealed');
  });
}

/* ============================================================================
   4. HEADER CONTRAST & POLARITY TRACKING OVER STICKY CURTAINS
   ============================================================================ */

function initHeaderAndSectionTransitions() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const progressBar = document.getElementById('scroll-progress');
  const themedSections = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-header-theme]'))
  );
  const navLinks = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.nav-spy-link')));

  let lastY = window.scrollY;
  let isHidden = false;

  const detectThemeAtTopProbe = () => {
    const isDay = document.documentElement.classList.contains('theme-day');
    const probeY = 40;
    // Reverse order so the highest-stacked sticky curtain covering probeY wins!
    for (let i = themedSections.length - 1; i >= 0; i -= 1) {
      const sec = themedSections[i];
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        if (isDay) {
          // On day mode only the top Hero remains dark; lower sheets become editorial paper
          return sec.classList.contains('hero-section') ? 'dark' : 'light';
        }
        return sec.getAttribute('data-header-theme') || 'dark';
      }
    }
    return isDay ? 'light' : 'dark';
  };

  const updateHeaderState = (/** @type {number} */ scrollY) => {
    if (!header) return;
    const isMenuOpen = Boolean(toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true');
    const scrolled = Boolean(isMenuOpen || scrollY > 40);
    header.classList.toggle('is-scrolled', scrolled);
    header.classList.toggle('is-hero-over', !scrolled);

    const activeTheme = detectThemeAtTopProbe();
    const isLightHeader = scrolled && !isMenuOpen && activeTheme === 'light';
    const isDarkHeader = scrolled && !isMenuOpen && activeTheme !== 'light';
    header.classList.toggle('header-theme-light', isLightHeader);
    header.classList.toggle('header-theme-dark', isDarkHeader);

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    const probeMid = window.innerHeight * 0.42;
    let activeTarget = '';
    const spyIds = ['contacto', 'perfil', 'audiovisual', 'seleccion'];
    for (const id of spyIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= probeMid && rect.bottom > probeMid) {
        activeTarget = id;
        break;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', Boolean(activeTarget && link.getAttribute('data-nav-target') === activeTarget));
    });

    if (isMenuOpen || scrollY <= 90) {
      if (isHidden) {
        header.classList.remove('nav-hidden');
        isHidden = false;
      }
      lastY = scrollY;
      return;
    }

    const diff = scrollY - lastY;
    if (diff > 14 && !isHidden && scrollY > 140) {
      header.classList.add('nav-hidden');
      isHidden = true;
    } else if (diff < -8 && isHidden) {
      header.classList.remove('nav-hidden');
      isHidden = false;
    }
    lastY = scrollY;
  };

  externalHeaderUpdater = updateHeaderState;
  window.addEventListener(
    'scroll',
    () => {
      if (!lenis) updateHeaderState(window.scrollY);
    },
    { passive: true }
  );
  window.addEventListener('fv:themechange', () => {
    updateHeaderState(window.scrollY);
  });
  updateHeaderState(window.scrollY);
}

/* ============================================================================
   5. FLOATING WORK PREVIEW (SUBTLE DESKTOP INDEX HOVER)
   ============================================================================ */

function initFloatingPreviewController() {
  const floatingPreview = document.getElementById('floating-work-preview');
  const floatingFrame = document.getElementById('floating-preview-frame');
  const floatingImg = /** @type {HTMLImageElement | null} */ (document.getElementById('floating-preview-img'));
  const floatingVideo = /** @type {HTMLVideoElement | null} */ (document.getElementById('floating-preview-video'));
  const floatingMeta = document.getElementById('floating-preview-meta');
  const floatingType = document.getElementById('floating-preview-type');

  if (!floatingPreview || !floatingFrame || !floatingImg) return;

  const isDesktopPointer = () =>
    !prefersReducedMotion &&
    window.innerWidth >= 1024 &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let cachedW = 300;
  let cachedH = 190;
  let cachedWinW = window.innerWidth;
  let cachedWinH = window.innerHeight;
  let isActive = false;

  const measureBox = () => {
    cachedWinW = window.innerWidth;
    cachedWinH = window.innerHeight;
    cachedW = floatingPreview.offsetWidth || 300;
    cachedH = floatingPreview.offsetHeight || 190;
  };
  window.addEventListener('resize', measureBox, { passive: true });

  const xTo = gsap.quickTo(floatingPreview, 'x', { duration: 0.36, ease: 'power3.out' });
  const yTo = gsap.quickTo(floatingPreview, 'y', { duration: 0.36, ease: 'power3.out' });

  const computeCoords = (/** @type {MouseEvent} */ event) => {
    const minRightSideX = Math.round(cachedWinW * 0.6);
    const tx = Math.min(cachedWinW - cachedW - 28, Math.max(minRightSideX, event.clientX + 28));
    const ty = Math.max(92, Math.min(cachedWinH - cachedH - 24, event.clientY - cachedH * 0.45));
    return { tx, ty };
  };

  floatingShowHandler = (/** @type {MouseEvent} */ event, /** @type {any} */ work) => {
    if (!isDesktopPointer()) return;

    floatingFrame.className =
      work.orientation === '9:16'
        ? 'relative aspect-[9/14] max-h-[280px] w-full overflow-hidden bg-[#080808]'
        : 'relative aspect-video w-full overflow-hidden bg-[#080808]';

    floatingImg.src = work.optimizedCover || work.cover;
    floatingImg.alt = work.displayTitle || work.title;
    if (floatingMeta) floatingMeta.textContent = `${work.client} · ${work.year}`;
    if (floatingType) floatingType.textContent = work.typeLabel || '';

    if (floatingVideo) {
      if (work.isDirectVideo && work.embedUrl) {
        floatingVideo.src = work.embedUrl;
        floatingVideo.classList.remove('hidden');
        floatingVideo.play().catch(() => floatingVideo.classList.add('hidden'));
      } else {
        floatingVideo.pause();
        floatingVideo.removeAttribute('src');
        floatingVideo.classList.add('hidden');
      }
    }

    measureBox();
    const { tx, ty } = computeCoords(event);
    if (!isActive) {
      gsap.set(floatingPreview, { x: tx, y: ty });
    } else {
      xTo(tx);
      yTo(ty);
    }
    isActive = true;
    floatingPreview.style.opacity = '1';
    floatingPreview.classList.add('is-active');
  };

  floatingMoveHandler = (/** @type {MouseEvent} */ event) => {
    if (!isActive || !isDesktopPointer()) return;
    const { tx, ty } = computeCoords(event);
    xTo(tx);
    yTo(ty);
  };

  floatingHideHandler = () => {
    if (!isActive) return;
    isActive = false;
    floatingPreview.style.opacity = '0';
    floatingPreview.classList.remove('is-active');
    if (floatingVideo) {
      floatingVideo.pause();
      floatingVideo.removeAttribute('src');
      floatingVideo.classList.add('hidden');
    }
  };
}

/**
 * @param {'show' | 'move' | 'hide'} action
 * @param {MouseEvent | null} [event]
 * @param {any} [workPayload]
 */
export function triggerFloatingPreview(action, event = null, workPayload = null) {
  if (action === 'show' && event && workPayload) floatingShowHandler?.(event, workPayload);
  else if (action === 'move' && event) floatingMoveHandler?.(event);
  else if (action === 'hide') floatingHideHandler?.();
}

/** @param {HTMLElement} container */
export function bindDynamicWorkRows(container) {
  if (!container) return;
  observeReveals(container);
  initMediaClipChoreography();
}

/** @param {HTMLElement} container */
export function bindDynamicMosaicCards(container) {
  if (!container) return;
  observeReveals(container);
  initMediaClipChoreography();
}

/* ============================================================================
   6. CUSTOM HOME EDITORIAL LOADER (#fv-home-loader)
   ============================================================================ */

export function initHomeLoader() {
  const loader = document.getElementById('fv-home-loader');
  if (!loader) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LOADER_KEY = 'fv_loader_home';
  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(LOADER_KEY) === '1';
  } catch {
    alreadySeen = false;
  }

  if (reduced || alreadySeen || document.documentElement.classList.contains('fv-loader-skip')) {
    loader.setAttribute('hidden', '');
    loader.style.display = 'none';
    return;
  }

  const counterEl = document.getElementById('fv-home-loader-pct');
  const barEl = document.getElementById('fv-home-loader-bar');
  const startTs = performance.now();
  const MIN_DURATION = 1150;
  const MAX_SAFETY_WAIT = 2000;

  let assetsReady = false;
  let dismissed = false;

  const heroPoster = /** @type {HTMLImageElement | null} */ (document.getElementById('hero-backdrop-img'));
  const posterReady = !heroPoster
    ? Promise.resolve()
    : heroPoster.complete
      ? Promise.resolve()
      : new Promise((resolve) => {
          heroPoster.addEventListener('load', resolve, { once: true });
          heroPoster.addEventListener('error', resolve, { once: true });
          window.setTimeout(resolve, 1400);
        });

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  Promise.all([posterReady, fontsReady]).finally(() => {
    assetsReady = true;
  });
  window.setTimeout(() => {
    assetsReady = true;
  }, MAX_SAFETY_WAIT);

  const step = (/** @type {number} */ now) => {
    if (dismissed) return;
    const elapsed = now - startTs;
    const timeRatio = Math.min(1, elapsed / MIN_DURATION);
    const maxPct = assetsReady ? 100 : 88;
    const targetPct = Math.min(maxPct, Math.round(timeRatio * 100));

    if (counterEl) counterEl.textContent = String(targetPct).padStart(2, '0');
    if (barEl) barEl.style.transform = `scaleX(${(targetPct / 100).toFixed(3)})`;

    if (assetsReady && elapsed >= MIN_DURATION) {
      dismissed = true;
      if (counterEl) counterEl.textContent = '100';
      if (barEl) barEl.style.transform = 'scaleX(1)';
      try {
        sessionStorage.setItem(LOADER_KEY, '1');
      } catch {
        // ignore
      }
      requestAnimationFrame(() => {
        loader.classList.add('is-leaving');
        window.setTimeout(() => {
          loader.setAttribute('hidden', '');
          loader.style.display = 'none';
        }, 840);
      });
      return;
    }

    requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

/* ============================================================================
   7. TRANSICIÓN ENTRE PÁGINAS
   ============================================================================ */

export function initPageTransitions() {
  initEditorialTransitions();
}

/* ============================================================================
   MAIN ENTRYPOINT
   ============================================================================ */

export function initMotionSystem() {
  if (initialized) return;
  initialized = true;

  /** @type {any} */ (window).__fvMotionReady = true;
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.documentElement;
  if (prefersReducedMotion) {
    root.classList.remove('js-motion');
  } else {
    root.classList.add('js-motion');
    lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.1,
      syncTouch: false,
      prevent: (node) =>
        Boolean(node instanceof Element && node.closest('dialog, [data-lenis-prevent], .project-space')),
    });

    lenis.on('scroll', (/** @type {{ scroll: number }} */ e) => {
      ScrollTrigger.update();
      externalHeaderUpdater?.(e.scroll ?? window.scrollY);
    });

    gsap.ticker.add((time) => {
      lenis?.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  initHomeLoader();
  initStickyCurtains();
  initHeroReveal();
  initHeaderAndSectionTransitions();
  initFloatingPreviewController();
  initPageTransitions();
  observeSections();
  initMediaClipChoreography();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      syncStickyCurtainOffsets();
      observeReveals(document);
      initMediaClipChoreography();
      ScrollTrigger.refresh();
    });
  } else {
    observeReveals(document);
  }
}
