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
if (topics) {
  topics.hidden=false;
  const controls=topics.querySelectorAll('button');
  controls.forEach(button=>button.onclick=()=>{
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    document.querySelectorAll('[data-category]').forEach(row=>{
      row.toggleAttribute('hidden',Boolean(button.dataset.topic && row.getAttribute('data-category')!==button.dataset.topic));
    });
  });
}

const reader = /** @type {HTMLDialogElement} */ (document.querySelector('#note-reader'));
const page = /** @type {HTMLElement} */ (document.querySelector('#reading'));
const back = /** @type {HTMLButtonElement} */ (document.querySelector('#back'));
const share = /** @type {HTMLButtonElement} */ (document.querySelector('#share'));
const meter = /** @type {HTMLElement} */ (reader.querySelector('.meter'));
const title=document.title;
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
  share.textContent='Copiar enlace';
  document.title=page.querySelector('h2')?.textContent+' — Fuera de cuadro';
  if(!reader.open){reader.showModal();lockBodyScroll()}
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
});
back.onclick=()=>reader.close();
share.onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);share.textContent='Enlace copiado'}
  catch{share.textContent='Copia la URL del navegador'}
  const status=reader.querySelector('[role=status]');
  if(status)status.textContent=share.textContent;
};
window.addEventListener('hashchange',route);
route();
