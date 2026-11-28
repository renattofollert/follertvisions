/* ==========================================================================
   FOLLERTVISIONS® — GPU Ocean Displacement Map Shader & /arte Portal Module
   - Synthesizes a seamless periodic RGBA GPU displacement texture:
       R = multi-harmonic wave height
       G = dH/dx surface slope
       B = dH/dz surface slope
       A = crest compression / foam mask
   - Provides mobile- & desktop-optimized Three.js vertex/fragment shaders
     combining GPU texture displacement + Gerstner swells & lacy crest foam.
   - On landing (/), keeps the original dark reel hero intact and surfaces
     the /arte navigation link + floating portal bubble.
   ========================================================================== */

import {
  DataTexture,
  RGBAFormat,
  UnsignedByteType,
  RepeatWrapping,
  LinearFilter,
  ShaderMaterial,
  Vector3,
  BackSide,
} from 'three';

const BUBBLE_ID = 'arte-bubble';
const ARTE_URL = '/arte';

export function getOceanPerformanceProfile(isSoftwareGl = false) {
  const isCompact =
    typeof window !== 'undefined' &&
    (window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches);
  const reducedQuality = Boolean(isSoftwareGl || isCompact);
  return {
    isCompact,
    texSize: reducedQuality ? 128 : 256,
    oceanSegs: reducedQuality ? 72 : 152,
    quality: reducedQuality ? 0.0 : 1.0,
  };
}

export function getSkyPerformanceProfile(isSoftwareGl = false) {
  const isCompact =
    typeof window !== 'undefined' &&
    (window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches);
  if (isSoftwareGl) {
    return { isCompact, steps: 6.0, octaves: 3.0 };
  }
  if (isCompact) {
    return { isCompact, steps: 10.0, octaves: 3.0 };
  }
  return { isCompact, steps: 14.0, octaves: 4.0 };
}

/* ==========================================================================
   1. GPU OCEAN DISPLACEMENT MAP GENERATOR (SEAMLESS PERIODIC RGBA TEXTURE)
   ========================================================================== */
const OCEAN_HARMONICS = [
  { kx: 1, kz: 2, amp: 0.33, phase: 0.4 },
  { kx: -2, kz: 1, amp: 0.24, phase: 1.7 },
  { kx: 3, kz: -2, amp: 0.16, phase: 2.9 },
  { kx: -3, kz: -3, amp: 0.11, phase: 0.8 },
  { kx: 5, kz: 2, amp: 0.072, phase: 4.1 },
  { kx: -4, kz: 5, amp: 0.052, phase: 2.2 },
  { kx: 7, kz: -4, amp: 0.034, phase: 5.0 },
  { kx: -6, kz: 7, amp: 0.024, phase: 3.4 },
  { kx: 11, kz: 6, amp: 0.015, phase: 1.1 },
  { kx: -9, kz: 10, amp: 0.012, phase: 4.7 },
];

