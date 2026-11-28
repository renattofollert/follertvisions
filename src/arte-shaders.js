/* ==========================================================================
   FOLLERT CREATIONS — ARCHIVO ABISAL · Shaders y logo
   Sonar + constelación + fichas de exploración. Todo en formas y líneas.
   ========================================================================== */

export const PAL = { abyss: 0x04121f, deep: 0x072135, signal: 0x1e6fb8, bio: 0x7ff3e3, foam: 0xeaf6f6, coral: 0xff7a59 };

export const bgVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const bgFrag = `
  uniform float uTime; uniform float uAspect;
  uniform vec3 uAbyss, uDeep, uSignal, uBio, uFoam, uCoral;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ln(float d, float w){
    float aa = max(fwidth(d), 0.0004);
    return 1.0 - smoothstep(w - aa, w + aa, abs(d));
  }
  void main(){
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
    float t = uTime;
    vec3 col = mix(uDeep, uAbyss, smoothstep(0.05, 0.95, vUv.y));
    col += uSignal * 0.16 * exp(-pow(vUv.y * 2.6, 2.0));

    vec2 c = vec2(0.0, -0.08);
    float r = length(p - c);
    float ang = atan(p.y - c.y, p.x - c.x);
    float fade = smoothstep(1.3, 0.1, r);
    col += uBio * smoothstep(0.992, 1.0, cos(r * 52.36)) * 0.10 * fade;
    col += uBio * smoothstep(0.9985, 1.0, cos(ang * 12.0)) * 0.08 * fade;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float rr = fract(t * 0.045 + fi * 0.3334) * 1.5;
      col += uBio * ln(r - rr, 0.0016) * (1.0 - rr / 1.5) * 0.45;
    }

    vec2 gp = vec2(vUv.x * uAspect, vUv.y) * 34.0;
    vec2 id = floor(gp);
    vec2 f = fract(gp) - 0.5;
    float h = hash(id);
    vec2 off = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6;
    float sd = length(f - off);
    float tw = 0.55 + 0.45 * sin(t * (0.5 + h * 1.8) + h * 40.0);
    float star = step(0.94, h) * smoothstep(0.09, 0.0, sd) * tw;
    vec3 sc = h > 0.995 ? uCoral : uFoam;
    col += sc * star * 0.9 * smoothstep(0.3, 0.85, vUv.y);

    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float y = 0.20 - fi * 0.045 + 0.012 * sin(p.x * (6.0 + fi * 2.0) + t * (0.3 + 0.1 * fi) + fi * 1.7);
      col = mix(col, uBio, ln(vUv.y - y, 0.0012) * (0.40 - 0.07 * fi));
    }

    float v = smoothstep(0.5, 1.15, length((vUv - 0.5) * vec2(1.0, 0.9)));
    col = mix(col, uAbyss, v * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }`;

