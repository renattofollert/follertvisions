// @ts-check
import { initSharedHeader } from './components/header.js';
import { escapeHtml, renderMediaBlockHtml } from './components/ui.js';
import { initEditorialTransitions } from './transitions.js';
import { VIDEO_WORKS, PHOTO_SERIES, WORKS } from './data/works.js';

import { openMedia } from './components/media-controller.js';
import { SOCIAL_CONFIG } from './config/social.js';

function renderPortfolio() {
  const videosHost = document.getElementById('portfolio-videos');
  const photosHost = document.getElementById('portfolio-photos');
  const contactHost = document.getElementById('portfolio-contact');
  const videoCount = document.getElementById('portfolio-video-count');
  const photoCount = document.getElementById('portfolio-photo-count');

  if (videoCount) {
    videoCount.textContent = `${String(VIDEO_WORKS.length).padStart(2, '0')} obras`;
  }
  if (photoCount) {
    photoCount.textContent = `${String(PHOTO_SERIES.length).padStart(2, '0')} series`;
  }

  if (videosHost) {
    videosHost.innerHTML = VIDEO_WORKS.map((work, idx) => {
      return `
        <article id="obra-${escapeHtml(work.projectId || work.id)}" class="grid grid-cols-1 md:grid-cols-12 gap-6 pb-8 border-b border-[color:var(--border-hairline)] print-avoid-break">
          <div class="md:col-span-5">
            ${renderMediaBlockHtml({
              rawSrc: work.cover, alt: work.displayTitle || work.title, loading: idx < 2 ? 'eager' : 'lazy',
              sizes:'(max-width: 767px) 94vw, 40vw',
              frameClass:'media-frame aspect-video w-full', imgClass:'w-full h-full object-cover'
            })}
          </div>
          <div class="md:col-span-7 flex flex-col justify-between gap-3">
            <div>
              <p class="fv-meta-tag fv-accent-text tabular-nums">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(work.disciplines[0] || work.projectType || work.type)} · ${escapeHtml(work.year)}</p>
              <h3 class="font-display font-extrabold text-xl md:text-2xl tracking-[-0.025em] mt-1">${escapeHtml(work.displayTitle || work.title)}</h3>
              <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(work.client)} · ${escapeHtml(work.role)}</p>
              <p class="mt-3 text-sm leading-relaxed text-[color:var(--ink-secondary)]">${escapeHtml(work.hook || work.brief || '')}</p>
            </div>
            <button type="button" data-portfolio-open="${escapeHtml(work.projectId || work.id)}" class="no-print fv-btn-outline self-start">Abrir proyecto</button>
          </div>
        </article>
      `;
    }).join('');
  }

  if (photosHost) {
    photosHost.innerHTML = PHOTO_SERIES.map((series) => {
      const coverSrc = series.frames[0]?.src || '';
      return `
        <article id="obra-${escapeHtml(series.projectId)}" class="flex flex-col gap-3 pb-6 border-b border-[color:var(--border-hairline)] print-avoid-break">
          ${renderMediaBlockHtml({
              rawSrc: coverSrc, alt: series.project, loading: 'lazy',
              sizes:'(max-width: 767px) 94vw, 40vw',
              frameClass:'media-frame aspect-[4/3] w-full', imgClass:'w-full h-full object-cover'
            })}
          <p class="fv-meta-tag fv-accent-text tabular-nums">${escapeHtml(series.seriesCode)} · ${escapeHtml(series.year)}</p>
          <h3 class="font-display font-bold text-lg tracking-[-0.02em]">${escapeHtml(series.project)}</h3>
          <p class="fv-meta-tag fv-muted-text">${escapeHtml(series.client)} · ${escapeHtml(series.location || '')}</p>
          <p class="text-sm leading-relaxed text-[color:var(--ink-secondary)]">${escapeHtml(series.summary || '')}</p>
          <button type="button" data-portfolio-open="${escapeHtml(series.projectId)}" class="no-print fv-btn-outline self-start">Ver fotografías</button>
        </article>
      `;
    }).join('');
  }

  if (contactHost) {
    const behanceUrl = (SOCIAL_CONFIG.behance || '').trim();
    const behanceHtml = /^https?:\/\//i.test(behanceUrl)
      ? `
      <div>
        <span class="fv-muted-text block">Behance</span>
        <a href="${escapeHtml(behanceUrl)}" target="_blank" rel="noopener noreferrer" class="mt-1.5 inline-block text-[color:var(--fv-ink)] hover:text-[color:var(--fv-accent)]">Behance</a>
      </div>`
      : '';
    contactHost.innerHTML = `
      <div>
        <span class="fv-muted-text block">Correo</span>
        <a href="mailto:${escapeHtml(SOCIAL_CONFIG.email)}" class="mt-1.5 inline-block text-[color:var(--fv-ink)] hover:text-[color:var(--fv-accent)]">${escapeHtml(SOCIAL_CONFIG.email)}</a>
      </div>
      <div>
        <span class="fv-muted-text block">Instagram</span>
        <a href="${escapeHtml(SOCIAL_CONFIG.instagram)}" target="_blank" rel="noopener noreferrer" class="mt-1.5 inline-block text-[color:var(--fv-ink)] hover:text-[color:var(--fv-accent)]">${escapeHtml(SOCIAL_CONFIG.instagramHandle)}</a>
      </div>
      <div>
        <span class="fv-muted-text block">LinkedIn</span>
        <a href="${escapeHtml(SOCIAL_CONFIG.linkedin)}" target="_blank" rel="noopener noreferrer" class="mt-1.5 inline-block text-[color:var(--fv-ink)] hover:text-[color:var(--fv-accent)]">Renato Follert</a>
      </div>${behanceHtml}
    `;
  }
}

function bootPortfolio() {
  initSharedHeader({ activeRoute: 'portfolio' });
  initEditorialTransitions();
  renderPortfolio();
  if(location.hash.startsWith('#obra-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'});

  document.querySelectorAll('[data-portfolio-open]').forEach(button=>button.addEventListener('click',()=>{
    if (!(button instanceof HTMLElement)) return;
    const projectId=button.dataset.portfolioOpen;
    const work=WORKS.find(work=>work.projectId===projectId||work.id===projectId);
    if(work) void openMedia({kind:work.type==='PHOTO'?'SERIES':'PROJECT',projectId},{sourcePage:'portfolio',projectIds:WORKS.map(w=>w.projectId||w.id),triggerEl:button});
  }));
  const printBtn = /** @type {HTMLButtonElement|null} */ (document.getElementById('print-portfolio-btn'));
  async function printPortfolio(){
    if(printBtn) {printBtn.disabled=true;printBtn.textContent='Preparando PDF…';}
    const imgs=Array.from(document.querySelectorAll('main img')).filter(img=>img instanceof HTMLImageElement);
    imgs.forEach(img=>img.loading='eager');
    await Promise.race([Promise.allSettled(imgs.map(img=>img.decode())),new Promise(resolve=>window.setTimeout(resolve,8000))]);
    if(printBtn){printBtn.disabled=false;printBtn.textContent='Guardar como PDF';}
    window.print();
  }
  printBtn?.addEventListener('click', () => void printPortfolio());

  const params = new URLSearchParams(window.location.search);
  if (params.get('print') === '1') {
    void printPortfolio();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootPortfolio, { once: true });
} else {
  bootPortfolio();
}
