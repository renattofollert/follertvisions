// @ts-check
import { PHOTO_PROJECTS } from './data/photos.js';
import { VIDEO_PROJECTS } from './data/videos.js';

/**
 * @typedef {import('./data/videos.js').VideoProject} VideoProject
 * @typedef {import('./data/photos.js').PhotoEntry} PhotoEntry
 */

/**
 * ============================================================================
 * REPRODUCTOR UNIVERSAL INTEGRADO
 * Detecta automáticamente YouTube, Vimeo, Instagram o archivos .mp4/.webm/.mov.
 * ============================================================================
 * @param {string} rawInput
 * @returns {{ platform: "YOUTUBE" | "VIMEO" | "INSTAGRAM" | "MP4"; embedUrl: string; previewEmbedUrl: string | null; isDirectVideo: boolean }}
 */
function resolveVideoSource(rawInput) {
  const value = (rawInput || '').trim();

  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value) || value.startsWith('blob:') || value.startsWith('data:video')) {
    return {
      platform: 'MP4',
      embedUrl: value,
      previewEmbedUrl: value,
      isDirectVideo: true,
    };
  }

  const vimeoMatch = value.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
  if (vimeoMatch) {
    const vimeoId = vimeoMatch[1];
    return {
      platform: 'VIMEO',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
      previewEmbedUrl: `https://player.vimeo.com/video/${vimeoId}?background=1&autoplay=1&muted=1&loop=1`,
      isDirectVideo: false,
    };
  }

  const igMatch = value.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (igMatch) {
    const type = igMatch[1];
    const code = igMatch[2];
    return {
      platform: 'INSTAGRAM',
      embedUrl: `https://www.instagram.com/${type}/${code}/embed/`,
      previewEmbedUrl: null,
      isDirectVideo: false,
    };
  }

  const ytMatch =
    value.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,15})/i) ||
    value.match(/^([A-Za-z0-9_-]{11})$/);

  const ytId = ytMatch ? ytMatch[1] : value;
  return {
    platform: 'YOUTUBE',
    embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&color=white`,
    previewEmbedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytId}&playsinline=1&modestbranding=1`,
    isDirectVideo: false,
  };
}

function initHeroAmbientVideo() {
  const videoEl = /** @type {HTMLVideoElement | null} */ (document.getElementById('hero-ambient-video'));
  if (!videoEl) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallMobile = window.matchMedia('(max-width: 767px)').matches;
  if (prefersReducedMotion || isSmallMobile) return;

  const canvas = /** @type {HTMLCanvasElement & { captureStream?: (frameRate?: number) => MediaStream }} */ (
    document.createElement('canvas')
  );
  if (typeof canvas.captureStream !== 'function') return;

  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let t = 0;
  let rafId = 0;
  const drawFrame = () => {
    t += 0.012;
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const x1 = canvas.width * (0.5 + 0.28 * Math.cos(t));
    const y1 = canvas.height * (0.45 + 0.2 * Math.sin(t * 0.8));
    const grad = ctx.createRadialGradient(x1, y1, 10, x1, y1, 240);
    grad.addColorStop(0, 'rgba(91, 33, 182, 0.22)');
    grad.addColorStop(0.55, 'rgba(15, 37, 71, 0.22)');
    grad.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    rafId = requestAnimationFrame(drawFrame);
  };

  try {
    drawFrame();
    const stream = canvas.captureStream(24);
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.play().catch(() => {
      cancelAnimationFrame(rafId);
    });
  } catch {
    cancelAnimationFrame(rafId);
  }
}

