import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const rows = [...document.querySelectorAll('.rows button')];
const preview = find('#preview img');
let selection = 0;

async function select(row) {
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
  const link = find('#case');
  link.hidden = !row.dataset.note;
  if (row.dataset.note) {
    link.href = '/blog#nota/' + row.dataset.note;
    link.firstChild.textContent = 'Leer la historia de ' + row.dataset.title + ' ';
  }
  preview.src = source.src;
  preview.alt = row.dataset.alt;
  find('#preview figcaption').textContent = row.dataset.caption;
  if (!reduced.matches) gsap.fromTo(preview, { opacity: .5, y: 6 }, { opacity: 1, y: 0, duration: .35, overwrite: true });
}

rows.forEach((row) => {
  row.onpointerenter = event => { if (event.pointerType === 'mouse') select(row); };
  row.onfocus = () => { if (row.matches(':focus-visible')) select(row); };
  row.onclick = () => select(row);
});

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
motion.add('(max-width: 767px) and (min-height: 531px)', () => {
  const holder = find('#preview');
  ScrollTrigger.create({
    trigger:'.works', start:'top top', end:()=> 'bottom ' + holder.offsetHeight + 'px',
    toggleClass:{targets:holder,className:'pinned'}
  });
  return () => holder.classList.remove('pinned');
});
motion.add('(prefers-reduced-motion: no-preference)', () => {
  const stage = gsap.timeline({paused:true,defaults:{ease:'none',immediateRender:false}});
  const at = selector => find(selector).getBoundingClientRect().top + scrollY;
  const build = () => {
    const mobile = innerWidth < 768;
    const end = Math.max(1,ScrollTrigger.maxScroll(window));
    const work = at('#audiovisual');
    const journal = at('#cuaderno');
    const photo = at('#fotografia');
    const art = at('#arte');
    const dusk = at('#ocaso');
    const night = at('#perfil') - innerHeight*.64;
    const positions = [0, work*.68, journal, photo, art, dusk, night, end];
    stage.pause(0).clear();
    function track(el,prop,values,attr=false){
      const spec = v => attr ? {attr:{[prop]:v}} : {[prop]:v};
      for(let i=1;i<positions.length;i++){
        const t = positions[i-1];
        stage.fromTo(el,spec(values[i-1]),{...spec(values[i]),duration:positions[i]-t},t);
      }
    }
    const percent = (el,prop,vals) => track(el,prop,vals.map(v=>v+'%'),true);
    const slim = mobile ? .33 : .38;
    track('.islands','scaleY',[1,slim,.43,slim,.46,1,.62,.38]);
    track('.mist','opacity',[0,.93,.95,.94,.9,0,.6,.9]);
    track('#fog stop','stopColor',['#ffdbad','#ffdfa8','#ffc690','#fadab1','#ffad7f','#f86c37','#633e50','#17355a']);
    track('.peak','opacity',[1,.62,.82,.58,.7,1,.85,.72]);
    percent('.peak','x',[23,6,-13,-25,-5,16,33,46]);
    percent('.pine','x',[79,97,90,98,91,76,80,93]);
    percent('.point','x',[60,72,48,32,60,64,37,9]);
    percent('.cordillera','x',[-10,-16,-12,-6,-7,-10,-14,-18]);
    percent('.punta','x',[-5,-2,-6,-12,-9,-6,-1,0]);
    percent('.bandada','x',[55,90,94,90,85,38,13,-20]);
    percent('.bandada','y',[16,7,17,6,11,27,17,5]);
    percent('.haze','x',[-13,-20,-12,-4,-9,-21,-18,-14]);
    track('.haze','opacity',[.82,.48,.65,.46,.6,.8,.22,.06]);
    const sunX = [78,98,99,98,97,56,50,34];
    percent('#sun','cx',sunX);
    percent('#sun','cy',[24,18,34,51,63,70,96,106]);
    percent('#sun','r',[10,6,5,6,7,10,9,7]);
    track('#sun','fill',['#df3525','#ed6240','#e95730','#e64c2c','#e93c27','#ff3f24','#ffb25a','#ffc775']);
    track('.stars','opacity',[0,0,0,0,0,.05,1,1]);
    track('#sky stop:nth-child(1)','stopColor',['#8eb5c0','#e3d7bb','#f4d2ac','#b8ced1','#f7d5b1','#ae5260','#13294d','#081930']);
    track('#sky stop:nth-child(2)','stopColor',['#fbeac7','#fff2d7','#f9ebd0','#fcf0d9','#ffedc9','#ff9c5b','#223c61','#102d4a']);
    track('#sky stop:nth-child(3)','stopColor',['#f09056','#f9cf97','#ffbf7e','#edcba0','#ffa66e','#f86c37','#633e50','#17355a']);
    track('#water stop:first-child','stopColor',['#2c7894','#296080','#286888','#307e9a','#1c6987','#973f45','#233960','#214969']);
    track('#water stop:last-child','stopColor',['#174271','#113866','#1c426b','#0d325e','#11436f','#182f59','#0e2548','#081c39']);
    percent('.sail','x',[48,44,38,34,29,25,22,19]);
    percent('.glint','x',sunX.map(x=>x-14));
    track('.glint','opacity',[.2,.08,.07,.12,.35,1,0,0]);
    track('.lookout','xPercent',[0,-110,-110,-84,-103,0,-25,-105]);
    percent('.grass','x',[88,103,94,102,90,83,86,98]);
    stage.fromTo('.mast',{yPercent:0,autoAlpha:1},{yPercent:-20,autoAlpha:0,duration:work*.26},work*.14);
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
    try{await navigator.clipboard.writeText(document.querySelector('#contacto a[href^="mailto:"]').href.slice(7));copy.textContent='Correo copiado'}
    catch{copy.textContent='Selecciona el correo para copiarlo'}
  };
}
