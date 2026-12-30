// @ts-check
import { initSharedHeader } from './components/header.js';
import { escapeHtml, renderMediaBlockHtml, responsiveImage } from './components/ui.js';
import { openMedia } from './components/media-controller.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial, SOCIAL_CONFIG } from './config/social.js';
import { ADDITIONAL_WORKS } from './data/additional.js';
import { VIDEO_WORKS } from './data/videos.js';
import { EDICION, isVideoApproved } from './data/edicion.js';
import { resolveOptimizedImage } from './data/image-meta.js';

import seleccion from '../contenido/fotos.json';
import './portada.js';
const PHOTO_CURATION = EDICION.fotosInicio.map((slot,i) => {
  const edit = /** @type {Record<string,{src:string,alt:string,titulo:string}>} */ (seleccion.inicio)[i];
  return edit ? {...slot,src:edit.src,caption:edit.alt,title:edit.titulo,year:''} : slot;
});

function initReveals() {
  /** @type {any} */ (window).__fvMotionReady = true;
  const targets = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!targets.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const io = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  targets.forEach((el) => io.observe(el));
}

/**
 * Level 3 subtle compositor-only parallax (8–22px) on selected editorial frames.
 * Zero Lenis, zero scroll-jacking, disabled on mobile and prefers-reduced-motion.
 */
function initSubtleParallax() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const nodes = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('[data-parallax]')));
  if (!nodes.length) return;

  let ticking = false;
  const update = () => {
    if (window.innerWidth < 1024) {
      nodes.forEach((n) => {
        n.style.transform = '';
      });
      return;
    }
    const vh = window.innerHeight || 1;
    nodes.forEach((n) => {
      const range = Number(n.getAttribute('data-parallax') || '16');
      const rect = n.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const progress = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
      const offset = (progress * range).toFixed(2);
      n.style.transform = `translate3d(0, ${offset}px, 0)`;
    });
  };

  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', update, { passive: true });
  update();
}

/**
 * Explicit on-demand Showreel player: keeps preload="none" until user clicks.
 */
function initShowreel() {
  const stage = document.getElementById('fv-showreel-stage');
  const playBtn = document.getElementById('fv-showreel-play');
  if (!stage || !playBtn) return;

  playBtn.addEventListener('click', () => {
    const video = document.createElement('video');
    video.className = 'w-full h-full object-cover bg-[color:var(--fv-ink)]';
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    video.preload = 'metadata';
    video.poster = '/media/hero-poster-1600w.webp';

    const webm = document.createElement('source');
    webm.src = '/media/hero-reel-720p.webm';
    webm.type = 'video/webm';
    const mp4 = document.createElement('source');
    mp4.src = '/media/hero-reel-720p.mp4';
    mp4.type = 'video/mp4';

    video.append(webm, mp4);
    stage.replaceChildren(video);
    video.play().catch(() => {
      // Autoplay fallback handled by native controls
    });
  });
}

/**
 * Render asymmetric wide - detail - next audiovisual sequence from verified VIDEO_WORKS.
 */
