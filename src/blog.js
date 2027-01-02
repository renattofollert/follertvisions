// @ts-check
import { initSharedHeader } from './components/header.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial } from './config/social.js';
import { lockBodyScroll, unlockBodyScroll } from './components/overlay-utils.js';

initSharedHeader({activeRoute:'blog'});
initEditorialTransitions();
bindFooterSocial();

const proof = document.querySelector('.proof figcaption');
if (proof instanceof HTMLElement) {
  proof.hidden=false;
  const frames=document.querySelectorAll('picture[data-shot]');
  const buttons=proof.querySelectorAll('button');
  buttons.forEach((button,index)=>button.onclick=()=>{
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    frames.forEach((frame,i)=>frame.toggleAttribute('hidden',i!==index));
  });
}
const topics = document.getElementById('topics');
const search = document.getElementById('find-note');
const found = document.getElementById('found');
if (topics && search instanceof HTMLInputElement && found) {
  topics.hidden = search.hidden = false;
  const controls = topics.querySelectorAll('button');
  const rows = Array.from(document.querySelectorAll('[data-category]'));
  const feature = document.querySelector('[data-feature-story]');
  let topic = '';
  const normalize = (/** @type {string} */ s)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const updateList = () => {
    let count = 0;
    const query = normalize(search.value.trim());
    for(const row of rows){
      const filtered = Boolean(topic || query);
      const show = (!topic || row.getAttribute('data-category')===topic) && normalize((row.textContent||'')+' '+(row.getAttribute('data-search')||'')).includes(query) && (filtered || !row.hasAttribute('data-featured'));
      row.toggleAttribute('hidden', !show);
      if(show) count++;
    }
    feature?.toggleAttribute('hidden', Boolean(query || topic));
    found.textContent = !count ? 'Sin resultados. Prueba otro tema o cambia la búsqueda.' : query || topic ? count + (count===1?' resultado':' resultados') : '';
  }
  controls.forEach(button=>button.onclick=()=>{
    topic = button.dataset.topic || '';
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    updateList();
  });
  search.oninput=updateList;
  updateList();
}

const reader = /** @type {HTMLDialogElement} */ (document.querySelector('#note-reader'));
const page = /** @type {HTMLElement} */ (document.querySelector('#reading'));
const back = /** @type {HTMLButtonElement} */ (document.querySelector('#back'));
const share = /** @type {HTMLButtonElement} */ (document.querySelector('#share'));
const meter = /** @type {HTMLElement} */ (reader.querySelector('.meter'));
const title=document.title;
const startHash = location.hash;
const fromLanding = !!document.referrer && new URL(document.referrer).origin === location.origin &&
  new URL(document.referrer).pathname === '/' && startHash.startsWith('#nota/') && history.length>1;
const originalLabel = back.lastChild?.textContent;
function returnToIndex(){
  if (fromLanding && location.hash === startHash) history.back();
  else reader.close();
}
reader.addEventListener('cancel', e => { e.preventDefault(); returnToIndex(); });
/** @type {HTMLElement|null} */
let returnFocus = null;
function progress(){
  const length=reader.scrollHeight-reader.clientHeight;
  meter.style.transform='scaleX('+(length>0?Math.min(1,reader.scrollTop/length):1)+')';
}
function route(){
  const template = location.hash.startsWith('#nota/') && document.getElementById('nota-'+location.hash.slice(6));
  if (!(template instanceof HTMLTemplateElement)) {
    if (reader.open) reader.close();
    return;
  }
  page.replaceChildren(template.content.cloneNode(true));
  if(back.lastChild) back.lastChild.textContent = fromLanding && location.hash===startHash ? ' Volver al inicio' : originalLabel ?? ' Volver al cuaderno';
  share.textContent='Copiar enlace';
  document.title=page.querySelector('h2')?.textContent+' — Fuera de cuadro';
  if(!reader.open){
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    reader.showModal();lockBodyScroll();
  }
  reader.scrollTop=0;
  back.focus({preventScroll:true});
  progress();
}
reader.addEventListener('scroll',progress,{passive:true});
new ResizeObserver(progress).observe(page);
reader.addEventListener('close',()=>{
  unlockBodyScroll();
  page.replaceChildren();
  document.title=title;
  if(location.hash.startsWith('#nota/'))history.replaceState(null,'',location.pathname+location.search);
  if(returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  returnFocus=null;
});
back.onclick=returnToIndex;
share.onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);share.textContent='Enlace copiado'}
  catch{share.textContent='Copia la URL del navegador'}
  const status=reader.querySelector('[role=status]');
  if(status)status.textContent=share.textContent;
};
window.addEventListener('hashchange',route);
route();