function initScrollProgressAndSpy() {
  const progressBar = document.getElementById('scroll-progress');
  const navLinks = document.querySelectorAll('.nav-spy-link');
  const sectionIds = ['video', 'fotografia', 'perfil', 'contacto'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter((el) => el !== null);

  let ticking = false;
  const updateProgress = () => {
    ticking = false;
    if (!progressBar) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    },
    { passive: true }
  );
  updateProgress();

  if (sections.length && navLinks.length && typeof IntersectionObserver === 'function') {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = entry.target.id;
          navLinks.forEach((link) => {
            const matches = link.getAttribute('data-nav-target') === activeId;
            link.classList.toggle('text-[#F5F5F7]', matches);
            link.classList.toggle('text-[#8E8E98]', !matches);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    sections.forEach((section) => spyObserver.observe(section));
  }
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const panel = document.getElementById('mobile-menu-panel');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

  if (!toggleBtn || !panel || !iconOpen || !iconClose) return;

  const setOpen = (/** @type {boolean} */ open) => {
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');

    if (open) {
      panel.classList.remove('hidden');
      requestAnimationFrame(() => {
        panel.classList.remove('is-closed');
        panel.classList.add('is-open');
      });
    } else {
      panel.classList.remove('is-open');
      panel.classList.add('is-closed');
      window.setTimeout(() => {
        if (toggleBtn.getAttribute('aria-expanded') === 'false') {
          panel.classList.add('hidden');
        }
      }, 190);
    }

    iconOpen.classList.toggle('hidden', open);
    iconClose.classList.toggle('hidden', !open);
  };

  toggleBtn.addEventListener('click', () => {
    const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!expanded);
  });

  panel.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggleBtn.focus();
    }
  });
}

function initScrollReveals() {
  const items = document.querySelectorAll('.reveal-item, .footer-reveal');
  if (!items.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver !== 'function') {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: '0px 0px -10% 0px',
    }
  );

  items.forEach((el) => observer.observe(el));
}

function initReactiveMarquee() {
  const tracks = document.querySelectorAll('.marquee-track');
  if (!tracks.length) return;

  let scrollTimer = 0;
  window.addEventListener(
    'scroll',
    () => {
      tracks.forEach((track) => {
        /** @type {HTMLElement} */ (track).style.setProperty('--marquee-duration', '22s');
      });
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        tracks.forEach((track, idx) => {
          /** @type {HTMLElement} */ (track).style.setProperty('--marquee-duration', idx === 0 ? '36s' : '40s');
        });
      }, 300);
    },
    { passive: true }
  );
}

/**
 * Renders video cards in Visual Grid mode OR Editorial Index mode.
 * @param {VideoProject[]} list
 * @param {"grid" | "index"} viewMode
 * @param {(index: number, list: VideoProject[]) => void} onOpenProject
 */
