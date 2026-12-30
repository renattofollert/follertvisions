// @ts-check
import { initSharedHeader } from './components/header.js';
import { renderMediaBlockHtml, escapeHtml } from './components/ui.js';
import { openMedia } from './components/media-controller.js';
import { getAllPhotos, WORKS } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { CATALOG_ITEMS, resolveVerifiedImage, buildPictureHTML } from './data/catalog.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial } from './config/social.js';

/**
 * @typedef {{
 *   id: string;
 *   projectKey: string;
 *   title: string;
 *   client: string;
 *   year: string;
 *   category: string;
 *   filterKey: string;
 *   orientation: string;
 *   src: string;
 *   caption: string;
 *   alt: string;
 *   isCatalogStem?: boolean;
 *   coverBase?: string;
 * }} ArchiveEntry
 */

const PAGE_SIZE = 16;

const FILTER_DEFS = [
  { id: 'TODO', label: 'Todo' },
  { id: 'VIDEO', label: 'Audiovisual' },
  { id: 'PHOTO', label: 'Fotografía' },
  { id: 'ARTE', label: 'Arte' },
  { id: 'Paisaje', label: 'Paisaje' },
  { id: 'Retrato', label: 'Retrato' },
  { id: 'Editorial', label: 'Editorial' },
  { id: 'Documental', label: 'Documental' },
];

/** @returns {ArchiveEntry[]} */
function buildEntries() {
  const photos = getAllPhotos().map((photo) => {
    const isVideo = photo.type === 'VIDEO' || photo.type === 'CAMPAIGN';
    return {
      id: photo.id,
      projectKey: photo.projectId || photo.title.toLowerCase(),
      title: photo.displayTitle || photo.title,
      client: photo.client,
      year: photo.year,
      category: photo.category || photo.theme || (isVideo ? 'Audiovisual' : 'Fotografía'),
      filterKey: isVideo ? 'VIDEO' : 'PHOTO',
      orientation: photo.orientation || '4:5',
      src: photo.src,
      caption: photo.caption || photo.title,
      alt: photo.alt || photo.title,
    };
  });

  const existingTitles = new Set(photos.map((p) => p.title.toLowerCase()));
  const arteItems = CATALOG_ITEMS.filter((item) => item.discipline === 'arte')
    .filter((item) => !existingTitles.has(item.title.toLowerCase()))
    .map((item) => ({
      id: item.id,
      projectKey: item.id,
      title: item.title,
      client: item.client,
      year: item.year,
      category: 'Arte',
      filterKey: 'ARTE',
      orientation: item.aspectRatio === '16/9' ? '16:9' : item.aspectRatio === '1/1' ? '1:1' : '4:5',
      src: resolveVerifiedImage(item.coverBase, false).src,
      caption: item.briefShort,
      alt: item.alt,
      isCatalogStem: true,
      coverBase: item.coverBase,
    }));

  return [...photos, ...arteItems];
}

const ALL_ENTRIES = buildEntries();
let activeFilter = 'TODO';
/** @type {'grid' | 'grouped'} */
let viewMode = 'grid';
let visibleLimit = PAGE_SIZE;
/** @type {ArchiveEntry[]} */
let currentFiltered = [];

const filtersHost = document.getElementById('filters');
const gridHost = document.getElementById('grid');
const countEl = document.getElementById('count');
const moreBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('more'));
const viewModeBtns = Array.from(document.querySelectorAll('[data-view-mode]'));

/** @param {string | null} raw */
function normalizeFilter(raw) {
  const val = (raw || '').trim().toLowerCase();
  if (!val || val === 'todo' || val === 'all') return 'TODO';
  if (val === 'video' || val === 'audiovisual' || val === 'campanas') return 'VIDEO';
  if (val === 'foto' || val === 'photo' || val === 'fotografia') return 'PHOTO';
  if (val === 'arte') return 'ARTE';
  const match = FILTER_DEFS.find((d) => d.id.toLowerCase() === val);
  return match ? match.id : 'TODO';
}

