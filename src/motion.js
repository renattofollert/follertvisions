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

/**
 * Scroll smoothly to a target element or Y coordinate using Lenis (or native fallback).
 * @param {string | HTMLElement | number} target
 */
export function scrollToTarget(target) {
  if (prefersReducedMotion || !lenis) {
    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'auto' });
    } else {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      el?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    return;
  }
  lenis.scrollTo(target, { duration: 1.05 });
}

export function refreshScrollTriggers() {
  observeReveals(document);
  observeSections();
  ScrollTrigger.refresh();
}

/* ============================================================================
   1. LINE SPLIT & REVEAL CHOREOGRAPHY (SECTIONS, LINES, CARDS, MEDIA)
   ============================================================================ */

/** @param {HTMLElement} el */
function prepareSplitLines(el) {
  if (el.dataset.linesPrepared === '1') return;
  el.dataset.linesPrepared = '1';

  /** @type {{ html: string; isBreak: boolean; wrapperTag?: string; wrapperClass?: string }[]} */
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
    inner.style.transitionDelay = `${idx * 75}ms`;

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
  lineTargets.forEach((el) => prepareSplitLines(el));

  const targets = /** @type {HTMLElement[]} */ (
    Array.from(
      root.querySelectorAll(
        '[data-reveal], [data-reveal-lines], [data-split-lines], .reveal-item, .perfil-stagger-item, .work-row, .mosaic-card'
      )
    )
  );
  if (!targets.length) return;

  const supportsScrollDriven =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()');

  if (prefersReducedMotion || supportsScrollDriven || typeof IntersectionObserver !== 'function') {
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
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );
  }

  targets.forEach((el) => {
    if (el.classList.contains('is-revealed')) return;
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94) {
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

  const supportsScrollDriven =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()');

  if (prefersReducedMotion || supportsScrollDriven || typeof IntersectionObserver !== 'function') {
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
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
  }

  sections.forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.95) {
      sec.classList.add('is-section-entered');
    } else {
      sectionObserver?.observe(sec);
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
   2. GSAP SCROLLTRIGGER SECTION-TO-SECTION TRANSITIONS
   ============================================================================ */

function initSectionScrollChoreography() {
  if (prefersReducedMotion) return;

  const supportsScrollDriven =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()');

  if (supportsScrollDriven) return;

  const hero = document.querySelector('.hero-section');
  const heroMediaWrap = hero?.querySelector('.absolute.inset-0.z-0');
  const heroCenter = hero?.querySelector('.my-auto');
  const statement = document.getElementById('statement');

  // Smooth cross-dissolve & subtle depth lift from Hero -> Statement
  if (hero && statement && heroMediaWrap) {
    gsap.fromTo(
      heroMediaWrap,
      { scale: 1, opacity: 1 },
      {
        scale: 1.045,
        opacity: 0.45,
        ease: 'none',
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      }
    );

    if (heroCenter) {
      gsap.fromTo(
        heroCenter,
        { y: 0, opacity: 1 },
        {
          y: -36,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom 25%',
            scrub: true,
          },
        }
      );
    }
  }

  // Smooth entry lift on main section content wrappers across transitions
  ['#statement', '#audiovisual', '#fotografia', '#perfil', '#contacto'].forEach((selector) => {
    const section = document.querySelector(selector);
    const contentWrap = section?.querySelector(':scope > div');
    if (!section || !contentWrap) return;

    gsap.fromTo(
      contentWrap,
      { y: 26, opacity: 0.86 },
      {
        y: 0,
        opacity: 1,
        duration: 0.78,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });

  // Modulate marquee drift gently while scrolling past divider
  const marqueeTrack = document.querySelector('.outline-marquee-section .marquee-track');
  if (marqueeTrack) {
    gsap.fromTo(
      marqueeTrack,
      { xPercent: 0 },
      {
        xPercent: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: '.outline-marquee-section',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );
  }
}

/* ============================================================================
   3. HEADER CONTRAST, SCROLL PROGRESS & AMBIENT SECTION CROSSFADE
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
    if (document.documentElement.classList.contains('theme-day')) {
      return 'light';
    }
    const probeY = 40;
    for (const sec of themedSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        return sec.getAttribute('data-header-theme') || 'dark';
      }
    }
    return 'dark';
  };

  const updateHeaderState = (/** @type {number} */ scrollY) => {
    if (!header) return;
    const isMenuOpen = Boolean(toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true');
    const scrolled = Boolean(isMenuOpen || scrollY > 40);
    header.classList.toggle('is-scrolled', scrolled);
    header.classList.toggle('is-hero-over', !scrolled);

    const activeTheme = detectThemeAtTopProbe();
    header.classList.toggle('header-theme-light', scrolled && !isMenuOpen && activeTheme === 'light');

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    const probeMid = window.innerHeight * 0.4;
    let activeTarget = '';
    for (const id of ['seleccion', 'audiovisual', 'perfil', 'contacto']) {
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
  window.addEventListener('scroll', () => {
    if (!lenis) updateHeaderState(window.scrollY);
  }, { passive: true });
  window.addEventListener('fv:themechange', () => {
    updateHeaderState(window.scrollY);
  });
  updateHeaderState(window.scrollY);

  // Ambient section tint sampled from each Selected Work's palette
  const selectedSection = document.getElementById('seleccion');
  const ambientWorks = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-ambient-color]'))
  );
  if (selectedSection && ambientWorks.length && typeof IntersectionObserver === 'function') {
    const ambientObs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) {
          const tint = visible.target.getAttribute('data-ambient-color');
          if (tint) selectedSection.style.setProperty('--ambient-tint', tint);
        }
      },
      { threshold: 0.45 }
    );
    ambientWorks.forEach((el) => ambientObs.observe(el));
  }
}

/* ============================================================================
   4. FLOATING WORK PREVIEW (SUBTLE DESKTOP INDEX HOVER)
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

  const xTo = gsap.quickTo(floatingPreview, 'x', { duration: 0.42, ease: 'power3.out' });
  const yTo = gsap.quickTo(floatingPreview, 'y', { duration: 0.42, ease: 'power3.out' });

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
  if (container) observeReveals(container);
}

/** @param {HTMLElement} container */
export function bindDynamicMosaicCards(container) {
  if (container) observeReveals(container);
}

/* ============================================================================
   5. TRANSICIÓN ENTRE PÁGINAS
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
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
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

  initHeroReveal();
  initHeaderAndSectionTransitions();
  initFloatingPreviewController();
  initPageTransitions();
  observeSections();
  initSectionScrollChoreography();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      observeReveals(document);
      ScrollTrigger.refresh();
    });
  } else {
    observeReveals(document);
  }
}
