// @ts-check
import { PHOTO_SERIES, PHOTO_FRAMES, PHOTO_WORKS } from './photos.js';
import { VIDEO_WORKS as originalVideos } from './videos.js';
import { ADDITIONAL_WORKS } from './additional.js';
import { resolveVerifiedImage } from './catalog.js';

/**
 * @typedef {import('./videos.js').WorkItem} WorkItem
 * @typedef {import('./videos.js').WorkGalleryFrame} WorkGalleryFrame
 *
 * @typedef {Object} CatalogPhoto
 * @property {string} id
 * @property {string} workId
 * @property {string} projectId
 * @property {"VIDEO" | "CAMPAIGN" | "PHOTO"} type
 * @property {string} title
 * @property {string} displayTitle
 * @property {string} client
 * @property {string} year
 * @property {string} date
 * @property {string} dateLabel
 * @property {string} role
 * @property {string} theme
 * @property {string} category
 * @property {string} orientation
 * @property {string} src
 * @property {string} caption
 * @property {string} alt
 * @property {boolean} featured
 * @property {number} order
 * @property {[string, string, string]} ambientPalette
 */

// El catálogo también contiene dos proyectos sin ficha en videos.js o photos.js.
/** @type {WorkItem[]} */
const recovered = ADDITIONAL_WORKS.map(c=>({
  id:c.id,projectId:c.id,type:c.discipline==='fotografia'?'PHOTO':'VIDEO',
  title:c.title,displayTitle:c.title,client:c.client,year:c.year,date:c.year,dateLabel:c.year,
  projectType:c.disciplineLabel,disciplines:[c.disciplineLabel],platform:c.disciplineLabel,
  role:c.role,format:'',credits:'',location:'',hook:c.briefShort,brief:c.briefShort,
  strategy:'',execution:c.executionShort,outcome:'',tags:[],deliverables:[],
  cover:resolveVerifiedImage(c.coverBase,true).src,orientation:c.aspectRatio.replace('/',':'),
  videoUrl:c.videoUrl||'',ambientPalette:['#101D31','#F6F0DF','#234F51'],
  gallery:c.galleryImages.map(frame=>({src:resolveVerifiedImage(frame.base,true).src,
    caption:frame.caption,alt:frame.alt,orientation:(frame.aspectRatio||c.aspectRatio).replace('/',':')}))
}));
const VIDEO_WORKS=[...originalVideos,...recovered.filter(w=>w.type==='VIDEO')];
/** @type {WorkItem[]} */
export const WORKS = [...VIDEO_WORKS, ...PHOTO_WORKS,...recovered.filter(w=>w.type==='PHOTO')];

/**
 * Return gallery frames for any WorkItem with a safe fallback to its cover.
 * @param {WorkItem} work
 * @returns {Array<{ src: string; caption: string; orientation: string; alt: string; featured: boolean; order: number }>}
 */
export function getProjectGallery(work) {
  if (work.projectId === 'birthday-timetravel' && !work.gallery.length) return [];
  if (work && Array.isArray(work.gallery) && work.gallery.length > 0) {
    return work.gallery.map((frame, idx) => ({
      src: frame.src,
      caption: frame.caption || work.hook || work.title,
      orientation: frame.orientation || work.orientation || '16:9',
      alt: frame.alt || `${work.displayTitle || work.title} — lámina ${idx + 1}`,
      featured: Boolean(frame.featured),
      order: typeof frame.order === 'number' ? frame.order : idx + 1,
    }));
  }

  return [
    {
      src: work.cover,
      caption: work.hook || work.title,
      orientation: work.orientation || '16:9',
      alt: work.displayTitle || work.title,
      featured: true,
      order: 1,
    },
  ];
}

/** @type {Record<string, [string, string, string]>} */
const SERIES_PALETTE_MAP = Object.fromEntries(
  PHOTO_WORKS.map((w) => [w.projectId, w.ambientPalette])
);

/**
 * Return deduplicated editorial photography archive derived strictly from PHOTO_FRAMES.
 * Ordered by curated `order` ascending so featured frames align with the home mosaic.
 * @returns {CatalogPhoto[]}
 */
export function getEditorialArchivePhotos() {
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {CatalogPhoto[]} */
  const list = [];

  for (const frame of PHOTO_FRAMES) {
    const key = frame.src.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const palette = SERIES_PALETTE_MAP[frame.projectId] || ['#18191B', '#4B5056', '#0B0B0A'];
    list.push({
      id: frame.id,
      workId: frame.seriesCode,
      projectId: frame.projectId,
      type: 'PHOTO',
      title: frame.project,
      displayTitle: frame.project,
      client: frame.client,
      year: frame.year,
      date: frame.date,
      dateLabel: frame.dateLabel,
      role: frame.role,
      theme: frame.theme,
      category: frame.category,
      orientation: frame.orientation || '4:5',
      src: frame.src,
      caption: frame.caption,
      alt: `${frame.project} — ${frame.caption}`,
      featured: Boolean(frame.featured),
      order: typeof frame.order === 'number' ? frame.order : 999,
      ambientPalette: palette,
    });
  }

  return list.sort((a, b) => a.order - b.order);
}

/**
 * Return full deduplicated photo catalog combining editorial series and audiovisual project stills.
 * @returns {CatalogPhoto[]}
 */
export function getAllPhotos() {
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {CatalogPhoto[]} */
  const list = [];

  for (const photo of getEditorialArchivePhotos()) {
    const key = photo.src.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push(photo);
  }

  for (const work of [...VIDEO_WORKS,...recovered.filter(w=>w.type==='PHOTO')]) {
    const frames = getProjectGallery(work);
    frames.forEach((frame, idx) => {
      const key = frame.src.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);

      list.push({
        id: `${work.id}-F${String(idx + 1).padStart(2, '0')}`,
        workId: work.id,
        projectId: work.projectId,
        type: work.type,
        title: work.displayTitle || work.title,
        displayTitle: work.displayTitle || work.title,
        client: work.client,
        year: work.year,
        date: work.date,
        dateLabel: work.dateLabel,
        role: work.role,
        theme: work.platform || 'Audiovisual',
        category: work.platform || 'Audiovisual',
        orientation: frame.orientation || work.orientation || '16:9',
        src: frame.src,
        caption: frame.caption,
        alt: frame.alt || `${work.title} — ${frame.caption}`,
        featured: Boolean(frame.featured),
        order: 100 + list.length,
        ambientPalette: work.ambientPalette,
      });
    });
  }

  return list;
}

export { PHOTO_SERIES, PHOTO_FRAMES, PHOTO_WORKS, VIDEO_WORKS };
