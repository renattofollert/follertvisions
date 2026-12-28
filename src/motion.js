// @ts-check
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initEditorialTransitions } from './transitions.js';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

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
/** @type {WeakSet<HTMLElement>} */
const observedCurtainSheets = new WeakSet();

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
let scrollVelocitySample = 0;
let isCoarsePointer = false;

/** @type {{ trigger: ScrollTrigger; targets: HTMLElement[]; attrs: string[] }[]} */
const parallaxTriggers = [];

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
 * Resume Lenis smooth scrolling cleanly after modal closes on desktop fine-pointer viewports.
 */
export function startLenis() {
  if (lenis && !prefersReducedMotion && !isCoarsePointer && window.innerWidth >= 768 && scrollLockDepth === 0) {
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

  if (prefersReducedMotion || !lenis || window.innerWidth < 768) {
    if (typeof destination === 'number') {
      window.scrollTo({ top: destination, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    return;
  }
  lenis.scrollTo(destination, { duration: 1.05 });
}

function teardownParallaxBelowBreakpoint() {
  if (!parallaxTriggers.length) return;
  while (parallaxTriggers.length) {
    const entry = parallaxTriggers.pop();
    if (!entry) continue;
    try {
      entry.trigger.kill();
    } catch {
      // ignore
    }
    entry.targets.forEach((el) => {
      entry.attrs.forEach((attr) => {
        delete el.dataset[attr];
      });
      gsap.set(el, { clearProps: 'transform,opacity' });
    });
  }
}

export function refreshScrollTriggers() {
  const geometryChanged = syncStickyCurtainOffsets();
  observeReveals(document);
  observeSections();
  initMediaClipChoreography();
  if (prefersReducedMotion || window.innerWidth < 768) {
    teardownParallaxBelowBreakpoint();
  } else {
    initStatementScrub();
    initCurtainDepthChoreography();
  }
  initKineticHovers(document);
  initAmbientAtmospheres();
  if (geometryChanged || parallaxTriggers.length > 0 || activeClipTriggers > 0) {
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
 * Measure all sticky curtains (`position: sticky; top: 0`), themed header sections,
 * and nav-spy targets in a single batched read phase (zero negative sticky offsets).
 * @returns {boolean} True when cached heights or viewport dimensions changed.
 */
export function syncStickyCurtainOffsets() {
  const winW = window.innerWidth || document.documentElement.clientWidth || 1280;
  const winH = window.innerHeight || document.documentElement.clientHeight || 800;
  const docHeight = Math.max(winH, document.documentElement.scrollHeight);
  const maxScroll = Math.max(1, docHeight - winH);
  const currentScrollY = scrollLockDepth > 0 ? savedScrollY : window.scrollY || 0;
  const isDesktopSticky = winW >= 768;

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
  /** @type {{ el: HTMLElement; nextTop: string }[]} */
  const topWrites = [];

  // Read pass 1: measure all sheets; tall desktop sheets stick at bottom edge (winH - h)
  for (let i = 0; i < sheetEls.length; i += 1) {
    const el = sheetEls[i];
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSticky = isDesktopSticky;
    const stickyTop = isSticky && h > winH ? Math.round(winH - h) : 0;
    const nextTopStr = isSticky && h > winH ? `${stickyTop}px` : '';
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);

    if (el.style.top !== nextTopStr) {
      topWrites.push({ el, nextTop: nextTopStr });
    }

    const prev = layoutCache.sheets[i];
    if (
      !prev ||
      prev.el !== el ||
      prev.isSticky !== isSticky ||
      Math.abs(prev.stickyTop - stickyTop) >= 2 ||
      Math.abs(prev.height - h) >= 2 ||
      Math.abs(prev.flowTop - flowTop) >= 2
    ) {
      changed = true;
    }

    /** @type {CachedSpan} */
    const entry = createCachedSpan(
      el,
      flowTop,
      h,
      stickyTop,
      nextTopStr,
      isSticky,
      containerBottom,
      isHero,
      el.getAttribute('data-spy-id') || el.id || ''
    );
    nextSheets.push(entry);
    sheetByEl.set(el, entry);
  }

  // Batched write pass for sticky tops
  for (let i = 0; i < topWrites.length; i += 1) {
    topWrites[i].el.style.top = topWrites[i].nextTop;
  }

  // Read pass 2: measure all themed sections
  /** @type {CachedSpan[]} */
  const nextThemed = themedEls.map((el) => {
    const existing = sheetByEl.get(el);
    if (existing) return existing;
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSheet = el.classList.contains('fv-curtain-sheet') && isDesktopSticky;
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);
    return createCachedSpan(
      el,
      flowTop,
      h,
      0,
      '',
      isSheet,
      containerBottom,
      isHero,
      el.getAttribute('data-spy-id') || el.id || ''
    );
  });

  // Read pass 3: measure all nav-spy sections (including split sheets via data-spy-id)
  /** @type {CachedSpan[]} */
  const nextSpy = [];
  /** @type {Set<HTMLElement>} */
  const seenSpyEls = new Set();

  for (let i = 0; i < nextSheets.length; i += 1) {
    const span = nextSheets[i];
    if (span.id && spyIds.includes(span.id)) {
      nextSpy.push(span);
      seenSpyEls.add(span.el);
    }
  }
  for (let i = 0; i < spyIds.length; i += 1) {
    const id = spyIds[i];
    const el = document.getElementById(id);
    if (!el || seenSpyEls.has(el)) continue;
    const existing = sheetByEl.get(el);
    if (existing) {
      nextSpy.push(existing);
      seenSpyEls.add(el);
      continue;
    }
    const h = el.offsetHeight;
    const isHero = el.classList.contains('hero-section');
    const isSheet = el.classList.contains('fv-curtain-sheet') && isDesktopSticky;
    const { flowTop, containerBottom } = resolveFlowAndBounds(el);
    nextSpy.push(
      createCachedSpan(el, flowTop, h, 0, '', isSheet, containerBottom, isHero, id)
    );
    seenSpyEls.add(el);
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

  if (stickyResizeObserver) {
    for (let i = 0; i < sheetEls.length; i += 1) {
      const sheetEl = sheetEls[i];
      if (!observedCurtainSheets.has(sheetEl)) {
        observedCurtainSheets.add(sheetEl);
        stickyResizeObserver.observe(sheetEl);
      }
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
  if (typeof ResizeObserver === 'function' && !stickyResizeObserver) {
    stickyResizeObserver = new ResizeObserver(() => {
      if (stickyResizeTimer) window.clearTimeout(stickyResizeTimer);
      stickyResizeTimer = window.setTimeout(() => {
        stickyResizeTimer = 0;
        syncStickyCurtainOffsets();
      }, RESIZE_DEBOUNCE_MS);
    });
    sheets.forEach((sec) => {
      if (sec instanceof HTMLElement && !observedCurtainSheets.has(sec)) {
        observedCurtainSheets.add(sec);
        stickyResizeObserver?.observe(sec);
      }
    });
  }

  const resyncInjectedSheets = () => {
    requestAnimationFrame(() => {
      refreshScrollTriggers();
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', resyncInjectedSheets, { once: true });
  } else {
    queueMicrotask(resyncInjectedSheets);
  }
  if (document.readyState !== 'complete') {
    window.addEventListener('load', resyncInjectedSheets, { once: true });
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
        const horizontalChange = Math.abs(nextWinW - lastRefreshWinW) >= 2;
        if (horizontalChange) {
          document.querySelectorAll('[data-reveal-lines], [data-split-lines]').forEach((node) => {
            if (node instanceof HTMLElement) {
              prepareDynamicSplitLines(node, true, node.classList.contains('is-revealed'));
            }
          });
        }
        if (prefersReducedMotion || nextWinW < 768) {
          stopLenis();
          teardownParallaxBelowBreakpoint();
        } else {
          startLenis();
          initStatementScrub();
          initCurtainDepthChoreography();
        }
        initKineticHovers(document);
        const changed = syncStickyCurtainOffsets();
        const substantialViewportShift =
          horizontalChange || Math.abs(nextWinH - lastRefreshWinH) >= 120;
        if (changed && substantialViewportShift && (activeClipTriggers > 0 || parallaxTriggers.length > 0)) {
          lastRefreshWinW = nextWinW;
          lastRefreshWinH = nextWinH;
          ScrollTrigger.refresh();
        } else if (horizontalChange) {
          lastRefreshWinW = nextWinW;
        }
      }, RESIZE_DEBOUNCE_MS);
    },
    { passive: true }
  );
}

/* ============================================================================
   2. TWO-PHASE COLOR-BLOCK LINE WIPE & WATERFALL REVEAL CHOREOGRAPHY
   ============================================================================ */

/**
 * Execute Production Portugal two-phase color-block line wipe (`scaleX: 0 -> 1 -> 0`)
 * revealing typography cleanly behind an animated studio color veil.
 * @param {HTMLElement} el
 * @param {boolean} [instant]
 */
function triggerSplitLineWipe(el, instant = false) {
  const inners = /** @type {HTMLElement[]} */ (Array.from(el.querySelectorAll('.reveal-line-inner')));
  const masks = /** @type {HTMLElement[]} */ (Array.from(el.querySelectorAll('.fv-wipe-mask')));
  if (!inners.length) return;

  if (instant || prefersReducedMotion || !masks.length) {
    gsap.set(inners, { autoAlpha: 1, y: 0, clearProps: 'transform' });
    gsap.set(masks, { scaleX: 0 });
    return;
  }

  if (el.dataset.wipePlayed === '1') return;
  el.dataset.wipePlayed = '1';

  try {
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    tl.to(
      masks,
      {
        scaleX: 1,
        transformOrigin: 'right center',
        duration: 0.28,
        stagger: 0.055,
        ease: 'power2.inOut',
      },
      0
    )
      .set(inners, { autoAlpha: 1, y: 0 }, '>')
      .to(
        masks,
        {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.46,
          stagger: 0.055,
          ease: 'power3.out',
        },
        '>'
      );
  } catch {
    gsap.set(inners, { autoAlpha: 1, y: 0 });
    gsap.set(masks, { scaleX: 0 });
  }
}

/**
 * Clear split-line wrapper state and cached original HTML so dynamic titles (e.g. modals)
 * never render stale text from a previous item.
 * @param {HTMLElement | null} el
 */
export function clearDynamicSplitLines(el) {
  if (!el) return;
  delete el.dataset.splitOriginalHtml;
  delete el.dataset.linesPrepared;
  delete el.dataset.wipePlayed;
  delete el.dataset.wipeReady;
  el.classList.remove('is-revealed');
  el.textContent = '';
}

/**
 * Split element text into clipped horizontal line wrappers + two-phase color wipe masks.
 * Saves original markup on first pass so font load and horizontal resize re-splits cleanly.
 * @param {HTMLElement} el
 * @param {boolean} [forceReset]
 * @param {boolean} [preserveRevealed]
 */
export function prepareDynamicSplitLines(el, forceReset = false, preserveRevealed = false) {
  if (!el) return;
  const hasSplitDom = Boolean(el.querySelector('.reveal-line-clip'));
  if (!hasSplitDom || el.dataset.splitOriginalHtml === undefined) {
    el.dataset.splitOriginalHtml = el.innerHTML;
  }
  const wasRevealed = preserveRevealed && el.classList.contains('is-revealed');
  if (forceReset) {
    delete el.dataset.linesPrepared;
    delete el.dataset.wipePlayed;
    if (!wasRevealed) {
      el.classList.remove('is-revealed');
    }
    if (hasSplitDom && el.dataset.splitOriginalHtml !== undefined) {
      el.innerHTML = el.dataset.splitOriginalHtml;
    }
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

  const alignStyle = window.getComputedStyle(el).textAlign;
  const frag = document.createDocumentFragment();
  lines.forEach((words, idx) => {
    const clip = document.createElement('span');
    clip.className = 'reveal-line-clip';
    if (alignStyle === 'right') clip.style.marginLeft = 'auto';
    else if (alignStyle === 'center') clip.style.marginInline = 'auto';

    const inner = document.createElement('span');
    inner.className = 'reveal-line-inner';
    inner.style.transitionDelay = `${idx * 70}ms`;

    words.forEach((w, wIdx) => {
      if (wIdx > 0) inner.appendChild(document.createTextNode(' '));
      inner.appendChild(w);
    });

    const mask = document.createElement('span');
    mask.className = 'fv-wipe-mask';
    mask.setAttribute('aria-hidden', 'true');

    clip.appendChild(inner);
    clip.appendChild(mask);
    frag.appendChild(clip);
  });

  el.innerHTML = '';
  el.appendChild(frag);
  el.dataset.wipeReady = prefersReducedMotion ? '0' : '1';

  if (wasRevealed) {
    triggerSplitLineWipe(el, true);
  }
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
        '[data-reveal], [data-reveal-lines], [data-split-lines], .reveal-item, .perfil-stagger-item, .work-row, .work-card, .mosaic-card'
      )
    )
  );
  if (!targets.length) return;

  const revealElement = (/** @type {HTMLElement} */ el, /** @type {boolean} */ instant = false) => {
    el.classList.add('is-revealed');
    if (el.dataset.wipeReady === '1') {
      triggerSplitLineWipe(el, instant);
    }
  };

  if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
    targets.forEach((el) => revealElement(el, true));
    return;
  }

  let nextWaterfallTime = 0;
  const scheduleWaterfallReveal = (/** @type {HTMLElement} */ el) => {
    const now = performance.now();
    const startAt = Math.min(Math.max(now, nextWaterfallTime), now + 220);
    nextWaterfallTime = startAt + 55;
    const delay = startAt - now;
    if (delay <= 8) {
      revealElement(el);
    } else {
      window.setTimeout(() => revealElement(el), delay);
    }
  };

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = /** @type {HTMLElement} */ (entry.target);
          scheduleWaterfallReveal(el);
          observer.unobserve(el);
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

  immediateReveal.forEach((el, idx) => {
    if (idx === 0) revealElement(el);
    else window.setTimeout(() => revealElement(el), idx * 75);
  });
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

  const revealFrameSmooth = (/** @type {HTMLElement} */ frame, /** @type {boolean} */ instant = false) => {
    if (frame.dataset.clipOpened === '1') return;
    frame.dataset.clipOpened = '1';
    frame.classList.add('is-revealed');
    if (instant || prefersReducedMotion) {
      frame.style.clipPath = 'inset(0% 0% 0% 0% round 18px)';
      return;
    }
    try {
      gsap.fromTo(
        frame,
        { clipPath: 'inset(12% 12% 12% 12% round 18px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 18px)',
          duration: 0.86,
          ease: 'power3.out',
          overwrite: 'auto',
          onComplete: () => {
            frame.style.clipPath = 'inset(0% 0% 0% 0% round 18px)';
          },
        }
      );
    } catch {
      frame.style.clipPath = 'inset(0% 0% 0% 0% round 18px)';
    }
  };

  if (prefersReducedMotion) {
    mediaFrames.forEach((frame) => revealFrameSmooth(frame, true));
    return;
  }

  if (!mediaFallbackObserver && typeof IntersectionObserver === 'function') {
    mediaFallbackObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = /** @type {HTMLElement} */ (entry.target);
          revealFrameSmooth(el);
          obs.unobserve(el);
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -16px 0px' }
    );
  }

  /** @type {HTMLElement[]} */
  const immediateOpen = [];
  /** @type {HTMLElement[]} */
  const scrollBound = [];
  const clipThresholdY = (layoutCache.winH || window.innerHeight) * 0.94;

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
    revealFrameSmooth(frame, true);
  });

  scrollBound.forEach((frame) => {
    frame.dataset.clipBound = '1';
    // Pair ScrollTrigger entry with IntersectionObserver safety net so sticky curtains never leave frames clipped
    mediaFallbackObserver?.observe(frame);
    try {
      activeClipTriggers += 1;
      ScrollTrigger.create({
        trigger: frame,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          revealFrameSmooth(frame);
          mediaFallbackObserver?.unobserve(frame);
          activeClipTriggers = Math.max(0, activeClipTriggers - 1);
        },
      });
    } catch {
      // IntersectionObserver backup already attached
    }
  });
}

