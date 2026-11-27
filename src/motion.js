// @ts-check
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PRELOAD_KEY = 'fv_preloaded';

/** @type {Lenis | null} */
let lenis = null;
let lenisVelocity = 0;
let initialized = false;
let prefersReducedMotion = false;

/** @type {ScrollTrigger[]} */
let splitTriggers = [];
/** @type {ScrollTrigger[]} */
let dynamicWorkTriggers = [];
/** @type {ScrollTrigger[]} */
let dynamicMosaicTriggers = [];
/** @type {gsap.core.Tween[]} */
let dynamicMosaicTweens = [];

/** @type {((e: MouseEvent, work: any) => void) | null} */
let floatingShowHandler = null;
/** @type {((e: MouseEvent) => void) | null} */
let floatingMoveHandler = null;
/** @type {(() => void) | null} */
let floatingHideHandler = null;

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
  lenis.scrollTo(target, { duration: 1.15 });
}

export function refreshScrollTriggers() {
  if (prefersReducedMotion) return;
  ScrollTrigger.refresh();
}

/* ============================================================================
   1. PRELOADER + 2. HERO ENTRANCE
   ============================================================================ */
function playHeroEntrance() {
  const heroBg = document.querySelectorAll('.hero-bg-media');
  const heroLogo = document.querySelector('.hero-logo-reveal');
  const heroMeta = document.querySelectorAll('.hero-meta-reveal, .hero-caption-reveal, .hero-counter-reveal');
  const heroCards = document.querySelectorAll('.hero-nav-card');

  if (prefersReducedMotion) {
    gsap.set([heroBg, heroLogo, heroMeta, heroCards], { clearProps: 'all' });
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'power4.out' },
    onComplete: () => {
      gsap.set([heroBg, heroLogo, heroMeta, heroCards], { willChange: 'auto' });
    },
  });

  if (heroBg.length) {
    gsap.set(heroBg, { willChange: 'transform' });
    tl.fromTo(
      heroBg,
      { scale: 1.1 },
      { scale: 1, duration: 1.15, ease: 'power3.out' },
      0
    );
  }

  if (heroLogo) {
    gsap.set(heroLogo, { willChange: 'clip-path, transform' });
    tl.fromTo(
      heroLogo,
      { clipPath: 'inset(100% 0 0 0)', y: 18 },
      { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 0.9, ease: 'power4.out' },
      0.06
    );
  }

  if (heroMeta.length) {
    gsap.set(heroMeta, { willChange: 'transform, opacity' });
    tl.fromTo(
      heroMeta,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.72, stagger: 0.06, ease: 'power3.out' },
      0.18
    );
  }

  if (heroCards.length) {
    gsap.set(heroCards, { willChange: 'transform, opacity' });
    tl.fromTo(
      heroCards,
      { y: 22, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.72, stagger: 0.1, ease: 'power3.out' },
      0.28
    );
  }
}

function runPreloader() {
  const root = document.documentElement;
  const preloader = document.getElementById('site-preloader');
  const counterEl = document.getElementById('preloader-counter');
  const logoMask = document.getElementById('preloader-logo-mask');

  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(PRELOAD_KEY) === '1';
  } catch {
    alreadySeen = false;
  }

  const finishImmediate = () => {
    root.classList.remove('js-preloader');
    if (preloader) preloader.style.display = 'none';
    playHeroEntrance();
  };

  if (prefersReducedMotion || alreadySeen || !preloader || !root.classList.contains('js-preloader')) {
    finishImmediate();
    return;
  }

  if (lenis) lenis.stop();

  const counterState = { val: 0 };
  const tl = gsap.timeline({
    onComplete: () => {
      try {
        sessionStorage.setItem(PRELOAD_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      root.classList.remove('js-preloader');
      preloader.style.display = 'none';
      if (lenis) lenis.start();
    },
  });

  if (logoMask) {
    gsap.set(logoMask, { willChange: 'clip-path' });
    tl.fromTo(
      logoMask,
      { clipPath: 'inset(100% 0 0 0)' },
      { clipPath: 'inset(0% 0 0 0)', duration: 1.15, ease: 'power3.out' },
      0.08
    );
  }

  tl.to(
    counterState,
    {
      val: 100,
      duration: 1.2,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (counterEl) {
          counterEl.textContent = String(Math.min(100, Math.round(counterState.val))).padStart(2, '0');
        }
      },
    },
    0.08
  );

  gsap.set(preloader, { willChange: 'transform' });
  tl.to(
    preloader,
    {
      yPercent: -100,
      duration: 0.62,
      ease: 'power4.inOut',
      onStart: () => {
        playHeroEntrance();
      },
    },
    1.62
  );
}

