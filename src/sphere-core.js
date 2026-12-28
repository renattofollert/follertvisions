// @ts-check

/**
 * Shared WebGL & Atmosphere Engine Core for FOLLERTVISIONS®
 * Powers both #esfera-portal (Home) and /arte.html with unified permanent
 * Ocean Night (#060A10) × Cyan (#1EE3CF) aesthetics, bounded DPR (<= 1.5),
 * compact mobile geometry, software-GL detection, and IntersectionObserver lifecycle.
 */

export function detectSoftwareGl() {
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (!gl) return true;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      if (/swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic render/.test(renderer)) {
        return true;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Permanent dark cinema Ocean Night atmosphere palette.
 * Zero Day Mode.
 */
export function getOceanNightAtmosphere() {
  return {
    voidHex: 0x060a10,
    skyTopHex: 0x040914,
    skyHorizonHex: 0x0a1c2e,
    seaSurfaceHex: 0x071c2c,
    seaAbyssHex: 0x02060c,
    accentCyanHex: 0x1ee3cf,
    ambientHex: 0x8fa3b8,
    rimHex: 0x94c5eb,
    fogDensity: 0.028,
  };
}

/**
 * Evenly distributes points on a unit sphere via golden-angle Fibonacci spiral.
 * @param {number} index
 * @param {number} total
 * @param {number} [radius]
 * @returns {{ x: number; y: number; z: number }}
 */
export function fibonacciPoint(index, total, radius = 1) {
  const safeTotal = Math.max(1, total);
  const offset = 2 / safeTotal;
  const increment = Math.PI * (3 - Math.sqrt(5));
  const y = (index * offset - 1) + offset / 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const phi = index * increment;
  return {
    x: Math.cos(phi) * r * radius,
    y: y * radius,
    z: Math.sin(phi) * r * radius,
  };
}

/**
 * Returns bounded DPR (<= 1.5) and responsive geometry complexity.
 * @param {{ isSoftwareGl?: boolean; viewportWidth?: number }} [opts]
 */
export function getResponsiveGlMetrics(opts = {}) {
  const isSoftwareGl = Boolean(opts.isSoftwareGl);
  const width =
    opts.viewportWidth ??
    (typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280);
  const isMobile = width < 768;
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr = isSoftwareGl ? 1 : Math.min(rawDpr, 1.5);

  return {
    dpr,
    isMobile,
    orbWidthSegments: isMobile ? 10 : 16,
    orbHeightSegments: isMobile ? 8 : 12,
    oceanSegments: isMobile ? 28 : 48,
    maxAnisotropy: isSoftwareGl ? 1 : isMobile ? 2 : 4,
  };
}

/**
 * Coordinates rAF execution with IntersectionObserver + Page Visibility + WebGL context events.
 * @param {{
 *   container: Element | null;
 *   canvas: HTMLCanvasElement | null;
 *   onTick: (now: number, dt: number) => void;
 *   onContextLost?: () => void;
 *   onContextRestored?: () => void;
 * }} config
 */
export function createLoopLifecycle(config) {
  const { container, canvas, onTick, onContextLost, onContextRestored } = config;
  let rafId = 0;
  let isVisible = true;
  let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;
  let isContextLost = false;
  let destroyed = false;
  let lastTime = performance.now();

  const shouldRun = () => !destroyed && isVisible && isTabVisible && !isContextLost;

  const tick = (/** @type {number} */ now) => {
    rafId = 0;
    if (!shouldRun()) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    onTick(now, dt);
    if (shouldRun()) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const start = () => {
    if (rafId || !shouldRun()) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  /** @type {IntersectionObserver | null} */
  let observer = null;
  if (container && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting;
        }
        if (shouldRun()) start();
        else stop();
      },
      { threshold: 0.02 }
    );
    observer.observe(container);
  }

  const handleVisibility = () => {
    isTabVisible = !document.hidden;
    if (shouldRun()) start();
    else stop();
  };
  document.addEventListener('visibilitychange', handleVisibility);

  const handleContextLost = (/** @type {Event} */ event) => {
    event.preventDefault();
    isContextLost = true;
    stop();
    onContextLost?.();
  };

  const handleContextRestored = () => {
    isContextLost = false;
    onContextRestored?.();
    start();
  };

  canvas?.addEventListener('webglcontextlost', handleContextLost, false);
  canvas?.addEventListener('webglcontextrestored', handleContextRestored, false);

  return {
    start,
    stop,
    isRunning: () => rafId !== 0,
    destroy: () => {
      destroyed = true;
      stop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      canvas?.removeEventListener('webglcontextlost', handleContextLost, false);
      canvas?.removeEventListener('webglcontextrestored', handleContextRestored, false);
    },
  };
}
