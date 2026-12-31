/* ==========================================================================
   FOLLERTVISIONS — Responsive Project Asset Gallery Component
   - Adaptive editorial layouts (horizon, atelier, architectural, vertical-strip, kinetic)
   - Single sticky viewport-locked Three.js WebGL stage syncing 1:1 with DOM plates
   - Custom GLSL hover wave undulation, pointer parallax lift & subtle optical sheen
   - Built-in creative archive browser to step between all 19 works
   ========================================================================== */

import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  Mesh,
  TextureLoader,
  Vector2,
  SRGBColorSpace,
  MathUtils,
} from 'three';

const GALLERY_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uMouse;
  uniform float uVelocity;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float dist = distance(uv, uMouse);
    float ripple = sin(dist * 13.0 - uTime * 4.4) * exp(-dist * 3.1);
    float breeze = sin(uv.x * 4.6 + uTime * 2.1) * cos(uv.y * 3.8 - uTime * 1.6);
    float edgeSoft = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x)
                   * smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.86, uv.y);

    float wave = (ripple * 0.72 + breeze * 0.28) * uHover * (0.35 + 0.65 * edgeSoft);
    float scrollBend = sin(uv.y * 3.1415926) * clamp(uVelocity, -0.35, 0.35) * 18.0;

    pos.z += wave * 18.0 + scrollBend;
    vWave = wave;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const GALLERY_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexScale;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uLoaded;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vec2 centerUv = (vUv - 0.5) * uTexScale + 0.5;
    vec2 dir = vUv - uMouse;
    float dist = length(dir);
    vec2 dirNorm = dist > 0.0001 ? dir / dist : vec2(0.0);

    // Subtle photographic refraction along hover wave crest + micro chromatic breath
    float dispAmt = vWave * 0.0095;
    vec2 uvMain = clamp(centerUv + dirNorm * dispAmt, 0.001, 0.999);
    float chroma = abs(vWave) * 0.0032 * uHover;

    float r = texture2D(uMap, clamp(uvMain + dirNorm * chroma, 0.001, 0.999)).r;
    float g = texture2D(uMap, uvMain).g;
    float b = texture2D(uMap, clamp(uvMain - dirNorm * chroma, 0.001, 0.999)).b;
    vec3 col = vec3(r, g, b);

    // Soft coastal sunlight sheen tracking cursor across the print surface
    float spot = smoothstep(0.56, 0.0, dist) * uHover;
    col += vec3(0.98, 0.96, 0.91) * spot * 0.075;
    col *= 1.0 + vWave * 0.08 * uHover;

    // Subtle warm-paper catchlight along outer edge when hovered
    vec2 edge = min(vUv, 1.0 - vUv);
    float rim = 1.0 - smoothstep(0.0, 0.012, min(edge.x, edge.y));
    col = mix(col, vec3(0.95, 0.94, 0.90), rim * uHover * 0.28);

    gl_FragColor = vec4(col, uLoaded);
  }