function renderVideoCollection(list, viewMode, onOpenProject) {
  const grid = document.getElementById('video-grid');
  const indexShell = document.getElementById('video-index-shell');
  const indexList = document.getElementById('video-index-list');
  const counterEl = document.getElementById('video-counter');
  const floatingPreview = document.getElementById('floating-index-preview');
  const floatingImg = /** @type {HTMLImageElement | null} */ (document.getElementById('floating-index-img'));

  if (!grid || !indexShell || !indexList || !counterEl) return;

  counterEl.textContent = `${String(list.length).padStart(2, '0')} ${list.length === 1 ? 'PIEZA' : 'PIEZAS'}`;

  if (viewMode === 'index') {
    grid.classList.add('hidden');
    indexShell.classList.remove('hidden');
    indexList.innerHTML = '';

    list.forEach((project, idx) => {
      const resolved = resolveVideoSource(project.videoUrl);
      const row = document.createElement('button');
      row.type = 'button';
      row.className =
        'index-row w-full text-left py-5 px-3 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center group cursor-pointer focus-visible:outline-none min-h-[56px]';
      row.setAttribute('aria-label', `Abrir proyecto ${project.titulo}`);

      row.innerHTML = `
        <span class="md:col-span-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8E98] tabular-nums">
          ${project.id}
        </span>
        <span class="md:col-span-4 font-display font-medium uppercase text-lg md:text-2xl tracking-[0.02em] text-[#F5F5F7] group-hover:translate-x-1.5 transition-transform duration-200">
          ${project.titulo}
        </span>
        <span class="md:col-span-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8E8E98]">
          ${project.cliente}
        </span>
        <span class="md:col-span-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8E98]">
          ${project.orientacion} · ${resolved.platform}
        </span>
        <span class="md:col-span-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8E98] tabular-nums">
          ${project.anio}
        </span>
        <span class="md:col-span-1 md:text-right font-mono text-[10px] uppercase tracking-[0.16em] text-[#F5F5F7] group-hover:translate-x-0.5 transition-transform duration-200">
          VER PIEZA ↗
        </span>
      `;

      row.addEventListener('mouseenter', (event) => {
        if (!floatingPreview || !floatingImg) return;
        floatingImg.src = project.cover;
        floatingPreview.style.opacity = '1';
        floatingPreview.style.left = `${Math.min(window.innerWidth - 320, event.clientX + 28)}px`;
        floatingPreview.style.top = `${Math.max(90, Math.min(window.innerHeight - 200, event.clientY - 80))}px`;
      });

      row.addEventListener('mousemove', (event) => {
        if (!floatingPreview) return;
        floatingPreview.style.left = `${Math.min(window.innerWidth - 320, event.clientX + 28)}px`;
        floatingPreview.style.top = `${Math.max(90, Math.min(window.innerHeight - 200, event.clientY - 80))}px`;
      });

      row.addEventListener('mouseleave', () => {
        if (floatingPreview) floatingPreview.style.opacity = '0';
      });

      row.addEventListener('click', () => {
        if (floatingPreview) floatingPreview.style.opacity = '0';
        onOpenProject(idx, list);
      });

      indexList.appendChild(row);
    });
    return;
  }

  // Visual Grid Mode
  indexShell.classList.add('hidden');
  grid.classList.remove('hidden');
  grid.innerHTML = '';

  list.forEach((project, idx) => {
    const resolved = resolveVideoSource(project.videoUrl);
    const isVertical = project.orientacion === '9:16';

    const card = document.createElement('article');
    card.className = `${
      isVertical ? 'md:col-span-6 lg:col-span-3' : 'md:col-span-6 lg:col-span-6'
    } group editorial-card-hover border bg-[#0B0B0E] rounded-sm flex flex-col justify-between overflow-hidden`;

    const mediaAspectClass = isVertical ? 'aspect-[9/16]' : 'aspect-video';

    card.innerHTML = `
      <div class="relative ${mediaAspectClass} w-full overflow-hidden border-b border-white/[0.08] bg-[#070709] cursor-pointer">
        <img
          src="${project.cover}"
          alt="${project.titulo}"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          class="preview-cover-img w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div class="hidden absolute inset-0 flex-col items-center justify-center p-6 text-center bg-[#0B0B0E] text-[#8E8E98] font-mono text-[10px] uppercase tracking-widest">
          <span class="text-[#F5F5F7]">${project.titulo}</span>
          <span class="mt-1">${project.cliente} · ${project.anio}</span>
        </div>

        <!-- Inline Preview Media Layer -->
        <div class="preview-media-slot hidden absolute inset-0 z-10 bg-[#070709]/35 pointer-events-none"></div>

        <!-- Hover Viewfinder Micro-Cue -->
        <div class="preview-status-cue hidden absolute bottom-3 left-3 z-20 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F5F5F7]/90 bg-[#070709]/80 px-2.5 py-1">
          PREVIEW · ${resolved.platform}
        </div>
      </div>

      <div class="p-6 md:p-7 flex-1 flex flex-col justify-between gap-6">
        <button
          type="button"
          class="open-modal-trigger text-left flex-1 flex flex-col justify-between gap-3 w-full focus-visible:outline-none"
          aria-label="Abrir ficha de ${project.titulo}"
        >
          <div class="w-full space-y-2.5">
            <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
              <span>${project.id} · ${project.categoria}</span>
              <span class="tabular-nums">${project.anio}</span>
            </div>
            <h3 class="font-display font-semibold uppercase text-xl md:text-2xl tracking-[0.02em] text-[#F5F5F7] leading-snug group-hover:text-white transition-colors duration-200">
              ${project.titulo}
            </h3>
            <p class="text-xs md:text-sm text-[#8E8E98] font-light leading-relaxed">
              ${project.cliente} — ${project.rol}
            </p>
          </div>
        </button>

        <div class="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.16em]">
          <button
            type="button"
            class="preview-toggle-btn text-[#8E8E98] hover:text-[#F5F5F7] transition-colors duration-200 min-h-[40px] px-1"
            aria-pressed="false"
          >
            [ PREVIEW ]
          </button>
          <button
            type="button"
            class="open-modal-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 group-hover:border-[#5B21B6] text-[#F5F5F7] hover:bg-[#5B21B6]/20 whitespace-nowrap shrink-0 transition-all duration-200 min-h-[40px]"
          >
            <span>VER PIEZA</span>
            <span class="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    `;

    const mediaBox = card.querySelector('.relative');
    const coverImg = card.querySelector('.preview-cover-img');
    const fallbackBox = card.querySelector('div.hidden');
    const previewSlot = card.querySelector('.preview-media-slot');
    const previewCue = card.querySelector('.preview-status-cue');
    const previewBtn = /** @type {HTMLButtonElement | null} */ (card.querySelector('.preview-toggle-btn'));
    const openBtn = card.querySelector('.open-modal-trigger');
    const openSecondaryBtn = card.querySelector('.open-modal-secondary');

    if (coverImg && fallbackBox) {
      coverImg.addEventListener('error', () => {
        coverImg.classList.add('hidden');
        fallbackBox.classList.remove('hidden');
        fallbackBox.classList.add('flex');
      });
    }

    let isPreviewMounted = false;
    let isPinned = false;

    const startPreview = () => {
      if (!previewSlot || !coverImg || !previewCue) return;
      coverImg.classList.add('preview-kinetic-active');
      previewSlot.classList.remove('hidden');
      previewCue.classList.remove('hidden');

      if (!isPreviewMounted) {
        isPreviewMounted = true;
        if (resolved.isDirectVideo) {
          previewSlot.innerHTML = `
            <video
              src="${resolved.embedUrl}"
              autoplay
              muted
              loop
              playsinline
              class="w-full h-full object-cover"
            ></video>
          `;
        } else if (resolved.previewEmbedUrl) {
          previewSlot.innerHTML = `
            <iframe
              src="${resolved.previewEmbedUrl}"
              title="Preview de ${project.titulo}"
              allow="autoplay; encrypted-media"
              class="w-full h-full pointer-events-none opacity-85"
              tabindex="-1"
            ></iframe>
          `;
        }
      }
    };

    const stopPreview = () => {
      if (isPinned || !previewSlot || !coverImg || !previewCue) return;
      coverImg.classList.remove('preview-kinetic-active');
      previewSlot.classList.add('hidden');
      previewCue.classList.add('hidden');
      previewSlot.innerHTML = '';
      isPreviewMounted = false;
    };

    if (mediaBox) {
      mediaBox.addEventListener('mouseenter', startPreview);
      mediaBox.addEventListener('mouseleave', stopPreview);
      mediaBox.addEventListener('click', () => onOpenProject(idx, list));
    }

    if (previewBtn) {
      previewBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        isPinned = !isPinned;
        previewBtn.setAttribute('aria-pressed', String(isPinned));
        previewBtn.textContent = isPinned ? '[ DETENER ]' : '[ PREVIEW ]';
        previewBtn.classList.toggle('text-[#F5F5F7]', isPinned);
        previewBtn.classList.toggle('text-[#8E8E98]', !isPinned);

        if (isPinned) {
          startPreview();
        } else {
          stopPreview();
        }
      });
    }

    if (openBtn) openBtn.addEventListener('click', () => onOpenProject(idx, list));
    if (openSecondaryBtn) openSecondaryBtn.addEventListener('click', () => onOpenProject(idx, list));

    grid.appendChild(card);
  });
}

