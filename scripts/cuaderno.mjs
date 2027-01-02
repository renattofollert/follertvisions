import { PHOTO_SERIES } from '../src/data/photos.js';
import { responsiveImage } from '../src/components/ui.js';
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
      <a class="read-link" href="/archivo?tipo=photo">Ver archivo fotográfico <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></span></a>
    </div>
  </section>`;
}
export function journal(posts=getPublishedArticles()){
  const [head]=posts;
  const stories = PHOTO_SERIES.map(series=>({
    slug:'serie-'+series.seriesCode, title:series.project, category:series.theme,
    excerpt:series.summary, year:series.year, frames:series.frames
  }));
  const archive = [...posts.map(n=>({...n,year:n.date.slice(0,4),kind:'Nota'})),...stories.filter(s=>s.slug!=='serie-13').map(s=>({...s,kind:'Serie'}))];
  const categories=[...new Set(archive.map(n=>n.category))];
  const front = !head ? proof() : `<a data-feature-story class="spread feature ${head.cover?'':'type-only'}" href="#nota/${head.slug}">
    ${head.cover?`<div class="proof">${cover(head)}</div>`:''}
    <div class="lead-copy">
      <div class="credits">${meta(head)}</div>
      <h2>${esc(head.title)}</h2><p>${esc(head.excerpt)}</p>
      <span class="read-link">Leer la nota <span aria-hidden="true"><svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></span></span>
    </div>
  </a>
  `;
  function photo(src,alt,size){
    if(!src)return '';
    const info=responsiveImage(src);
    return `<picture>${info.avifSrcset?`<source type="image/avif" srcset="${esc(info.avifSrcset)}" sizes="${size}">`:''}
      <img src="${esc(info.src)}" ${info.srcset?`srcset="${esc(info.srcset)}" sizes="${size}"`:''} alt="${esc(alt)}" decoding="async" loading="lazy"></picture>`;
  }
  return `${front}
  <section class="backlist" aria-labelledby="more-notes">
    <div class="index-head"><h2 id="more-notes">Notas y series</h2>
      <input type="search" id="find-note" placeholder="Buscar en el cuaderno" aria-label="Buscar en el cuaderno" hidden>
    </div>
    <div id="topics" role="group" aria-label="Filtrar por tema" hidden>
      <button aria-pressed="true" data-topic="">Todo</button>
      ${categories.map(c=>`<button aria-pressed="false" data-topic="${esc(c)}">${esc(c)}</button>`).join('')}
    </div>
    <p id="found" role="status"></p>
    <div class="stories">
    ${archive.map(n=>`<a class="story ${n.cover||n.frames?.length?"":"story--text"}" href="#nota/${n.slug}" data-category="${esc(n.category)}" data-kind="${esc(n.kind)}" data-search="${esc(n.content||n.excerpt)}"${head?.slug===n.slug?" data-featured hidden":""}>
        ${photo(n.frames?.[0]?.src||n.cover,n.coverAlt||n.frames?.[0]?.caption||n.title, '(max-width:760px) 92vw, 32vw')}
        <div class="folio">${esc(n.kind)} · ${esc(n.category)}<span class="story-year"> · ${esc(n.year)}</span></div>
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.excerpt)}</p><span class="story-action">${n.kind==="Serie"?"Ver serie":"Leer nota"} <span aria-hidden="true">↗</span></span>
      </a>`).join('')}
    </div>
  </section>
  ${stories.map((story,i)=>`<template id="nota-${story.slug}"><article>
    <div class="folio">${esc(story.category)} · ${story.year}</div>
    <h2 id="note-title">${esc(story.title)}</h2><p class="deck">${esc(story.excerpt)}</p>
    ${story.frames.map(f=>`<figure>${photo(f.src,f.caption,'90vw')}<figcaption>${esc(f.caption)}</figcaption></figure>`).join('')}
    <a class="read-link" href="#nota/${stories[(i+1)%stories.length].slug}">Siguiente serie · ${esc(stories[(i+1)%stories.length].title)}</a>
  </article></template>`).join('')}
  ${posts.map((n,i)=>`<template id="nota-${n.slug}">
    <article>
      <div class="credits">${meta(n)}</div>
      <h2 id="note-title">${esc(n.title)}</h2>
      <p class="deck">${esc(n.excerpt)}</p>
      ${n.cover?`<figure class="lead-image">${cover(n)}<figcaption>${esc(n.gallery?.find(f=>f.src===n.cover)?.caption || n.coverAlt)}</figcaption></figure>`:''}
      <div class="copy">${n.content.split(/\r?\n\s*\r?\n/).filter(p=>p.trim()).map(p=>`<p>${esc(p.trim())}</p>`).join('')}</div>
      ${n.gallery?.length ? [...new Set(n.gallery.filter(f=>f.src!==n.cover).map(f=>f.section))].map(section=>`<section class="case-gallery"><h3>${esc(section)}</h3><div class="case-frames">${n.gallery.filter(f=>f.src!==n.cover && f.section===section).map(f=>`<figure>${photo(f.src,f.alt,'(max-width:760px) 92vw, 45vw')}<figcaption>${esc(f.caption)}</figcaption></figure>`).join('')}</div></section>`).join('') : ''}
      ${`<a class="read-link" href="#nota/${posts[(i+1)%posts.length].slug}">Siguiente · ${esc(posts[(i+1)%posts.length].title)} <svg aria-hidden="true" width="1em" height="1em" style="display:inline-block;vertical-align:-.12em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`}
    </article>
  </template>`).join('')}`;
}
