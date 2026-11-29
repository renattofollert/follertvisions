// Página print-ready del portafolio: llena obras seleccionadas y mosaico
// desde el catálogo, y dispara window.print() al cargar.

import { getSelectedWorks, getAllPhotos } from './data/works.js';

const worksHost = document.getElementById('pf-works');
const mosaicHost = document.getElementById('pf-mosaic');

if (worksHost) {
  const works = getSelectedWorks().slice(0, 5);
  worksHost.innerHTML = works.map((work) => {
    const img = work.cover || (work.gallery && work.gallery[0]?.src) || '';
    const title = work.displayTitle || work.title;
    const meta = [work.client, work.year].filter(Boolean).join(' · ');
    const desc = work.hook || work.role || '';
    return `
      <article class="pf-work">
        <img src="${img}" alt="${title}" loading="lazy" />
        <div class="pf-work-meta">
          <h3>${title}</h3>
          <p>${desc}</p>
          <small>${meta}</small>
        </div>
      </article>
    `;
  }).join('');
}

if (mosaicHost) {
  const photos = getAllPhotos().filter((p) => p.featured).slice(0, 9);
  mosaicHost.innerHTML = photos.map((p) => `
    <img src="${p.src}" alt="${p.alt || p.title}" loading="lazy" />
  `).join('');
}

// Disparar print al cargar (con pequeño delay para asegurar render)
window.addEventListener('load', () => {
  setTimeout(() => window.print(), 300);
});
