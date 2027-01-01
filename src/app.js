import { initSharedHeader } from './components/header.js';
import { initEditorialTransitions } from './transitions.js';
import photos from '../contenido/fotos.json';
import { EDICION } from './data/edicion.js';
initSharedHeader({activeRoute:'home'});
initEditorialTransitions();

const frame = document.querySelector('.coast');
const caption = document.querySelector('.film span');
let current = 0;
const shots=photos.portada;
const controls=document.querySelector('.film');
const strip=document.createElement('div');
strip.className='takes';
controls.prepend(strip);
controls.hidden=shots.length<2;
const saved=frame.firstElementChild;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let request=0;
async function show(index){
  const ticket=++request;
  current=index;
  const shot=shots[index];
  const photo=index ? new Image() : saved.querySelector('img');
  if(index){
    photo.alt=shot.alt;
    photo.style.objectPosition=shot.x+'% '+shot.y+'%';
    if(shot.src.includes('/optimized/')) photo.srcset=[640,960,1600].map(w=>shot.src.replace('1600w',w+'w')+' '+w+'w').join(',');
    photo.src=shot.src;
  }
  try{await photo.decode()}catch{if(ticket===request)caption.textContent='Foto no disponible';return}
  if(ticket!==request)return;
  const next=index?photo:saved;
  frame.replaceChildren(next);
  if(!reduced.matches)next.animate([{opacity:.55,transform:'scale(1.025)'},{opacity:1,transform:'none'}],{duration:430,easing:'ease-out'});
  caption.textContent=shot.titulo;
  [...strip.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
shots.forEach((shot,i)=>{
  const b=document.createElement('button'),img=new Image();
  b.setAttribute('aria-label','Ver '+shot.titulo);
  b.setAttribute('aria-pressed',String(i===0));
  img.alt='';img.fetchPriority='low';img.src=shot.src.replace('-1600w.webp','-640w.webp');
  b.append(img);strip.append(b);b.onclick=()=>show(i);
});
caption.textContent=shots[0]?.titulo || '';
controls.querySelectorAll(':scope > button').forEach((b,i)=>b.onclick=()=>show((current+(i?1:-1)+shots.length)%shots.length));
const grid=document.querySelector('.edits');
const toggle=document.querySelector('.toggle');
toggle.hidden=false;
toggle.onclick=()=>{
  const indexed=grid.classList.toggle('indexed');
  toggle.textContent=indexed?'Ver mosaico':'Ver índice';
};
const rows=[...grid.querySelectorAll('a')];
function activate(row){rows.forEach(a=>a.classList.toggle('chosen',a===row))}
activate(rows[0]);
rows.forEach(row=>{
  row.onfocus=()=>activate(row);
  row.onpointerenter=()=>activate(row);
});
const copy=document.querySelector('.copy');
if(navigator.clipboard){
  copy.hidden=false;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(document.querySelector('#contacto a[href^="mailto:"]').href.slice(7));copy.textContent='Correo copiado'}
    catch{copy.textContent='Selecciona el correo para copiarlo'}
  };
}
document.querySelectorAll('.edits img').forEach((img,i)=>{
  const shot=photos.inicio[i] || EDICION.fotosInicio[i];
  if(shot){img.src=shot.src;img.alt=shot.alt||shot.caption;}
});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData){
  import('./horizonte.js').catch(()=>{/* La costa funciona también sin movimiento. */});
}
