// Una toma continua. Las distancias se recalculan al cambiar el contenido.
const scene = document.getElementById('litoral');
const [sky, sun, birds, water, point, rocks] = scene.children;
const reflection = water.firstElementChild;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = v => Math.max(0, Math.min(1, v));
function ease(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}
let width, height, range, radius, frame;
function paint() {
  frame = 0;
  const y = Math.max(0, scrollY);
  const t = clamp(y / range);
  const start = ease(y / height);
  const end = ease(1 - (range - y) / height);
  const still = motion.matches;
  const x = width * (still ? .76 : .77 - .55 * ease(t / .52) + .36 * ease((t - .52) / .48));
  const opening = width <= 720 ? .15 : .225;
  const altitude = still ? opening * height : height * (opening + (.77 - opening) * t) + radius * .28 * end;
  const travel = still ? 0 : 2 * t - 1;
  sky.style.opacity = start;
  sun.style.transform = 'translate3d(' + (x-radius) + 'px,' + (altitude-radius) + 'px,0)';
  sun.style.opacity = .87 - .57 * start + .7 * end;
  birds.style.transform = 'translate3d(' + (-travel*18) + 'vw,' + travel*7 + 'vh,0)';
  reflection.style.transform = 'translateX(' + (x-radius) + 'px)';
  point.style.transform = 'translateX(' + travel*3 + 'vw)';
  rocks.style.transform = 'translateX(' + (-travel*5) + 'vw)';
  water.style.opacity = .12 * start + .88 * end;
  point.style.opacity = .11 * start + .74 * end;
  rocks.style.opacity = .15 * start + .85 * end;
}
function measure() {
  width = scene.clientWidth;
  height = Math.max(1, scene.clientHeight);
  range = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  radius = sun.offsetWidth / 2;
  schedule();
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint);
}
measure();
addEventListener('scroll', schedule, {passive:true});
addEventListener('resize', measure);
addEventListener('pageshow', measure);
motion.addEventListener?.('change', schedule);
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
