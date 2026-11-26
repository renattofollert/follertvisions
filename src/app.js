// @ts-check

/**
 * ============================================================================
 * [01] PORTAFOLIO DE VIDEO — FOLLERTVISIONS®
 * Edita o agrega piezas modificando este arreglo.
 * `videoUrl` acepta YouTube, Vimeo, Instagram o archivos .mp4/.webm/.mov directos.
 * `orientacion`: "16:9" (horizontal) | "9:16" (vertical)
 * ============================================================================
 * @typedef {Object} VideoProject
 * @property {string} id
 * @property {string} titulo
 * @property {"DIRECCIÓN & VIDEO" | "ARTE & CAMPAÑAS"} categoria
 * @property {"16:9" | "9:16"} orientacion
 * @property {string} cliente
 * @property {string} rol
 * @property {string} anio
 * @property {string} formato
 * @property {string} videoUrl
 * @property {string} cover
 * @property {string} brief
 * @property {string} ejecucion
 */

/** @type {VideoProject[]} */
const VIDEO_PROJECTS = [
  {
    id: '01',
    titulo: 'ZONA BOULDER — CASA RENGO',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '16:9',
    cliente: 'Zona Boulder',
    rol: 'Dirección & Creatividad',
    anio: '2024',
    formato: 'Pieza Audiovisual · 16:9',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    brief:
      'Construir el lanzamiento de Casa Rengo lejos de la estética deportiva convencional. La marca buscaba retratar la escalada como un ritual nocturno de concentración, comunidad y desafío físico.',
    ejecucion:
      'Narrativa basada en la tensión previa al movimiento, el sonido del magnesio en el aire y un montaje seco que convierte cada intento en una secuencia de pulso continuo.',
  },
  {
    id: '02',
    titulo: 'TITANES DEL MAR — COBERTURA',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '16:9',
    cliente: 'Titanes del Mar',
    rol: 'Dirección Documental',
    anio: '2024',
    formato: 'Crónica Visual · 16:9',
    videoUrl: 'https://vimeo.com/76979871',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    brief:
      'Transformar una competencia de aguas abiertas en el Pacífico chileno en un relato humano sobre resistencia, respeto por el océano y épica silenciosa al amanecer.',
    ejecucion:
      'Relato íntimo desde la orilla y el agua que acompaña el esfuerzo real de los nadadores, priorizando atmósferas frías, silencio y ritmo emocional sobre el resumen deportivo clásico.',
  },
  {
    id: '03',
    titulo: 'BROTHERHOOD FIGHT CENTER',
    categoria: 'ARTE & CAMPAÑAS',
    orientacion: '16:9',
    cliente: 'Brotherhood Fight Center',
    rol: 'Dirección Creativa & Arte',
    anio: '2023',
    formato: 'Campaña Integral · 16:9',
    videoUrl: 'jNQXAC9IVRw',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    brief:
      'Posicionar un club de combate urbano con un lenguaje editorial crudo y sobrio, alejándose de los códigos estridentes de los gimnasios comerciales.',
    ejecucion:
      'Dirección de arte centrada en la disciplina diaria, la textura del cuero y la luz cenital como metáfora del enfoque mental antes de subir al ring.',
  },
  {
    id: '04',
    titulo: 'SANTIAGO NOCTURNO',
    categoria: 'ARTE & CAMPAÑAS',
    orientacion: '9:16',
    cliente: 'Infinima Films',
    rol: 'Dirección & Concepto',
    anio: '2025',
    formato: 'Reel Editorial · 9:16',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    brief:
      'Capturar la energía nocturna de Santiago como un manifiesto visual en formato vertical para abrir nuevas conversaciones creativas con marcas urbanas.',
    ejecucion:
      'Estudio rítmico de movimiento continuo entre arquitectura brutalista y reflejos sobre asfalto húmedo, editado como un pulso ininterrumpido.',
  },
  {
    id: '05',
    titulo: 'EL QUISCO — SWELL INVERNAL',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '9:16',
    cliente: 'Archivo Costero',
    rol: 'Dirección & Montaje',
    anio: '2025',
    formato: 'Pieza Vertical · 9:16',
    videoUrl: 'https://vimeo.com/1084537',
    cover: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
    brief:
      'Retratar la fuerza invernal del litoral central como ensayo visual sobre escala, intemperie y pausa contemplativa.',
    ejecucion:
      'Composición vertical de contraste profundo entre roca oscura y espuma marina, guiada por el tempo natural de la marejada.',
  },
];

