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

// En pantallas angostas, la orilla se ensancha solo detrás de las imágenes.
const book = find('.book');
const marginArt = find('.margin-art');
const pocket = matchMedia('(max-width: 767px)');
function drawMargin() {
  if (!pocket.matches) return;
  const width = book.clientWidth;
  const height = book.clientHeight;
  marginArt.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  function bounds(selector) {
    let el = find(selector);
    const size = el.offsetHeight;
    let top = 0;
    while (el && el !== book) {
      top += el.offsetTop;
      el = el.offsetParent;
    }
    return [top, size];
  }
  function coast(frames, inset, side) {
    const x = n => side ? width - n : n;
    const outer = x(-width * .09);
    const foot = x(width * inset);
    const crest = x(width * (inset * 2.4 + .38));
    return frames.map(([top,size]) => {
      const y = f => top + size*f;
      return `M${outer} ${y(-.42)}
        C${foot} ${y(-.15)} ${outer} ${y(.07)} ${x(width*.14)} ${y(.21)}
        S${crest} ${y(.32)} ${crest} ${y(.52)}
        C${crest} ${y(.77)} ${foot} ${y(.71)} ${foot} ${y(.99)}
        Q${foot} ${y(1.18)} ${outer} ${y(1.36)}Z`;
    }).join(' ');
  }
  const left = [bounds('#preview img'),bounds('#cuaderno .pair img')];
  const right = [bounds('.sequence img'),bounds('#fotografia figure:last-child img'),bounds('.prints')];
  [...marginArt.children].forEach((path,i) => {
    path.setAttribute('d',coast(i<2 ? left : right,i%2 ? .013 : .036,i>=2));
  });
}
pocket.addEventListener('change',drawMargin);
const marginObserver = new ResizeObserver(drawMargin);
for (const element of book.querySelectorAll('section, img, .prints')) marginObserver.observe(element);
drawMargin();

