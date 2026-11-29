// @ts-check
import { getSelectedWorks, getAllPhotos } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
import { initMotionSystem, refreshScrollTriggers } from './motion.js';
import { bindFooterSocial } from './config/social.js';
import { initCustomCursor } from './cursor.js';
import { initEditorialTransitions } from './transitions.js';
import { initThemeToggle } from './theme.js';

initThemeToggle();
initEditorialTransitions();
initCustomCursor();
bindFooterSocial();

const esc = (/** @type {string | number | undefined} */ val) => {
  /** @type {Record<string, string>} */
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(val ?? '').replace(/[&<>"']/g, (c) => map[c] || c);
};

const worksHost = document.getElementById('pf-works');
const mosaicHost = document.getElementById('pf-mosaic');

if (worksHost) {
  const works = getSelectedWorks().slice(0, 5);
  worksHost.innerHTML = works
    .map((work, index) => {
      const rawImg = work.cover || (work.gallery && work.gallery[0]?.src) || '';
      const opt = resolveOptimizedImage(rawImg, false);
      const title = work.displayTitle || work.title;
      const meta = [work.client, work.location || work.platform, work.year].filter(Boolean).join(' · ');
      const desc = work.hook || work.brief || '';
      const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
      const srcset = opt.srcset ? `srcset="${esc(opt.srcset)}" sizes="(max-width: 767px) 92vw, 520px"` : '';

      return `
        <article class="pf-work">
          <div class="pf-work-media media-clip-reveal">
            <img src="${esc(opt.src)}" ${srcset} ${dims} alt="${esc(title)}" loading="lazy" decoding="async" />
          </div>
          <div class="pf-work-meta">
            <p class="pf-work-meta__num">[ ${String(index + 1).padStart(2, '0')} ] · ${esc(work.platform)}</p>
            <h3 data-split-lines>${esc(title)}</h3>
            <p>${esc(desc)}</p>
            <small>${esc(meta)}</small>
          </div>
        </article>
      `;
    })
    .join('');
}

if (mosaicHost) {
  const photos = getAllPhotos().filter((p) => p.featured).slice(0, 9);
  mosaicHost.innerHTML = photos
    .map((p, index) => {
      const opt = resolveOptimizedImage(p.src, false);
      const dims = opt.width && opt.height ? `width="${opt.width}" height="${opt.height}"` : '';
      const srcset = opt.srcset ? `srcset="${esc(opt.srcset)}" sizes="(max-width: 767px) 46vw, 340px"` : '';
      return `
        <figure class="pf-mosaic-item">
          <div class="pf-mosaic-frame media-clip-reveal">
            <img src="${esc(opt.src)}" ${srcset} ${dims} alt="${esc(p.alt || p.title)}" loading="lazy" decoding="async" />
          </div>
          <figcaption>[ ${String(index + 1).padStart(2, '0')} ] · ${esc(p.title)}</figcaption>
        </figure>
      `;
    })
    .join('');
}

const printBtn = document.getElementById('pf-print-btn');
printBtn?.addEventListener('click', () => {
  window.print();
});

const params = new URLSearchParams(window.location.search);
if (params.get('print') === '1') {
  window.addEventListener('load', () => {
    window.setTimeout(() => window.print(), 420);
  });
} else {
  initMotionSystem();
  refreshScrollTriggers();
}