`;

const ROLE_LABELS = {
  hero: 'LÁMINA PRINCIPAL',
  wide: 'VISTA PANORÁMICA',
  detail: 'DETALLE',
  strip: 'SECUENCIA',
};

export function createProjectGalleryComponent({
  sectionEl,
  galleryEl,
  canvasEl,
  countEl,
  archiveBrowserEl,
  scrollContainer,
  isSoftwareGl = false,
  reduceMotion = false,
  onSelectHeroMedia,
  onOpenLoupe,
  onSelectArchiveItem,
}) {
  const doc = document;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const isCompact = window.matchMedia('(max-width: 768px)').matches || !finePointer;

  let activeProject = null;
  let activeHeroIdx = 0;
  let archiveItems = [];
  let plateRecords = [];
  let disposed = false;

  // WebGL state (lazy-created on first project open if supported & motion allowed)
  let glRenderer = null;
  let glScene = null;
  let glCamera = null;
  let glPlaneGeo = null;
  let texLoader = null;
  let maxAniso = 1;
  const texCache = new Map();

  let inViewport = false;
  let isProjectOpen = false;
  let rafId = 0;
  let lastMs = 0;
  let lastScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
  let scrollVelocity = 0;
  let scrollActiveUntil = 0;
  let camZ = 800;
  let viewW = 1;
  let viewH = 1;
  let dpr = 1;

  function ensureRenderer() {
    if (isSoftwareGl || doc.body.classList.contains('flat-detail')) return null;
    if (glRenderer || !canvasEl || reduceMotion || doc.body.classList.contains('no-webgl')) {
      return glRenderer;
    }
    try {
      glRenderer = new WebGLRenderer({
        canvas: canvasEl,
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      if (!glRenderer.getContext()) throw new Error('WebGL unavailable');
    } catch (_) {
      glRenderer = null;
      return null;
    }

    glRenderer.outputColorSpace = SRGBColorSpace;
    glRenderer.setClearColor(0x000000, 0);
    glScene = new Scene();
    glCamera = new PerspectiveCamera(32, 1, 10, 4000);
    const segX = isSoftwareGl || isCompact ? 12 : 24;
    const segY = isSoftwareGl || isCompact ? 9 : 18;
    glPlaneGeo = new PlaneGeometry(1, 1, segX, segY);
    texLoader = new TextureLoader();
    maxAniso = Math.min(isSoftwareGl ? 1 : 4, glRenderer.capabilities.getMaxAnisotropy());
    syncCanvasSize();
    return glRenderer;
  }

  function syncCanvasSize() {
    if (!glRenderer || !canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width || window.innerWidth));
    viewH = Math.max(1, Math.round(rect.height || window.innerHeight));
    dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    glRenderer.setPixelRatio(Math.min(dpr, 1.5));
    glRenderer.setSize(viewW, viewH, false);

    const fovRad = MathUtils.degToRad(32);
    camZ = (viewH * 0.5) / Math.tan(fovRad * 0.5);
    glCamera.aspect = viewW / viewH;
    glCamera.position.set(0, 0, camZ);
    glCamera.lookAt(0, 0, 0);
    glCamera.updateProjectionMatrix();
  }

  function loadPlateTexture(url) {
    if (!url || !texLoader) return Promise.resolve(null);
    if (texCache.has(url)) return texCache.get(url);
    const promise = new Promise((resolve) => {
      texLoader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            resolve(null);
            return;
          }
          tex.colorSpace = SRGBColorSpace;
          tex.anisotropy = maxAniso;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
    texCache.set(url, promise);
    return promise;
  }

  function clearPlates() {
    plateRecords.forEach((rec) => {
      if (rec.mesh && glScene) glScene.remove(rec.mesh);
      rec.mesh?.material?.dispose();
    });
    plateRecords = [];
  }

  function wakeupLoop() {
    if (disposed || !glRenderer || !isProjectOpen || !inViewport || doc.hidden) return;
    if (!rafId) {
      lastMs = 0;
      rafId = window.requestAnimationFrame(renderLoop);
    }
  }

  function createPlateMesh(rec, mediaItem) {
    if (!glRenderer || !glScene || !glPlaneGeo) return;
    const mat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: new Vector2(0.5, 0.5) },
        uVelocity: { value: 0 },
        uMap: { value: null },
        uTexScale: { value: new Vector2(1, 1) },
        uLoaded: { value: 0 },
      },
      vertexShader: GALLERY_VERT,
      fragmentShader: GALLERY_FRAG,
      transparent: true,
    });
    const mesh = new Mesh(glPlaneGeo, mat);
    glScene.add(mesh);
    rec.mesh = mesh;

    const primaryUrl = mediaItem.hd || mediaItem.src;
    const fallbackUrl = mediaItem.src;
    loadPlateTexture(primaryUrl).then(async (tex) => {
      let resolved = tex;
      if (!resolved && primaryUrl !== fallbackUrl) {
        resolved = await loadPlateTexture(fallbackUrl);
      }
      if (disposed || !rec.mesh || rec.mesh !== mesh || !resolved) return;
      mat.uniforms.uMap.value = resolved;
      rec.texReady = true;
      rec.texAspect = resolved.image
        ? resolved.image.width / Math.max(1, resolved.image.height)
        : 1.33;
      rec.frameEl.classList.add('is-gl-ready');
      wakeupLoop();
    });
  }

  function renderLoop(ms) {
    rafId = 0;
    if (disposed || !glRenderer || !isProjectOpen || !inViewport || doc.hidden) {
      lastMs = 0;
      return;
    }

    if (!lastMs) lastMs = ms;
    const dt = Math.min(0.05, Math.max(0.0001, (ms - lastMs) / 1000));
    lastMs = ms;

    const canvasRect = canvasEl.getBoundingClientRect();
    if (
      Math.abs(canvasRect.width - viewW) > 1.5 ||
      Math.abs(canvasRect.height - viewH) > 1.5
    ) {
      syncCanvasSize();
    }

    scrollVelocity = MathUtils.damp(scrollVelocity, 0, 8.5, dt);
    const tSec = ms * 0.001;
    let keepAlive = ms < scrollActiveUntil || Math.abs(scrollVelocity) > 0.004;

    for (const rec of plateRecords) {
      const mesh = rec.mesh;
      if (!mesh) continue;
      const u = mesh.material.uniforms;

      const targetLoad = rec.texReady ? 1 : 0;
      rec.loadBlend = MathUtils.damp(rec.loadBlend, targetLoad, 7.0, dt);
      rec.hover = MathUtils.damp(rec.hover, rec.targetHover, 7.8, dt);
      rec.mouse.x = MathUtils.damp(rec.mouse.x, rec.targetMouse.x, 9.5, dt);
      rec.mouse.y = MathUtils.damp(rec.mouse.y, rec.targetMouse.y, 9.5, dt);

      if (
        rec.hover > 0.003 ||
        rec.targetHover > 0.003 ||
        (rec.texReady && rec.loadBlend < 0.996)
      ) {
        keepAlive = true;
      }

      const rect = rec.imgEl.getBoundingClientRect();
      const inView =
        rect.bottom > canvasRect.top - 120 &&
        rect.top < canvasRect.bottom + 120 &&
        rect.width > 4 &&
        rect.height > 4;
      mesh.visible = inView && rec.loadBlend > 0.01;
      if (!mesh.visible) continue;

      const cx = rect.left + rect.width * 0.5 - (canvasRect.left + canvasRect.width * 0.5);
      const cy = canvasRect.top + canvasRect.height * 0.5 - (rect.top + rect.height * 0.5);

      const parallaxEnabled = !reduceMotion && finePointer && window.innerWidth >= 768 && viewW >= 768;
      const liftScale = parallaxEnabled ? 1 + rec.hover * 0.016 : 1;
      mesh.position.set(cx, cy, parallaxEnabled ? rec.hover * 14 : 0);
      mesh.scale.set(rect.width * liftScale, rect.height * liftScale, 1);

      const tiltY = parallaxEnabled ? (rec.mouse.x - 0.5) * 0.14 * rec.hover : 0;
      const tiltX = parallaxEnabled ? (0.5 - rec.mouse.y) * 0.11 * rec.hover : 0;
      mesh.rotation.set(tiltX, tiltY, 0);

      const boxAspect = rect.width / Math.max(1, rect.height);
      const imgAspect = rec.texAspect || boxAspect;
      u.uTexScale.value.set(
        imgAspect > boxAspect ? boxAspect / imgAspect : 1,
        imgAspect > boxAspect ? 1 : imgAspect / boxAspect
      );

      u.uTime.value = parallaxEnabled ? tSec : 0;
      u.uHover.value = parallaxEnabled ? rec.hover : 0;
      u.uMouse.value.copy(rec.mouse);
      u.uVelocity.value = parallaxEnabled ? scrollVelocity : 0;
      u.uLoaded.value = rec.loadBlend;
    }

    glRenderer.render(glScene, glCamera);

    if (keepAlive) {
      rafId = window.requestAnimationFrame(renderLoop);
    }
  }

  function renderArchiveBrowser(currentIt) {
    if (!archiveBrowserEl || !archiveItems.length) return;
    archiveBrowserEl.textContent = '';

    const header = doc.createElement('div');
    header.className = 'archive-browser__head';

    const title = doc.createElement('p');
    title.className = 'archive-browser__label';
    title.textContent = `EXPLORAR ARCHIVO COMPLETO · ${String(archiveItems.length).padStart(2, '0')} OBRAS`;

    const hint = doc.createElement('span');
    hint.className = 'archive-browser__hint';
    hint.textContent = 'SELECCIONA UNA PIEZA PARA ENTRAR EN SU UNIVERSO';

    header.append(title, hint);

    const rail = doc.createElement('div');
    rail.className = 'archive-browser__rail';
    rail.setAttribute('role', 'list');

    archiveItems.forEach((entry, idx) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `archive-tile ${entry === currentIt ? 'is-current' : ''}`;
      btn.setAttribute('role', 'listitem');
      btn.setAttribute('aria-current', entry === currentIt ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        `Abrir pieza ${String(idx + 1).padStart(2, '0')}: ${entry.title}`
      );

      const thumb = doc.createElement('div');
      thumb.className = 'archive-tile__thumb';
      const im = doc.createElement('img');
      im.src = entry.image;
      im.alt = entry.title;
      im.loading = 'lazy';
      im.decoding = 'async';
      thumb.appendChild(im);

      const meta = doc.createElement('div');
      meta.className = 'archive-tile__meta';
      const num = doc.createElement('span');
      num.className = 'archive-tile__num';
      num.textContent = String(idx + 1).padStart(2, '0');
      const name = doc.createElement('span');
      name.className = 'archive-tile__title';
      name.textContent = entry.title;
      meta.append(num, name);

      btn.append(thumb, meta);
      btn.addEventListener('click', () => {
        if (entry === currentIt) {
          scrollContainer?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        } else {
          onSelectArchiveItem?.(entry);
        }
      });
      rail.appendChild(btn);
    });

    archiveBrowserEl.append(header, rail);
  }

  function render(project, { allItems = [], heroIdx = 0 } = {}) {
    activeProject = project;
    activeHeroIdx = heroIdx;
    if (allItems.length) archiveItems = allItems;
    if (!galleryEl || !project) return;

    clearPlates();
    galleryEl.textContent = '';

    const media = project.media || [];
    const layoutClass = project.galleryLayout || 'horizon';
    galleryEl.className = `project-gallery project-gallery--${layoutClass}`;

    if (countEl) {
      countEl.textContent = `${String(media.length).padStart(2, '0')} LÁMINA${media.length === 1 ? '' : 'S'}`;
    }

    const renderer = ensureRenderer();

    media.forEach((m, idx) => {
      const fig = doc.createElement('figure');
      fig.className = `gallery-plate ${idx === activeHeroIdx ? 'is-in-stage' : ''}`;

      const frame = doc.createElement('div');
      frame.className = 'plate-frame';
      frame.tabIndex = 0;
      frame.setAttribute('role', 'group');
      frame.setAttribute('aria-label', m.caption || `${project.title} — Lámina ${idx + 1}`);

      const img = doc.createElement('img');
      img.src = m.hd || m.src;
      img.alt = m.caption || project.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (m.aspect) {
        img.style.aspectRatio = String(m.aspect);
      }
      img.onerror = () => {
        img.onerror = null;
        img.src = m.src;
      };

      const actions = doc.createElement('div');
      actions.className = 'plate-actions';

      const btn3d = doc.createElement('button');
      btn3d.type = 'button';
      btn3d.className = 'plate-btn';
      btn3d.textContent = idx === activeHeroIdx ? 'En escena 3D' : 'Llevar a escena 3D';
      btn3d.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectHeroMedia?.(idx);
        scrollContainer?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });

      const btnZoom = doc.createElement('button');
      btnZoom.type = 'button';
      btnZoom.className = 'plate-btn';
      btnZoom.textContent = 'Ampliar';
      btnZoom.addEventListener('click', (e) => {
        e.stopPropagation();
        onOpenLoupe?.(idx);
      });

      actions.append(btn3d, btnZoom);
      frame.append(img, actions);

      const cap = doc.createElement('figcaption');
      cap.className = 'plate-caption';
      const capText = doc.createElement('span');
      capText.textContent = m.caption || project.title;
      const capRight = doc.createElement('span');
      capRight.className = 'plate-num';
      const roleTag = ROLE_LABELS[m.role] || 'ARCHIVO';
      capRight.textContent = `${roleTag} · ${String(idx + 1).padStart(2, '0')}`;
      cap.append(capText, capRight);

      fig.append(frame, cap);
      galleryEl.appendChild(fig);

      const rec = {
        idx,
        figEl: fig,
        frameEl: frame,
        imgEl: img,
        btn3dEl: btn3d,
        mesh: null,
        texReady: false,
        texAspect: m.aspect || 1.33,
        loadBlend: 0,
        hover: 0,
        targetHover: 0,
        mouse: new Vector2(0.5, 0.5),
        targetMouse: new Vector2(0.5, 0.5),
      };
      plateRecords.push(rec);

      if (renderer) {
        createPlateMesh(rec, m);
      }

      const updateMouseFromEvent = (e) => {
        const r = frame.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        rec.targetMouse.set(
          MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1),
          MathUtils.clamp(1 - (e.clientY - r.top) / r.height, 0, 1)
        );
      };

      frame.addEventListener('pointerenter', (e) => {
        rec.targetHover = 1;
        updateMouseFromEvent(e);
        wakeupLoop();
      });
      frame.addEventListener('pointermove', (e) => {
        if (rec.targetHover < 0.5) rec.targetHover = 1;
        updateMouseFromEvent(e);
        wakeupLoop();
      });
      frame.addEventListener('pointerleave', () => {
        rec.targetHover = 0;
        rec.targetMouse.set(0.5, 0.5);
        wakeupLoop();
      });
      frame.addEventListener('focusin', () => {
        rec.targetHover = 0.85;
        rec.targetMouse.set(0.5, 0.5);
        wakeupLoop();
      });
      frame.addEventListener('focusout', () => {
        rec.targetHover = 0;
        wakeupLoop();
      });
      frame.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest('button')) return;
        onOpenLoupe?.(idx);
      });
      frame.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if (e.target instanceof Element && e.target.closest('button')) return;
          e.preventDefault();
          onOpenLoupe?.(idx);
        }
      });
    });

    renderArchiveBrowser(project);
    wakeupLoop();
  }

  function setActiveHeroIndex(idx) {
    activeHeroIdx = idx;
    plateRecords.forEach((rec) => {
      const isActive = rec.idx === idx;
      rec.figEl.classList.toggle('is-in-stage', isActive);
      if (rec.btn3dEl) {
        rec.btn3dEl.textContent = isActive ? 'En escena 3D' : 'Llevar a escena 3D';
      }
    });
  }

  function setOpen(open) {
    isProjectOpen = Boolean(open);
    if (isProjectOpen) {
      if (scrollContainer) lastScrollTop = scrollContainer.scrollTop;
      scrollActiveUntil = performance.now() + 320;
      syncCanvasSize();
      wakeupLoop();
    } else {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      clearPlates();
    }
  }

  const onScroll = () => {
    if (!isProjectOpen || !scrollContainer) return;
    const st = scrollContainer.scrollTop;
    const delta = st - lastScrollTop;
    lastScrollTop = st;
    scrollVelocity = MathUtils.clamp(scrollVelocity + delta * 0.0022, -0.35, 0.35);
    scrollActiveUntil = performance.now() + 200;
    wakeupLoop();
  };

  const onVisibility = () => {
    if (doc.hidden) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (isProjectOpen && inViewport) {
      wakeupLoop();
    }
  };

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      inViewport = entries.some((entry) => entry.isIntersecting);
      if (inViewport) {
        wakeupLoop();
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        lastMs = 0;
      }
    },
    { root: scrollContainer || null, rootMargin: '140px 0px', threshold: 0.01 }
  );
  if (canvasEl || sectionEl) intersectionObserver.observe(canvasEl || sectionEl);

  const resizeObserver = new ResizeObserver(() => {
    syncCanvasSize();
    scrollActiveUntil = performance.now() + 180;
    wakeupLoop();
  });
  if (sectionEl) resizeObserver.observe(sectionEl);

  scrollContainer?.addEventListener('scroll', onScroll, { passive: true });
  doc.addEventListener('visibilitychange', onVisibility);

  function dispose() {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
    intersectionObserver.disconnect();
    resizeObserver.disconnect();
    scrollContainer?.removeEventListener('scroll', onScroll);
    doc.removeEventListener('visibilitychange', onVisibility);
    clearPlates();
    texCache.forEach((p) => p.then((tex) => tex?.dispose()));
    texCache.clear();
    glPlaneGeo?.dispose();
    glRenderer?.dispose();
    glRenderer = null;
  }

  return {
    render,
    setActiveHeroIndex,
    setOpen,
    dispose,
  };
}
