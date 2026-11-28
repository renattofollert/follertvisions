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

const ensureGrain = () => {
  if (document.querySelector('.fv-grain')) return;
  const grain = document.createElement('div');
  grain.className = 'fv-grain';
  grain.setAttribute('aria-hidden', 'true');
  document.body.appendChild(grain);
};

const ensureMarquee = (anchor, text) => {
  if (!location.pathname.includes('arte')) return;
  if (document.querySelector(`[data-fv-marquee="${text}"]`)) return;
  const target = document.querySelector(anchor);
  if (!target || !target.parentElement) return;
  const marquee = document.createElement('div');
  marquee.className = 'fv-marquee';
  marquee.setAttribute('data-fv-marquee', text);
  marquee.setAttribute('aria-hidden', 'true');
  marquee.innerHTML = `<div class="fv-marquee__track">${text} ${text} </div>`;
  target.parentElement.insertBefore(marquee, target);
};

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
  ensureMarquee('.hero-section', 'DIRECCIÓN · CINE · FOTOGRAFÍA · CAMPAÑAS · ARCHIVO ·');
  ensureMarquee('#statement', 'OBRA · RITMO · LUZ · MATERIA ·');
  ensureMarquee('#perfil', 'RENATO · FOLLERT · SANTIAGO · LITORAL ·');
  ensureHeadline();
  ensureAmbient();
};

if (document.body) init();
else document.addEventListener('DOMContentLoaded', init, { once: true });
