// @ts-check
import * as THREE from 'three';

/**
 * @typedef {import('./data/arte-projects.js').HomeArteWork} HomeArteWork
 */

/**
 * Detect software rasterizers (SwiftShader / llvmpipe / Basic Render) so we keep DPR & particles lean.
 * @param {WebGLRenderingContext | WebGL2RenderingContext | null} gl
 * @returns {boolean}
 */
function detectSoftwareGl(gl) {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /swiftshader|llvmpipe|software|microsoft basic/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Draw a crisp typographic placeholder plate with a 14px white .plate-frame border when external CORS/load fails.
 * @param {HomeArteWork} work
 * @returns {any}
 */
function createFallbackPlateTexture(work) {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#06141B';
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal structural hairline
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(w - 32, h - 32);
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 22px monospace';
    ctx.fillText(`[ ${work.code} ] · FOLLERT CREATIONS`, 42, 74);

    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 42px sans-serif';
    ctx.fillText(work.title.toUpperCase(), 42, h * 0.52, w - 84);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.68)';
    ctx.font = '500 20px monospace';
    ctx.fillText(work.discipline, 42, h - 54, w - 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Paint a loaded image into a padded canvas with clean white museum border matching .plate-frame.
 * @param {HTMLImageElement} img
 * @param {HomeArteWork} work
 * @returns {any}
 */
function createFramedPlateTexture(img, work) {
  const w = 512;
  const pad = 22;
  const h = Math.round(w / Math.max(0.65, Math.min(1.35, work.aspect || 0.8)));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return createFallbackPlateTexture(work);

  // Outer crisp white museum frame (.plate-frame)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Inner dark marine well
  ctx.fillStyle = '#06141B';
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

  // Draw cover-fitted image inside frame well
  const innerPad = pad + 8;
  const dstW = w - innerPad * 2;
  const dstH = h - innerPad * 2;
  const srcRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstRatio = dstW / dstH;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, innerPad, innerPad, dstW, dstH);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Initialize lightweight interactive 3D sphere for Section 09 (#follert-creations-portal).
 * @param {{
 *   section: HTMLElement;
 *   canvasWrap: HTMLElement;
 *   canvas: HTMLCanvasElement;
 *   fallbackEl?: HTMLElement | null;
 *   works: HomeArteWork[];
 *   onSelectWork?: (work: HomeArteWork) => void;
 * }} opts
 */
export function initHomeSpherePortal({ section, canvasWrap, canvas, fallbackEl, works, onSelectWork }) {
  if (!section || !canvasWrap || !canvas || !works.length) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const showFallback = () => {
    canvas.classList.add('hidden');
    if (fallbackEl) fallbackEl.classList.remove('hidden');
  };

  /** @type {any} */
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    showFallback();
    return () => {};
  }

  const gl = renderer.getContext();
  if (!gl) {
    renderer.dispose();
    showFallback();
    return () => {};
  }

  const isSoftwareGl = detectSoftwareGl(gl);
  const isCompact = window.matchMedia('(max-width: 767px)').matches;
  const maxDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 2);
  renderer.setPixelRatio(maxDpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, isCompact ? 11.2 : 9.4);

  const sphereGroup = new THREE.Group();
  scene.add(sphereGroup);

  // Subtle architectural wireframe core & equatorial ring
  const coreGeo = new THREE.IcosahedronGeometry(2.35, 1);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.12,
  });
  const coreWire = new THREE.Mesh(coreGeo, coreMat);
  sphereGroup.add(coreWire);

  const ringGeo = new THREE.TorusGeometry(3.45, 0.012, 8, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.24,
  });
  const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
  orbitalRing.rotation.x = Math.PI * 0.44;
  orbitalRing.rotation.y = Math.PI * 0.12;
  sphereGroup.add(orbitalRing);

  // Subtle ambient sea-salt particles
  const particleCount = isSoftwareGl ? 60 : isCompact ? 90 : 140;
  const pPositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    const r = 4.1 + (i % 7) * 0.45;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPositions[i * 3 + 1] = r * Math.cos(phi) * 0.82;
    pPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.055,
    transparent: true,
    opacity: 0.42,
  });
  const particles = new THREE.Points(pGeo, pMat);
  sphereGroup.add(particles);

  // Place artwork plates on Fibonacci sphere
  /** @type {any[]} */
  const plateMeshes = [];
  /** @type {any[]} */
  const createdTextures = [];
  const sphereRadius = isCompact ? 2.85 : 3.1;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  works.forEach((work, idx) => {
    const t = works.length > 1 ? idx / (works.length - 1) : 0.5;
    const y = 1 - t * 1.66 - 0.17; // band [-0.83 .. +0.83] avoids crowding top/bottom poles
    const radiusAtY = Math.sqrt(Math.max(0.05, 1 - y * y));
    const theta = goldenAngle * idx + 0.35;

    const pos = new THREE.Vector3(
      Math.cos(theta) * radiusAtY * sphereRadius,
      y * sphereRadius * 0.9,
      Math.sin(theta) * radiusAtY * sphereRadius
    );

    const plateW = isCompact ? 1.12 : 1.24;
    const plateH = plateW / Math.max(0.7, Math.min(1.2, work.aspect || 0.8));
    const planeGeo = new THREE.PlaneGeometry(plateW, plateH, 1, 1);

    const fallbackTex = createFallbackPlateTexture(work);
    createdTextures.push(fallbackTex);

    const mat = new THREE.MeshBasicMaterial({
      map: fallbackTex,
      side: THREE.DoubleSide,
      transparent: false,
    });

    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.copy(pos);
    mesh.lookAt(pos.clone().multiplyScalar(2));
    mesh.userData = { work, index: idx };
    sphereGroup.add(mesh);
    plateMeshes.push(mesh);

    // Async CORS-safe image upgrade
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const framedTex = createFramedPlateTexture(img, work);
        createdTextures.push(framedTex);
        mat.map = framedTex;
        mat.needsUpdate = true;
      } catch {
        // Keep clean typographic fallback
      }
    };
    img.src = work.src;
  });

  // Update palette subtlety on Day/Night switch
  const syncThemeColors = () => {
    const isDay = document.documentElement.classList.contains('theme-day');
    coreMat.color.setHex(isDay ? 0x0284c7 : 0x38bdf8);
    coreMat.opacity = isDay ? 0.18 : 0.12;
    ringMat.color.setHex(isDay ? 0x06141b : 0xe0f2fe);
    ringMat.opacity = isDay ? 0.2 : 0.24;
    pMat.color.setHex(isDay ? 0x0284c7 : 0x38bdf8);
    pMat.opacity = isDay ? 0.35 : 0.42;
  };
  syncThemeColors();
  window.addEventListener('fv:themechange', syncThemeColors);

  // Resize handling
  const updateSize = () => {
    if (!renderer) return;
    const rect = canvasWrap.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    camera.aspect = w / h;
    camera.position.z = w < 640 ? 11.4 : 9.4;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  updateSize();
  const resizeObs = typeof ResizeObserver === 'function' ? new ResizeObserver(updateSize) : null;
  resizeObs?.observe(canvasWrap);

  // Pointer drag with inertia + raycast artwork tap + safe vertical scroll pass-through
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let isDragging = false;
  let activePointerId = -1;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragDistance = 0;
  let velRotY = 0;
  let velRotX = 0;
  let hoveredMesh = /** @type {any} */ (null);
  let touchAxisDecided = false;
  let touchIsVerticalScroll = false;

  /** @param {PointerEvent} e */
  const setNdc = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };

  /** @param {PointerEvent} e */
  const pickArtwork = (e) => {
    setNdc(e);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(plateMeshes, false);
    if (!hits.length) return null;
    const hit = hits[0];
    return hit.object instanceof THREE.Mesh ? hit.object : null;
  };

  /** @param {PointerEvent} e */
  const onPointerDown = (e) => {
    activePointerId = e.pointerId;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragDistance = 0;
    touchAxisDecided = e.pointerType !== 'touch';
    touchIsVerticalScroll = false;
    isDragging = e.pointerType !== 'touch';
  };

  /** @param {PointerEvent} e */
  const onPointerMove = (e) => {
    if (activePointerId === e.pointerId) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      const totalDx = Math.abs(e.clientX - pointerStartX);
      const totalDy = Math.abs(e.clientY - pointerStartY);
      dragDistance = Math.hypot(totalDx, totalDy);

      if (!touchAxisDecided && dragDistance > 7) {
        touchAxisDecided = true;
        if (totalDy > totalDx * 1.15) {
          touchIsVerticalScroll = true;
          isDragging = false;
          return;
        }
        isDragging = true;
      }

      if (isDragging && !touchIsVerticalScroll) {
        const yawDelta = dx * 0.0055;
        const pitchDelta = dy * 0.0042;
        sphereGroup.rotation.y += yawDelta;
        sphereGroup.rotation.x = Math.max(-0.55, Math.min(0.55, sphereGroup.rotation.x + pitchDelta));
        velRotY = yawDelta;
        velRotX = pitchDelta;
      }

      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      return;
    }

    if (e.pointerType === 'mouse') {
      const hit = pickArtwork(e);
      if (hit !== hoveredMesh) {
        hoveredMesh = hit;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    }
  };

  /** @param {PointerEvent} e */
  const onPointerUp = (e) => {
    if (activePointerId !== e.pointerId) return;
    const wasTap = dragDistance < 7 && !touchIsVerticalScroll;
    activePointerId = -1;
    isDragging = false;
    touchAxisDecided = false;
    touchIsVerticalScroll = false;

    if (wasTap) {
      const hit = pickArtwork(e);
      if (hit && hit.userData?.work) {
        const work = /** @type {HomeArteWork} */ (hit.userData.work);
        onSelectWork?.(work);
        window.dispatchEvent(new CustomEvent('fv:open-portal-artwork', { detail: work }));
      }
    }
  };

  const onPointerCancel = () => {
    activePointerId = -1;
    isDragging = false;
    touchAxisDecided = false;
    touchIsVerticalScroll = false;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  // Offscreen & background tab pause
  let isInViewport = true;
  let isTabVisible = !document.hidden;
  let contextLost = false;
  let rafId = 0;

  const renderFrame = () => {
    if (!renderer || contextLost) return;
    renderer.render(scene, camera);
  };

  const loop = () => {
    rafId = 0;
    if (!isInViewport || !isTabVisible || contextLost) return;

    if (!isDragging) {
      if (!reducedMotion) {
        sphereGroup.rotation.y += 0.0018 + velRotY;
      } else {
        sphereGroup.rotation.y += velRotY;
      }
      sphereGroup.rotation.x = Math.max(-0.55, Math.min(0.55, sphereGroup.rotation.x + velRotX));
      velRotY *= 0.92;
      velRotX *= 0.9;
    }

    orbitalRing.rotation.z += reducedMotion ? 0 : 0.0012;
    particles.rotation.y -= reducedMotion ? 0 : 0.0005;

    // Gentle hover highlight scale
    plateMeshes.forEach((mesh) => {
      const targetScale = mesh === hoveredMesh ? 1.07 : 1;
      const next = mesh.scale.x + (targetScale - mesh.scale.x) * 0.15;
      mesh.scale.set(next, next, 1);
    });

    renderFrame();
    rafId = window.requestAnimationFrame(loop);
  };

  const ensureLoop = () => {
    if (!rafId && isInViewport && isTabVisible && !contextLost) {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  const stopLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              isInViewport = entry.isIntersecting;
              if (isInViewport) ensureLoop();
              else stopLoop();
            });
          },
          { rootMargin: '240px 0px', threshold: 0.01 }
        )
      : null;
  io?.observe(section);

  const onVisChange = () => {
    isTabVisible = !document.hidden;
    if (isTabVisible) ensureLoop();
    else stopLoop();
  };
  document.addEventListener('visibilitychange', onVisChange);

  const onContextLost = (/** @type {Event} */ e) => {
    e.preventDefault();
    contextLost = true;
    stopLoop();
  };
  const onContextRestored = () => {
    contextLost = false;
    updateSize();
    ensureLoop();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  renderFrame();
  ensureLoop();

  return () => {
    stopLoop();
    io?.disconnect();
    resizeObs?.disconnect();
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('fv:themechange', syncThemeColors);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    createdTextures.forEach((tex) => tex.dispose());
    plateMeshes.forEach((m) => {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((/** @type {any} */ mat) => mat.dispose());
      else m.material.dispose();
    });
    coreGeo.dispose();
    coreMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    pGeo.dispose();
    pMat.dispose();
    renderer?.dispose();
  };
}
