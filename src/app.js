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
  const current = sections.findLastIndex(el=>el.getBoundingClientRect().top <= innerHeight*.38);
  highlights.forEach((a,i)=>{
    if(i===current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  header.classList.toggle('scrolled',scrollY>24);
  header.classList.toggle('dark',!reduced.matches && find('#perfil').getBoundingClientRect().top < innerHeight*.55);
  if (!compact.matches && current<=0) {
    const focused = projects.find(a=>a.matches(':focus-visible'));
    const closest = projects.find(a=>a.getBoundingClientRect().bottom>innerHeight*.42);
    feature(focused || closest || projects.at(-1));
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
motion.add('(min-width: 768px)', () => {
  gsap.set('.peak',{attr:{y:'49%',height:'27%'}});
});
motion.add('(prefers-reduced-motion: no-preference)', () => {
  const stage = gsap.timeline({paused:true,defaults:{ease:'none',immediateRender:false}});
  const at = selector => find(selector).getBoundingClientRect().top + scrollY;
  const build = () => {
    const mobile = compact.matches;
    const end = Math.max(1,ScrollTrigger.maxScroll(window));
    const work = at('#audiovisual');
    const journal = at('#cuaderno');
    const photo = at('#fotografia');
    const art = at('#arte');
    const dusk = at('#ocaso');
    const night = at('#perfil') - innerHeight*.86;
    const positions = [0,work*.72,journal,photo,art,dusk+innerHeight*.08,night,end];
    stage.pause(0).clear();
    function track(el,prop,values,attr=false){
      const spec = v => attr ? {attr:{[prop]:v}} : {[prop]:v};
      for(let i=1;i<positions.length;i++){
        const t = positions[i-1];
        stage.fromTo(el,spec(values[i-1]),{...spec(values[i]),duration:positions[i]-t},t);
      }
    }
    const percent = (el,prop,vals) => track(el,prop,vals.map(v=>v+'%'),true);
    const slim = mobile ? .66 : .76;
    track('.islands','scaleY',[1,slim,.82,slim,.78,1,.87,.82]);
    track('.islands','yPercent',[0,17,16,11,15,0,14,14]);
    track('.islands','opacity',[1,.19,.17,.16,.18,1,.16,.18]);
    track('.mist','opacity',[0,.25,.2,.22,.3,0,.25,.2]);
    track('#fog stop','stopColor',['#ffdbad','#ffdfa8','#ffc690','#fadab1','#ffad7f','#f86c37','#633e50','#17355a']);
    track('.peak','opacity',[1,.62,.82,.58,.7,1,.85,.72]);
    percent('.peak','x',[23,6,-13,-25,-5,2,11,46]);
    percent('.pine','x',[74,97,90,98,91,74,80,93]);
    percent('.point','x',[57,72,48,32,60,58,57,9]);
    percent('.cordillera','x',[-10,-16,-12,-6,-7,-10,-14,-18]);
    percent('.punta','x',[-5,-2,-6,-12,-9,-6,-1,0]);
    percent('.bandada','x',[mobile?34:46,66,64,65,60,32,13,-20]);
    percent('.bandada','y',[16,14,17,14,14,27,17,5]);
    percent('.haze','x',[-13,-20,-12,-4,-9,-21,-18,-14]);
    track('.haze','opacity',[.82,.25,.28,.24,.24,.8,.12,.05]);
    track('.bandada','opacity',[1,.12,.16,.15,.16,1,.18,0]);
    const sunX = [78,102,99,102,101,54,50,34];
    track('#sun','opacity',[1,.23,.22,.22,.26,1,0,0]);
    percent('#sun','cx',sunX);
    percent('#sun','cy',[24,22,36,48,58,63,75,82]);
    percent('#sun','r',[10,6,5,6,7,10,9,7]);
    track('#sun','fill',['#d9432e','#ed6240','#e95730','#e64c2c','#e93c27','#ff3f24','#ffb25a','#ffc775']);
    track('.stars','opacity',[0,0,0,0,0,.05,1,1]);
    track('#sky stop:nth-child(1)','stopColor',['#89b4cf','#f8efdd','#f7eedf','#cddfeb','#f7ebd8','#bf5250','#142d48','#10233b']);
    track('#sky stop:nth-child(2)','stopColor',['#fff0cc','#fff6e7','#fff6e7','#fff6e7','#fff6e7','#ffb26e','#213c59','#183653']);
    track('#sky stop:nth-child(3)','stopColor',['#f89058','#f5e6ca','#f8debf','#dae6ed','#f7d7b9','#f45c32','#213c59','#183653']);
    track('#water stop:first-child','stopColor',['#2c7894','#296080','#286888','#307e9a','#1c6987','#973f45','#233960','#214969']);
    track('#water stop:last-child','stopColor',['#174271','#113866','#1c426b','#0d325e','#11436f','#182f59','#0e2548','#081c39']);
    percent('.sail','x',[48,44,38,34,29,25,22,19]);
    percent('.glint','x',sunX.map(x=>x-14));
    track('.glint','opacity',[.2,.08,.07,.12,.35,1,0,0]);
    track('.lookout','xPercent',[0,-110,-110,-84,-103,0,-25,-105]);
    percent('.grass','x',[88,103,94,102,90,83,86,98]);
    stage.fromTo('.mast',{yPercent:0,autoAlpha:1},{yPercent:-20,autoAlpha:0,duration:work*.22},work*.06);
    stage.progress(Math.min(1,scrollY/end));
  };
  build();
  ScrollTrigger.addEventListener('refreshInit',build);
  ScrollTrigger.create({animation:stage,start:0,end:'max',scrub:true});
  gsap.fromTo('.prints img:not(:last-child)',{x:0,y:0,rotation:0,xPercent:0},{
    rotation:i=>i?13:-13,xPercent:i=>i?36:-36,ease:'power2.out',
    scrollTrigger:{trigger:'.prints',start:'top 90%',end:'center 55%',scrub:.35}
  });
  gsap.timeline({repeat:-1,yoyo:true,defaults:{ease:'sine.inOut',duration:4}})
    .to('#axis',{scaleX:.72},0).to('.breakers',{x:30,y:2},0).to('.sail path',{y:2},0);
  return () => ScrollTrigger.removeEventListener('refreshInit',build);
});
motion.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.fromTo('#fotografia figure:last-child',{y:30},{y:-30,ease:'none',
    scrollTrigger:{trigger:'#fotografia',start:'top bottom',end:'bottom top',scrub:.35}});
});
new ResizeObserver(() => ScrollTrigger.refresh()).observe(find('main'));
const copy=document.querySelector('.copy');
if(navigator.clipboard){
  copy.hidden=false;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(document.querySelector('#contacto a[href^="mailto:"]').href.slice(7));copy.textContent='Correo copiado';setTimeout(()=>{copy.textContent='Copiar correo'},2200)}
    catch{copy.textContent='Selecciona el correo para copiarlo'}
  };
}
