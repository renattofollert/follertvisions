// @ts-check
import { buildPictureHTML } from '../data/catalog.js';
import { resolveOptimizedImage } from '../data/image-meta.js';

/**
 * Escapes HTML special characters safely for template interpolation.
 * @param {string | number | null | undefined} value
 * @returns {string}
 */
export function escapeHtml(value) {
  /** @type {Record<string, string>} */
  const entityMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return String(value ?? '').replace(/[&<>"']/g, (char) => entityMap[char] || char);
}

/**
 * Renders an accessible, responsive `<picture>` media block using verified optimized variants.
 * @param {{
 *   rawSrc: string;
 *   alt?: string;
 *   sizes?: string;
 *   preferHi?: boolean;
 *   frameClass?: string;
 *   imgClass?: string;
 *   fallbackLabel?: string;
 *   loading?: 'lazy' | 'eager';
 *   fetchPriority?: 'high' | 'auto' | 'low';
 * }} options
 * @returns {string}
 */
export function renderMediaBlockHtml({
  rawSrc,
  alt = '',
  sizes = '(max-width: 767px) 92vw, 50vw',
  preferHi = false,
  frameClass = 'media-frame',
  imgClass = 'media-img',
  fallbackLabel = '',
  loading = 'lazy',
  fetchPriority,
}) {
  const opt = resolveOptimizedImage(rawSrc, Boolean(preferHi));
  const safeAlt = escapeHtml(alt || fallbackLabel || '');
  const dims =
    typeof opt.width === 'number' && typeof opt.height === 'number'
      ? `width="${opt.width}" height="${opt.height}"`
      : '';
  const avifTag = opt.avifSrcset
    ? `<source type="image/avif" srcset="${escapeHtml(opt.avifSrcset)}" sizes="${escapeHtml(sizes)}" />`
    : '';
  const webpTag = opt.srcset
    ? `<source type="image/webp" srcset="${escapeHtml(opt.srcset)}" sizes="${escapeHtml(sizes)}" />`
    : '';
  const priorityAttr = fetchPriority ? `fetchpriority="${escapeHtml(fetchPriority)}"` : '';

  return `
    <div class="${escapeHtml(frameClass)}">
      <picture>
        ${avifTag}
        ${webpTag}
        <img
          src="${escapeHtml(opt.src)}"
          alt="${safeAlt}"
          ${dims}
          loading="${escapeHtml(loading)}"
          decoding="async"
          ${priorityAttr}
          class="${escapeHtml(imgClass)}"
        />
      </picture>
    </div>
  `.trim();
}

/**
 * Binds accessible mobile navigation drawer on `#site-header` (`#mobile-menu-toggle` + `#mobile-menu-panel`).
 */
export function initSharedNav() {
  const toggleBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('mobile-menu-toggle'));
  const menuPanel = /** @type {HTMLElement | null} */ (document.getElementById('mobile-menu-panel'));
  if (!toggleBtn || !menuPanel) return;
  if (toggleBtn.dataset.navBound === '1') return;
  toggleBtn.dataset.navBound = '1';

  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');
  let isOpen = false;
  let hideTimer = 0;

  /** @param {boolean} open */
  const setOpen = (open) => {
    isOpen = open;
    window.clearTimeout(hideTimer);

    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    iconOpen?.classList.toggle('hidden', open);
    iconClose?.classList.toggle('hidden', !open);

    if (open) {
      menuPanel.classList.remove('hidden', 'is-closed');
      requestAnimationFrame(() => {
        menuPanel.classList.add('is-open');
      });
    } else {
      menuPanel.classList.remove('is-open');
      menuPanel.classList.add('is-closed');
      hideTimer = window.setTimeout(() => {
        if (!isOpen) menuPanel.classList.add('hidden');
      }, 260);
    }

    window.dispatchEvent(new Event('scroll'));
  };

  toggleBtn.addEventListener('click', () => {
    setOpen(!isOpen);
  });

  menuPanel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (isOpen) setOpen(false);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener(
    'resize',
    () => {
      if (isOpen && window.innerWidth >= 768) {
        setOpen(false);
      }
    },
    { passive: true }
  );
}

/**
 * Helper to create an accessible media picture string backed by verified catalog stems.
 * @param {string} coverBase
 * @param {string} alt
 * @param {string} [className]
 * @param {string} [sizes]
 * @param {boolean} [preferHiRes]
 */
export function renderCatalogPicture(
  coverBase,
  alt,
  className = 'w-full h-full object-cover',
  sizes = '(max-width: 767px) 92vw, 50vw',
  preferHiRes = false
) {
  return buildPictureHTML(coverBase, alt, {
    className,
    sizes,
    loading: 'lazy',
    preferHiRes,
  });
}
