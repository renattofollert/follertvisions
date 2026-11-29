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

/**
 * @typedef {{
 *   el: HTMLElement;
 *   flowTop: number;
 *   height: number;
 *   stickyTop: number;
 *   stickyTopStr: string;
 *   stickStart: number;
 *   stickEnd: number;
 *   isSticky: boolean;
 *   containerBottom: number;
 *   theme: string;
 *   isHero: boolean;
 *   id: string;
 * }} CachedSpan
 */

const RESIZE_DEBOUNCE_MS = 120;
let stickyResizeTimer = 0;
let windowResizeTimer = 0;
let activeClipTriggers = 0;
let lastRefreshWinW = 0;
let lastRefreshWinH = 0;

/** @type {(() => void) | null} */
let cacheUpdatedListener = null;

const layoutCache = {
  ready: false,
  winW: 0,
  winH: 0,
  docHeight: 0,
  maxScroll: 1,
  /** @type {Map<HTMLElement, number>} */
  flowTopMap: new Map(),
  /** @type {Map<HTMLElement, string>} */
  stickyTopStrMap: new Map(),
  /** @type {CachedSpan[]} */
  sheets: [],
  /** @type {CachedSpan[]} */
  themed: [],
  /** @type {CachedSpan[]} */
  spySections: [],
};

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
 * Uses cached flowTop whenever available to avoid forced layout reads.
 * @param {HTMLElement} targetEl
 * @returns {number}
 */
