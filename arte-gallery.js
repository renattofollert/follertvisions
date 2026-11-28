/* ==========================================================================
   FOLLERT CREATIONS — Esfera de piezas
   - Portada con botón que sigue al cursor y entrada con fundido.
   - Esfera 3D (proyección propia, sin librerías): arrastrar, inercia, autorrotación.
   - Filtros por disciplina que reordenan la esfera.
   - Expediente en <dialog> accesible con anterior/siguiente, teclado y tira de miniaturas.
   - Reloj de Santiago, contador de piezas exploradas, enlace directo por #slug.
   ========================================================================== */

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
  const orbEls = $$('[data-orb]');
  const cover = $('#cover');
  const enterBtn = $('#enterBtn');
  const dialog = $('#dossier');
  if (!stage || !orbEls.length || !dialog) return;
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
    pos: { x: 0, y: 0, z: 1 },
    tgt: { x: 0, y: 0, z: 1 },
    alpha: 0,
    state: { front: null, tab: null }
  }));

  /* ---------- Distribución en esfera (espiral de Fibonacci) ---------- */
  function fib(i, m) {
    const y = 1 - ((i + 0.5) / m) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * 2.399963229728653;
    return { x: Math.cos(phi) * r, y, z: Math.sin(phi) * r };
  }
  function layout(initial) {
    const vis = items.filter((it) => it.visible);
    const m = Math.max(vis.length, 14);
    vis.forEach((it, k) => {
      it.tgt = fib(Math.floor((k * m) / vis.length), m);
      if (initial) it.pos = { ...it.tgt };
    });
    if (initial) items.filter((it) => !it.visible).forEach((it) => { it.pos = { ...it.tgt }; });
  }
  layout(true);

  /* ---------- Estado de cámara ---------- */
  let rotY = 0.6, rotX = -0.18, velY = 0, velX = 0;
  let goal = null;
  let drag = null;
  let lastMoved = 0;
  let entered = false;
  let introStart = 0;
  let width = 0, height = 0, cx = 0, cy = 0, R = 0;
  const DIST = 3.4;

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    cx = width / 2;
    cy = height / 2 + (width < 760 ? 10 : 0);
    R = width < 760 ? Math.min(width * 0.38, height * 0.3) : Math.min(width * 0.38, height * 0.36);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function angleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function flyTo(item) {
    const p = item.tgt;
    const h = Math.hypot(p.x, p.z) || 1e-6;
    goal = { y: -Math.atan2(p.x, p.z), x: clamp(Math.atan2(p.y, h), -1.1, 1.1) };
    velX = velY = 0;
  }

  /* ---------- Arrastre con inercia ---------- */
  stage.addEventListener('pointerdown', (e) => {
    if (!entered || dialog.open) return;
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    lastMoved = 0;
    goal = null;
    velX = velY = 0;
    stage.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    lastMoved = drag.moved;
    const k = 0.0058;
    rotY += dx * k;
    rotX = clamp(rotX + dy * k, -1.15, 1.15);
    velY = lerp(velY, dx * k, 0.5);
    velX = lerp(velX, dy * k, 0.5);
  }, { passive: true });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    stage.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ---------- Bucle de dibujo ---------- */
  function frame(now) {
    window.requestAnimationFrame(frame);
    if (doc.hidden) return;

    let intro = 1;
    if (!entered) intro = 0;
    else if (!reduce) intro = clamp((now - introStart) / 1600, 0, 1);
    const ie = 1 - Math.pow(1 - intro, 3);

    if (goal) {
      rotY += angleDiff(goal.y, rotY) * 0.085;
      rotX += (goal.x - rotX) * 0.085;
      if (Math.abs(angleDiff(goal.y, rotY)) < 0.002 && Math.abs(goal.x - rotX) < 0.002) goal = null;
    } else if (!drag) {
      rotY += velY;
      rotX = clamp(rotX + velX, -1.15, 1.15);
      velY *= 0.94;
      velX *= 0.94;
      if (!reduce && entered && !dialog.open && Math.abs(velY) < 0.0008) rotY += 0.0016;
    }

    const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX);

    for (const it of items) {
      const p = it.pos, t = it.tgt;
      p.x = lerp(p.x, t.x, 0.08);
      p.y = lerp(p.y, t.y, 0.08);
      p.z = lerp(p.z, t.z, 0.08);
      const n = Math.hypot(p.x, p.y, p.z) || 1;
      const x0 = p.x / n, y0 = p.y / n, z0 = p.z / n;

      const x1 = x0 * cY + z0 * sY;
      const z1 = -x0 * sY + z0 * cY;
      const y2 = y0 * cX - z1 * sX;
      const z2 = y0 * sX + z1 * cX;

      it.alpha = lerp(it.alpha, it.visible ? 1 : 0, 0.1);
      const s = DIST / (DIST - z2);
      const px = cx + x1 * R * s * ie;
      const py = cy - y2 * R * s * ie;
      const depth = (z2 + 1) / 2;
      const opacity = (0.14 + 0.86 * Math.pow(depth, 1.3)) * it.alpha * ie;
      const scale = s * (0.55 + 0.45 * ie) * (0.82 + 0.18 * it.alpha);

      const el = it.el;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(Math.round((z2 + 1) * 100) + 1);

      const front = z2 > -0.2 && it.alpha > 0.5 && intro > 0.6;
      if (front !== it.state.front) {
        it.state.front = front;
        el.style.pointerEvents = front ? 'auto' : 'none';
        el.tabIndex = front ? 0 : -1;
        el.setAttribute('aria-hidden', front ? 'false' : 'true');
      }
    }
  }

  /* ---------- Portada ---------- */
  function enter(skipAnim) {
    if (entered) return;
    entered = true;
    introStart = performance.now();
    body.classList.add('is-entered');
    try { sessionStorage.setItem('fc-entered', '1'); } catch (_) { /* opcional */ }
    if (skipAnim || reduce) {
      cover.hidden = true;
    } else {
      cover.classList.add('is-leaving');
      window.setTimeout(() => { cover.hidden = true; }, 1100);
    }
    window.setTimeout(() => stage.focus({ preventScroll: true }), skipAnim ? 0 : 400);
  }

  let alreadyEntered = false;
  try { alreadyEntered = sessionStorage.getItem('fc-entered') === '1'; } catch (_) { /* opcional */ }
  const hashSlug = decodeURIComponent((window.location.hash || '').replace('#', ''));
  const hashItem = items.find((it) => it.slug === hashSlug);
  if (alreadyEntered || hashItem) enter(true);

  enterBtn?.addEventListener('click', () => enter(false));
  cover?.addEventListener('click', (e) => { if (e.target === cover) enter(false); });

  if (finePointer && !reduce && cover && enterBtn) {
    let tx = window.innerWidth / 2, ty = window.innerHeight * 0.78, bx = tx, by = ty, seen = false;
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
      if (entered || cover.hidden) return;
      if (seen) {
        bx = lerp(bx, tx, 0.14);
        by = lerp(by, ty, 0.14);
        enterBtn.style.left = bx.toFixed(1) + 'px';
        enterBtn.style.top = by.toFixed(1) + 'px';
      }
      window.requestAnimationFrame(follow);
    };
    window.requestAnimationFrame(follow);
  }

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

  /* ---------- Reloj de Santiago ---------- */
  const clock = $('#clock');
  if (clock) {
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch (_) { fmt = null; }
    const tick = () => { clock.textContent = fmt ? fmt.format(new Date()) : new Date().toLocaleTimeString(); };
    tick();
    window.setInterval(tick, 1000);
  }

  /* ---------- Expediente ---------- */
  const dImg = $('#d-image'), dTitle = $('#d-title'), dCode = $('#d-code'), dColl = $('#d-collection');
  const dDesc = $('#d-desc'), dDisc = $('#d-discipline'), dCount = $('[data-d-counter]');
  const dPrev = $('[data-d-prev]'), dNext = $('[data-d-next]'), dClose = $('[data-d-close]');
  const strip = $('#filmstrip');
  let current = null, lastFocus = null;
  let seenSet = new Set();
  try {
    const stored = JSON.parse(sessionStorage.getItem('fc-seen') || '[]');
    if (Array.isArray(stored)) seenSet = new Set(stored.filter((s) => typeof s === 'string'));
  } catch (_) { seenSet = new Set(); }
  const paintSeen = () => $$('[data-seen]').forEach((o) => { o.textContent = String(seenSet.size); });
  paintSeen();

  const visibleItems = () => items.filter((it) => it.visible);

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
    const i = list.indexOf(current);
    render(list[(i + dir + list.length) % list.length]);
  }

  items.forEach((it) => {
    it.el.addEventListener('click', (e) => {
      if (lastMoved > 6) { e.preventDefault(); lastMoved = 0; return; }
      openItem(it);
    });
    it.el.addEventListener('focus', () => {
      if (it.el.matches(':focus-visible') && !dialog.open) flyTo(it);
    });
  });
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

  /* ---------- Inicio ---------- */
  window.requestAnimationFrame(frame);
  if (hashItem) window.setTimeout(() => openItem(hashItem), 300);
})();
