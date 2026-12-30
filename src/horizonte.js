// @ts-check
// Una trayectoria en coordenadas de pantalla. Cada sección recorta su parte
// para que la luz pase por detrás de las fotografías y la tipografía.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const main = document.querySelector('main#contenido');
const coast = document.querySelector('#audiovisual .coast');
const clamp = (/** @type {number} */ n) => Math.min(1, Math.max(0, n));

function sunset() {
  if (!main || !coast || motion.matches) return;
  const chapters = Array.from(main.querySelectorAll(':scope > section'));
  const layers = chapters.map(section => {
    const sky = document.createElement('div');
    const disc = document.createElement('div');
    sky.className = 'solar-sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.append(disc);
    section.append(sky);
    return { section, sky, disc };
  });
  const waves = Array.from(coast.querySelectorAll('path'));
  const footer = main.querySelector('#contacto footer');
  let pending = 0;
  function draw() {
    pending = 0;
    const w = document.documentElement.clientWidth;
    const h = innerHeight;
    const compact = w <= 720;
    const boxes = layers.map(({sky}) => sky.getBoundingClientRect());
    const last = layers[layers.length - 1].section.getBoundingClientRect();
    const horizon = footer?.getBoundingClientRect().height || h * .14;
    const travel = Math.max(1, last.bottom - boxes[0].top - h);
    const p = clamp(-boxes[0].top / travel);
    const water = clamp((h - boxes[1].top) / (h + boxes[1].height));
    const dusk = clamp((h - last.top) / Math.min(h,last.height));
    const radius = Math.min(w * (compact ? .177 : .115), h * .205, 184);
    const x = w * ((compact ? .85 : .80) + .105 * Math.sin(p * Math.PI) + (compact ? -.13 : -.19) * dusk);
    const start = compact ? Math.min(130, Math.max(106, h * .135)) : h * .21;
    const y = start + (h - horizon + radius * .18 - start) * p;
    const endSky = layers[layers.length - 1].sky;
    if (endSky.style.getPropertyValue('--horizon') !== horizon + 'px') {
      endSky.style.setProperty('--horizon', horizon + 'px');
    }
    const scale = .62 + .43 * Math.sin(Math.PI * p) + .34 * dusk;
    const light = .94 - .54 * Math.sin(Math.PI * p) + .05 * dusk;
    layers.forEach(({disc}, i) => {
      const box = boxes[i];
      disc.style.transform = 'translate3d(' + (x-box.left-100) + 'px,' +
        (y-box.top-100) + 'px,0) scale(' + (radius*scale/100) + ')';
      disc.style.opacity = String(light);
    });
    waves.forEach((wave,i) => wave.style.transform =
      'translate(' + ((i ? 68 : -48)*water) + 'px,' + ((i ? -60 : -20)*water) + 'px)');
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(draw);
  }
  main.classList.add('solar-story');
  draw();
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
  chapters.forEach(el => observer?.observe(el));
  if (footer) observer?.observe(footer);
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  return () => {
    cancelAnimationFrame(pending);
    observer?.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('pageshow', schedule);
    main.classList.remove('solar-story');
    layers.forEach(({sky}) => sky.remove());
    waves.forEach(wave => wave.style.removeProperty('transform'));
  };
}
let stop = sunset();
function reset() {
  stop?.();
  stop = sunset();
}
motion.addEventListener('change',reset);
if (import.meta.hot) import.meta.hot.dispose(() => {
  motion.removeEventListener('change',reset);
  stop?.();
});