// Only animate the coast while it is visible. Both scenes reverse on scroll.
const motion = gsap.matchMedia();
motion.add({
  animated:'(prefers-reduced-motion: no-preference)',
  narrow:'(max-width: 767px)'
}, ({conditions}) => {
  if (!conditions.animated) return;
  const midSun = conditions.narrow ? '21%' : '44%';
  const opening = gsap.timeline({
    defaults:{ease:'none'},
    scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}
  });
  opening.to('.mast',{yPercent:-12,duration:.55},0)
    .to('.mast',{autoAlpha:0,duration:.12},.34)
    .to('.bandada',{attr:{x:'32%',y:'9%'},duration:.72},0)
    .to('#sun',{attr:{cy:midSun,cx:'68%'},duration:1},0)
    .to('.cirrus',{attr:{x:'-17%'},duration:1},0)
    .to('.cordillera',{attr:{x:'-5%'},duration:1},0)
    .to('.breakers',{attr:{x:'-15%'},duration:.62},0)
    .to('.sail',{attr:{x:'39%'},duration:1},0)
    .to('.lookout',{xPercent:-110,duration:.52},0)
    .to('.grass',{attr:{x:'103%'},duration:.36},0)
    .to('.roquerio path:first-child',{x:-210,duration:.56},0)
    .to('.roquerio path:last-child',{x:210,duration:.56},0)
    .to('.punta',{attr:{y:'63.2%',height:'16%'},duration:1},0)
    .fromTo('.glint',{opacity:0},{opacity:.6,attr:{x:'54%'},duration:1},0);

  const sunset = gsap.timeline({
    defaults:{duration:1,ease:'none',immediateRender:false},
    scrollTrigger:{trigger:'#ocaso',start:'top bottom',end:'bottom 64%',scrub:true}
  });
  // Explicit start values keep reverse scrolling and deep links deterministic.
  function drift(target,from,to){
    sunset.fromTo(target,{attr:from},{attr:to},0);
  }
  drift('#sun',{cx:'68%',cy:midSun},{cx:'53%',cy:'88%'});
  sunset.fromTo('#sun',{fill:'#f34520'},{fill:'#fff398',duration:.46},0);
  sunset.fromTo('#axis',{fill:'#f34520'},{fill:'#ffd478',duration:.55},0);
  sunset.fromTo('.lookout',{xPercent:-110},{xPercent:0,duration:.42},.18);
  drift('.grass',{x:'103%'},{x:'83%'});
  drift('.glint',{x:'54%'},{x:'39%'});
  drift('.cirrus',{x:'-17%'},{x:'-8%'});
  drift('.cordillera',{x:'-5%'},{x:'-14%'});
  drift('.breakers',{x:'-15%'},{x:'-2%'});
  sunset.fromTo('.cirrus',{opacity:.65},{opacity:0,duration:.72},0)
    .fromTo('.cordillera',{opacity:1},{opacity:.25},0)
    .fromTo('.breakers',{opacity:.85},{opacity:.15},0);
  drift('.sail',{x:'39%'},{x:'24%'});
  drift('.bandada',{x:'32%',y:'9%'},{x:'-18%',y:'22%'});
  drift('.punta',{y:'63.2%',height:'16%'},{y:'59.2%',height:'21%'});
  const colors = [
    ['#sky stop:nth-child(1)','#F9EED9','#343d90','#152451'],
    ['#sky stop:nth-child(2)','#FFDFAD','#ff6341','#544b92'],
    ['#sky stop:nth-child(3)','#FF9864','#ffbd58','#ff6649'],
    ['#water stop:first-child','#477EC9','#3451b0','#163564'],
    ['#water stop:last-child','#233B98','#033e76','#152451']
  ];
  for(const [el,day,dusk,night] of colors){
    sunset.fromTo(el,{stopColor:day},{stopColor:dusk,duration:.55},0)
      .to(el,{stopColor:night,duration:.45},.55);
  }
  sunset.fromTo('.stars',{opacity:0},{opacity:1,duration:.48},.52)
    .fromTo('.glint',{opacity:.6},{opacity:1,duration:.55},0)
    .to('.glint',{opacity:0,duration:.25},.75)
    .fromTo('.punta',{color:'#334991'},{color:'#102d55'},0);
  for (const line of conditions.narrow ? [] : document.querySelectorAll('.coastline')) {
    const length = line.getTotalLength();
    gsap.fromTo(line,{strokeDasharray:length,strokeDashoffset:length},{
      strokeDashoffset:0,ease:'none',scrollTrigger:{
        trigger:line,start:'top 85%',end:'bottom 65%',scrub:.4
      }
    });
  }
  for(const edge of document.querySelectorAll('.edge')){
    const front = edge.querySelector('.foam');
    const back = edge.querySelector('.offshore');
    const flow = gsap.timeline({defaults:{ease:'none'},
      scrollTrigger:{trigger:edge,start:'top bottom',end:'bottom top',scrub:.32}});
    flow.fromTo(back,{x:-36,y:-52},{x:28,y:-6},0)
        .fromTo(front,{x:22,y:-5},{x:-24,y:-34},0);
  }
  gsap.fromTo('.echo path:first-child',{x:-45},{x:45,ease:'none',
    scrollTrigger:{trigger:'.echo',start:'top bottom',end:'bottom top',scrub:.3}});
  gsap.fromTo('.prints img:not(:last-child)',{x:0,y:0,rotation:0,xPercent:0},{
    rotation:i => i ? 13 : -13, xPercent:i => i ? 36 : -36,ease:'power2.out',
    scrollTrigger:{trigger:'.prints',start:'top 95%',end:'center 60%',scrub:.4}
  });
  const water = gsap.timeline({repeat:-1,yoyo:true,defaults:{ease:'sine.inOut',duration:3.6}})
    .to('#axis',{scaleX:.72},0).to('.ondas path',{x:21},0)
    .to('.sail path',{y:1.8},0);
  const visible = new Map();
  const observer = new IntersectionObserver(entries => {
    for(const entry of entries) visible.set(entry.target,entry.isIntersecting);
    water.paused(![...visible.values()].some(Boolean));
  });
  observer.observe(find('#hero'));
  observer.observe(find('#ocaso'));
  for(const heading of document.querySelectorAll('section h2,footer h2')){
    gsap.from(heading,{y:30,opacity:.25,duration:.65,ease:'power3.out',
      scrollTrigger:{trigger:heading,start:'top 96%',once:true}});
  }
  return () => observer.disconnect();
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
