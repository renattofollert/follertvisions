// @ts-check
import './cursor.css';

let initialized = false;

/**
 * Global custom studio cursor: minimal square dot + lagging hairline frame + bracketed micro-labels.
 * - Works consistently across /, /archivo, /arte, /portafolio, and inside native <dialog> top-layers.
 * - Automatically adapts polarity over #080808 dark and #F2F2EE light surfaces.
 * - Strictly disabled on touch/coarse pointers and prefers-reduced-motion.
 */
export function initCustomCursor() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const noHover = window.matchMedia('(hover: none)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || noHover || reducedMotion) return;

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

  /**
   * Re-parent cursor inside the topmost open <dialog> so it renders inside the browser's Top Layer,
   * and restore to document.body once all modals close.
   */
  const syncTopLayerHost = () => {
    if (!container) return;
    const openDialogs = Array.from(document.querySelectorAll('dialog[open]'));
    const topDialog = openDialogs[openDialogs.length - 1];
    const targetHost = topDialog instanceof HTMLElement ? topDialog : document.body;
    if (targetHost && container.parentElement !== targetHost) {
      targetHost.appendChild(container);
    }
  };

  if (typeof MutationObserver === 'function') {
    const dialogObserver = new MutationObserver(() => syncTopLayerHost());
    dialogObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['open'],
      subtree: true,
      childList: true,
    });
  }
  syncTopLayerHost();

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
  let currentLabelText = '';
  let labelRevealFrame = 0;

  /** @param {string} nextText */
  const setAnimatedLabel = (nextText) => {
    if (!nextText) {
      currentLabelText = '';
      cancelAnimationFrame(labelRevealFrame);
      labelRevealFrame = 0;
      container.classList.remove('has-label', 'is-label-revealed');
      return;
    }

    container.classList.add('has-label');
    if (currentLabelText === nextText) return;
    currentLabelText = nextText;

    cancelAnimationFrame(labelRevealFrame);
    container.classList.remove('is-label-revealed');

    const frag = document.createDocumentFragment();
    Array.from(nextText).forEach((ch, idx) => {
      const wrap = document.createElement('span');
      wrap.className = 'fv-cursor-char';
      const inner = document.createElement('span');
      inner.style.setProperty('--char-i', String(idx));
      inner.textContent = ch === ' ' ? '\u00A0' : ch;
      wrap.appendChild(inner);
      frag.appendChild(wrap);
    });
    labelEl.replaceChildren(frag);

    labelRevealFrame = requestAnimationFrame(() => {
      labelRevealFrame = requestAnimationFrame(() => {
        labelRevealFrame = 0;
        container.classList.add('is-label-revealed');
      });
    });
  };

  /** @param {Element | null} target */
  const detectLightSurface = (target) => {
    if (!target) return false;
    if (document.body.classList.contains('arte-page')) {
      return root.classList.contains('theme-day') && Boolean(target.closest('.project-space, .loupe'));
    }
    if (document.body.classList.contains('pf-body')) {
      return !root.classList.contains('dark');
    }
    const explicitDark = target.closest('.hero-section, #audiovisual, .outline-marquee-section, #perfil, .fv-footer');
    const explicitLight = target.closest('#statement, #fotografia, #contacto, .fv-surface-paper, .header-theme-light');
    if (explicitLight) {
      return !root.classList.contains('theme-day') ? true : false;
    }
    if (explicitDark) {
      return root.classList.contains('theme-day');
    }
    if (target.closest('dialog')) {
      return root.classList.contains('theme-day');
    }
    return root.classList.contains('theme-day');
  };

  /** @param {Element | null} target */
  const resolveContext = (target) => {
    if (!target) {
      return { interactive: false, media: false, textInput: false, overFrame: false, label: '', scale: 1 };
    }

    if (target.closest('iframe, video[controls]')) {
      return { interactive: false, media: false, textInput: false, overFrame: true, label: '', scale: 1 };
    }

    if (target.closest('input, textarea, select, [contenteditable="true"]')) {
      return { interactive: false, media: false, textInput: true, overFrame: false, label: '', scale: 1 };
    }

    const customEl = target.closest('[data-cursor]');
    if (customEl) {
      const raw = (customEl.getAttribute('data-cursor') || '').trim();
      const isMedia = Boolean(
        customEl.closest('.plate-frame, .mosaic-card, .media-frame, .video-poster-trigger, .work-row, .work-card, .pf-work')
      );
      return {
        interactive: true,
        media: isMedia,
        textInput: false,
        overFrame: false,
        label: raw ? `[ ${raw} ]` : '',
        scale: raw ? 1.55 : 1.32,
      };
    }

    if (target.closest('.video-poster-trigger, [data-open-video]')) {
      return { interactive: true, media: true, textInput: false, overFrame: false, label: '[ Ver ]', scale: 1.5 };
    }

    if (target.closest('.plate-frame, .mosaic-card, [data-lightbox-index], #pInspectHero, #viewer-img, #lightbox-image, #loupeImg')) {
      return { interactive: true, media: true, textInput: false, overFrame: false, label: '[ Ampliar ]', scale: 1.55 };
    }

    if (
      target.closest(
        '.work-row, .work-card, [data-open-director], [data-open-gallery], .archive-tile, .chapter-card, #hudExplore, #hudBottomExplore, .hero-nav-card, .pf-work'
      )
    ) {
      return { interactive: true, media: true, textInput: false, overFrame: false, label: '[ Explorar ]', scale: 1.55 };
    }

    const stageEl = target.closest('#stage, .project-space');
    if (stageEl) {
      if (stageEl.classList.contains('is-dragging')) {
        return { interactive: true, media: false, textInput: false, overFrame: false, label: '[ Arrastrar ]', scale: 1.3 };
      }
      if (stageEl.classList.contains('is-hover')) {
        return { interactive: true, media: true, textInput: false, overFrame: false, label: '[ Explorar ]', scale: 1.55 };
      }
      if (target.closest('#stage') && !target.closest('button, a')) {
        return { interactive: false, media: false, textInput: false, overFrame: false, label: '', scale: 1 };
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
        overFrame: false,
        label: isExternal ? '[ Abrir ]' : '',
        scale: isExternal ? 1.42 : 1.3,
      };
    }

    return { interactive: false, media: false, textInput: false, overFrame: false, label: '', scale: 1 };
  };

  /** @param {Element | null} target */
  const applyContext = (target) => {
    const ctx = resolveContext(target);
    container.classList.toggle('is-interactive', ctx.interactive);
    container.classList.toggle('is-media', ctx.media);
    container.classList.toggle('is-text-input', ctx.textInput);
    container.classList.toggle('is-over-frame', ctx.overFrame);
    container.classList.toggle('is-on-light', detectLightSurface(target));

    setAnimatedLabel(ctx.label);
    targetScale = ctx.scale;
  };

  const renderFrame = (/** @type {number} */ now) => {
    rafId = 0;
    if (!visible) return;

    const dt = lastRenderTime ? Math.min(now - lastRenderTime, 64) : 16.666;
    lastRenderTime = now;
    const ringFollow = 1 - Math.pow(1 - 0.2, dt / 16.666);
    const labelFollow = 1 - Math.pow(1 - 0.11, dt / 16.666);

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

      const elUnder =
        document.elementFromPoint(mouseX, mouseY) ||
        (e.target instanceof Element ? e.target : null);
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
      const elUnder =
        document.elementFromPoint(mouseX, mouseY) ||
        (e.target instanceof Element ? e.target : null);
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
