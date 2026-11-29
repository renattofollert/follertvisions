// Luz del hero que sigue al cursor, con inercia (lerp). Sin librerías.
// Solo con mouse (hover:hover) y sin prefers-reduced-motion.
const hero = document.querySelector('.hero-section');
const light = hero?.querySelector('.fv-hero-light');
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && light && canHover && !reduced) {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;

  const tick = () => {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    hero.style.setProperty('--fv-mx', x.toFixed(1) + 'px');
    hero.style.setProperty('--fv-my', y.toFixed(1) + 'px');
    raf = Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
}