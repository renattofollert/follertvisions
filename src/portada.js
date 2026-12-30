// @ts-check
import fotos from '../contenido/fotos.json';
const strip = document.querySelector('#cuts');
const frame = document.querySelector('.negative');
const live = document.querySelector('.cut-live');
let request = 0;
if (strip && frame && live) {
  const shots = fotos.portada;
  const buttons = shots.map((shot, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Ver toma · ' + shot.titulo);
    btn.setAttribute('aria-pressed', String(i === 0));
    const thumb = new Image();
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.fetchPriority = 'low';
    thumb.src = shot.src.replace('-1600w.webp','-640w.webp');
    thumb.style.objectPosition = shot.x + '% ' + shot.y + '%';
    btn.append(thumb);
    btn.onclick = async () => {
      const token = ++request;
      const image = new Image();
      image.alt = shot.alt;
      image.style.objectPosition = thumb.style.objectPosition;
      image.src = shot.src;
      try { await image.decode(); } catch { live.textContent = 'No se pudo cargar la foto'; return; }
      if (token !== request) return;
      frame.replaceChildren(image);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        image.animate([{opacity:.5,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}], {duration:360,easing:'ease-out'});
      }
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      live.textContent = shot.titulo;
    };
    strip.append(btn);
    return btn;
  });
  live.textContent = shots[0]?.titulo || '';
  let start = 0;
  frame.addEventListener('touchstart', e=>{if(e instanceof TouchEvent) start=e.touches[0].clientX}, {passive:true});
  frame.addEventListener('touchend', e=>{
    if (!(e instanceof TouchEvent)) return;
    const dx=e.changedTouches[0].clientX-start;
    if(Math.abs(dx)<55) return;
    const idx=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    buttons[(idx-Math.sign(dx)+buttons.length)%buttons.length]?.click();
  });
}
