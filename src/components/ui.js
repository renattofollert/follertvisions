// @ts-check
import { resolveOptimizedImage } from '../data/image-meta.js';

/** @param {string | number | undefined | null} text */
export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shared <picture> MediaBlock with AVIF preferred + WebP fallback + zero-broken-image CSS container.
 * @param {{
 *   rawSrc: string;
 *   alt: string;
 *   sizes?: string;
 *   preferHi?: boolean;
 *   deferred?: boolean;
 *   fetchPriority?: 'high' | 'low' | 'auto';
 *   imgClass?: string;
 *   frameClass?: string;
 *   fallbackLabel?: string;
 * }} opts
 * @returns {string}
 */
export function renderMediaBlockHtml({
  rawSrc,
  alt,
  sizes = '(max-width: 767px) 92vw, 50vw',
  preferHi = false,
  deferred = false,
  fetchPriority,
  imgClass = 'media-img media-zoom-target',
  frameClass = 'media-frame',
  fallbackLabel = '',
}) {
  const opt = resolveOptimizedImage(rawSrc, preferHi);
  const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
  const loadingAttr = fetchPriority === 'high' ? 'loading="eager"' : 'loading="lazy"';
  const fetchAttr = fetchPriority ? `fetchpriority="${fetchPriority}"` : '';
  const safeAlt = escapeHtml(alt);
  const safeSrc = escapeHtml(opt.src);

  const imgSrcAttr = deferred ? `data-src="${safeSrc}"` : `src="${safeSrc}"`;
  const webpSrcsetAttr = opt.srcset
    ? `${deferred ? 'data-srcset' : 'srcset'}="${escapeHtml(opt.srcset)}" sizes="${escapeHtml(sizes)}"`
    : '';
  const avifSource = opt.avifSrcset
    ? `<source type="image/avif" ${deferred ? 'data-srcset' : 'srcset'}="${escapeHtml(opt.avifSrcset)}" sizes="${escapeHtml(sizes)}" />`
    : '';
  const webpSource = opt.srcset
    ? `<source type="image/webp" ${deferred ? 'data-srcset' : 'srcset'}="${escapeHtml(opt.srcset)}" sizes="${escapeHtml(sizes)}" />`
    : '';

  return `
    <div class="${escapeHtml(frameClass)}">
      <picture class="block w-full h-full">
        ${avifSource}
        ${webpSource}
        <img
          ${imgSrcAttr}
          ${webpSrcsetAttr}
          ${dims}
          alt="${safeAlt}"
          ${loadingAttr}
          decoding="async"
          ${fetchAttr}
          referrerpolicy="no-referrer"
          onerror="this.style.opacity='0';this.parentElement.nextElementSibling?.classList.remove('hidden');"
          class="${escapeHtml(imgClass)}"
        />
      </picture>
      <div class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-[var(--local-muted,var(--ink-muted))]">
        <span>${escapeHtml(fallbackLabel || alt)}</span>
      </div>
    </div>
  `;
}

/**
 * Clean unboxed metadata row separated by middots (zero pills).
 * @param {Array<string | undefined | null>} items
 * @returns {string}
 */
export function renderMetaLineHtml(items) {
  const clean = items.filter((item) => Boolean(item && String(item).trim()));
  return clean
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join('<span aria-hidden="true" class="mx-2 opacity-45">·</span>');
}

/**
 * Reusable Selected Work editorial block (supports full-wide and asymmetric 2-column compositions).
 * @param {import('../data/videos.js').WorkItem} work
 * @param {number} idx
 * @returns {string}
 */