/* ============================================================================
   2B. OUTLINE WORD PARALLAX (HERO & SECTIONS — DESKTOP ONLY)
   ============================================================================ */
function initOutlineParallax() {
  const mm = gsap.matchMedia();

  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    const heroSection = document.querySelector('.hero-section');
    const heroWord = document.getElementById('hero-outline-word');

    if (heroSection && heroWord) {
      gsap.fromTo(
        heroWord,
        { x: 0 },
        {
          x: -160,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    document.querySelectorAll('[data-outline-parallax]').forEach((el) => {
      const speed = parseFloat(el.getAttribute('data-outline-parallax') || '0.12');
      const shift = Math.max(-150, Math.min(150, speed * 900));
      const section = el.closest('section') || el;

      gsap.fromTo(
        el,
        { x: -shift * 0.5 },
        {
          x: shift * 0.5,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    });
  });
}

/* ============================================================================
   3. SPLIT-LINES MASKED REVEAL + 4. STATEMENT WORD SCRUB
   ============================================================================ */
/**
 * Builds word-tokenized spans preserving inner inline class wrappers (e.g. .statement-outline).
 * @param {HTMLElement} el
 * @param {boolean} isStatementScrub
 */
function buildVisualLineTokens(el, isStatementScrub) {
  if (!el.dataset.rawHtml) {
    el.dataset.rawHtml = el.innerHTML;
  } else {
    el.innerHTML = el.dataset.rawHtml;
  }

  /** @type {{ html: string; text: string }[]} */
  const tokens = [];

  /**
   * @param {Node} node
   * @param {string} activeClass
   * @param {boolean} lockAccent
   */
  const walk = (node, activeClass, lockAccent) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const raw = node.textContent || '';
      const parts = raw.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part || /^\s+$/.test(part)) return;
        const wordClass = isStatementScrub && !lockAccent ? 'statement-word' : 'fv-split-word';
        const mergedClass = activeClass ? `${wordClass} ${activeClass}` : wordClass;
        const safe = part
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        tokens.push({
          html: `<span class="${mergedClass}" style="display:inline-block">${safe}</span>`,
          text: part,
        });
      });
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = /** @type {HTMLElement} */ (node);
      if (elem.tagName === 'BR') {
        tokens.push({ html: '<br>', text: '\n' });
        return;
      }
      const cls = elem.getAttribute('class') || '';
      const combined = activeClass ? `${activeClass} ${cls}`.trim() : cls;
      const shouldLock = lockAccent || cls.includes('text-[#FF6A1A]');
      Array.from(elem.childNodes).forEach((child) => walk(child, combined, shouldLock));
    }
  };

  Array.from(el.childNodes).forEach((child) => walk(child, '', false));

  // Render inline tokens temporarily to measure visual line breaks post-font-load
  el.innerHTML = tokens
    .map((t, i) => (t.text === '\n' ? '<br data-line-break="true">' : (i > 0 && tokens[i - 1].text !== '\n' ? ' ' : '') + t.html))
    .join('');

  const wordEls = /** @type {HTMLElement[]} */ (Array.from(el.children).filter((c) => c.tagName !== 'BR'));
  if (!wordEls.length) return;

  const computedSize = parseFloat(window.getComputedStyle(el).fontSize || '32');
  const lineTolerance = Math.max(4, computedSize * 0.28);

  /** @type {HTMLElement[][]} */
  const lines = [];
  /** @type {HTMLElement[]} */
  let currentLine = [];
  let currentTop = wordEls[0].getBoundingClientRect().top;

  wordEls.forEach((wordEl) => {
    const prev = wordEl.previousElementSibling;
    const forcedBreak = Boolean(prev && prev.getAttribute('data-line-break') === 'true');
    const top = wordEl.getBoundingClientRect().top;

    if (forcedBreak || (currentLine.length && Math.abs(top - currentTop) > lineTolerance)) {
      lines.push(currentLine);
      currentLine = [wordEl];
      currentTop = top;
    } else {
      currentLine.push(wordEl);
    }
  });
  if (currentLine.length) lines.push(currentLine);

  const fragment = document.createDocumentFragment();
  lines.forEach((lineWords) => {
    const mask = document.createElement('span');
    mask.className = 'split-line-mask';

    const inner = document.createElement('span');
    inner.className = 'split-line-inner';

    lineWords.forEach((w, idx) => {
      if (idx > 0) inner.appendChild(document.createTextNode(' '));
      inner.appendChild(w);
    });

    mask.appendChild(inner);
    fragment.appendChild(mask);
  });

  el.innerHTML = '';
  el.appendChild(fragment);
}