/** @param {ArchiveEntry} entry */
function getImageUrl(entry, hiRes = false) {
  if (entry.isCatalogStem && entry.coverBase) {
    return resolveVerifiedImage(entry.coverBase, hiRes).src;
  }
  return resolveOptimizedImage(entry.src, hiRes).src;
}

/** @param {ArchiveEntry} entry */
function aspect(entry) {
  const info = entry.coverBase ? resolveVerifiedImage(entry.coverBase) : resolveOptimizedImage(entry.src);
  if (info.width && info.height) return info.width / info.height;
  const [w, h] = entry.orientation.split(':').map(Number);
  return w > 0 && h > 0 ? w / h : 1;
}

/**
 * Keep DOM, keyboard and inspector order identical. Each batch has its own
 * spreads so adding photos never reshuffles the previous page.
 * @param {Array<{entry: ArchiveEntry, index: number}>} items
 * @param {boolean} [firstGroup]
 */
function spreads(items, firstGroup = true) {
  const values = items.map(item => ({...item, ratio:aspect(item.entry)}));
  let html = '';
  for (let start = 0; start < values.length;) {
    const first = values[start];
    const second = values[start+1];
    const third = values[start+2];
    const pair = second && first.ratio + second.ratio;
    let length = 1;
    if (second) {
      if (third && pair < 1.95 && pair + third.ratio < 3.25) length = 3;
      else if (third && first.ratio > 1.45 && start > 0 && start % 5 === 0) length = 1;
      else length = 2;
    }
    const row = values.slice(start, start+length);
    const total = row.reduce((sum, v) => sum + v.ratio, 0);
    const layout = length === 1 ? (first.ratio < 1 ? 'portrait' : 'panorama') :
      length === 3 ? 'triptych' : pair < 1.8 ? 'pair' : 'spread-wide';
    html += `<div class="spread ${layout}">`;
    const pairStart = row.findIndex((v,i) => v.ratio < 1.1 && row[i+1]?.ratio < 1.1);
    row.forEach(({entry, index, ratio}, position) => {
      const paired = pairStart >= 0 && (position === pairStart || position === pairStart + 1);
      const sizes = `(max-width: 640px) ${paired ? 44 : 92}vw, ${Math.ceil(92 * ratio / total)}vw`;
      const eager = firstGroup && start === 0 && position === 0;
      const loading = eager ? 'eager' : 'lazy';
      const fetchPriority = eager ? 'high' : undefined;
      const media = entry.coverBase
        ? buildPictureHTML(entry.coverBase,entry.alt,{sizes,loading,fetchPriority,className:'media-img'})
        : renderMediaBlockHtml({rawSrc:entry.src, alt:entry.alt, sizes, loading, fetchPriority, frameClass:'media-frame', imgClass:'media-img'});
      const frame = entry.coverBase ? `<span class="media-frame">${media}</span>` : media;
      const action = entry.filterKey === 'VIDEO' ? 'Abrir proyecto' : 'Ampliar';
      const title = escapeHtml(entry.title);
      const detail = escapeHtml(entry.caption || entry.year);
      const link = entry.filterKey === 'VIDEO' ? '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 14 14 2M3 2h11v11"/></svg>' : '';
      html += `<button type="button" data-viewer-index="${index}" class="archive-tile${paired ? ' paired' : ''}" style="--ratio:${ratio.toFixed(5)}" aria-label="${action} ${title} · ${detail}">
        ${frame}
        <span class="plate-caption" aria-hidden="true"><span>${viewMode === 'grouped' ? detail : title}</span>${link}${viewMode === 'grid' ? '<small>'+escapeHtml(entry.year)+'</small>' : ''}</span>
      </button>`;
    });
    html += '</div>';
    start += length;
  }
  return html;
}

function renderFilters() {
  if (!filtersHost) return;
  filtersHost.innerHTML = FILTER_DEFS.map((def) => {
    const active = def.id === activeFilter;
    return `
      <button
        type="button"
        data-archive-filter="${escapeHtml(def.id)}"
        aria-pressed="${String(active)}"
        class="filter-tab ${active ? 'is-active' : ''}"
      >${escapeHtml(def.label)}</button>
    `;
  }).join('');
}

