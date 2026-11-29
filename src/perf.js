// Asegura lazy loading y decoding async en imágenes sin atributos explícitos.
import './display.css';
import './blade.css';
import './blade.js';

const optimizeImages = () => {
  document.querySelectorAll('img').forEach((img) => {
    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
    if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
  });
};

optimizeImages();

new MutationObserver(optimizeImages).observe(document.body, { childList: true, subtree: true });