function renderAudiovisualShowcase() {
  const host = document.getElementById('audiovisual-showcase');
  if (!host || !VIDEO_WORKS.length) return;

  const byId = (/** @type {string} */ id) => VIDEO_WORKS.find((w) => w.projectId === id);
  const titanes = byId(EDICION.destacados.principal) || VIDEO_WORKS[2] || VIDEO_WORKS[0];
  const zona = byId(EDICION.destacados.secundario) || VIDEO_WORKS[0];
  const trioIds = EDICION.destacados.trio;
  const brotherhood = byId(trioIds[0]) || VIDEO_WORKS[4] || VIDEO_WORKS[0];
  const escudo = byId(trioIds[1]) || VIDEO_WORKS[1] || VIDEO_WORKS[0];
  const kem = byId(trioIds[2]) || VIDEO_WORKS[3] || VIDEO_WORKS[0];

  const zonaDetail = zona.gallery[1]?.src || '/src/assets/images/foto_deporte_boulder_1795717214767.jpg';
  const zonaDetailSlide = isVideoApproved(zona.projectId) ? 2 : 1;

  host.innerHTML = `
    <!-- 1. Full-width Coastal Drama (Titanes del Mar) -->
    <div data-reveal class="fv-av-feature">
      <button
        type="button"
        data-open-video="${escapeHtml(titanes.projectId)}"
        class="fv-work-trigger w-full"
        aria-label="${escapeHtml(titanes.displayTitle)} — ${escapeHtml(titanes.year)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: titanes.cover,
          alt: titanes.displayTitle,
          sizes: '(max-width: 1023px) 94vw, 88vw',
          frameClass: 'media-frame aspect-[16/9] lg:aspect-[21/10] w-full',
          imgClass: 'media-img object-[50%_55%]',
          loading: 'lazy',
        })}
        <div class="fv-work-caption">
          <div>
            <h3 class="fv-work-title fv-work-title--large">${escapeHtml(titanes.displayTitle)}</h3>
            <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(titanes.projectType)} · ${escapeHtml(titanes.location)} · ${escapeHtml(titanes.year)}</p>
          </div>
          <span class="arrow-glyph fv-accent-text shrink-0" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
        </div>
      </button>
    </div>

    <!-- 2. Editorial Essay Bridge between Titanes del Mar and Casa Rengo -->
    <article data-reveal class="fv-av-essay" aria-labelledby="fv-essay-title">
      <div class="fv-av-essay__head">
        <p class="fv-meta-tag fv-accent-text mb-2">${escapeHtml(EDICION.ensayoRocaMuro.eyebrow)}</p>
        <h3 id="fv-essay-title" class="fv-av-essay__title">${escapeHtml(EDICION.ensayoRocaMuro.title)}</h3>
      </div>
      <div class="fv-av-essay__body">
        <p class="fv-av-essay__text">${escapeHtml(EDICION.ensayoRocaMuro.text)}</p>
      </div>
    </article>

    <!-- 3. Featured Wide - Detail pair (Zona Boulder — Casa Rengo) -->
    <div data-reveal class="fv-av-pair">
      <button
        type="button"
        data-open-video="${escapeHtml(zona.projectId)}"
        class="fv-work-trigger fv-av-pair__wide"
        aria-label="${escapeHtml(zona.displayTitle)} — ${escapeHtml(zona.year)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: zona.cover,
          alt: zona.displayTitle,
          sizes: '(max-width: 1023px) 94vw, 62vw',
          frameClass: 'media-frame aspect-[16/9] w-full',
          imgClass: 'media-img object-center',
          loading: 'lazy',
        })}
        <div class="fv-work-caption">
          <div>
            <h3 class="fv-work-title">${escapeHtml(zona.displayTitle)}</h3>
            <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(zona.projectType)} · ${escapeHtml(zona.year)}</p>
          </div>
          <span class="arrow-glyph fv-accent-text shrink-0" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
        </div>
      </button>

      <button
        type="button"
        data-open-video="${escapeHtml(zona.projectId)}"
        data-slide="${zonaDetailSlide}"
        class="fv-work-trigger fv-av-pair__detail"
        aria-label="${escapeHtml(zona.displayTitle)} — detalle en muro"
      >
        ${renderMediaBlockHtml({
          rawSrc: zonaDetail,
          alt: 'Detalle de magnesio suspendido en muro técnico — Zona Boulder',
          sizes: '(max-width: 1023px) 94vw, 32vw',
          frameClass: 'media-frame aspect-[4/3] w-full',
          imgClass: 'media-img object-center',
          loading: 'lazy',
        })}
        <p class="fv-meta-tag fv-muted-text mt-3">Detalle · Luz cenital y magnesio</p>
      </button>
    </div>

    <!-- 4. Asymmetric Trio (Brotherhood, Escudo, Kem vertical) -->
    <div data-reveal class="fv-av-trio">
      <button
        type="button"
        data-open-video="${escapeHtml(brotherhood.projectId)}"
        class="fv-work-trigger fv-av-trio__a"
        aria-label="${escapeHtml(brotherhood.displayTitle)} — ${escapeHtml(brotherhood.year)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: brotherhood.cover,
          alt: brotherhood.displayTitle,
          sizes: '(max-width: 1023px) 94vw, 42vw',
          frameClass: 'media-frame aspect-[16/10] w-full',
          imgClass: 'media-img object-[50%_22%]',
          loading: 'lazy',
        })}
        <div class="fv-work-caption">
          <div>
            <h3 class="fv-work-title">${escapeHtml(brotherhood.displayTitle)}</h3>
            <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(brotherhood.projectType)} · ${escapeHtml(brotherhood.year)}</p>
          </div>
          <span class="arrow-glyph fv-accent-text shrink-0" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
        </div>
      </button>

      <button
        type="button"
        data-open-video="${escapeHtml(escudo.projectId)}"
        class="fv-work-trigger fv-av-trio__b"
        aria-label="${escapeHtml(escudo.displayTitle)} — ${escapeHtml(escudo.year)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: escudo.cover,
          alt: escudo.displayTitle,
          sizes: '(max-width: 1023px) 94vw, 30vw',
          frameClass: 'media-frame aspect-[16/10] w-full',
          imgClass: 'media-img object-center',
          loading: 'lazy',
        })}
        <div class="fv-work-caption">
          <div>
            <h3 class="fv-work-title">${escapeHtml(escudo.displayTitle)}</h3>
            <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(escudo.projectType)} · ${escapeHtml(escudo.year)}</p>
          </div>
          <span class="arrow-glyph fv-accent-text shrink-0" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
        </div>
      </button>

      <button
        type="button"
        data-open-video="${escapeHtml(kem.projectId)}"
        class="fv-work-trigger fv-av-trio__c"
        aria-label="${escapeHtml(kem.displayTitle)} — ${escapeHtml(kem.year)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: kem.cover,
          alt: kem.displayTitle,
          sizes: '(max-width: 1023px) 94vw, 22vw',
          frameClass: 'media-frame aspect-[9/14] w-full',
          imgClass: 'media-img object-[50%_20%]',
          loading: 'lazy',
        })}
        <div class="fv-work-caption">
          <div>
            <h3 class="fv-work-title">${escapeHtml(kem.displayTitle)}</h3>
            <p class="fv-meta-tag fv-muted-text mt-1">${escapeHtml(kem.projectType)} · ${escapeHtml(kem.year)}</p>
          </div>
          <span class="arrow-glyph fv-accent-text shrink-0" aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
        </div>
      </button>
    </div>
  `;

  const projectIds = Array.from(host.querySelectorAll('[data-open-video]'), el => el.getAttribute('data-open-video') || '');
  host.querySelectorAll('[data-open-video]').forEach((btn) => {
    if (!(btn instanceof HTMLElement)) return;
    btn.addEventListener('click', () => {
      const projectId = btn.getAttribute('data-open-video') || '';
      const slide = Number(btn.getAttribute('data-slide') || '0');
      openMedia(
        { kind: slide > 0 ? 'PROJECT' : 'VIDEO', projectId, slideIndex: slide },
        { sourcePage: 'home', projectIds, triggerEl: btn }
      );
    });
  });
}

