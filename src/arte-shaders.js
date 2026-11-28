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

export const skyVert = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const skyFrag = /* glsl */ `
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

  // Interleaved gradient noise for banding-free ray jitter
  float ign(vec2 fragCoord) {
    return fract(52.9829189 * fract(dot(fragCoord, vec2(0.06711056, 0.00583715))));
  }

  // Henyey-Greenstein phase function for warm sunlit cloud rims
  float hgPhase(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.1415926 * pow(max(0.05, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
  }

  // Layer 1: Sculpted low/mid coastal cumulus banks (slow drift)
  float sampleCumulus(vec3 p, float hFrac) {
    vec3 windLow = vec3(uTime * 8.4 + 180.0, uTime * 0.16, uTime * 3.1 - 95.0);
    vec3 q = (p + windLow) * vec3(0.00185, 0.0042, 0.00185);
    float baseN = fbm3(q);
    float billow = 1.0 - abs(noise3(q * 1.45) * 2.0 - 1.0);
    float macro = mix(baseN, billow, 0.24);

    // Clear zenith blue pockets & rounded cumulus towers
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

  // Layer 2: Mid-high altocumulus veil (medium wind speed & cross-drift angle)
  float sampleAltocumulus(vec3 p, float hFrac) {
    vec3 windMid = vec3(uTime * 16.2 - 240.0, 0.0, -uTime * 5.8 + 130.0);
    vec3 q = (p + windMid) * vec3(0.00125, 0.0052, 0.00145);
    float n = fbm3(q + vec3(3.4, 0.0, -2.1));
    float shape = smoothstep(0.49, 0.75, n);
    float profile = smoothstep(0.0, 0.28, hFrac) * smoothstep(1.0, 0.42, hFrac);
    return shape * profile * 0.62;
  }

  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorldPos - ro);
    vec3 sunDir = normalize(uSunDir);

    // Rayleigh-like zenith-to-horizon coastal sky dome
    float h = clamp(rd.y, 0.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, h));
    sky = mix(sky, uSkyZenith, smoothstep(0.16, 0.76, h));

    // Warm horizon Mie scatter & low solar disk
    float sunDot = max(dot(rd, sunDir), 0.0);
    float mieScatter = pow(sunDot, 4.5) * 0.24 + pow(sunDot, 28.0) * 0.32 + pow(sunDot, 240.0) * 0.72;
    sky += uSunColor * mieScatter;

    float dither = ign(gl_FragCoord.xy);
    float forwardPhase = mix(hgPhase(sunDot, 0.56), 0.22, 0.35);

    if (rd.y > 0.005) {
      // --- LAYER 3 (Highest canopy): Fast atmospheric cirrus wisps ---
      float tCirrus = (560.0 - ro.y) / max(0.012, rd.y);
      if (tCirrus > 0.0 && tCirrus < 3800.0) {
        vec2 cUv = (ro.xz + rd.xz * tCirrus + vec2(uTime * 25.0, uTime * 9.2)) * vec2(0.00055, 0.00115);
        float cStreak = fbm2(cUv + fbm2(cUv * 1.9) * 0.45);
        float cirrusDens = smoothstep(0.54, 0.80, cStreak) * smoothstep(0.01, 0.16, rd.y) * exp(-tCirrus * 0.00028);
        vec3 cirrusCol = mix(uCloudLit, uSunColor, 0.18 + pow(sunDot, 3.0) * 0.36);
        sky = mix(sky, cirrusCol, cirrusDens * 0.34);
      }

      // --- LAYER 2: Mid-high drifting altocumulus (altitudes 290..410) ---
      float midBase = 290.0;
      float midTop = 410.0;
      float mStart = max(0.0, (midBase - ro.y) / rd.y);
      float mEnd = min(2400.0, (midTop - ro.y) / rd.y);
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
            vec3 lit = mix(uCloudShadow, mix(uCloudLit, uSunColor, 0.24), 0.58 + 0.42 * hFrac);
            lit += uSunColor * forwardPhase * 0.32;
            float alpha = 1.0 - exp(-dens * mDt * 0.0056);
            mAccum += mTrans * lit * alpha;
            mTrans *= (1.0 - alpha);
          }
          mt += mDt;
        }
        float midAerial = exp(-mStart * 0.00042) * smoothstep(0.005, 0.09, rd.y);
        vec3 midFinal = mAccum + sky * mTrans;
        sky = mix(sky, midFinal, clamp(midAerial, 0.0, 1.0));
      }

      // --- LAYER 1: Foreground/Mid volumetric cumulus towers (altitudes 86..258) ---
      float cloudBase = 86.0;
      float cloudTop = 258.0;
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

            // Aerial perspective softening toward the distant horizon
            float aerialTint = 1.0 - exp(-t * 0.00052);
            stepCol = mix(stepCol, mix(uSkyHorizon, uSunColor, 0.14), clamp(aerialTint * 0.72, 0.0, 0.85));

            float alpha = 1.0 - exp(-dens * dt * 0.0098);
            cloudAccum += transmittance * stepCol * alpha;
            transmittance *= (1.0 - alpha);
          }
          t += dt;
        }

        float horizonFade = exp(-tStart * 0.00046) * smoothstep(0.005, 0.088, rd.y);
        vec3 cloudFinal = cloudAccum + sky * transmittance;
        sky = mix(sky, cloudFinal, clamp(horizonFade, 0.0, 1.0));
      }
    }

    // Coastal atmospheric mist band sitting seamlessly over the ocean horizon
    float horizonBand = exp(-abs(rd.y) * 17.0);
    vec3 horizonGlow = mix(uSkyHorizon, uSunColor * 0.96, pow(sunDot, 4.0) * 0.36);
    sky = mix(sky, horizonGlow, horizonBand * 0.58);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export const oceanVert = /* glsl */ `
  uniform float uTime;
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
    offset += gerstnerWave(xz, vec2(0.64, 0.77), 0.075 * damp, 3.3, 0.78, tangent, binormal, compression);
    offset += gerstnerWave(xz, vec2(-0.19, 0.98), 0.055 * damp, 2.05, 0.86, tangent, binormal, compression);

    vec3 displaced = baseWorld.xyz + offset;
    vWorldPos = displaced;
    vNormalW = normalize(cross(binormal, tangent));
    vCrest = clamp(offset.y * 1.72 + 0.18, 0.0, 1.0);
    vFoamEnergy = clamp(compression * 0.72 + vCrest * 0.42, 0.0, 1.4);

    gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
  }
