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
  const opt = responsiveImage(rawSrc, Boolean(preferHi));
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

/** @param {string} src */
export function responsiveImage(src, high = false) {
  const info = resolveOptimizedImage(src,high);
  const match = info.src.match(/^([/]optimized[/]images[/][a-zA-Z0-9_-]+)-(640|960|1600)w[.]webp$/);
  const poster = /^[/]media[/]hero-poster(-[0-9]+w)?[.]webp$/.test(info.src);
  if (!match && !poster) return info;
  const prefix = match ? match[1] : '/media/hero-poster';
  /** @param {string} ext */
  const variants = ext => [640,960,1600].map(w =>
    prefix + (poster && w===960 ? '' : '-'+w+'w') + '.'+ext+' '+w+'w'
  ).join(', ');
  return {...info, srcset:variants('webp'), avifSrcset:variants('avif')};
}
