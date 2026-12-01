// @ts-check
import { PHOTO_SERIES, PHOTO_FRAMES, PHOTO_WORKS } from './photos.js';
import { VIDEO_WORKS } from './videos.js';

/**
 * ============================================================================
 * ÍNDICE UNIFICADO DE OBRAS — FOLLERTVISIONS®
 * Separa claramente:
 * 1) VIDEO_WORKS -> Casos de Estudio comerciales (Dirección & Campañas)
 * 2) getEditorialArchivePhotos() -> Archivo Fotográfico / Editorial sin duplicar comerciales
 * 3) getAllPhotos() -> Archivo completo para /archivo.html
 * ============================================================================
 * @typedef {import('./videos.js').WorkItem} WorkItem
 * @typedef {import('./videos.js').ProjectGalleryItem} ProjectGalleryItem
 *
 * @typedef {Object} CatalogPhoto
 * @property {string} id
 * @property {string} workId
 * @property {string} projectId
 * @property {string} title
 * @property {string} [displayTitle]
 * @property {string} client
 * @property {string} year
 * @property {string} date
 * @property {string} dateLabel
 * @property {string} role
 * @property {string} camera
 * @property {string} location
 * @property {string} theme
 * @property {string} category
 * @property {WorkItem["type"]} type
 * @property {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} orientation
 * @property {string} src
 * @property {string} caption
 * @property {string} alt
 * @property {boolean} featured
 * @property {number} order
 */

/** @type {WorkItem[]} */
export const WORKS = [...VIDEO_WORKS, ...PHOTO_WORKS];

/**
 * Devuelve las obras comerciales destacadas para Dirección & Campañas en la landing.
 * @returns {WorkItem[]}
 */
export function getSelectedWorks() {
  const explicit = VIDEO_WORKS.filter((work) => Boolean(work.selected));
  return (explicit.length >= 3 ? explicit : VIDEO_WORKS).slice(0, 4);
}

/**
 * Devuelve la galería exclusiva de cualquier proyecto (Caso de Estudio o Serie):
 * 1) work.gallery explícito si existe
 * 2) PHOTO_FRAMES vinculados por projectId / seriesCode
 * 3) Portada individual (work.cover) como respaldo
 * @param {WorkItem | null | undefined} work
 * @returns {Array<{ src: string; caption: string; orientation: "16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"; alt: string; featured: boolean; order: number | undefined }>}
 */
export function getProjectGallery(work) {
  if (!work) return [];

  if (Array.isArray(work.gallery) && work.gallery.length > 0) {
    return work.gallery.map((item) => ({
      src: item.src,
      caption: item.caption || work.hook || work.title,
      orientation: item.orientation || work.orientation || '16:9',
      alt: item.alt || `${work.displayTitle || work.title} — ${item.caption || work.hook || ''}`.trim(),
      featured: Boolean(item.featured ?? work.featured),
      order: typeof item.order === 'number' ? item.order : work.order,
    }));
  }

  const matchedFrames = work.projectId
    ? PHOTO_FRAMES.filter((frame) => frame.projectId === work.projectId)
    : PHOTO_FRAMES.filter(
        (frame) =>
          frame.seriesCode === work.id ||
          frame.project.toUpperCase() === work.title.toUpperCase()
      );

  if (matchedFrames.length > 0) {
    return matchedFrames.map((frame) => ({
      src: frame.src,
      caption: frame.caption,
      orientation: /** @type {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} */ (
        frame.orientation || '4:5'
      ),
      alt: `${frame.project} — ${frame.caption}`,
      featured: Boolean(frame.featured ?? work.featured),
      order: typeof frame.order === 'number' ? frame.order : work.order,
    }));
  }

  if (work.cover) {
    return [
      {
        src: work.cover,
        caption: work.hook || work.title,
        orientation: work.orientation || '16:9',
        alt: work.displayTitle || work.title,
        featured: Boolean(work.featured),
        order: work.order,
      },
    ];
  }

  return [];
}

/**
 * Normaliza ruta o nombre de archivo base para evitar colisiones entre /src/assets y /optimized.
 * @param {string} src
 * @returns {string}
 */
function normalizeAssetKey(src) {
  const clean = (src || '').trim().split('?')[0].split('#')[0];
  const base = clean.split('/').pop() || clean;
  return base
    .replace(/-(?:640|960|1280|1600)w\.(?:webp|avif|jpe?g|png)$/i, '')
    .replace(/\.(?:webp|avif|jpe?g|png)$/i, '')
    .toLowerCase();
}

/**
 * Devuelve exclusivamente las fotografías independientes del Archivo Fotográfico / Editorial,
 * excluyendo cualquier imagen ya asignada a los Casos de Estudio comerciales (VIDEO_WORKS).
 * @returns {Array<CatalogPhoto & { displayTitle: string; ambientPalette: [string, string, string] }>}
 */