function setupSplitLinesAndStatementScrub() {
  splitTriggers.forEach((st) => st.kill());
  splitTriggers = [];

  const splitEls = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('[data-split-lines]')));
  if (!splitEls.length) return;

  splitEls.forEach((el) => {
    const isStatement = el.hasAttribute('data-statement-scrub');
    buildVisualLineTokens(el, isStatement);

    const lineInners = /** @type {HTMLElement[]} */ (Array.from(el.querySelectorAll('.split-line-inner')));
    const alreadyRevealed = el.dataset.revealed === '1';

    if (prefersReducedMotion || alreadyRevealed) {
      gsap.set(lineInners, { yPercent: 0, opacity: 1 });
    } else if (lineInners.length) {
      gsap.set(lineInners, { yPercent: 105, opacity: 0 });
      const triggerEl = el.closest('section') || el;
      const tween = gsap.to(lineInners, {
        yPercent: 0,
        opacity: 1,
        duration: 0.9,
        ease: 'power4.out',
        stagger: 0.08,
        scrollTrigger: {
          trigger: triggerEl,
          start: 'top 84%',
          once: true,
          onEnter: () => {
            el.dataset.revealed = '1';
            gsap.set(lineInners, { willChange: 'transform, opacity' });
          },
        },
        onComplete: () => {
          gsap.set(lineInners, { willChange: 'auto' });
        },
      });
      if (tween.scrollTrigger) splitTriggers.push(tween.scrollTrigger);
    }

    // 4. Statement sequential word highlight scrub (#8A8A85 -> #080808)
    if (isStatement) {
      const solidWords = /** @type {HTMLElement[]} */ (
        Array.from(el.querySelectorAll('.statement-word:not(.statement-outline)'))
      );
      const outlineWords = /** @type {HTMLElement[]} */ (
        Array.from(el.querySelectorAll('.statement-word.statement-outline'))
      );
      const allWords = /** @type {HTMLElement[]} */ (Array.from(el.querySelectorAll('.statement-word')));
      const section = el.closest('section') || el;

      if (prefersReducedMotion) {
        gsap.set(solidWords, { color: '#080808' });
        gsap.set(outlineWords, { webkitTextStrokeColor: '#080808' });
        return;
      }

      if (allWords.length) {
        const scrubTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            end: 'bottom 44%',
            scrub: 0.45,
          },
        });

        allWords.forEach((word, index) => {
          const isOutline = word.classList.contains('statement-outline');
          scrubTl.to(
            word,
            isOutline
              ? { webkitTextStrokeColor: '#080808', duration: 0.3, ease: 'none' }
              : { color: '#080808', duration: 0.3, ease: 'none' },
            index * 0.06
          );
        });

        if (scrubTl.scrollTrigger) splitTriggers.push(scrubTl.scrollTrigger);
      }
    }
  });
}

