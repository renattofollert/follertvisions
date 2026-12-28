// @ts-check
import { renderMediaBlockHtml, escapeHtml } from './components/ui.js';
import { getAllPhotos } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { CATALOG_ITEMS, resolveVerifiedImage } from './data/catalog.js';
import { initCustomCursor } from './cursor.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial } from './config/social.js';
import { initArchivoArtePreloader } from './arte-loader.js';
import {
  initMotionSystem,
  bindDynamicMosaicCards,
  lockPageScroll,
  unlockPageScroll,
  refreshScrollTriggers,
} from './motion.js';

/**
 * @typedef {{
 *   id: string;
 *   title: string;
 *   client: string;
 *   year: string;
 *   role: string;
 *   category: string;
 *   filterKey: string;
 *   orientation: string;
 *   src: string;
 *   caption: string;
 *   alt: string;
 *   isCatalogStem?: boolean;
 *   coverBase?: string;
 * }} ArchivePhotoEntry
 */

const PAGE_SIZE = 16;

const FILTER_DEFS = [
  { id: 'TODO', label: 'Todo' },
  { id: 'VIDEO', label: 'Audiovisual' },
  { id: 'PHOTO', label: 'Fotografía' },
  { id: 'ARTE', label: 'Arte / 3D' },
  { id: 'Paisaje', label: 'Paisaje' },
  { id: 'Retrato', label: 'Retrato' },
  { id: 'Editorial', label: 'Editorial' },
  { id: 'Documental', label: 'Documental' },
];

/** @returns {ArchivePhotoEntry[]} */
function buildArchiveEntries() {
  const photos = getAllPhotos().map((photo) => {
    const isVideo = photo.type === 'VIDEO' || photo.type === 'CAMPAIGN';
    return {
      id: photo.id,
      title: photo.displayTitle || photo.title,
      client: photo.client,
      year: photo.year,
      role: photo.role,
      category: photo.category || photo.theme || (isVideo ? 'Audiovisual' : 'Fotografía'),
      filterKey: isVideo ? 'VIDEO' : 'PHOTO',
      orientation: photo.orientation || '4:5',
      src: photo.src,
      caption: photo.caption || photo.title,
      alt: photo.alt || photo.title,
    };
  });

  /** @type {Set<string>} */
  const existingTitles = new Set(photos.map((p) => p.title.toLowerCase()));

  const arteItems = CATALOG_ITEMS.filter((item) => item.discipline === 'arte')
    .filter((item) => !existingTitles.has(item.title.toLowerCase()))
    .map((item) => {
      const info = resolveVerifiedImage(item.coverBase, false);
      return {
        id: item.id,
        title: item.title,
        client: item.client,
        year: item.year,
        role: item.role,
        category: 'Arte',
        filterKey: 'ARTE',
        orientation: item.aspectRatio === '16/9' ? '16:9' : '4:5',
        src: info.src,
        caption: item.briefShort,
        alt: item.alt,
        isCatalogStem: true,
        coverBase: item.coverBase,
      };
    });

  return [...photos, ...arteItems];
}

const ALL_ENTRIES = buildArchiveEntries();

let activeFilter = 'TODO';
let visibleLimit = PAGE_SIZE;
/** @type {ArchivePhotoEntry[]} */
let currentFiltered = [];
let activeViewerIdx = -1;

const filtersHost = document.getElementById('filters');
const gridHost = document.getElementById('grid');
const countEl = document.getElementById('count');
const moreBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('more'));

const viewerDialog = /** @type {HTMLDialogElement | null} */ (document.getElementById('viewer'));
const viewerTitleEl = document.getElementById('viewer-title');
const viewerSubEl = document.getElementById('viewer-sub');
const viewerImgEl = /** @type {HTMLImageElement | null} */ (document.getElementById('viewer-img'));
const viewerMetaEl = document.getElementById('viewer-meta');
const viewerCloseBtn = document.getElementById('viewer-close');
const viewerPrevBtn = document.getElementById('viewer-prev');
const viewerNextBtn = document.getElementById('viewer-next');

