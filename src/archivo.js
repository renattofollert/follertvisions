// @ts-check
import { getAllPhotos, getProjectGallery, VIDEO_WORKS, PHOTO_WORKS } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { initMotionSystem, lockPageScroll, unlockPageScroll, refreshScrollTriggers } from './motion.js';
import { initEditorialTransitions } from './transitions.js';
import { initCustomCursor } from './cursor.js';
import { bindFooterSocial } from './config/social.js';
import { initThemeToggle } from './theme.js';
import { resolveDetailVideo } from './data/arte-projects.js';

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

/** @type {any[]} */
const videoCovers = VIDEO_WORKS.filter((work) => work.type === 'VIDEO' && Boolean(work.cover))
  .map((work, index) => {
    const resolvedVideo = resolveDetailVideo(work.videoUrl);
    return {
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
      type: 'VIDEO',
      orientation: work.orientation || '16:9',
      src: work.cover,
      caption: work.hook || work.title,
      alt: work.displayTitle || work.title,
      featured: Boolean(work.featured),
      order: typeof work.order === 'number' ? work.order : index + 1,
      resolvedVideo,
      embedUrl: resolvedVideo?.src || '',
      videoUrl: work.videoUrl,
    };
  })
  .sort((a, b) => {
    const yearDiff = Number.parseInt(b.year || '0', 10) - Number.parseInt(a.year || '0', 10);
    if (yearDiff !== 0) return yearDiff;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });

/** @type {any[]} */
const photoItems = (() => {
  const seen = new Set();
  /** @type {any[]} */
  const out = [];
  PHOTO_WORKS.forEach((work) => {
    const displayTitle = work.displayTitle || work.title;
    getProjectGallery(work).forEach((item, idx) => {
      const src = (item.src || '').trim();
      if (!src || seen.has(src)) return;
      seen.add(src);
      out.push({
        id: `${work.id}-P${String(idx + 1).padStart(2, '0')}`,
        workId: work.id,
        projectId: work.projectId || work.id,
        title: displayTitle,
        displayTitle,
        client: work.client,
        year: work.year,
        date: work.date || work.year,
        dateLabel: work.dateLabel || work.year,
        role: work.role,
        theme: work.platform || 'Fotografía',
        type: 'PHOTO',
        orientation: item.orientation || '4:5',
        src,
        caption: item.caption,
        alt: item.alt,
        featured: Boolean(item.featured),
        order: typeof item.order === 'number' ? item.order : 999,
        seq: out.length,
      });
    });
  });
  return out.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.featured && b.featured && a.order !== b.order) return a.order - b.order;
    const d = String(b.date).localeCompare(String(a.date));
    if (d !== 0) return d;
    return a.seq - b.seq;
  });
})();

const filtered = () => {
  /** @type {any[]} */
  let list;
  if (state.tipo === 'video') list = videoCovers;
  else if (state.tipo === 'foto') list = photoItems;
  else list = all;
  return list.filter((p) => state.proyecto === 'todos' || p.projectId === state.proyecto);
};