function initTypographyPipeline() {
  let lastWidth = window.innerWidth;
  let resizeTimer = 0;

  const runAfterFonts = () => {
    setupSplitLinesAndStatementScrub();
    ScrollTrigger.refresh();
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(runAfterFonts);
  } else {
    runAfterFonts();
  }

  window.addEventListener(
    'resize',
    () => {
      const nextWidth = window.innerWidth;
      if (Math.abs(nextWidth - lastWidth) < 2) return;
      lastWidth = nextWidth;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setupSplitLinesAndStatementScrub();
        ScrollTrigger.refresh();
      }, 220);
    },
    { passive: true }
  );
}

/* ============================================================================
   5. HEADER ADAPTIVE THEME, SCROLL PROGRESS, SECTION SWEEP & GENERIC REVEALS
   ============================================================================ */
/** @type {((scrollPos: number) => void) | null} */
let externalHeaderUpdater = null;

function initHeaderAndSections() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const progressBar = document.getElementById('scroll-progress');
  const themedSections = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll('[data-header-theme]'))
  );
  const navLinks = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.nav-spy-link')));

  let lastY = window.scrollY;
  let isHidden = false;
  let currentActiveTheme = 'dark';

  const applyHeaderTheme = (/** @type {string} */ theme, /** @type {number} */ scrollY) => {
    if (!header) return;
    const isMenuOpen = Boolean(toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true');
    if (isMenuOpen || scrollY <= 40) {
      header.classList.remove('header-theme-light', 'header-theme-orange');
      return;
    }
    header.classList.toggle('header-theme-light', theme === 'light');
    header.classList.toggle('header-theme-orange', theme === 'orange');
  };

  const detectThemeAtTopProbe = () => {
    const probeY = 36;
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
    header.classList.toggle('is-scrolled', Boolean(isMenuOpen || scrollY > 40));

    currentActiveTheme = detectThemeAtTopProbe();
    applyHeaderTheme(currentActiveTheme, scrollY);

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (scrollY < 180) {
      navLinks.forEach((link) => link.classList.remove('is-active'));
    }

    if (isMenuOpen || scrollY <= 80) {
      if (isHidden) {
        header.classList.remove('nav-hidden');
        isHidden = false;
      }
      lastY = scrollY;
      return;
    }

    const diff = scrollY - lastY;
    if (diff > 12 && !isHidden && scrollY > 120) {
      header.classList.add('nav-hidden');
      isHidden = true;
    } else if (diff < -8 && isHidden) {
      header.classList.remove('nav-hidden');
      isHidden = false;
    }
    lastY = scrollY;
  };

  externalHeaderUpdater = updateHeaderState;
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      requestAnimationFrame(() => updateHeaderState(window.scrollY));
    });
  }

  // Fallback ScrollTrigger updates for theme transitions + reduced-motion path where Lenis is off
  themedSections.forEach((sec) => {
    const theme = sec.getAttribute('data-header-theme') || 'dark';
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 36px',
      end: 'bottom 36px',
      onEnter: () => {
        currentActiveTheme = theme;
        applyHeaderTheme(theme, window.scrollY);
      },
      onEnterBack: () => {
        currentActiveTheme = theme;
        applyHeaderTheme(theme, window.scrollY);
      },
    });
  });

  if (prefersReducedMotion || !lenis) {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: () => updateHeaderState(window.scrollY),
    });
  }
  updateHeaderState(window.scrollY);

  // Active section spy via ScrollTrigger
  ['audiovisual', 'perfil', 'contacto'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const setSpy = () => {
      if (window.scrollY < 180) return;
      navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('data-nav-target') === id));
    };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 42%',
      end: 'bottom 42%',
      onEnter: setSpy,
      onEnterBack: setSpy,
    });
  });

  // Left-to-right 0.6s section top border sweep + pause offscreen CSS textures (grain & contact drift)
  document.querySelectorAll('.section-border-sweep').forEach((sec) => {
    if (prefersReducedMotion) {
      sec.classList.add('is-inview');
      return;
    }
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 86%',
      once: true,
      onEnter: () => sec.classList.add('is-inview'),
    });
  });

  document.querySelectorAll('.hero-section, .dark-film-grain, .orange-purple-gradient').forEach((el) => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: () => el.classList.remove('is-animation-paused'),
      onEnterBack: () => el.classList.remove('is-animation-paused'),
      onLeave: () => el.classList.add('is-animation-paused'),
      onLeaveBack: () => el.classList.add('is-animation-paused'),
    });
  });

  // Generic reveal items (batch)
  const revealEls = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.reveal-item')));
  if (revealEls.length) {
    if (prefersReducedMotion) {
      gsap.set(revealEls, { opacity: 1, y: 0 });
    } else {
      ScrollTrigger.batch(revealEls, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) => {
          gsap.set(batch, { willChange: 'transform, opacity' });
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.72,
            ease: 'power3.out',
            stagger: 0.08,
            onComplete: () => gsap.set(batch, { willChange: 'auto' }),
          });
        },
      });
    }
  }

  // Perfil staggered list items
  const perfilGroup = document.querySelector('.perfil-stagger-group');
  const perfilItems = Array.from(document.querySelectorAll('.perfil-stagger-item'));
  if (perfilGroup && perfilItems.length) {
    if (prefersReducedMotion) {
      gsap.set(perfilItems, { opacity: 1, y: 0 });
    } else {
      gsap.to(perfilItems, {
        opacity: 1,
        y: 0,
        duration: 0.78,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: {
          trigger: perfilGroup,
          start: 'top 82%',
          once: true,
          onEnter: () => gsap.set(perfilItems, { willChange: 'transform, opacity' }),
        },
        onComplete: () => gsap.set(perfilItems, { willChange: 'auto' }),
      });
    }
  }

  // Perfil arch portrait clip reveal
  const perfilClip = document.querySelector('#perfil .media-clip-reveal');
  if (perfilClip) {
    const img = perfilClip.querySelector('img');
    if (prefersReducedMotion) {
      gsap.set(perfilClip, { clipPath: 'inset(0% 0 0 0)' });
      if (img) gsap.set(img, { scale: 1 });
    } else {
      ScrollTrigger.create({
        trigger: perfilClip,
        start: 'top 86%',
        once: true,
        onEnter: () => {
          gsap.set(perfilClip, { willChange: 'clip-path' });
          gsap.to(perfilClip, {
            clipPath: 'inset(0% 0 0 0)',
            duration: 0.9,
            ease: 'power4.out',
            onComplete: () => gsap.set(perfilClip, { willChange: 'auto' }),
          });
          if (img) {
            gsap.set(img, { willChange: 'transform' });
            gsap.to(img, {
              scale: 1,
              duration: 1.05,
              ease: 'power3.out',
              onComplete: () => gsap.set(img, { willChange: 'auto' }),
            });
          }
        },
      });
    }
  }

  // Contacto / footer actions reveal
  const footerActions = document.querySelector('.footer-actions');
  const contactSection = document.getElementById('contacto');
  if (footerActions && contactSection) {
    if (prefersReducedMotion) {
      gsap.set(footerActions, { opacity: 1, y: 0 });
    } else {
      gsap.to(footerActions, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: contactSection,
          start: 'top 76%',
          once: true,
          onEnter: () => gsap.set(footerActions, { willChange: 'transform, opacity' }),
        },
        onComplete: () => gsap.set(footerActions, { willChange: 'auto' }),
      });
    }
  }
}