function computeNaturalFlowTop(targetEl) {
  const cached = layoutCache.flowTopMap.get(targetEl);
  if (typeof cached === 'number') {
    return cached;
  }
  const main = document.querySelector('main');
  if (!main || !main.contains(targetEl)) {
    return targetEl.getBoundingClientRect().top + window.scrollY;
  }
  const sheet = targetEl.closest('.fv-curtain-sheet') || targetEl;
  if (sheet instanceof HTMLElement && sheet.parentElement === main) {
    const cachedSheet = layoutCache.flowTopMap.get(sheet);
    let offset = typeof cachedSheet === 'number' ? cachedSheet : main.offsetTop;
    if (typeof cachedSheet !== 'number') {
      let prev = sheet.previousElementSibling;
      while (prev) {
        if (prev instanceof HTMLElement) {
          offset += prev.offsetHeight;
        }
        prev = prev.previousElementSibling;
      }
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
  const geometryChanged = syncStickyCurtainOffsets();
  observeReveals(document);
  observeSections();
  initMediaClipChoreography();
  if (geometryChanged && activeClipTriggers > 0) {
    ScrollTrigger.refresh();
  }
}

/* ============================================================================
   1. STICKY CURTAIN STACKING OFFSET SYNC & GEOMETRY CACHE
   ============================================================================ */

/**
 * Compute visual viewport vertical span for a cached sticky/flow section at a given scrollY.
 * Matches CSS `position: sticky` without calling `getBoundingClientRect()` during scroll.
 * @param {CachedSpan} span
 * @param {number} scrollY
 * @returns {{ top: number; bottom: number }}
 */
function getCachedVerticalSpan(span, scrollY) {
  let visualTop;
  if (!span.isSticky) {
    visualTop = span.flowTop - scrollY;
  } else if (scrollY < span.stickStart) {
    visualTop = span.flowTop - scrollY;
  } else if (scrollY <= span.stickEnd) {
    visualTop = span.stickyTop;
  } else {
    visualTop = span.containerBottom - span.height - scrollY;
  }
  return {
    top: visualTop,
    bottom: visualTop + span.height,
  };
}

/**
 * Helper to construct a CachedSpan with precomputed sticky scroll bounds.
 * @param {HTMLElement} el
 * @param {number} flowTop
 * @param {number} height
 * @param {number} stickyTop
 * @param {string} stickyTopStr
 * @param {boolean} isSticky
 * @param {number} containerBottom
 * @param {boolean} isHero
 * @param {string} id
 * @returns {CachedSpan}
 */
function createCachedSpan(el, flowTop, height, stickyTop, stickyTopStr, isSticky, containerBottom, isHero, id) {
  const stickStart = isSticky ? flowTop - stickyTop : 0;
  const stickEnd = isSticky ? Math.max(stickStart, containerBottom - height - stickyTop) : 0;
  return {
    el,
    flowTop,
    height,
    stickyTop,
    stickyTopStr,
    stickStart,
    stickEnd,
    isSticky,
    containerBottom,
    theme: el.getAttribute('data-header-theme') || 'dark',
    isHero,
    id,
  };
}

/**
 * Measure all sticky curtains, themed header sections, and nav-spy targets in a single
 * batched read phase, then apply `--sticky-top` only where changed (zero layout thrashing).
 * @returns {boolean} True when cached heights, viewport size, or sticky offsets changed.
 */
export function syncStickyCurtainOffsets() {
  const winW = window.innerWidth || document.documentElement.clientWidth || 1280;
  const winH = window.innerHeight || document.documentElement.clientHeight || 800;
  const docHeight = Math.max(winH, document.documentElement.scrollHeight);
  const maxScroll = Math.max(1, docHeight - winH);
  const isDesktop = winW >= 768;
  const currentScrollY = scrollLockDepth > 0 ? savedScrollY : window.scrollY || 0;

  const mainEl = /** @type {HTMLElement | null} */ (document.querySelector('main'));
  const mainTop = mainEl ? mainEl.offsetTop : 0;
  const mainHeight = mainEl ? mainEl.offsetHeight : 0;
  const mainBottom = mainTop + mainHeight;

  /** @type {Map<HTMLElement, number>} */
  const flowTopMap = new Map();
  if (mainEl) {
    let cursorY = mainTop;
    const mainChildren = Array.from(mainEl.children);
    for (let i = 0; i < mainChildren.length; i += 1) {
      const child = mainChildren[i];
      if (child instanceof HTMLElement) {
        flowTopMap.set(child, cursorY);
        cursorY += child.offsetHeight;
      }
    }
  }

  const resolveFlowAndBounds = (/** @type {HTMLElement} */ el) => {
    const mapped = flowTopMap.get(el);
    if (typeof mapped === 'number') {
      return { flowTop: mapped, containerBottom: mainBottom };
    }
    if (el.tagName === 'FOOTER' && mainEl) {
      return { flowTop: mainBottom, containerBottom: docHeight };
    }
    const flowTop = el.getBoundingClientRect().top + currentScrollY;
    return { flowTop, containerBottom: docHeight };
  };

  const sheetEls = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('.fv-curtain-sheet'))
  );
  const themedEls = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-header-theme]'))
  );
  const spyIds = ['contacto', 'perfil', 'audiovisual', 'fotografia', 'seleccion'];

  let changed =
    !layoutCache.ready ||
    Math.abs(winW - layoutCache.winW) >= 1 ||
    Math.abs(winH - layoutCache.winH) >= 2 ||
    Math.abs(docHeight - layoutCache.docHeight) >= 2 ||
    sheetEls.length !== layoutCache.sheets.length;

  /** @type {CachedSpan[]} */
  const nextSheets = [];
  /** @type {Map<HTMLElement, CachedSpan>} */
  const sheetByEl = new Map();

  // Read pass 1: measure all sticky sheets without writing styles
  for (let i = 0; i < sheetEls.length; i += 1) {
    const el = sheetEls[i];
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSticky = isDesktop || isHero;
    const stickyTop = isDesktop ? (h > winH ? Math.round(winH - h) : 0) : 0;
    const stickyTopStr = isDesktop ? `${stickyTop}px` : '';
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);

    const prev = layoutCache.sheets[i];
    if (
      !prev ||
      prev.el !== el ||
      Math.abs(prev.height - h) >= 2 ||
      Math.abs(prev.flowTop - flowTop) >= 2 ||
      prev.stickyTopStr !== stickyTopStr ||
      prev.isSticky !== isSticky
    ) {
      changed = true;
    }

    /** @type {CachedSpan} */
    const entry = createCachedSpan(
      el,
      flowTop,
      h,
      stickyTop,
      stickyTopStr,
      isSticky,
      containerBottom,
      isHero,
      el.id || ''
    );
    nextSheets.push(entry);
    sheetByEl.set(el, entry);
  }

  // Read pass 2: measure all themed sections
  /** @type {CachedSpan[]} */
  const nextThemed = themedEls.map((el) => {
    const existing = sheetByEl.get(el);
    if (existing) return existing;
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSheet = el.classList.contains('fv-curtain-sheet');
    const isSticky = isSheet && (isDesktop || isHero);
    const stickyTop = isSheet && isDesktop ? (h > winH ? Math.round(winH - h) : 0) : 0;
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);
    return createCachedSpan(
      el,
      flowTop,
      h,
      stickyTop,
      isSheet && isDesktop ? `${stickyTop}px` : '',
      isSticky,
      containerBottom,
      isHero,
      el.id || ''
    );
  });

  // Read pass 3: measure all nav-spy sections
  /** @type {CachedSpan[]} */
  const nextSpy = [];
  for (let i = 0; i < spyIds.length; i += 1) {
    const id = spyIds[i];
    const el = document.getElementById(id);
    if (!el) continue;
    const existing = sheetByEl.get(el);
    if (existing) {
      nextSpy.push(existing);
      continue;
    }
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSheet = el.classList.contains('fv-curtain-sheet');
    const isSticky = isSheet && (isDesktop || isHero);
    const stickyTop = isSheet && isDesktop ? (h > winH ? Math.round(winH - h) : 0) : 0;
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);
    nextSpy.push(
      createCachedSpan(el, flowTop, h, stickyTop, '', isSticky, containerBottom, isHero, id)
    );
  }

  // Commit cache
  layoutCache.ready = true;
  layoutCache.winW = winW;
  layoutCache.winH = winH;
  layoutCache.docHeight = docHeight;
  layoutCache.maxScroll = maxScroll;
  layoutCache.flowTopMap = flowTopMap;
  layoutCache.sheets = nextSheets;
  layoutCache.themed = nextThemed;
  layoutCache.spySections = nextSpy;

  // Write pass: update `--sticky-top` only on elements whose computed value changed
  for (let i = 0; i < nextSheets.length; i += 1) {
    const item = nextSheets[i];
    const prevStr = layoutCache.stickyTopStrMap.get(item.el) ?? '';
    if (item.stickyTopStr !== prevStr) {
      if (item.stickyTopStr) {
        item.el.style.setProperty('--sticky-top', item.stickyTopStr);
      } else {
        item.el.style.removeProperty('--sticky-top');
      }
      layoutCache.stickyTopStrMap.set(item.el, item.stickyTopStr);
    }
  }

  if (changed) {
    cacheUpdatedListener?.();
  }

  return changed;
}

