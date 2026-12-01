import {
  PALETTE,
  skyVert,
  skyFrag,
  oceanVert,
  oceanFrag,
  panelVert,
  panelFrag,
} from './arte-shaders.js';
import {
  createOceanDisplacementTexture,
  getOceanPerformanceProfile,
  getSkyPerformanceProfile,
} from './arte-bubble.js';
import { getPortalOrbs } from './data/arte-orbs.js';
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

/** @param {number} a @param {number} b */
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** @param {number} hex */
function hexToVec3(hex) {
  return new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
}

const NIGHT_PALETTE = {
  skyZenith: 0x040b16,
  skyMid: 0x0b1f36,
  skyHorizon: 0x16324d,
  sunColor: 0xd6e6f5,
  cloudLit: 0x456684,
  cloudShadow: 0x0d1b2c,
  oceanDeep: 0x020810,
  oceanMid: 0x061526,
  oceanScatter: 0x154160,
  foam: 0x9fc2de,
};

/**
 * Initialize Stage 02 3D Marine Portal (`#portal-arte-inicio`) on `/`.
 * @param {{
 *   onEnterHome?: () => void;
 *   onOpenFullArte?: (targetUrl: string) => void;
 * }} [options]
 */
export function initPortalSphere(options = {}) {
  const stage = document.getElementById('portal-arte-inicio');
  const canvas = /** @type {HTMLCanvasElement | null} */ (document.getElementById('portal-arte-canvas'));
  if (!stage || !canvas) return;

  const enterBtn = document.getElementById('portal-enter-home-btn');
  const openArteBtn = document.getElementById('portal-open-arte-btn');
  const hudCounter = document.getElementById('portal-hud-counter');
  const hudTitle = document.getElementById('portal-hud-title');
  const hudDiscipline = document.getElementById('portal-hud-discipline');
  const hudPieceBtn = document.getElementById('portal-hud-piece-btn');

  const navigateToArte = (slug = '') => {
    const targetUrl = slug ? `/arte#${encodeURIComponent(slug)}` : '/arte';
    if (options.onOpenFullArte) {
      options.onOpenFullArte(targetUrl);
    } else {
      window.location.href = targetUrl;
    }
  };

  enterBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    options.onEnterHome?.();
  });

  openArteBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    navigateToArte('');
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const rawOrbs = getPortalOrbs();
  const items = rawOrbs.map((orb, i) => {
    const aspect = MathUtils.clamp(orb.aspect || 0.8, 0.56, 1.5);
    const isHeroFeature = orb.slug === 'arte-grafica';
    const height = isHeroFeature ? 1.32 : 1.06;
    const width = height * aspect;
    const seed = (i * 1.6180339887) % 1;
    const seed2 = (i * 2.718281828 + 0.37) % 1;
    return {
      ...orb,
      width,
      height,
      sphereDir: new Vector3(),
      tgtDir: new Vector3(),
      radialOffset: isHeroFeature ? 0.22 : (seed - 0.5) * 0.48,
      orbitSpeed: isHeroFeature ? 0.14 : 0.2 + seed2 * 0.25,
      orbitPhase: seed * Math.PI * 2,
      tiltZ: isHeroFeature ? 0.0 : (seed2 - 0.5) * 0.12,
      tiltX: isHeroFeature ? 0.0 : (seed - 0.5) * 0.09,
      subRect: /** @type {[number, number]} */ ([1.0, 0.0]),
      hover: 0,
      focus: 0,
      recede: 0,
      loaded: false,
      loadedAt: 0,
      /** @type {Mesh<PlaneGeometry, ShaderMaterial> | null} */
      mesh: null,
    };
  });

  /** @param {number} index @param {number} total */
  function fibonacciPoint(index, total) {
    const y = 1 - ((index + 0.5) / total) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = index * 2.399963229728653;
    return { x: Math.cos(phi) * r, y: y * 0.88, z: Math.sin(phi) * r };
  }

  items.forEach((it, idx) => {
    const pt = fibonacciPoint(idx, Math.max(items.length, 10));
    it.tgtDir.set(pt.x, pt.y, pt.z).normalize();
    it.sphereDir.copy(it.tgtDir);
  });

  const defaultPreview = items.find((it) => it.slug === 'arte-grafica') || items[0];
  let activeDisplay = defaultPreview;
  /** @type {(typeof items)[number] | null} */
  let focusedItem = null;

  /** @param {(typeof items)[number] | null | undefined} it */
  function updatePortalHud(it) {
    activeDisplay = it || defaultPreview;
    if (!activeDisplay) return;
    const pos = String(activeDisplay.index + 1).padStart(2, '0');
    const total = String(items.length).padStart(2, '0');
    if (hudCounter) hudCounter.textContent = `${pos} / ${total}`;
    if (hudTitle) hudTitle.textContent = activeDisplay.title;
    if (hudDiscipline) hudDiscipline.textContent = activeDisplay.discipline;
  }
  updatePortalHud(defaultPreview);

  hudPieceBtn?.addEventListener('click', () => {
    navigateToArte(activeDisplay?.slug || '');
  });

  /** Detect software WebGL rasterizers cleanly */
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  })();

  /** @type {WebGLRenderer | null} */
  let renderer = null;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!renderer.getContext()) throw new Error('WebGL unavailable');
  } catch {
    renderer = null;
  }

  if (!renderer) {
    stage.classList.add('portal-no-webgl');
    return;
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const DAY_COLORS = {
    skyZenith: hexToVec3(PALETTE.skyZenith),
    skyMid: hexToVec3(PALETTE.skyMid),
    skyHorizon: hexToVec3(PALETTE.skyHorizon),
    sunColor: hexToVec3(PALETTE.sunColor),
    cloudLit: hexToVec3(PALETTE.cloudLit),
    cloudShadow: hexToVec3(PALETTE.cloudShadow),
    oceanDeep: hexToVec3(PALETTE.oceanDeep),
    oceanMid: hexToVec3(PALETTE.oceanMid),
    oceanScatter: hexToVec3(PALETTE.oceanScatter),
    foam: hexToVec3(PALETTE.foam),
    sunDir: new Vector3(0.48, 0.24, -0.84).normalize(),
    clearHex: PALETTE.skyHorizon,
  };

  const NIGHT_COLORS = {
    skyZenith: hexToVec3(NIGHT_PALETTE.skyZenith),
    skyMid: hexToVec3(NIGHT_PALETTE.skyMid),
    skyHorizon: hexToVec3(NIGHT_PALETTE.skyHorizon),
    sunColor: hexToVec3(NIGHT_PALETTE.sunColor),
    cloudLit: hexToVec3(NIGHT_PALETTE.cloudLit),
    cloudShadow: hexToVec3(NIGHT_PALETTE.cloudShadow),
    oceanDeep: hexToVec3(NIGHT_PALETTE.oceanDeep),
    oceanMid: hexToVec3(NIGHT_PALETTE.oceanMid),
    oceanScatter: hexToVec3(NIGHT_PALETTE.oceanScatter),
    foam: hexToVec3(NIGHT_PALETTE.foam),
    sunDir: new Vector3(0.32, 0.34, -0.88).normalize(),
    clearHex: NIGHT_PALETTE.skyHorizon,
  };

  const isDayInitial = document.documentElement.classList.contains('theme-day');
  let targetThemeBlend = isDayInitial ? 1.0 : 0.0;
  let currentThemeBlend = targetThemeBlend;

  /** @param {boolean} isDay */
  const syncPortalThemeState = (isDay) => {
    targetThemeBlend = isDay ? 1.0 : 0.0;
    stage.setAttribute('data-portal-theme', isDay ? 'day' : 'night');
  };
  syncPortalThemeState(isDayInitial);

  const CUR_COLORS = {
    skyZenith: NIGHT_COLORS.skyZenith.clone().lerp(DAY_COLORS.skyZenith, currentThemeBlend),
    skyMid: NIGHT_COLORS.skyMid.clone().lerp(DAY_COLORS.skyMid, currentThemeBlend),
    skyHorizon: NIGHT_COLORS.skyHorizon.clone().lerp(DAY_COLORS.skyHorizon, currentThemeBlend),
    sunColor: NIGHT_COLORS.sunColor.clone().lerp(DAY_COLORS.sunColor, currentThemeBlend),
    cloudLit: NIGHT_COLORS.cloudLit.clone().lerp(DAY_COLORS.cloudLit, currentThemeBlend),
    cloudShadow: NIGHT_COLORS.cloudShadow.clone().lerp(DAY_COLORS.cloudShadow, currentThemeBlend),
    oceanDeep: NIGHT_COLORS.oceanDeep.clone().lerp(DAY_COLORS.oceanDeep, currentThemeBlend),
    oceanMid: NIGHT_COLORS.oceanMid.clone().lerp(DAY_COLORS.oceanMid, currentThemeBlend),
    oceanScatter: NIGHT_COLORS.oceanScatter.clone().lerp(DAY_COLORS.oceanScatter, currentThemeBlend),
    foam: NIGHT_COLORS.foam.clone().lerp(DAY_COLORS.foam, currentThemeBlend),
    sunDir: NIGHT_COLORS.sunDir.clone().lerp(DAY_COLORS.sunDir, currentThemeBlend).normalize(),
  };

  renderer.setClearColor(isDayInitial ? DAY_COLORS.clearHex : NIGHT_COLORS.clearHex, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 320);

  const pmremGenerator = new PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const hemiLight = new HemisphereLight(0xb9d6ec, 0x0a1c2e, isDayInitial ? 1.35 : 0.72);
  const keyLight = new DirectionalLight(0xfff1dc, isDayInitial ? 2.2 : 1.15);
  keyLight.position.set(12, 8, -16);
  const fillLight = new DirectionalLight(0xa3c6e2, isDayInitial ? 0.85 : 0.55);
  fillLight.position.set(-10, 5, 14);
  scene.add(hemiLight, keyLight, fillLight);

  /* ---- 1. Sky Dome ---- */
  const skyProfile = getSkyPerformanceProfile(isSoftwareGl);
  const skyGeo = new SphereGeometry(180, 36, 22);
  const skyUniforms = {
    uTime: { value: 0 },
    uSteps: { value: skyProfile.steps },
    uOctaves: { value: skyProfile.octaves },
    uSunDir: { value: CUR_COLORS.sunDir },
    uSkyZenith: { value: CUR_COLORS.skyZenith },
    uSkyMid: { value: CUR_COLORS.skyMid },
    uSkyHorizon: { value: CUR_COLORS.skyHorizon },
    uCloudLit: { value: CUR_COLORS.cloudLit },
    uCloudShadow: { value: CUR_COLORS.cloudShadow },
    uSunColor: { value: CUR_COLORS.sunColor },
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

  /* ---- 2. Coastal Ocean ---- */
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
    uSunDir: { value: CUR_COLORS.sunDir },
    uOceanDeep: { value: CUR_COLORS.oceanDeep },
    uOceanMid: { value: CUR_COLORS.oceanMid },
    uOceanScatter: { value: CUR_COLORS.oceanScatter },
    uSkyZenith: { value: CUR_COLORS.skyZenith },
    uSkyHorizon: { value: CUR_COLORS.skyHorizon },
    uSunColor: { value: CUR_COLORS.sunColor },
    uFoam: { value: CUR_COLORS.foam },
    uArchiveGlow: { value: 0.65 },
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

  /* ---- 3. Sphere Archive + Chrome Orbital Rings ---- */
  const archiveCenterY = 0.68;
  const sphereBaseRadius = 2.18;
  const archiveGroup = new Group();
  archiveGroup.position.set(0, archiveCenterY, 0);
  scene.add(archiveGroup);

  /** @type {TorusGeometry[]} */
  const ringGeos = [];
  /** @type {MeshStandardMaterial[]} */
  const ringMats = [];

  /**
   * @param {number} radius
   * @param {number} tubeRadius
   * @param {number} tiltX
   * @param {number} tiltY
   * @param {number} tiltZ
   * @param {number} [roughness]
   * @param {number} [opacity]
   */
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
    { mesh: createChromeRing(2.86, 0.014, 1.18, 0.24, -0.32, 0.14, 0.95), speed: 0.042 },
    { mesh: createChromeRing(2.68, 0.011, 1.82, -0.35, 0.28, 0.18, 0.92), speed: -0.032 },
    { mesh: createChromeRing(2.44, 0.0075, 0.56, 0.12, 0.52, 0.22, 0.72), speed: 0.025 },
    { mesh: createChromeRing(2.54, 0.0065, -0.78, 0.4, -0.18, 0.24, 0.58), speed: -0.02 },
  ];
  orbitRings.forEach((r) => archiveGroup.add(r.mesh));

  const curvedPlane = new PlaneGeometry(1, 1, 8, 4);
  const posAttr = curvedPlane.attributes.position;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const vx = posAttr.getX(vi);
    posAttr.setZ(vi, -0.055 * (vx * vx));
  }
  curvedPlane.computeVertexNormals();

  /** @type {import('three').Texture[]} */
  const loadedTextures = [];
  /** @type {Mesh<PlaneGeometry, ShaderMaterial>[]} */
  const panelMeshes = [];

  items.forEach((it) => {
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
        uIsSecondary: { value: 0.0 },
        uSunDir: { value: CUR_COLORS.sunDir },
        uSkyHorizon: { value: CUR_COLORS.skyHorizon },
        uOceanMid: { value: CUR_COLORS.oceanMid },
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

  /* ---- Progressive Texture Loading ---- */
  const texLoader = new TextureLoader();
  const maxAniso = Math.min(isSoftwareGl ? 1 : 4, renderer.capabilities.getMaxAnisotropy());
  /** @type {Map<string, Promise<import('three').Texture | null>>} */
  const texCache = new Map();

  /** @param {string} url */
  function loadTexture(url) {
    if (!url) return Promise.resolve(null);
    const cached = texCache.get(url);
    if (cached) return cached;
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

  function startProgressiveLoads() {
    const prioritized = defaultPreview
      ? [defaultPreview, ...items.filter((entry) => entry !== defaultPreview)]
      : items.slice();
    const queue = prioritized.slice();
    const workers = isSoftwareGl ? 2 : 4;
    const runWorker = async () => {
      while (queue.length) {
        const it = queue.shift();
        if (!it || !it.mesh) break;
        const tex = await loadTexture(it.image);
        if (!tex || !tex.image) continue;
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
      }
    };
    for (let w = 0; w < workers; w++) runWorker();
  }
  startProgressiveLoads();

  /* ---- Initial Camera & Rotation State ---- */
  /** @param {(typeof items)[number]} it */
  function goalAnglesForItem(it) {
    const p = it.tgtDir;
    const horiz = Math.hypot(p.x, p.z) || 1e-6;
    return {
      y: -Math.atan2(p.x, p.z),
      x: MathUtils.clamp(Math.atan2(p.y, horiz), -0.82, 0.72),
    };
  }

  const heroAngles = defaultPreview ? goalAnglesForItem(defaultPreview) : { x: 0.14, y: 0 };
  const S = {
    rotX: heroAngles.x,
    rotY: heroAngles.y,
    velX: 0,
    velY: 0,
    /** @type {{ x: number; y: number } | null} */
    goal: null,
    /** @type {{ id: number; startX: number; startY: number; x: number; y: number; isTouch: boolean; lockedAxis: 'h' | 'v' | null } | null} */
    drag: null,
    moved: 0,
    /** @type {(typeof items)[number] | null} */
    hover: null,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    camDist: 8.15,
    targetCamDist: 8.15,
  };

  /* ---- Sizing ---- */
  const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
  let W = 1;
  let H = 1;
  let dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 1.85);
  let initializedCam = false;

  function applySize() {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    renderer?.setPixelRatio(dpr);
    renderer?.setSize(W, H, false);
    camera.aspect = W / H;

    const portraitFactor = camera.aspect < 0.85 ? 1.24 : 1.0;
    const baseDist = 8.15 * portraitFactor;
    S.targetCamDist = baseDist;
    if (!initializedCam) {
      initializedCam = true;
      S.camDist = baseDist;
    }
    camera.updateProjectionMatrix();
  }
  applySize();
  const resizeObserver = new ResizeObserver(applySize);
  resizeObserver.observe(stage);

  /* ---- Raycasting & Touch-Safe Pointer Controls ---- */
  const raycaster = new Raycaster();
  const pointerNdc = new Vector2();
  let lastHoverCheck = 0;

  /** @param {number} clientX @param {number} clientY */
  function pickPanel(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    pointerNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(panelMeshes, false);
    for (const h of hits) {
      const it = /** @type {(typeof items)[number] | undefined} */ (h.object.userData.item);
      if (it) return it;
    }
    return null;
  }

  /** @param {(typeof items)[number] | null} it */
  function setHover(it) {
    if (S.hover === it) return;
    S.hover = it;
    canvas.style.cursor = it ? 'pointer' : S.drag ? 'grabbing' : 'grab';
  }

  /** @param {(typeof items)[number]} it */
  function focusPiece(it) {
    if (focusedItem === it) {
      navigateToArte(it.slug);
      return;
    }
    focusedItem = it;
    S.goal = goalAnglesForItem(it);
    S.velX = 0;
    S.velY = 0;
    updatePortalHud(it);
  }

  /** @param {PointerEvent} e */
  const onPointerDown = (e) => {
    if (e.target !== canvas) return;
    const rect = canvas.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const isTouch = e.pointerType === 'touch';

    // On mobile touch, keep edge gutters & top/bottom action zones completely clear for natural page scrolling
    if (isTouch) {
      const edgeX = 32;
      const topSafe = 86;
      const bottomSafe = 136;
      if (
        localX < edgeX ||
        localX > rect.width - edgeX ||
        localY < topSafe ||
        localY > rect.height - bottomSafe
      ) {
        S.drag = null;
        return;
      }
    }

    S.drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      isTouch,
      lockedAxis: null,
    };
    S.moved = 0;
    S.goal = null;
    S.velX = 0;
    S.velY = 0;
    if (!isTouch) canvas.style.cursor = 'grabbing';
  };

  /** @param {PointerEvent} e */
  const onPointerMove = (e) => {
    if (finePointer) {
      S.targetParallaxX = (e.clientX / Math.max(1, W) - 0.5) * 0.5;
      S.targetParallaxY = (e.clientY / Math.max(1, H) - 0.5) * 0.34;
    }

    if (S.drag && S.drag.id === e.pointerId) {
      const dx = e.clientX - S.drag.x;
      const dy = e.clientY - S.drag.y;
      S.drag.x = e.clientX;
      S.drag.y = e.clientY;
      S.moved += Math.abs(dx) + Math.abs(dy);

      if (S.drag.isTouch && !S.drag.lockedAxis) {
        const totalDx = Math.abs(e.clientX - S.drag.startX);
        const totalDy = Math.abs(e.clientY - S.drag.startY);
        if (totalDy > 9 && totalDy > totalDx * 1.1) {
          // User intends vertical scroll on mobile: release sphere immediately
          S.drag = null;
          return;
        }
        if (totalDx > 8 && totalDx >= totalDy) {
          S.drag.lockedAxis = 'h';
        }
      }

      const sens = S.drag.isTouch ? 0.0062 : 0.0052;
      S.rotY += dx * sens;
      if (!S.drag.isTouch) {
        S.rotX = MathUtils.clamp(S.rotX + dy * sens, -0.82, 0.72);
        S.velX = dy * sens * 0.82;
      }
      S.velY = dx * sens * 0.85;
      if (S.moved > 6) setHover(null);
      return;
    }

    if (finePointer && e.target === canvas) {
      const now = performance.now();
      if (now - lastHoverCheck >= 32) {
        lastHoverCheck = now;
        setHover(pickPanel(e.clientX, e.clientY));
      }
    }
  };

  /** @param {PointerEvent} e */
  const onPointerEnd = (e) => {
    if (!S.drag || S.drag.id !== e.pointerId) return;
    const wasClick = S.moved <= 6;
    S.drag = null;

    if (wasClick && e.type === 'pointerup' && e.target === canvas) {
      const picked = pickPanel(e.clientX, e.clientY);
      if (picked) {
        focusPiece(picked);
      } else if (focusedItem) {
        focusedItem = null;
        updatePortalHud(defaultPreview);
      }
    }
    setHover(finePointer && e.target === canvas ? pickPanel(e.clientX, e.clientY) : null);
  };

  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  stage.addEventListener('pointerleave', () => {
    if (!S.drag) setHover(null);
  });

  /* ---- Theme Change Sync (Day <-> Night) ---- */
  const onThemeChange = () => {
    syncPortalThemeState(document.documentElement.classList.contains('theme-day'));
  };
  window.addEventListener('fv:themechange', onThemeChange);

  /* ---- Visibility Pause/Resume (Zero background GPU drain while browsing Home) ---- */
  let inViewport = true;
  let running = true;
  let rafId = 0;
  let afterDrawTimer = 0;
  let lastMs = 0;
  let perfAcc = 0;
  let perfFrames = 0;

  const isLoopActive = () => running && inViewport && !document.hidden;

  const stopLoop = () => {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(afterDrawTimer);
    rafId = 0;
    afterDrawTimer = 0;
    lastMs = 0;
  };

  const ensureLoopRunning = () => {
    if (!isLoopActive() || rafId || afterDrawTimer) return;
    lastMs = 0;
    scheduleNextFrame();
  };

  let io = /** @type {IntersectionObserver | null} */ (null);
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inViewport = entry.isIntersecting;
          if (inViewport) {
            ensureLoopRunning();
          } else {
            stopLoop();
          }
        });
      },
      { threshold: 0.03 }
    );
    io.observe(stage);
  }

  const onVisibilityChange = () => {
    if (isLoopActive()) ensureLoopRunning();
    else stopLoop();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  /** @param {Event} e */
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

  /* ---- Pre-allocated Loop Math Temporaries (Zero GC) ---- */
  const _unitZ = new Vector3(0, 0, 1);
  const _vOrbital = new Vector3();
  const _vNormal = new Vector3();
  const _vTargetPos = new Vector3();
  const _vCamDir = new Vector3();
  const _vLookPos = new Vector3();
  const _qTangent = new Quaternion();
  const _qTilt = new Quaternion();
  const _qFaceCam = new Quaternion();
  const _qInvGroup = new Quaternion();
  const _euler = new Euler();

  /** @param {() => void} cb */
  function afterDraw(cb) {
    if (!renderer) return;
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

  /** @param {number} ms */
  function tick(ms) {
    rafId = 0;
    if (!isLoopActive() || !renderer) {
      lastMs = 0;
      return;
    }

    if (!lastMs) lastMs = ms;
    const rawDt = (ms - lastMs) / 1000;
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));
    lastMs = ms;

    perfAcc += dt;
    perfFrames += 1;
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

    /* 1. Day/Night Atmosphere Blending */
    if (Math.abs(currentThemeBlend - targetThemeBlend) > 0.001) {
      currentThemeBlend = MathUtils.damp(currentThemeBlend, targetThemeBlend, 4.5, dt);
      CUR_COLORS.skyZenith.copy(NIGHT_COLORS.skyZenith).lerp(DAY_COLORS.skyZenith, currentThemeBlend);
      CUR_COLORS.skyMid.copy(NIGHT_COLORS.skyMid).lerp(DAY_COLORS.skyMid, currentThemeBlend);
      CUR_COLORS.skyHorizon.copy(NIGHT_COLORS.skyHorizon).lerp(DAY_COLORS.skyHorizon, currentThemeBlend);
      CUR_COLORS.sunColor.copy(NIGHT_COLORS.sunColor).lerp(DAY_COLORS.sunColor, currentThemeBlend);
      CUR_COLORS.cloudLit.copy(NIGHT_COLORS.cloudLit).lerp(DAY_COLORS.cloudLit, currentThemeBlend);
      CUR_COLORS.cloudShadow.copy(NIGHT_COLORS.cloudShadow).lerp(DAY_COLORS.cloudShadow, currentThemeBlend);
      CUR_COLORS.oceanDeep.copy(NIGHT_COLORS.oceanDeep).lerp(DAY_COLORS.oceanDeep, currentThemeBlend);
      CUR_COLORS.oceanMid.copy(NIGHT_COLORS.oceanMid).lerp(DAY_COLORS.oceanMid, currentThemeBlend);
      CUR_COLORS.oceanScatter.copy(NIGHT_COLORS.oceanScatter).lerp(DAY_COLORS.oceanScatter, currentThemeBlend);
      CUR_COLORS.foam.copy(NIGHT_COLORS.foam).lerp(DAY_COLORS.foam, currentThemeBlend);
      CUR_COLORS.sunDir.copy(NIGHT_COLORS.sunDir).lerp(DAY_COLORS.sunDir, currentThemeBlend).normalize();
      hemiLight.intensity = MathUtils.lerp(0.72, 1.35, currentThemeBlend);
      keyLight.intensity = MathUtils.lerp(1.15, 2.2, currentThemeBlend);
      fillLight.intensity = MathUtils.lerp(0.55, 0.85, currentThemeBlend);
    }

    skyUniforms.uTime.value = tSec;
    oceanUniforms.uTime.value = tSec;
    oceanUniforms.uArchiveGlow.value = focusedItem ? 0.95 : 0.65;

    /* 2. Camera */
    S.parallaxX = MathUtils.damp(S.parallaxX, S.targetParallaxX, 4.5, dt);
    S.parallaxY = MathUtils.damp(S.parallaxY, S.targetParallaxY, 4.5, dt);
    S.camDist = MathUtils.damp(S.camDist, S.targetCamDist, 6.2, dt);

    camera.position.set(
      S.parallaxX,
      0.4 - S.parallaxY * 0.6 + (S.camDist - 8.15) * 0.08,
      S.camDist
    );
    _vLookPos.set(S.parallaxX * 0.14, 0.34 + S.parallaxY * 0.12, 0);
    camera.lookAt(_vLookPos);
    camera.updateMatrixWorld(true);

    /* 3. Sphere Levitation & Chrome Rings */
    if (!reduceMotion) {
      archiveGroup.position.y = archiveCenterY + Math.sin(tSec * 0.55) * 0.1;
      for (const r of orbitRings) {
        r.mesh.rotation.z += r.speed * dt;
      }
    }

    if (S.goal) {
      S.rotY += MathUtils.damp(0, angleDiff(S.goal.y, S.rotY), 5.2, dt);
      S.rotX = MathUtils.damp(S.rotX, S.goal.x, 5.2, dt);
      if (Math.abs(angleDiff(S.goal.y, S.rotY)) < 0.002 && Math.abs(S.goal.x - S.rotX) < 0.002) {
        S.goal = null;
      }
    } else if (!S.drag) {
      S.rotY += S.velY;
      S.rotX = MathUtils.clamp(S.rotX + S.velX, -0.82, 0.72);
      const decay = Math.exp(-3.8 * dt);
      S.velY *= decay;
      S.velX *= decay;
      if (!reduceMotion && !focusedItem && Math.abs(S.velY) < 0.0005 && !S.hover) {
        S.rotY += 0.032 * dt;
      }
    }

    archiveGroup.rotation.set(S.rotX, S.rotY, 0);
    archiveGroup.updateMatrixWorld(true);
    _qInvGroup.copy(archiveGroup.quaternion).invert();

    _vCamDir.copy(camera.position).sub(archiveGroup.position).normalize();
    _vCamDir.applyQuaternion(_qInvGroup);
    _qFaceCam.copy(camera.quaternion).premultiply(_qInvGroup);

    /* 4. Update Curved Plates */
    for (const it of items) {
      if (!it.mesh) continue;
      const isFocused = focusedItem === it;
      const hasFocus = focusedItem !== null;
      const isHovered = S.hover === it;

      it.hover = MathUtils.damp(it.hover, isHovered ? 1 : 0, 10.0, dt);
      it.focus = MathUtils.damp(it.focus, isFocused ? 1 : 0, 5.6, dt);
      it.recede = MathUtils.damp(it.recede, hasFocus && !isFocused ? 1 : 0, 5.6, dt);

      const driftAngle = tSec * it.orbitSpeed + it.orbitPhase;
      const ox = Math.cos(driftAngle) * 0.07 * (1 - it.focus);
      const oy = Math.sin(driftAngle * 0.85) * 0.09 * (1 - it.focus);
      const oz = Math.sin(driftAngle) * 0.065 * (1 - it.focus);

      const radius = sphereBaseRadius + it.radialOffset * (1 - it.focus) + it.recede * 0.42;
      _vOrbital.copy(it.sphereDir).multiplyScalar(radius);
      _vOrbital.x += ox;
      _vOrbital.y += oy;
      _vOrbital.z += oz;

      _vTargetPos.copy(_vCamDir).multiplyScalar(sphereBaseRadius + 1.38);
      it.mesh.position.copy(_vOrbital).lerp(_vTargetPos, it.focus);

      _vNormal.copy(it.sphereDir).normalize();
      _qTangent.setFromUnitVectors(_unitZ, _vNormal);
      _euler.set(it.tiltX * (1 - it.focus), 0, it.tiltZ * (1 - it.focus));
      _qTilt.setFromEuler(_euler);
      it.mesh.quaternion.copy(_qTangent).multiply(_qTilt).slerp(_qFaceCam, 0.22 + 0.78 * it.focus);

      const scaleBoost = (1 + 0.06 * it.hover + 0.3 * it.focus) * (1 - 0.14 * it.recede);
      it.mesh.scale.set(it.width * scaleBoost, it.height * scaleBoost, 1);

      const u = it.mesh.material.uniforms;
      u.uLoaded.value = it.loaded ? MathUtils.clamp((ms - it.loadedAt) / 500, 0, 1) : 0;
      u.uAlpha.value = 1.0;
      u.uHover.value = it.hover;
      u.uFocus.value = it.focus;
      u.uRecede.value = it.recede;
    }

    renderer.render(scene, camera);
    scheduleNextFrame();
  }

  ensureLoopRunning();

  /* ---- Full Resource Disposal on Page Unload ---- */
  window.addEventListener(
    'pagehide',
    () => {
      running = false;
      stopLoop();
      resizeObserver.disconnect();
      io?.disconnect();
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('fv:themechange', onThemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      skyGeo.dispose();
      skyMat.dispose();
      oceanGeo.dispose();
      oceanMat.dispose();
      oceanDispTex.dispose();
      curvedPlane.dispose();
      panelMeshes.forEach((m) => m.material.dispose());
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      loadedTextures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer?.dispose();
    },
    { once: true }
  );
}