/** @param {string | null} rawTipo */
function normalizeQueryFilter(rawTipo) {
  const val = (rawTipo || '').trim().toLowerCase();
  if (!val || val === 'todo' || val === 'all') return 'TODO';
  if (val === 'video' || val === 'audiovisual' || val === 'campanas') return 'VIDEO';
  if (val === 'foto' || val === 'photo' || val === 'fotografia') return 'PHOTO';
  if (val === 'arte') return 'ARTE';
  const matched = FILTER_DEFS.find((f) => f.id.toLowerCase() === val);
  return matched ? matched.id : 'TODO';
}

/** @param {string} filterId */
function getFilteredEntries(filterId) {
  if (filterId === 'TODO') return ALL_ENTRIES;
  if (filterId === 'VIDEO' || filterId === 'PHOTO' || filterId === 'ARTE') {
    return ALL_ENTRIES.filter((entry) => entry.filterKey === filterId);
  }
  return ALL_ENTRIES.filter((entry) => entry.category.toLowerCase() === filterId.toLowerCase());
}

function syncUrlParam() {
  try {
    const url = new URL(window.location.href);
    if (activeFilter === 'TODO') {
      url.searchParams.delete('tipo');
    } else {
      url.searchParams.set('tipo', activeFilter.toLowerCase());
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore history errors
  }
}

function renderFilters() {
  if (!filtersHost) return;
  filtersHost.innerHTML = FILTER_DEFS.map((def) => {
    const isActive = def.id === activeFilter;
    return `
      <button
        type="button"
        data-archive-filter="${escapeHtml(def.id)}"
        aria-pressed="${String(isActive)}"
        class="fv-filter-pill ${isActive ? 'is-active' : ''} rounded-full px-4 py-2 fv-meta-tag whitespace-nowrap shrink-0 min-h-[40px] transition-colors"
      >
        ${escapeHtml(def.label)}
      </button>
    `;
  }).join('');
}

/** @param {ArchivePhotoEntry} entry */
function resolveEntryImageUrl(entry, hiRes = false) {
  if (entry.isCatalogStem && entry.coverBase) {
    return resolveVerifiedImage(entry.coverBase, hiRes).src;
  }
  return resolveOptimizedImage(entry.src, hiRes).src;
}

function renderGrid() {
  if (!gridHost) return;
  currentFiltered = getFilteredEntries(activeFilter);
  const visible = currentFiltered.slice(0, visibleLimit);

  if (countEl) {
    countEl.textContent = `${String(visible.length).padStart(2, '0')} / ${String(currentFiltered.length).padStart(2, '0')} láminas`;
  }

  gridHost.innerHTML = visible
    .map((entry, idx) => {
      const isWide = entry.orientation === '16:9' || entry.orientation === '4:3';
      const aspectClass =
        entry.orientation === '16:9'
          ? 'aspect-video'
          : entry.orientation === '4:3'
          ? 'aspect-[4/3]'
          : entry.orientation === '1:1'
          ? 'aspect-square'
          : 'aspect-[4/5]';
      const spanClass = isWide ? 'col-span-2 md:col-span-2' : 'col-span-1';

      const mediaHtml = entry.isCatalogStem
        ? `
          <div class="media-frame media-clip-reveal ${aspectClass} w-full">
            <img
              src="${escapeHtml(resolveEntryImageUrl(entry, false))}"
              alt="${escapeHtml(entry.alt)}"
              loading="${idx < 4 ? 'eager' : 'lazy'}"
              decoding="async"
              class="media-img media-zoom-target w-full h-full object-cover"
            />
          </div>
        `
        : renderMediaBlockHtml({
            rawSrc: entry.src,
            alt: entry.alt,
            sizes: isWide ? '(max-width: 767px) 94vw, 48vw' : '(max-width: 767px) 48vw, 24vw',
            preferHi: false,
            frameClass: `media-frame media-clip-reveal ${aspectClass} w-full`,
            imgClass: 'media-img media-zoom-target',
            fallbackLabel: entry.title,
            loading: idx < 4 ? 'eager' : 'lazy',
          });

      return `
        <button
          type="button"
          data-viewer-index="${idx}"
          data-cursor="Ampliar"
          class="archive-tile ${spanClass} group relative block w-full text-left cursor-pointer focus-visible:outline-none overflow-hidden"
          aria-label="${escapeHtml(entry.title)} · ${escapeHtml(entry.year)}"
        >
          ${mediaHtml}
          <span class="archive-tile-label" aria-hidden="true">
            <span>${escapeHtml(entry.title)} · ${escapeHtml(entry.year)}</span>
          </span>
        </button>
      `;
    })
    .join('');

  if (moreBtn) {
    moreBtn.classList.toggle('hidden', visible.length >= currentFiltered.length);
  }

  bindDynamicMosaicCards(gridHost);
  refreshScrollTriggers();
}

/** @param {number} idx */
function openViewer(idx) {
  if (!viewerDialog || !currentFiltered.length) return;
  const safeIdx = ((idx % currentFiltered.length) + currentFiltered.length) % currentFiltered.length;
  activeViewerIdx = safeIdx;
  const item = currentFiltered[safeIdx];

  if (viewerTitleEl) viewerTitleEl.textContent = item.title;
  if (viewerSubEl) viewerSubEl.textContent = `${item.client} · ${item.category} · ${item.year}`;
  if (viewerMetaEl) viewerMetaEl.textContent = item.caption;
  if (viewerImgEl) {
    viewerImgEl.src = resolveEntryImageUrl(item, true);
    viewerImgEl.alt = item.alt || item.title;
  }

  if (!viewerDialog.open) {
    lockPageScroll();
    viewerDialog.showModal();
  }
}

/** @param {HTMLElement} [btn] */
function triggerExport(btn) {
  if (btn) {
    const htmlBtn = /** @type {HTMLButtonElement} */ (btn);
    htmlBtn.disabled = true;
    btn.innerHTML = `<span class="export-spinner">↻</span> Abriendo portafolio...`;
  }

  const curtain = document.getElementById('page-transition-curtain');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetUrl = '/portafolio?print=1';

  if (curtain && !reduced) {
    curtain.style.setProperty('--transition-veil', '#060A10');
    curtain.classList.remove('is-entering', 'is-revealed');
    curtain.classList.add('is-active');
    window.setTimeout(() => {
      window.location.href = targetUrl;
    }, 320);
  } else {
    window.location.href = targetUrl;
  }
}

/** @type {any} */ (window).triggerExport = triggerExport;

function bootArchivo() {
  initEditorialTransitions();
  initCustomCursor();
  bindFooterSocial();
  initArchivoArtePreloader();

  const params = new URLSearchParams(window.location.search);
  activeFilter = normalizeQueryFilter(params.get('tipo'));
  if (activeFilter === 'ARTE') {
    document.documentElement.classList.add('fv-world-b');
    document.body.classList.add('fv-arte-archive');
  }

  renderFilters();
  renderGrid();

  filtersHost?.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('[data-archive-filter]') : null;
    if (!btn) return;
    const nextFilter = btn.getAttribute('data-archive-filter') || 'TODO';
    if (nextFilter === activeFilter) return;

    activeFilter = nextFilter;
    visibleLimit = PAGE_SIZE;

    const isArteWorld = activeFilter === 'ARTE';
    document.documentElement.classList.toggle('fv-world-b', isArteWorld);
    document.body.classList.toggle('fv-arte-archive', isArteWorld);

    syncUrlParam();
    renderFilters();
    renderGrid();
  });

  gridHost?.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('[data-viewer-index]') : null;
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-viewer-index') || '0');
    openViewer(idx);
  });

  moreBtn?.addEventListener('click', () => {
    visibleLimit += PAGE_SIZE;
    renderGrid();
  });

  viewerCloseBtn?.addEventListener('click', () => viewerDialog?.close());
  viewerPrevBtn?.addEventListener('click', () => openViewer(activeViewerIdx - 1));
  viewerNextBtn?.addEventListener('click', () => openViewer(activeViewerIdx + 1));

  viewerDialog?.addEventListener('click', (event) => {
    if (event.target === viewerDialog) viewerDialog.close();
  });

  viewerDialog?.addEventListener('close', () => {
    activeViewerIdx = -1;
    if (viewerImgEl) viewerImgEl.src = '';
    unlockPageScroll();
  });

  document.addEventListener('keydown', (event) => {
    if (!viewerDialog?.open) return;
    if (event.key === 'ArrowLeft') openViewer(activeViewerIdx - 1);
    else if (event.key === 'ArrowRight') openViewer(activeViewerIdx + 1);
  });

  initMotionSystem();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootArchivo, { once: true });
} else {
  bootArchivo();
}
