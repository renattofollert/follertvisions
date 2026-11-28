// Asegura lazy loading y decoding async en imágenes sin atributos explícitos.
import './upgrade.css';

const optimizeImages = () => {
  document.querySelectorAll('img').forEach((img) => {
    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
    if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
  });
};

optimizeImages();

new MutationObserver(optimizeImages).observe(document.body, { childList: true, subtree: true });

// Capa de grano cinematográfico sutil.
const ensureGrain = () => {
  if (document.querySelector('.fv-grain')) return;
  const grain = document.createElement('div');
  grain.className = 'fv-grain';
  grain.setAttribute('aria-hidden', 'true');
  document.body.appendChild(grain);
};

if (document.body) ensureGrain();
else document.addEventListener('DOMContentLoaded', ensureGrain, { once: true });
