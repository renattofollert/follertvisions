// @ts-check
import { initSharedHeader } from './components/header.js';
import { escapeHtml } from './components/ui.js';
import { initEditorialTransitions } from './transitions.js';
import { VIDEO_WORKS, PHOTO_SERIES } from './data/works.js';
import { resolveOptimizedImage } from './data/image-meta.js';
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
      const opt = resolveOptimizedImage(work.cover, false);
      const dims = typeof opt.width === 'number' && typeof opt.height === 'number' ? `width="${opt.width}" height="${opt.height}"` : '';
      return `
        <article class="grid grid-cols-1 md:grid-cols-12 gap-6 pb-8 border-b border-[color:var(--border-hairline)] print-avoid-break">
          <div class="md:col-span-5">
            <div class="media-frame aspect-video w-full">
              <img src="${escapeHtml(opt.src)}" alt="${escapeHtml(work.displayTitle || work.title)}" ${dims} loading="${idx < 2 ? 'eager' : 'lazy'}" decoding="async" class="w-full h-full object-cover" />
            </div>
          </div>
          <div class="md:col-span-7 flex flex-col justify-between gap-3">
            <div>
              <p class="fv-meta-tag fv-accent-text tabular-nums">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(work.disciplines[0] || work.projectType || work.type)} · ${escapeHtml(work.year)}</p>
              <h3 class="font-display font-extrabold text-xl md:text-2xl tracking-[-0.025em] mt-1">${escapeHtml(work.displayTitle || work.title)}</h3>
              <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(work.client)} · ${escapeHtml(work.role)}</p>
              <p class="mt-3 text-sm leading-relaxed text-[color:var(--ink-secondary)]">${escapeHtml(work.hook || work.brief || '')}</p>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  if (photosHost) {
    photosHost.innerHTML = PHOTO_SERIES.map((series) => {
      const coverSrc = series.frames[0]?.src || '';
      const opt = resolveOptimizedImage(coverSrc, false);
      const dims = typeof opt.width === 'number' && typeof opt.height === 'number' ? `width="${opt.width}" height="${opt.height}"` : '';
      return `
        <article class="flex flex-col gap-3 pb-6 border-b border-[color:var(--border-hairline)] print-avoid-break">
          <div class="media-frame aspect-[4/3] w-full">
            <img src="${escapeHtml(opt.src)}" alt="${escapeHtml(series.project)}" ${dims} loading="lazy" decoding="async" class="w-full h-full object-cover" />
          </div>
          <p class="fv-meta-tag fv-accent-text tabular-nums">${escapeHtml(series.seriesCode)} · ${escapeHtml(series.year)}</p>
          <h3 class="font-display font-bold text-lg tracking-[-0.02em]">${escapeHtml(series.project)}</h3>
          <p class="fv-meta-tag fv-muted-text">${escapeHtml(series.client)} · ${escapeHtml(series.camera || '')}</p>
          <p class="text-sm leading-relaxed text-[color:var(--ink-secondary)]">${escapeHtml(series.summary || '')}</p>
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

  const printBtn = document.getElementById('print-portfolio-btn');
  printBtn?.addEventListener('click', () => window.print());

  const params = new URLSearchParams(window.location.search);
  if (params.get('print') === '1') {
    window.setTimeout(() => {
      window.print();
    }, 650);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootPortfolio, { once: true });
} else {
  bootPortfolio();
}