export const cardVert = `
  uniform float uCam; uniform float uR; varying vec2 vUv; varying float vFront;
  void main(){
    vUv = uv;
    vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vFront = 1.0 - smoothstep(uCam - uR, uCam + uR, -c.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const cardFrag = `
  uniform sampler2D uMap; uniform vec2 uTexScale; uniform float uLoaded, uAlpha, uHover, uTime;
  uniform vec2 uCard, uPlane; uniform vec4 uRad;
  uniform vec3 uAbyss, uDeep, uSignal, uBio, uFoam;
  varying vec2 vUv; varying float vFront;
  float sdRound(vec2 p, vec2 b, vec4 r){
    r.xy = (p.x > 0.0) ? r.xy : r.zw;
    r.x = (p.y > 0.0) ? r.x : r.y;
    vec2 q = abs(p) - b + r.x;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
  }
  vec3 duo(float l){
    l = clamp(l, 0.0, 1.0);
    vec3 c = mix(uAbyss, uDeep, smoothstep(0.0, 0.25, l));
    c = mix(c, uSignal, smoothstep(0.25, 0.6, l));
    c = mix(c, uBio, smoothstep(0.6, 0.85, l));
    c = mix(c, uFoam, smoothstep(0.85, 1.0, l));
    return c;
  }
  void main(){
    vec2 p = (vUv - 0.5) * uPlane;
    float d = sdRound(p, uCard * 0.5, uRad);
    float aa = max(fwidth(d), 0.0005);
    float shape = 1.0 - smoothstep(-aa, aa, d);
    vec2 cuv = p / uCard + 0.5;
    vec2 tuv = (cuv - 0.5) * uTexScale + 0.5;
    vec3 img = texture2D(uMap, tuv).rgb;
    float lum = dot(img, vec3(0.299, 0.587, 0.114));
    vec3 ph = duo(0.10 + 0.3 * cuv.y);
    vec3 styled = mix(ph, duo(lum * 0.95), uLoaded);
    styled *= 0.9 + 0.1 * step(0.5, fract(p.y * 70.0));
    vec3 natural = mix(ph, img, uLoaded);
    vec3 col = mix(styled, natural, uHover);
    col = mix(col, uAbyss, smoothstep(0.5, 0.0, cuv.y) * 0.6);
    col = mix(col, uAbyss, (1.0 - vFront) * 0.5);
    float edge = smoothstep(-0.008 - aa, -0.008 + aa, d);
    col = mix(col, uBio, edge * (0.55 + 0.45 * uHover));

    vec2 q = abs(p) - (uCard * 0.5 + 0.04);
    float bx = (1.0 - smoothstep(0.0015, 0.0045, abs(q.x))) * step(q.y, 0.0) * step(-0.13, q.y);
    float by = (1.0 - smoothstep(0.0015, 0.0045, abs(q.y))) * step(q.x, 0.0) * step(-0.13, q.x);
    float br = max(bx, by) * (0.45 + 0.55 * uHover);

    float pulse = fract(uTime * 0.35);
    float ringD = d - pulse * 0.16;
    float ring = (1.0 - smoothstep(0.002, 0.006, abs(ringD))) * (1.0 - pulse) * 0.35 * uHover * (1.0 - shape);
    float glow = exp(-max(d, 0.0) * 16.0) * uHover * 0.5 * (1.0 - shape);

    vec3 outc = mix(uBio, col, shape);
    float a = clamp(shape + max(max(br, ring), glow), 0.0, 1.0);
    gl_FragColor = vec4(outc, a * uAlpha * (0.25 + 0.75 * vFront));
  }`;

export const emblemVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const emblemFrag = `
  uniform sampler2D uLogo; uniform float uLogoOn, uAlpha, uTime;
  uniform vec3 uAbyss, uDeep, uBio, uFoam;
  varying vec2 vUv;
  float ln(float d, float w){
    float aa = max(fwidth(d), 0.002);
    return 1.0 - smoothstep(w - aa, w + aa, abs(d));
  }
  void main(){
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float aa = max(fwidth(r), 0.002);
    float ang = atan(p.y, p.x);
    float disc = 1.0 - smoothstep(0.92 - aa, 0.92 + aa, r);
    float s = fract(uTime * 0.12 - ang / 6.28318);
    float wedge = exp(-s * 7.0) * disc;
    float rings = max(max(ln(r - 0.92, 0.006), ln(r - 0.78, 0.003) * 0.5), ln(r - 0.62, 0.003) * 0.3);
    float tk = smoothstep(0.93, 1.0, cos(ang * 36.0)) * step(0.94, r) * step(r, 0.99);
    vec3 col = mix(uDeep, uBio, wedge * 0.4);
    col = mix(col, uBio, rings);
    col = mix(col, uFoam, tk * 0.85);
    vec2 lp = vec2(p.x / 0.82 + 0.5, p.y / 0.41 + 0.5);
    float inLogo = step(0.0, lp.x) * step(lp.x, 1.0) * step(0.0, lp.y) * step(lp.y, 1.0);
    vec4 lg = texture2D(uLogo, lp) * inLogo * uLogoOn;
    col = mix(col, lg.rgb, lg.a);
    float a = max(max(disc * 0.7, rings), max(tk * 0.85, lg.a));
    gl_FragColor = vec4(col, a * uAlpha);
  }`;

export function drawLogo(doc) {
  const w = 1024, h = 512;
  const cv = doc.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.translate(w / 2, h / 2 + 6);
  g.rotate(-0.04);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const family = '"Bangers", Impact, "Arial Black", sans-serif';
  const lines = [
    { text: 'FOLLERT', y: -96, size: 230, maxW: 880, top: '#EAF6F6', bottom: '#BFEFF0' },
    { text: 'CREATIONS', y: 92, size: 170, maxW: 800, top: '#7FF3E3', bottom: '#3FB8C4' }
  ];
  lines.forEach((ln) => {
    let size = ln.size;
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.font = `${size}px ${family}`;
    const mw = g.measureText(ln.text).width;
    if (mw > ln.maxW) { size = Math.floor(size * (ln.maxW / mw)); g.font = `${size}px ${family}`; }
    const grad = g.createLinearGradient(0, ln.y - size / 2, 0, ln.y + size / 2);
    grad.addColorStop(0, ln.top);
    grad.addColorStop(1, ln.bottom);
    g.lineWidth = size * 0.16; g.strokeStyle = '#04121F'; g.strokeText(ln.text, 0, ln.y);
    g.fillStyle = grad; g.fillText(ln.text, 0, ln.y);
  });
  return cv;
}