function initStatementScrub() {
  if (prefersReducedMotion || window.innerWidth < 768) return;
  const targets = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-statement-scrub]'))
  );
  if (!targets.length) return;

  targets.forEach((el) => {
    if (el.dataset.scrubBound === '1') return;
    el.dataset.scrubBound = '1';
    const section = el.closest('section') || el;
    try {
      const tween = gsap.fromTo(
        el,
        { y: 18, scale: 0.985 },
        {
          y: -10,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5,
          },
        }
      );
      if (tween.scrollTrigger) {
        parallaxTriggers.push({
          trigger: tween.scrollTrigger,
          targets: [el],
          attrs: ['scrubBound'],
        });
      }
    } catch {
      // keep clean static layout if ScrollTrigger fails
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
  const portalEl = document.getElementById('portal-arte-inicio');
  const heroEl = /** @type {HTMLElement | null} */ (document.querySelector('.hero-section'));

  if (!layoutCache.ready) {
    syncStickyCurtainOffsets();
  }

  let lastY = window.scrollY;
  let isHidden = false;
  /** @type {boolean | null} */
  let prevInPortal = null;
  /** @type {boolean | null} */
  let prevScrolled = null;
  /** @type {boolean | null} */
  let prevDarkHeader = null;
  /** @type {string | null} */
  let prevActiveTarget = null;
  let prevProgressRatio = -1;

  /**
   * Ocean x Metropolis uses permanent dark surfaces; keep header contrast dark-locked.
   */
  const detectThemeAtTopProbe = () => 'dark';

  /**
   * Pure cached-offset nav-spy lookup (zero layout reads during scroll).
   * @param {number} scrollY
   */
  const detectActiveSpyTarget = (scrollY) => {
    const probeMid = (layoutCache.winH || 800) * 0.42;
    const spySections = layoutCache.spySections;
    for (let i = spySections.length - 1; i >= 0; i -= 1) {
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
    const portalEnd = portalEl ? (heroEl ? computeNaturalFlowTop(heroEl) : portalEl.offsetHeight) : 0;
    const inPortal = Boolean(portalEl && !isMenuOpen && scrollY < Math.max(0, portalEnd - 80));
    if (inPortal !== prevInPortal) {
      prevInPortal = inPortal;
      header.classList.toggle('is-in-portal', inPortal);
    }

    const scrolled = Boolean(isMenuOpen || scrollY > 40);
    if (scrolled !== prevScrolled) {
      prevScrolled = scrolled;
      header.classList.toggle('is-scrolled', scrolled);
      header.classList.toggle('is-hero-over', !scrolled);
    }

    const activeTheme = detectThemeAtTopProbe();
    const isDarkHeader = scrolled && !isMenuOpen && activeTheme === 'dark';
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

    // Minimal retractile header: visible at portal/hero top, hides on scroll down, reveals on scroll up
    const retractMinY = portalEl ? portalEnd + 90 : 90;
    if (inPortal || isMenuOpen || scrollY <= retractMinY) {
      if (isHidden) {
        header.classList.remove('nav-hidden');
        isHidden = false;
      }
      lastY = scrollY;
      return;
    }

    const diff = scrollY - lastY;
    if (diff > 14 && !isHidden && scrollY > retractMinY + 50) {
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
      if (!lenis || window.innerWidth < 768) {
        updateHeaderState(window.scrollY);
        ScrollTrigger.update();
      }
    },
    { passive: true }
  );
  updateHeaderState(window.scrollY);
}

/* ============================================================================
   5. VELOCITY-REACTIVE FLOATING PREVIEW (PHYSICS TILT & SQUASH/STRETCH)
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

  const targetPos = { x: 0, y: 0 };
  const currentPos = { x: 0, y: 0 };
  const velocity = { x: 0, y: 0 };
  let revealProgress = 0;
  let currentAngle = 0;
  let currentStretch = 0;
  let physicsRaf = 0;
  let lastPhysicsTs = 0;

  const clamp = (/** @type {number} */ v, /** @type {number} */ min, /** @type {number} */ max) =>
    Math.min(Math.max(v, min), max);

  const measureBox = () => {
    cachedWinW = window.innerWidth;
    cachedWinH = window.innerHeight;
    cachedW = floatingPreview.offsetWidth || 300;
    cachedH = floatingPreview.offsetHeight || 190;
  };
  window.addEventListener('resize', measureBox, { passive: true });

  const computeCoords = (/** @type {MouseEvent} */ event) => {
    const minRightSideX = Math.round(cachedWinW * 0.58);
    const tx = clamp(event.clientX + 28, minRightSideX, cachedWinW - cachedW - 28);
    const ty = clamp(event.clientY - cachedH * 0.45, 92, cachedWinH - cachedH - 24);
    return { tx, ty };
  };

  const stepPhysics = (/** @type {number} */ now) => {
    physicsRaf = 0;
    const dt = lastPhysicsTs ? Math.min(now - lastPhysicsTs, 64) : 16.666;
    lastPhysicsTs = now;

    const prevX = currentPos.x;
    const prevY = currentPos.y;
    if (isActive) {
      const follow = 1 - Math.pow(1 - 0.19, dt / 16.666);
      currentPos.x += (targetPos.x - currentPos.x) * follow;
      currentPos.y += (targetPos.y - currentPos.y) * follow;
    }

    const velFollow = 1 - Math.exp(-dt / 95);
    const seconds = Math.max(dt, 1) / 1000;
    velocity.x += ((currentPos.x - prevX) / seconds - velocity.x) * velFollow;
    velocity.y += ((currentPos.y - prevY) / seconds - velocity.y) * velFollow;

    const speed = Math.hypot(velocity.x, velocity.y);
    const motionStrength = (speed * speed) / (speed * speed + 260 * 260);
    const targetAngle = Math.tanh(velocity.x / 460) * 10 * motionStrength;
    const stretchTarget = motionStrength * 0.065;
    const deformFollow = 1 - Math.exp(-dt / 115);
    currentAngle += (targetAngle - currentAngle) * deformFollow;
    currentStretch += (stretchTarget - currentStretch) * deformFollow;

    const targetReveal = isActive ? 1 : 0;
    const revealEase = 1 - Math.exp(-dt / (targetReveal > revealProgress ? 85 : 68));
    revealProgress += (targetReveal - revealProgress) * revealEase;
    if (Math.abs(targetReveal - revealProgress) < 0.002) revealProgress = targetReveal;

    const popScale = 0.78 + (1 - Math.pow(1 - revealProgress, 3)) * 0.22 + Math.sin(revealProgress * Math.PI) * 0.045;
    gsap.set(floatingPreview, {
      x: currentPos.x,
      y: currentPos.y,
      rotation: currentAngle,
      scaleX: popScale * (1 + currentStretch),
      scaleY: popScale * (1 - currentStretch),
      opacity: Math.min(1, revealProgress * 3.5),
    });

    if (
      isActive ||
      revealProgress > 0.002 ||
      Math.abs(currentAngle) > 0.05 ||
      Math.abs(currentStretch) > 0.001
    ) {
      physicsRaf = window.requestAnimationFrame(stepPhysics);
    } else {
      lastPhysicsTs = 0;
      floatingPreview.classList.remove('is-active');
    }
  };

  const wakePhysics = () => {
    if (!physicsRaf) {
      physicsRaf = window.requestAnimationFrame(stepPhysics);
    }
  };

  floatingShowHandler = (/** @type {MouseEvent} */ event, /** @type {any} */ work) => {
    if (!isDesktopPointer()) return;

    floatingFrame.className =
      work.orientation === '9:16'
        ? 'relative aspect-[9/14] max-h-[280px] w-full overflow-hidden rounded-[14px] bg-[#060A10]'
        : 'relative aspect-video w-full overflow-hidden rounded-[14px] bg-[#060A10]';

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
    targetPos.x = tx;
    targetPos.y = ty;
    if (!isActive && revealProgress < 0.02) {
      currentPos.x = tx;
      currentPos.y = ty;
      velocity.x = 0;
      velocity.y = 0;
      currentAngle = 0;
      currentStretch = 0;
    }
    isActive = true;
    floatingPreview.classList.add('is-active');
    wakePhysics();
  };

  floatingMoveHandler = (/** @type {MouseEvent} */ event) => {
    if (!isActive || !isDesktopPointer()) return;
    const { tx, ty } = computeCoords(event);
    targetPos.x = tx;
    targetPos.y = ty;
    wakePhysics();
  };

  floatingHideHandler = () => {
    if (!isActive) return;
    isActive = false;
    wakePhysics();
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

/* ============================================================================
   6. CURTAIN DEPTH COMPRESSION, HERO HALFTONE & KINETIC HOVERS
   ============================================================================ */

/**
 * Scrub subtle depth compression (`scale`, `y`, `opacity`) on the outgoing curtain's inner content
 * as the next rounded sheet glides over it on desktop (`>= 768px`), leaving `position: sticky` untouched.
 */
function initCurtainDepthChoreography() {
  if (prefersReducedMotion || window.innerWidth < 768) return;
  const sheets = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('main > .fv-curtain-sheet'))
  );
  if (sheets.length < 2) return;

  for (let i = 0; i < sheets.length - 1; i += 1) {
    const current = sheets[i];
    const next = sheets[i + 1];
    if (current.dataset.curtainDepthBound === '1') continue;
    current.dataset.curtainDepthBound = '1';

    const innerTargets = /** @type {HTMLElement[]} */ (
      Array.from(current.children).filter((child) => {
        if (!(child instanceof HTMLElement)) return false;
        if (child.classList.contains('fv-ambient-stage')) return false;
        if (current.classList.contains('hero-section') && child.getAttribute('aria-hidden') === 'true') {
          return false;
        }
        return true;
      })
    );
    if (!innerTargets.length) continue;

    const tween = gsap.fromTo(
      innerTargets,
      { scale: 1, y: 0, opacity: 1 },
      {
        scale: 0.962,
        y: -22,
        opacity: 0.56,
        ease: 'none',
        scrollTrigger: {
          trigger: next,
          start: 'top bottom',
          end: 'top top',
          scrub: 0.55,
        },
      }
    );
    if (tween.scrollTrigger) {
      parallaxTriggers.push({
        trigger: tween.scrollTrigger,
        targets: [current, ...innerTargets],
        attrs: ['curtainDepthBound'],
      });
    }
  }
}