const projects = [...new Map(all.map((p) => [p.projectId, p.title])).entries()];
const tipos = [['todos', 'Todo'], ['foto', 'Fotografía'], ['video', 'Audiovisual']];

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
    `shrink-0 fv-filter-pill rounded-full ${active ? 'is-active' : ''} px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] min-h-[44px] transition-colors`;
  filtersEl.innerHTML =
    tipos.map(([k, l]) => `<button data-tipo="${k}" class="${pill(state.tipo === k)}" aria-pressed="${state.tipo === k}">${l}</button>`).join('') +
    `<select id="proj" class="shrink-0 fv-filter-pill rounded-full px-4 min-h-[44px] max-w-[195px] sm:max-w-[280px] truncate font-mono text-[11px] uppercase tracking-[0.08em]" aria-label="Filtrar por proyecto">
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

  if (countEl) countEl.textContent = `${String(visible.length).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  gridEl.innerHTML = list.length
    ? visible
        .map((p, i) => {
          const span = p.orientation === '16:9' ? 'md:col-span-2' : '';
          const ratio = p.orientation === '16:9' ? 'aspect-[16/9]' : p.orientation === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]';
          const opt = resolveOptimizedImage(p.src, false);
          const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
          const srcsetAttr = opt.srcset ? `data-srcset="${esc(opt.srcset)}" sizes="(max-width: 767px) 50vw, 25vw"` : '';
          const playable = Boolean(p.resolvedVideo);
          const focusClass = p.orientation === '9:16' || p.orientation === '3:4' ? 'object-[50%_20%]' : '';
          return `
        <button data-i="${i}" data-work-id="${esc(p.workId)}" data-cursor="${playable ? 'Reproducir' : 'Ampliar'}" class="media-clip-reveal group relative block ${span} ${ratio} overflow-hidden rounded-[18px] fv-card-frame text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-red)]" aria-label="${playable ? 'Reproducir' : 'Abrir'} ${esc(p.title)}">
          <img data-src="${esc(opt.src)}" ${srcsetAttr} ${dims} alt="${esc(p.alt)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover ${focusClass} transition-transform duration-500 group-hover:scale-[1.035]" />
          <span class="absolute inset-0 bg-gradient-to-t from-[#090A0D]/92 via-[#090A0D]/20 to-transparent pointer-events-none"></span>
          ${playable ? '<span class="rounded-full absolute top-2.5 right-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#E8E8E2] bg-[#090A0D]/80 px-2.5 py-1">▶ VIDEO</span>' : ''}
          <span class="absolute inset-x-0 bottom-0 p-3 pt-10 md:p-4 md:pt-10 min-w-0">
            <span class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-red)] min-w-0">
              <span class="tabular-nums shrink-0">${String(i + 1).padStart(2, '0')}</span>
              <span class="w-4 sm:w-5 h-px bg-[var(--accent-red)]/55 shrink-0" aria-hidden="true"></span>
              <span class="truncate">${esc(p.client)}</span>
            </span>
            <span class="mt-1.5 block font-display font-bold uppercase text-xs md:text-sm leading-[1.18] pb-0.5 text-[#E8E8E2] line-clamp-2">${esc(p.title)}</span>
            <span class="mt-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#E8E8E2]/75 truncate">${esc(p.year)} · ${esc(p.theme)}</span>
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
/** @type {any | null} */
let selectedViewerItem = null;
let current = -1;

/** @type {HTMLIFrameElement | null} */
let videoFrame = null;
/** @type {HTMLVideoElement | null} */
let directVideoEl = null;

/**
 * @param {{ kind: 'video' | 'iframe'; src: string; platform: string }} resolved
 * @param {string} title
 * @param {string} orientation
 * @param {string} posterSrc
 * @param {string} altText
 */
function showVideo(resolved, title, orientation, posterSrc, altText) {
  const imgEl = /** @type {HTMLImageElement | null} */ ($('viewer-img'));
  const stage = imgEl?.parentElement;
  if (!imgEl || !stage) return;

  hideVideo();
  const vertical = orientation === '9:16';

  if (resolved.kind === 'video') {
    if (!directVideoEl) {
      directVideoEl = document.createElement('video');
      directVideoEl.controls = true;
      directVideoEl.autoplay = true;
      directVideoEl.playsInline = true;
      directVideoEl.preload = 'metadata';
      directVideoEl.className = 'block mx-auto bg-[#090A0D] object-contain';
      stage.appendChild(directVideoEl);
    }
    directVideoEl.poster = posterSrc;
    directVideoEl.style.width = vertical ? 'min(100%, 44svh)' : '100%';
    directVideoEl.style.aspectRatio = vertical ? '9 / 16' : '16 / 9';
    directVideoEl.style.maxHeight = '72svh';
    directVideoEl.style.display = 'block';
    directVideoEl.onerror = () => {
      hideVideo();
      imgEl.src = posterSrc;
      imgEl.alt = altText;
    };
    directVideoEl.src = resolved.src;
    imgEl.style.display = 'none';
    return;
  }

  if (!videoFrame) {
    videoFrame = document.createElement('iframe');
    videoFrame.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
    );
    videoFrame.setAttribute('allowfullscreen', '');
    videoFrame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    videoFrame.className = 'block mx-auto border-0 bg-[#090A0D]';
    stage.appendChild(videoFrame);
  }
  const sep = resolved.src.includes('?') ? '&' : '?';
  videoFrame.title = title;
  videoFrame.style.width = vertical ? 'min(100%, 44svh)' : '100%';
  videoFrame.style.aspectRatio = vertical ? '9 / 16' : '16 / 9';
  videoFrame.style.maxHeight = '72svh';
  videoFrame.style.display = 'block';
  videoFrame.src = `${resolved.src}${sep}autoplay=1`;
  imgEl.style.display = 'none';
}

function hideVideo() {
  const imgEl = /** @type {HTMLImageElement | null} */ ($('viewer-img'));
  if (videoFrame) {
    videoFrame.src = 'about:blank';
    videoFrame.style.display = 'none';
  }
  if (directVideoEl) {
    directVideoEl.pause();
    directVideoEl.onerror = null;
    directVideoEl.removeAttribute('src');
    directVideoEl.load();
    directVideoEl.style.display = 'none';
  }
  if (imgEl) imgEl.style.display = '';
}

function resetViewerState() {
  selectedViewerItem = null;
  current = -1;
  if (viewer) delete viewer.dataset.projectKey;
  hideVideo();
  const titleEl = $('viewer-title');
  const subEl = $('viewer-sub');
  const metaEl = $('viewer-meta');
  const imgEl = /** @type {HTMLImageElement | null} */ ($('viewer-img'));
  if (titleEl) titleEl.textContent = '';
  if (subEl) subEl.textContent = '';
  if (metaEl) metaEl.textContent = '';
  if (imgEl) {
    imgEl.removeAttribute('src');
    imgEl.alt = '';
  }
}

/** @param {number} i */
function openViewer(i) {
  const list = filtered();
  if (!list.length || !viewer) return;
  current = ((i % list.length) + list.length) % list.length;
  selectedViewerItem = list[current];
  const p = selectedViewerItem;
  if (!p) return;
  viewer.dataset.projectKey = p.id;
  const optHi = resolveOptimizedImage(p.src, true);

  const titleEl = $('viewer-title');
  const subEl = $('viewer-sub');
  const imgEl = /** @type {HTMLImageElement | null} */ ($('viewer-img'));
  const metaEl = $('viewer-meta');

  if (titleEl) titleEl.textContent = p.title;
  if (subEl) subEl.textContent = `${p.client} · ${p.year}`;
  if (metaEl) metaEl.textContent = p.caption;

  if (p.resolvedVideo) {
    showVideo(p.resolvedVideo, p.title, p.orientation, optHi.src, p.alt);
  } else {
    hideVideo();
    if (imgEl) {
      imgEl.src = optHi.src;
      if (optHi.width && optHi.height) {
        imgEl.width = optHi.width;
        imgEl.height = optHi.height;
      }
      imgEl.alt = p.alt;
    }
  }

  if (!viewer.open) {
    lockPageScroll();
    viewer.showModal();
  }
}

$('viewer-close')?.addEventListener('click', () => viewer?.close());
$('viewer-prev')?.addEventListener('click', () => openViewer(current - 1));
$('viewer-next')?.addEventListener('click', () => openViewer(current + 1));
viewer?.addEventListener('close', () => {
  resetViewerState();
  unlockPageScroll();
});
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
    curtain.style.setProperty('--transition-veil', '#090A0D');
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