function initVideoPortfolio() {
  const modal = /** @type {HTMLDialogElement | null} */ (document.getElementById('director-modal'));
  const closeBtn = document.getElementById('modal-close-btn');
  const prevBtn = document.getElementById('modal-prev-btn');
  const nextBtn = document.getElementById('modal-next-btn');
  const posCounterEl = document.getElementById('modal-position-counter');
  const playerShell = document.getElementById('modal-player-shell');
  const slateCodeEl = document.getElementById('modal-slate-code');
  const categoryLabelEl = document.getElementById('modal-category-label');
  const platformBadgeEl = document.getElementById('modal-platform-badge');
  const titleEl = document.getElementById('modal-project-title');
  const clientEl = document.getElementById('modal-client');
  const roleEl = document.getElementById('modal-role');
  const yearEl = document.getElementById('modal-year');
  const formatEl = document.getElementById('modal-format');
  const briefEl = document.getElementById('modal-brief');
  const executionEl = document.getElementById('modal-execution');

  let activeFilter = 'TODO';
  /** @type {"grid" | "index"} */
  let activeView = 'grid';
  /** @type {VideoProject[]} */
  let activeList = VIDEO_PROJECTS;
  let currentModalIndex = 0;

  const clearPlayer = () => {
    if (playerShell) playerShell.innerHTML = '';
  };

  const renderModalAt = (/** @type {number} */ index) => {
    if (!modal || !playerShell || !activeList.length) return;
    currentModalIndex = (index + activeList.length) % activeList.length;
    const project = activeList[currentModalIndex];
    const resolved = resolveVideoSource(project.videoUrl);
    const isVertical = project.orientacion === '9:16';

    if (slateCodeEl) slateCodeEl.textContent = project.id;
    if (categoryLabelEl) categoryLabelEl.textContent = `${project.categoria} · ${project.orientacion}`;
    if (platformBadgeEl) platformBadgeEl.textContent = resolved.platform;
    if (titleEl) titleEl.textContent = project.titulo;
    if (clientEl) clientEl.textContent = project.cliente;
    if (roleEl) roleEl.textContent = project.rol;
    if (yearEl) yearEl.textContent = project.anio;
    if (formatEl) formatEl.textContent = project.formato;
    if (briefEl) briefEl.textContent = project.brief;
    if (executionEl) executionEl.textContent = project.ejecucion;
    if (posCounterEl) {
      posCounterEl.textContent = `${String(currentModalIndex + 1).padStart(2, '0')} / ${String(activeList.length).padStart(2, '0')}`;
    }

    playerShell.className = isVertical
      ? 'relative aspect-[9/16] max-h-[60svh] w-auto max-w-[340px] mx-auto border border-white/[0.08] bg-[#070709] overflow-hidden'
      : 'relative aspect-video w-full border border-white/[0.08] bg-[#070709] overflow-hidden';

    if (resolved.isDirectVideo) {
      playerShell.innerHTML = `
        <video
          src="${resolved.embedUrl}"
          poster="${project.cover}"
          controls
          playsinline
          preload="metadata"
          class="w-full h-full object-contain bg-[#070709]"
        ></video>
      `;
    } else {
      playerShell.innerHTML = `
        <iframe
          src="${resolved.embedUrl}"
          title="${project.titulo}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          referrerpolicy="strict-origin-when-cross-origin"
          class="w-full h-full max-w-full"
        ></iframe>
      `;
    }
  };

  const openModal = (/** @type {number} */ index, /** @type {VideoProject[]} */ list) => {
    if (!modal) return;
    activeList = list;
    renderModalAt(index);
    if (!modal.open) {
      if (typeof modal.showModal === 'function') {
        modal.showModal();
      } else {
        modal.setAttribute('open', '');
      }
    }
  };

  const closeModal = () => {
    if (!modal) return;
    if (typeof modal.close === 'function') {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    clearPlayer();
  };

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (prevBtn) prevBtn.addEventListener('click', () => renderModalAt(currentModalIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => renderModalAt(currentModalIndex + 1));

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });
    modal.addEventListener('close', clearPlayer);
  }

  document.addEventListener('keydown', (event) => {
    if (!modal || !modal.open) return;
    if (event.key === 'Escape') {
      closeModal();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderModalAt(currentModalIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderModalAt(currentModalIndex + 1);
    }
  });

  const refreshView = () => {
    const filtered =
      activeFilter === 'TODO'
        ? VIDEO_PROJECTS
        : VIDEO_PROJECTS.filter((project) => project.categoria === activeFilter);
    renderVideoCollection(filtered, activeView, openModal);
  };

  const filterButtons = document.querySelectorAll('.video-filter-btn');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-video-filter') || 'TODO';
      filterButtons.forEach((other) => {
        const isActive = other === btn;
        other.setAttribute('aria-pressed', String(isActive));
        other.classList.toggle('border-white/25', isActive);
        other.classList.toggle('bg-white/[0.06]', isActive);
        other.classList.toggle('text-[#F5F5F7]', isActive);
        other.classList.toggle('border-white/[0.08]', !isActive);
        other.classList.toggle('text-[#8E8E98]', !isActive);
      });
      refreshView();
    });
  });

  const viewButtons = document.querySelectorAll('.video-view-btn');
  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-video-view');
      activeView = mode === 'index' ? 'index' : 'grid';

      viewButtons.forEach((other) => {
        const isActive = other === btn;
        other.setAttribute('aria-pressed', String(isActive));
        other.classList.toggle('bg-[#F5F5F7]', isActive);
        other.classList.toggle('text-[#070709]', isActive);
        other.classList.toggle('text-[#8E8E98]', !isActive);
      });
      refreshView();
    });
  });

  refreshView();
}