function initStickyCurtains() {
  syncStickyCurtainOffsets();
  lastRefreshWinW = layoutCache.winW;
  lastRefreshWinH = layoutCache.winH;

  const sheets = Array.from(document.querySelectorAll('.fv-curtain-sheet'));
  if (typeof ResizeObserver === 'function' && sheets.length && !stickyResizeObserver) {
    stickyResizeObserver = new ResizeObserver(() => {
      if (stickyResizeTimer) window.clearTimeout(stickyResizeTimer);
      stickyResizeTimer = window.setTimeout(() => {
        stickyResizeTimer = 0;
        syncStickyCurtainOffsets();
      }, RESIZE_DEBOUNCE_MS);
    });
    sheets.forEach((sec) => stickyResizeObserver?.observe(sec));
  }

  window.addEventListener(
    'resize',
    () => {
      if (windowResizeTimer) window.clearTimeout(windowResizeTimer);
      windowResizeTimer = window.setTimeout(() => {
        windowResizeTimer = 0;
        const nextWinW = window.innerWidth || document.documentElement.clientWidth || 1280;
        const nextWinH = window.innerHeight || document.documentElement.clientHeight || 800;
        if (nextWinW === layoutCache.winW && Math.abs(nextWinH - layoutCache.winH) < 2) {
          return;
        }
        const changed = syncStickyCurtainOffsets();
        const substantialViewportShift =
          Math.abs(nextWinW - lastRefreshWinW) >= 2 ||
          Math.abs(nextWinH - lastRefreshWinH) >= 120;
        if (changed && substantialViewportShift && activeClipTriggers > 0) {
          lastRefreshWinW = nextWinW;
          lastRefreshWinH = nextWinH;
          ScrollTrigger.refresh();
        }
      }, RESIZE_DEBOUNCE_MS);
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

  /** @type {HTMLElement[]} */
  const immediateReveal = [];
  /** @type {HTMLElement[]} */
  const toObserve = [];
  const revealThresholdY = (layoutCache.winH || window.innerHeight) * 0.94;

  targets.forEach((el) => {
    if (el.classList.contains('is-revealed')) return;
    if (el.closest('dialog[open]')) {
      immediateReveal.push(el);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top <= revealThresholdY && rect.bottom >= 0) {
      immediateReveal.push(el);
    } else {
      toObserve.push(el);
    }
  });

  immediateReveal.forEach((el) => el.classList.add('is-revealed'));
  toObserve.forEach((el) => revealObserver?.observe(el));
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

  /** @type {HTMLElement[]} */
  const immediateSections = [];
  /** @type {HTMLElement[]} */
  const toObserveSections = [];
  const sectionThresholdY = (layoutCache.winH || window.innerHeight) * 0.96;

  sections.forEach((sec) => {
    if (sec.classList.contains('is-section-entered')) return;
    const rect = sec.getBoundingClientRect();
    if (rect.top <= sectionThresholdY) {
      immediateSections.push(sec);
    } else {
      toObserveSections.push(sec);
    }
  });

  immediateSections.forEach((sec) => sec.classList.add('is-section-entered'));
  toObserveSections.forEach((sec) => sectionObserver?.observe(sec));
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

  /** @type {HTMLElement[]} */
  const immediateOpen = [];
  /** @type {HTMLElement[]} */
  const scrollBound = [];
  const clipThresholdY = (layoutCache.winH || window.innerHeight) * 0.9;

  // Read phase first before mutating inline styles / initializing ScrollTrigger
  mediaFrames.forEach((frame) => {
    if (frame.dataset.clipBound === '1') return;
    if (frame.closest('dialog')) {
      immediateOpen.push(frame);
      return;
    }
    const rect = frame.getBoundingClientRect();
    if (rect.top <= clipThresholdY && rect.bottom >= 0) {
      immediateOpen.push(frame);
    } else {
      scrollBound.push(frame);
    }
  });

  // Write phase
  immediateOpen.forEach((frame) => {
    frame.dataset.clipBound = '1';
    frame.classList.add('is-revealed');
    frame.style.clipPath = 'inset(0% 0% 0% 0%)';
  });

  scrollBound.forEach((frame) => {
    frame.dataset.clipBound = '1';
    // Use GSAP ScrollTrigger scrub for tactile viewport-driven opening without opacity fades
    try {
      activeClipTriggers += 1;
      let completed = false;
      const completeTrigger = () => {
        frame.classList.add('is-revealed');
        if (!completed) {
          completed = true;
          activeClipTriggers = Math.max(0, activeClipTriggers - 1);
        }
      };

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
            onLeave: completeTrigger,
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
  const navLinks = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.nav-spy-link')));

  if (!layoutCache.ready) {
    syncStickyCurtainOffsets();
  }

  let lastY = window.scrollY;
  let isHidden = false;
  let isDayTheme = document.documentElement.classList.contains('theme-day');
  /** @type {boolean | null} */
  let prevScrolled = null;
  /** @type {boolean | null} */
  let prevLightHeader = null;
  /** @type {boolean | null} */
  let prevDarkHeader = null;
  /** @type {string | null} */
  let prevActiveTarget = null;
  let prevProgressRatio = -1;

  /**
   * Pure cached-offset theme lookup (zero layout reads during scroll).
   * Iterates in reverse order so higher-stacked sticky curtains win.
   * @param {number} scrollY
   */
  const detectThemeAtTopProbe = (scrollY) => {
    const probeY = 40;
    const themed = layoutCache.themed;
    for (let i = themed.length - 1; i >= 0; i -= 1) {
      const span = themed[i];
      const { top, bottom } = getCachedVerticalSpan(span, scrollY);
      if (top <= probeY && bottom > probeY) {
        if (isDayTheme) {
          return span.isHero ? 'dark' : 'light';
        }
        return span.theme || 'dark';
      }
    }
    return isDayTheme ? 'light' : 'dark';
  };

  /**
   * Pure cached-offset nav-spy lookup (zero layout reads during scroll).
   * @param {number} scrollY
   */
  const detectActiveSpyTarget = (scrollY) => {
    const probeMid = (layoutCache.winH || 800) * 0.42;
    const spySections = layoutCache.spySections;
    for (let i = 0; i < spySections.length; i += 1) {
      const span = spySections[i];
      const { top, bottom } = getCachedVerticalSpan(span, scrollY);
      if (top <= probeMid && bottom > probeMid) {
        return span.id;
      }
    }
    return '';
  };

  const updateHeaderState = (/** @type {number} */ scrollY) => {
    if (!header) return;
    const isMenuOpen = Boolean(toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true');
    const scrolled = Boolean(isMenuOpen || scrollY > 40);
    if (scrolled !== prevScrolled) {
      prevScrolled = scrolled;
      header.classList.toggle('is-scrolled', scrolled);
      header.classList.toggle('is-hero-over', !scrolled);
    }

    const activeTheme = detectThemeAtTopProbe(scrollY);
    const isLightHeader = scrolled && !isMenuOpen && activeTheme === 'light';
    const isDarkHeader = scrolled && !isMenuOpen && activeTheme !== 'light';
    if (isLightHeader !== prevLightHeader) {
      prevLightHeader = isLightHeader;
      header.classList.toggle('header-theme-light', isLightHeader);
    }
    if (isDarkHeader !== prevDarkHeader) {
      prevDarkHeader = isDarkHeader;
      header.classList.toggle('header-theme-dark', isDarkHeader);
    }

    if (progressBar) {
      const ratio = Math.min(1, Math.max(0, scrollY / (layoutCache.maxScroll || 1)));
      if (Math.abs(ratio - prevProgressRatio) >= 0.0004 || ratio === 0 || ratio === 1) {
        prevProgressRatio = ratio;
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    if (navLinks.length) {
      const activeTarget = detectActiveSpyTarget(scrollY);
      if (activeTarget !== prevActiveTarget) {
        prevActiveTarget = activeTarget;
        for (let i = 0; i < navLinks.length; i += 1) {
          const link = navLinks[i];
          link.classList.toggle(
            'is-active',
            Boolean(activeTarget && link.getAttribute('data-nav-target') === activeTarget)
          );
        }
      }
    }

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
  cacheUpdatedListener = () => {
    prevProgressRatio = -1;
    updateHeaderState(scrollLockDepth > 0 ? savedScrollY : window.scrollY);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!lenis) updateHeaderState(window.scrollY);
    },
    { passive: true }
  );
  window.addEventListener('fv:themechange', () => {
    isDayTheme = document.documentElement.classList.contains('theme-day');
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

    let lastHeaderY = -1;
    let lastTriggerY = -1;

    lenis.on('scroll', (/** @type {{ scroll: number; velocity?: number }} */ e) => {
      const scrollY = e.scroll ?? window.scrollY;
      const velocity = Math.abs(e.velocity || 0);

      if (Math.abs(scrollY - lastHeaderY) >= 0.25 || scrollY === 0) {
        lastHeaderY = scrollY;
        externalHeaderUpdater?.(scrollY);
      }

      if (
        activeClipTriggers > 0 &&
        (Math.abs(scrollY - lastTriggerY) >= 0.75 || (velocity < 0.02 && scrollY !== lastTriggerY))
      ) {
        lastTriggerY = scrollY;
        ScrollTrigger.update();
      }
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
      const changed = syncStickyCurtainOffsets();
      observeReveals(document);
      initMediaClipChoreography();
      if (changed && activeClipTriggers > 0) {
        ScrollTrigger.refresh();
      }
    });
  } else {
    observeReveals(document);
  }
}
