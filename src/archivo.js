// @ts-check
import { getAllPhotos, VIDEO_WORKS } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { initMotionSystem, lockPageScroll, unlockPageScroll, refreshScrollTriggers } from './motion.js';
import { initEditorialTransitions } from './transitions.js';
import { initCustomCursor } from './cursor.js';
import { bindFooterSocial } from './config/social.js';
import { initThemeToggle } from './theme.js';

initThemeToggle();
initMotionSystem();
initCustomCursor();
initEditorialTransitions();
bindFooterSocial();

const PAGE = 18;
const all = getAllPhotos();
const params = new URLSearchParams(location.search);
const state = {
  tipo: params.get('tipo') || 'todos',
  proyecto: params.get('proyecto') || 'todos',
  shown: PAGE,
};

/** @param {string} id */
const $ = (id) => document.getElementById(id);
/** @param {string | number | undefined} s */
const esc = (s) => {
  /** @type {Record<string, string>} */
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(s ?? '').replace(/[&<>"']/g, (c) => map[c] || c);
};

/** @type {import('./data/works.js').CatalogPhoto[]} */
const videoCovers = VIDEO_WORKS.filter((work) => work.type === 'VIDEO' && Boolean(work.cover)).map((work, index) => ({
  id: `${work.id}-COVER`,
  workId: work.id,
  projectId: work.projectId || work.id,
  title: work.displayTitle || work.title,
  displayTitle: work.displayTitle || work.title,
  client: work.client,
  year: work.year,
  date: work.date || work.year,
  dateLabel: work.dateLabel || work.year,
  role: work.role,
  theme:
    (Array.isArray(work.tags) && work.tags.find((tag) => tag !== 'VIDEO' && tag !== 'Campañas' && tag !== work.platform)) ||
    work.platform ||
    'Audiovisual',
  type: /** @type {import('./data/works.js').CatalogPhoto['type']} */ ('VIDEO'),
  orientation: work.orientation || '16:9',
  src: /** @type {string} */ (work.cover),
  caption: work.hook || work.title,
  alt: work.displayTitle || work.title,
  featured: Boolean(work.featured),
  order: typeof work.order === 'number' ? work.order : index + 1,
})).sort((a, b) => {
  const yearDiff = Number.parseInt(b.year || '0', 10) - Number.parseInt(a.year || '0', 10);
  if (yearDiff !== 0) return yearDiff;
  return String(b.date || '').localeCompare(String(a.date || ''));
});

/** @param {import('./data/works.js').CatalogPhoto} p */
const matchTipo = (p) =>
  state.tipo === 'todos' ||
  (state.tipo === 'foto' && p.type === 'PHOTO') ||
  (state.tipo === 'arte' && /** @type {string} */ (p.type) === 'ART');

const filtered = () => {
  if (state.tipo === 'video') {
    return videoCovers.filter((p) => state.proyecto === 'todos' || p.projectId === state.proyecto);
  }
  return all.filter((p) => matchTipo(p) && (state.proyecto === 'todos' || p.projectId === state.proyecto));
};

const projects = [...new Map(all.map((p) => [p.projectId, p.title])).entries()];
const tipos = [['todos', 'Todo'], ['foto', 'Fotografía'], ['video', 'Audiovisual'], ['arte', 'Artes']];

function syncUrl() {
  const q = new URLSearchParams();
  if (state.tipo !== 'todos') q.set('tipo', state.tipo);
  if (state.proyecto !== 'todos') q.set('proyecto', state.proyecto);
  const next = q.toString() ? `?${q}` : location.pathname;
  if (next !== location.search + location.pathname && next !== location.pathname) history.replaceState(null, '', next);
}

function renderFilters() {
  const filtersEl = $('filters');
  if (!filtersEl) return;
  /** @param {boolean} active */
  const pill = (active) =>
    `shrink-0 fv-filter-pill ${active ? 'is-active' : ''} px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] min-h-[44px] transition-colors`;
  filtersEl.innerHTML =
    tipos.map(([k, l]) => `<button data-tipo="${k}" class="${pill(state.tipo === k)}" aria-pressed="${state.tipo === k}">${l}</button>`).join('') +
    `<select id="proj" class="shrink-0 fv-filter-pill px-4 min-h-[44px] font-mono text-[11px] uppercase tracking-[0.08em]" aria-label="Filtrar por proyecto">
      <option value="todos">Todos los proyectos</option>
      ${projects.map(([id, t]) => `<option value="${esc(id)}" ${state.proyecto === id ? 'selected' : ''}>${esc(t)}</option>`).join('')}
    </select>`;
  filtersEl.querySelectorAll('[data-tipo]').forEach((b) =>
    b.addEventListener('click', () => {
      state.tipo = /** @type {HTMLElement} */ (b).dataset.tipo || 'todos';
      state.shown = PAGE;
      update();
    })
  );
  const projSelect = /** @type {HTMLSelectElement | null} */ ($('proj'));
  projSelect?.addEventListener('change', (e) => {
    state.proyecto = /** @type {HTMLSelectElement} */ (e.target).value;
    state.shown = PAGE;
    update();
  });
}

/** @type {IntersectionObserver | null} */
let archiveImageObserver = null;

/** @param {HTMLImageElement} img */
function loadArchiveImage(img) {
  const src = img.getAttribute('data-src');
  if (!src) return;
  const srcset = img.getAttribute('data-srcset');
  img.loading = 'eager';
  if (srcset) {
    img.srcset = srcset;
    img.removeAttribute('data-srcset');
  }
  img.src = src;
  img.removeAttribute('data-src');
}

/** @param {ParentNode} container */
function observeArchiveImages(container) {
  const imgs = /** @type {HTMLImageElement[]} */ (Array.from(container.querySelectorAll('img[data-src]')));
  if (!imgs.length) return;
  if (typeof IntersectionObserver !== 'function') {
    imgs.forEach(loadArchiveImage);
    return;
  }
  if (!archiveImageObserver) {
    archiveImageObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          loadArchiveImage(/** @type {HTMLImageElement} */ (entry.target));
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px 600px 0px' }
    );
  }
  imgs.forEach((img) => {
    const rect = img.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 800) {
      loadArchiveImage(img);
    } else {
      archiveImageObserver?.observe(img);
    }
  });
}