/* ============================================================================
   6. TRABAJO FLOATING PREVIEW (gsap.quickTo) & DYNAMIC WORK ROWS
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

  let cachedW = 320;
  let cachedH = 220;
  let cachedWinW = window.innerWidth;
  let cachedWinH = window.innerHeight;
  let isActive = false;

  const measureBox = () => {
    cachedWinW = window.innerWidth;
    cachedWinH = window.innerHeight;
    cachedW = floatingPreview.offsetWidth || 320;
    cachedH = floatingPreview.offsetHeight || 220;
  };
  window.addEventListener('resize', measureBox, { passive: true });

  const xTo = gsap.quickTo(floatingPreview, 'x', { duration: 0.34, ease: 'power3.out' });
  const yTo = gsap.quickTo(floatingPreview, 'y', { duration: 0.34, ease: 'power3.out' });

  const computeCoords = (/** @type {MouseEvent} */ event) => {
    const minRightSideX = Math.round(cachedWinW * 0.58);
    const tx = Math.min(cachedWinW - cachedW - 24, Math.max(minRightSideX, event.clientX + 32));
    const ty = Math.max(90, Math.min(cachedWinH - cachedH - 24, event.clientY - cachedH * 0.45));
    return { tx, ty };
  };

  floatingShowHandler = (/** @type {MouseEvent} */ event, /** @type {any} */ work) => {
    if (!isDesktopPointer()) return;

    floatingFrame.className =
      work.orientation === '9:16'
        ? 'relative aspect-[9/14] max-h-[300px] w-full overflow-hidden bg-[#080808]'
        : 'relative aspect-video w-full overflow-hidden bg-[#080808]';

    floatingImg.src = work.optimizedCover || work.cover;
    floatingImg.alt = work.title;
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
      gsap.set(floatingPreview, { x: tx, y: ty, willChange: 'transform, opacity' });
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
    gsap.set(floatingPreview, { willChange: 'auto' });
    if (floatingVideo) {
      floatingVideo.pause();
      floatingVideo.removeAttribute('src');
      floatingVideo.classList.add('hidden');
    }
  };

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (Math.abs(self.getVelocity()) > 120 && isActive) {
        floatingHideHandler?.();
      }
    },
  });
}