/**
 * Render independent editorial photography sheet with varied orientations & gentle desktop overlap.
 */
function renderPhotographyMosaic() {
  const host = document.getElementById('photography-mosaic');
  if (!host) return;

  const inspectorList = PHOTO_CURATION.map((item) => ({
    src: resolveOptimizedImage(item.src, true).src,
    alt: `${item.title} — ${item.caption}`,
    caption: item.caption,
  }));

  host.innerHTML = PHOTO_CURATION.map(
    (item, idx) => `
      <button
        type="button"
        data-photo-idx="${idx}"
        class="fv-photo-slot ${item.slot} fv-work-trigger"
        aria-label="Ampliar fotografía: ${escapeHtml(item.title)}"
      >
        ${renderMediaBlockHtml({
          rawSrc: item.src,
          alt: `${item.title} — ${item.caption}`,
          sizes: item.sizes,
          frameClass: `media-frame ${item.aspect} w-full`,
          imgClass: `media-img ${item.objectPos}`,
          loading: 'lazy',
        })}
        <div class="fv-photo-slot__meta">
          <span class="text-[color:var(--fv-ink)] font-medium text-[0.9rem] leading-snug">${escapeHtml(item.title)}</span>
          <span class="fv-meta-tag fv-muted-text tabular-nums">${escapeHtml(item.year)}</span>
        </div>
      </button>
    `
  ).join('');

  host.querySelectorAll('[data-photo-idx]').forEach((btn) => {
    if (!(btn instanceof HTMLElement)) return;
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-photo-idx') || '0');
      openMedia(
        { kind: 'SINGLE_PHOTO', images: inspectorList, imageIndex: idx },
        { sourcePage: 'home', index: idx, triggerEl: btn }
      );
    });
  });
}

