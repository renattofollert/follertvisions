import original from './contenido/notas.json';
import {PHOTO_FRAMES} from './src/data/photos.js';
import {resolveOptimizedImage} from './src/data/image-meta.js';
let notes=structuredClone(original);
const form=document.querySelector('form');
const fields=form.elements;
const list=document.querySelector('#existing');
const feedback=document.querySelector('#feedback');
const restore=document.querySelector('#restore');
const image=document.querySelector('article img');
const key='fv-nota-local-v1';
for(const frame of PHOTO_FRAMES){
  fields.cover.add(new Option(frame.caption,resolveOptimizedImage(frame.src,true).src));
}
function options(){
  list.length=1;
  for(const note of notes)list.add(new Option(note.title,note.slug));
}
function preview(){
  const data=Object.fromEntries(new FormData(form));
  document.querySelector('article h2').textContent=data.title||'Título de la nota';
  const time=Math.max(1,Math.ceil(data.content.trim().split(/\s+/).length/210))+' min';
  document.querySelector('article strong').textContent=[data.category,data.date,time].filter(Boolean).join(' · ');
  document.querySelector('article p').textContent=data.excerpt;
  image.hidden=!data.cover;
  if(data.cover)image.src=data.cover;
  document.querySelector('article p:last-child').textContent=data.content;
  // El formulario solo edita texto y portada. Mantener la galería y los créditos.
  const source=notes.find(n=>n.slug===list.value);
  const coverAlt=data.cover===source?.cover ? source.coverAlt : fields.cover.selectedOptions[0]?.text;
  image.alt=data.cover ? coverAlt || data.title : '';
  return {...source,...data,id:source?.id ?? data.slug,readingTime:time,
    published:source?.published ?? true,coverAlt:image.alt};
}
function edit(note){
  form.reset();
  if(note?.cover && !Array.from(fields.cover.options).some(o=>o.value===note.cover))fields.cover.add(new Option(note.coverAlt,note.cover));
  for(const control of form.elements)if(control.name)control.value=note?.[control.name]||'';
  fields.slug.readOnly=Boolean(list.value);
  if(!fields.date.value)fields.date.value=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'});
  feedback.textContent='';
  preview();
}
options();edit();
list.onchange=()=>edit(notes.find(n=>n.slug===list.value));
try{restore.hidden=!localStorage.getItem(key)}catch{}
restore.onclick=()=>{
  const draft=JSON.parse(localStorage.getItem(key));
  if(draft?.source && !notes.some(n=>n.slug===draft.source)){
    feedback.textContent='La nota original ya no está en el proyecto. El borrador sigue guardado.';
    return;
  }
  if(draft){list.value=draft.source;edit(draft.note)}
};
form.oninput=e=>{
  if(e.target===fields.title&&!list.value)fields.slug.value=fields.title.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const note=preview();
  try{
    localStorage.setItem(key,JSON.stringify({source:list.value,note}));
    restore.hidden=false;
    feedback.textContent='Borrador guardado en este navegador.';
  }catch{feedback.textContent='No se pudo guardar el borrador en este navegador.'}
};
form.onsubmit=async e=>{
  e.preventDefault();
  const note=preview();
  if(![note.title,note.excerpt,note.category,note.content].every(v=>v.trim())){feedback.textContent='Completa los campos sin dejar espacios vacíos.';return}
  if(/^serie-\d+$/.test(note.slug)||notes.some(n=>n.slug===note.slug&&n.slug!==list.value)){feedback.textContent='Elige otro enlace. Este ya está en uso.';return}
  if(!window.showDirectoryPicker){feedback.textContent='Para guardar, abre el editor en Chrome o Edge de escritorio desde localhost.';return}
  form.inert=true;list.disabled=restore.disabled=true;
  try{
    const root=await window.showDirectoryPicker({mode:'readwrite'});
    const file=await (await root.getDirectoryHandle('contenido')).getFileHandle('notas.json');
    const current=JSON.parse(await (await file.getFile()).text());
    if(JSON.stringify(current)!==JSON.stringify(notes))throw Error('El archivo cambió. Recarga y revisa tu borrador.');
    const updated=list.value?notes.map(n=>n.slug===list.value?note:n):[note,...notes];
    const stream=await file.createWritable();
    await stream.write(JSON.stringify(updated,null,2)+'\n');
    await stream.close();
    notes=updated;options();list.value=note.slug;fields.slug.readOnly=true;
    try{localStorage.removeItem(key);restore.hidden=true}catch{}
    feedback.textContent='Nota guardada en contenido/notas.json. Todavía no se ha publicado.';
  }catch(error){feedback.textContent=error.name==='AbortError'?'Guardado cancelado.':error.message}
  finally{form.inert=false;list.disabled=restore.disabled=false}
};
