// @ts-check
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
 *   decoding?: 'async' | 'sync' | 'auto';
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
  decoding = 'async',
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
          decoding="${escapeHtml(decoding)}"
          ${priorityAttr}
          class="${escapeHtml(imgClass)}"
        />
      </picture>
    </div>
  `.trim();
}