export function getEditorialArchivePhotos() {
  /** @type {Set<string>} */
  const commercialSrcs = new Set();
  /** @type {Set<string>} */
  const commercialKeys = new Set();
  VIDEO_WORKS.forEach((work) => {
    if (work.cover) {
      commercialSrcs.add(work.cover.trim());
      commercialKeys.add(normalizeAssetKey(work.cover));
    }
    (work.gallery || []).forEach((g) => {
      if (g.src) {
        commercialSrcs.add(g.src.trim());
        commercialKeys.add(normalizeAssetKey(g.src));
      }
    });
  });

  /** @type {Set<string>} */
  const seenSrc = new Set();
  /** @type {Array<{ frame: typeof PHOTO_FRAMES[number]; idx: number }>} */
  const list = [];

  PHOTO_FRAMES.forEach((frame, idx) => {
    const cleanSrc = (frame.src || '').trim();
    const key = normalizeAssetKey(cleanSrc);
    if (!cleanSrc || commercialSrcs.has(cleanSrc) || commercialKeys.has(key) || seenSrc.has(cleanSrc)) return;
    seenSrc.add(cleanSrc);
    list.push({ frame, idx });
  });

  list.sort((a, b) => {
    const ao = typeof a.frame.order === 'number' ? a.frame.order : 999;
    const bo = typeof b.frame.order === 'number' ? b.frame.order : 999;
    if (ao !== bo) return ao - bo;
    return b.frame.date.localeCompare(a.frame.date);
  });

  return list.map(({ frame }, idx) => ({
    id: frame.id,
    workId: frame.seriesCode,
    projectId: frame.projectId,
    title: frame.project,
    displayTitle: frame.project,
    client: frame.client,
    year: frame.year,
    date: frame.date,
    dateLabel: frame.dateLabel,
    role: frame.role,
    camera: frame.camera,
    location: frame.location,
    theme: frame.category,
    category: frame.category,
    type: 'PHOTO',
    orientation: /** @type {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} */ (frame.orientation || '4:5'),
    src: frame.src,
    caption: frame.caption,
    alt: `${frame.project} — ${frame.caption}`,
    featured: Boolean(frame.featured),
    order: typeof frame.order === 'number' ? frame.order : idx + 1,
    ambientPalette: ['#1A1917', '#5E5B54', '#0B0B0A'],
  }));
}

/**
 * Recorre todos los proyectos de WORKS usando getProjectGallery(work) para /archivo.html
 * @returns {Array<CatalogPhoto & { displayTitle: string; ambientPalette: [string, string, string] }>}
 */
export function getAllPhotos() {
  /** @type {Set<string>} */
  const seenSrc = new Set();
  /** @type {Set<string>} */
  const seenIds = new Set();
  /** @type {Array<{ photo: Omit<CatalogPhoto, 'order'> & { displayTitle: string; ambientPalette: [string, string, string] }; explicitOrder: number | null; sortDate: string; yearNum: number }>} */
  const collected = [];

  WORKS.forEach((work) => {
    const gallery = getProjectGallery(work);
    const theme =
      work.type === 'PHOTO'
        ? work.platform || 'Fotografía'
        : (Array.isArray(work.tags) && work.tags.find((t) => t !== 'VIDEO' && t !== 'Campañas' && t !== work.platform)) ||
          work.platform ||
          'Audiovisual';
    const displayTitle = work.displayTitle || work.title;
    const ambientPalette = work.ambientPalette || ['#181715', '#5E5B54', '#0B0B0A'];

    gallery.forEach((item, idx) => {
      const normalizedSrc = (item.src || '').trim();
      if (!normalizedSrc || seenSrc.has(normalizedSrc)) return;
      seenSrc.add(normalizedSrc);

      const baseId = `${work.id}-F${String(idx + 1).padStart(2, '0')}`;
      const uniqueId = seenIds.has(baseId) ? `${baseId}-${collected.length + 1}` : baseId;
      seenIds.add(uniqueId);

      const yearNum = Number.parseInt(work.year || '0', 10) || 0;
      const sortDate = work.date || `${work.year || '0000'}-01`;

      collected.push({
        photo: {
          id: uniqueId,
          workId: work.id,
          projectId: work.projectId || work.id,
          title: displayTitle,
          displayTitle,
          client: work.client,
          year: work.year,
          date: work.date || work.year,
          dateLabel: work.dateLabel || work.year,
          role: work.role,
          camera: work.format,
          location: work.location || 'Chile',
          theme,
          category: theme,
          type: work.type,
          orientation: item.orientation || work.orientation || '4:5',
          src: normalizedSrc,
          caption: item.caption,
          alt: item.alt,
          featured: Boolean(item.featured),
          ambientPalette,
        },
        explicitOrder: typeof item.order === 'number' ? item.order : null,
        sortDate,
        yearNum,
      });
    });
  });

  collected.sort((a, b) => {
    if (a.photo.featured !== b.photo.featured) {
      return a.photo.featured ? -1 : 1;
    }
    const aHasOrder = a.explicitOrder !== null;
    const bHasOrder = b.explicitOrder !== null;
    if (aHasOrder && bHasOrder && a.explicitOrder !== b.explicitOrder) {
      return /** @type {number} */ (a.explicitOrder) - /** @type {number} */ (b.explicitOrder);
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }
    if (a.yearNum !== b.yearNum) {
      return b.yearNum - a.yearNum;
    }
    return b.sortDate.localeCompare(a.sortDate);
  });

  return collected.map((entry, idx) => ({
    ...entry.photo,
    order: entry.explicitOrder !== null ? entry.explicitOrder : idx + 1,
  }));
}

export { VIDEO_WORKS, PHOTO_SERIES, PHOTO_FRAMES, PHOTO_WORKS };
