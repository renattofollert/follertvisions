// @ts-check
import gsap from 'gsap';

/**
 * Non-blocking Preloader for Home (/)
 * Hard ceiling 1100ms via Promise.race, monotonic 00 -> 100 monospace counter,
 * 1px --accent-cyan progress bar, GSAP vertical curtain exit, and guaranteed
 * pointer-events: none + visibility: hidden cleanup.
 * @returns {Promise<{ skipped: boolean }>}
 */
export function initHomePreloader() {
  const loader = document.getElementById('fv-home-loader');
  if (!loader) {
    document.documentElement.classList.add('fv-home-ready');
    return Promise.resolve({ skipped: true });
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forceSkip = document.documentElement.classList.contains('fv-loader-skip');

  const finalizeHiddenState = () => {
    loader.style.pointerEvents = 'none';
    loader.style.visibility = 'hidden';
    loader.setAttribute('aria-hidden', 'true');
    loader.hidden = true;
    document.documentElement.classList.add('fv-home-ready');
    document.body.classList.add('fv-home-ready');
  };

  if (prefersReduced || forceSkip) {
    finalizeHiddenState();
    return Promise.resolve({ skipped: true });
  }

  const progressText = loader.querySelector('[data-loader-progress]');
  const progressBar = /** @type {HTMLElement | null} */ (loader.querySelector('[data-loader-bar]'));

  let currentPct = 0;
  let dismissed = false;
  let rafId = 0;

  const setProgress = (/** @type {number} */ pct) => {
    const clamped = Math.max(currentPct, Math.min(100, Math.round(pct)));
    currentPct = clamped;
    if (progressText) {
      progressText.textContent = clamped < 100 ? `${String(clamped).padStart(2, '0')}%` : '100%';
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${clamped / 100})`;
    }
  };

  setProgress(4);

  const sleep = (/** @type {number} */ ms) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));

  const fontsReady =
    document.fonts && document.fonts.ready
      ? document.fonts.ready.catch(() => {})
      : Promise.resolve();

  const firstPaintReady = new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

  const minVisualHold = sleep(520);
  const hardCeiling = sleep(1100);

  const startTime = performance.now();
  const tickProgress = (/** @type {number} */ now) => {
    if (dismissed) return;
    const elapsed = now - startTime;
    const eased = Math.min(94, 4 + (elapsed / 950) * 90);
    setProgress(eased);
    if (elapsed < 1080) {
      rafId = requestAnimationFrame(tickProgress);
    }
  };
  rafId = requestAnimationFrame(tickProgress);

  return new Promise((resolve) => {
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      if (rafId) cancelAnimationFrame(rafId);
      setProgress(100);

      loader.style.pointerEvents = 'none';
      gsap.to(loader, {
        yPercent: -100,
        duration: 0.56,
        ease: 'power3.inOut',
        onComplete: () => {
          finalizeHiddenState();
          resolve({ skipped: false });
        },
      });
    };

    const onKeyOrClick = (/** @type {KeyboardEvent | MouseEvent} */ e) => {
      if (e instanceof KeyboardEvent && !['Enter', 'Escape', ' '].includes(e.key)) return;
      dismiss();
    };
    loader.addEventListener('click', onKeyOrClick, { once: true });
    window.addEventListener('keydown', onKeyOrClick, { once: true });

    Promise.race([
      Promise.all([fontsReady, firstPaintReady, minVisualHold]),
      hardCeiling,
    ]).then(() => {
      window.removeEventListener('keydown', onKeyOrClick);
      dismiss();
    });

    // Hard safety net: never leave preloader blocking user input
    window.setTimeout(() => {
      if (!loader.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        finalizeHiddenState();
        resolve({ skipped: false });
      }
    }, 1850);
  });
}
