// @ts-check
// Optimización transversal de imágenes y videos sin parpadeo + estilos de display.
import './display.css';
import './blade.css';
import './blade.js';

/** @param {ParentNode} [root] */
function optimizeMedia(root = document) {
  root.querySelectorAll('img').forEach((img) => {
    const hasHighPriority = img.getAttribute('fetchpriority') === 'high' || img.getAttribute('loading') === 'eager';
    if (!img.hasAttribute('loading') && !hasHighPriority) {
      img.setAttribute('loading', 'lazy');
    }
    if (!img.hasAttribute('decoding')) {
      img.setAttribute('decoding', 'async');
    }

    // Evita flash blanco/salto al entrar imágenes lazy aún no decodificadas
    if (!img.dataset.fvFadeBound) {
      img.dataset.fvFadeBound = '1';
      if (img.complete && img.naturalWidth > 0) {
        img.dataset.fvFade = 'ready';
      } else if (!hasHighPriority && !img.hasAttribute('data-src')) {
        img.dataset.fvFade = 'pending';
        const markReady = () => {
          img.dataset.fvFade = 'ready';
        };
        img.addEventListener('load', markReady, { once: true });
        img.addEventListener('error', markReady, { once: true });
      }
    }
  });

  root.querySelectorAll('video').forEach((video) => {
    if (!video.hasAttribute('preload')) {
      video.setAttribute('preload', 'metadata');
    }
  });
}

optimizeMedia();

if (document.body) {
  new MutationObserver(() => optimizeMedia()).observe(document.body, { childList: true, subtree: true });
}