`;

export const oceanFrag = /* glsl */ `
  uniform float uTime;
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

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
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

  // Torn cellular foam noise resembling frothy ocean surface lace
  float seaCell(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float dMin = 1.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 neighbor = vec2(float(x), float(y));
        vec2 pt = neighbor + hash21(i + neighbor) * 0.75 - f;
        dMin = min(dMin, dot(pt, pt));
      }
    }
    return sqrt(dMin);
  }

  // Multi-scale wind-driven capillary water heightfield
  float seaDetailHeight(vec2 p, float t) {
    mat2 rot1 = mat2(0.84, -0.54, 0.54, 0.84);
    mat2 rot2 = mat2(-0.62, -0.78, 0.78, -0.62);
    float h = 0.0;
    h += noise2(p * 0.44 + vec2(t * 0.16, -t * 0.11)) * 0.48;
    h += noise2((rot1 * p) * 1.18 + vec2(-t * 0.24, t * 0.18)) * 0.28;
    h += noise2((rot2 * p) * 2.85 + vec2(t * 0.36, t * 0.22)) * 0.15;
    h += noise2(p * 6.40 + vec2(-t * 0.48, -t * 0.31)) * 0.09;
    return h;
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float dist = length(vWorldPos.xz - cameraPosition.xz);
    float microFade = 1.0 - smoothstep(10.0, 72.0, dist);
    float fineFade = 1.0 - smoothstep(6.0, 34.0, dist);

    // Compute analytical surface micro-normal from multi-scale capillary heightfield
    float eps = 0.055;
    float hC = seaDetailHeight(vWorldPos.xz, uTime);
    float hX = seaDetailHeight(vWorldPos.xz + vec2(eps, 0.0), uTime);
    float hZ = seaDetailHeight(vWorldPos.xz + vec2(0.0, eps), uTime);
    float bumpStrength = 0.34 * microFade + 0.14 * fineFade;
    vec3 microN = vec3((hC - hX) / eps * bumpStrength, 0.0, (hC - hZ) / eps * bumpStrength);
    vec3 N = normalize(vNormalW + microN);

    // Schlick Fresnel (F0 = 0.024 for seawater)
    float NdotV = clamp(dot(N, V), 0.001, 0.9999);
    float fresnel = 0.024 + 0.976 * pow(1.0 - NdotV, 4.5);

    // Sky & moving cloud reflection sampled along reflected view vector
    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.58, reflElev));
    float reflSun = pow(max(dot(R, L), 0.0), 10.0);
    skyRefl += uSunColor * reflSun * 0.26;
    float reflCloudUv = noise2(R.xz / (reflElev + 0.22) * 1.45 + vec2(uTime * 0.025, uTime * 0.01));
    float reflCloudMask = smoothstep(0.46, 0.78, reflCloudUv) * (1.0 - reflElev * 0.72);
    skyRefl = mix(skyRefl, mix(uFoam, uSunColor, 0.12), reflCloudMask * 0.28);

    // Deep abyssal troughs & backlit translucent sea-green/slate crest scatter
    vec3 waterBody = mix(uOceanDeep, uOceanMid, 0.30 + 0.70 * vCrest);
    float backScatter = pow(max(dot(V, -L + N * 0.52), 0.0), 3.4) * (0.16 + 0.84 * vCrest);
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

    // Two-stage realistic foam texture: lacy crest foam + wind-drawn subsurface trails
    vec2 foamUv = vWorldPos.xz * 1.35 + vec2(uTime * 0.11, uTime * 0.06);
    float cell = seaCell(foamUv);
    float fineNoise = noise2(vWorldPos.xz * 3.8 - vec2(uTime * 0.18, 0.0));
    float laceWeb = smoothstep(0.24, 0.68, cell) * smoothstep(0.32, 0.76, fineNoise);

    float crestTrigger = smoothstep(0.72, 1.18, vFoamEnergy + (fineNoise - 0.5) * 0.22);
    float crestFoam = crestTrigger * (0.45 + 0.55 * laceWeb) * microFade * 0.56;

    // Subtle wind streaks sliding down leeward wave faces
    float streakField = noise2(vec2(vWorldPos.x * 0.42 + vWorldPos.z * 0.18 - uTime * 0.06, vWorldPos.z * 2.15 + uTime * 0.09));
    float windStreaks = smoothstep(0.74, 0.94, streakField) * smoothstep(0.38, 0.85, vCrest) * fineFade * 0.16;

    float totalFoam = clamp(crestFoam + windStreaks, 0.0, 0.68);
    vec3 foamLit = mix(uOceanScatter * 1.4 + 0.15, uFoam, 0.65 + 0.35 * max(dot(N, L), 0.0));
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
