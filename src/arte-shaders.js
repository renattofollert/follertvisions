/* ==========================================================================
   FOLLERT CREATIONS — The Floating Archive
   Custom GLSL shaders calibrated for natural coastal daylight cinema look:
   1. Sky Dome: cerulean-slate zenith, pale coastal horizon & ray-marched 3D
      sunlit cumulus clouds with multi-scattering & warm-silver undersides
   2. Living Ocean: dark slate-navy choppy Gerstner waves, Fresnel sky
      reflections, intense golden-silver solar glitter path & crisp foam crests
   3. Archival Fragments: curved physical photographic plates with directional
      sunlight, subtle archival edge catchlight & focus depth
   ========================================================================== */

export const PALETTE = {
  skyZenith: 0x456d99,
  skyMid: 0x7ba1c5,
  skyHorizon: 0xd3dde2,
  sunColor: 0xfff3dc,
  cloudLit: 0xf8f6f0,
  cloudShadow: 0x869aaf,
  oceanDeep: 0x040d18,
  oceanMid: 0x0b2034,
  oceanScatter: 0x16415c,
  foam: 0xe9eff4,
  accent: 0xd9381e,
};

export { SKY_LAYERED_VERT as skyVert, SKY_LAYERED_FRAG as skyFrag } from './arte-bubble.js';

export const oceanVert = /* glsl */ `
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

    return vec3(
      d.x * (a * cosF),
      a * sinF,
      d.y * (a * cosF)
    );
  }

  void main() {
    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    vec2 xz = baseWorld.xz;

    float dist = length(xz);
    float damp = 1.0 - smoothstep(28.0, 128.0, dist);
    // Natural oceanic swell-set grouping (waves build in sets rather than uniform grid)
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

    // GPU displacement map lookup for secondary swell interference & horizontal crest pinch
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
    vWorldPos = displaced;
    vNormalW = normalize(geomN + vec3(-mapSlope.x, 0.0, -mapSlope.y));
    vCrest = clamp(offset.y * 1.65 + 0.18, 0.0, 1.0);
    vFoamEnergy = clamp(compression * 0.65 + vCrest * 0.36 + mapFoam * 0.34, 0.0, 1.45);

    gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
  }
`;