/**
 * Triggers floating preview show/move/hide from row events inside app.js.
 * @param {'show' | 'move' | 'hide'} action
 * @param {MouseEvent | null} [event]
 * @param {any} [workPayload]
 */
export function triggerFloatingPreview(action, event = null, workPayload = null) {
  if (action === 'show' && event && workPayload) floatingShowHandler?.(event, workPayload);
  else if (action === 'move' && event) floatingMoveHandler?.(event);
  else if (action === 'hide') floatingHideHandler?.();
}

/**
 * Binds GSAP ScrollTrigger clip reveals for dynamically rendered work rows (#works-index).
 * @param {HTMLElement} container
 */
export function bindDynamicWorkRows(container) {
  dynamicWorkTriggers.forEach((st) => st.kill());
  dynamicWorkTriggers = [];
  if (!container) return;

  const clips = Array.from(container.querySelectorAll('.media-clip-reveal'));
  if (!clips.length) return;

  if (prefersReducedMotion) {
    clips.forEach((clip) => {
      gsap.set(clip, { clipPath: 'inset(0% 0 0 0)' });
      const img = clip.querySelector('img');
      if (img) gsap.set(img, { scale: 1 });
    });
    return;
  }

  clips.forEach((clip) => {
    const img = clip.querySelector('img');
    const st = ScrollTrigger.create({
      trigger: clip,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(clip, {
          clipPath: 'inset(0% 0 0 0)',
          duration: 0.8,
          ease: 'power4.out',
        });
        if (img) {
          gsap.to(img, {
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
          });
        }
      },
    });
    dynamicWorkTriggers.push(st);
  });
}

/* ============================================================================
   7. ARCHIVO FOTO MOSAIC (SCRUBBED CLIP-PATH + 1.15->1 ZOOM + ±6% PARALLAX)
   ============================================================================ */
