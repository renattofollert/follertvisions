import { initSharedHeader } from './components/header.js';
import { initEditorialTransitions } from './transitions.js';
import photos from '../contenido/fotos.json';
import { EDICION } from './data/edicion.js';
initSharedHeader({activeRoute:'home'});
initEditorialTransitions();

const frame = document.querySelector('.coast');
const caption = document.querySelector('.film span');
let current = 0;
const first = frame.firstElementChild;
const controls = document.querySelector('.film');
controls.hidden = photos.portada.length < 2;
caption.textContent = photos.portada[0]?.titulo || '';
controls.querySelectorAll('button').forEach((button,i)=>{
  button.onclick=()=>{
    current=(current+(i?1:-1)+photos.portada.length)%photos.portada.length;
    const shot=photos.portada[current];
    const img=new Image();
    img.alt=shot.alt;
    img.style.objectPosition=shot.x+'% '+shot.y+'%';
    img.src=shot.src;
    frame.replaceChildren(current===0?first:img);
    caption.textContent=shot.titulo;
  };
});
document.querySelectorAll('.edits img').forEach((img,i)=>{
  const shot=photos.inicio[i] || EDICION.fotosInicio[i];
  if(shot){img.src=shot.src;img.alt=shot.alt||shot.caption;}
});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData){
  import('./horizonte.js').catch(()=>{/* La costa funciona también sin movimiento. */});
}