/**
 * Hero Card Halftone Pixel Matrix (replicated from productionportugal.com Script 18).
 */
function initHeroHalftoneCards() {
  if (prefersReducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cards = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.hero-nav-card')));
  if (!cards.length) return;

  const pixelSize = 2;
  cards.forEach((card) => {
    if (card.dataset.halftoneInit === '1') return;
    const img = /** @type {HTMLImageElement | null} */ (card.querySelector('img'));
    if (!img) return;
    card.dataset.halftoneInit = '1';

    const canvas = document.createElement('canvas');
    canvas.className = 'hero-nav-card-halftone';
    card.appendChild(canvas);

    const grid = document.createElement('div');
    grid.className = 'hero-nav-card-halftone-grid';
    card.appendChild(grid);

    const ctx = canvas.getContext('2d');
    const tinyCanvas = document.createElement('canvas');
    const tinyCtx = tinyCanvas.getContext('2d');
    if (!ctx || !tinyCtx) return;

    const drawHalftone = () => {
      const rect = card.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        tinyCanvas.width = Math.max(1, Math.round(w / pixelSize));
        tinyCanvas.height = Math.max(1, Math.round(h / pixelSize));
      }
      ctx.imageSmoothingEnabled = false;
      tinyCtx.imageSmoothingEnabled = false;

      if (!img.complete || img.naturalWidth === 0) return;
      const srcRatio = img.naturalWidth / img.naturalHeight;
      const dstRatio = w / h;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (srcRatio > dstRatio) {
        sw = img.naturalHeight * dstRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / dstRatio;
        sy = (img.naturalHeight - sh) / 2;
      }
      tinyCtx.drawImage(img, sx, sy, sw, sh, 0, 0, tinyCanvas.width, tinyCanvas.height);
      ctx.drawImage(tinyCanvas, 0, 0, tinyCanvas.width, tinyCanvas.height, 0, 0, w, h);
    };

    card.addEventListener('pointerenter', () => {
      drawHalftone();
      card.classList.add('is-halftone-active');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-halftone-active');
    });
    if (img.complete) drawHalftone();
    else img.addEventListener('load', drawHalftone, { once: true });
  });
}

