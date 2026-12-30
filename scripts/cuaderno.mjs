import { EDICION } from '../src/data/edicion.js';
import { getPublishedArticles } from '../src/data/blog.js';

const dateFormat = new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const esc = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const meta = note=>`<span class="folio">${esc(note.category)}</span>
  <time datetime="${esc(note.date)}">${dateFormat.format(new Date(note.date))}</time>
  <span>${esc(note.readingTime)}</span>`;
function cover(note) {
  if (!note.cover) return '';
  const src=esc(note.cover);
  const stem=src.match(/^(\/optimized\/images\/[^/]+)-1600w\.webp$/)?.[1];
  const variants=stem ? `srcset="${stem}-640w.webp 640w, ${stem}-960w.webp 960w, ${src} 1600w" sizes="(max-width:760px) 94vw, 64vw"` : '';
  return `<img src="${src}" ${variants} fetchpriority="high" decoding="async" alt="${esc(note.coverAlt || note.title)}">`;
}
function proof(){
  const essay=EDICION.ensayoRocaMuro;
  const shots=[
    ['IMG_0984_a27c49e6','Roca','Escalador en una pared de granito sobre el mar','50% 60%'],
    ['IMG_2237_739ce7c7','Muro','Escalada bajo las luces del muro','50% 38%']
  ];
  return `<section class="spread" aria-labelledby="essay-title">
    <figure class="proof">
      ${shots.map(([stem,label,alt,pos],i)=>`<picture ${i?'hidden':''} data-shot="${label}">
        ${['avif','webp'].map(ext=>`<source type="image/${ext}" srcset="${[640,960,1600].map(w=>`/optimized/images/${stem}-${w}w.${ext} ${w}w`).join(', ')}" sizes="(max-width:760px) 94vw, 62vw">`).join('')}
        <img style="object-position:${pos}" src="/optimized/images/${stem}-960w.webp" alt="${alt}" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async">
      </picture>`).join('')}
      <figcaption hidden><button type="button" aria-pressed="true">Roca</button><button type="button" aria-pressed="false">Muro</button></figcaption>
    </figure>
    <div class="lead-copy">
      <span class="folio">${esc(essay.eyebrow)}</span>
      <h2 id="essay-title">${esc(essay.title)}</h2>
      <p>${esc(essay.text)}</p>
      <a class="read-link" href="/archivo?tipo=photo">Ver archivo fotográfico <span aria-hidden="true">→</span></a>
    </div>
  </section>`;
}
export function journal(posts=getPublishedArticles()){
  if(!posts.length) return proof();
  const [head,...rest]=posts;
  const categories=[...new Set(rest.map(n=>n.category))];
  return `<a class="spread feature ${head.cover?'':'type-only'}" href="#nota/${head.slug}">
    ${head.cover?`<div class="proof">${cover(head)}</div>`:''}
    <div class="lead-copy">
      <div class="credits">${meta(head)}</div>
      <h2>${esc(head.title)}</h2><p>${esc(head.excerpt)}</p>
      <span class="read-link">Leer la nota <span aria-hidden="true">→</span></span>
    </div>
  </a>
  ${rest.length?`<section class="backlist" aria-labelledby="more-notes">
    <div class="index-head"><h2 id="more-notes">Más notas</h2>
    ${categories.length>1?`<div id="topics" role="group" aria-label="Filtrar notas" hidden><button aria-pressed="true" data-topic="">Todas</button>${categories.map(c=>`<button aria-pressed="false" data-topic="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}</div>
    ${rest.map(n=>`<a class="entry" href="#nota/${n.slug}" data-category="${esc(n.category)}"><span class="folio">${esc(n.category)}</span><h3>${esc(n.title)}</h3><time datetime="${esc(n.date)}">${dateFormat.format(new Date(n.date))}</time><span aria-hidden="true">→</span></a>`).join('')}
  </section>`:''}
  ${posts.map((n,i)=>`<template id="nota-${n.slug}">
    <article>
      <div class="credits">${meta(n)}</div>
      <h2 id="note-title">${esc(n.title)}</h2>
      <p class="deck">${esc(n.excerpt)}</p>
      ${n.cover?`<figure>${cover(n)}</figure>`:''}
      <div class="copy">${n.content.split(/\r?\n\s*\r?\n/).filter(p=>p.trim()).map(p=>`<p>${esc(p.trim())}</p>`).join('')}</div>
      ${posts[i+1]?`<a class="read-link" href="#nota/${posts[i+1].slug}">Siguiente · ${esc(posts[i+1].title)} →</a>`:''}
    </article>
  </template>`).join('')}`;
}