/**
 * Binds scrubbed clip-path + 1.15->1 zoom + ±6% desktop internal parallax on mosaic frames.
 * Safely kills previous triggers first to prevent leaks on re-renders.
 * @param {HTMLElement} container
 */
export function bindDynamicMosaicCards(container) {
  dynamicMosaicTweens.forEach((tw) => tw.kill());
  dynamicMosaicTweens = [];
  dynamicMosaicTriggers.forEach((st) => st.kill());
  dynamicMosaicTriggers = [];

  if (!container) return;
  const frames = /** @type {HTMLElement[]} */ (Array.from(container.querySelectorAll('.mosaic-media-frame')));
  if (!frames.length) return;

  if (prefersReducedMotion) {
    frames.forEach((frame) => {
      gsap.set(frame, { clipPath: 'inset(0% 0 0 0)' });
      const img = frame.querySelector('img');
      if (img) gsap.set(img, { scale: 1, yPercent: 0 });
    });
    return;
  }

  const isDesktop = window.innerWidth >= 768;

  frames.forEach((frame) => {
    const img = frame.querySelector('.mosaic-img');

    const clipTween = gsap.fromTo(
      frame,
      { clipPath: 'inset(100% 0 0 0)' },
      {
        clipPath: 'inset(0% 0 0 0)',
        ease: 'none',
        scrollTrigger: {
          trigger: frame,
          start: 'top 96%',
          end: 'top 56%',
          scrub: 0.55,
          onToggle: (self) => {
            frame.style.willChange = self.isActive ? 'clip-path' : 'auto';
          },
        },
      }
    );
    dynamicMosaicTweens.push(clipTween);
    if (clipTween.scrollTrigger) dynamicMosaicTriggers.push(clipTween.scrollTrigger);

    if (img) {
      const zoomTween = gsap.fromTo(
        img,
        { scale: 1.15 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: frame,
            start: 'top 96%',
            end: 'top 50%',
            scrub: 0.55,
            onToggle: (self) => {
              /** @type {HTMLElement} */ (img).style.willChange = self.isActive ? 'transform' : 'auto';
            },
          },
        }
      );
      dynamicMosaicTweens.push(zoomTween);
      if (zoomTween.scrollTrigger) dynamicMosaicTriggers.push(zoomTween.scrollTrigger);

      if (isDesktop) {
        const parallaxTween = gsap.fromTo(
          img,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
        dynamicMosaicTweens.push(parallaxTween);
        if (parallaxTween.scrollTrigger) dynamicMosaicTriggers.push(parallaxTween.scrollTrigger);
      } else {
        gsap.set(img, { yPercent: 0 });
      }
    }
  });
}

/* ============================================================================
   8. LENIS-VELOCITY REACTIVE OUTLINE MARQUEE (PAUSED OFFSCREEN)
   ============================================================================ */
function initMarquee() {
  const section = document.querySelector('.outline-marquee-section');
  const track = /** @type {HTMLElement | null} */ (document.querySelector('.marquee-track'));
  if (!section || !track || prefersReducedMotion) return;

  let progress = 0;
  let speedMultiplier = 1;
  let inView = false;
  let hovered = false;

  const baseRatePerSec = 1 / 52; // ~52s full loop at idle

  const tween = gsap.to(track, {
    xPercent: -50,
    ease: 'none',
    duration: 1,
    paused: true,
  });

  section.addEventListener('mouseenter', () => {
    hovered = true;
  });
  section.addEventListener('mouseleave', () => {
    hovered = false;
  });

  ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onEnter: () => {
      inView = true;
      track.style.willChange = 'transform';
    },
    onEnterBack: () => {
      inView = true;
      track.style.willChange = 'transform';
    },
    onLeave: () => {
      inView = false;
      track.style.willChange = 'auto';
    },
    onLeaveBack: () => {
      inView = false;
      track.style.willChange = 'auto';
    },
  });

  const isMobile = () => window.innerWidth < 768;

  gsap.ticker.add((_time, deltaMs) => {
    if (!inView || hovered || document.hidden) return;
    const dt = Math.min(0.05, deltaMs / 1000);

    // Direction & speed react smoothly to Lenis scroll velocity (calm on mobile)
    const velocityBoost = isMobile()
      ? Math.max(-1.6, Math.min(2.0, lenisVelocity * 0.04))
      : Math.max(-5.5, Math.min(5.5, lenisVelocity * 0.12));
    const targetSpeed = Math.abs(lenisVelocity) > 0.2 ? 1 + velocityBoost : 1;

    speedMultiplier += (targetSpeed - speedMultiplier) * 0.1;
    progress = (progress + dt * baseRatePerSec * speedMultiplier) % 1;
    if (progress < 0) progress += 1;

    tween.progress(progress);
  });
}

