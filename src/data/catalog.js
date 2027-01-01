// @ts-check

/**
 * ============================================================================
 * FOLLERTVISIONS® — SINGLE SOURCE OF TRUTH CATALOG
 * Only references verified local assets in /public/optimized/images/ & /public/media/
 * ============================================================================
 * @typedef {'audiovisual' | 'fotografia' | 'arte' | 'campanas'} CatalogDiscipline
 * @typedef {'16/9' | '4/5' | '1/1'} CatalogAspectRatio
 * @typedef {'cold' | 'neutral' | 'warm'} CatalogColorTemp
 *
 * @typedef {{
 *   base: string;
 *   caption: string;
 *   aspectRatio?: CatalogAspectRatio;
 *   alt: string;
 * }} CatalogGalleryFrame
 *
 * @typedef {{
 *   id: string;
 *   title: string;
 *   client: string;
 *   year: string;
 *   discipline: CatalogDiscipline;
 *   disciplineLabel: string;
 *   featuredHome: boolean;
 *   featuredSeries: boolean;
 *   aspectRatio: CatalogAspectRatio;
 *   colorTemp: CatalogColorTemp;
 *   role: string;
 *   tools: string;
 *   briefShort: string;
 *   executionShort: string;
 *   coverBase: string;
 *   videoSrc?: string;
 *   videoUrl?: string;
 *   galleryImages: CatalogGalleryFrame[];
 *   alt: string;
 * }} CatalogItem
 */

/**
 * Verified local image stem metadata matching exact files on disk in /public/optimized/images/ & /public/media/
 * @type {Record<string, { w: number; h: number; avif: boolean; w640: boolean; folder?: 'media' }>}
 */
export const VERIFIED_IMAGE_STEMS = {
  IMG_7611_e96eb861: { w: 1302, h: 1926, avif: true, w640: true },

};

/**
 * Resolve verified URLs, srcset strings, and natural dimensions for a given local stem.
 * Prevents 404s by omitting `-640w` and `.avif` on stems that only exist in `-960w.webp`/`-1600w.webp`.
 * @param {string} coverBase
 * @param {boolean} [preferHiRes]
 */
export function resolveVerifiedImage(coverBase, preferHiRes = false) {
  const clean = (coverBase || '').trim();
  const meta = VERIFIED_IMAGE_STEMS[clean] || VERIFIED_IMAGE_STEMS.IMG_7611_e96eb861;

  if (/^\/obras\/obra-\d+\.webp$/.test(clean)) {
    const thumb = clean.replace('/obra-', '/mini-');
    return {src: preferHiRes ? clean : thumb, srcHd: clean, webpSrcset: preferHiRes ? clean : thumb, avifSrcset: '', width: 0, height: 0};
  }
  if (clean.startsWith('/projects/') && VERIFIED_IMAGE_STEMS[clean]) {
    return { src: clean, srcHd: clean, webpSrcset: clean, avifSrcset: '', width: meta.w, height: meta.h };
  }


  const prefix = `/optimized/images/${clean}`;
  const webpParts = meta.w640
    ? [`${prefix}-640w.webp 640w`, `${prefix}-960w.webp 960w`, `${prefix}-1600w.webp 1600w`]
    : [`${prefix}-960w.webp 960w`, `${prefix}-1600w.webp 1600w`];

  const avifParts = meta.avif
    ? meta.w640
      ? [`${prefix}-640w.avif 640w`, `${prefix}-960w.avif 960w`, `${prefix}-1600w.avif 1600w`]
      : [`${prefix}-960w.avif 960w`, `${prefix}-1600w.avif 1600w`]
    : [];

  return {
    src: `${prefix}-${preferHiRes ? '1600w' : '960w'}.webp`,
    srcHd: `${prefix}-1600w.webp`,
    webpSrcset: webpParts.join(', '),
    avifSrcset: avifParts.join(', '),
    width: meta.w,
    height: meta.h,
  };
}

/**
 * Render clean `<picture>` HTML string with only verified formats/widths on disk.
 * @param {string} coverBase
 * @param {string} alt
 * @param {{ sizes?: string; className?: string; loading?: 'lazy' | 'eager'; fetchPriority?: 'high' | 'auto'; preferHiRes?: boolean }} [opts]
 */
export function buildPictureHTML(coverBase, alt, opts = {}) {
  const info = resolveVerifiedImage(coverBase, Boolean(opts.preferHiRes));
  const sizes = opts.sizes || '(max-width: 767px) 92vw, 50vw';
  const className = opts.className || 'w-full h-full object-cover';
  const loading = opts.loading || 'lazy';
  const fetchAttr = opts.fetchPriority ? ` fetchpriority="${opts.fetchPriority}"` : '';
  const safeAlt = (alt || '').replace(/"/g, '&quot;');
  const avifSource = info.avifSrcset
    ? `<source type="image/avif" srcset="${info.avifSrcset}" sizes="${sizes}" />`
    : '';

  return `<picture>${avifSource}<source type="image/webp" srcset="${info.webpSrcset}" sizes="${sizes}" /><img src="${info.src}" alt="${safeAlt}" width="${info.width}" height="${info.height}" loading="${loading}" decoding="async"${fetchAttr} class="${className}" /></picture>`;
}

import { ADDITIONAL_WORKS } from './additional.js';
/** @type {CatalogItem[]} */
export const CATALOG_ITEMS = ADDITIONAL_WORKS;
export const FEATURED_HOME_PROJECTS = /* @__PURE__ */ CATALOG_ITEMS.filter((item) => item.featuredHome);
export const FEATURED_HOME_SERIES = /* @__PURE__ */ CATALOG_ITEMS.filter((item) => item.featuredSeries);

/** @type {Record<CatalogColorTemp, number>} */
export const COLOR_TEMP_ORDER = {
  cold: 0,
  neutral: 1,
  warm: 2,
};

/**
 * Resolve item by id cleanly.
 * @param {string} id
 * @returns {CatalogItem | null}
 */
export function getCatalogItemById(id) {
  return CATALOG_ITEMS.find((item) => item.id === id) || null;
}
