import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { getAllPhotos } from '../src/data/works.js';
import { resolveOptimizedImage } from '../src/data/image-meta.js';

const files = readdirSync('dist',{recursive:true});
const banned = files.filter(f=>/Editor\.html|Notas\.html|notas\.js|editor\.js|^src\/assets|\.aistudio|Gemini-Helium|assets\/aistudio\/IMG_|Esfera_de_Im|hero_taller|proyecto_(celosia|cocina|libreria|mesa)/i.test(f));
assert.deepEqual(banned,[]);
const rules = readFileSync('dist/_redirects','utf8').split(/\r?\n/)
  .map(line=>line.trim()).filter(line=>line && !line.startsWith('#'));
assert(rules.includes('/portfolio /portafolio 301'));
for (const route of ['archivo','arte','blog','portafolio']) {
  assert(existsSync('dist/'+route+'.html'), route);
  assert(!rules.some(rule=>rule.split(/\s+/)[0]==='/'+route), 'Redirección sobre página canónica: '+route);
}
assert.equal(readFileSync('dist/portafolio.html','utf8'),readFileSync('dist/portfolio.html','utf8'));
for (const photo of getAllPhotos()) {
  for(const hi of [false,true]){
    const img=resolveOptimizedImage(photo.src,hi);
    for(const url of [img.src,...[img.srcset,img.avifSrcset].flatMap(set=>set.split(',').map(s=>s.trim().split(' ')[0]))].filter(Boolean)){
      if(url.startsWith('/'))assert(existsSync('dist'+url),url);
    }
  }
}
for(const page of ['index','archivo','arte','blog','portfolio']){
  const html=readFileSync('dist/'+page+'.html','utf8');
  assert(/<title>.+<\/title>/.test(html));
  const seen=new Set();
  function visit(file){
    if(seen.has(file))return;
    seen.add(file);
    const js=readFileSync('dist/assets/'+file,'utf8');
    if(page!=='arte') assert(!/WebGLRenderer|THREE\.WebGL|ShaderMaterial/.test(js),file);
    for(const [,child] of js.matchAll(/(?:from\s*|import\s*\(?\s*)["'`]\.\/([^"'`]+\.js)["'`]/g))visit(child);
  }
  for(const [,file] of html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g))visit(file);
  console.log(page,Array.from(seen).reduce((n,f)=>n+statSync('dist/assets/'+f).size,0),'bytes JS');
}

// La escena de Inicio existe en HTML, incluso antes de cargar la animación.
const home = readFileSync('dist/index.html', 'utf8');
assert(home.includes('id="litoral"') && home.includes('class="scrolly-stage"'));
for (const layer of ['layer-bg', 'layer-mid', 'layer-fg']) {
  assert(home.includes('id="' + layer + '"'), 'Falta capa de Inicio: ' + layer);
}

// Las cubiertas de Arte deben estar disponibles desde el mismo despliegue.
const art = readFileSync('dist/arte.html', 'utf8');
const covers = [...art.matchAll(/data-image(?:-hd)?="([^"]+)"/g)];
const total = [...art.matchAll(/\bdata-orb(?:\s|>)/g)].length;
assert(total > 0 && covers.length === 2 * total, 'Faltan cubiertas de Arte');
for (const [, src] of covers) {
  assert(src.startsWith('/') && statSync('dist' + src).size > 0, src);
}

// Verificar también las notas cargadas bajo demanda y sus enlaces desde Inicio.
const blog = readFileSync('dist/blog.html', 'utf8');
const templates = new Map([...blog.matchAll(/<template id="nota-([^"]+)">([\s\S]*?)<\/template>/g)]
  .map(([,slug,body])=>[slug,body]));
for (const [,slug] of (home+blog).matchAll(/href="(?:\/blog)?#nota\/([^"]+)"/g)) {
  assert(templates.has(slug), 'Enlace a nota inexistente: '+slug);
}
const notes = JSON.parse(readFileSync('contenido/notas.json','utf8'));
for (const note of notes.filter(n=>n.published===true)) {
  const body = templates.get(note.slug);
  assert(body, 'Falta la nota '+note.slug);
  for (const src of [note.cover,...(note.gallery??[]).map(frame=>frame.src)]) {
    if (!src?.startsWith('/')) continue;
    assert(body.includes(src), 'Imagen ausente en '+note.slug+': '+src);
    assert(statSync('dist'+src).size>0, src);
  }
}
console.log(templates.size,'lecturas verificadas');

// Las imágenes de muestra y los créditos retirados no forman parte de la publicación.
for (const file of files) {
  assert(!/_179\d{10}-\d+w\.(webp|avif)$/.test(file),file);
  if (/\.(html|js)$/.test(file)) {
    const text = readFileSync('dist/'+file,'utf8');
    assert(!/\bLa[ -]Pata\b/i.test(text), file);
    if (file !== 'index.html') assert(!/\b(?:Kem|CCU)\b/i.test(text), file);
  }
}
for(const [,src] of home.matchAll(/<img[^>]+src="(\/[^"]+)"/g)) assert(existsSync('dist'+src),src);

assert.equal((home.match(/<circle\b/g) || []).length, 1);
// Cada caso debe abrir su propia ficha, incluso sin eventos de puntero.
const cases = [...home.matchAll(/<a class="project" href="\/blog#nota\/([^"]+)">([\s\S]*?)<\/a>/g)];
assert.equal(cases.length,4);
assert.equal(new Set(cases.map(([,slug])=>slug)).size,cases.length);
for (const [,slug,body] of cases) {
  assert(templates.has(slug) && body.includes('<img ') && body.includes('<h3>') && body.includes('class="role"'), slug);
}
for (const credit of ['Escudo','Kem (CCU)','Birthday Timetravel','Estudio Aura Mínima']) assert(home.includes(credit),credit);
for(const [,id] of home.matchAll(/href="#([^"]+)"/g)) assert(home.includes('id="'+id+'"'),id);
assert(home.includes('Kem (CCU)'));
assert(existsSync('dist/galeria.html'));
for (const [,src] of home.matchAll(/data-src="([^"]+)"/g)) assert(existsSync('dist'+src),src);