function renderGrid() {
  const list = filtered();
  const visible = list.slice(0, state.shown);
  const countEl = $('count');
  const gridEl = $('grid');
  const moreBtn = $('more');
  if (!gridEl) return;

  if (countEl) countEl.textContent = `[ ${String(visible.length).padStart(2, '0')} / ${String(list.length).padStart(2, '0')} ]`;
  gridEl.innerHTML = list.length
    ? visible
        .map((p, i) => {
          const span = p.orientation === '16:9' ? 'md:col-span-2' : '';
          const ratio = p.orientation === '16:9' ? 'aspect-[16/9]' : p.orientation === '9:16' ? 'aspect-[9/16]' : 'aspect-[4:5]';
          const opt = resolveOptimizedImage(p.src, false);
          const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
          const srcsetAttr = opt.srcset ? `data-srcset="${esc(opt.srcset)}" sizes="(max-width: 767px) 50vw, 25vw"` : '';
          return `
        <button data-i="${i}" data-work-id="${esc(p.workId)}" data-cursor="Ampliar" class="media-clip-reveal group relative block ${span} ${ratio} overflow-hidden fv-card-frame text-left focus-visible:outline-2 focus-visible:outline-[#FF6A1A]" aria-label="Abrir ${esc(p.title)}">
          <img data-src="${esc(opt.src)}" ${srcsetAttr} ${dims} alt="${esc(p.alt)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.035]" />
          <span class="absolute inset-0 bg-gradient-to-t from-[#080808]/88 via-[#080808]/12 to-transparent pointer-events-none"></span>
          <span class="absolute inset-x-0 bottom-0 p-3 md:p-4">
            <span class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#FF6A1A]">
              <span class="tabular-nums">[ ${String(i + 1).padStart(2, '0')} ]</span>
              <span class="w-5 h-px bg-[#FF6A1A]/50" aria-hidden="true"></span>
              <span class="truncate">${esc(p.client)}</span>
            </span>
            <span class="mt-1.5 block font-display font-bold uppercase text-xs md:text-sm leading-tight text-[#F2F2EE] truncate">${esc(p.title)}</span>
            <span class="mt-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#F2F2EE]/70 truncate">${esc(p.year)} · ${esc(p.theme)}</span>
          </span>
        </button>`;
        })
        .join('')
    : `<p class="col-span-full py-16 text-center font-sans fv-muted-text">No hay piezas con este filtro todavía.</p>`;
  moreBtn?.classList.toggle('hidden', state.shown >= list.length);
  observeArchiveImages(gridEl);
  refreshScrollTriggers();
  gridEl.querySelectorAll('[data-i]').forEach((b) =>
    b.addEventListener('click', () => openViewer(Number(/** @type {HTMLElement} */ (b).dataset.i || 0)))
  );
}

const viewer = /** @type {HTMLDialogElement | null} */ ($('viewer'));
let current = 0;

/** @param {number} i */
function openViewer(i) {
  const list = filtered();
  if (!list.length || !viewer) return;
  current = (i + list.length) % list.length;
  const p = list[current];
  const optHi = resolveOptimizedImage(p.src, true);

  const titleEl = $('viewer-title');
  const subEl = $('viewer-sub');
  const imgEl = /** @type {HTMLImageElement | null} */ ($('viewer-img'));
  const metaEl = $('viewer-meta');

  if (titleEl) titleEl.textContent = p.title;
  if (subEl) subEl.textContent = `${p.client} · ${p.year}`;
  if (imgEl) {
    imgEl.src = optHi.src;
    if (optHi.width && optHi.height) {
      imgEl.width = optHi.width;
      imgEl.height = optHi.height;
    }
    imgEl.alt = p.alt;
  }
  if (metaEl) metaEl.textContent = p.caption;
  if (!viewer.open) {
    lockPageScroll();
    viewer.showModal();
  }
}

$('viewer-close')?.addEventListener('click', () => viewer?.close());
$('viewer-prev')?.addEventListener('click', () => openViewer(current - 1));
$('viewer-next')?.addEventListener('click', () => openViewer(current + 1));
viewer?.addEventListener('close', unlockPageScroll);
viewer?.addEventListener('click', (e) => {
  if (e.target === viewer) viewer.close();
});
document.addEventListener('keydown', (e) => {
  if (!viewer?.open) return;
  if (e.key === 'ArrowLeft') openViewer(current - 1);
  if (e.key === 'ArrowRight') openViewer(current + 1);
});

$('more')?.addEventListener('click', () => {
  state.shown += PAGE;
  renderGrid();
});

function update() {
  syncUrl();
  renderFilters();
  renderGrid();
}

update();

/** @param {HTMLElement} btn */
function triggerExport(btn) {
  if (btn) {
    /** @type {HTMLButtonElement} */ (/** @type {unknown} */ (btn)).disabled = true;
    btn.innerHTML = `<span class="export-spinner">↻</span> Abriendo portafolio...`;
  }

  const curtain = document.getElementById('page-transition-curtain');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetUrl = '/portafolio?print=1';

  if (curtain && !reduced) {
    const isDay = document.documentElement.classList.contains('theme-day');
    curtain.style.setProperty('--transition-veil', isDay ? '#F2F2EE' : '#080808');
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