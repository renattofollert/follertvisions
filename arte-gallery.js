/* ============================================================================
   FOLLERT CREATIONS — Interacciones del archivo
   - Navegación por capítulos y cambio de atmósfera.
   - Revelado progresivo respetando prefers-reduced-motion.
   - Búsqueda y filtros combinables.
   - Expedientes en diálogo accesible con anterior/siguiente.
   - Progreso y contador de piezas exploradas.
   ============================================================================ */

(() => {
  'use strict';

  const body = document.body;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const cards = Array.from(document.querySelectorAll('[data-project-card]'));
  const collections = Array.from(document.querySelectorAll('[data-collection]'));
  const chapters = Array.from(document.querySelectorAll('[data-chapter]'));
  const ambientScenes = Array.from(document.querySelectorAll('[data-ambient]'));
  const navLinks = Array.from(document.querySelectorAll('[data-chapter-link]'));
  const dialog = document.getElementById('project-dialog');

  if (!cards.length || !dialog) return;
  body.classList.add('is-enhanced');

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* 1. Aparición de contenidos al entrar en pantalla. */
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* 2. Cambia el paisaje y el capítulo activo al desplazarse. */
  const firstAmbient = ambientScenes.find((scene) => scene.dataset.ambient === '0');
  if (firstAmbient && firstAmbient.dataset.image) {
    firstAmbient.style.setProperty('--scene-image', `url("${firstAmbient.dataset.image}")`);
    firstAmbient.dataset.loaded = 'true';
  }
  function activateChapter(chapter) {
    const chapterId = chapter.id === 'archivo' ? 'orilla' : chapter.id;
    const sceneIndex = chapter.dataset.chapter || '0';

    navLinks.forEach((link) => {
      if (link.dataset.chapterLink === chapterId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    ambientScenes.forEach((scene) => {
      const sceneNumber = Number(scene.dataset.ambient);
      const activeNumber = Number(sceneIndex);
      const shouldLoad = Math.abs(sceneNumber - activeNumber) <= 1;
      if (shouldLoad && !scene.dataset.loaded && scene.dataset.image) {
        scene.style.setProperty('--scene-image', `url("${scene.dataset.image}")`);
        scene.dataset.loaded = 'true';
      }
      scene.classList.toggle('is-active', scene.dataset.ambient === sceneIndex);
    });
  }

  if ('IntersectionObserver' in window) {
    const chapterObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) activateChapter(visible[0].target);
    }, { rootMargin: '-38% 0px -42% 0px', threshold: [0, 0.15, 0.35, 0.6] });
    chapters.forEach((chapter) => chapterObserver.observe(chapter));
  }

  /* 3. Progreso de lectura, actualizado en un único frame por scroll. */
  const progressBar = $('[data-progress-bar]');
  const progressOutput = $('[data-scroll-progress]');
  let scrollFrame = 0;

  function updateProgress() {
    scrollFrame = 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0;
    const percentage = Math.round(ratio * 100);
    if (progressBar) progressBar.style.transform = `scaleX(${ratio})`;
    if (progressOutput) progressOutput.textContent = String(percentage);
  }

  window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateProgress);
  }, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  /* 4. Parallax mínimo en escritorio: responde al cursor, no compite con el scroll. */
  if (finePointer && !reducedMotion) {
    let pointerFrame = 0;
    window.addEventListener('pointermove', (event) => {
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        const x = ((event.clientX / window.innerWidth) - 0.5) * 12;
        const y = ((event.clientY / window.innerHeight) - 0.5) * 9;
        body.style.setProperty('--pointer-x', `${x.toFixed(2)}px`);
        body.style.setProperty('--pointer-y', `${y.toFixed(2)}px`);
        pointerFrame = 0;
      });
    }, { passive: true });
  }

  /* 5. Búsqueda y filtros: ambos criterios se aplican a la vez. */
  const searchInput = $('#project-search');
  const filterButtons = $$('[data-filter]');
  const resultsOutput = $('[data-results-count]');
  const totalOutput = $('[data-total-projects]');
  const activeFilters = { category: 'all', query: '' };

  if (totalOutput) totalOutput.textContent = String(cards.length);
  const seenOutput = $('[data-seen-count]');
  function paintSeenCount() {
    if (seenOutput) seenOutput.textContent = String(openedSlugs.size);
  }

  function applyFilters() {
    const query = activeFilters.query.trim().toLocaleLowerCase('es');
    let visibleCount = 0;

    cards.forEach((card) => {
      const categoryMatches = activeFilters.category === 'all' || card.dataset.category === activeFilters.category;
      const searchable = [card.dataset.title, card.dataset.code, card.dataset.collectionLabel]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('es');
      const queryMatches = !query || searchable.includes(query);
      const visible = categoryMatches && queryMatches;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    collections.forEach((collection) => {
      const collectionCards = $$('[data-project-card]', collection);
      const hasVisibleCard = collectionCards.some((card) => !card.hidden);
      collection.hidden = !hasVisibleCard;
      const emptyState = $('[data-collection-empty]', collection);
      if (emptyState) emptyState.hidden = hasVisibleCard;
    });

    if (resultsOutput) resultsOutput.textContent = String(visibleCount);
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === activeFilters.category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const noResults = visibleCount === 0;
    let globalEmpty = $('[data-global-empty]');
    if (noResults && !globalEmpty) {
      globalEmpty = document.createElement('p');
      globalEmpty.className = 'collection-empty';
      globalEmpty.dataset.globalEmpty = '';
      globalEmpty.textContent = 'No encontramos piezas con esa búsqueda. Prueba con otro término.';
      $('.archive-tools')?.insertAdjacentElement('afterend', globalEmpty);
    }
    if (globalEmpty) globalEmpty.hidden = !noResults;
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeFilters.category = button.dataset.filter || 'all';
      applyFilters();
    });
  });
  searchInput?.addEventListener('input', () => {
    activeFilters.query = searchInput.value || '';
    applyFilters();
  });

  /* 6. Expedientes: descripción editorial por colección sin inventar datos de cada obra. */
  const collectionDescriptions = {
    arte: 'Esta pieza forma parte de la colección de Arte & Diseño: un espacio dedicado a la dirección de arte, la composición y la exploración del lenguaje visual.',
    fotografia: 'Este registro pertenece a la colección de Fotografía, que reúne series desarrolladas entre Santiago y el litoral central.',
    audiovisual: 'Este proyecto forma parte de la colección Audiovisual & Campañas, dedicada a piezas en movimiento, realización y comunicación visual.'
  };
  const disciplines = {
    arte: 'Arte & diseño',
    fotografia: 'Fotografía',
    audiovisual: 'Audiovisual & campañas'
  };

  const dialogImage = $('#dialog-image');
  const dialogTitle = $('#dialog-title');
  const dialogCode = $('#dialog-code');
  const dialogCollection = $('#dialog-collection');
  const dialogDescription = $('#dialog-description');
  const dialogDiscipline = $('#dialog-discipline');
  const dialogCounter = $('[data-dialog-counter]');
  const closeButton = $('[data-dialog-close]');
  const previousButton = $('[data-dialog-prev]');
  const nextButton = $('[data-dialog-next]');

  let currentCard = null;
  let lastFocusedElement = null;
  let openedSlugs = new Set();

  try {
    const stored = JSON.parse(sessionStorage.getItem('follert-creations-seen') || '[]');
    if (Array.isArray(stored)) openedSlugs = new Set(stored.filter((item) => typeof item === 'string'));
  } catch (_) {
    openedSlugs = new Set();
  }

  function getNavigableCards() {
    return cards.filter((card) => !card.hidden);
  }

  function renderDialog(card) {
    if (!card) return;
    currentCard = card;
    const category = card.dataset.category || 'arte';
    const visibleCards = getNavigableCards();
    const index = Math.max(0, visibleCards.indexOf(card));

    if (dialogImage) {
      dialogImage.src = card.dataset.image || '';
      dialogImage.alt = card.dataset.alt || card.dataset.title || 'Imagen del proyecto';
    }
    if (dialogTitle) dialogTitle.textContent = card.dataset.title || 'Proyecto';
    if (dialogCode) dialogCode.textContent = card.dataset.code || 'Registro del archivo';
    if (dialogCollection) dialogCollection.textContent = card.dataset.collectionLabel || 'Colección';
    if (dialogDescription) dialogDescription.textContent = collectionDescriptions[category] || 'Una pieza del archivo creativo Follert Creations.';
    if (dialogDiscipline) dialogDiscipline.textContent = disciplines[category] || 'Archivo creativo';
    if (dialogCounter) dialogCounter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(visibleCards.length).padStart(2, '0')}`;

    if (previousButton) previousButton.disabled = visibleCards.length < 2;
    if (nextButton) nextButton.disabled = visibleCards.length < 2;

    const slug = card.dataset.slug;
    if (slug) {
      openedSlugs.add(slug);
      try { sessionStorage.setItem('follert-creations-seen', JSON.stringify(Array.from(openedSlugs))); } catch (_) { /* almacenamiento opcional */ }
      paintSeenCount();
    }
  }

  function openDialog(card) {
    if (!card) return;
    lastFocusedElement = document.activeElement;
    renderDialog(card);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    body.classList.add('dialog-open');
    closeButton?.focus();
  }

  function closeDialog() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    body.classList.remove('dialog-open');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
  }

  function moveDialog(direction) {
    const visibleCards = getNavigableCards();
    if (visibleCards.length < 2 || !currentCard) return;
    const currentIndex = visibleCards.indexOf(currentCard);
    const nextIndex = (currentIndex + direction + visibleCards.length) % visibleCards.length;
    renderDialog(visibleCards[nextIndex]);
  }

  cards.forEach((card) => card.addEventListener('click', () => openDialog(card)));
  closeButton?.addEventListener('click', closeDialog);
  previousButton?.addEventListener('click', () => moveDialog(-1));
  nextButton?.addEventListener('click', () => moveDialog(1));

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener('close', () => {
    body.classList.remove('dialog-open');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveDialog(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveDialog(1);
    }
  });

  paintSeenCount();

  /* Año dinámico en el footer. */
  const yearOutput = $('[data-current-year]');
  if (yearOutput) yearOutput.textContent = String(new Date().getFullYear());

  /* Iniciar con las colecciones y el contador sincronizados. */
  applyFilters();
})();
