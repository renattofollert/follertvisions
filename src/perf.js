// @ts-check
// Optimización transversal de imágenes y videos (lazy/async) + estilos de display.
import './display.css';
import './blade.css';
import './blade.js';

/** @param {ParentNode} [root] */
function optimizeMedia(root = document) {
  root.querySelectorAll('img').forEach((img) => {
    const hasHighPriority =
      img.getAttribute('fetchpriority') === 'high' || img.getAttribute('loading') === 'eager';
    if (!img.hasAttribute('loading') && !hasHighPriority) {
      img.setAttribute('loading', 'lazy');
    }
    if (!img.hasAttribute('decoding')) {
      img.setAttribute('decoding', 'async');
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
  new MutationObserver(() => optimizeMedia()).observe(document.body, {
    childList: true,
    subtree: true,
  });
}
