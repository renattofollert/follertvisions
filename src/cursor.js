// @ts-check
import './cursor.css';

let initialized = false;

/**
 * Minimal adaptive cursor for desktop fine pointers only.
 * - Uses strictly compositor transforms & opacity.
 * - No document-wide MutationObserver or per-frame elementFromPoint overhead.
 * - Adapts automatically over [data-surface="paper"] vs dark ink sections.
 */
export function initCustomCursor() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reducedMotion) return;

  document.documentElement.classList.add('fv-cursor-active');

  let container = document.getElementById('fv-cursor');
  if (!container) {
    container = document.createElement('div');
    container.id = 'fv-cursor';
    container.className = 'fv-cursor';
    container.setAttribute('aria-hidden', 'true');
    container.innerHTML = `
      <div class="fv-cursor__ring"></div>
      <div class="fv-cursor__dot"></div>
      <span class="fv-cursor__label"></span>
    `;
    document.body.appendChild(container);
  }

  const ring = /** @type {HTMLElement | null} */ (container.querySelector('.fv-cursor__ring'));
  const dot = /** @type {HTMLElement | null} */ (container.querySelector('.fv-cursor__dot'));
  const labelEl = /** @type {HTMLElement | null} */ (container.querySelector('.fv-cursor__label'));
  if (!ring || !dot || !labelEl) return;

  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;
  let labelX = -100;
  let labelY = -100;
  let ringScale = 1;
  let targetScale = 1;
  let visible = false;
  let rafId = 0;
  let lastRenderTime = 0;

  /** @param {Element | null} target */
  const resolveContext = (target) => {
    if (!target) {
      return { interactive: false, media: false, textInput: false, overFrame: false, onInk: false, label: '', scale: 1 };
    }

    const onInk = Boolean(target.closest('[data-surface="ink"], .arte-page')) && !target.closest('[data-surface="paper"]');

    if (target.closest('iframe, video[controls]')) {
      return { interactive: false, media: false, textInput: false, overFrame: true, onInk, label: '', scale: 1 };
    }

    if (target.closest('input, textarea, select, [contenteditable="true"]')) {
      return { interactive: false, media: false, textInput: true, overFrame: false, onInk, label: '', scale: 1 };
    }

    const customEl = target.closest('[data-cursor]');
    if (customEl) {
      const label = (customEl.getAttribute('data-cursor') || '').trim();
      const media = Boolean(customEl.closest('.work-card, .mosaic-card, .archive-tile, .fv-viewer__stage-img-btn'));
      return { interactive: true, media, textInput: false, overFrame: false, onInk, label, scale: label ? 1.44 : 1.24 };
    }

    if (target.closest('.work-card, .mosaic-card, .archive-tile, .fv-viewer__stage-img-btn')) {
      return { interactive: true, media: true, textInput: false, overFrame: false, onInk, label: 'Ver', scale: 1.44 };
    }

    if (target.closest('a[href], button:not(:disabled), [role="button"]')) {
      return { interactive: true, media: false, textInput: false, overFrame: false, onInk, label: '', scale: 1.24 };
    }

    return { interactive: false, media: false, textInput: false, overFrame: false, onInk, label: '', scale: 1 };
  };

  /** @param {Element | null} target */
  const applyContext = (target) => {
    const ctx = resolveContext(target);
    container.classList.toggle('is-interactive', ctx.interactive);
    container.classList.toggle('is-media', ctx.media);
    container.classList.toggle('is-text-input', ctx.textInput);
    container.classList.toggle('is-over-frame', ctx.overFrame);
    container.classList.toggle('is-on-ink', ctx.onInk);
    container.classList.toggle('has-label', Boolean(ctx.label));
    if (labelEl.textContent !== ctx.label) {
      labelEl.textContent = ctx.label;
    }
    targetScale = ctx.scale;
  };

  const renderFrame = (/** @type {number} */ now) => {
    rafId = 0;
    if (!visible) return;

    const dt = lastRenderTime ? Math.min(now - lastRenderTime, 64) : 16.666;
    lastRenderTime = now;
    const ringFollow = 1 - Math.pow(1 - 0.22, dt / 16.666);
    const labelFollow = 1 - Math.pow(1 - 0.14, dt / 16.666);

    const dx = mouseX - ringX;
    const dy = mouseY - ringY;
    const lx = mouseX - labelX;
    const ly = mouseY - labelY;
    const ds = targetScale - ringScale;

    ringX += dx * ringFollow;
    ringY += dy * ringFollow;
    labelX += lx * labelFollow;
    labelY += ly * labelFollow;
    ringScale += ds * ringFollow;

    dot.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0)`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) scale(${ringScale.toFixed(3)})`;
    labelEl.style.transform = `translate3d(${(labelX + 18).toFixed(1)}px, ${(labelY + 18).toFixed(1)}px, 0)`;

    if (
      Math.abs(dx) > 0.25 ||
      Math.abs(dy) > 0.25 ||
      Math.abs(lx) > 0.25 ||
      Math.abs(ly) > 0.25 ||
      Math.abs(ds) > 0.005
    ) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      lastRenderTime = 0;
    }
  };

  const schedule = () => {
    if (!rafId && visible) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
        labelX = mouseX;
        labelY = mouseY;
        container.classList.add('is-visible');
      }
      applyContext(e.target instanceof Element ? e.target : null);
      schedule();
    },
    { passive: true }
  );

  window.addEventListener(
    'pointerdown',
    () => {
      container.classList.add('is-down');
      targetScale = Math.max(0.84, targetScale * 0.88);
      schedule();
    },
    { passive: true }
  );

  window.addEventListener(
    'pointerup',
    (e) => {
      container.classList.remove('is-down');
      applyContext(e.target instanceof Element ? e.target : null);
      schedule();
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    visible = false;
    container.classList.remove('is-visible');
  });

  window.addEventListener('blur', () => {
    visible = false;
    container.classList.remove('is-visible');
  });
}