function initContactCopy() {
  const btn = document.getElementById('copy-email-btn');
  const label = btn?.querySelector('span');
  const status = document.getElementById('copy-email-status');
  const link = document.querySelector('.contact-email-link');
  const address = link?.querySelector('.mail-address');
  if (!btn || !label || !status || !link || !address) return;
  const email = SOCIAL_CONFIG.email;
  link.setAttribute('href', 'mailto:' + email);
  const at = document.createElement('span');
  at.textContent = '@';
  const [user, domain] = email.split('@');
  address.replaceChildren(user, at, domain);
  let timer = 0;
  btn.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(email);
      btn.dataset.state = 'copied';
      label.textContent = 'Copiado';
      status.textContent = 'Correo copiado al portapapeles.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      label.textContent = 'Copia manual';
      status.textContent = 'Copia la dirección seleccionada con el menú del dispositivo.';
    }
    timer = window.setTimeout(() => {
      delete btn.dataset.state;
      label.textContent = 'Copiar correo';
      status.textContent = '';
    }, 2500);
  });
}

function initWorkIndex() {
  const index = document.getElementById('work-index');
  const sequence = document.getElementById('work-sequence');
  if (!index || !sequence) return;
  const projects = [...VIDEO_WORKS, ...ADDITIONAL_WORKS.map(c=>({
    projectId:c.id,title:c.title,displayTitle:c.title,year:c.year,
    cover:c.coverBase==='hero-poster'?'/media/hero-poster-640w.webp':'/optimized/images/'+c.coverBase+'-640w.webp'
  }))];
  index.innerHTML = projects.map((work,i)=>{
    const cover = responsiveImage(work.cover);
    return `<button data-case="${escapeHtml(work.projectId)}">
      <small>${String(i+1).padStart(2,'0')}</small>
      <picture>
        <source type="image/avif" srcset="${escapeHtml(cover.avifSrcset)}" sizes="(max-width: 900px) 90vw, 44vw">
        <img alt="" loading="lazy" decoding="async" src="${escapeHtml(cover.src)}" srcset="${escapeHtml(cover.srcset)}" sizes="(max-width: 900px) 90vw, 44vw">
      </picture>
      <span>${escapeHtml(work.displayTitle || work.title)}</span>
      <small>${escapeHtml(work.year)}</small>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.2" fill="none"><path d="M2 14 14 2M3 2h11v11"/></svg>
    </button>`;
  }).join('');
  const rows = index.querySelectorAll("button");
  rows.forEach((row,i)=>{
    const select = () => rows.forEach(item=>item.classList.toggle("preview",item===row));
    if (!i) select();
    row.addEventListener("pointerenter", select);
    row.addEventListener("focus", select);
  });
  const controls = document.querySelectorAll('.work-switch button');
  controls.forEach(button=>button.addEventListener('click',()=>{
    index.hidden = button.getAttribute('aria-controls') !== index.id;
    sequence.hidden = !index.hidden;
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    if (sequence.hidden) sequence.querySelector('video')?.pause();
  }));
}

function bootHome() {
  initSharedHeader({ activeRoute: 'home' });
  initEditorialTransitions();
  bindFooterSocial();
  initWorkIndex();
  initShowreel();
  renderAudiovisualShowcase();
  renderPhotographyMosaic();
  const projectIds = Array.from(document.querySelectorAll('[data-case]'), el => el.getAttribute('data-case') || '');
  document.querySelectorAll('[data-case]').forEach(button=>{
    if (button instanceof HTMLButtonElement) button.onclick=()=>openMedia(
      {kind:'PROJECT',projectId:button.dataset.case},{sourcePage:'home',projectIds,triggerEl:button}
    );
  });
  initContactCopy();
  initReveals();
  initSubtleParallax();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHome, { once: true });
} else {
  bootHome();
}
