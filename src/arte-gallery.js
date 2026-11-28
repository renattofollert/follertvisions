/* ==========================================================================
   FOLLERT CREATIONS — Esfera WebGL vectorial (Three.js)
   - Todo se dibuja con formas: fondo de bandas y olas (shader), piezas como
     estampas de dos tonos con contorno, sello central tipo sunburst.
   - Sin render targets: shaders baratos, resolución adaptativa.
   - No dibuja con pestaña oculta, portada o expediente abierto.
   - Sin WebGL: rejilla de tarjetas como alternativa.
   ========================================================================== */

import '@fontsource/bangers';
import './arte-vector.css';
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, ShaderMaterial,
  Vector2, Vector3, Vector4, Raycaster, TextureLoader, Points, BufferGeometry,
  Float32BufferAttribute, AdditiveBlending, LinearSRGBColorSpace, ColorManagement, CanvasTexture
} from 'three';

(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const stage = $('#stage');
  const canvas = $('#gl');
  const orbEls = $$('[data-orb]');
  const cover = $('#cover');
  const enterBtn = $('#enterBtn');
  const dialog = $('#dossier');
  const tip = $('#tip');
  if (!stage || !canvas || !orbEls.length || !dialog) return;
  body.classList.add('is-enhanced');

  /* ---------- Datos ---------- */
  const descriptions = {
    arte: 'Pieza de la colección Arte & diseño: dirección de arte, composición y exploración del lenguaje visual.',
    fotografia: 'Serie de la colección Fotografía, desarrollada entre Santiago y el litoral central.',
    audiovisual: 'Proyecto de la colección Audiovisual & campañas: realización, montaje y comunicación en movimiento.'
  };
  const disciplines = { arte: 'Arte & diseño', fotografia: 'Fotografía', audiovisual: 'Audiovisual & campañas' };

  const items = orbEls.map((el, i) => ({
    el, i,
    slug: el.dataset.slug,
    title: el.dataset.title,
    category: el.dataset.category,
    code: el.dataset.code,
    collection: el.dataset.collectionLabel,
    image: el.dataset.image,
    hd: el.dataset.imageHd || '',
    visible: true,
    pos: new Vector3(),
    tgt: new Vector3(),
    alpha: 0,
    hv: 0,
    z: 1,
    front: null,
    mesh: null
  }));

  function fib(i, m) {
    const y = 1 - ((i + 0.5) / m) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * 2.399963229728653;
    return new Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r);
  }
  function layout(initial) {
    const vis = items.filter((it) => it.visible);
    const m = Math.max(vis.length, 14);
    vis.forEach((it, k) => {
      it.tgt.copy(fib(Math.floor((k * m) / vis.length), m));
      if (initial) it.pos.copy(it.tgt);
    });
    if (initial) items.filter((it) => !it.visible).forEach((it) => it.pos.copy(it.tgt));
  }
  layout(true);

  /* ---------- Estado ---------- */
  const S = { rotX: -0.18, rotY: 0.6, velX: 0, velY: 0, goal: null, drag: null, moved: 0, hover: null, focus: null, entered: false, introStart: 0 };

  let seenSet = new Set();
  try {
    const st = JSON.parse(sessionStorage.getItem('fc-seen') || '[]');
    if (Array.isArray(st)) seenSet = new Set(st.filter((x) => typeof x === 'string'));
  } catch (_) { seenSet = new Set(); }
  const paintSeen = () => $$('[data-seen]').forEach((o) => { o.textContent = String(seenSet.size); });
  paintSeen();

  /* ---------- Expediente (DOM) ---------- */
  const dImg = $('#d-image'), dTitle = $('#d-title'), dCode = $('#d-code'), dColl = $('#d-collection');
  const dDesc = $('#d-desc'), dDisc = $('#d-discipline'), dCount = $('[data-d-counter]');
  const dPrev = $('[data-d-prev]'), dNext = $('[data-d-next]'), dClose = $('[data-d-close]');
  const strip = $('#filmstrip');
  let current = null, lastFocus = null;
  const visibleItems = () => items.filter((it) => it.visible);
  let flyTo = () => {};

  function buildStrip(list) {
    if (!strip) return;
    strip.textContent = '';
    list.forEach((it) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', it.title);
      b.dataset.slug = it.slug;
      const im = doc.createElement('img');
      im.src = it.image; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      b.appendChild(im);
      b.addEventListener('click', () => render(it));
      strip.appendChild(b);
    });
  }
  function render(it) {
    current = it;
    const list = visibleItems();
    const idx = Math.max(0, list.indexOf(it));
    if (dImg) {
      dImg.onerror = null;
      if (it.hd) { dImg.onerror = () => { dImg.onerror = null; dImg.src = it.image; }; dImg.src = it.hd; }
      else dImg.src = it.image;
      dImg.alt = `Imagen de ${it.title}`;
    }
    if (dTitle) dTitle.textContent = it.title;
    if (dCode) dCode.textContent = it.code;
    if (dColl) dColl.textContent = it.collection;
    if (dDesc) dDesc.textContent = descriptions[it.category] || 'Pieza del archivo creativo Follert Creations.';
    if (dDisc) dDisc.textContent = disciplines[it.category] || 'Archivo creativo';
    if (dCount) dCount.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    if (dPrev) dPrev.disabled = list.length < 2;
    if (dNext) dNext.disabled = list.length < 2;
    $$('#filmstrip button').forEach((b) => {
      const on = b.dataset.slug === it.slug;
      b.setAttribute('aria-selected', String(on));
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });
    seenSet.add(it.slug);
    try { sessionStorage.setItem('fc-seen', JSON.stringify(Array.from(seenSet))); } catch (_) { /* opcional */ }
    paintSeen();
    try { history.replaceState(null, '', '#' + it.slug); } catch (_) { /* opcional */ }
    flyTo(it);
  }
  function openItem(it) {
    if (!it) return;
    lastFocus = doc.activeElement;
    buildStrip(visibleItems());
    render(it);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    body.classList.add('dialog-open');
    dClose?.focus();
  }
  function closeDialog() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }
  function move(dir) {
    const list = visibleItems();
    if (list.length < 2 || !current) return;
    render(list[(list.indexOf(current) + dir + list.length) % list.length]);
  }
  dClose?.addEventListener('click', closeDialog);
  dPrev?.addEventListener('click', () => move(-1));
  dNext?.addEventListener('click', () => move(1));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(); });
  dialog.addEventListener('close', () => {
    body.classList.remove('dialog-open');
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) { /* opcional */ }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
  });
  items.forEach((it) => it.el.addEventListener('click', () => openItem(it)));

  /* ---------- Reloj de Santiago ---------- */
  const clock = $('#clock');
  if (clock) {
    let fmt = null;
    try { fmt = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); } catch (_) { fmt = null; }
    const tick = () => { clock.textContent = fmt ? fmt.format(new Date()) : new Date().toLocaleTimeString(); };
    tick();
    window.setInterval(tick, 1000);
  }

  /* ---------- Portada ---------- */
  let startScene = () => {};
  function enter(skipAnim) {
    if (S.entered) return;
    S.entered = true;
    S.introStart = performance.now();
    body.classList.add('is-entered');
    try { sessionStorage.setItem('fc-entered', '1'); } catch (_) { /* opcional */ }
    if (skipAnim || reduce) cover.hidden = true;
    else {
      cover.classList.add('is-leaving');
      window.setTimeout(() => { cover.hidden = true; }, 1100);
    }
    startScene();
    window.setTimeout(() => stage.focus({ preventScroll: true }), skipAnim ? 0 : 400);
  }

  if (finePointer && !reduce && cover && enterBtn) {
    let tx = 0, ty = 0, bx = window.innerWidth / 2, by = window.innerHeight * 0.78, seen = false;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!seen) {
        seen = true;
        enterBtn.style.bottom = 'auto';
        enterBtn.style.left = bx + 'px';
        enterBtn.style.top = by + 'px';
        enterBtn.style.transform = 'translate(-50%, -50%)';
      }
    }, { passive: true });
    const follow = () => {
      if (S.entered || cover.hidden) return;
      if (seen) {
        bx = lerp(bx, tx, 0.14); by = lerp(by, ty, 0.14);
        enterBtn.style.left = bx.toFixed(1) + 'px';
        enterBtn.style.top = by.toFixed(1) + 'px';
      }
      window.requestAnimationFrame(follow);
    };
    window.requestAnimationFrame(follow);
  }
  enterBtn?.addEventListener('click', () => enter(false));
  cover?.addEventListener('click', (e) => { if (e.target === cover) enter(false); });

  /* ---------- Filtros ---------- */
  const filterBtns = $$('[data-filter]');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      items.forEach((it) => { it.visible = f === 'all' || it.category === f; });
      layout(false);
      const first = items.find((it) => it.visible);
      if (first) flyTo(first);
    });
  });

  const hashSlug = decodeURIComponent((window.location.hash || '').replace('#', ''));
  const hashItem = items.find((it) => it.slug === hashSlug);
  let alreadyEntered = false;
  try { alreadyEntered = sessionStorage.getItem('fc-entered') === '1'; } catch (_) { /* opcional */ }

  /* ======================================================================
     WEBGL
     ====================================================================== */
  let renderer = null;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    if (!renderer.getContext()) throw new Error('sin contexto');
  } catch (_) {
    renderer = null;
  }

  if (!renderer) {
    body.classList.add('no-webgl');
    items.forEach((it) => {
      const im = doc.createElement('img');
      im.src = it.image; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      it.el.prepend(im);
    });
    if (alreadyEntered || hashItem) enter(true);
    if (hashItem) window.setTimeout(() => openItem(hashItem), 300);
    return;
  }

  ColorManagement.enabled = false;
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x001d39, 1);

  const hex = (h) => new Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
  const C = { c950: hex(0x001d39), c800: hex(0x0a4174), c600: hex(0x49769f), c500: hex(0x4e8ea2), c400: hex(0x6ea2b3), c300: hex(0x7bbde8), c200: hex(0xbdd8e9) };

  const camera = new PerspectiveCamera(38, 1, 0.1, 100);
  const scene = new Scene();
  const group = new Group();
  scene.add(group);
  const R = 2.0;
  const CARD = new Vector2(1.0, 1.333);
  const PAD = 0.4;
  const camU = { value: 8.4 };
  const rU = { value: R };

  /* ---- Fondo vectorial: bandas de color, sol y filas de olas ---- */
  const bgU = {
    uTime: { value: 0 }, uAspect: { value: 1 },
    uC950: { value: C.c950 }, uC800: { value: C.c800 }, uC600: { value: C.c600 }, uC500: { value: C.c500 },
    uC400: { value: C.c400 }, uC300: { value: C.c300 }, uC200: { value: C.c200 }
  };
  const bg = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uAspect;
      uniform vec3 uC950, uC800, uC600, uC500, uC400, uC300, uC200;
      varying vec2 vUv;
      vec3 ramp(float t){
        t = clamp(t, 0.0, 1.0);
        vec3 c = mix(uC950, uC800, smoothstep(0.0, 0.2, t));
        c = mix(c, uC600, smoothstep(0.2, 0.4, t));
        c = mix(c, uC500, smoothstep(0.4, 0.55, t));
        c = mix(c, uC400, smoothstep(0.55, 0.7, t));
        c = mix(c, uC300, smoothstep(0.7, 0.85, t));
        c = mix(c, uC200, smoothstep(0.85, 1.0, t));
        return c;
      }
      float ring(float d, float w){
        float aa = max(fwidth(d), 0.0004);
        return 1.0 - smoothstep(w - aa, w + aa, abs(d));
      }
      void main(){
        vec2 p = vec2(vUv.x * uAspect, vUv.y);
        float t = uTime;
        float g = vUv.y + 0.012 * sin(p.x * 7.0 + t * 0.35) + 0.006 * sin(p.x * 17.0 - t * 0.5);
        float bands = 7.0;
        vec3 col = ramp(floor(g * bands) / (bands - 1.0));
        float edge = 1.0 - smoothstep(0.0, 0.03, fract(g * bands));
        col = mix(col, uC200, 0.12 * edge);

        vec2 sc = vec2(uAspect * 0.5, 0.80);
        float sd = length(p - sc);
        float aaS = max(fwidth(sd), 0.0004);
        float sun = 1.0 - smoothstep(0.115 - aaS, 0.115 + aaS, sd);
        col = mix(col, uC200, sun * 0.92);
        col = mix(col, uC950, ring(sd - 0.12, 0.003) * 0.6);
        col = mix(col, uC300, ring(sd - 0.165, 0.0015) * 0.55);

        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float base = 0.30 - fi * 0.055;
          float h = base + (0.020 + fi * 0.004) * sin(p.x * (5.0 + fi * 1.3) + fi * 1.9 + t * (0.35 + fi * 0.08));
          h += 0.012 * abs(sin(p.x * (14.0 + fi * 2.0) + t * 0.2 + fi));
          float dd = vUv.y - h;
          float aa = max(fwidth(dd), 0.0004);
          float below = 1.0 - smoothstep(-aa, aa, dd);
          col = mix(col, ramp(0.34 - fi * 0.065), below);
          float foam = (1.0 - smoothstep(0.0, 0.012, h - vUv.y)) * below;
          col = mix(col, uC200, foam * 0.9);
          col = mix(col, uC950, ring(dd, 0.0025) * 0.85);
        }

        float v = smoothstep(0.55, 1.15, length((vUv - 0.5) * vec2(1.0, 0.9)));
        col = mix(col, uC950, v * 0.45);
        gl_FragColor = vec4(col, 1.0);
      }`
  }));
  bg.frustumCulled = false;
  bg.renderOrder = -10;
  scene.add(bg);

  /* ---- Burbujas: anillos vectoriales ---- */
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  const bubbleCount = isSmall ? 40 : 90;
  const bubbleGeo = new BufferGeometry();
  const bp = new Float32Array(bubbleCount * 3), bs = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    bp[i * 3] = (Math.random() - 0.5) * 12;
    bp[i * 3 + 1] = Math.random() * 8 - 4;
    bp[i * 3 + 2] = (Math.random() - 0.5) * 6;
    bs[i] = 0.3 + Math.random() * 0.9;
  }
  bubbleGeo.setAttribute('position', new Float32BufferAttribute(bp, 3));
  bubbleGeo.setAttribute('aSeed', new Float32BufferAttribute(bs, 1));
  const bubbleU = { uTime: { value: 0 }, uScale: { value: 300 }, uFoam: { value: C.c200 } };
  const bubbles = new Points(bubbleGeo, new ShaderMaterial({
    uniforms: bubbleU, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      uniform float uTime; uniform float uScale; attribute float aSeed; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.12 + aSeed * 0.22) + 4.0, 8.0) - 4.0;
        p.x += sin(uTime * 0.4 * aSeed + position.y) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (3.0 + aSeed * 7.0) * uScale / -mv.z;
        vA = 0.3 + aSeed * 0.4;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uFoam; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float ring = smoothstep(1.0, 0.9, d) * smoothstep(0.62, 0.76, d);
        gl_FragColor = vec4(uFoam, ring * vA);
      }`
  }));
  bubbles.frustumCulled = false;
  bubbles.renderOrder = -5;
  scene.add(bubbles);

  /* ---- Texturas (carga progresiva y caché) ---- */
  const loader = new TextureLoader();
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const texCache = new Map();
  function loadTexture(url) {
    if (texCache.has(url)) return texCache.get(url);
    const p = new Promise((resolve) => {
      loader.load(url, (tex) => { tex.anisotropy = maxAniso; resolve(tex); }, undefined, () => resolve(null));
    });
    texCache.set(url, p);
    return p;
  }

  /* ---- Piezas: estampa de dos tonos con contorno, sombra dura y trama ---- */
  const cardGeo = new PlaneGeometry(CARD.x + PAD * 2, CARD.y + PAD * 2);
  const cardVert = `
    uniform float uCam; uniform float uR; varying vec2 vUv; varying float vFront;
    void main(){
      vUv = uv;
      vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vFront = 1.0 - smoothstep(uCam - uR, uCam + uR, -c.z);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  const cardFrag = `
    uniform sampler2D uMap; uniform vec2 uTexScale; uniform float uLoaded, uAlpha, uHover;
    uniform vec2 uCard, uPlane; uniform vec4 uRad;
    uniform vec3 uSky, uFoam, uDeep, uC800, uC600, uC400;
    varying vec2 vUv; varying float vFront;
    float sdRound(vec2 p, vec2 b, vec4 r){
      r.xy = (p.x > 0.0) ? r.xy : r.zw;
      r.x = (p.y > 0.0) ? r.x : r.y;
      vec2 q = abs(p) - b + r.x;
      return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
    }
    vec3 duo(float l){
      l = clamp(l, 0.0, 1.0);
      vec3 c = mix(uDeep, uC800, smoothstep(0.0, 0.25, l));
      c = mix(c, uC600, smoothstep(0.25, 0.5, l));
      c = mix(c, uC400, smoothstep(0.5, 0.75, l));
      c = mix(c, uFoam, smoothstep(0.75, 1.0, l));
      return c;
    }
    void main(){
      vec2 p = (vUv - 0.5) * uPlane;
      float d = sdRound(p, uCard * 0.5, uRad);
      float ds = sdRound(p - vec2(0.06, -0.06), uCard * 0.5, uRad);
      float aa = max(fwidth(d), 0.0005);
      float shape = 1.0 - smoothstep(-aa, aa, d);
      float shadow = (1.0 - smoothstep(-aa, aa, ds)) * (1.0 - shape);
      vec2 cuv = p / uCard + 0.5;
      vec2 tuv = (cuv - 0.5) * uTexScale + 0.5;
      vec3 img = texture2D(uMap, tuv).rgb;
      float lum = dot(img, vec3(0.299, 0.587, 0.114));
      float post = floor(lum * 5.0 + 0.5) / 5.0;
      vec3 ph = duo(0.12 + 0.4 * cuv.y);
      vec3 styled = mix(ph, duo(mix(lum, post, 0.7)), uLoaded);
      vec3 natural = mix(ph, img, uLoaded);
      vec3 col = mix(styled, natural, uHover);
      float dotR = 0.36 * smoothstep(0.55, 0.0, cuv.y);
      float ht = (1.0 - smoothstep(dotR - 0.08, dotR + 0.08, length(fract(p * 38.0) - 0.5))) * step(0.001, dotR);
      col = mix(col, uDeep, ht * 0.5 * (1.0 - uHover * 0.7));
      col = mix(col, uDeep, (1.0 - vFront) * 0.5);
      float ow = 0.03;
      float outline = smoothstep(-ow - aa, -ow + aa, d);
      col = mix(col, uDeep, outline);
      float inner = smoothstep(-ow - 0.014 - aa, -ow - 0.014, d) * (1.0 - smoothstep(-ow - aa, -ow, d));
      col = mix(col, uFoam, inner * 0.95);
      float glow = exp(-max(d, 0.0) * 11.0) * uHover * 0.95 * (1.0 - shape);
      vec3 outside = mix(uDeep, uSky, clamp(glow * 1.6, 0.0, 1.0));
      vec3 outc = mix(outside, col, shape);
      float a = clamp(shape + (1.0 - shape) * max(shadow * 0.65, glow), 0.0, 1.0);
      gl_FragColor = vec4(outc, a * uAlpha * (0.2 + 0.8 * vFront));
    }`;

  items.forEach((it) => {
    const mat = new ShaderMaterial({
      uniforms: {
        uMap: { value: null }, uTexScale: { value: new Vector2(1, 1) }, uLoaded: { value: 0 }, uAlpha: { value: 0 }, uHover: { value: 0 },
        uCard: { value: CARD }, uPlane: { value: new Vector2(CARD.x + PAD * 2, CARD.y + PAD * 2) }, uRad: { value: new Vector4(0.22, 0.22, 0.22, 0.07) },
        uCam: camU, uR: rU, uSky: { value: C.c300 }, uFoam: { value: C.c200 }, uDeep: { value: C.c950 },
        uC800: { value: C.c800 }, uC600: { value: C.c600 }, uC400: { value: C.c400 }
      },
      vertexShader: cardVert, fragmentShader: cardFrag, transparent: true, depthTest: false, depthWrite: false
    });
    const mesh = new Mesh(cardGeo, mat);
    mesh.frustumCulled = false;
    mesh.userData.item = it;
    group.add(mesh);
    it.mesh = mesh;
  });

  function loadAll() {
    const queue = items.slice();
    const worker = async () => {
      while (queue.length) {
        const it = queue.shift();
        const tex = await loadTexture(it.image);
        if (!tex) continue;
        const u = it.mesh.material.uniforms;
        const ia = tex.image.width / tex.image.height;
        const ca = CARD.x / CARD.y;
        u.uTexScale.value.set(ia > ca ? ca / ia : 1, ia > ca ? 1 : ia / ca);
        u.uMap.value = tex;
        it.loadedAt = performance.now();
        it.loaded = true;
      }
    };
    worker(); worker(); worker();
  }

  /* ---- Logo cómic "Follert Creations" (canvas -> textura) ---- */
  function drawComicLogo() {
    const w = 1024, h = 512;
    const cv = doc.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.translate(w / 2, h / 2 + 6);
    g.rotate(-0.075);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const family = '"Bangers", Impact, "Arial Black", sans-serif';
    const lines = [
      { text: 'FOLLERT', y: -96, size: 230, maxW: 880, top: '#F7FAFC', bottom: '#BDD8E9' },
      { text: 'CREATIONS', y: 92, size: 170, maxW: 800, top: '#7BBDE8', bottom: '#49769F' }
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
      g.lineWidth = size * 0.3; g.strokeStyle = '#F7FAFC'; g.strokeText(ln.text, 0, ln.y);
      g.lineWidth = size * 0.19; g.strokeStyle = '#001D39'; g.strokeText(ln.text, 12, ln.y + 14);
      g.fillStyle = '#001D39'; g.fillText(ln.text, 12, ln.y + 14);
      g.lineWidth = size * 0.19; g.strokeStyle = '#001D39'; g.strokeText(ln.text, 0, ln.y);
      g.fillStyle = grad; g.fillText(ln.text, 0, ln.y);
    });
    return cv;
  }

  /* ---- Sello central: sunburst + anillos + logo ---- */
  const emblemU = {
    uLogo: { value: null }, uLogoOn: { value: 0 }, uAlpha: { value: 0 },
    uFoam: { value: C.c200 }, uDeep: { value: C.c950 }, uC800: { value: C.c800 }, uC600: { value: C.c600 }
  };
  const emblem = new Mesh(new PlaneGeometry(1.9, 1.9), new ShaderMaterial({
    uniforms: emblemU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D uLogo; uniform float uLogoOn, uAlpha; uniform vec3 uFoam, uDeep, uC800, uC600; varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float aa = max(fwidth(r), 0.002);
        float disc = 1.0 - smoothstep(0.92 - aa, 0.92 + aa, r);
        float rs = length(p - vec2(0.03, -0.03)) * 2.0;
        float shadow = (1.0 - smoothstep(0.92 - aa, 0.92 + aa, rs)) * (1.0 - disc);
        float rays = smoothstep(-0.1, 0.1, sin(atan(p.y, p.x) * 6.0));
        vec3 col = mix(uC800, uC600, rays * smoothstep(0.3, 0.9, r));
        float outline = smoothstep(0.86 - aa, 0.86 + aa, r);
        col = mix(col, uDeep, outline);
        float il = 1.0 - smoothstep(0.012, 0.012 + aa * 2.0, abs(r - 0.8));
        col = mix(col, uFoam, il);
        vec2 lp = vec2(p.x / 0.82 + 0.5, p.y / 0.41 + 0.5);
        float inLogo = step(0.0, lp.x) * step(lp.x, 1.0) * step(0.0, lp.y) * step(lp.y, 1.0);
        vec4 lg = texture2D(uLogo, lp) * inLogo * uLogoOn;
        col = mix(col, lg.rgb, lg.a);
        vec3 outc = mix(uDeep, col, disc);
        float a = max(max(disc, shadow * 0.65), lg.a);
        gl_FragColor = vec4(outc, a * uAlpha);
      }`
  }));
  emblem.frustumCulled = false;
  scene.add(emblem);

  function buildLogoTexture() {
    const tex = new CanvasTexture(drawComicLogo());
    tex.anisotropy = maxAniso;
    if (emblemU.uLogo.value) emblemU.uLogo.value.dispose();
    emblemU.uLogo.value = tex;
    emblemU.uLogoOn.value = 1;
  }
  buildLogoTexture();
  if (doc.fonts && doc.fonts.load) {
    doc.fonts.load('200px "Bangers"').then(buildLogoTexture).catch(() => { /* usa la tipografía de respaldo */ });
  }

  /* ---------- Tamaño y resolución adaptativa ---------- */
  let W = 1, H = 1, dpr = Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2);
  function applySize() {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const aspect = camera.aspect;
    const half = aspect < 0.8 ? 2.5 : 2.95;
    const dist = half / (Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, aspect));
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();
    camU.value = dist;
    const base = aspect < 0.8 ? 1.3 : 1;
    items.forEach((it) => { it.base = base; });
    bgU.uAspect.value = aspect;
    bubbleU.uScale.value = H * dpr * 0.5;
  }
  applySize();
  new ResizeObserver(applySize).observe(stage);

  /* ---------- Interacción ---------- */
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const meshes = items.map((it) => it.mesh);
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(meshes, false);
    let best = null, bestZ = -9;
    for (const h of hits) {
      const it = h.object.userData.item;
      if (!it.visible || it.alpha < 0.5 || it.z < -0.15) continue;
      const u = h.uv;
      const px = Math.abs((u.x - 0.5) * (CARD.x + PAD * 2)), py = Math.abs((u.y - 0.5) * (CARD.y + PAD * 2));
      if (px > CARD.x / 2 || py > CARD.y / 2) continue;
      if (it.z > bestZ) { best = it; bestZ = it.z; }
    }
    return best;
  }
  const setHover = (it) => {
    S.hover = it;
    stage.classList.toggle('is-hover', !!it);
  };

  stage.addEventListener('pointerdown', (e) => {
    if (!S.entered || dialog.open) return;
    S.drag = { x: e.clientX, y: e.clientY };
    S.moved = 0;
    S.goal = null;
    S.velX = S.velY = 0;
    stage.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (S.drag) {
      const dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.drag.x = e.clientX; S.drag.y = e.clientY;
      S.moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0058;
      S.rotY += dx * k;
      S.rotX = clamp(S.rotX + dy * k, -1.15, 1.15);
      S.velY = lerp(S.velY, dx * k, 0.5);
      S.velX = lerp(S.velX, dy * k, 0.5);
      if (S.moved > 6) setHover(null);
    } else if (finePointer && S.entered && !dialog.open && e.target === canvas) {
      setHover(pick(e.clientX, e.clientY));
    }
  }, { passive: true });
  const endDrag = (e) => {
    if (!S.drag) return;
    const wasTap = S.moved <= 6;
    S.drag = null;
    stage.classList.remove('is-dragging');
    if (wasTap && e && e.type === 'pointerup' && e.target === canvas) {
      const it = pick(e.clientX, e.clientY);
      if (it) openItem(it);
    }
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', () => { if (!S.drag) setHover(null); });

  const angleDiff = (a, b) => {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  flyTo = (it) => {
    const p = it.tgt;
    const h = Math.hypot(p.x, p.z) || 1e-6;
    S.goal = { y: -Math.atan2(p.x, p.z), x: clamp(Math.atan2(p.y, h), -1.1, 1.1) };
    S.velX = S.velY = 0;
  };
  items.forEach((it) => {
    it.el.addEventListener('focus', () => {
      if (it.el.matches(':focus-visible') && !dialog.open) { S.focus = it; flyTo(it); }
    });
    it.el.addEventListener('blur', () => { if (S.focus === it) S.focus = null; });
  });

  /* ---------- Etiqueta ---------- */
  const tv = new Vector3();
  let tipItem = null;
  function placeTip(it) {
    if (!tip) return;
    if (!it) { if (tipItem) { tip.hidden = true; tipItem = null; } return; }
    if (it !== tipItem) {
      tipItem = it;
      tip.firstElementChild.textContent = it.title;
      tip.lastElementChild.textContent = it.code;
      tip.hidden = false;
    }
    tv.set(0, 0, 0).applyMatrix4(it.mesh.matrixWorld);
    tv.y -= (CARD.y / 2) * it.mesh.scale.x;
    tv.project(camera);
    const x = clamp((tv.x * 0.5 + 0.5) * W, 110, W - 110);
    const y = clamp((-tv.y * 0.5 + 0.5) * H + 14, 70, H - 90);
    tip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
  }

  /* ---------- Bucle ---------- */
  const tmp = new Vector3();
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let last = 0, perfAcc = 0, perfN = 0, running = false;

  function frame(ms) {
    if (doc.hidden || !S.entered || dialog.open) { last = 0; return; }
    if (!last) last = ms;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    const k = dt * 60;

    perfAcc += dt; perfN++;
    if (perfN >= 90) {
      if (perfAcc / perfN > 0.026 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); applySize(); }
      perfAcc = 0; perfN = 0;
    }

    const intro = reduce ? 1 : clamp((ms - S.introStart) / 1600, 0, 1);
    const ie = easeOut(intro);

    if (S.goal) {
      const f = 1 - Math.pow(1 - 0.085, k);
      S.rotY += angleDiff(S.goal.y, S.rotY) * f;
      S.rotX += (S.goal.x - S.rotX) * f;
      if (Math.abs(angleDiff(S.goal.y, S.rotY)) < 0.002 && Math.abs(S.goal.x - S.rotX) < 0.002) S.goal = null;
    } else if (!S.drag) {
      S.rotY += S.velY * k;
      S.rotX = clamp(S.rotX + S.velX * k, -1.15, 1.15);
      const damp = Math.pow(0.94, k);
      S.velY *= damp; S.velX *= damp;
      if (!reduce && Math.abs(S.velY) < 0.0008 && !S.hover && !S.focus) S.rotY += 0.0016 * k;
    }
    group.rotation.set(S.rotX, S.rotY, 0);
    group.updateMatrixWorld(true);

    const t = reduce ? 0 : ms / 1000;
    bgU.uTime.value = t;
    bubbleU.uTime.value = t;

    const hoverTarget = S.hover || S.focus;
    const lf = 1 - Math.pow(1 - 0.08, k);
    const hf = 1 - Math.pow(1 - 0.16, k);
    const radius = R * (0.25 + 0.75 * ie);

    for (const it of items) {
      it.pos.lerp(it.tgt, lf);
      it.pos.normalize();
      const m = it.mesh;
      m.position.copy(it.pos).multiplyScalar(radius);
      tmp.copy(m.position).applyEuler(group.rotation);
      it.z = tmp.z / R;
      it.alpha = lerp(it.alpha, it.visible ? 1 : 0, lf);
      it.hv = lerp(it.hv, hoverTarget === it ? 1 : 0, hf);
      const u = m.material.uniforms;
      u.uLoaded.value = it.loaded ? clamp((ms - it.loadedAt) / 600, 0, 1) : 0;
      u.uAlpha.value = it.alpha * ie;
      u.uHover.value = it.hv;
      m.scale.setScalar((it.base || 1) * (0.6 + 0.4 * ie) * (1 + 0.07 * it.hv) * (0.85 + 0.15 * it.alpha));
      m.quaternion.copy(group.quaternion).invert();

      const front = it.z > -0.2 && it.alpha > 0.5 && intro > 0.6;
      if (front !== it.front) {
        it.front = front;
        it.el.tabIndex = front ? 0 : -1;
        it.el.setAttribute('aria-hidden', front ? 'false' : 'true');
      }
    }
    emblemU.uAlpha.value = ie;
    emblem.scale.setScalar((camera.aspect < 0.8 ? 1.25 : 1) * (0.7 + 0.3 * ie));

    placeTip(hoverTarget && hoverTarget.z > -0.15 ? hoverTarget : null);
    renderer.render(scene, camera);
  }

  startScene = () => {
    loadAll();
    if (running) return;
    running = true;
    renderer.setAnimationLoop(frame);
  };

  doc.addEventListener('visibilitychange', () => { last = 0; });
  dialog.addEventListener('close', () => { last = 0; });

  /* ---------- Arranque ---------- */
  if (alreadyEntered || hashItem) enter(true);
  if (hashItem) window.setTimeout(() => openItem(hashItem), 300);
})();