/**
 * ============================================================================
 * [02] PORTAFOLIO DE FOTOGRAFÍA — FOLLERTVISIONS®
 * Sin datos técnicos de equipo: solo título, categoría, cliente/serie y año.
 * Categorías: "EDITORIAL" | "DEPORTE" | "PRODUCTO" | "RETRATO"
 * ============================================================================
 * @typedef {Object} PhotoEntry
 * @property {string} code
 * @property {string} titulo
 * @property {"EDITORIAL" | "DEPORTE" | "PRODUCTO" | "RETRATO"} categoria
 * @property {string} serie
 * @property {string} anio
 * @property {string} spanClass
 * @property {string} aspectClass
 * @property {string} src
 */

/** @type {PhotoEntry[]} */
const PHOTO_PROJECTS = [
  {
    code: '01',
    titulo: 'ARQUITECTURA EN TRÁNSITO',
    categoria: 'EDITORIAL',
    serie: 'Editorial Santiago Centro',
    anio: '2025',
    spanClass: 'md:col-span-5',
    aspectClass: 'aspect-[3/4]',
    src: '/src/assets/images/foto_editorial_santiago_1795717213462.jpg',
  },
  {
    code: '02',
    titulo: 'TENSIÓN EN SUSPENSIÓN',
    categoria: 'DEPORTE',
    serie: 'Zona Boulder Casa Rengo',
    anio: '2024',
    spanClass: 'md:col-span-7',
    aspectClass: 'aspect-[4/3]',
    src: '/src/assets/images/foto_deporte_boulder_1795717214767.jpg',
  },
  {
    code: '03',
    titulo: 'MATERIA OSCURA',
    categoria: 'PRODUCTO',
    serie: 'Estudio Still Life',
    anio: '2025',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-square',
    src: '/src/assets/images/foto_producto_minimalista_1795717557235.jpg',
  },
  {
    code: '04',
    titulo: 'SILENCIO ANTES DEL ASALTO',
    categoria: 'RETRATO',
    serie: 'Brotherhood Portraits',
    anio: '2024',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-[3/4]',
    src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
  },
  {
    code: '05',
    titulo: 'PRIMER CONTACTO CON EL PACÍFICO',
    categoria: 'DEPORTE',
    serie: 'Titanes del Mar',
    anio: '2024',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-[4/3]',
    src: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
  },
  {
    code: '06',
    titulo: 'EL RITUAL DEL VENDAJE',
    categoria: 'EDITORIAL',
    serie: 'Brotherhood Fight Center',
    anio: '2023',
    spanClass: 'md:col-span-12',
    aspectClass: 'aspect-[16/9]',
    src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
  },
];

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

/**
 * Generates an atmospheric looping dark light-field stream for the Hero background <video>.
 */