export function createOceanDisplacementTexture({ size } = {}) {
  const { texSize } = getOceanPerformanceProfile();
  const res = size || texSize;
  const data = new Uint8Array(res * res * 4);
  const twoPi = Math.PI * 2;

  for (let y = 0; y < res; y++) {
    const v = y / res;
    for (let x = 0; x < res; x++) {
      const u = x / res;
      let h = 0;
      let dx = 0;
      let dz = 0;
      let pinch = 0;

      for (let i = 0; i < OCEAN_HARMONICS.length; i++) {
        const w = OCEAN_HARMONICS[i];
        const arg = twoPi * (w.kx * u + w.kz * v) + w.phase;
        const s = Math.sin(arg);
        const c = Math.cos(arg);
        const crestSharp = s + 0.24 * Math.sin(2 * arg);
        const dCrest = c + 0.48 * Math.cos(2 * arg);

        h += w.amp * crestSharp;
        dx += w.amp * w.kx * dCrest;
        dz += w.amp * w.kz * dCrest;
        pinch += w.amp * Math.max(0, s);
      }

      // High-frequency cellular lace modulation baked into Alpha for zero-loop GPU foam
      const bubbleCell =
        0.5 +
        0.28 * Math.sin(twoPi * (8 * u - 5 * v) + 0.6) * Math.cos(twoPi * (5 * u + 9 * v) + 1.4) +
        0.22 * Math.sin(twoPi * (13 * u + 11 * v) + 2.3);
      const foamRaw = Math.pow(Math.max(0, pinch * 1.18), 1.35) * (0.45 + 0.55 * Math.max(0, bubbleCell));

      const normH = Math.max(0, Math.min(255, Math.round((Math.max(-1, Math.min(1, h * 0.85)) * 0.5 + 0.5) * 255)));
      const normDx = Math.max(0, Math.min(255, Math.round((Math.max(-1, Math.min(1, dx * 0.26)) * 0.5 + 0.5) * 255)));
      const normDz = Math.max(0, Math.min(255, Math.round((Math.max(-1, Math.min(1, dz * 0.26)) * 0.5 + 0.5) * 255)));
      const foamVal = Math.max(0, Math.min(255, Math.round(Math.min(1, foamRaw) * 255)));

      const idx = (y * res + x) * 4;
      data[idx] = normH;
      data[idx + 1] = normDx;
      data[idx + 2] = normDz;
      data[idx + 3] = foamVal;
    }
  }

  const tex = new DataTexture(data, res, res, RGBAFormat, UnsignedByteType);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/* ==========================================================================
   2. GPU DISPLACEMENT-DRIVEN OCEAN SHADERS (MOBILE & DESKTOP OPTIMIZED)
   ========================================================================== */
export const OCEAN_GPU_VERT = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uDispMap;
  uniform float uQuality;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;
  varying float vFoamEnergy;

  vec3 gerstnerWave(
    vec2 pos,
    vec2 dir,
    float steepness,
    float wavelength,
    float speedScale,
    inout vec3 tangent,
    inout vec3 binormal,
    inout float compression
  ) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.81 / k) * speedScale;
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * uTime);
    float sinF = sin(f);
    float cosF = cos(f);
    float a = steepness / k;

    tangent += vec3(
      -d.x * d.x * (steepness * sinF),
      d.x * (steepness * cosF),
      -d.x * d.y * (steepness * sinF)
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sinF),
      d.y * (steepness * cosF),
      -d.y * d.y * (steepness * sinF)
    );
    compression += steepness * sinF;

    return vec3(d.x * (a * cosF), a * sinF, d.y * (a * cosF));
  }

  void main() {
    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    vec2 xz = baseWorld.xz;

    float dist = length(xz);
    float damp = 1.0 - smoothstep(28.0, 128.0, dist);
    float swellSet = 0.80 + 0.24 * sin(xz.x * 0.045 + xz.y * 0.032 - uTime * 0.28);

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 offset = vec3(0.0);
    float compression = 0.0;

    float d = damp * swellSet;
    offset += gerstnerWave(xz, vec2(0.86, 0.51), 0.22 * d, 21.5, 0.50, tangent, binormal, compression);
    offset += gerstnerWave(xz, vec2(-0.48, 0.88), 0.18 * d, 13.8, 0.56, tangent, binormal, compression);
    offset += gerstnerWave(xz, vec2(0.32, -0.95), 0.14 * d, 8.6, 0.62, tangent, binormal, compression);
    offset += gerstnerWave(xz, vec2(-0.92, -0.39), 0.10 * d, 5.2, 0.70, tangent, binormal, compression);

    // GPU displacement map lookup for organic secondary swell & horizontal crest pinching
    vec2 uvA = xz * 0.038 + vec2(uTime * 0.018, -uTime * 0.012);
    vec4 dispA = texture2D(uDispMap, uvA);
    float mapH = (dispA.r * 2.0 - 1.0) * 0.26 * damp;
    vec2 mapSlope = (dispA.gb * 2.0 - 1.0) * 0.28 * damp;
    float mapFoam = dispA.a;

    if (uQuality > 0.5) {
      offset += gerstnerWave(xz, vec2(0.64, 0.77), 0.072 * damp, 3.3, 0.78, tangent, binormal, compression);
      vec2 uvB = mat2(0.82, -0.57, 0.57, 0.82) * xz * 0.068 + vec2(-uTime * 0.022, uTime * 0.016);
      vec4 dispB = texture2D(uDispMap, uvB);
      mapH += (dispB.r * 2.0 - 1.0) * 0.14 * damp;
      mapSlope += (dispB.gb * 2.0 - 1.0) * 0.18 * damp;
      mapFoam = mix(mapFoam, dispB.a, 0.42);
    }

    offset.xz -= mapSlope * 0.14 * damp;
    offset.y += mapH;
    vec3 displaced = baseWorld.xyz + offset;
    vec3 geomN = normalize(cross(binormal, tangent));
    vNormalW = normalize(geomN + vec3(-mapSlope.x, 0.0, -mapSlope.y));
    vWorldPos = displaced;
    vCrest = clamp(offset.y * 1.65 + 0.18, 0.0, 1.0);
    vFoamEnergy = clamp(compression * 0.65 + vCrest * 0.36 + mapFoam * 0.34, 0.0, 1.45);

    gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
  }