function syncViewModeButtons() {
  viewModeBtns.forEach((btn) => {
    const isCurrent = btn.getAttribute('data-view-mode') === viewMode;
    btn.classList.toggle('is-active', isCurrent);
    btn.setAttribute('aria-pressed', String(isCurrent));
  });
}

function renderGrid(append = false) {
  if (!gridHost) return;
  currentFiltered =
    activeFilter === 'TODO'
      ? ALL_ENTRIES
      : activeFilter === 'VIDEO' || activeFilter === 'PHOTO' || activeFilter === 'ARTE'
      ? ALL_ENTRIES.filter((entry) => entry.filterKey === activeFilter)
      : ALL_ENTRIES.filter((entry) => entry.category.toLowerCase() === activeFilter.toLowerCase());

  if (!currentFiltered.length) {
    gridHost.className = 'archive-grid';
    gridHost.innerHTML = '<p class="empty-book">Aún no hay obras en esta selección.</p>';
    if (countEl) countEl.textContent = 'Sin obras';
    moreBtn?.classList.add('hidden');
    return;
  }

  if (viewMode === 'grouped') {
    /** @type {Map<string, { projectKey: string; title: string; client: string; year: string; category: string; filterKey: string; items: Array<{ entry: ArchiveEntry; index: number }> }>} */
    const groups = new Map();
    currentFiltered.forEach((entry, index) => {
      const existing = groups.get(entry.projectKey);
      if (existing) {
        existing.items.push({ entry, index });
      } else {
        groups.set(entry.projectKey, {
          projectKey: entry.projectKey,
          title: entry.title,
          client: entry.client,
          year: entry.year,
          category: entry.category,
          filterKey: entry.filterKey,
          items: [{ entry, index }],
        });
      }
    });

    if (countEl) {
      countEl.textContent = `${String(groups.size).padStart(2, '0')} series · ${String(currentFiltered.length).padStart(2, '0')} láminas`;
    }

    const knownWorkKeys = new Set(WORKS.map((w) => w.projectId || w.id));
    gridHost.className = 'archive-grouped';
    gridHost.innerHTML = Array.from(groups.values())
      .map((group, i) => {
        const tilesHtml = spreads(group.items, i === 0);
        const canOpenProject = knownWorkKeys.has(group.projectKey);
        const titleHtml = canOpenProject
          ? `<h2 class="archive-group__title"><button type="button" data-open-project="${escapeHtml(group.projectKey)}" data-open-kind="${group.filterKey === 'VIDEO' ? 'VIDEO' : 'SERIES'}" class="archive-group__title-btn" aria-label="Abrir proyecto ${escapeHtml(group.title)}">${escapeHtml(group.title)} <span class="fv-accent-text" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span></button></h2>`
          : `<h2 class="archive-group__title">${escapeHtml(group.title)}</h2>`;
        return `
          <section class="archive-group">
            <header class="archive-group__header">
              <div class="min-w-0">
                ${titleHtml}
                <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(group.client)} · ${escapeHtml(group.category)} · ${escapeHtml(group.year)}</p>
              </div>
              <span class="fv-meta-tag fv-muted-text tabular-nums shrink-0">${String(group.items.length).padStart(2, '0')} ${group.items.length === 1 ? 'lámina' : 'láminas'}</span>
            </header>
            <div class="archive-group__grid">${tilesHtml}</div>
          </section>
        `;
      })
      .join('');

    if (moreBtn) moreBtn.classList.add('hidden');
    return;
  }

  const visible = currentFiltered.slice(0, visibleLimit);
  if (countEl) {
    countEl.textContent = `${String(visible.length).padStart(2, '0')} / ${String(currentFiltered.length).padStart(2, '0')} láminas`;
  }

  gridHost.className = 'archive-grid';
  const offset = append ? visibleLimit - PAGE_SIZE : 0;
  if (!append) gridHost.replaceChildren();
  const items = visible.slice(offset).map((entry, i) => ({entry,index:i+offset}));
  gridHost.insertAdjacentHTML('beforeend', spreads(items, !append));
  if (append) {
    const next = gridHost.querySelector(`[data-viewer-index="${offset}"]`);
    if (next instanceof HTMLElement) next.focus();
  }

  if (moreBtn) {
    moreBtn.classList.toggle('hidden', visible.length >= currentFiltered.length);
  }
}