export const oceanFrag = /* glsl */ `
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

    // GPU displacement map texture lookups for multi-scale capillary micro-normals & foam lace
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

    // Schlick Fresnel (F0 = 0.024 for seawater)
    float NdotV = clamp(dot(N, V), 0.001, 0.9999);
    float fresnel = 0.024 + 0.976 * pow(1.0 - NdotV, 4.5);

    // Sky & moving cloud reflection sampled along reflected view vector
    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.58, reflElev));
    float reflSun = pow(max(dot(R, L), 0.0001), 10.0);
    skyRefl += uSunColor * reflSun * 0.26;
    float reflCloudSample = texture2D(uDispMap, R.xz / (reflElev + 0.22) * 0.22 + vec2(uTime * 0.012, uTime * 0.005)).r;
    float reflCloudMask = smoothstep(0.48, 0.80, reflCloudSample) * (1.0 - reflElev * 0.72);
    skyRefl = mix(skyRefl, mix(uFoam, uSunColor, 0.12), reflCloudMask * 0.28);

    // Deep abyssal troughs & backlit translucent sea-green/slate crest scatter
    vec3 waterBody = mix(uOceanDeep, uOceanMid, 0.30 + 0.70 * vCrest);
    float backScatter = pow(max(dot(V, -L + N * 0.52), 0.0001), 3.4) * (0.16 + 0.84 * vCrest);
    float topScatter = max(0.0, N.y) * vCrest * 0.14;
    waterBody += uOceanScatter * (backScatter * 0.68 + topScatter);

    // Soft oceanic shadow pool beneath the floating sculpture
    float underShadow = exp(-dot(vWorldPos.xz, vWorldPos.xz) * 0.042) * (0.42 + 0.12 * uArchiveGlow);
    waterBody *= 1.0 - underShadow * 0.46;

    vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.68, 0.0, 0.84));

    // Dual-lobe solar specular path: sharp sunlit water facets + warm silver sheen
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0001);
    float specSparkle = pow(NdotH, 320.0) * 2.45;
    float specGlint = pow(NdotH, 52.0) * 0.42;
    float specBroad = pow(NdotH, 12.0) * 0.095;
    col += uSunColor * (specSparkle + specGlint + specBroad) * (1.0 - underShadow * 0.32);

    // Subtle GPU-textured lacy crest foam + leeward wind streaks (distance-antialiased)
    float crestTrigger = smoothstep(0.72, 1.18, vFoamEnergy + (foamWeb - 0.42) * 0.28);
    float crestFoam = crestTrigger * (0.32 + 0.68 * foamWeb) * foamFade * 0.52;
    float windStreaks = smoothstep(0.66, 0.90, tex2.r) * smoothstep(0.38, 0.88, vCrest) * fineFade * 0.13;

    float totalFoam = clamp(crestFoam + windStreaks, 0.0, 0.62);
    vec3 foamLit = mix(uOceanScatter * 1.35 + 0.12, uFoam, 0.62 + 0.38 * max(dot(N, L), 0.0));
    col = mix(col, foamLit, totalFoam);

    // Seamless infinite horizon mist matching coastal sky horizon
    float fogFactor = 1.0 - exp(-pow(max(dist * 0.0108, 0.0001), 1.65));
    fogFactor = max(fogFactor, smoothstep(86.0, 132.0, dist));
    vec3 horizonMist = mix(uSkyHorizon, uSunColor * 0.96, pow(max(dot(normalize(vWorldPos - cameraPosition), L), 0.0001), 4.5) * 0.34);
    col = mix(col, horizonMist, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const panelVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const panelFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexScale;
  uniform vec2 uSubRect;
  uniform float uLoaded;
  uniform float uAlpha;
  uniform float uHover;
  uniform float uFocus;
  uniform float uRecede;
  uniform float uIsSecondary;
  uniform vec3 uSunDir;
  uniform vec3 uSkyHorizon;
  uniform vec3 uOceanMid;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    // Support cover-fit crop & optional subtle detail window for secondary orbital shards
    vec2 subUv = (vUv - 0.5) * uSubRect.x + 0.5 + vec2(uSubRect.y, -uSubRect.y * 0.5);
    vec2 cuv = clamp((subUv - 0.5) * uTexScale + 0.5, 0.002, 0.998);
    vec3 img = texture2D(uMap, cuv).rgb;

    float grain = fract(sin(dot(vUv * 40.0, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 placeholder = mix(vec3(0.08, 0.13, 0.19), vec3(0.16, 0.23, 0.31), vUv.y) + grain * 0.025;
    vec3 art = mix(placeholder, img, uLoaded);

    // Realistic directional sunlight & deep rear-hemisphere sculptural depth
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorldPos);
    if (dot(N, V) < 0.0) N = -N;
    float sunLight = max(dot(N, normalize(uSunDir)), 0.0);
    float facingCam = clamp(dot(N, V), 0.0, 1.0);
    float skyFill = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 lighting = mix(
      vec3(0.66, 0.73, 0.81),
      vec3(1.06, 1.04, 0.99),
      skyFill * 0.42 + sunLight * 0.38 + facingCam * 0.25
    );
    lighting = mix(lighting, vec3(1.02), clamp(uHover * 0.65 + uFocus * 0.88, 0.0, 1.0));
    vec3 col = art * lighting;

    // Gentle aerial depth across back-of-sphere plates for volumetric separation
    float dist = length(cameraPosition - vWorldPos);
    float backDepth = smoothstep(8.2, 13.8, dist) * (1.0 - uFocus);
    col = mix(col, mix(uOceanMid, uSkyHorizon, 0.38), backDepth * (0.28 + 0.18 * uIsSecondary));

    // Recede non-selected fragments smoothly when a piece comes forward
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma) * 0.80 + uSkyHorizon * 0.12, uRecede * 0.46);

    // Crisp hairline metallic-paper bevel edge
    vec2 edgeDist = min(vUv, 1.0 - vUv);
    float minEdge = min(edgeDist.x, edgeDist.y);
    float border = 1.0 - smoothstep(0.004, 0.012, minEdge);
    vec3 borderCol = mix(
      vec3(0.93, 0.94, 0.95),
      vec3(0.85, 0.22, 0.12),
      clamp(uHover * 0.62 + uFocus * 0.52, 0.0, 1.0)
    );
    col = mix(col, borderCol, border * (0.48 + 0.38 * max(uHover, uFocus)));

    float finalAlpha = uAlpha * mix(1.0, 0.38, uRecede);
    if (finalAlpha < 0.01) discard;
    gl_FragColor = vec4(col, finalAlpha);
  }
`;
