import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const header = find('header');
const menu = find('#menu');
const nav = find('#routes');
const compact = matchMedia('(max-width: 820px)');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Cerrar' : 'Menú';
  nav.hidden = compact.matches && !open;
  header.classList.toggle('expanded', open);
}
menu.hidden = !compact.matches;
setMenu(false);
compact.addEventListener('change', () => { menu.hidden = !compact.matches; setMenu(false); });
menu.onclick = () => setMenu(nav.hidden);
header.addEventListener('click', e => {if (e.target.closest('a')) setMenu(false);});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {setMenu(false);menu.focus();}
});
document.addEventListener('pointerdown',e => {if (!header.contains(e.target)) setMenu(false);});
header.addEventListener('focusout',e => {if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);});
const highlights = [...nav.querySelectorAll('a[href^="#"]'),find('.contact-link')];
const sections = highlights.map(a=>find(a.hash));
const projects = [...document.querySelectorAll('.project')];
const showcase = find('.showcase');
const photo = showcase.querySelector('img');
let request = 0;
let looking = null;
async function feature(link) {
  if (compact.matches || link === looking) return;
  looking = link;
  const order = ++request;
  const next = link.querySelector('img');
  next.loading='eager';
  try { await next.decode(); } catch { if(order===request) looking=null;return; }
  if(order !== request) return;
  for (const item of projects) item.classList.toggle('featured',item===link);
  showcase.href=link.href;
  showcase.setAttribute('aria-label','Abrir '+link.querySelector('h3').textContent.trim());
  if(photo.src===next.src) return;
  photo.src=next.src;
  photo.alt=next.alt;
  if(!reduced.matches) gsap.fromTo(photo,{opacity:.45},{opacity:1,duration:.22,overwrite:true});
}
for(const link of projects){
  link.onpointerenter = e=>{if(e.pointerType==='mouse')feature(link);};
  link.onfocus = ()=>feature(link);
}
let scheduled = false;
function updateView(){
  scheduled=false;
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? sections.length-1 : sections.findLastIndex(el=>el.getBoundingClientRect().top <= innerHeight*.38);
  const sunset = find('#ocaso').getBoundingClientRect();
  const inSunset = sunset.top < innerHeight*.38 && sunset.bottom > innerHeight*.38;

  highlights.forEach((a,i)=>{
    if(inSunset ? a.hash==="#perfil" : i===current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  header.style.setProperty('--read',Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))));
  header.classList.toggle('scrolled',scrollY>1);
  header.classList.toggle('dark',sunset.bottom < header.offsetHeight);
  if (!compact.matches && current<=0) {
    const focused = projects.find(a=>a.matches(':focus-visible'));
    const hovered = matchMedia('(hover:hover)').matches && projects.find(a=>a.matches(':hover'));
    const closest = projects.find(a=>a.getBoundingClientRect().bottom>innerHeight*.42);
    feature(focused || hovered || closest || projects.at(-1));
  }
}
function schedule(){
  if(!scheduled){scheduled=true;requestAnimationFrame(updateView);}
}
window.addEventListener('scroll', schedule, {passive:true});
window.addEventListener('resize', schedule);
window.addEventListener('pageshow', schedule);
reduced.addEventListener('change',schedule);
updateView();

// Tres fotografías desde la perspectiva de quienes esperan su turno.
const sequence = find('.sequence');
const frame = sequence.querySelector('img');
const caption = sequence.querySelector('[aria-live]');
const controls = sequence.querySelector('.steps');
const shots = [
  [frame.getAttribute('src'),frame.alt,'Al pie de la roca'],
  ['/projects/titanes-del-mar/observacion.webp','Una escaladora vista desde el jurado','Desde el jurado'],
  ['/projects/titanes-del-mar/comunidad.webp','Retrato con stickers de Zona Boulder','Después de competir']
];
let current = 0;
let requested = 0;
let pending = 0;
async function step(delta) {
  const id = ++pending;
  requested = (requested + delta + shots.length) % shots.length;
  const [src,alt,title] = shots[requested];
  const next = new Image();
  next.src = src;
  try {
    await next.decode();
  } catch {
    if (id === pending) {
      requested = current;
      caption.textContent = 'No cargó la foto. Inténtalo de nuevo.';
    }
    return;
  }
  if (id !== pending) return;
  current = requested;
  frame.src = src;
  frame.alt = alt;
  caption.textContent = '0' + (current + 1) + ' / 03 · ' + title;
  if (!reduced.matches) gsap.fromTo(frame,{opacity:.55},{opacity:1,duration:.32,overwrite:true});
}
controls.hidden = false;
controls.firstElementChild.onclick = () => step(-1);
controls.lastElementChild.onclick = () => step(1);
sequence.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

// Una cámara para todo el recorrido. Las posiciones se calculan a partir del contenido.
const motion = gsap.matchMedia();
motion.add('(prefers-reduced-motion: no-preference)', () => {
  // Each scene uses its own measured scroll span, including after a rotation.
  const scene = (trigger,start,end) => gsap.timeline({
    defaults:{ease:'none'}, scrollTrigger:{trigger,start,end,scrub:true,invalidateOnRefresh:true}
  });
  scene('#hero','top top','bottom top')
    .to('#sun',{yPercent:33,xPercent:6,scale:.84,duration:1},0)
    .to('.flight',{xPercent:17,yPercent:-14,duration:1},0)
    .to('#layer-fg',{scale:1.045,duration:1},0);
  scene('#ocaso','top bottom','bottom top')
    .fromTo('.setting',{yPercent:-16},{yPercent:52,duration:1},0)
    .fromTo('#ocaso',{'--tide':'1.06'},{'--tide':'1',duration:1},0);
  gsap.fromTo('.prints img:not(:last-child)',{x:0,y:0,rotation:0,xPercent:0},{
    rotation:i=>i?13:-13,xPercent:i=>i?36:-36,ease:'power2.out',
    scrollTrigger:{trigger:'.prints',start:'top 90%',end:'center 55%',scrub:.35}
  });
});
motion.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.fromTo('#fotografia figure:last-child',{y:30},{y:-30,ease:'none',
    scrollTrigger:{trigger:'#fotografia',start:'top bottom',end:'bottom top',scrub:.35}});
});
new ResizeObserver(() => { if (!reduced.matches) ScrollTrigger.refresh(); schedule(); }).observe(find('main'));
const copy=document.querySelector('.copy');
if(navigator.clipboard){
  copy.hidden=false;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(document.querySelector('#contacto a[href^="mailto:"]').href.slice(7));copy.textContent='Correo copiado';setTimeout(()=>{copy.textContent='Copiar correo'},2200)}
    catch{copy.textContent='Selecciona el correo para copiarlo'}
  };
}

// Preserve the position of the selected work when the reader returns.
document.addEventListener('click', event => {
  const card = event.target.closest('.project,.showcase');
  if (!card || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  history.replaceState({...history.state, workScroll:{y:scrollY,width:innerWidth}},'');
});
window.addEventListener('pageshow', async event => {
  const point = history.state?.workScroll;
  if (!point || (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward')) return;
  const state = {...history.state};
  delete state.workScroll;
  history.replaceState(state,'');
  if (point.width !== innerWidth) return;
  await document.fonts.ready;
  requestAnimationFrame(() => {
    if (!reduced.matches) ScrollTrigger.refresh();
    scrollTo({top:point.y,behavior:'instant'});
  });
});