/* ============================================================================
   10. CUSTOM CURSOR (gsap.quickTo, FINE POINTER ONLY)
   ============================================================================ */
function initCustomCursor() {
  const cursor = document.getElementById('custom-cursor');
  if (!cursor) return;

  const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isFine || prefersReducedMotion) {
    cursor.style.display = 'none';
    return;
  }

  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power3.out' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power3.out' });
  const scaleTo = gsap.quickTo(cursor, 'scale', { duration: 0.2, ease: 'power3.out' });

  const interactiveSelector = 'a, button, [role="button"], .work-row, .mosaic-card, .hero-nav-card, input, select';
  let hasMoved = false;

  document.addEventListener(
    'mousemove',
    (event) => {
      if (!hasMoved) {
        hasMoved = true;
        gsap.set(cursor, { x: event.clientX, y: event.clientY, scale: 1 });
        cursor.classList.add('is-visible');
      } else {
        xTo(event.clientX);
        yTo(event.clientY);
      }
      const target = /** @type {Element | null} */ (event.target);
      scaleTo(target && target.closest(interactiveSelector) ? 2.8 : 1);
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });
}

/* ============================================================================
   12. PAGE TRANSITIONS (VIEW TRANSITIONS API + #080808 CURTAIN FALLBACK)
   ============================================================================ */
export function initPageTransitions() {
  const curtain = document.getElementById('page-transition-curtain');
  const resetCurtain = () => {
    if (!curtain) return;
    curtain.classList.remove('is-active');
    gsap.set(curtain, { yPercent: -100, willChange: 'auto' });
  };

  resetCurtain();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) resetCurtain();
  });

  const supportsCrossDocVT = 'onpagereveal' in window;
  if (prefersReducedMotion || supportsCrossDocVT || !curtain) return;

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const link = /** @type {HTMLAnchorElement | null} */ (
      /** @type {Element | null} */ (event.target)?.closest('a[href]')
    );
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;

    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    let url;
    try {
      url = new URL(link.href, window.location.origin);
    } catch {
      return;
    }

    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;

    event.preventDefault();
    curtain.classList.add('is-active');
    gsap.set(curtain, { willChange: 'transform' });
    gsap.fromTo(
      curtain,
      { yPercent: -100 },
      {
        yPercent: 0,
        duration: 0.48,
        ease: 'power4.inOut',
        onComplete: () => {
          window.location.href = url.href;
        },
      }
    );
  });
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
    root.classList.remove('js-motion', 'js-preloader');
  } else {
    root.classList.add('js-motion');
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });

    lenis.on('scroll', (/** @type {{ scroll: number; velocity: number }} */ e) => {
      lenisVelocity = e.velocity || 0;
      ScrollTrigger.update();
      externalHeaderUpdater?.(e.scroll ?? window.scrollY);
    });

    gsap.ticker.add((time) => {
      lenis?.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  runPreloader();
  initOutlineParallax();
  initTypographyPipeline();
  initHeaderAndSections();
  initFloatingPreviewController();
  initMarquee();
  initCustomCursor();
  initPageTransitions();
}