function bootArchivo() {
  initSharedHeader({ activeRoute: 'archivo' });
  initEditorialTransitions();
  bindFooterSocial();

  const params = new URLSearchParams(window.location.search);
  activeFilter = normalizeFilter(params.get('tipo'));
  if (params.get('vista') === 'proyectos') {
    viewMode = 'grouped';
  }

  renderFilters();
  syncViewModeButtons();
  renderGrid();

  filtersHost?.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('[data-archive-filter]') : null;
    if (!btn) return;
    const next = btn.getAttribute('data-archive-filter') || 'TODO';
    if (next === activeFilter) return;
    activeFilter = next;
    visibleLimit = PAGE_SIZE;

    try {
      const url = new URL(window.location.href);
      if (activeFilter === 'TODO') url.searchParams.delete('tipo');
      else url.searchParams.set('tipo', activeFilter.toLowerCase());
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }

    renderFilters();
    const selected = filtersHost?.querySelector('button[aria-pressed=true]');
    if (selected instanceof HTMLElement) selected.focus({preventScroll:true});
    renderGrid();
  });

  viewModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-view-mode') === 'grouped' ? 'grouped' : 'grid';
      if (next === viewMode) return;
      viewMode = next;
      visibleLimit = PAGE_SIZE;
      try {
        const url = new URL(window.location.href);
        if (viewMode === 'grouped') url.searchParams.set('vista', 'proyectos');
        else url.searchParams.delete('vista');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
      syncViewModeButtons();
      renderGrid();
    });
  });

  gridHost?.addEventListener('click', (event) => {
    const projectIds = currentFiltered.map(item => item.projectKey);
    const projectBtn = event.target instanceof Element ? event.target.closest('[data-open-project]') : null;
    if (projectBtn instanceof HTMLElement) {
      const projectId = projectBtn.getAttribute('data-open-project') || '';
      const kind = projectBtn.getAttribute('data-open-kind') === 'VIDEO' ? 'VIDEO' : 'SERIES';
      openMedia(
        { kind, projectId },
        { sourcePage: 'archivo', projectIds, activeFilter, triggerEl: projectBtn }
      );
      return;
    }

    const btn = event.target instanceof Element ? event.target.closest('[data-viewer-index]') : null;
    if (!(btn instanceof HTMLElement)) return;
    const idx = Number(btn.getAttribute('data-viewer-index') || '0');
    const entry = currentFiltered[idx];
    if (!entry) return;

    // Audiovisual entries matched in WORKS open in Project Viewer; individual photos open in Image Inspector.
    if (entry.filterKey === 'VIDEO') {
      const matchedWork = WORKS.find((w) => w.projectId === entry.projectKey || w.id === entry.projectKey);
      if (matchedWork) {
        openMedia(
          { kind: 'VIDEO', projectId: matchedWork.projectId || matchedWork.id, frameSrc: entry.src },
          { sourcePage: 'archivo', projectIds, activeFilter, index: idx, triggerEl: btn }
        );
        return;
      }
    }

    const stills = currentFiltered.filter(item => item.filterKey !== 'VIDEO' || item === entry);
    const items = stills.map((item) => ({
      src: getImageUrl(item, true),
      alt: item.alt,
      caption: item.caption && item.caption !== item.title ? `${item.title} — ${item.caption}` : `${item.title} · ${item.year}`,
    }));
    openMedia(
      { kind: 'SINGLE_PHOTO', images: items, imageIndex: stills.indexOf(entry) },
      { sourcePage: 'archivo', projectIds, activeFilter, index: idx, triggerEl: btn }
    );
  });

  moreBtn?.addEventListener('click', () => {
    visibleLimit += PAGE_SIZE;
    renderGrid(true);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootArchivo, { once: true });
} else {
  bootArchivo();
}
