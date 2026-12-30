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
    const picture = document.createElement('picture');
    const small = shot.src.startsWith('/optimized/') ? shot.src.replace('-1600w.webp','-640w.webp') : shot.src;
    if (small.startsWith('/optimized/')) {
      const source = document.createElement('source');
      source.type = 'image/avif';
      source.srcset = small.replace('.webp','.avif');
      picture.append(source);
    }
    picture.append(thumb);
    thumb.src = small;
    thumb.style.objectPosition = shot.x + '% ' + shot.y + '%';
    btn.append(picture);
    btn.onclick = async () => {
      const token = ++request;
      const image = new Image();
      image.alt = shot.alt;
      image.style.objectPosition = thumb.style.objectPosition;
      image.src = shot.src;
      try { await image.decode(); } catch { live.textContent = 'No se pudo cargar la foto'; return; }
      if (token !== request) return;
      const previous = frame.lastElementChild;
      frame.append(image);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        image.animate([{clipPath:'inset(0 0 0 100%)',transform:'scale(1.1)'},{clipPath:'inset(0)',transform:'scale(1)'}], {duration:650,easing:'cubic-bezier(.65,0,.15,1)'}).finished.then(()=>previous?.remove());
      } else previous?.remove();
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      live.textContent = shot.titulo;
    };
    strip.append(btn);
    return btn;
  });
  live.textContent = shots[0]?.titulo || '';
  const step = (delta = 1) => {
    const idx = buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    return buttons[(idx+delta+buttons.length)%buttons.length];
  };
  document.querySelector('#next-frame')?.addEventListener('click',()=>step()?.click());
  strip.addEventListener('keydown', e=>{
    if (!(e instanceof KeyboardEvent) || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const btn = step(e.key==='ArrowRight'?1:-1);
    btn?.focus();
    btn?.click();
  });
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

// La navegación funciona también sin el módulo de movimiento.
if (document.querySelector('.coast') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  import('./horizonte.js').catch(() => { /* Mantener la composición estática. */ });
}