/**
 * Renders the clean editorial Photography grid (zero technical camera specs).
 * @param {string} activeFilter
 * @param {(index: number, list: PhotoEntry[]) => void} onOpenPhoto
 */
function renderPhotoProjects(activeFilter, onOpenPhoto) {
  const grid = document.getElementById('photo-grid');
  const counterEl = document.getElementById('photo-counter');
  if (!grid || !counterEl) return;

  const filtered =
    activeFilter === 'TODO'
      ? PHOTO_PROJECTS
      : PHOTO_PROJECTS.filter((photo) => photo.categoria === activeFilter);

  counterEl.textContent = `${String(filtered.length).padStart(2, '0')} ${filtered.length === 1 ? 'FRAME' : 'FRAMES'}`;
  grid.innerHTML = '';

  filtered.forEach((photo, idx) => {
    const figure = document.createElement('figure');
    figure.className = `${
      activeFilter === 'TODO' ? photo.spanClass : 'md:col-span-6 lg:col-span-4'
    } group editorial-card-hover border bg-[#0B0B0E] rounded-sm flex flex-col overflow-hidden`;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'text-left flex flex-col h-full w-full focus-visible:outline-none';
    trigger.setAttribute('aria-label', `Ampliar fotografía ${photo.titulo}`);

    const aspectClass = activeFilter === 'TODO' ? photo.aspectClass : 'aspect-[4/3]';

    trigger.innerHTML = `
      <div class="relative ${aspectClass} w-full overflow-hidden bg-[#070709] border-b border-white/[0.08]">
        <img
          src="${photo.src}"
          alt="${photo.titulo}"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          class="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div class="hidden absolute inset-0 flex-col items-center justify-center p-6 text-center bg-[#0B0B0E] text-[#8E8E98] font-mono text-[10px] uppercase tracking-widest">
          <span class="text-[#F5F5F7]">${photo.titulo}</span>
          <span class="mt-1">${photo.serie}</span>
        </div>
      </div>

      <figcaption class="p-6 flex-1 flex flex-col justify-between gap-4">
        <div class="space-y-2">
          <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
            ${photo.code} · ${photo.categoria} · ${photo.serie}
          </p>
          <h3 class="font-display font-semibold uppercase text-lg md:text-xl tracking-[0.02em] text-[#F5F5F7] leading-snug">
            ${photo.titulo}
          </h3>
        </div>

        <div class="pt-3.5 border-t border-white/[0.08] flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
          <span class="tabular-nums">${photo.anio}</span>
          <span class="text-[#F5F5F7] group-hover:translate-x-0.5 transition-transform duration-200">AMPLIAR ↗</span>
        </div>
      </figcaption>
    `;

    const img = trigger.querySelector('img');
    const fallback = trigger.querySelector('div.hidden');
    if (img && fallback) {
      img.addEventListener('error', () => {
        img.classList.add('hidden');
        fallback.classList.remove('hidden');
        fallback.classList.add('flex');
      });
    }

    trigger.addEventListener('click', () => onOpenPhoto(idx, filtered));
    figure.appendChild(trigger);
    grid.appendChild(figure);
  });
}

