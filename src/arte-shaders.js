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
  skyZenith: 0x48709b,
  skyMid: 0x7aa0c4,
  skyHorizon: 0xd1dadf,
  sunColor: 0xfff3dc,
  cloudLit: 0xf7f5ef,
  cloudShadow: 0x8fa1b4,
  oceanDeep: 0x05101b,
  oceanMid: 0x0c2135,
  oceanScatter: 0x16354d,
  foam: 0xe6edf2,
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

    return mix(mix(nx00, nx10, u.y), mix(nx01, nx11, u.y), u.z);
  }

  float fbm3(vec3 p) {
    float sum = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uOctaves) break;
      sum += amp * noise3(p);
      p = p * 2.04 + vec3(17.1, 9.7, 13.3);
      amp *= 0.5;
    }
    return sum;
  }

  float sampleCloud(vec3 p, float heightFrac) {
    vec3 wind = vec3(uTime * 11.0 + 180.0, uTime * 0.25, uTime * 4.0 - 95.0);
    vec3 q = (p + wind) * vec3(0.00185, 0.0038, 0.00185);

    float n = fbm3(q);
    // Asymmetric sculpted coastal cumulus banks with clear blue sky windows
    float shape = smoothstep(0.44, 0.68, n);
    float verticalMask = smoothstep(0.0, 0.16, heightFrac) * smoothstep(1.0, 0.36, heightFrac);
    float density = shape * verticalMask;

    if (density > 0.02) {
      float detail = fbm3(q * 3.15 + vec3(uTime * 0.015, 0.0, -uTime * 0.01));
      float erode = smoothstep(0.30, 0.74, detail);
      density = max(0.0, density - erode * 0.27 * (1.0 - heightFrac * 0.32));
    }
    return density;
  }

  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorldPos - ro);
    vec3 sunDir = normalize(uSunDir);

    // Coastal sky gradient from warm-pale horizon mist up to deep cerulean zenith
    float h = clamp(rd.y, 0.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.24, h));
    sky = mix(sky, uSkyZenith, smoothstep(0.18, 0.78, h));

    // Low-angle warm sunlight bloom & solar scatter on the right horizon
    float sunDot = max(dot(rd, sunDir), 0.0);
    float mieHalo = pow(sunDot, 5.5) * 0.22 + pow(sunDot, 36.0) * 0.34 + pow(sunDot, 280.0) * 0.65;
    sky += uSunColor * mieHalo;

    // Ray-marched volumetric cumulus layer (altitude 95..365)
    if (rd.y > 0.006) {
      float cloudBase = 95.0;
      float cloudTop = 365.0;
      float tStart = max(0.0, (cloudBase - ro.y) / rd.y);
      float tEnd = min(2100.0, (cloudTop - ro.y) / rd.y);

      if (tEnd > tStart) {
        float marchSpan = tEnd - tStart;
        float stepCount = max(5.0, uSteps);
        float dt = marchSpan / stepCount;

        float dither = hash12(gl_FragCoord.xy);
        float t = tStart + dt * dither;

        float transmittance = 1.0;
        vec3 cloudAccum = vec3(0.0);
        float forwardScatter = pow(sunDot, 4.5) * 0.52;

        for (int i = 0; i < 14; i++) {
          if (float(i) >= stepCount || transmittance < 0.025) break;

          vec3 p = ro + rd * t;
          float hFrac = clamp((p.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
          float dens = sampleCloud(p, hFrac);

          if (dens > 0.005) {
            vec3 sunSamplePos = p + sunDir * 48.0;
            float sunH = clamp((sunSamplePos.y - cloudBase) / (cloudTop - cloudBase), 0.0, 1.0);
            float sunDens = sampleCloud(sunSamplePos, sunH);
            float lightTrans = exp(-sunDens * 2.35);

            vec3 amb = mix(uCloudShadow, uSkyMid * 1.08, 0.22 + 0.64 * hFrac);
            vec3 lit = mix(uCloudLit, uSunColor, 0.22) * (0.68 + 0.68 * lightTrans + forwardScatter * lightTrans);
            vec3 stepCol = mix(amb, lit, clamp(lightTrans * 0.80 + hFrac * 0.28, 0.0, 1.0));

            float alpha = 1.0 - exp(-dens * dt * 0.0092);
            cloudAccum += transmittance * stepCol * alpha;
            transmittance *= (1.0 - alpha);
          }

          t += dt;
        }

        float horizonFade = exp(-tStart * 0.00044) * smoothstep(0.006, 0.095, rd.y);
        vec3 cloudFinal = cloudAccum + sky * transmittance;
        sky = mix(sky, cloudFinal, clamp(horizonFade, 0.0, 1.0));
      }
    }

    // Warm coastal mist band sitting right along the ocean horizon
    float horizonBand = exp(-abs(rd.y) * 18.0);
    vec3 horizonGlow = mix(uSkyHorizon, uSunColor * 0.96, pow(sunDot, 4.0) * 0.35);
    sky = mix(sky, horizonGlow, horizonBand * 0.56);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export const oceanVert = /* glsl */ `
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
    float damp = 1.0 - smoothstep(26.0, 118.0, dist);

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 offset = vec3(0.0);

    // Rich foreground chop + broad oceanic swells matching dark coastal sea
    offset += gerstnerWave(xz, vec2(0.84, 0.54), 0.22 * damp, 16.5, 0.52, tangent, binormal);
    offset += gerstnerWave(xz, vec2(-0.52, 0.85), 0.17 * damp, 10.8, 0.58, tangent, binormal);
    offset += gerstnerWave(xz, vec2(0.28, -0.96), 0.12 * damp, 6.4, 0.66, tangent, binormal);
    offset += gerstnerWave(xz, vec2(-0.91, -0.41), 0.08 * damp, 3.8, 0.74, tangent, binormal);

    vec3 displaced = baseWorld.xyz + offset;
    vWorldPos = displaced;
    vNormalW = normalize(cross(binormal, tangent));
    vCrest = clamp(offset.y * 1.85 + 0.15, 0.0, 1.0);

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

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.12);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float dist = length(vWorldPos.xz - cameraPosition.xz);
    float microFade = 1.0 - smoothstep(12.0, 78.0, dist);

    // Sharp capillary facet ripples for luminous silver-gold ocean glints
    vec2 ruv1 = vWorldPos.xz * 0.56 + vec2(uTime * 0.12, -uTime * 0.08);
    vec2 ruv2 = vWorldPos.xz * 1.28 + vec2(-uTime * 0.16, uTime * 0.11);
    float n1 = noise(ruv1) - 0.5;
    float n2 = noise(ruv2) - 0.5;
    vec3 N = normalize(vNormalW + vec3(n1 * 0.24 + n2 * 0.14, 0.0, n2 * 0.24 - n1 * 0.14) * microFade);

    float NdotV = max(dot(N, V), 0.001);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 4.2);

    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.62, reflElev));
    float reflCloud = smoothstep(0.45, 0.78, noise(R.xz / (reflElev + 0.25) * 1.4 + uTime * 0.02));
    skyRefl = mix(skyRefl, uFoam, reflCloud * 0.24 * (1.0 - reflElev));

    // Deep slate-navy troughs with cool coastal translucency on steep crests
    vec3 waterBody = mix(uOceanDeep, uOceanMid, 0.35 + 0.65 * vCrest);
    float scatter = pow(max(dot(V, -L + N * 0.42), 0.0), 3.2) * (0.20 + 0.80 * vCrest);
    waterBody += uOceanScatter * scatter * 0.55;

    // Subtle ambient occlusion pool directly under the floating sphere
    float underShadow = exp(-dot(vWorldPos.xz, vWorldPos.xz) * 0.042) * (0.42 + 0.12 * uArchiveGlow);
    waterBody *= 1.0 - underShadow * 0.48;

    vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.64, 0.0, 0.80));

    // Crisp sun-glitter path reflecting off choppy wave facets on the right side
    vec3 H = normalize(L + V);
    float specGlint = pow(max(dot(N, H), 0.0), 260.0) * 2.15;
    float specSheen = pow(max(dot(N, H), 0.0), 34.0) * 0.28;
    float specWide = pow(max(dot(N, H), 0.0), 10.0) * 0.075;
    col += uSunColor * (specGlint + specSheen + specWide) * (1.0 - underShadow * 0.35);

    // Subtle breaking-ridge whitecap lace
    float foamNoise = noise(vWorldPos.xz * 0.92 + vec2(uTime * 0.09, uTime * 0.05));
    float foamLace = noise(vWorldPos.xz * 2.45 - vec2(uTime * 0.14, 0.0));
    float crestMask = smoothstep(0.56, 0.92, vCrest + (foamNoise - 0.5) * 0.40);
    float foam = crestMask * smoothstep(0.36, 0.78, foamLace) * microFade * 0.42;
    col = mix(col, uFoam, foam);

    // Seamless infinite horizon mist matching coastal horizon haze
    float fogFactor = 1.0 - exp(-pow(dist * 0.0112, 1.65));
    fogFactor = max(fogFactor, smoothstep(82.0, 122.0, dist));
    vec3 horizonMist = mix(uSkyHorizon, uSunColor * 0.96, pow(max(dot(normalize(vWorldPos - cameraPosition), L), 0.0), 5.0) * 0.32);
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
