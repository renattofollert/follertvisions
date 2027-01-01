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
    link.firstChild.textContent = 'Ver la historia de ' + row.dataset.title + ' ';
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

const rail = find('.rail');
const dot = find('.rail span');
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate({ progress }) {
    dot.style.transform = 'translateY(' + progress * rail.clientHeight + 'px)';
    rail.style.color = find('#perfil').getBoundingClientRect().top < innerHeight * .5 ? 'var(--paper)' : '';
  }
});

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
    scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:.32}
  });
  opening.to('.mast',{yPercent:-12,duration:.55},0)
    .to('.bandada',{attr:{x:'32%',y:'9%'},duration:.72},0)
    .to('#sun',{attr:{cy:midSun,cx:'68%'},duration:1},0)
    .to('.sail',{attr:{x:'39%'},duration:1},0)
    .to('.roquerio path:first-child',{x:-210,duration:.56},0)
    .to('.roquerio path:last-child',{x:210,duration:.56},0)
    .to('.punta',{attr:{y:'63.2%',height:'16%'},duration:1},0)
    .fromTo('.glint',{opacity:0},{opacity:.6,attr:{x:'54%'},duration:1},0);

  const sunset = gsap.timeline({
    defaults:{duration:1,ease:'none',immediateRender:false},
    scrollTrigger:{trigger:'#ocaso',start:'top bottom',end:'bottom 64%',scrub:.25}
  });
  // Explicit start values keep reverse scrolling and deep links deterministic.
  function drift(target,from,to){
    sunset.fromTo(target,{attr:from},{attr:to},0);
  }
  drift('#sun',{cx:'68%',cy:midSun},{cx:'53%',cy:'88%'});
  sunset.fromTo('#sun',{fill:'#ff532b'},{fill:'#fff398',duration:.46},0);
  sunset.fromTo('#axis',{fill:'#ff532b'},{fill:'#ffd478',duration:.55},0);
  drift('.glint',{x:'54%'},{x:'39%'});
  drift('.sail',{x:'39%'},{x:'24%'});
  drift('.bandada',{x:'32%',y:'9%'},{x:'-18%',y:'22%'});
  drift('.punta',{y:'63.2%',height:'16%'},{y:'59.2%',height:'21%'});
  const colors = [
    ['#sky stop:nth-child(1)','#82D9F4','#343d90','#092748'],
    ['#sky stop:nth-child(2)','#FFF5D8','#ff8262','#544b92'],
    ['#sky stop:nth-child(3)','#FFAE68','#ffbd58','#ff6649'],
    ['#water stop:first-child','#10BFC9','#087ba8','#163564'],
    ['#water stop:last-child','#005597','#033e76','#092748']
  ];
  for(const [el,day,dusk,night] of colors){
    sunset.fromTo(el,{stopColor:day},{stopColor:dusk,duration:.55},0)
      .to(el,{stopColor:night,duration:.45},.55);
  }
  sunset.fromTo('.stars',{opacity:0},{opacity:1,duration:.48},.52)
    .fromTo('.glint',{opacity:.6},{opacity:1,duration:.55},0)
    .to('.glint',{opacity:0,duration:.25},.75)
    .fromTo('.punta',{color:'#146ca0'},{color:'#102d55'},0);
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
