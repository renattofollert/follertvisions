/* ==========================================================================
   FOLLERTVISIONS® — Landing Volumetric Sky Scene + /arte Portal Bubble
   - Three.js procedural sky dome & ray-marched volumetric clouds shader
   - Occupies the hero viewport on landing (/) while keeping typography legible
   - Preserves navigation links and floating /arte portal link
   ========================================================================== */

import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  ShaderMaterial,
  Vector3,
  BackSide,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  MathUtils,
} from 'three';

const BUBBLE_ID = 'arte-bubble';
const SKY_CANVAS_ID = 'arte-sky-canvas';
const ARTE_URL = '/arte';

function isLanding() {
  const path = window.location.pathname.toLowerCase();
  return !path.includes('arte') && !path.includes('archivo');
}

function injectStyles() {
  if (document.getElementById('arte-bubble-styles')) return;
  const style = document.createElement('style');
  style.id = 'arte-bubble-styles';
  style.textContent = `
    .arte-sky-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 0;
      pointer-events: none;
    }

    .hero-section.has-arte-sky {
      background-color: #7ab0d8;
    }

    .hero-section.has-arte-sky #hero-backdrop-img,
    .hero-section.has-arte-sky #hero-ambient-video {
      opacity: 0 !important;
      display: none !important;
      transition: opacity 480ms ease;
    }

    html .hero-section.has-arte-sky .hero-gradient-left,
    html.theme-day .hero-section.has-arte-sky .hero-gradient-left {
      background: linear-gradient(
        90deg,
        rgba(8, 22, 38, 0.28) 0%,
        rgba(8, 22, 38, 0.10) 28%,
        transparent 58%
      ) !important;
    }

    html .hero-section.has-arte-sky .hero-gradient-bottom,
    html.theme-day .hero-section.has-arte-sky .hero-gradient-bottom {
      background: linear-gradient(
        0deg,
        rgba(4, 15, 28, 0.42) 0%,
        rgba(4, 15, 28, 0.14) 22%,
        transparent 44%
      ) !important;
    }

    .hero-section.has-arte-sky .hero-logo-reveal {
      filter: drop-shadow(0 12px 34px rgba(6, 19, 34, 0.42));
    }

    .hero-section.has-arte-sky .hero-caption-reveal,
    .hero-section.has-arte-sky .hero-meta-reveal {
      color: rgba(247, 250, 252, 0.92) !important;
      text-shadow: 0 2px 12px rgba(6, 19, 34, 0.48);
    }

    .hero-section.has-arte-sky .hero-outline-word {
      opacity: 0.16;
    }

    body.has-arte-sky-header #site-header:not(.is-scrolled) {
      background: linear-gradient(180deg, rgba(6, 19, 34, 0.48) 0%, rgba(6, 19, 34, 0.14) 72%, transparent 100%);
      border-bottom-color: rgba(255, 255, 255, 0.16);
    }

    body.has-arte-sky-header #site-header:not(.is-scrolled) nav a,
    body.has-arte-sky-header #site-header:not(.is-scrolled) nav button {
      color: rgba(244, 248, 252, 0.9);
      text-shadow: 0 1px 8px rgba(6, 19, 34, 0.45);
    }

    .arte-bubble {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 45;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: min(20rem, calc(100vw - 3rem));
      padding: 0.82rem 1.25rem;
      color: #f6f8fa;
      background: rgba(8, 22, 38, 0.56);
      border: 1px solid rgba(255, 255, 255, 0.38);
      border-radius: 999px;
      box-shadow: 0 14px 36px rgba(6, 19, 34, 0.34);
      font-family: 'Syne', 'Inter', sans-serif;
      font-size: clamp(0.82rem, 2.4vw, 1rem);
      font-weight: 800;
      line-height: 1.15;
      text-align: center;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      will-change: transform;
      transition: color 180ms ease, border-color 180ms ease, background-color 180ms ease, box-shadow 180ms ease;
    }

    .arte-bubble:hover,
    .arte-bubble:focus-visible {
      color: #ffffff;
      background: rgba(224, 70, 30, 0.9);
      border-color: rgba(255, 255, 255, 0.72);
      box-shadow: 0 18px 44px rgba(224, 70, 30, 0.32);
    }

    .arte-bubble:focus-visible {
      outline: 2px solid #ff6a1a;
      outline-offset: 4px;
    }

    @media (max-width: 640px) {
      .arte-bubble {
        padding: 0.68rem 1rem;
        font-size: 0.78rem;
      }
    }
  `;
  document.head.appendChild(style);
}