`;

export const OCEAN_GPU_FRAG = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uDispMap;
  uniform float uQuality;
  uniform vec3 uSunDir;
  uniform vec3 uOceanDeep;
  uniform vec3 uOceanMid;
  uniform vec3 uOceanScatter;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uFoam;
  uniform float uArchiveGlow;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;
  varying float vFoamEnergy;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float dist = length(vWorldPos.xz - cameraPosition.xz);
    float microFade = 1.0 - smoothstep(10.0, 74.0, dist);
    float fineFade = 1.0 - smoothstep(6.0, 34.0, dist);
    float foamFade = microFade * (1.0 - smoothstep(18.0, 68.0, dist) * 0.55);

    // Sample GPU displacement map for crisp multi-scale capillary micro-normals & foam lace
    vec2 mUv1 = vWorldPos.xz * 0.13 + vec2(uTime * 0.032, -uTime * 0.021);
    vec2 mUv2 = (mat2(0.84, -0.54, 0.54, 0.84) * vWorldPos.xz) * 0.34 + vec2(-uTime * 0.044, uTime * 0.028);
    vec4 tex1 = texture2D(uDispMap, mUv1);
    vec4 tex2 = texture2D(uDispMap, mUv2);

    vec2 microSlope = (tex1.gb * 2.0 - 1.0) * 0.32 + (tex2.gb * 2.0 - 1.0) * 0.24;
    float foamWeb = smoothstep(0.18, 0.72, tex1.a * tex2.a * 1.65);

    if (uQuality > 0.5) {
      vec2 mUv3 = (mat2(-0.62, -0.78, 0.78, -0.62) * vWorldPos.xz) * 0.78 + vec2(uTime * 0.056, uTime * 0.038);
      vec4 tex3 = texture2D(uDispMap, mUv3);
      microSlope += (tex3.gb * 2.0 - 1.0) * 0.18 * fineFade;
      foamWeb = mix(foamWeb, foamWeb * smoothstep(0.16, 0.76, tex3.a), 0.38);
    }

    vec3 N = normalize(vNormalW + vec3(-microSlope.x, 0.0, -microSlope.y) * microFade);

    float NdotV = clamp(dot(N, V), 0.001, 0.9999);
    float fresnel = 0.024 + 0.976 * pow(1.0 - NdotV, 4.5);

    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.58, reflElev));
    skyRefl += uSunColor * pow(max(dot(R, L), 0.0001), 10.0) * 0.26;
    float reflCloudSample = texture2D(uDispMap, R.xz / (reflElev + 0.22) * 0.22 + vec2(uTime * 0.012, uTime * 0.005)).r;
    float reflCloudMask = smoothstep(0.48, 0.80, reflCloudSample) * (1.0 - reflElev * 0.72);
    skyRefl = mix(skyRefl, mix(uFoam, uSunColor, 0.12), reflCloudMask * 0.28);

    vec3 waterBody = mix(uOceanDeep, uOceanMid, 0.30 + 0.70 * vCrest);
    float backScatter = pow(max(dot(V, -L + N * 0.52), 0.0001), 3.4) * (0.16 + 0.84 * vCrest);
    waterBody += uOceanScatter * (backScatter * 0.68 + max(0.0, N.y) * vCrest * 0.14);

    float underShadow = exp(-dot(vWorldPos.xz, vWorldPos.xz) * 0.042) * (0.42 + 0.12 * uArchiveGlow);
    waterBody *= 1.0 - underShadow * 0.46;

    vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.68, 0.0, 0.84));

    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0001);
    float spec = pow(NdotH, 320.0) * 2.45 + pow(NdotH, 52.0) * 0.42 + pow(NdotH, 12.0) * 0.095;
    col += uSunColor * spec * (1.0 - underShadow * 0.32);

    // Subtle GPU-textured lacy crest foam + leeward wind streaks (distance-antialiased)
    float crestTrigger = smoothstep(0.72, 1.18, vFoamEnergy + (foamWeb - 0.42) * 0.28);
    float crestFoam = crestTrigger * (0.32 + 0.68 * foamWeb) * foamFade * 0.52;
    float windStreaks = smoothstep(0.66, 0.90, tex2.r) * smoothstep(0.38, 0.88, vCrest) * fineFade * 0.13;

    float totalFoam = clamp(crestFoam + windStreaks, 0.0, 0.62);
    vec3 foamLit = mix(uOceanScatter * 1.35 + 0.12, uFoam, 0.62 + 0.38 * max(dot(N, L), 0.0));
    col = mix(col, foamLit, totalFoam);

    float fogFactor = 1.0 - exp(-pow(max(dist * 0.0108, 0.0001), 1.65));
    fogFactor = max(fogFactor, smoothstep(86.0, 132.0, dist));
    vec3 horizonMist = mix(uSkyHorizon, uSunColor * 0.96, pow(max(dot(normalize(vWorldPos - cameraPosition), L), 0.0001), 4.5) * 0.34);
    col = mix(col, horizonMist, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createOceanShaderMaterial({
  sunDir = new Vector3(0.48, 0.24, -0.84).normalize(),
  oceanDeep = new Vector3(0.016, 0.051, 0.094),
  oceanMid = new Vector3(0.043, 0.125, 0.204),
  oceanScatter = new Vector3(0.086, 0.255, 0.361),
  skyZenith = new Vector3(0.271, 0.427, 0.600),
  skyHorizon = new Vector3(0.827, 0.867, 0.886),
  sunColor = new Vector3(1.0, 0.953, 0.863),
  foam = new Vector3(0.914, 0.937, 0.957),
  quality,
  dispTexture = null,
} = {}) {
  const profile = getOceanPerformanceProfile();
  const tex = dispTexture || createOceanDisplacementTexture({ size: profile.texSize });
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDispMap: { value: tex },
      uQuality: { value: quality ?? profile.quality },
      uSunDir: { value: sunDir },
      uOceanDeep: { value: oceanDeep },
      uOceanMid: { value: oceanMid },
      uOceanScatter: { value: oceanScatter },
      uSkyZenith: { value: skyZenith },
      uSkyHorizon: { value: skyHorizon },
      uSunColor: { value: sunColor },
      uFoam: { value: foam },
      uArchiveGlow: { value: 0.6 },
    },
    vertexShader: OCEAN_GPU_VERT,
    fragmentShader: OCEAN_GPU_FRAG,
  });
}

/* ==========================================================================
   3. LAYERED PROCEDURAL VOLUMETRIC SKY SHADERS (DEPTH, SCROLL & OPACITY)
   ========================================================================== */
export const SKY_LAYERED_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SKY_LAYERED_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSteps;
  uniform float uOctaves;
  uniform vec3 uSunDir;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShadow;
  uniform vec3 uSunColor;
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

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    float n000 = hash13(i);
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

    return mix(mix(nx00, nx10, u.y), mix(nx01, nx11, u.y), u.z);
  }

  float fbm3(vec3 p) {
    float sum = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uOctaves) break;
      sum += amp * noise3(p);
      p = p * 2.06 + vec3(17.1, 9.7, 13.3);
      amp *= 0.49;
    }
    return sum;
  }

  float fbm2(vec2 p) {
    float sum = 0.0;
    float amp = 0.54;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uOctaves) break;
      sum += amp * noise2(p);
      p = rot * p * 2.08 + vec2(11.3, 7.9);
      amp *= 0.5;
    }
    return sum;
  }

  float ign(vec2 fragCoord) {
    return fract(52.9829189 * fract(dot(fragCoord, vec2(0.06711056, 0.00583715))));
  }

  float hgPhase(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.1415926 * pow(max(0.05, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
  }

  // Layer 3 (Mid-High Altocumulus Veil): faster cross-wind speed & soft diffuse density
  float sampleAltocumulus(vec3 p, float hFrac) {
    vec3 windMid = vec3(uTime * 17.5 - 240.0, 0.0, -uTime * 6.4 + 130.0);
    vec3 q = (p + windMid) * vec3(0.00125, 0.0052, 0.00145);
    float n = fbm3(q + vec3(3.4, 0.0, -2.1));
    float shape = smoothstep(0.49, 0.75, n);
    float profile = smoothstep(0.0, 0.28, hFrac) * smoothstep(1.0, 0.42, hFrac);
    return shape * profile * 0.58;
  }

  // Layer 2 (Primary Sculpted Cumulus Towers): steady coastal drift & crisp volumetric billowing
  float sampleCumulus(vec3 p, float hFrac) {
    vec3 windMain = vec3(uTime * 9.0 + 180.0, uTime * 0.14, uTime * 3.2 - 95.0);
    vec3 q = (p + windMain) * vec3(0.00185, 0.0042, 0.00185);
    float baseN = fbm3(q);
    float billow = 1.0 - abs(noise3(q * 1.45) * 2.0 - 1.0);
    float macro = mix(baseN, billow, 0.25);

    float shape = smoothstep(0.45, 0.70, macro);
    float profile = smoothstep(0.0, 0.18, hFrac) * smoothstep(1.0, 0.34, hFrac);
    float dens = shape * profile;

    if (dens > 0.015) {
      float detail = fbm3(q * 3.25 + vec3(uTime * 0.014, 0.0, -uTime * 0.01));
      float erode = smoothstep(0.32, 0.76, detail);
      dens = max(0.0, dens - erode * 0.29 * (1.0 - hFrac * 0.34));
    }
    return dens;
  }

  // Layer 1 (Low Foreground Sea-Breeze Scud/Mist): slowest foreground drift & gentle opacity
  float sampleLowScud(vec3 p, float hFrac) {
    vec3 windFore = vec3(uTime * 4.4 - 60.0, 0.0, uTime * 1.5 + 45.0);
    vec3 q = (p + windFore) * vec3(0.0024, 0.0075, 0.0024);
    float n = fbm3(q + vec3(-1.8, 0.4, 2.7));
    float wisps = smoothstep(0.54, 0.80, n);
    float profile = smoothstep(0.0, 0.32, hFrac) * smoothstep(1.0, 0.26, hFrac);
    return wisps * profile * 0.42;
  }

  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorldPos - ro);
    vec3 sunDir = normalize(uSunDir);

    // Coastal daylight sky dome gradient (zenith -> mid cerulean -> pale horizon)
    float h = clamp(rd.y, 0.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, h));
    sky = mix(sky, uSkyZenith, smoothstep(0.16, 0.76, h));

    // Warm Mie scatter halo & crisp solar disk
    float sunDot = max(dot(rd, sunDir), 0.0001);
    float mieScatter = pow(sunDot, 4.5) * 0.24 + pow(sunDot, 28.0) * 0.32 + pow(sunDot, 240.0) * 0.72;
    sky += uSunColor * mieScatter;

    float dither = ign(gl_FragCoord.xy);
    float forwardPhase = mix(hgPhase(sunDot, 0.56), 0.22, 0.35);

    if (rd.y > 0.005) {
      // --- LAYER 4 (Highest Canopy ~580m): Fast jetstream cirrus wisps (opacity ~0.28) ---
      float tCirrus = (580.0 - ro.y) / max(0.012, rd.y);
      if (tCirrus > 0.0 && tCirrus < 3900.0) {
        vec2 cUv = (ro.xz + rd.xz * tCirrus + vec2(uTime * 28.0, uTime * 9.5)) * vec2(0.00054, 0.00115);
        float cStreak = fbm2(cUv + fbm2(cUv * 1.9) * 0.45);
        float cirrusDens = smoothstep(0.53, 0.80, cStreak) * smoothstep(0.01, 0.16, rd.y) * exp(-tCirrus * 0.00028);
        vec3 cirrusCol = mix(uCloudLit, uSunColor, 0.18 + pow(sunDot, 3.0) * 0.36);
        cirrusCol = mix(cirrusCol, uSkyMid * 1.08, 0.16);
        sky = mix(sky, cirrusCol, clamp(cirrusDens * 0.28, 0.0, 0.32));
      }

      // --- LAYER 3 (Mid-High Altocumulus 320..445m): Medium-fast cross-wind, translucent opacity (~0.58) ---
      float midBase = 320.0;
      float midTop = 445.0;
      float mStart = max(0.0, (midBase - ro.y) / rd.y);
      float mEnd = min(2450.0, (midTop - ro.y) / rd.y);
      if (mEnd > mStart) {
        float midSteps = max(3.0, floor(uSteps * 0.42));
        float mDt = (mEnd - mStart) / midSteps;
        float mt = mStart + mDt * dither;
        float mTrans = 1.0;
        vec3 mAccum = vec3(0.0);

        for (int i = 0; i < 6; i++) {
          if (float(i) >= midSteps || mTrans < 0.05) break;
          vec3 p = ro + rd * mt;
          float hFrac = clamp((p.y - midBase) / (midTop - midBase), 0.0, 1.0);
          float dens = sampleAltocumulus(p, hFrac);
          if (dens > 0.01) {
            vec3 lit = mix(mix(uCloudShadow, uSkyMid, 0.25), mix(uCloudLit, uSunColor, 0.24), 0.56 + 0.44 * hFrac);
            lit += uSunColor * forwardPhase * 0.30;
            // Atmospheric depth tinting blends mid layer gently into sky air column
            float midDepthFade = 1.0 - exp(-mt * 0.00038);
            lit = mix(lit, mix(uSkyMid, uSkyHorizon, 0.52), clamp(midDepthFade * 0.55, 0.0, 0.65));
            float alpha = 1.0 - exp(-dens * mDt * 0.0052);
            mAccum += mTrans * lit * alpha;
            mTrans *= (1.0 - alpha);
          }
          mt += mDt;
        }
        float midOpacity = 0.58 * exp(-mStart * 0.00040) * smoothstep(0.005, 0.09, rd.y);
        vec3 midFinal = mAccum + sky * mTrans;
        sky = mix(sky, midFinal, clamp(midOpacity, 0.0, 0.65));
      }

      // --- LAYER 2 (Primary Cumulus Towers 118..272m): Steady drift, rich sculpted opacity (~0.92) ---
      float cloudBase = 118.0;
      float cloudTop = 272.0;
      float tStart = max(0.0, (cloudBase - ro.y) / rd.y);
      float tEnd = min(2150.0, (cloudTop - ro.y) / rd.y);

      if (tEnd > tStart) {
        float marchSpan = tEnd - tStart;
        float stepCount = max(6.0, uSteps);
        float dt = marchSpan / stepCount;
        float t = tStart + dt * dither;

        float transmittance = 1.0;
        vec3 cloudAccum = vec3(0.0);

        for (int i = 0; i < 14; i++) {
          if (float(i) >= stepCount || transmittance < 0.025) break;

          vec3 p = ro + rd * t;
          float hFrac = clamp((p.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
          float dens = sampleCumulus(p, hFrac);

          if (dens > 0.005) {
            vec3 sunSamplePos = p + sunDir * 44.0;
            float sunH = clamp((sunSamplePos.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
            float sunDens = sampleCumulus(sunSamplePos, sunH);
            float lightTrans = exp(-sunDens * 2.45);
            float powder = 1.0 - exp(-dens * 3.8);

            vec3 amb = mix(uCloudShadow, uSkyMid * 1.12, 0.24 + 0.60 * hFrac);
            vec3 lit = mix(uCloudLit, uSunColor, 0.24) * (0.70 + 0.65 * lightTrans + forwardPhase * lightTrans * 1.35);
            vec3 stepCol = mix(amb, lit, clamp(lightTrans * 0.78 + hFrac * 0.26, 0.0, 1.0));
            stepCol = mix(stepCol, stepCol * 1.14, powder * lightTrans * 0.35);

            float aerialTint = 1.0 - exp(-t * 0.00050);
            stepCol = mix(stepCol, mix(uSkyHorizon, uSunColor, 0.14), clamp(aerialTint * 0.70, 0.0, 0.85));

            float alpha = 1.0 - exp(-dens * dt * 0.0098);
            cloudAccum += transmittance * stepCol * alpha;
            transmittance *= (1.0 - alpha);
          }
          t += dt;
        }

        float horizonFade = 0.92 * exp(-tStart * 0.00044) * smoothstep(0.005, 0.088, rd.y);
        vec3 cloudFinal = cloudAccum + sky * transmittance;
        sky = mix(sky, cloudFinal, clamp(horizonFade, 0.0, 0.94));
      }

      // --- LAYER 1 (Low Sea-Breeze Mist/Scud 44..98m): Slowest foreground parallax, delicate opacity (~0.34) ---
      float lowBase = 44.0;
      float lowTop = 98.0;
      float lStart = max(0.0, (lowBase - ro.y) / rd.y);
      float lEnd = min(1350.0, (lowTop - ro.y) / rd.y);
      if (lEnd > lStart) {
        float lowSteps = max(2.0, floor(uSteps * 0.25));
        float lDt = (lEnd - lStart) / lowSteps;
        float lt = lStart + lDt * dither;
        float lTrans = 1.0;
        vec3 lAccum = vec3(0.0);

        for (int i = 0; i < 4; i++) {
          if (float(i) >= lowSteps || lTrans < 0.08) break;
          vec3 p = ro + rd * lt;
          float hFrac = clamp((p.y - lowBase) / (lowTop - lowBase), 0.0, 1.0);
          float dens = sampleLowScud(p, hFrac);
          if (dens > 0.01) {
            vec3 mistCol = mix(uCloudShadow * 1.08, mix(uCloudLit, uSkyHorizon, 0.35), 0.55 + 0.45 * hFrac);
            mistCol += uSunColor * forwardPhase * 0.22;
            float alpha = 1.0 - exp(-dens * lDt * 0.0046);
            lAccum += lTrans * mistCol * alpha;
            lTrans *= (1.0 - alpha);
          }
          lt += lDt;
        }
        float lowOpacity = 0.34 * exp(-lStart * 0.00075) * smoothstep(0.008, 0.11, rd.y);
        vec3 lowFinal = lAccum + sky * lTrans;
        sky = mix(sky, lowFinal, clamp(lowOpacity, 0.0, 0.36));
      }
    }

    // Coastal atmospheric mist band sitting seamlessly over the ocean horizon
    float horizonBand = exp(-abs(rd.y) * 16.5);
    vec3 horizonGlow = mix(uSkyHorizon, uSunColor * 0.96, pow(sunDot, 4.0) * 0.36);
    sky = mix(sky, horizonGlow, horizonBand * 0.58);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSkyShaderMaterial({
  sunDir = new Vector3(0.48, 0.24, -0.84).normalize(),
  skyZenith = new Vector3(0.271, 0.427, 0.600),
  skyMid = new Vector3(0.482, 0.631, 0.773),
  skyHorizon = new Vector3(0.827, 0.867, 0.886),
  cloudLit = new Vector3(0.973, 0.965, 0.941),
  cloudShadow = new Vector3(0.525, 0.604, 0.686),
  sunColor = new Vector3(1.0, 0.953, 0.863),
  steps,
  octaves,
} = {}) {
  const profile = getSkyPerformanceProfile();
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSteps: { value: steps ?? profile.steps },
      uOctaves: { value: octaves ?? profile.octaves },
      uSunDir: { value: sunDir },
      uSkyZenith: { value: skyZenith },
      uSkyMid: { value: skyMid },
      uSkyHorizon: { value: skyHorizon },
      uCloudLit: { value: cloudLit },
      uCloudShadow: { value: cloudShadow },
      uSunColor: { value: sunColor },
    },
    vertexShader: SKY_LAYERED_VERT,
    fragmentShader: SKY_LAYERED_FRAG,
    side: BackSide,
    depthWrite: false,
  });
}

/* ==========================================================================
   4. LANDING PORTAL BUBBLE & NAV INTEGRATION (ONLY ON /, ZERO HOME OCEAN)
   ========================================================================== */
function isLanding() {
  const path = window.location.pathname.toLowerCase();
  return !path.includes('arte') && !path.includes('archivo');
}

function injectStyles() {
  if (document.getElementById('arte-bubble-styles')) return;
  const style = document.createElement('style');
  style.id = 'arte-bubble-styles';
  style.textContent = `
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
      color: #f4f4f0;
      background: rgba(17, 17, 17, 0.78);
      border: 1px solid rgba(244, 244, 240, 0.24);
      border-radius: 999px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35);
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
      color: #080808;
      background: #ff6a1a;
      border-color: #ff6a1a;
      box-shadow: 0 18px 44px rgba(255, 106, 26, 0.28);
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
  const label = document.createElement('span');
  label.textContent = 'Arte';
  const num = document.createElement('span');
  num.className = 'font-mono text-xs text-[#FF6A1A] tabular-nums';
  num.textContent = '04';
  link.append(label, num);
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