export function renderSelectedWorkHtml(work, idx) {
  const num = String(idx + 1).padStart(2, '0');
  const title = work.displayTitle || work.title;
  const veilColor = work.ambientPalette?.[0] || '#080808';
  const metaLine = renderMetaLineHtml([work.client, work.location || work.platform, work.year]);
  const isReversed = idx === 2;
  const isFeaturedWide = idx === 0;

  if (isFeaturedWide) {
    return `
      <article
        class="work-interactive py-12 md:py-16 editorial-hairline-b"
        data-ambient-color="${escapeHtml(veilColor)}"
        data-work-id="${escapeHtml(work.id)}"
      >
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div class="lg:col-span-8" data-reveal="media">
            <button
              type="button"
              data-open-director="${escapeHtml(work.id)}"
              class="block w-full text-left cursor-pointer focus-visible:outline-none"
              aria-label="Ver obra seleccionada: ${escapeHtml(title)}"
            >
              ${renderMediaBlockHtml({
                rawSrc: work.cover,
                alt: `${title} — ${work.hook}`,
                sizes: '(max-width: 1023px) 94vw, 62vw',
                preferHi: true,
                frameClass: 'media-frame media-clip-reveal aspect-video w-full',
                fallbackLabel: title,
              })}
            </button>
          </div>

          <div class="lg:col-span-4 flex flex-col justify-between gap-6" data-reveal>
            <div>
              <p class="fv-meta-tag tabular-nums text-[var(--local-muted)]">
                [ ${num} / 03 ]
              </p>
              <h3 data-split-lines class="heading-balance mt-3 font-display text-3xl md:text-5xl font-extrabold uppercase leading-[0.94] tracking-[-0.03em]">
                ${escapeHtml(title)}
              </h3>
              <p class="mt-4 text-sm md:text-[15px] leading-[1.68] text-[var(--local-muted)] max-w-[40ch]">
                ${escapeHtml(work.brief)}
              </p>
            </div>

            <div class="pt-5 editorial-hairline-t flex flex-col gap-4">
              <div class="fv-meta-tag text-[var(--local-muted)] flex flex-wrap items-center">
                ${metaLine}
              </div>
              <div class="flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  data-open-director="${escapeHtml(work.id)}"
                  class="editorial-link cursor-pointer"
                >
                  <span>Ver ficha audiovisual</span>
                  <span class="arrow-glyph" aria-hidden="true">↗</span>
                </button>
                <button
                  type="button"
                  data-open-gallery="${escapeHtml(work.id)}"
                  class="editorial-link cursor-pointer text-[var(--local-muted)]"
                >
                  <span>Galería</span>
                  <span class="arrow-glyph" aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  const mediaCol = isReversed ? 'lg:col-span-7 lg:order-2' : 'lg:col-span-7';
  const textCol = isReversed ? 'lg:col-span-5 lg:order-1' : 'lg:col-span-5';

  return `
    <article
      class="work-interactive py-12 md:py-16 editorial-hairline-b"
      data-ambient-color="${escapeHtml(veilColor)}"
      data-work-id="${escapeHtml(work.id)}"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div class="${mediaCol}" data-reveal="media">
          <button
            type="button"
            data-open-director="${escapeHtml(work.id)}"
            class="block w-full text-left cursor-pointer focus-visible:outline-none"
            aria-label="Ver obra seleccionada: ${escapeHtml(title)}"
          >
            ${renderMediaBlockHtml({
              rawSrc: work.cover,
              alt: `${title} — ${work.hook}`,
              sizes: '(max-width: 1023px) 94vw, 54vw',
              preferHi: true,
              frameClass: 'media-frame media-clip-reveal aspect-[16/10] w-full',
              fallbackLabel: title,
            })}
          </button>
        </div>

        <div class="${textCol} flex flex-col gap-5" data-reveal>
          <p class="fv-meta-tag tabular-nums text-[var(--local-muted)]">
            [ ${num} / 03 ]
          </p>
          <h3 data-split-lines class="heading-balance font-display text-3xl md:text-4xl font-extrabold uppercase leading-[0.94] tracking-[-0.03em]">
            ${escapeHtml(title)}
          </h3>
          <p class="text-sm md:text-[15px] leading-[1.68] text-[var(--local-muted)] max-w-[44ch]">
            ${escapeHtml(work.brief)}
          </p>
          <div class="fv-meta-tag text-[var(--local-muted)] flex flex-wrap items-center">
            ${metaLine}
          </div>
          <div class="pt-2 flex flex-wrap items-center gap-6">
            <button
              type="button"
              data-open-director="${escapeHtml(work.id)}"
              class="editorial-link cursor-pointer"
            >
              <span>Ver ficha audiovisual</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
            <button
              type="button"
              data-open-gallery="${escapeHtml(work.id)}"
              class="editorial-link cursor-pointer text-[var(--local-muted)]"
            >
              <span>Galería</span>
              <span class="arrow-glyph" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

/**
 * Shared navigation interactive behavior (scroll-hide, contrast theme detection, mobile drawer, dropdowns, live clock).
 */
export function initSharedNav() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const panel = document.getElementById('mobile-menu-panel');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

  if (toggleBtn && panel && iconOpen && iconClose) {
    let closeTimer = 0;
    const setOpen = (/** @type {boolean} */ open) => {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = 0;
      }
      toggleBtn.setAttribute('aria-expanded', String(open));
      toggleBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      if (open) {
        panel.classList.remove('hidden');
        requestAnimationFrame(() => {
          panel.classList.remove('is-closed');
          panel.classList.add('is-open');
        });
      } else {
        panel.classList.remove('is-open');
        panel.classList.add('is-closed');
        closeTimer = window.setTimeout(() => {
          closeTimer = 0;
          if (toggleBtn.getAttribute('aria-expanded') === 'false') {
            panel.classList.add('hidden');
          }
        }, 460);
      }
      iconOpen.classList.toggle('hidden', open);
      iconClose.classList.toggle('hidden', !open);
    };

    toggleBtn.addEventListener('click', () => {
      const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      setOpen(!expanded);
    });

    panel.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  // Desktop Galería Dropdown Menu
  const dropdownBtn = document.getElementById('gallery-dropdown-btn');
  const dropdownMenu = document.getElementById('gallery-dropdown-menu');
  const dropdownChevron = document.getElementById('gallery-dropdown-chevron');
  if (dropdownBtn && dropdownMenu) {
    const setDropdownOpen = (/** @type {boolean} */ open) => {
      dropdownBtn.setAttribute('aria-expanded', String(open));
      dropdownMenu.classList.toggle('hidden', !open);
      dropdownMenu.classList.toggle('is-open', open);
      dropdownMenu.classList.toggle('is-closed', !open);
      if (dropdownChevron) {
        dropdownChevron.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
      }
    };
    dropdownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdownBtn.getAttribute('aria-expanded') === 'true';
      setDropdownOpen(!open);
    });
    document.addEventListener('click', (e) => {
      if (!dropdownMenu.contains(/** @type {Node} */ (e.target)) && !dropdownBtn.contains(/** @type {Node} */ (e.target))) {
        setDropdownOpen(false);
      }
    });
  }

  // Mobile Galería Accordion
  const mobileAccBtn = document.getElementById('mobile-gallery-accordion-btn');
  const mobileAccPanel = document.getElementById('mobile-gallery-accordion-panel');
  const mobileAccIcon = document.getElementById('mobile-accordion-icon');
  if (mobileAccBtn && mobileAccPanel) {
    mobileAccBtn.addEventListener('click', () => {
      const open = mobileAccBtn.getAttribute('aria-expanded') === 'true';
      mobileAccBtn.setAttribute('aria-expanded', String(!open));
      mobileAccPanel.classList.toggle('hidden', open);
      mobileAccPanel.classList.toggle('flex', !open);
      if (mobileAccIcon) {
        mobileAccIcon.style.transform = open ? 'rotate(0deg)' : 'rotate(180deg)';
      }
    });
  }

  // Santiago Live Clock
  const clockEl = document.getElementById('santiago-live-clock');
  if (clockEl) {
    const updateClock = () => {
      try {
        const now = new Date();
        const options = /** @type {Intl.DateTimeFormatOptions} */ ({ timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', hour12: false });
        const timeStr = new Intl.DateTimeFormat('es-CL', options).format(now);
        clockEl.textContent = `${timeStr} CL`;
      } catch {
        const now = new Date();
        clockEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} CL`;
      }
    };
    updateClock();
    setInterval(updateClock, 30000);
  }
}
