import { getAllPhotos } from './data/works.js';

const PAGE = 18;
const all = getAllPhotos();
const params = new URLSearchParams(location.search);
const state = {
  tipo: params.get('tipo') || 'todos',
  proyecto: params.get('proyecto') || 'todos',
  shown: PAGE,
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const matchTipo = (p) =>
  state.tipo === 'todos' ||
  (state.tipo === 'foto' && p.type === 'PHOTO') ||
  (state.tipo === 'video' && (p.type === 'VIDEO' || p.type === 'CAMPAIGN')) ||
  (state.tipo === 'arte' && p.type === 'ART');

const filtered = () =>
  all.filter((p) => matchTipo(p) && (state.proyecto === 'todos' || p.projectId === state.proyecto));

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
  const pill = (active) =>
    `shrink-0 px-5 py-2.5 rounded-full border text-xs font-medium min-h-[44px] transition-colors ${
      active ? 'bg-[#FF6A1A] border-[#FF6A1A] text-[#080808]' : 'bg-[#111111] border-white/[0.08] text-[#8A8A85] hover:border-[#FF6A1A]/60 hover:text-[#F4F4F0]'
    }`;
  $('filters').innerHTML =
    tipos.map(([k, l]) => `<button data-tipo="${k}" class="${pill(state.tipo === k)}" aria-pressed="${state.tipo === k}">${l}</button>`).join('') +
    `<select id="proj" class="shrink-0 px-4 min-h-[44px] rounded-full bg-[#111111] border border-white/[0.08] text-xs text-[#F4F4F0]" aria-label="Filtrar por proyecto">
      <option value="todos">Todos los proyectos</option>
      ${projects.map(([id, t]) => `<option value="${esc(id)}" ${state.proyecto === id ? 'selected' : ''}>${esc(t)}</option>`).join('')}
    </select>`;
  $('filters').querySelectorAll('[data-tipo]').forEach((b) =>
    b.addEventListener('click', () => { state.tipo = b.dataset.tipo; state.shown = PAGE; update(); }));
  $('proj').addEventListener('change', (e) => { state.proyecto = e.target.value; state.shown = PAGE; update(); });
}

let archiveImageObserver = null;

function loadArchiveImage(img) {
  const src = img.getAttribute('data-src');
  if (!src) return;
  const reveal = () => {
    img.classList.remove('opacity-0');
    img.classList.add('opacity-100');
  };
  img.addEventListener('load', reveal, { once: true });
  img.addEventListener('error', reveal, { once: true });
  img.loading = 'eager';
  img.src = src;
  img.removeAttribute('data-src');
  if (img.complete) reveal();
}

function observeArchiveImages(container) {
  const imgs = Array.from(container.querySelectorAll('img[data-src]'));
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
          loadArchiveImage(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px 300px 0px' }
    );
  }
  imgs.forEach((img) => archiveImageObserver.observe(img));
}

function renderGrid() {
  const list = filtered();
  const visible = list.slice(0, state.shown);
  $('count').textContent = `Mostrando ${visible.length} de ${list.length}`;
  $('grid').innerHTML = list.length
    ? visible.map((p, i) => {
        const span = p.orientation === '16:9' ? 'md:col-span-2' : '';
        const ratio = p.orientation === '16:9' ? 'aspect-[16/9]' : p.orientation === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]';
        return `
        <button data-i="${i}" data-work-id="${esc(p.workId)}" class="group relative block ${span} ${ratio} overflow-hidden bg-[#111111] rounded-md text-left focus-visible:outline-2 focus-visible:outline-[#FF6A1A] transition-transform duration-300 hover:-translate-y-1" aria-label="Abrir ${esc(p.title)}">
          <img data-src="${esc(p.src)}" alt="${esc(p.alt)}" decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-0 transition-[transform,opacity] duration-500 group-hover:scale-[1.045]" />
          <span class="absolute inset-0 bg-gradient-to-t from-[#080808]/85 via-[#080808]/10 to-transparent pointer-events-none"></span>
          <span class="absolute inset-x-0 bottom-0 p-3 md:p-4">
            <span class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF6A1A]">
              <span class="tabular-nums">${String(i + 1).padStart(2, '0')}</span>
              <span class="w-6 h-px bg-[#FF6A1A]/50" aria-hidden="true"></span>
              <span class="truncate">${esc(p.client)}</span>
            </span>
            <span class="mt-1.5 block font-display font-bold uppercase text-xs md:text-sm leading-tight text-[#F4F4F0] truncate">${esc(p.title)}</span>
            <span class="mt-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A8A85] truncate">${esc(p.year)} · ${esc(p.theme)}</span>
          </span>
        </button>`;
      }).join('')
    : `<p class="col-span-full py-16 text-center font-sans text-[#8A8A85]">No hay piezas con este filtro todavía.</p>`;
  $('more').classList.toggle('hidden', state.shown >= list.length);
  observeArchiveImages($('grid'));
  $('grid').querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => openViewer(+b.dataset.i)));
}

const viewer = $('viewer');
let current = 0;
function openViewer(i) {
  const list = filtered();
  if (!list.length) return;
  current = (i + list.length) % list.length;
  const p = list[current];
  $('viewer-title').textContent = p.title;
  $('viewer-sub').textContent = `${p.client} · ${p.year}`;
  $('viewer-img').src = p.src;
  $('viewer-img').alt = p.alt;
  $('viewer-meta').textContent = p.caption;
  if (!viewer.open) viewer.showModal();
}
$('viewer-close').addEventListener('click', () => viewer.close());
$('viewer-prev').addEventListener('click', () => openViewer(current - 1));
$('viewer-next').addEventListener('click', () => openViewer(current + 1));
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
document.addEventListener('keydown', (e) => {
  if (!viewer.open) return;
  if (e.key === 'ArrowLeft') openViewer(current - 1);
  if (e.key === 'ArrowRight') openViewer(current + 1);
});

$('more').addEventListener('click', () => { state.shown += PAGE; renderGrid(); });

function update() { syncUrl(); renderFilters(); renderGrid(); }
update();