function initHeroAmbientVideo() {
  const videoEl = /** @type {HTMLVideoElement | null} */ (document.getElementById('hero-ambient-video'));
  if (!videoEl) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const canvas = /** @type {HTMLCanvasElement & { captureStream?: (frameRate?: number) => MediaStream }} */ (
    document.createElement('canvas')
  );
  if (typeof canvas.captureStream !== 'function') return;

  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let t = 0;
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

    requestAnimationFrame(drawFrame);
  };

  try {
    drawFrame();
    const stream = canvas.captureStream(24);
    videoEl.srcObject = stream;
    videoEl.play().catch(() => {
      // Safe fallback to poster image
    });
  } catch {
    // Safe fallback to poster image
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
    toggleBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    panel.classList.toggle('hidden', !open);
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
  const items = document.querySelectorAll('.reveal-item');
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
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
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
        /** @type {HTMLElement} */ (track).style.setProperty('--marquee-duration', '20s');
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
 * Renders video cards (16:9 & 9:16) with inline kinetic/video preview on hover or "Preview" tap.
 * @param {string} activeFilter
 * @param {(project: VideoProject) => void} onOpenProject
 */
function renderVideoProjects(activeFilter, onOpenProject) {
  const grid = document.getElementById('video-grid');
  const counterEl = document.getElementById('video-counter');
  if (!grid || !counterEl) return;

  const filtered =
    activeFilter === 'TODO'
      ? VIDEO_PROJECTS
      : VIDEO_PROJECTS.filter((project) => project.categoria === activeFilter);

  counterEl.textContent = `${String(filtered.length).padStart(2, '0')} ${filtered.length === 1 ? 'PIEZA' : 'PIEZAS'}`;
  grid.innerHTML = '';

  filtered.forEach((project) => {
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
          referrerpolicy="no-referrer"
          class="preview-cover-img w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div class="hidden absolute inset-0 flex-col items-center justify-center p-6 text-center bg-[#0B0B0E] text-[#8E8E98] font-mono text-[10px] uppercase tracking-widest">
          <span class="text-[#F5F5F7]">${project.titulo}</span>
          <span class="mt-1">${project.cliente} · ${project.anio}</span>
        </div>

        <!-- Inline Preview Media Layer -->
        <div class="preview-media-slot hidden absolute inset-0 z-10 bg-[#070709]/35 pointer-events-none"></div>

        <!-- Subtle Micro-Index -->
        <div class="absolute top-3.5 left-3.5 z-20 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F5F5F7]/85 bg-[#070709]/70 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 tabular-nums">
          ${project.id} · ${project.orientacion}
        </div>

        <!-- Minimal Preview Toggle -->
        <button
          type="button"
          class="preview-toggle-btn absolute top-3.5 right-3.5 z-20 px-3 py-1 rounded-full bg-[#070709]/75 hover:border-[#5B21B6] backdrop-blur-md border border-white/15 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F5F5F7] transition-colors duration-200 min-h-[30px]"
          aria-pressed="false"
        >
          Preview
        </button>
      </div>

      <button
        type="button"
        class="open-modal-trigger text-left p-6 flex-1 flex flex-col justify-between gap-5 w-full focus-visible:outline-none"
        aria-label="Abrir ficha de ${project.titulo}"
      >
        <div>
          <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
            <span>${project.categoria} · ${project.cliente}</span>
            <span class="tabular-nums">${project.anio}</span>
          </div>
          <h3 class="mt-2.5 font-display font-medium uppercase text-xl md:text-2xl tracking-[0.02em] text-[#F5F5F7] leading-snug group-hover:text-white transition-colors duration-200">
            ${project.titulo}
          </h3>
        </div>

        <div class="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8E98] w-full">
          <span class="truncate">${project.rol}</span>
          <span class="text-[#F5F5F7]/80 group-hover:text-[#F5F5F7] whitespace-nowrap shrink-0 transition-colors duration-200">
            VER PIEZA ↗
          </span>
        </div>
      </button>
    `;

    const mediaBox = card.querySelector('.relative');
    const coverImg = card.querySelector('.preview-cover-img');
    const fallbackBox = card.querySelector('div.hidden');
    const previewSlot = card.querySelector('.preview-media-slot');
    const previewBtn = /** @type {HTMLButtonElement | null} */ (card.querySelector('.preview-toggle-btn'));
    const openBtn = card.querySelector('.open-modal-trigger');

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
      if (!previewSlot || !coverImg) return;
      coverImg.classList.add('preview-kinetic-active');
      previewSlot.classList.remove('hidden');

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
      if (isPinned || !previewSlot || !coverImg) return;
      coverImg.classList.remove('preview-kinetic-active');
      previewSlot.classList.add('hidden');
      previewSlot.innerHTML = '';
      isPreviewMounted = false;
    };

    if (mediaBox) {
      mediaBox.addEventListener('mouseenter', startPreview);
      mediaBox.addEventListener('mouseleave', stopPreview);
      mediaBox.addEventListener('click', (event) => {
        if (previewBtn && (event.target === previewBtn || previewBtn.contains(/** @type {Node} */ (event.target)))) {
          return;
        }
        onOpenProject(project);
      });
    }

    if (previewBtn) {
      previewBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        isPinned = !isPinned;
        previewBtn.setAttribute('aria-pressed', String(isPinned));
        previewBtn.textContent = isPinned ? 'Stop' : 'Preview';
        previewBtn.classList.toggle('bg-[#F5F5F7]', isPinned);
        previewBtn.classList.toggle('text-[#070709]', isPinned);

        if (isPinned) {
          startPreview();
        } else {
          stopPreview();
        }
      });
    }

    if (openBtn) {
      openBtn.addEventListener('click', () => onOpenProject(project));
    }

    grid.appendChild(card);
  });
}

function initVideoPortfolio() {
  const modal = /** @type {HTMLDialogElement | null} */ (document.getElementById('director-modal'));
  const closeBtn = document.getElementById('modal-close-btn');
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

  const clearPlayer = () => {
    if (playerShell) playerShell.innerHTML = '';
  };

  const openModal = (/** @type {VideoProject} */ project) => {
    if (!modal || !playerShell) return;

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

    playerShell.className = isVertical
      ? 'relative aspect-[9/16] max-w-[340px] mx-auto border border-white/[0.08] bg-[#070709] overflow-hidden'
      : 'relative aspect-video w-full border border-white/[0.08] bg-[#070709] overflow-hidden';

    if (resolved.isDirectVideo) {
      playerShell.innerHTML = `
        <video
          src="${resolved.embedUrl}"
          poster="${project.cover}"
          controls
          autoplay
          playsinline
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
          class="w-full h-full"
        ></iframe>
      `;
    }

    modal.showModal();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.close();
    clearPlayer();
  };

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });
    modal.addEventListener('close', clearPlayer);
  }

  const filterButtons = document.querySelectorAll('.video-filter-btn');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.getAttribute('data-video-filter') || 'TODO';

      filterButtons.forEach((other) => {
        const isActive = other === btn;
        other.setAttribute('aria-pressed', String(isActive));
        other.classList.toggle('border-white/25', isActive);
        other.classList.toggle('bg-white/[0.06]', isActive);
        other.classList.toggle('text-[#F5F5F7]', isActive);
        other.classList.toggle('border-white/[0.08]', !isActive);
        other.classList.toggle('text-[#8E8E98]', !isActive);
      });

      renderVideoProjects(selected, openModal);
    });
  });

  renderVideoProjects('TODO', openModal);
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
          referrerpolicy="no-referrer"
          class="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div class="hidden absolute inset-0 flex-col items-center justify-center p-6 text-center bg-[#0B0B0E] text-[#8E8E98] font-mono text-[10px] uppercase tracking-widest">
          <span class="text-[#F5F5F7]">${photo.titulo}</span>
          <span class="mt-1">${photo.serie}</span>
        </div>
        <span class="absolute top-3.5 left-3.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F5F5F7]/85 bg-[#070709]/70 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 tabular-nums">
          ${photo.code}
        </span>
      </div>

      <figcaption class="p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
            ${photo.categoria} · ${photo.serie}
          </p>
          <h3 class="mt-2 font-display font-medium uppercase text-lg md:text-xl tracking-[0.02em] text-[#F5F5F7] leading-snug">
            ${photo.titulo}
          </h3>
        </div>

        <div class="pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8E98]">
          <span class="tabular-nums">${photo.anio}</span>
          <span class="text-[#F5F5F7]/80 group-hover:text-[#F5F5F7] transition-colors duration-200">AMPLIAR ↗</span>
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

  const frameCodeEl = document.getElementById('lightbox-frame-code');
  const categoryEl = document.getElementById('lightbox-category');
  const imageEl = /** @type {HTMLImageElement | null} */ (document.getElementById('lightbox-image'));
  const titleEl = document.getElementById('lightbox-title');
  const metaEl = document.getElementById('lightbox-meta');

  /** @type {PhotoEntry[]} */
  let currentList = PHOTO_PROJECTS;
  let currentIndex = 0;

  const showPhotoAt = (/** @type {number} */ index) => {
    if (!currentList.length || !imageEl) return;
    currentIndex = (index + currentList.length) % currentList.length;
    const item = currentList[currentIndex];

    if (frameCodeEl) frameCodeEl.textContent = item.code;
    if (categoryEl) categoryEl.textContent = item.categoria;
    if (titleEl) titleEl.textContent = item.titulo;
    if (metaEl) metaEl.textContent = `${item.serie} · ${item.anio}`;

    imageEl.src = item.src;
    imageEl.alt = item.titulo;
  };

  const openLightbox = (/** @type {number} */ index, /** @type {PhotoEntry[]} */ list) => {
    if (!lightbox) return;
    currentList = list;
    showPhotoAt(index);
    lightbox.showModal();
  };

  if (closeBtn && lightbox) {
    closeBtn.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  if (prevBtn) prevBtn.addEventListener('click', () => showPhotoAt(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => showPhotoAt(currentIndex + 1));

  document.addEventListener('keydown', (event) => {
    if (!lightbox || !lightbox.open) return;
    if (event.key === 'ArrowLeft') {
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
  const copyBtn = document.getElementById('copy-email-btn');
  if (!copyBtn) return;

  copyBtn.addEventListener('click', async () => {
    const email = 'renatofollert2@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = 'COPIADO ✓';
      copyBtn.classList.add('border-[#5B21B6]');
      setTimeout(() => {
        copyBtn.textContent = 'COPIAR CORREO';
        copyBtn.classList.remove('border-[#5B21B6]');
      }, 2200);
    } catch {
      copyBtn.textContent = email.toUpperCase();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroAmbientVideo();
  initMobileMenu();
  initScrollReveals();
  initReactiveMarquee();
  initVideoPortfolio();
  initPhotoPortfolio();
  initProfileFallback();
  initCopyEmail();
});