/**
 * Kinetic Directional Row Hovers + Magnetic Arrows (productionportugal.com Script 13 + Style 14).
 * @param {ParentNode} root
 */
function initKineticHovers(root = document) {
  const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!finePointer || hasTouch || prefersReducedMotion || window.innerWidth < 768) {
    document.body.classList.remove('fv-hover-enabled');
    return;
  }

  document.body.classList.add('fv-hover-enabled');

  const setPointerVars = (/** @type {HTMLElement} */ item, /** @type {PointerEvent} */ event) => {
    const rect = item.getBoundingClientRect();
    const xRatio = (event.clientX - rect.left) / Math.max(1, rect.width);
    const yRatio = (event.clientY - rect.top) / Math.max(1, rect.height);
    const x = (xRatio - 0.5) * Math.min(rect.width * 0.12, 18);
    const y = (yRatio - 0.5) * Math.min(rect.height * 0.35, 9);
    item.style.setProperty('--fv-hover-x', `${x.toFixed(2)}px`);
    item.style.setProperty('--fv-hover-y', `${y.toFixed(2)}px`);
  };

  const resetPointerVars = (/** @type {HTMLElement} */ item) => {
    item.style.setProperty('--fv-hover-x', '0px');
    item.style.setProperty('--fv-hover-y', '0px');
  };

  root
    .querySelectorAll('.work-row, .fv-authority-row, .work-card, .mosaic-card, .archive-tile, #perfil-disciplinas .cmyk-sheets-deck > li')
    .forEach((node) => {
      if (!(node instanceof HTMLElement) || node.dataset.kineticBound === '1') return;
      node.dataset.kineticBound = '1';
      node.addEventListener('pointerenter', (e) => {
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--fv-hover-origin', e.clientX - rect.left < rect.width / 2 ? 'left' : 'right');
        setPointerVars(node, e);
      });
      node.addEventListener('pointermove', (e) => setPointerVars(node, e));
      node.addEventListener('pointerleave', () => resetPointerVars(node));
    });

  root.querySelectorAll('.editorial-link, .link-arrow-hover, .fv-authority-cta, .hero-counter-reveal').forEach((node) => {
    if (!(node instanceof HTMLElement) || node.dataset.kineticBound === '1') return;
    node.dataset.kineticBound = '1';
    node.classList.add('fv-magnetic-link');
    node.addEventListener('pointermove', (e) => setPointerVars(node, e));
    node.addEventListener('pointerleave', () => resetPointerVars(node));
  });
}

