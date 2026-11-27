// @ts-check
import { ARTE_WORKS } from './data/arte-works.js';
import { resolveOptimizedImage } from './data/image-meta.js';

const grid = document.getElementById('arte-works');
const filters = document.querySelectorAll('.arte-filter');

function renderWorks(filter = 'all') {
  if (!grid) return;
  const items = filter === 'all' ? ARTE_WORKS : ARTE_WORKS.filter((work) => work.category === filter);
  grid.innerHTML = items.map((work) => {
    const opt = resolveOptimizedImage(work.image, false);
    const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
    const srcsetAttr = opt.srcset ? `srcset="${opt.srcset}" sizes="(max-width: 640px) 100vw, 33vw"` : '';
    return `
    <article class="arte-work" data-category="${work.category}">
      <div class="arte-work-frame">
        <img src="${opt.src}" ${srcsetAttr} ${dims} alt="${work.title}" loading="lazy" decoding="async" />
      </div>
      <div class="arte-work-info">
        <span class="arte-work-index">${work.id.replace('arte-', '')}</span>
        <h3 class="arte-work-title">${work.title}</h3>
        <p class="arte-work-meta">${work.category.replace('-', ' ')} · ${work.year}</p>
        <p class="arte-work-desc">${work.description}</p>
      </div>
    </article>
  `;
  }).join('');
}

filters.forEach((button) => {
  button.addEventListener('click', () => {
    filters.forEach((item) => item.classList.remove('is-active'));
    button.classList.add('is-active');
    renderWorks(/** @type {HTMLElement} */ (button).dataset.filter);
  });
});

renderWorks();