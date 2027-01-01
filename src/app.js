import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const rows = [...document.querySelectorAll('.rows button')];
const preview = find('#preview img');
let selection = 0;

async function select(row, index) {
  const token = ++selection;
  find('#load-error').textContent = '';
  if (row.getAttribute('aria-pressed') === 'true') return;
  const source = new Image();
  source.src = row.dataset.src;
  try {
    await source.decode();
  } catch {
    if (token === selection) find('#load-error').textContent = 'No se pudo cargar la foto. Vuelve a intentarlo.';
    return;
  }
  if (token !== selection) return;
  for (const item of rows) item.setAttribute('aria-pressed', String(item === row));
  gsap.to('#axis', { x: (index - 2) * 9, duration: reduced.matches ? 0 : .55, overwrite: 'auto' });
  preview.src = source.src;
  preview.alt = row.dataset.alt;
  find('#preview figcaption').textContent = row.dataset.caption;
  if (!reduced.matches) gsap.fromTo(preview, { opacity: .65 }, { opacity: 1, duration: .3, overwrite: true });
}

rows.forEach((row, i) => {
  row.onpointerenter = event => { if (event.pointerType === 'mouse') select(row, i); };
  row.onfocus = () => { if (row.matches(':focus-visible')) select(row, i); };
  row.onclick = () => select(row, i);
});

const rail = find('.rail');
const dot = find('.rail span');
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate({ progress }) {
    dot.style.transform = 'translateY(' + progress * rail.clientHeight + 'px)';
    rail.style.color = find('#perfil').getBoundingClientRect().top < innerHeight * .5 ? 'var(--paper)' : '';
  }
});

// El tiempo de la secuencia corresponde a distancias reales de desplazamiento.
function coast() {
  const timeline = gsap.timeline({ paused: true });
  const anchor = id => find(id).offsetTop;
  const build = () => {
    const work = anchor('#audiovisual');
    const diary = anchor('#cuaderno');
    const gallery = anchor('#fotografia');
    const art = anchor('#arte');
    const profile = anchor('#perfil');
    const horizon = Math.max(art + 1, profile - innerHeight * .94);
    const end = ScrollTrigger.maxScroll(window);
    timeline.pause(0).clear();
    function track(target, property, stops) {
      for (let i = 1; i < stops.length; i++) {
        const [start, from] = stops[i - 1];
        const [finish, to] = stops[i];
        timeline.fromTo(target, { attr: { [property]: from } },
          { attr: { [property]: to }, duration: finish - start, ease: 'none', immediateRender: false }, start);
      }
    }
    track('#sun','cy',[[0,'24%'],[work,'66%'],[diary,'71%'],[gallery,'74%'],[art,'75%'],[horizon,'76%'],[profile,'100%'],[end,'110%']]);
    track('#sun','r',[[0,innerWidth > innerHeight * 1.9 ? '7%' : '10%'],[work,'9%'],[diary,'5%'],[gallery,'3%'],[horizon,'9%']]);
    // Anchor the headlands to the waterline as their height changes.
    const capes = [[0,60],[work,53],[diary,58],[gallery,55],[horizon,74]];
    track('.punta','y',capes.map(([t,y]) => [t,y+'%']));
    track('.punta','height',capes.map(([t,y]) => [t,(76-y)*1.25+'%']));
    track('.sail','x',[[0,'53%'],[gallery,'35%'],[horizon,'26%']]);
    timeline.to('.sail',{opacity:0,duration:horizon-art,ease:'none'},art);
    track('#night','y',[[0,'110%'],[art,'105%'],[horizon,'76%'],[profile,'0%']]);
    track('.roquerio','y',[[0,'69%'],[work,'78%'],[gallery,'69%'],[horizon,'102%']]);
    timeline.fromTo('.bandada',{opacity:1},{x:90,opacity:0,duration:work*.65},0);
    timeline.fromTo('.glint',{opacity:0},{opacity:1,duration:work*.7},work*.25);
    timeline.fromTo('.glint',{opacity:1},{opacity:.35,duration:gallery-diary,immediateRender:false},diary);
    timeline.progress(end ? scrollY/end : 0);
  };
  build();
  ScrollTrigger.addEventListener('refreshInit', build);
  ScrollTrigger.create({animation:timeline,start:0,end:'max',scrub:1});
  gsap.to('#axis',{scaleX:.86,duration:3.4,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.bandada path',{x:7,y:-5,duration:4,repeat:-1,yoyo:true,ease:'sine.inOut'});
  return () => ScrollTrigger.removeEventListener('refreshInit', build);
}
const motion = gsap.matchMedia();
motion.add('(prefers-reduced-motion: no-preference)', coast);
motion.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.to('.diptych figure', {
    y: i => i ? -24 : 24, ease:'none',
    scrollTrigger:{trigger:'.diptych', start:'top bottom',end:'bottom top',scrub:1}
  });
});
new ResizeObserver(() => ScrollTrigger.refresh()).observe(find('main'));
const copy=document.querySelector('.copy');
if(navigator.clipboard){
  copy.hidden=false;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(document.querySelector('#contacto a[href^="mailto:"]').href.slice(7));copy.textContent='Correo copiado'}
    catch{copy.textContent='Selecciona el correo para copiarlo'}
  };
}
