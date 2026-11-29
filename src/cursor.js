// @ts-check
import './cursor.css';

let initialized = false;

/**
 * Minimal dot + trailing ring custom cursor with contextual micro-labels.
 * Active exclusively on fine-pointer hover devices without prefers-reduced-motion.
 */
export function initCustomCursor() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reducedMotion) return;

  const root = document.documentElement;
  root.classList.add('fv-cursor-active');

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
  let ringScale = 1;
  let targetScale = 1;
  let visible = false;
  let rafId = 0;

  /** @param {Element | null} target */
  const resolveContext = (target) => {
    if (!target) {
      return { interactive: false, media: false, textInput: false, label: '', scale: 1 };
    }

    if (target.closest('input, textarea, select, [contenteditable="true"]')) {
      return { interactive: false, media: false, textInput: true, label: '', scale: 1 };
    }

    const customEl = target.closest('[data-cursor]');
    if (customEl) {
      const label = customEl.getAttribute('data-cursor') || '';
      const isMedia = Boolean(customEl.closest('.plate-frame, .mosaic-card, .media-frame, .video-poster-trigger, .work-row'));
      return { interactive: true, media: isMedia, textInput: false, label, scale: label ? 1.55 : 1.35 };
    }

    if (target.closest('.video-poster-trigger, [data-open-video]')) {
      return { interactive: true, media: true, textInput: false, label: 'Ver', scale: 1.5 };
    }

    if (target.closest('.plate-frame, .mosaic-card, [data-lightbox-index], #pInspectHero')) {
      return { interactive: true, media: true, textInput: false, label: 'Ampliar', scale: 1.55 };
    }

    if (target.closest('.work-row, [data-open-director], [data-open-gallery], .archive-tile, .chapter-card, #hudExplore, #hudBottomExplore')) {
      return { interactive: true, media: true, textInput: false, label: 'Explorar', scale: 1.55 };
    }

    const stageEl = target.closest('#stage, .project-space');
    if (stageEl) {
      if (stageEl.classList.contains('is-dragging')) {
        return { interactive: true, media: false, textInput: false, label: 'Arrastrar', scale: 1.3 };
      }
      if (stageEl.classList.contains('is-hover')) {
        return { interactive: true, media: true, textInput: false, label: 'Explorar', scale: 1.55 };
      }
      if (target.closest('#stage') && !target.closest('button, a')) {
        return { interactive: false, media: false, textInput: false, label: '', scale: 1 };
      }
    }

    if (target.closest('a[href], button:not(:disabled), [role="button"]')) {
      const btn = target.closest('a[href], button, [role="button"]');
      const href = btn?.getAttribute('href') || '';
      const isExternal = href.startsWith('http') || btn?.getAttribute('target') === '_blank';
      return {
        interactive: true,
        media: false,
        textInput: false,
        label: isExternal ? 'Abrir' : '',
        scale: isExternal ? 1.45 : 1.32,
      };
    }

    return { interactive: false, media: false, textInput: false, label: '', scale: 1 };
  };

  /** @param {Element | null} target */
  const applyContext = (target) => {
    const ctx = resolveContext(target);
    container.classList.toggle('is-interactive', ctx.interactive);
    container.classList.toggle('is-media', ctx.media);
    container.classList.toggle('is-text-input', ctx.textInput);

    if (ctx.label) {
      if (labelEl.textContent !== ctx.label) labelEl.textContent = ctx.label;
      container.classList.add('has-label');
    } else {
      container.classList.remove('has-label');
    }
    targetScale = ctx.scale;
  };

  const renderFrame = () => {
    rafId = 0;
    if (!visible) return;

    const dx = mouseX - ringX;
    const dy = mouseY - ringY;
    const ds = targetScale - ringScale;

    ringX += dx * 0.18;
    ringY += dy * 0.18;
    ringScale += ds * 0.18;

    dot.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0)`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) scale(${ringScale.toFixed(3)})`;
    labelEl.style.transform = `translate3d(${(ringX + 20).toFixed(1)}px, ${(ringY + 18).toFixed(1)}px, 0)`;

    if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25 || Math.abs(ds) > 0.005) {
      rafId = window.requestAnimationFrame(renderFrame);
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
        container.classList.add('is-visible');
      }

      const elUnder = e.target instanceof Element ? e.target : document.elementFromPoint(mouseX, mouseY);
      applyContext(elUnder);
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
      const elUnder = e.target instanceof Element ? e.target : document.elementFromPoint(mouseX, mouseY);
      applyContext(elUnder);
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
