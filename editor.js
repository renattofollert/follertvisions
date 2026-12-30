import data from './contenido/fotos.json';
import { EDICION } from './src/data/edicion.js';
import { PHOTO_FRAMES } from './src/data/photos.js';
import { resolveOptimizedImage } from './src/data/image-meta.js';

const state = structuredClone(data);
const list = document.querySelector('section');
const status = document.querySelector('#notice');
const save = document.querySelector('#save');
const pending = new Map();
let section = 'portada';
let busy = false;
let changed = false;
const start = EDICION.fotosInicio.map((f,i)=>state.inicio[i] || {src:f.src,alt:f.caption,titulo:f.title});
const archive = PHOTO_FRAMES.map(f=>state.archivo[f.id] || {src:f.src,alt:f.caption,titulo:f.project});
const template=document.createElement('template');
template.innerHTML=await (await fetch('/arte.html')).text();
const orbs=Array.from(template.content.querySelectorAll('[data-orb]'),el=>el.dataset);
const art=orbs.map(o=>state.arte[o.slug] || {src:o.image,alt:o.desc,titulo:o.title});
const groups = {portada:state.portada,inicio:start,archivo:archive,arte:art};
function mark() {
  changed = true;
  status.textContent = 'Cambios sin guardar';
}
window.addEventListener('beforeunload',e=>{ if(changed){ e.preventDefault(); e.returnValue=true; } });
function button(text, action) {
  const b=document.createElement('button');
  b.textContent=text;
  b.onclick=action;
  return b;
}
for (const [key,label] of Object.entries({portada:'Portada',inicio:'Fotos de Inicio',archivo:'Series del archivo',arte:'Arte'})){
  const b=button(label,()=>{ if(!busy){ section=key; render(); } });
  b.dataset.page=key;
  document.querySelector('nav').append(b);
}
async function encode(file){
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(bitmap.width*scale);
  canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const blob=await new Promise(ok=>canvas.toBlob(ok,'image/webp',.86));
  if(blob?.type!=='image/webp') throw Error('No se pudo convertir la foto en WebP.');
  const src='/fotos/'+crypto.randomUUID()+'.webp';
  pending.set(src,{blob,url:URL.createObjectURL(blob)});
  return src;
}
function render(){
  list.replaceChildren();
  for(const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',String(b.dataset.page===section));
  const rows=groups[section];
  rows.forEach((row,i)=>{
    const card=document.createElement('article');
    const img=new Image();
    img.src=pending.get(row.src)?.url || resolveOptimizedImage(row.src).src;
    img.alt=row.alt;
    img.loading='lazy';
    card.append(img);
    const update=()=>{
      if(section==='archivo') state.archivo[PHOTO_FRAMES[i].id]=row;
      if(section==='inicio') state.inicio[i]=row;
      if(section==='arte') state.arte[orbs[i].slug]=row;
      mark();
    };
    function input(label,type){
      const l=document.createElement('label');
      l.textContent=label;
      const el=document.createElement('input');
      el.type=type;
      l.append(el);
      card.append(l);
      return el;
    }
    const file=input('Reemplazar foto','file');
    file.accept='image/jpeg,image/webp,image/png,image/avif';
    if(section==='archivo'){
      const name=document.createElement('strong');
      name.textContent=PHOTO_FRAMES[i].project;
      card.append(name);
    } else {
      const title=input('Título','text');
      title.value=row.titulo;
      title.maxLength=section==='portada'?24:75;
      title.oninput=()=>{row.titulo=title.value;update()};
    }
    const alt=input('Descripción de la foto','text');
    alt.value=row.alt;
    alt.oninput=()=>{row.alt=img.alt=alt.value;update()};
    file.onchange=async()=>{
      if(!file.files.length || busy)return;
      busy=true;save.disabled=true;list.inert=true;
      try{
        row.src=await encode(file.files[0]);
        img.src=pending.get(row.src).url;
        await img.decode();
        row.aspect=img.naturalWidth/img.naturalHeight;
        row.alt=img.alt=alt.value='';
        update();
        status.textContent='Escribe una descripción para la nueva foto.';
      }catch{status.textContent='Prueba con un archivo JPG, PNG o WebP válido.'}
      finally{busy=false;save.disabled=false;list.inert=false;alt.focus()}
    };
    if(section==='portada'){
      const position=()=>img.style.objectPosition=row.x+'% '+row.y+'%';
      position();
      for(const key of ['x','y']){
        const range=input(key==='x'?'Encuadre horizontal':'Encuadre vertical','range');
        range.value=row[key];
        range.oninput=()=>{row[key]=Number(range.value);position();update()};
      }
      for(const step of [-1,1]){
        const j=i+step;
        const b=button(step<0?'←':'→',()=>{[rows[i],rows[j]]=[rows[j],rows[i]];mark();render()});
        b.setAttribute('aria-label',step<0?'Mover antes':'Mover después');
        b.disabled=!rows[j];
        card.append(b);
      }
    }
    list.append(card);
  });
}
async function write(dir,name,content){
  const file=await dir.getFileHandle(name,{create:true});
  const stream=await file.createWritable();
  await stream.write(content);
  await stream.close();
}
save.onclick=async()=>{
  if(!window.showDirectoryPicker){status.textContent='Abre el editor en Chrome o Edge de escritorio desde localhost.';return}
  for(const [key,rows] of Object.entries(groups)){
    if(rows.some(r=>!r.alt.trim()||!r.titulo.trim())){
      section=key;render();status.textContent='Completa los títulos y las descripciones antes de guardar.';return;
    }
  }
  busy=true;save.disabled=true;list.inert=true;
  try{
    const root=await window.showDirectoryPicker({mode:'readwrite'});
    const config=await root.getDirectoryHandle('contenido');
    const file=await (await config.getFileHandle('fotos.json')).getFile();
    if(JSON.stringify(JSON.parse(await file.text()))!==JSON.stringify(data)) throw Error('El archivo cambió. Recarga antes de editar otra vez.');
    const dest=await (await root.getDirectoryHandle('public')).getDirectoryHandle('fotos',{create:true});
    const used=new Set(Object.values(groups).flat().map(r=>r.src));
    for(const [src,{blob}] of pending) if(used.has(src)) await write(dest,src.split('/').pop(),blob);
    await write(config,'fotos.json',JSON.stringify(state,null,2)+'\n');
    Object.assign(data,structuredClone(state));
    changed=false;
    status.textContent='Guardado localmente. Revisa Inicio y Galería. Nada se ha publicado.';
  }catch(e){status.textContent=e.name==='AbortError'?'Guardado cancelado.':e.name==='NotFoundError'?'Selecciona la carpeta raíz del portafolio.':e.message}
  finally{busy=false;save.disabled=false;list.inert=false}
};
render();