/**
 * Scroll-Velocity-Reactive Marquee: boosts Web Animation playbackRate smoothly with scroll speed.
 */
function initVelocityMarquee() {
  if (prefersReducedMotion) return;
  const tracks = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.marquee-track')));
  if (!tracks.length) return;

  let smoothRate = 1;
  let raf = 0;

  const updateRate = () => {
    raf = 0;
    const boost = Math.min(2.6, Math.abs(scrollVelocitySample) * 0.14);
    const targetRate = 1 + boost;
    smoothRate += (targetRate - smoothRate) * 0.12;
    scrollVelocitySample *= 0.88;

    tracks.forEach((track) => {
      if (typeof track.getAnimations === 'function') {
        track.getAnimations().forEach((anim) => {
          try {
            anim.playbackRate = smoothRate;
          } catch {
            // ignore
          }
        });
      }
    });

    if (Math.abs(smoothRate - 1) > 0.015 || Math.abs(scrollVelocitySample) > 0.05) {
      raf = window.requestAnimationFrame(updateRate);
    } else {
      smoothRate = 1;
    }
  };

  const wake = () => {
    if (!raf) raf = window.requestAnimationFrame(updateRate);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!lenis) {
        scrollVelocitySample = Math.max(scrollVelocitySample, 4);
        wake();
      }
    },
    { passive: true }
  );

  // Hook into Lenis velocity updates via shared event
  window.addEventListener('fv:scrollvelocity', wake);
}