function initPhotoPortfolio() {
  const lightbox = /** @type {HTMLDialogElement | null} */ (document.getElementById('photo-lightbox'));
  const closeBtn = document.getElementById('lightbox-close-btn');
  const prevBtn = document.getElementById('lightbox-prev-btn');
  const nextBtn = document.getElementById('lightbox-next-btn');
  const zoomBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('lightbox-zoom-btn'));
  const stageEl = document.getElementById('lightbox-stage');
  const backdropZone = document.getElementById('lightbox-backdrop-zone');

  const frameCodeEl = document.getElementById('lightbox-frame-code');
  const categoryEl = document.getElementById('lightbox-category');
  const counterEl = document.getElementById('lightbox-counter');
  const imageEl = /** @type {HTMLImageElement | null} */ (document.getElementById('lightbox-image'));
  const titleEl = document.getElementById('lightbox-title');
  const metaEl = document.getElementById('lightbox-meta');

  /** @type {PhotoEntry[]} */
  let currentList = PHOTO_PROJECTS;
  let currentIndex = 0;
  let isZoomed = false;

  const setZoom = (/** @type {boolean} */ zoomed) => {
    isZoomed = zoomed;
    if (imageEl) {
      imageEl.classList.toggle('lightbox-img-zoomed', zoomed);
      imageEl.classList.toggle('cursor-zoom-in', !zoomed);
    }
    if (zoomBtn) {
      zoomBtn.setAttribute('aria-pressed', String(zoomed));
      zoomBtn.textContent = zoomed ? 'AJUSTAR −' : 'ZOOM +';
    }
  };

  const showPhotoAt = (/** @type {number} */ index) => {
    if (!currentList.length || !imageEl) return;
    setZoom(false);
    currentIndex = (index + currentList.length) % currentList.length;
    const item = currentList[currentIndex];

    if (frameCodeEl) frameCodeEl.textContent = item.code;
    if (categoryEl) categoryEl.textContent = item.categoria;
    if (counterEl) {
      counterEl.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(currentList.length).padStart(2, '0')}`;
    }
    if (titleEl) titleEl.textContent = item.titulo;
    if (metaEl) metaEl.textContent = `${item.serie} · ${item.anio}`;

    imageEl.src = item.src;
    imageEl.alt = item.titulo;
  };

  const openLightbox = (/** @type {number} */ index, /** @type {PhotoEntry[]} */ list) => {
    if (!lightbox) return;
    currentList = list;
    showPhotoAt(index);
    if (typeof lightbox.showModal === 'function') {
      lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    setZoom(false);
    if (typeof lightbox.close === 'function') {
      lightbox.close();
    } else {
      lightbox.removeAttribute('open');
    }
  };

  if (zoomBtn) {
    zoomBtn.addEventListener('click', () => setZoom(!isZoomed));
  }
  if (imageEl) {
    imageEl.addEventListener('click', (event) => {
      event.stopPropagation();
      setZoom(!isZoomed);
    });
  }

  if (closeBtn && lightbox) {
    closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox || event.target === stageEl || event.target === backdropZone) {
        closeLightbox();
      }
    });
    lightbox.addEventListener('close', () => setZoom(false));
  }

  if (prevBtn) prevBtn.addEventListener('click', () => showPhotoAt(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => showPhotoAt(currentIndex + 1));

  document.addEventListener('keydown', (event) => {
    if (!lightbox || !lightbox.open) return;
    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPhotoAt(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showPhotoAt(currentIndex + 1);
    }
  });

  const filterButtons = document.querySelectorAll('.photo-filter-btn');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.getAttribute('data-photo-filter') || 'TODO';

      filterButtons.forEach((other) => {
        const isActive = other === btn;
        other.setAttribute('aria-pressed', String(isActive));
        other.classList.toggle('border-white/25', isActive);
        other.classList.toggle('bg-white/[0.06]', isActive);
        other.classList.toggle('text-[#F5F5F7]', isActive);
        other.classList.toggle('border-white/[0.08]', !isActive);
        other.classList.toggle('text-[#8E8E98]', !isActive);
      });

      renderPhotoProjects(selected, openLightbox);
    });
  });

  renderPhotoProjects('TODO', openLightbox);
}

function initProfileFallback() {
  const img = document.querySelector('img[data-fallback-target="profile-fallback"]');
  const fallback = document.getElementById('profile-fallback');
  if (!img || !fallback) return;

  img.addEventListener('error', () => {
    img.classList.add('hidden');
    fallback.classList.remove('hidden');
  });
}

function initCopyEmail() {
  const btn = document.getElementById('copy-email-btn');
  if (!btn) return;

  const email = 'renatofollert2@gmail.com';

  btn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      const original = btn.textContent;
      btn.textContent = 'COPIADO ✓';
      btn.classList.add('border-[#5B21B6]');

      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('border-[#5B21B6]');
      }, 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroAmbientVideo();
  initScrollProgressAndSpy();
  initMobileMenu();
  initScrollReveals();
  initReactiveMarquee();
  initVideoPortfolio();
  initPhotoPortfolio();
  initProfileFallback();
  initCopyEmail();
});
