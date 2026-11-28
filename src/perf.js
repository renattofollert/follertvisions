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

// Marquee editorial tras el hero en la landing.
const ensureMarquee = () => {
  if (!location.pathname.includes('arte')) return;
  if (document.querySelector('.fv-marquee')) return;
  const hero = document.querySelector('.hero-section') || document.querySelector('section');
  if (!hero || !hero.parentElement) return;
  const marquee = document.createElement('div');
  marquee.className = 'fv-marquee';
  marquee.setAttribute('aria-hidden', 'true');
  marquee.innerHTML = '<div class="fv-marquee__track">DIRECCIÓN · CINE · FOTOGRAFÍA · CAMPAÑAS · ARCHIVO · DIRECCIÓN · CINE · FOTOGRAFÍA · CAMPAÑAS · ARCHIVO · </div>';
  hero.parentElement.insertBefore(marquee, hero.nextSibling);
};

// Titular display gigante en el hero de la landing.
const ensureHeadline = () => {
  if (!location.pathname.includes('arte')) return;
  if (document.querySelector('.fv-headline')) return;
  const hero = document.querySelector('.hero-section');
  if (!hero) return;
  const logoWrap = hero.querySelector('.hero-logo-reveal');
  if (!logoWrap) return;
  const headline = document.createElement('h2');
  headline.className = 'fv-headline';
  headline.innerHTML = 'Creamos imágenes<br><em>con pulso.</em>';
  logoWrap.parentElement.insertBefore(headline, logoWrap);
};

// Velo ambiental sutil sobre la escena 3D en arte.
const ensureAmbient = () => {
  if (!location.pathname.includes('arte')) return;
  if (document.querySelector('.fv-ambient')) return;
  const ambient = document.createElement('div');
  ambient.className = 'fv-ambient';
  ambient.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ambient);
};

const init = () => {
  ensureGrain();
  ensureMarquee();
  ensureHeadline();
  ensureAmbient();
};

if (document.body) init();
else document.addEventListener('DOMContentLoaded', init, { once: true });