/**
 * Home sheets remain pure matte obsidian/paper; organic marine atmosphere lives exclusively
 * in Stage 02 Portal 3D (#portal-arte-inicio) and /arte.
 */
function initAmbientAtmospheres() {
  // Intentionally disabled on Home sheets for crisp Production Portugal editorial contrast.
}

/** @param {HTMLElement} container */
export function bindDynamicWorkRows(container) {
  if (!container) return;
  observeReveals(container);
  initMediaClipChoreography();
  initKineticHovers(container);
}

/** @param {HTMLElement} container */
export function bindDynamicMosaicCards(container) {
  if (!container) return;
  observeReveals(container);
  initMediaClipChoreography();
  initKineticHovers(container);
}

/* ============================================================================
   7. CUSTOM HOME EDITORIAL LOADER (#fv-home-loader)
   ============================================================================ */

export function initHomeLoader() {
  // Interactive viewfinder preloader (#fv-home-loader) is managed in src/app.js
}

/* ============================================================================
   8. TRANSICIÓN ENTRE PÁGINAS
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
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion = reducedMotionMq.matches;
  isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(500, 33);

  const root = document.documentElement;
  if (prefersReducedMotion) {
    root.classList.remove('js-motion');
  } else {
    root.classList.add('js-motion');
    if (!isCoarsePointer) {
      lenis = new Lenis({
        lerp: 0.088,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.05,
        syncTouch: false,
        prevent: (node) =>
          Boolean(node instanceof Element && node.closest('dialog, [data-lenis-prevent], .project-space')),
      });

      let lastHeaderY = -1;
      let lastTriggerY = -1;

      lenis.on('scroll', (/** @type {{ scroll: number; velocity?: number }} */ e) => {
        const scrollY = e.scroll ?? window.scrollY;
        const velocity = Math.abs(e.velocity || 0);
        scrollVelocitySample = Math.max(scrollVelocitySample, velocity);
        if (velocity > 0.1) window.dispatchEvent(new Event('fv:scrollvelocity'));

        if (Math.abs(scrollY - lastHeaderY) >= 0.25 || scrollY === 0) {
          lastHeaderY = scrollY;
          externalHeaderUpdater?.(scrollY);
        }

        if (Math.abs(scrollY - lastTriggerY) >= 0.5 || (velocity < 0.02 && scrollY !== lastTriggerY)) {
          lastTriggerY = scrollY;
          ScrollTrigger.update();
        }
      });

      gsap.ticker.add((time) => {
        lenis?.raf(time * 1000);
      });

      if (window.innerWidth < 768) {
        stopLenis();
      }
    }
  }

  reducedMotionMq.addEventListener?.('change', (ev) => {
    prefersReducedMotion = ev.matches;
    if (prefersReducedMotion) {
      root.classList.remove('js-motion');
      stopLenis();
      teardownParallaxBelowBreakpoint();
    } else {
      root.classList.add('js-motion');
      if (window.innerWidth >= 768) {
        startLenis();
        initStatementScrub();
        initCurtainDepthChoreography();
      }
      initKineticHovers(document);
    }
  });

  initHomeLoader();
  initStickyCurtains();
  initHeroReveal();
  initHeroHalftoneCards();
  initHeaderAndSectionTransitions();
  initFloatingPreviewController();
  initKineticHovers(document);
  initVelocityMarquee();
  initAmbientAtmospheres();
  initCurtainDepthChoreography();
  initStatementScrub();
  initPageTransitions();
  observeSections();
  initMediaClipChoreography();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      document.querySelectorAll('[data-reveal-lines], [data-split-lines]').forEach((node) => {
        if (node instanceof HTMLElement) {
          prepareDynamicSplitLines(node, true, node.classList.contains('is-revealed'));
        }
      });
      const changed = syncStickyCurtainOffsets();
      observeReveals(document);
      initMediaClipChoreography();
      initStatementScrub();
      initCurtainDepthChoreography();
      if (changed && (activeClipTriggers > 0 || parallaxTriggers.length > 0)) {
        ScrollTrigger.refresh();
      }
    });
  } else {
    observeReveals(document);
  }
}
