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
// El avance depende de la posición de cada obra, incluso al desplegar los créditos.
const mast=find('.mast');
const cutout=document.createElement('div');
cutout.className='sun-type';
cutout.setAttribute('aria-hidden','true');
cutout.append(...Array.from(mast.children,svg=>svg.cloneNode(true)));
mast.after(cutout);
const indexLinks=[...document.querySelectorAll('.work-index a')];
const works=indexLinks.map(a=>find(a.hash));
let activeWork=-1;
const stage=find('#litoral');
const layers=['#sun','.flight','.drift','.bay','.headland','.granite','.shine','.surf','.last-light','.blue-hour','.stars'].map(find);
const [sun,flock,clouds,bay,cliffs,granite,reflection,surf,light,night,stars]=layers;
const landmarks=['#hero','#audiovisual','#cuaderno','#fotografia','#arte','#ocaso','#perfil','#contacto'].map(find);
let stops=[], width=0,height=0,bar=0,portrait=false,linkEnd=0;
function measureSea(){
  bar=header.offsetHeight;
  width=stage.clientWidth;
  height=stage.clientHeight;
  portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  const offset=[0,.09,.25,.21,.23,0,.40,.10];
  stops=landmarks.map((el,i)=>el.getBoundingClientRect().top+scrollY-offset[i]*height);
  linkEnd=find(".skip-sunset").getBoundingClientRect().bottom+scrollY;
  stops[7]=Math.max(stops[6]+1,document.documentElement.scrollHeight-innerHeight);
  schedule();
}
function drawSea(){
  if (!stops.length || reduced.matches) return;
  const y=Math.max(0,scrollY);
  const i=Math.max(0,Math.min(6,stops.findLastIndex(v=>v<=y)));
  const t=Math.min(1,(y-stops[i])/Math.max(1,stops[i+1]-stops[i]));
  const mix=a=>a[i]+(a[i+1]-a[i])*t;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const set=(node,x,y,scale=1)=>{node.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';};

  const size=portrait?Math.min(.87*width,.55*height):Math.min(.47*width,.92*height);
  const startX=width*(portrait?.97:.984)-size/2;
  const startY=(portrait?Math.max(.39*height,bar+.30*height):Math.max(bar,.09*height))+size/2;
  const small=width<=820;
  const tall=portrait;
  // The coast can sweep left only as the last line clears the water.
  const clear=clamp((y-linkEnd+height*.97)/(.42*height));
  const approach=clamp((y-stops[5]+height*.52)/(height*.56));
  const phase=Math.min(clear,approach);
  const dusk=phase*phase*(3-2*phase);
  const east=mix([startX/width,small?1.06:.86,small?1.055:.84,small?1.05:.82,small?1.045:.80,small?1.04:.78,.82,.8]);
  const arc=tall?Math.min(dusk,clamp((y-linkEnd+height*.66)/(height*.26))):dusk;
  // El disco bordea el índice y vuelve hacia el centro al entrar al diario.
  const gallery=clamp(y/Math.max(1,stops[1]))*clamp((stops[2]-y)/(.8*height));
  const track=east+(small?1.10:1.015-.025*Math.sin(t*Math.PI))*gallery-east*gallery;
  const x=(track*(1-arc)+(tall?.68:.73)*arc)*width;
  const horizon=mix([.98,.89,.86,.91,.86,.88,.93,.95])-(tall?.055:.145)*dusk;
  const descent=mix([0,.12,.30,.46,.67,.86,1,1.05]);
  const low=Math.max(startY+height*.09,height*(tall?.796:.687));
  const cy=i<5?startY+(low-startY)*descent/.86:low+(height-low)*Math.min(1,(descent-.86)/.14);
  const scale=mix([1,.76,.74,.72,.70,tall?.66:.70,.49,.3]);
  set(sun,x-size/2,cy-size/2,scale);
  if(y<height) cutout.style.clipPath='circle('+size*scale/2+'px at '+x+'px '+(cy+y)+'px)';
  const enter=clamp(y/(height*.65));
  const fadeAt=Math.max(linkEnd-bar,stops[5]+.17*height);
  const dark=clamp((y-fadeAt)/(.24*height));
  header.classList.toggle('dark',dark>.46);
  light.style.opacity=mix([0,.12,.25,.48,.62,1,.9,.7]);
  night.style.opacity=dark;
  stage.style.setProperty('--evening',String(dark));
  stars.style.opacity=dark;
  sun.style.opacity=1-dark;
  const below=cy+size*scale/2-height*.88-y;
  sun.style.clipPath=below>0?'inset(0 0 '+below/scale+'px 0)':'none';
  const shift=(1-dusk)*(small?.82:.50+.29*gallery)-dusk*.36;
  set(bay,shift*width,horizon*height);
  bay.style.opacity=enter*(1-.7*dark);
  set(cliffs,(mix([.35,.08,-.02,.13,.02,.01,.02,.02])+.88*dusk)*width,0);
  set(granite,(mix([.8,.25,.12,.32,.08,.06,.04,.02])+.86*dusk)*width,0);
  set(reflection,(x-shift*width-width/2)*1200/width,0);
  reflection.style.opacity=1-dark;
  set(surf,(-y*.04-shift*width)*1200/width,0);
  set(clouds,width*(.38-.055*(i+t)),height*(.09+.037*(i+t)));
  clouds.style.opacity=.82*enter*(1-dark);
  set(flock,width*mix([.58,.76,.57,.66,.8,.52,.65,.82]),height*mix([portrait?.65:.53,.21,.31,.14,.33,.26,.19,.12]));
  flock.style.opacity=(1-dark)*(small?1-.92*enter+.8*dusk:1);
}
let scheduled = false;
function updateView(){
  scheduled=false;
  drawSea();
  const work=Math.max(0,works.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.48));
  if(activeWork!==work){
    indexLinks.forEach((link,j)=>{
      if(j===work)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    activeWork=work;
  }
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
  if(reduced.matches) header.classList.remove('dark');
}
function schedule(){
  if(!scheduled){scheduled=true;requestAnimationFrame(updateView);}
}
window.addEventListener('scroll', schedule, {passive:true});
window.addEventListener('resize', measureSea);
window.addEventListener('pageshow', schedule);
reduced.addEventListener('change',()=>{for(const layer of layers)layer.removeAttribute('style');measureSea();});
measureSea();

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
  gsap.to('#layer-fg',{scale:1.09,yPercent:7,ease:'none',
    scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}});
  for (const selector of ['.shirt','.print img:first-child']){
    gsap.utils.toArray(selector).forEach(el=>gsap.fromTo(el,{yPercent:2},{yPercent:-2,ease:'none',
      scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
  }
  gsap.utils.toArray('.detail').forEach(el=>gsap.fromTo(el,{yPercent:14,rotation:8},{yPercent:-12,rotation:3,ease:'none',
    scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
  gsap.fromTo('.prints img:not(:last-child)',{x:0,y:0,rotation:0,xPercent:0},{
    rotation:i=>i?13:-13,xPercent:i=>i?36:-36,ease:'power2.out',
    scrollTrigger:{trigger:'.prints',start:'top 90%',end:'center 55%',scrub:.35}
  });
});
motion.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.fromTo('#fotografia figure:last-child',{y:30},{y:-30,ease:'none',
    scrollTrigger:{trigger:'#fotografia',start:'top bottom',end:'bottom top',scrub:.35}});
});
new ResizeObserver(() => { if (!reduced.matches) ScrollTrigger.refresh(); measureSea(); }).observe(find('main'));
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
  const card = event.target.closest('.project, .entry, .shirt, .skip-sunset');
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
