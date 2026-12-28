/* ==========================================================================
   FOLLERT CREATIONS — The Floating Archive & Immersive Project Worlds (/arte)
   Continuous Three.js 3D museum installation:
   - Procedural coastal sky & 3D volumetric moving cumulus clouds
   - Deep dark animated ocean with Gerstner waves, Fresnel reflections & sun path
   - Brushed chrome armillary orbital rings (RoomEnvironment PBR)
   - Dense spherical sculpture of 25 primary plates
   - Continuous Project Detail Universe (§11):
     * 3D Hero floating photographic plane + Z-depth floating project frames
     * Proportion-preserving artwork planes, mouse parallax & scroll camera arc
     * Adaptive experimental galleries, native video players, prev/next chapters
   ========================================================================== */

import {
  PALETTE,
  skyVert,
  skyFrag,
  oceanVert,
  oceanFrag,
  panelVert,
  panelFrag,
} from './arte-shaders.js';
import { ARTE_PROJECT_META, resolveDetailVideo } from './data/arte-projects.js';
import { createOceanDisplacementTexture, getOceanPerformanceProfile, getSkyPerformanceProfile } from './arte-bubble.js';
import { createProjectGalleryComponent } from './arte-project-gallery.js';
import { initCustomCursor } from './cursor.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial } from './config/social.js';
import gsap from 'gsap';
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  MeshStandardMaterial,
  ShaderMaterial,
  DirectionalLight,
  HemisphereLight,
  PMREMGenerator,
  Vector2,
  Vector3,
  Quaternion,
  Euler,
  Raycaster,
  TextureLoader,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  BackSide,
  DoubleSide,
  MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const $ = (sel, root = doc) => root.querySelector(sel);
  const $$ = (sel, root = doc) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const stage = $('#stage');
  const canvas = $('#gl');
  const orbEls = $$('[data-orb]');
  const pieceIndexEl = $('#pieceIndex');
  const loaderLine = $('#loaderLine');
  const loaderFill = $('#loaderFill');

  const hudNum = $('#hudNum');
  const hudTotal = $('#hudTotal');
  const hudTitle = $('#hudTitle');
  const hudDiscipline = $('#hudDiscipline');
  const hudCoords = $('#hudCoords');
  const hudExplore = $('#hudExplore');
  const hudBottomExplore = $('#hudBottomExplore');
  const hudRelease = $('#hudRelease');
  const resetViewBtn = $('#resetView');

  /* Project Detail Space DOM */
  const projectSpace = $('#projectSpace');
  const pBackTop = $('#pBackTop');
  const pBackBottom = $('#pBackBottom');
  const pTopCount = $('#pTopCount');
  const pStepPrev = $('#pStepPrev');
  const pStepNext = $('#pStepNext');
  const pCounter = $('#pCounter');
  const pCollection = $('#pCollection');
  const pTitle = $('#pTitle');
  const pDiscipline = $('#pDiscipline');
  const pWhereWhen = $('#pWhereWhen');
  const pFallbackHero = $('#pFallbackHero');
  const pFallbackImg = $('#pFallbackImg');
  const pLead = $('#pLead');
  const pFrameRail = $('#pFrameRail');
  const pInspectHero = $('#pInspectHero');
  const pHeroCaption = $('#pHeroCaption');

  const fProject = $('#fProject');
  const fClient = $('#fClient');
  const fYear = $('#fYear');
  const fDiscipline = $('#fDiscipline');
  const fDirection = $('#fDirection');
  const fProduction = $('#fProduction');
  const fLocation = $('#fLocation');
  const pExecution = $('#pExecution');
  const pCamera = $('#pCamera');

  const pVideoSlot = $('#pVideoSlot');
  const pGallerySection = $('#pGallerySection');
  const pGallery = $('#pGallery');
  const pGalleryCount = $('#pGalleryCount');
  const pArchiveBrowser = $('#pArchiveBrowser');
  const galleryGlCanvas = $('#galleryGl');
  const pChapterPrev = $('#pChapterPrev');
  const pPrevNum = $('#pPrevNum');
  const pPrevTitle = $('#pPrevTitle');
  const pPrevImg = $('#pPrevImg');
  const pChapterNext = $('#pChapterNext');
  const pNextNum = $('#pNextNum');
  const pNextTitle = $('#pNextTitle');
  const pNextImg = $('#pNextImg');

  /* Full-Resolution Photo Loupe DOM */
  const loupe = $('#loupe');
  const loupeCounter = $('#loupeCounter');
  const loupeClose = $('#loupeClose');
  const loupeImg = $('#loupeImg');
  const loupeCaption = $('#loupeCaption');
  const loupePrev = $('#loupePrev');
  const loupeNext = $('#loupeNext');

  const arteLoader = $('#arteLoader');
  const arteLoaderBar = $('#arteLoaderBar');
  const arteLoaderCount = $('#arteLoaderCount');
  const arteLoaderStatus = $('#arteLoaderStatus');

  if (!stage || !canvas || !orbEls.length || !projectSpace) return;

  initCustomCursor();
  initEditorialTransitions();
  bindFooterSocial();

  /* ---------- Editorial Session Loader (/arte) ---------- */
  const ARTE_LOADER_KEY = 'fv_loader_arte';
  let loaderSkip = reduceMotion || doc.documentElement.classList.contains('arte-loader-skip');
  try {
    if (!loaderSkip && sessionStorage.getItem(ARTE_LOADER_KEY) === '1') {
      loaderSkip = true;
    }
  } catch (_) {
    /* ignore */
  }

  let loaderFinished = false;
  let resolveHeroTexReady = () => {};
  let resolveFirstFrameReady = () => {};
  const heroTexReadyPromise = new Promise((r) => {
    resolveHeroTexReady = r;
  });
  const firstFrameReadyPromise = new Promise((r) => {
    resolveFirstFrameReady = r;
  });

  function finishArteLoaderImmediate() {
    loaderFinished = true;
    if (arteLoader) {
      arteLoader.classList.add('is-done');
      arteLoader.style.pointerEvents = 'none';
      arteLoader.style.visibility = 'hidden';
      arteLoader.hidden = true;
    }
    body.classList.add('arte-ready');
    try {
      sessionStorage.setItem(ARTE_LOADER_KEY, '1');
    } catch (_) {
      /* ignore */
    }
  }

  if (loaderSkip || !arteLoader) {
    finishArteLoaderImmediate();
  } else {
    const startTs = performance.now();
    const MIN_DURATION = 480;
    let progressVal = 0;
    let assetsReady = false;
    let hardDismissTimer = 0;

    const setLoaderProgress = (pct, statusText) => {
      const clamped = clamp(Math.round(pct), 0, 100);
      progressVal = clamped;
      if (arteLoaderBar) {
        arteLoaderBar.style.transform = `scaleX(${(clamped / 100).toFixed(3)})`;
      }
      if (arteLoaderCount) {
        arteLoaderCount.textContent = `[ ${String(clamped).padStart(2, '0')} — 100 ]`;
      }
      if (statusText && arteLoaderStatus) {
        arteLoaderStatus.textContent = statusText;
      }
    };

    const leaveLoader = () => {
      if (loaderFinished) return;
      loaderFinished = true;
      window.clearTimeout(hardDismissTimer);
      setLoaderProgress(100, '[ ESCENA OCEÁNICA LISTA ]');
      try {
        sessionStorage.setItem(ARTE_LOADER_KEY, '1');
      } catch (_) {
        /* ignore */
      }
      arteLoader.style.pointerEvents = 'none';
      arteLoader.classList.add('is-leaving');
      body.classList.add('arte-ready');
      window.setTimeout(() => {
        arteLoader.classList.add('is-done');
        arteLoader.style.pointerEvents = 'none';
        arteLoader.style.visibility = 'hidden';
        arteLoader.hidden = true;
      }, 380);
    };

    const fontsReady = doc.fonts?.ready ? doc.fonts.ready.catch(() => {}) : Promise.resolve();
    const safetyTimeout = new Promise((r) => window.setTimeout(r, 540));

    Promise.race([
      Promise.all([firstFrameReadyPromise, heroTexReadyPromise, fontsReady]),
      safetyTimeout,
    ]).then(() => {
      assetsReady = true;
    });

    hardDismissTimer = window.setTimeout(leaveLoader, 650);

    const stepLoader = (now) => {
      if (loaderFinished) return;
      const elapsed = now - startTs;
      const timeRatio = clamp(elapsed / MIN_DURATION, 0, 1);
      const targetPct = assetsReady ? Math.round(timeRatio * 100) : Math.min(88, Math.round(timeRatio * 88));
      const nextPct = Math.max(progressVal, targetPct);
      setLoaderProgress(
        assetsReady && timeRatio >= 1 ? 100 : nextPct,
        assetsReady ? '[ ESCENA OCEÁNICA LISTA ]' : '[ COMPILANDO ESCENA 3D ]'
      );

      if ((assetsReady && elapsed >= MIN_DURATION) || elapsed >= 620) {
        leaveLoader();
        return;
      }
      window.requestAnimationFrame(stepLoader);
    };
    window.requestAnimationFrame(stepLoader);
  }

  /* ---------- Portfolio Items (25 Real Works) ---------- */
  const items = orbEls.map((el, i) => {
    const aspect = clamp(parseFloat(el.dataset.aspect || '1.0') || 1.0, 0.62, 1.65);
    const isHeroFeature = el.dataset.slug === 'arte-grafica';
    const height = isHeroFeature ? 1.34 : 1.08;
    const width = height * aspect;
    const seed = (i * 1.6180339887) % 1;
    const seed2 = (i * 2.718281828 + 0.37) % 1;
    const slug = el.dataset.slug || `piece-${i + 1}`;
    const meta = ARTE_PROJECT_META[slug] || null;
    const locParts = (el.dataset.location || 'Santiago · 2026').split('·').map((s) => s.trim());
    const fallbackMedia = [
      {
        src: el.dataset.image || '',
        hd: el.dataset.imageHd || el.dataset.image || '',
        caption: el.dataset.desc || el.dataset.title || '',
        aspect,
        role: 'hero',
      },
    ];

    return {
      el,
      i,
      isSecondary: false,
      parentItem: null,
      indexBtn: null,
      slug,
      title: el.dataset.title || `Pieza ${i + 1}`,
      category: el.dataset.category || 'arte',
      collection: el.dataset.collectionLabel || 'Archivo',
      discipline: el.dataset.discipline || 'ARCHIVO / OBRA',
      code: el.dataset.code || '',
      location: meta?.location || locParts[0] || 'Santiago, Chile',
      year: meta?.year || locParts[1] || '2026',
      client: meta?.client || el.dataset.collectionLabel || 'Archivo Personal',
      creativeDirection: meta?.creativeDirection || 'Renato Follert',
      production: meta?.production || 'FOLLERTVISIONS®',
      camera: meta?.camera || el.dataset.code || '',
      galleryLayout: meta?.galleryLayout || 'horizon',
      execution: meta?.execution || el.dataset.desc || '',
      videoUrl: meta?.videoUrl || '',
      media: fallbackMedia,
      coords: el.dataset.coords || '33.0472° S / 71.6127° O',
      desc: el.dataset.desc || 'Pieza del archivo creativo Follert Creations.',
      image: el.dataset.image || '',
      hd: el.dataset.imageHd || '',
      aspect,
      width,
      height,
      visible: true,
      sphereDir: new Vector3(),
      tgtDir: new Vector3(),
      radialOffset: isHeroFeature ? 0.24 : (seed - 0.5) * 0.52,
      orbitSpeed: isHeroFeature ? 0.14 : 0.22 + seed2 * 0.28,
      orbitPhase: seed * Math.PI * 2,
      tiltZ: isHeroFeature ? 0.0 : (seed2 - 0.5) * 0.14,
      tiltX: isHeroFeature ? 0.0 : (seed - 0.5) * 0.1,
      subRect: [1.0, 0.0],
      alpha: 1,
      hover: 0,
      focus: 0,
      recede: 0,
      loaded: false,
      loadedAt: 0,
      mesh: null,
    };
  });

  /* ---------- Additional Real Portfolio Archival Shards (Dense Sculpture) ---------- */
  const extraArchiveSources = [];

  const shards = extraArchiveSources.map((src, idx) => {
    const parent = items[src.parentIdx] || items[0];
    const seed = ((idx + 19) * 1.6180339887) % 1;
    const seed2 = ((idx + 19) * 2.718281828 + 0.21) % 1;
    const height = 0.64 + seed * 0.22;
    return {
      el: null,
      i: 19 + idx,
      isSecondary: true,
      parentItem: parent,
      indexBtn: null,
      slug: parent.slug,
      title: parent.title,
      category: parent.category,
      collection: parent.collection,
      discipline: parent.discipline,
      code: parent.code,
      location: parent.location,
      coords: parent.coords,
      desc: parent.desc,
      image: src.image,
      hd: '',
      aspect: src.aspect,
      width: height * src.aspect,
      height,
      visible: true,
      sphereDir: new Vector3(),
      tgtDir: new Vector3(),
      radialOffset: -0.26 + (seed - 0.5) * 0.55,
      orbitSpeed: 0.18 + seed2 * 0.28,
      orbitPhase: seed * Math.PI * 2,
      tiltZ: (seed2 - 0.5) * 0.28,
      tiltX: (seed - 0.5) * 0.22,
      subRect: [0.76, (seed - 0.5) * 0.12],
      alpha: 1,
      hover: 0,
      focus: 0,
      recede: 0,
      loaded: false,
      loadedAt: 0,
      mesh: null,
    };
  });

  const allFragments = [...items, ...shards];

  function fibonacciPoint(index, total, offsetRatio = 0.5) {
    const y = 1 - ((index + offsetRatio) / total) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = index * 2.399963229728653;
    return { x: Math.cos(phi) * r, y: y * 0.88, z: Math.sin(phi) * r };
  }

  function layoutSphere(initial) {
    const visibleMain = items.filter((it) => it.visible);
    const totalMain = Math.max(visibleMain.length, 10);
    visibleMain.forEach((it, k) => {
      const slot = Math.floor((k * totalMain) / visibleMain.length);
      const pt = fibonacciPoint(slot, totalMain, 0.5);
      it.tgtDir.set(pt.x, pt.y, pt.z).normalize();
      if (initial) it.sphereDir.copy(it.tgtDir);
    });

    const visibleShards = shards.filter((sh) => sh.visible);
    const totalShards = Math.max(visibleShards.length, 10);
    visibleShards.forEach((sh, k) => {
      const slot = Math.floor((k * totalShards) / visibleShards.length);
      const pt = fibonacciPoint(slot + 0.45, totalShards, 0.25);
      const cosA = Math.cos(1.1);
      const sinA = Math.sin(1.1);
      sh.tgtDir.set(pt.x * cosA - pt.z * sinA, pt.y, pt.x * sinA + pt.z * cosA).normalize();
      if (initial) sh.sphereDir.copy(sh.tgtDir);
    });
  }
  layoutSphere(true);

  /* ---------- Build Discreet Numbered Index ---------- */
  if (pieceIndexEl) {
    pieceIndexEl.textContent = '';
    items.forEach((it, idx) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'index-num';
      btn.textContent = String(idx + 1).padStart(2, '0');
      btn.setAttribute('aria-label', `Seleccionar pieza ${idx + 1}: ${it.title}`);
      btn.dataset.slug = it.slug;
      btn.addEventListener('click', () => {
        if (!it.visible) applyFilter('all');
        focusPiece(it, { enterOnSecondClick: true });
      });
      pieceIndexEl.appendChild(btn);
      it.indexBtn = btn;
    });
  }

  /* ---------- Editorial HUD State ---------- */
  const defaultPreview = items.find((it) => it.slug === 'arte-grafica') || items[0];
  let activeDisplay = defaultPreview;
  let focusedItem = null;
  let activeFilter = 'all';
  let currentProject = null;
  let currentHeroMediaIdx = 0;
  let loupeIdx = 0;
  let closeTimer = 0;

  const visibleItems = () => items.filter((it) => it.visible);

  function setMultilineText(el, str, splitToken) {
    if (!el) return;
    el.textContent = '';
    const idx = str.indexOf(splitToken);
    if (idx === -1) {
      el.textContent = str;
      return;
    }
    const line1 = str.slice(0, idx + splitToken.length).trim();
    const line2 = str.slice(idx + splitToken.length).trim();
    el.appendChild(doc.createTextNode(line1));
    if (line2) {
      el.appendChild(doc.createElement('br'));
      el.appendChild(doc.createTextNode(line2));
    }
  }

  function setMaskedTitleLines(el, str, splitToken) {
    if (!el) return;
    el.textContent = '';
    const idx = str.indexOf(splitToken);
    const lines =
      idx === -1
        ? [str]
        : [str.slice(0, idx + splitToken.length).trim(), str.slice(idx + splitToken.length).trim()].filter(Boolean);
    lines.forEach((lineText) => {
      const outer = doc.createElement('span');
      outer.className = 'p-title-line';
      const inner = doc.createElement('span');
      inner.textContent = lineText;
      outer.appendChild(inner);
      el.appendChild(outer);
    });
  }

  function updateHud(it) {
    activeDisplay = it || defaultPreview;
    const vis = visibleItems();
    const totalCount = vis.length || items.length;
    const displayPos = vis.includes(activeDisplay) ? vis.indexOf(activeDisplay) + 1 : activeDisplay.i + 1;

    if (hudNum) hudNum.textContent = String(displayPos).padStart(2, '0');
    if (hudTotal) hudTotal.textContent = String(totalCount).padStart(2, '0');

    setMultilineText(hudTitle, activeDisplay.title, '—');
    setMultilineText(hudDiscipline, activeDisplay.discipline, '/');
    if (hudCoords) {
      const parts = activeDisplay.coords.split('/').map((s) => s.trim());
      hudCoords.textContent = '';
      hudCoords.appendChild(doc.createTextNode(parts[0] || ''));
      if (parts[1]) {
        hudCoords.appendChild(doc.createElement('br'));
        hudCoords.appendChild(doc.createTextNode(parts[1]));
      }
    }
    if (hudRelease) hudRelease.hidden = !focusedItem;

    items.forEach((entry) => {
      if (!entry.indexBtn) return;
      const isSelected = entry === activeDisplay;
      entry.indexBtn.classList.toggle('is-active', isSelected);
      entry.indexBtn.classList.toggle('is-dimmed', !entry.visible);
      entry.indexBtn.setAttribute('aria-current', isSelected ? 'true' : 'false');
    });
  }
  updateHud(defaultPreview);

  /* ---------- Orbit, Camera & Project Detail World State ---------- */
  function goalAnglesForItem(it) {
    const p = it.tgtDir;
    const horiz = Math.hypot(p.x, p.z) || 1e-6;
    return {
      y: -Math.atan2(p.x, p.z),
      x: clamp(Math.atan2(p.y, horiz), -0.82, 0.72),
    };
  }

  const heroAngles = goalAnglesForItem(defaultPreview);
  const S = {
    rotX: heroAngles.x,
    rotY: heroAngles.y,
    velX: 0,
    velY: 0,
    goal: null,
    drag: null,
    moved: 0,
    hover: null,
    detailHover: null,
    detailDown: null,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    camDist: 7.85,
    targetCamDist: 7.85,
    minCamDist: 5.0,
    maxCamDist: 12.8,
    pinchStartDist: null,
    pinchStartCam: 7.85,
    detailTarget: 0,
    detailBlend: 0,
    detailScroll: 0,
    detailSwap: 1,
  };

  /* ---------- Loupe Lightbox (Full-Scale Photography Inspection) ---------- */
  function preloadMedia(m) {
    if (!m) return;
    const im = new Image();
    im.src = m.hd || m.src;
  }

  function renderLoupeFrame(idx) {
    if (!currentProject || !loupe) return;
    const media = currentProject.media;
    loupeIdx = ((idx % media.length) + media.length) % media.length;
    const m = media[loupeIdx];

    const nextMedia = media[(loupeIdx + 1) % media.length];
    const prevMedia = media[(loupeIdx - 1 + media.length) % media.length];
    preloadMedia(nextMedia);
    preloadMedia(prevMedia);

    if (loupeCounter) {
      loupeCounter.textContent = `${String(loupeIdx + 1).padStart(2, '0')} / ${String(media.length).padStart(2, '0')}`;
    }
    if (loupeImg) {
      loupeImg.onerror = () => {
        loupeImg.onerror = null;
        loupeImg.src = m.src;
      };
      loupeImg.src = m.hd || m.src;
      loupeImg.alt = `${currentProject.title} — ${m.caption || ''}`;
    }
    if (loupeCaption) loupeCaption.textContent = m.caption || currentProject.title;
    if (loupePrev) loupePrev.disabled = media.length < 2;
    if (loupeNext) loupeNext.disabled = media.length < 2;
  }

  function openLoupe(idx = currentHeroMediaIdx) {
    if (!loupe || !currentProject) return;
    renderLoupeFrame(idx);
    projectSpace.style.overflowY = 'hidden';
    body.classList.add('dialog-open');
    if (typeof loupe.showModal === 'function') loupe.showModal();
    else loupe.setAttribute('open', '');
    loupeClose?.focus();
  }

  function closeLoupe() {
    if (!loupe) return;
    if (typeof loupe.close === 'function' && loupe.open) loupe.close();
    else loupe.removeAttribute('open');
    projectSpace.style.overflowY = '';
    body.classList.remove('dialog-open');
  }

  loupeClose?.addEventListener('click', closeLoupe);
  loupePrev?.addEventListener('click', () => renderLoupeFrame(loupeIdx - 1));
  loupeNext?.addEventListener('click', () => renderLoupeFrame(loupeIdx + 1));
  loupe?.addEventListener('click', (e) => {
    if (e.target === loupe) closeLoupe();
  });
  loupe?.addEventListener('close', () => {
    projectSpace.style.overflowY = '';
    body.classList.remove('dialog-open');
  });
  loupe?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      renderLoupeFrame(loupeIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      renderLoupeFrame(loupeIdx + 1);
    }
  });

  /* ---------- Project Detail Render Helpers (§11.1–11.7) ---------- */
  let syncDetailStageMedia = null;

  function renderProjectVideo(it) {
    if (!pVideoSlot) return;
    pVideoSlot.textContent = '';
    const resolved = resolveDetailVideo(it.videoUrl);
    if (!resolved) {
      pVideoSlot.hidden = true;
      return;
    }

    pVideoSlot.hidden = false;
    const isVertical = it.slug === 'santiago-vertical';
    const card = doc.createElement('div');
    card.className = `video-cinema ${isVertical ? 'video-cinema--vertical' : ''}`;

    const stageWrap = doc.createElement('div');
    stageWrap.className = 'video-cinema__stage';

    if (resolved.kind === 'video') {
      const vid = doc.createElement('video');
      vid.controls = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      vid.poster = it.hd || it.image;
      const srcEl = doc.createElement('source');
      srcEl.src = resolved.src;
      vid.appendChild(srcEl);

      const showVideoFallback = () => {
        stageWrap.textContent = '';
        const poster = doc.createElement('img');
        poster.src = it.hd || it.image;
        poster.alt = it.title;
        poster.decoding = 'async';
        const badge = doc.createElement('span');
        badge.className = 'video-play-badge';
        badge.textContent = 'VIDEO NO DISPONIBLE';
        stageWrap.append(poster, badge);
      };
      vid.addEventListener('error', showVideoFallback, { once: true });
      srcEl.addEventListener('error', showVideoFallback, { once: true });

      stageWrap.appendChild(vid);

      if ('IntersectionObserver' in window) {
        const videoObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting && !vid.paused) {
                vid.pause();
              }
            });
          },
          { root: projectSpace, threshold: 0.15 }
        );
        videoObserver.observe(vid);
      }
    } else {
      const trigger = doc.createElement('button');
      trigger.type = 'button';
      trigger.className = 'video-poster-trigger';
      trigger.setAttribute('aria-label', `Reproducir pieza audiovisual: ${it.title}`);

      const poster = doc.createElement('img');
      poster.src = it.hd || it.image;
      poster.alt = it.title;
      poster.decoding = 'async';

      const badge = doc.createElement('span');
      badge.className = 'video-play-badge';
      badge.textContent = `▶ REPRODUCIR OBRA · ${resolved.platform}`;

      trigger.append(poster, badge);
      trigger.addEventListener('click', () => {
        const frame = doc.createElement('iframe');
        frame.src = `${resolved.src}${resolved.src.includes('?') ? '&' : '?'}autoplay=1`;
        frame.title = it.title;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
        frame.allowFullscreen = true;
        stageWrap.textContent = '';
        stageWrap.appendChild(frame);
      });
      stageWrap.appendChild(trigger);
    }

    const bar = doc.createElement('div');
    bar.className = 'video-cinema__bar';
    const metaLabel = doc.createElement('span');
    metaLabel.textContent = `${resolved.platform} · ${it.camera || 'AUDIOVISUAL'}`;
    const extLink = doc.createElement('a');
    extLink.href = it.videoUrl;
    extLink.target = '_blank';
    extLink.rel = 'noopener noreferrer';
    extLink.textContent = 'VER FUENTE ORIGINAL ↗';
    bar.append(metaLabel, extLink);

    card.append(stageWrap, bar);
    pVideoSlot.appendChild(card);
  }

  let projectGalleryComponent = null;

  function renderProjectGallery(it) {
    if (projectGalleryComponent) {
      projectGalleryComponent.render(it, {
        allItems: items,
        heroIdx: currentHeroMediaIdx,
      });
    }
  }

  function renderFrameRail(it) {
    if (!pFrameRail) return;
    pFrameRail.textContent = '';
    it.media.forEach((m, idx) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `frame-thumb ${idx === currentHeroMediaIdx ? 'is-active' : ''}`;
      btn.setAttribute('aria-label', `Ver lámina ${idx + 1}: ${m.caption || it.title}`);
      const im = doc.createElement('img');
      im.src = m.src;
      im.alt = '';
      im.decoding = 'async';
      btn.appendChild(im);
      btn.addEventListener('click', () => selectProjectHeroMedia(idx));
      pFrameRail.appendChild(btn);
    });
  }

  function selectProjectHeroMedia(idx) {
    if (!currentProject) return;
    const media = currentProject.media;
    const targetIdx = ((idx % media.length) + media.length) % media.length;
    currentHeroMediaIdx = targetIdx;
    const activeMedia = media[targetIdx];

    const nextMedia = media[(targetIdx + 1) % media.length];
    const prevMedia = media[(targetIdx - 1 + media.length) % media.length];
    preloadMedia(nextMedia);
    preloadMedia(prevMedia);

    if (pHeroCaption) pHeroCaption.textContent = activeMedia?.caption || currentProject.title;
    if (pFallbackImg) {
      pFallbackImg.src = activeMedia?.hd || activeMedia?.src || currentProject.image;
      pFallbackImg.alt = `${currentProject.title} — ${activeMedia?.caption || ''}`;
    }

    $$('.frame-thumb', pFrameRail).forEach((btn, i) => {
      btn.classList.toggle('is-active', i === targetIdx);
    });
    projectGalleryComponent?.setActiveHeroIndex(targetIdx);

    if (syncDetailStageMedia) {
      syncDetailStageMedia(currentProject, targetIdx);
    }
  }

  function renderProjectDetails(it) {
    projectSpace.dataset.projectKey = it.slug || String(it.i);
    const piecePos = String(it.i + 1).padStart(2, '0');
    const totalStr = String(items.length).padStart(2, '0');
    const counterLabel = `PIEZA ${piecePos} / ${totalStr}`;

    if (pTopCount) pTopCount.textContent = counterLabel;
    if (pCounter) pCounter.textContent = counterLabel;
    if (pCollection) pCollection.textContent = it.collection.toUpperCase();
    setMaskedTitleLines(pTitle, it.title, '—');
    if (pDiscipline) pDiscipline.textContent = it.discipline;
    if (pWhereWhen) pWhereWhen.textContent = `${it.location.toUpperCase()} · ${it.year}`;
    if (pLead) pLead.textContent = it.desc;

    if (fProject) fProject.textContent = it.title;
    if (fClient) fClient.textContent = it.client;
    if (fYear) fYear.textContent = it.year;
    if (fDiscipline) fDiscipline.textContent = it.discipline;
    if (fDirection) fDirection.textContent = it.creativeDirection;
    if (fProduction) fProduction.textContent = it.production;
    if (fLocation) fLocation.textContent = it.location;
    if (pExecution) pExecution.textContent = it.execution;
    if (pCamera) pCamera.textContent = it.camera ? `EQUIPAMIENTO / FORMATO · ${it.camera}` : '';

    const prevItem = items[(it.i - 1 + items.length) % items.length];
    const nextItem = items[(it.i + 1) % items.length];
    if (pPrevNum) pPrevNum.textContent = `PIEZA ${String(prevItem.i + 1).padStart(2, '0')} / ${totalStr}`;
    if (pPrevTitle) pPrevTitle.textContent = prevItem.title;
    if (pPrevImg) {
      pPrevImg.src = prevItem.image;
      pPrevImg.alt = prevItem.title;
    }
    if (pNextNum) pNextNum.textContent = `PIEZA ${String(nextItem.i + 1).padStart(2, '0')} / ${totalStr}`;
    if (pNextTitle) pNextTitle.textContent = nextItem.title;
    if (pNextImg) {
      pNextImg.src = nextItem.image;
      pNextImg.alt = nextItem.title;
    }

    currentHeroMediaIdx = 0;
    renderFrameRail(it);
    renderProjectVideo(it);
    renderProjectGallery(it);
    selectProjectHeroMedia(0);
  }

  function openProjectUniverse(rawIt, { pushHistory = true } = {}) {
    const it = rawIt?.isSecondary ? rawIt.parentItem : rawIt;
    const target = it || activeDisplay || defaultPreview;
    if (!target) return;

    window.clearTimeout(closeTimer);
    currentProject = target;
    focusedItem = target;
    flyToItem(target);
    updateHud(target);

    S.detailTarget = 1;
    S.detailScroll = 0;
    S.detailHover = null;
    if (pFallbackHero) pFallbackHero.hidden = !body.classList.contains('no-webgl');

    renderProjectDetails(target);

    projectSpace.hidden = false;
    projectSpace.scrollTo({ top: 0, behavior: 'auto' });
    projectGalleryComponent?.setOpen(true);
    requestAnimationFrame(() => {
      body.classList.add('in-project');
      if (!reduceMotion && typeof gsap !== 'undefined') {
        gsap.fromTo(
          projectSpace,
          { opacity: 0, y: 32, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: 'power3.out', overwrite: 'auto' }
        );
      }
    });

    const targetUrl = `${window.location.pathname}${window.location.search}#${target.slug}`;
    if (pushHistory && window.location.hash !== `#${target.slug}`) {
      try {
        history.pushState({ slug: target.slug }, '', targetUrl);
      } catch (_) {
        /* ignore */
      }
    }
    pBackTop?.focus({ preventScroll: true });
  }

  let touchStartX = 0;
  let touchStartY = 0;
  projectSpace.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      touchStartX = e.clientX;
      touchStartY = e.clientY;
    }
  });
  projectSpace.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch' && currentProject) {
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) {
          if (currentProject.media.length > 1) {
            selectProjectHeroMedia(currentHeroMediaIdx + 1);
          } else {
            stepProjectChapter(1);
          }
        } else {
          if (currentProject.media.length > 1) {
            selectProjectHeroMedia(currentHeroMediaIdx - 1);
          } else {
            stepProjectChapter(-1);
          }
        }
      }
    }
  });

  function exitProjectUniverse({ pushHistory = true } = {}) {
    if (!currentProject && !body.classList.contains('in-project')) return;
    closeLoupe();
    if (pVideoSlot) {
      pVideoSlot.querySelectorAll('video').forEach((v) => v.pause());
      pVideoSlot.querySelectorAll('iframe').forEach((f) => {
        f.src = 'about:blank';
      });
      pVideoSlot.textContent = '';
      pVideoSlot.hidden = true;
    }
    delete projectSpace.dataset.projectKey;
    if (pTitle) pTitle.textContent = '';
    if (pLead) pLead.textContent = '';
    if (pExecution) pExecution.textContent = '';
    if (pFrameRail) pFrameRail.textContent = '';
    currentProject = null;
    S.detailTarget = 0;
    S.detailHover = null;
    projectGalleryComponent?.setOpen(false);
    projectSpace.classList.remove('is-hover');
    stage.classList.remove('is-hover');
    body.classList.remove('in-project');

    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!currentProject) projectSpace.hidden = true;
    }, reduceMotion ? 10 : 480);

    if (pushHistory && window.location.hash) {
      try {
        history.pushState(null, '', window.location.pathname + window.location.search);
      } catch (_) {
        /* ignore */
      }
    }
    focusedItem = null;
    S.goal = null;
    updateHud(activeDisplay);
    stage.focus({ preventScroll: true });
  }

  function stepProjectChapter(dir) {
    if (!currentProject) return;
    const nextIdx = (currentProject.i + dir + items.length) % items.length;
    openProjectUniverse(items[nextIdx], { pushHistory: true });
  }

  pBackTop?.addEventListener('click', () => exitProjectUniverse({ pushHistory: true }));
  pBackBottom?.addEventListener('click', () => exitProjectUniverse({ pushHistory: true }));
  pStepPrev?.addEventListener('click', () => stepProjectChapter(-1));
  pStepNext?.addEventListener('click', () => stepProjectChapter(1));
  pChapterPrev?.addEventListener('click', () => stepProjectChapter(-1));
  pChapterNext?.addEventListener('click', () => stepProjectChapter(1));
  pInspectHero?.addEventListener('click', () => openLoupe(currentHeroMediaIdx));

  projectSpace.addEventListener(
    'scroll',
    () => {
      const maxScroll = Math.max(1, projectSpace.scrollHeight - projectSpace.clientHeight);
      S.detailScroll = clamp(projectSpace.scrollTop / maxScroll, 0, 1);
    },
    { passive: true }
  );

  hudExplore?.addEventListener('click', () => openProjectUniverse(focusedItem || activeDisplay));
  hudBottomExplore?.addEventListener('click', () => openProjectUniverse(focusedItem || activeDisplay));
  hudRelease?.addEventListener('click', () => releaseFocus());
  items.forEach((it) => it.el.addEventListener('click', () => openProjectUniverse(it)));

  function angleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function flyToItem(it) {
    S.goal = goalAnglesForItem(it);
    S.velX = 0;
    S.velY = 0;
  }

  function focusPiece(rawItem, { enterOnSecondClick = true } = {}) {
    if (!rawItem) return;
    const it = rawItem.isSecondary ? rawItem.parentItem : rawItem;
    if (!it) return;
    if (enterOnSecondClick && focusedItem === it) {
      openProjectUniverse(it);
      return;
    }
    focusedItem = it;
    flyToItem(it);
    updateHud(it);
  }

  function releaseFocus() {
    if (!focusedItem) return;
    focusedItem = null;
    S.goal = null;
    updateHud(activeDisplay);
  }

  resetViewBtn?.addEventListener('click', () => {
    if (currentProject) exitProjectUniverse({ pushHistory: true });
    focusedItem = null;
    applyFilter('all');
    S.targetCamDist = 7.85;
    S.goal = goalAnglesForItem(defaultPreview);
    updateHud(defaultPreview);
  });

  /* ---------- Discipline Filtering ---------- */
  const filterBtns = $$('[data-filter]');
  function applyFilter(filterKey) {
    activeFilter = filterKey || 'all';
    filterBtns.forEach((b) => {
      const on = b.dataset.filter === activeFilter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    items.forEach((it) => {
      it.visible = activeFilter === 'all' || it.category === activeFilter;
    });
    shards.forEach((sh) => {
      sh.visible = activeFilter === 'all' || sh.parentItem.visible;
    });
    layoutSphere(false);

    if (focusedItem && !focusedItem.visible) {
      focusedItem = null;
    }
    const nextTarget =
      (focusedItem && focusedItem.visible && focusedItem) ||
      (activeDisplay && activeDisplay.visible && activeDisplay) ||
      items.find((it) => it.visible) ||
      defaultPreview;
    updateHud(nextTarget);
    if (nextTarget) flyToItem(nextTarget);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
  });

  /* ---------- WebGL Initialization & Software-Renderer Detection ---------- */
  const isSoftwareGl = (() => {
    try {
      const probe = doc.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch (_) {
      return false;
    }
  })();

  projectGalleryComponent = createProjectGalleryComponent({
    sectionEl: pGallerySection,
    galleryEl: pGallery,
    canvasEl: galleryGlCanvas,
    countEl: pGalleryCount,
    archiveBrowserEl: pArchiveBrowser,
    scrollContainer: projectSpace,
    isSoftwareGl,
    reduceMotion,
    onSelectHeroMedia: (idx) => selectProjectHeroMedia(idx),
    onOpenLoupe: (idx) => openLoupe(idx),
    onSelectArchiveItem: (entry) => openProjectUniverse(entry, { pushHistory: true }),
  });

  let renderer = null;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!renderer.getContext()) throw new Error('WebGL unavailable');
  } catch (_) {
    renderer = null;
  }

  if (!renderer) {
    resolveFirstFrameReady();
    resolveHeroTexReady();
    body.classList.add('no-webgl');
    items.forEach((it) => {
      const im = doc.createElement('img');
      im.src = it.image;
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      it.el.prepend(im);
    });
    const hashSlug = decodeURIComponent((window.location.hash || '').replace('#', ''));
    const hashItem = items.find((it) => it.slug === hashSlug);
    if (hashItem) {
      updateHud(hashItem);
      window.setTimeout(() => openProjectUniverse(hashItem, { pushHistory: false }), 120);
    }
    window.addEventListener('popstate', () => {
      const slug = decodeURIComponent((window.location.hash || '').replace('#', ''));
      const found = items.find((it) => it.slug === slug);
      if (found) openProjectUniverse(found, { pushHistory: false });
      else exitProjectUniverse({ pushHistory: false });
    });
    return;
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setClearColor(PALETTE.skyHorizon, 1);

  const vecColor = (hex) =>
    new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

  const COLORS = {
    skyZenith: vecColor(PALETTE.skyZenith),
    skyMid: vecColor(PALETTE.skyMid),
    skyHorizon: vecColor(PALETTE.skyHorizon),
    sunColor: vecColor(PALETTE.sunColor),
    cloudLit: vecColor(PALETTE.cloudLit),
    cloudShadow: vecColor(PALETTE.cloudShadow),
    oceanDeep: vecColor(PALETTE.oceanDeep),
    oceanMid: vecColor(PALETTE.oceanMid),
    oceanScatter: vecColor(PALETTE.oceanScatter),
    foam: vecColor(PALETTE.foam),
  };

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 320);
  const sunDir = new Vector3(0.48, 0.24, -0.84).normalize();

  /* ---- Procedural Studio Environment Reflection (for Chrome Armillary Rings) ---- */
  const pmremGenerator = new PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const hemiLight = new HemisphereLight(0xb9d6ec, 0x0a1c2e, 1.35);
  const keyLight = new DirectionalLight(0xfff1dc, 2.2);
  keyLight.position.set(12, 8, -16);
  const fillLight = new DirectionalLight(0xa3c6e2, 0.85);
  fillLight.position.set(-10, 5, 14);
  scene.add(hemiLight, keyLight, fillLight);

  /* ---- 1. Sky Dome + Layered Volumetric Multi-Layer Clouds ---- */
  const skyProfile = getSkyPerformanceProfile(isSoftwareGl);
  const skyGeo = new SphereGeometry(180, 36, 22);
  const skyUniforms = {
    uTime: { value: 0 },
    uSteps: { value: skyProfile.steps },
    uOctaves: { value: skyProfile.octaves },
    uSunDir: { value: sunDir },
    uSkyZenith: { value: COLORS.skyZenith },
    uSkyMid: { value: COLORS.skyMid },
    uSkyHorizon: { value: COLORS.skyHorizon },
    uCloudLit: { value: COLORS.cloudLit },
    uCloudShadow: { value: COLORS.cloudShadow },
    uSunColor: { value: COLORS.sunColor },
  };
  const skyMat = new ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: BackSide,
    depthWrite: false,
  });
  const skyMesh = new Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -20;
  scene.add(skyMesh);

  /* ---- 2. Deep Dark Choppy Coastal Ocean (Perspective-Dense Grid + GPU Displacement Map) ---- */
  const oceanProfile = getOceanPerformanceProfile(isSoftwareGl);
  const oceanQuality = oceanProfile.quality;
  const oceanSegs = oceanProfile.oceanSegs;
  const oceanDispTex = createOceanDisplacementTexture({ size: oceanProfile.texSize });
  const oceanGeo = new PlaneGeometry(260, 260, oceanSegs, oceanSegs);
  oceanGeo.rotateX(-Math.PI / 2);
  const oPos = oceanGeo.attributes.position;
  for (let vi = 0; vi < oPos.count; vi++) {
    const ox = oPos.getX(vi);
    const oz = oPos.getZ(vi);
    const r = Math.hypot(ox, oz);
    if (r > 0.0001) {
      const nr = r / 130.0;
      const warpedR = Math.pow(nr, 1.62) * 148.0;
      const factor = warpedR / r;
      oPos.setX(vi, ox * factor);
      oPos.setZ(vi, oz * factor);
    }
  }
  oPos.needsUpdate = true;
  const oceanUniforms = {
    uTime: { value: 0 },
    uDispMap: { value: oceanDispTex },
    uQuality: { value: oceanQuality },
    uSunDir: { value: sunDir },
    uOceanDeep: { value: COLORS.oceanDeep },
    uOceanMid: { value: COLORS.oceanMid },
    uOceanScatter: { value: COLORS.oceanScatter },
    uSkyZenith: { value: COLORS.skyZenith },
    uSkyHorizon: { value: COLORS.skyHorizon },
    uSunColor: { value: COLORS.sunColor },
    uFoam: { value: COLORS.foam },
    uArchiveGlow: { value: 0.6 },
  };
  const oceanMat = new ShaderMaterial({
    uniforms: oceanUniforms,
    vertexShader: oceanVert,
    fragmentShader: oceanFrag,
  });
  const oceanMesh = new Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -2.85;
  oceanMesh.renderOrder = -10;
  scene.add(oceanMesh);

  /* ---- 3. Floating Spherical Archive Sculpture + Chrome Orbital Rings ---- */
  const archiveCenterY = 0.68;
  const sphereBaseRadius = 2.18;
  const archiveGroup = new Group();
  archiveGroup.position.set(0, archiveCenterY, 0);
  scene.add(archiveGroup);

  const ringGeos = [];
  const ringMats = [];
  function createChromeRing(radius, tubeRadius, tiltX, tiltY, tiltZ, roughness = 0.16, opacity = 1.0) {
    const geo = new TorusGeometry(radius, tubeRadius * 2.0, isSoftwareGl ? 8 : 12, isSoftwareGl ? 84 : 140);
    const mat = new MeshStandardMaterial({
      color: 0xeef3f8,
      metalness: 0.98,
      roughness: Math.max(0.04, roughness * 0.4),
      envMapIntensity: 2.2,
      transparent: opacity < 1.0,
      opacity,
    });
    const mesh = new Mesh(geo, mat);
    mesh.rotation.set(tiltX, tiltY, tiltZ);
    ringGeos.push(geo);
    ringMats.push(mat);
    return mesh;
  }

  const orbitRings = [
    { mesh: createChromeRing(2.86, 0.014, 1.18, 0.24, -0.32, 0.14, 0.95), speed: 0.042, baseOpacity: 0.95 },
    { mesh: createChromeRing(2.68, 0.011, 1.82, -0.35, 0.28, 0.18, 0.92), speed: -0.032, baseOpacity: 0.92 },
    { mesh: createChromeRing(2.44, 0.0075, 0.56, 0.12, 0.52, 0.22, 0.72), speed: 0.025, baseOpacity: 0.72 },
    { mesh: createChromeRing(2.54, 0.0065, -0.78, 0.4, -0.18, 0.24, 0.58), speed: -0.02, baseOpacity: 0.58 },
  ];
  orbitRings.forEach((r) => archiveGroup.add(r.mesh));

  // Gently curved archival plate geometry hugging spherical curvature
  const curvedPlane = new PlaneGeometry(1, 1, 8, 4);
  const posAttr = curvedPlane.attributes.position;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const vx = posAttr.getX(vi);
    posAttr.setZ(vi, -0.055 * (vx * vx));
  }
  curvedPlane.computeVertexNormals();

  // Subtle architectural curve for project detail floating photographs
  const detailPlaneGeo = new PlaneGeometry(1, 1, 10, 4);
  const dPosAttr = detailPlaneGeo.attributes.position;
  for (let vi = 0; vi < dPosAttr.count; vi++) {
    const vx = dPosAttr.getX(vi);
    dPosAttr.setZ(vi, -0.024 * (vx * vx));
  }
  detailPlaneGeo.computeVertexNormals();

  const loadedTextures = [];
  let loadedCount = 0;
  const panelMeshes = [];

  allFragments.forEach((it) => {
    const mat = new ShaderMaterial({
      uniforms: {
        uMap: { value: null },
        uTexScale: { value: new Vector2(1, 1) },
        uSubRect: { value: new Vector2(it.subRect[0], it.subRect[1]) },
        uLoaded: { value: 0 },
        uAlpha: { value: 1 },
        uHover: { value: 0 },
        uFocus: { value: 0 },
        uRecede: { value: 0 },
        uIsSecondary: { value: it.isSecondary ? 1.0 : 0.0 },
        uSunDir: { value: sunDir },
        uSkyHorizon: { value: COLORS.skyHorizon },
        uOceanMid: { value: COLORS.oceanMid },
      },
      vertexShader: panelVert,
      fragmentShader: panelFrag,
      transparent: true,
      side: DoubleSide,
      depthWrite: true,
    });
    const mesh = new Mesh(curvedPlane, mat);
    mesh.scale.set(it.width, it.height, 1);
    mesh.userData.item = it;
    archiveGroup.add(mesh);
    it.mesh = mesh;
    panelMeshes.push(mesh);
  });

  /* ---- 4. Project Detail Stage (3D Floating Hero Photo + Depth Photographs) ---- */
  const projectStageGroup = new Group();
  projectStageGroup.visible = false;
  scene.add(projectStageGroup);

  function createDetailSlot(slotIndex, isHero) {
    const mat = new ShaderMaterial({
      uniforms: {
        uMap: { value: null },
        uTexScale: { value: new Vector2(1, 1) },
        uSubRect: { value: new Vector2(1, 0) },
        uLoaded: { value: 1 },
        uAlpha: { value: 0 },
        uHover: { value: 0 },
        uFocus: { value: isHero ? 0.85 : 0.15 },
        uRecede: { value: isHero ? 0 : 0.18 },
        uIsSecondary: { value: isHero ? 0.0 : 1.0 },
        uSunDir: { value: sunDir },
        uSkyHorizon: { value: COLORS.skyHorizon },
        uOceanMid: { value: COLORS.oceanMid },
      },
      vertexShader: panelVert,
      fragmentShader: panelFrag,
      transparent: true,
      side: DoubleSide,
      depthWrite: true,
    });
    const mesh = new Mesh(detailPlaneGeo, mat);
    mesh.userData.detailSlot = slotIndex;
    mesh.userData.mediaIndex = slotIndex;
    mesh.userData.aspect = 1.33;
    mesh.userData.hover = 0;
    mesh.userData.hasMedia = false;
    projectStageGroup.add(mesh);
    return mesh;
  }

  const heroDetailMesh = createDetailSlot(0, true);
  const subDetailMeshes = [createDetailSlot(1, false), createDetailSlot(2, false), createDetailSlot(3, false)];
  const detailMeshes = [heroDetailMesh, ...subDetailMeshes];

  // Offsets placing Hero slightly right so left editorial typography breathes cleanly
  const subDetailAnchors = [
    { x: -1.75, y: 0.92, z: -1.55, rotY: 0.18, rotZ: 0.03, baseH: 1.48 },
    { x: 2.38, y: -0.35, z: -2.15, rotY: -0.22, rotZ: -0.025, baseH: 1.38 },
    { x: 1.85, y: 1.28, z: -2.85, rotY: -0.14, rotZ: 0.02, baseH: 1.25 },
  ];

  /* ---- Progressive Artwork Texture Loading ---- */
  const texLoader = new TextureLoader();
  const maxAniso = Math.min(isSoftwareGl ? 1 : 4, renderer.capabilities.getMaxAnisotropy());
  const texCache = new Map();

  function loadTexture(url) {
    if (!url) return Promise.resolve(null);
    if (texCache.has(url)) return texCache.get(url);
    const p = new Promise((resolve) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = SRGBColorSpace;
          tex.anisotropy = maxAniso;
          loadedTextures.push(tex);
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
    texCache.set(url, p);
    return p;
  }

  let mediaSyncToken = 0;
  syncDetailStageMedia = async (it, activeIdx) => {
    const token = ++mediaSyncToken;
    const media = it.media || [];
    if (!media.length) return;

    S.detailSwap = 0.25;
    const heroM = media[activeIdx] || media[0];
    const others = media
      .map((m, idx) => ({ m, idx }))
      .filter((entry) => entry.idx !== activeIdx);

    const slots = [
      { mesh: heroDetailMesh, entry: { m: heroM, idx: activeIdx }, isHero: true },
      ...subDetailMeshes.map((mesh, i) => ({
        mesh,
        entry: others[i] || null,
        isHero: false,
      })),
    ];

    await Promise.all(
      slots.map(async ({ mesh, entry, isHero }) => {
        if (!entry) {
          mesh.userData.hasMedia = false;
          mesh.userData.mediaIndex = -1;
          return;
        }
        mesh.userData.hasMedia = true;
        mesh.userData.mediaIndex = entry.idx;
        const url = isHero ? entry.m.hd || entry.m.src : entry.m.src || entry.m.hd;
        const fallbackUrl = entry.m.src || entry.m.hd;
        let tex = await loadTexture(url);
        if (!tex && url !== fallbackUrl) tex = await loadTexture(fallbackUrl);
        if (token !== mediaSyncToken) return;
        if (tex && tex.image) {
          const naturalAspect = clamp(tex.image.width / Math.max(1, tex.image.height), 0.55, 1.9);
          mesh.userData.aspect = naturalAspect;
          mesh.material.uniforms.uMap.value = tex;
          mesh.material.uniforms.uTexScale.value.set(1, 1);
          mesh.material.uniforms.uLoaded.value = 1;
        }
      })
    );
  };

  function updateLoaderProgress() {
    loadedCount += 1;
    const pct = Math.min(100, Math.round((loadedCount / items.length) * 100));
    if (loaderFill) loaderFill.style.width = `${pct}%`;
    if (loadedCount >= items.length && loaderLine) {
      window.setTimeout(() => loaderLine.classList.remove('is-active'), 420);
    }
  }

  function startProgressiveLoads() {
    if (loaderLine) loaderLine.classList.add('is-active');
    const prioritized = [
      defaultPreview,
      ...allFragments.filter((entry) => entry !== defaultPreview),
    ];
    const queue = prioritized.slice();
    const workers = isSoftwareGl ? 2 : 4;
    const runWorker = async () => {
      while (queue.length) {
        const it = queue.shift();
        if (!it) break;
        const tex = await loadTexture(it.image);
        if (!it.isSecondary) updateLoaderProgress();
        if (!tex || !tex.image) {
          if (it === defaultPreview) resolveHeroTexReady();
          continue;
        }
        const u = it.mesh.material.uniforms;
        const imgAspect = tex.image.width / Math.max(1, tex.image.height);
        const cardAspect = it.width / it.height;
        u.uTexScale.value.set(
          imgAspect > cardAspect ? cardAspect / imgAspect : 1,
          imgAspect > cardAspect ? 1 : imgAspect / cardAspect
        );
        u.uMap.value = tex;
        it.loaded = true;
        it.loadedAt = performance.now();
        if (it === defaultPreview) resolveHeroTexReady();
      }
    };
    for (let w = 0; w < workers; w++) runWorker();
  }
  startProgressiveLoads();

  /* ---------- Responsive Sizing & Adaptive DPR ---------- */
  let W = 1;
  let H = 1;
  let dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  let initializedCam = false;
  const allowParallax = () => finePointer && !reduceMotion && window.innerWidth >= 768;

  function applySize() {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(dpr, 1.5));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;

    const portraitFactor = camera.aspect < 0.85 ? 1.24 : 1.0;
    S.minCamDist = 5.0 * portraitFactor;
    S.maxCamDist = 12.8 * portraitFactor;
    if (!initializedCam) {
      initializedCam = true;
      S.targetCamDist = 7.85 * portraitFactor;
      S.camDist = S.targetCamDist;
    } else {
      S.targetCamDist = clamp(S.targetCamDist, S.minCamDist, S.maxCamDist);
    }

    camera.updateProjectionMatrix();
  }
  applySize();
  const resizeObserver = new ResizeObserver(applySize);
  resizeObserver.observe(stage);

  /* ---------- Raycasting, Drag, Scroll Zoom & Keyboard ---------- */
  const raycaster = new Raycaster();
  const pointerNdc = new Vector2();
  let lastHoverCheck = 0;

  function pickPanel(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    pointerNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(panelMeshes, false);
    for (const h of hits) {
      const it = h.object.userData.item;
      if (it && it.visible && it.alpha > 0.35) {
        return it;
      }
    }
    return null;
  }

  function pickDetailPlane(clientX, clientY) {
    if (!projectStageGroup.visible) return null;
    const r = canvas.getBoundingClientRect();
    pointerNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const activeMeshes = detailMeshes.filter((m) => m.visible && m.userData.hasMedia);
    const hits = raycaster.intersectObjects(activeMeshes, false);
    return hits.length ? hits[0].object : null;
  }

  function isOpenDetailCanvasTarget(target) {
    if (!(target instanceof Element)) return target === canvas;
    if (target.closest('button, a, dialog, .project-topbar, .project-facts, .project-gallery-wrap, .project-chapters, .project-closing, .project-intro__controls')) {
      return false;
    }
    return target === canvas || target === projectSpace || !!target.closest('.project-intro');
  }

  function setHover(it) {
    if (S.hover === it) return;
    S.hover = it;
    stage.classList.toggle('is-hover', !!it);
  }

  function setDetailHover(mesh) {
    if (S.detailHover === mesh) return;
    S.detailHover = mesh;
    projectSpace.classList.toggle('is-hover', !!mesh);
  }

  const activePointers = new Map();

  const onPointerDown = (e) => {
    if (loupe?.open) return;
    if (currentProject) {
      if (isOpenDetailCanvasTarget(e.target)) {
        S.detailDown = { x: e.clientX, y: e.clientY };
      } else {
        S.detailDown = null;
      }
      return;
    }

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      S.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      S.pinchStartCam = S.targetCamDist;
      S.drag = null;
      return;
    }

    if (e.target !== canvas && e.target !== stage) return;
    S.drag = { x: e.clientX, y: e.clientY };
    S.moved = 0;
    S.goal = null;
    S.velX = 0;
    S.velY = 0;
    stage.classList.add('is-dragging');
  };

  const onPointerMove = (e) => {
    if (loupe?.open) return;

    if (allowParallax()) {
      const factorX = currentProject ? 0.65 : 0.55;
      const factorY = currentProject ? 0.42 : 0.36;
      S.targetParallaxX = (e.clientX / Math.max(1, W) - 0.5) * factorX;
      S.targetParallaxY = (e.clientY / Math.max(1, H) - 0.5) * factorY;
    } else {
      S.targetParallaxX = 0;
      S.targetParallaxY = 0;
    }

    if (currentProject) {
      if (finePointer) {
        const now = performance.now();
        if (now - lastHoverCheck >= 32) {
          lastHoverCheck = now;
          const overOpenArea = isOpenDetailCanvasTarget(e.target);
          setDetailHover(overOpenArea ? pickDetailPlane(e.clientX, e.clientY) : null);
        }
      }
      return;
    }

    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2 && S.pinchStartDist) {
      const pts = Array.from(activePointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = S.pinchStartDist / Math.max(20, d);
      S.targetCamDist = clamp(S.pinchStartCam * ratio, S.minCamDist, S.maxCamDist);
      return;
    }

    if (S.drag) {
      const dx = e.clientX - S.drag.x;
      const dy = e.clientY - S.drag.y;
      S.drag.x = e.clientX;
      S.drag.y = e.clientY;
      S.moved += Math.abs(dx) + Math.abs(dy);
      const sens = 0.0052;
      S.rotY += dx * sens;
      S.rotX = clamp(S.rotX + dy * sens, -0.82, 0.72);
      S.velY = dx * sens * 0.85;
      S.velX = dy * sens * 0.85;
      if (S.moved > 6) setHover(null);
    } else if (finePointer && e.target === canvas) {
      const now = performance.now();
      if (now - lastHoverCheck >= 32) {
        lastHoverCheck = now;
        setHover(pickPanel(e.clientX, e.clientY));
      }
    }
  };

  const onPointerEnd = (e) => {
    if (currentProject) {
      if (S.detailDown && e.type === 'pointerup' && isOpenDetailCanvasTarget(e.target)) {
        const distMoved = Math.hypot(e.clientX - S.detailDown.x, e.clientY - S.detailDown.y);
        if (distMoved <= 8) {
          const pickedDetail = pickDetailPlane(e.clientX, e.clientY);
          if (pickedDetail && pickedDetail.userData.hasMedia) {
            if (pickedDetail === heroDetailMesh) {
              openLoupe(currentHeroMediaIdx);
            } else if (pickedDetail.userData.mediaIndex >= 0) {
              selectProjectHeroMedia(pickedDetail.userData.mediaIndex);
            }
          }
        }
      }
      S.detailDown = null;
      return;
    }

    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) S.pinchStartDist = null;
    if (!S.drag) return;

    const wasClick = S.moved <= 6;
    S.drag = null;
    stage.classList.remove('is-dragging');

    if (wasClick && e.type === 'pointerup' && e.target === canvas) {
      const picked = pickPanel(e.clientX, e.clientY);
      if (picked) {
        focusPiece(picked, { enterOnSecondClick: true });
      } else if (focusedItem) {
        releaseFocus();
      }
    }
  };

  const onWheel = (e) => {
    if (currentProject || loupe?.open) return;
    if (e.target instanceof Element && e.target.closest('.project-space, dialog, .editorial-ui a, .editorial-ui button')) {
      return;
    }
    e.preventDefault();
    S.targetCamDist = clamp(S.targetCamDist + e.deltaY * 0.0046, S.minCamDist, S.maxCamDist);
  };

  const onKeyDown = (e) => {
    if (loupe?.open) return;
    if (currentProject) {
      if (e.key === 'Escape') {
        e.preventDefault();
        exitProjectUniverse({ pushHistory: true });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepProjectChapter(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepProjectChapter(-1);
      }
      return;
    }

    if (e.key === 'Escape' && focusedItem) {
      releaseFocus();
    } else if (e.key === 'ArrowRight') {
      const list = visibleItems();
      const idx = list.indexOf(activeDisplay);
      focusPiece(list[(idx + 1 + list.length) % list.length], { enterOnSecondClick: false });
    } else if (e.key === 'ArrowLeft') {
      const list = visibleItems();
      const idx = list.indexOf(activeDisplay);
      focusPiece(list[(idx - 1 + list.length) % list.length], { enterOnSecondClick: false });
    }
  };

  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  stage.addEventListener('pointerleave', () => {
    if (!S.drag) setHover(null);
  });
  stage.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);

  items.forEach((it) => {
    it.el?.addEventListener('focus', () => {
      if (it.el.matches(':focus-visible') && !currentProject) {
        focusPiece(it, { enterOnSecondClick: false });
      }
    });
  });

  const onContextLost = (e) => {
    e.preventDefault();
    running = false;
    stopLoop();
  };
  const onContextRestored = () => {
    running = true;
    ensureLoopRunning();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  /* ---------- Pre-allocated Loop Math Temporaries (Zero GC in Tick) ---------- */
  const _unitZ = new Vector3(0, 0, 1);
  const _vOrbital = new Vector3();
  const _vNormal = new Vector3();
  const _vTargetPos = new Vector3();
  const _vCamDir = new Vector3();
  const _vLookPos = new Vector3();
  const _vArchLook = new Vector3();
  const _vDetailLook = new Vector3();
  const _vArchCam = new Vector3();
  const _vDetailCam = new Vector3();
  const _qTangent = new Quaternion();
  const _qTilt = new Quaternion();
  const _qFaceCam = new Quaternion();
  const _qInvGroup = new Quaternion();
  const _euler = new Euler();

  let lastMs = 0;
  let perfAcc = 0;
  let perfFrames = 0;
  let inViewport = true;
  let running = true;
  let rafId = 0;
  let afterDrawTimer = 0;

  const isLoopActive = () => running && inViewport && !doc.hidden;

  function stopLoop() {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(afterDrawTimer);
    rafId = 0;
    afterDrawTimer = 0;
    lastMs = 0;
  }

  function ensureLoopRunning() {
    if (!isLoopActive() || rafId || afterDrawTimer) return;
    lastMs = 0;
    scheduleNextFrame();
  }

  let canvasObserver = null;
  if (typeof IntersectionObserver === 'function') {
    canvasObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inViewport = entry.isIntersecting;
          if (inViewport) ensureLoopRunning();
          else stopLoop();
        });
      },
      { threshold: 0.01 }
    );
    canvasObserver.observe(canvas);
  }

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!isLoopActive()) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          afterDrawTimer = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          afterDrawTimer = window.setTimeout(cb, 80);
        }
      };
      afterDrawTimer = window.setTimeout(poll, 5);
    } else {
      afterDrawTimer = window.setTimeout(cb, 80);
    }
  }

  function scheduleNextFrame() {
    if (!isLoopActive()) return;
    if (isSoftwareGl) {
      afterDraw(() => {
        afterDrawTimer = 0;
        if (isLoopActive()) rafId = window.requestAnimationFrame(tick);
      });
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function tick(ms) {
    rafId = 0;
    if (!isLoopActive()) {
      lastMs = 0;
      return;
    }

    if (!lastMs) lastMs = ms;
    const rawDt = (ms - lastMs) / 1000;
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));
    lastMs = ms;

    perfAcc += dt;
    perfFrames++;
    if (!isSoftwareGl && perfFrames >= 90) {
      if (perfAcc / perfFrames > 0.028) {
        if (oceanUniforms.uQuality.value > 0.5) {
          oceanUniforms.uQuality.value = 0.0;
        } else if (dpr > 1) {
          dpr = Math.max(1, dpr - 0.25);
          applySize();
        }
      }
      perfAcc = 0;
      perfFrames = 0;
    }

    const tSec = reduceMotion ? 0 : ms * 0.001;
    const parallaxOn = allowParallax();
    const effScroll = parallaxOn ? S.detailScroll : 0;

    /* 1. Continuous Celestial Sky & Living Ocean */
    skyUniforms.uTime.value = tSec;
    oceanUniforms.uTime.value = tSec;
    S.detailBlend = MathUtils.damp(S.detailBlend, S.detailTarget, 4.6, dt);
    S.detailSwap = MathUtils.damp(S.detailSwap, 1.0, 7.2, dt);
    const db = S.detailBlend;
    oceanUniforms.uArchiveGlow.value = MathUtils.lerp(focusedItem ? 1.0 : 0.6, 0.28, db);

    /* 2. Blended Archive Camera <-> Project Exhibition Camera */
    if (!parallaxOn) {
      S.targetParallaxX = 0;
      S.targetParallaxY = 0;
      S.parallaxX = 0;
      S.parallaxY = 0;
    } else {
      S.parallaxX = MathUtils.damp(S.parallaxX, S.targetParallaxX, 4.5, dt);
      S.parallaxY = MathUtils.damp(S.parallaxY, S.targetParallaxY, 4.5, dt);
    }
    S.camDist = MathUtils.damp(S.camDist, S.targetCamDist, 6.2, dt);

    _vArchCam.set(
      S.parallaxX,
      0.38 - S.parallaxY * 0.65 + (S.camDist - 7.85) * 0.08,
      S.camDist
    );
    _vArchLook.set(S.parallaxX * 0.14, 0.34 + S.parallaxY * 0.12, 0);

    const scrollLift = effScroll * 1.45;
    _vDetailCam.set(
      S.parallaxX * 0.88 - 0.28,
      0.56 - S.parallaxY * 0.55 + scrollLift * 0.42,
      6.15 - effScroll * 0.65
    );
    _vDetailLook.set(
      S.parallaxX * 0.18 + 0.18,
      0.52 + S.parallaxY * 0.12 + scrollLift * 0.85,
      -0.8
    );

    camera.position.copy(_vArchCam).lerp(_vDetailCam, db);
    _vLookPos.copy(_vArchLook).lerp(_vDetailLook, db);
    camera.lookAt(_vLookPos);
    camera.updateMatrixWorld(true);

    /* 3. Archive Sphere Levitation & Chrome Orbital Rings */
    if (!reduceMotion) {
      archiveGroup.position.y = archiveCenterY + Math.sin(tSec * 0.55) * 0.11;
      for (const r of orbitRings) {
        r.mesh.rotation.z += r.speed * dt;
      }
    }
    archiveGroup.position.z = -5.6 * db;
    const sphereScale = Math.max(0.55, 1.0 - 0.42 * db);
    archiveGroup.scale.setScalar(sphereScale);
    archiveGroup.visible = db < 0.96;

    for (const r of orbitRings) {
      r.mesh.material.transparent = true;
      r.mesh.material.opacity = r.baseOpacity * (1.0 - db);
      r.mesh.visible = db < 0.94;
    }

    if (S.goal) {
      S.rotY += MathUtils.damp(0, angleDiff(S.goal.y, S.rotY), 5.2, dt);
      S.rotX = MathUtils.damp(S.rotX, S.goal.x, 5.2, dt);
      if (Math.abs(angleDiff(S.goal.y, S.rotY)) < 0.002 && Math.abs(S.goal.x - S.rotX) < 0.002) {
        S.goal = null;
      }
    } else if (!S.drag) {
      S.rotY += S.velY;
      S.rotX = clamp(S.rotX + S.velX, -0.82, 0.72);
      const decay = Math.exp(-3.8 * dt);
      S.velY *= decay;
      S.velX *= decay;
      if (!reduceMotion && !focusedItem && Math.abs(S.velY) < 0.0005 && !S.hover && db < 0.1) {
        S.rotY += 0.032 * dt;
      }
    }

    archiveGroup.rotation.set(S.rotX, S.rotY, 0);
    archiveGroup.updateMatrixWorld(true);
    _qInvGroup.copy(archiveGroup.quaternion).invert();

    _vCamDir.copy(camera.position).sub(archiveGroup.position).normalize();
    _vCamDir.applyQuaternion(_qInvGroup);
    _qFaceCam.copy(camera.quaternion).premultiply(_qInvGroup);

    /* 4. Update Floating Archive Fragments */
    const archiveFade = 1.0 - clamp(db * 1.25, 0, 1);
    for (const it of allFragments) {
      it.sphereDir.lerp(it.tgtDir, 1 - Math.exp(-5.0 * dt)).normalize();

      const isFocused = focusedItem === it && db < 0.4;
      const hasFocus = focusedItem !== null && db < 0.4;
      const isHovered = (S.hover === it || (S.hover && S.hover.parentItem === it)) && db < 0.2;

      it.alpha = MathUtils.damp(it.alpha, it.visible ? 1 : 0, 6.0, dt);
      it.hover = MathUtils.damp(it.hover, isHovered ? 1 : 0, 10.0, dt);
      it.focus = MathUtils.damp(it.focus, isFocused ? 1 : 0, 5.6, dt);
      it.recede = MathUtils.damp(it.recede, hasFocus && !isFocused ? 1 : 0, 5.6, dt);

      const driftAngle = tSec * it.orbitSpeed + it.orbitPhase;
      const ox = Math.cos(driftAngle) * 0.075 * (1 - it.focus);
      const oy = Math.sin(driftAngle * 0.85) * 0.095 * (1 - it.focus);
      const oz = Math.sin(driftAngle) * 0.07 * (1 - it.focus);

      const radius = sphereBaseRadius + it.radialOffset * (1 - it.focus) + it.recede * 0.45;
      _vOrbital.copy(it.sphereDir).multiplyScalar(radius);
      _vOrbital.x += ox;
      _vOrbital.y += oy;
      _vOrbital.z += oz;

      _vTargetPos.copy(_vCamDir).multiplyScalar(sphereBaseRadius + 1.48);
      it.mesh.position.copy(_vOrbital).lerp(_vTargetPos, it.focus);

      _vNormal.copy(it.sphereDir).normalize();
      _qTangent.setFromUnitVectors(_unitZ, _vNormal);
      _euler.set(it.tiltX * (1 - it.focus), 0, it.tiltZ * (1 - it.focus));
      _qTilt.setFromEuler(_euler);
      it.mesh.quaternion.copy(_qTangent).multiply(_qTilt).slerp(_qFaceCam, 0.22 + 0.78 * it.focus);

      const scaleBoost = (1 + 0.06 * it.hover + 0.34 * it.focus) * (1 - 0.16 * it.recede) * (0.65 + 0.35 * it.alpha);
      it.mesh.scale.set(it.width * scaleBoost, it.height * scaleBoost, 1);
      const finalAlpha = it.alpha * archiveFade;
      it.mesh.visible = finalAlpha > 0.02;

      const u = it.mesh.material.uniforms;
      u.uLoaded.value = it.loaded ? clamp((ms - it.loadedAt) / 500, 0, 1) : 0;
      u.uAlpha.value = finalAlpha;
      u.uHover.value = it.hover;
      u.uFocus.value = it.focus;
      u.uRecede.value = it.recede;
    }

    /* 5. Update Project Detail 3D Stage (Floating Hero & Background Depth Plates) */
    const detailActive = db > 0.015;
    projectStageGroup.visible = detailActive;
    if (detailActive) {
      const heroXBase = camera.aspect < 0.85 ? 0.0 : 0.78;
      const heroBaseH = camera.aspect < 0.85 ? 1.85 : 2.55;
      const heroAspect = heroDetailMesh.userData.aspect || 1.33;
      const heroScaleW = clamp(heroBaseH * heroAspect, 1.35, 3.65);
      const heroScaleH = heroScaleW / heroAspect;

      const heroHoverTarget = S.detailHover === heroDetailMesh ? 1 : 0;
      heroDetailMesh.userData.hover = MathUtils.damp(heroDetailMesh.userData.hover, heroHoverTarget, 8.5, dt);

      const floatY = reduceMotion ? 0 : Math.sin(tSec * 0.65) * 0.065;
      const floatRotY = reduceMotion ? 0 : Math.sin(tSec * 0.42) * 0.025;
      const enterPull = (1 - db) * 1.4;

      heroDetailMesh.position.set(
        heroXBase + S.parallaxX * 0.16,
        0.58 + floatY - effScroll * 0.45,
        0.55 - enterPull - effScroll * 0.55
      );
      heroDetailMesh.rotation.set(
        S.parallaxY * 0.09,
        -0.08 + floatRotY - S.parallaxX * 0.12,
        0
      );
      const swapScale = 0.94 + 0.06 * S.detailSwap;
      heroDetailMesh.scale.set(
        heroScaleW * (0.85 + 0.15 * db) * swapScale * (1 + 0.03 * heroDetailMesh.userData.hover),
        heroScaleH * (0.85 + 0.15 * db) * swapScale * (1 + 0.03 * heroDetailMesh.userData.hover),
        1
      );
      const hu = heroDetailMesh.material.uniforms;
      const heroScrollFade = 1 - clamp((S.detailScroll - 0.62) / 0.35, 0, 0.75);
      hu.uAlpha.value = clamp(db * 1.15, 0, 1) * S.detailSwap * heroScrollFade;
      hu.uHover.value = heroDetailMesh.userData.hover;
      heroDetailMesh.visible = heroDetailMesh.userData.hasMedia && hu.uAlpha.value > 0.02;

      subDetailMeshes.forEach((mesh, idx) => {
        const anchor = subDetailAnchors[idx];
        const hov = S.detailHover === mesh ? 1 : 0;
        mesh.userData.hover = MathUtils.damp(mesh.userData.hover, hov, 9.0, dt);

        const asp = mesh.userData.aspect || 1.1;
        const sh = anchor.baseH * (0.85 + 0.15 * db) * (1 + 0.05 * mesh.userData.hover);
        const sw = sh * asp;

        const phase = idx * 2.1 + 0.7;
        const dy = reduceMotion ? 0 : Math.sin(tSec * 0.52 + phase) * 0.085;
        const dx = reduceMotion ? 0 : Math.cos(tSec * 0.38 + phase) * 0.045;
        const parallaxMult = parallaxOn ? 0.25 + idx * 0.14 : 0;

        mesh.position.set(
          anchor.x + dx - S.parallaxX * parallaxMult,
          anchor.y + dy + S.parallaxY * (parallaxMult * 0.5) - effScroll * (0.65 + idx * 0.18),
          anchor.z - (1 - db) * 1.6
        );
        mesh.rotation.set(
          S.parallaxY * 0.08,
          anchor.rotY - S.parallaxX * 0.1,
          anchor.rotZ
        );
        mesh.scale.set(sw, sh, 1);

        const u = mesh.material.uniforms;
        const depthFade = 1 - clamp((S.detailScroll - 0.5) / 0.42, 0, 0.8);
        u.uAlpha.value = clamp(db * 1.05, 0, 1) * (0.86 + 0.14 * mesh.userData.hover) * depthFade;
        u.uHover.value = mesh.userData.hover;
        u.uRecede.value = 0.16 * (1 - mesh.userData.hover);
        mesh.visible = mesh.userData.hasMedia && u.uAlpha.value > 0.02;
      });
    }

    renderer.render(scene, camera);
    resolveFirstFrameReady();
    scheduleNextFrame();
  }

  /* ---------- Deep-Link Routing & Lifecycle ---------- */
  const onPopState = () => {
    const slug = decodeURIComponent((window.location.hash || '').replace('#', ''));
    const found = items.find((it) => it.slug === slug);
    if (found) {
      openProjectUniverse(found, { pushHistory: false });
    } else {
      exitProjectUniverse({ pushHistory: false });
    }
  };
  window.addEventListener('popstate', onPopState);

  const onVisibilityChange = () => {
    if (isLoopActive()) ensureLoopRunning();
    else stopLoop();
  };
  doc.addEventListener('visibilitychange', onVisibilityChange);

  const initialHashSlug = decodeURIComponent((window.location.hash || '').replace('#', ''));
  const initialHashItem = items.find((it) => it.slug === initialHashSlug);
  if (initialHashItem) {
    openProjectUniverse(initialHashItem, { pushHistory: false });
  }

  ensureLoopRunning();

  /* ---------- Clean GPU Resource & Listener Disposal ---------- */
  function disposeAll() {
    running = false;
    stopLoop();
    window.clearTimeout(closeTimer);
    canvasObserver?.disconnect();
    resizeObserver.disconnect();
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
    stage.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);

    skyGeo.dispose();
    skyMat.dispose();
    oceanGeo.dispose();
    oceanMat.dispose();
    oceanDispTex.dispose();
    ringGeos.forEach((g) => g.dispose());
    ringMats.forEach((m) => m.dispose());
    curvedPlane.dispose();
    detailPlaneGeo.dispose();
    allFragments.forEach((it) => it.mesh?.material?.dispose());
    detailMeshes.forEach((m) => m.material?.dispose());
    loadedTextures.forEach((tex) => tex.dispose());
    envTex.dispose();
    projectGalleryComponent?.dispose();
    renderer.dispose();
  }

  window.addEventListener('pagehide', disposeAll);
})();