/* ==========================================================================
   THREE.JS VOLUMETRIC SKY & DEEP OCEAN SCENE
   ========================================================================== */
const SKY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;

  vec3 gerstnerWave(
    vec2 pos,
    vec2 dir,
    float steepness,
    float wavelength,
    float speedScale,
    inout vec3 tangent,
    inout vec3 binormal
  ) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speedScale;
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * uTime);
    float a = steepness / k;

    tangent += vec3(
      -d.x * d.x * (steepness * sin(f)),
      d.x * (steepness * cos(f)),
      -d.x * d.y * (steepness * sin(f))
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sin(f)),
      d.y * (steepness * cos(f)),
      -d.y * d.y * (steepness * sin(f))
    );

    return vec3(
      d.x * (a * cos(f)),
      a * sin(f),
      d.y * (a * cos(f))
    );
  }

  void main() {
    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    vec2 xz = baseWorld.xz;

    float dist = length(xz);
    float damp = 1.0 - smoothstep(42.0, 170.0, dist);

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 offset = vec3(0.0);

    offset += gerstnerWave(xz, vec2(0.84, 0.54), 0.17 * damp, 24.0, 0.52, tangent, binormal);
    offset += gerstnerWave(xz, vec2(-0.46, 0.89), 0.13 * damp, 15.5, 0.58, tangent, binormal);
    offset += gerstnerWave(xz, vec2(0.26, -0.96), 0.09 * damp, 9.4, 0.64, tangent, binormal);
    offset += gerstnerWave(xz, vec2(-0.90, -0.44), 0.06 * damp, 5.4, 0.72, tangent, binormal);

    vec3 displaced = baseWorld.xyz + offset;
    vWorldPos = displaced;
    vNormalW = normalize(cross(binormal, tangent));
    vCrest = clamp(offset.y * 1.45, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uOceanDeep;
  uniform vec3 uOceanMid;
  uniform vec3 uOceanScatter;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uFoam;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.12);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float dist = length(vWorldPos.xz - cameraPosition.xz);
    float microFade = 1.0 - smoothstep(18.0, 110.0, dist);

    // Subtle surface capillary ripples
    vec2 ruv1 = vWorldPos.xz * 0.32 + vec2(uTime * 0.14, -uTime * 0.08);
    vec2 ruv2 = vWorldPos.xz * 0.78 + vec2(-uTime * 0.16, uTime * 0.11);
    float n1 = noise2(ruv1) - 0.5;
    float n2 = noise2(ruv2) - 0.5;
    vec3 N = normalize(vNormalW + vec3(n1 * 0.18 + n2 * 0.10, 0.0, n2 * 0.18 - n1 * 0.10) * microFade);

    // Schlick Fresnel sky reflection
    float NdotV = max(dot(N, V), 0.001);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 4.4);

    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.62, reflElev));
    float reflCloud = smoothstep(0.45, 0.76, noise2(R.xz / (reflElev + 0.25) * 1.3 + uTime * 0.02));
    skyRefl = mix(skyRefl, vec3(0.95, 0.97, 0.99), reflCloud * 0.24 * (1.0 - reflElev));

    // Deep dark navy ocean body & subtle crest scatter
    vec3 waterBody = mix(uOceanDeep, uOceanMid, 0.38 + 0.62 * vCrest);
    float scatter = pow(max(dot(V, -L + N * 0.45), 0.0), 3.0) * (0.20 + 0.80 * vCrest);
    waterBody += uOceanScatter * scatter * 0.55;

    vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.70, 0.0, 0.82));

    // Directional sun specular highlights
    vec3 H = normalize(L + V);
    float specTight = pow(max(dot(N, H), 0.0), 210.0) * 1.25;
    float specBroad = pow(max(dot(N, H), 0.0), 26.0) * 0.13;
    col += uSunColor * (specTight + specBroad);

    // Subtle organic whitecaps & foam lace along wave crests
    float foamNoise = noise2(vWorldPos.xz * 0.62 + vec2(uTime * 0.09, uTime * 0.05));
    float foamLace = noise2(vWorldPos.xz * 1.75 - vec2(uTime * 0.13, 0.0));
    float crestMask = smoothstep(0.50, 0.88, vCrest + (foamNoise - 0.48) * 0.42);
    float foam = crestMask * smoothstep(0.32, 0.76, foamLace) * microFade * 0.48;
    col = mix(col, uFoam, foam);

    // Infinite horizon atmospheric haze blend
    float fogFactor = 1.0 - exp(-pow(dist * 0.0078, 1.55));
    fogFactor = max(fogFactor, smoothstep(168.0, 216.0, dist));
    col = mix(col, uSkyHorizon, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSteps;
  uniform float uOctaves;
  uniform vec3 uSunDir;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShadow;
  varying vec3 vWorldPos;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);

    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);
    return mix(nxy0, nxy1, u.z);
  }

  float fbm3(vec3 p) {
    float sum = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uOctaves) break;
      sum += amp * noise3(p);
      p = p * 2.05 + vec3(17.1, 9.7, 13.3);
      amp *= 0.5;
    }
    return sum;
  }

  float sampleCloud(vec3 p, float heightFrac) {
    // Wind drift along XZ plane
    vec3 wind = vec3(uTime * 16.0, uTime * 0.4, uTime * 6.0);
    vec3 q = (p + wind) * vec3(0.0017, 0.0036, 0.0017);

    // Remap 3D value noise variance into sculpted cumulus billow shapes
    float n = fbm3(q);
    float shape = smoothstep(0.42, 0.67, n);

    // Vertical cumulus envelope: flatter condensation base, domed top
    float verticalMask = smoothstep(0.0, 0.18, heightFrac) * smoothstep(1.0, 0.42, heightFrac);
    float density = shape * verticalMask;

    if (density > 0.02) {
      float detail = fbm3(q * 3.1 + vec3(uTime * 0.02, 0.0, -uTime * 0.015));
      float erode = smoothstep(0.32, 0.72, detail);
      density = max(0.0, density - erode * 0.28 * (1.0 - heightFrac * 0.35));
    }
    return density;
  }

  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorldPos - ro);
    vec3 sunDir = normalize(uSunDir);

    // Expansive pale-blue sky gradient
    float h = clamp(rd.y, 0.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.26, h));
    sky = mix(sky, uSkyZenith, smoothstep(0.20, 0.86, h));

    // Natural sunlight glow & atmospheric Mie scatter
    float sunDot = max(dot(rd, sunDir), 0.0);
    float mieHalo = pow(sunDot, 8.0) * 0.16 + pow(sunDot, 52.0) * 0.32 + pow(sunDot, 360.0) * 0.75;
    sky += uSunColor * mieHalo;

    // Volumetric ray-marched cloud slab (altitude 110..390)
    if (rd.y > 0.01) {
      float cloudBase = 110.0;
      float cloudTop = 390.0;
      float tStart = max(0.0, (cloudBase - ro.y) / rd.y);
      float tEnd = min(2200.0, (cloudTop - ro.y) / rd.y);

      if (tEnd > tStart) {
        float marchSpan = tEnd - tStart;
        float stepCount = max(4.0, uSteps);
        float dt = marchSpan / stepCount;

        // Spatial dither prevents stepping bands without temporal noise
        float dither = hash12(gl_FragCoord.xy);
        float t = tStart + dt * dither;

        float transmittance = 1.0;
        vec3 cloudAccum = vec3(0.0);
        float forwardScatter = pow(sunDot, 5.0) * 0.45;

        for (int i = 0; i < 14; i++) {
          if (float(i) >= stepCount || transmittance < 0.025) break;

          vec3 p = ro + rd * t;
          float hFrac = clamp((p.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
          float dens = sampleCloud(p, hFrac);

          if (dens > 0.005) {
            // Directional sun self-shadowing tap
            vec3 sunSamplePos = p + sunDir * 52.0;
            float sunH = clamp((sunSamplePos.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
            float sunDens = sampleCloud(sunSamplePos, sunH);
            float lightTrans = exp(-sunDens * 2.1);

            // Height sky ambient + directional sun illumination + silver lining
            vec3 amb = mix(uCloudShadow, uSkyMid * 1.12, 0.25 + 0.65 * hFrac);
            vec3 lit = uCloudLit * (0.65 + 0.65 * lightTrans + forwardScatter * lightTrans);
            vec3 stepCol = mix(amb, lit, clamp(lightTrans * 0.78 + hFrac * 0.30, 0.0, 1.0));

            float alpha = 1.0 - exp(-dens * dt * 0.0085);
            cloudAccum += transmittance * stepCol * alpha;
            transmittance *= (1.0 - alpha);
          }

          t += dt;
        }

        // Atmospheric aerial perspective fade toward the horizon
        float horizonFade = exp(-tStart * 0.00048) * smoothstep(0.01, 0.12, rd.y);
        vec3 cloudFinal = cloudAccum + sky * transmittance;
        sky = mix(sky, cloudFinal, clamp(horizonFade, 0.0, 1.0));
      }
    }

    // Gentle luminous horizon haze seam
    float horizonBand = exp(-abs(rd.y) * 16.0);
    sky = mix(sky, uSkyHorizon, horizonBand * 0.38);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

function initVolumetricSkyScene() {
  if (!isLanding() || document.getElementById(SKY_CANVAS_ID)) return;

  const hero = document.querySelector('.hero-section');
  const backdropContainer = hero?.querySelector('.absolute.inset-0');
  if (!hero || !backdropContainer) return;

  const canvas = document.createElement('canvas');
  canvas.id = SKY_CANVAS_ID;
  canvas.className = 'arte-sky-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  backdropContainer.prepend(canvas);

  let renderer = null;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!renderer.getContext()) throw new Error('WebGL unavailable');
  } catch {
    canvas.remove();
    return;
  }

  const gl = renderer.getContext();
  let glRendererName = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    glRendererName = String((dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '');
  } catch {
    glRendererName = '';
  }
  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe/i.test(glRendererName);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  hero.classList.add('has-arte-sky');
  document.body.classList.add('has-arte-sky-header');

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new Scene();
  const camera = new PerspectiveCamera(54, 1, 0.5, 520);
  camera.position.set(0, 4.4, 0);

  const vecColor = (hex) =>
    new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

  const sunDir = new Vector3(0.42, 0.34, -0.84).normalize();
  const skyZenith = vecColor(0x5d99cb);
  const skyMid = vecColor(0xa1cae7);
  const skyHorizon = vecColor(0xe1ecf4);
  const sunColor = vecColor(0xfff5e3);

  const skyUniforms = {
    uTime: { value: 0 },
    uSteps: { value: isSoftwareGl ? 6.0 : 12.0 },
    uOctaves: { value: isSoftwareGl ? 3.0 : 4.0 },
    uSunDir: { value: sunDir },
    uSkyZenith: { value: skyZenith },
    uSkyMid: { value: skyMid },
    uSkyHorizon: { value: skyHorizon },
    uSunColor: { value: sunColor },
    uCloudLit: { value: vecColor(0xfcfdff) },
    uCloudShadow: { value: vecColor(0x88aac8) },
  };

  const skyGeo = new SphereGeometry(240, 32, 20);
  const skyMat = new ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: BackSide,
    depthWrite: false,
  });
  const skyMesh = new Mesh(skyGeo, skyMat);
  skyMesh.position.copy(camera.position);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -20;
  scene.add(skyMesh);

  const oceanSegs = isSoftwareGl ? 56 : 112;
  const oceanGeo = new PlaneGeometry(440, 440, oceanSegs, oceanSegs);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uOceanDeep: { value: vecColor(0x040f1c) },
    uOceanMid: { value: vecColor(0x0b2239) },
    uOceanScatter: { value: vecColor(0x163a57) },
    uSkyZenith: { value: skyZenith },
    uSkyHorizon: { value: skyHorizon },
    uSunColor: { value: sunColor },
    uFoam: { value: vecColor(0xdce8f0) },
  };
  const oceanMat = new ShaderMaterial({
    uniforms: oceanUniforms,
    vertexShader: OCEAN_VERT,
    fragmentShader: OCEAN_FRAG,
  });
  const oceanMesh = new Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -1.8, 0);
  oceanMesh.renderOrder = -10;
  scene.add(oceanMesh);

  let width = 1;
  let height = 1;
  const maxDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

  const applySize = () => {
    width = Math.max(1, hero.clientWidth);
    height = Math.max(1, hero.clientHeight);
    renderer.setPixelRatio(maxDpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  applySize();
  const resizeObserver = new ResizeObserver(applySize);
  resizeObserver.observe(hero);

  // Horizon framed cleanly in lower third so pale-blue sky & clouds occupy the majority (~65%+) above deep dark waves
  let targetYaw = 0;
  let targetPitch = 0.085;
  let curYaw = 0;
  let curPitch = 0.085;
  const lookTarget = new Vector3();

  const onPointerMove = (e) => {
    if (!finePointer || reduceMotion) return;
    targetYaw = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * -0.18;
    targetPitch = 0.085 + ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * -0.09;
  };
  if (finePointer) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  let inView = true;
  let running = true;
  let rafId = 0;
  let afterDrawTimer = 0;
  let lastMs = 0;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      inView = visible;
      if (visible && !reduceMotion && running) {
        lastMs = 0;
        scheduleNext();
      }
    },
    { threshold: 0.02 }
  );
  observer.observe(hero);

  const drawStaticFrame = () => {
    lookTarget.set(
      camera.position.x + Math.sin(curYaw) * 20.0,
      camera.position.y + Math.sin(curPitch) * 20.0,
      camera.position.z - Math.cos(curYaw) * 20.0
    );
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);
  };

  function scheduleNext() {
    if (!running || !inView || document.hidden || reduceMotion) return;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(afterDrawTimer);
    if (isSoftwareGl) {
      afterDrawTimer = window.setTimeout(() => {
        if (running && inView && !document.hidden) {
          rafId = window.requestAnimationFrame(tick);
        }
      }, 24);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function tick(ms) {
    if (!running || !inView || document.hidden) {
      lastMs = 0;
      return;
    }
    if (!lastMs) lastMs = ms;
    const dt = Math.min(0.05, Math.max(0.0001, (ms - lastMs) / 1000));
    lastMs = ms;

    const tSec = ms * 0.001;
    skyUniforms.uTime.value = tSec;
    oceanUniforms.uTime.value = tSec;
    curYaw = MathUtils.damp(curYaw, targetYaw, 3.2, dt);
    curPitch = MathUtils.damp(curPitch, targetPitch, 3.2, dt);

    lookTarget.set(
      camera.position.x + Math.sin(curYaw) * 20.0,
      camera.position.y + Math.sin(curPitch) * 20.0,
      camera.position.z - Math.cos(curYaw) * 20.0
    );
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);

    scheduleNext();
  }

  const onVisibilityChange = () => {
    lastMs = 0;
    if (!document.hidden && inView && !reduceMotion && running) {
      scheduleNext();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (reduceMotion) {
    drawStaticFrame();
  } else {
    rafId = window.requestAnimationFrame(tick);
  }

  window.addEventListener('pagehide', () => {
    running = false;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(afterDrawTimer);
    observer.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (finePointer) window.removeEventListener('pointermove', onPointerMove);
    skyGeo.dispose();
    skyMat.dispose();
    oceanGeo.dispose();
    oceanMat.dispose();
    renderer.dispose();
  });
}

/* ==========================================================================
   FLOATING /ARTE PORTAL BUBBLE & NAV INTEGRATION
   ========================================================================== */
function addBubble() {
  if (!isLanding() || document.getElementById(BUBBLE_ID)) return;
  const bubble = document.createElement('a');
  bubble.id = BUBBLE_ID;
  bubble.href = ARTE_URL;
  bubble.className = 'arte-bubble';
  bubble.setAttribute('aria-label', 'Ir a la página de arte: ¡También soy arte!');
  bubble.textContent = '¡También soy arte!';
  document.body.appendChild(bubble);
  initMotion(bubble);
}

function initMotion(bubble) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const padding = 18;

  const hero = document.querySelector('.hero-section') || document.body;
  let bounds = hero.getBoundingClientRect();
  let x = Math.max(16, bounds.left + bounds.width * 0.4);
  let y = Math.max(80, bounds.top + bounds.height * 0.65);

  if (prefersReduced) {
    bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    return;
  }

  let vx = 0.28;
  let vy = -0.08;

  const updateBounds = () => {
    bounds = hero.getBoundingClientRect();
  };
  window.addEventListener('resize', updateBounds, { passive: true });

  function frame() {
    if (!document.body.contains(bubble)) return;
    if (document.hidden) {
      requestAnimationFrame(frame);
      return;
    }
    const rect = bubble.getBoundingClientRect();
    const minX = padding;
    const maxX = Math.max(minX, window.innerWidth - rect.width - padding);
    const minY = 76;
    const maxY = Math.max(
      minY,
      (bounds.height > 0 ? Math.min(window.innerHeight, bounds.bottom) : window.innerHeight) - rect.height - padding
    );

    x += vx;
    y += vy;
    if (x <= minX || x >= maxX) {
      vx *= -1;
      x = Math.max(minX, Math.min(x, maxX));
    }
    if (y <= minY || y >= maxY) {
      vy *= -1;
      y = Math.max(minY, Math.min(y, maxY));
    }

    bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function addDesktopLink() {
  const nav = document.querySelector('nav[aria-label="Navegación principal"]');
  if (!nav || nav.querySelector('a[data-arte-link="true"]')) return;
  const link = document.createElement('a');
  link.href = ARTE_URL;
  link.dataset.arteLink = 'true';
  link.className = 'py-2 hover:text-[#FF6A1A] transition-colors duration-200 whitespace-nowrap shrink-0';
  link.textContent = 'Arte';
  const contacto = Array.from(nav.querySelectorAll('a')).find((item) => item.getAttribute('href') === '/#contacto');
  if (contacto && contacto.parentNode) {
    contacto.parentNode.insertBefore(link, contacto);
  } else {
    nav.appendChild(link);
  }
}

function addMobileLink() {
  const panel = document.getElementById('mobile-menu-panel');
  if (!panel || panel.querySelector('a[data-arte-mobile-link="true"]')) return;
  const link = document.createElement('a');
  link.href = ARTE_URL;
  link.dataset.arteMobileLink = 'true';
  link.className = 'mobile-nav-link min-h-[46px] flex items-center justify-between text-[#F4F4F0] hover:text-[#FF6A1A]';
  link.innerHTML = '<span>Arte</span><span class="font-mono text-xs text-[#FF6A1A] tabular-nums">04</span>';
  const contacto = Array.from(panel.querySelectorAll('a.mobile-nav-link')).find(
    (item) => item.getAttribute('href') === '/#contacto'
  );
  if (contacto && contacto.parentNode) {
    contacto.parentNode.insertBefore(link, contacto);
  } else {
    const container = panel.querySelector('.flex.flex-col') || panel;
    container.appendChild(link);
  }
}

function init() {
  if (!isLanding()) return;
  injectStyles();
  initVolumetricSkyScene();
  addBubble();
  addDesktopLink();
  addMobileLink();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
window.addEventListener('load', init);