const BUBBLE_ID = 'arte-bubble';
const ARTE_URL = '/arte.html';

function isLanding() {
  const path = window.location.pathname.toLowerCase();
  return !path.includes('arte.html') && !path.includes('archivo.html');
}

function injectStyles() {
  if (document.getElementById('arte-bubble-styles')) return;
  const style = document.createElement('style');
  style.id = 'arte-bubble-styles';
  style.textContent = `
    .arte-bubble {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 9999;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: min(20rem, calc(100vw - 3rem));
      padding: 0.9rem 1.25rem;
      color: #F4F4F0;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.28);
      border-radius: 999px;
      backdrop-filter: blur(14px) saturate(140%);
      -webkit-backdrop-filter: blur(14px) saturate(140%);
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.35);
      font-family: 'Syne', 'Inter', sans-serif;
      font-size: clamp(0.85rem, 2.6vw, 1.05rem);
      font-weight: 800;
      line-height: 1.15;
      text-align: center;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      will-change: transform, filter;
      transition: color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
      animation: arte-glitch 6s infinite steps(1, end);
    }
    .arte-bubble:hover,
    .arte-bubble:focus-visible {
      color: #FF6A1A;
      border-color: rgba(255, 106, 26, 0.75);
      box-shadow: 0 22px 60px rgba(255, 106, 26, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.45);
      animation: none;
    }
    .arte-bubble:focus-visible { outline: 2px solid #FF6A1A; outline-offset: 4px; }
    @keyframes arte-glitch {
      0%, 92%, 100% { transform: translate3d(var(--arte-x, 0px), var(--arte-y, 0px), 0); filter: none; }
      93% { transform: translate3d(calc(var(--arte-x, 0px) - 2px), calc(var(--arte-y, 0px) + 1px), 0); filter: hue-rotate(-25deg) saturate(160%); }
      94% { transform: translate3d(calc(var(--arte-x, 0px) + 2px), calc(var(--arte-y, 0px) - 1px), 0); filter: hue-rotate(25deg) saturate(160%); }
      95% { transform: translate3d(calc(var(--arte-x, 0px) - 1px), calc(var(--arte-y, 0px) + 2px), 0); filter: hue-rotate(-15deg) saturate(180%); }
      96% { transform: translate3d(calc(var(--arte-x, 0px) + 1px), calc(var(--arte-y, 0px) - 2px), 0); filter: hue-rotate(15deg) saturate(180%); }
      97% { transform: translate3d(var(--arte-x, 0px), var(--arte-y, 0px), 0); filter: none; }
    }
    @media (max-width: 640px) {
      .arte-bubble { padding: 0.75rem 1rem; font-size: 0.8rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .arte-bubble { animation: none; }
    }
  `;
  document.head.appendChild(style);
}

function addBubble() {
  if (!isLanding() || document.getElementById(BUBBLE_ID)) return;
  injectStyles();
  const bubble = document.createElement('a');
  bubble.id = BUBBLE_ID;
  bubble.href = ARTE_URL;
  bubble.className = 'arte-bubble';
  bubble.setAttribute('aria-label', 'Ir a la página de arte: ¡También soy arte!');
  bubble.textContent = '¡También soy arte!';
  document.body.appendChild(bubble);
  initMotion(bubble);
}

function initMotion(bubble) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const padding = 18;

  const hero = document.querySelector('.hero-section') || document.body;
  let bounds = hero.getBoundingClientRect();
  let x = Math.max(16, bounds.left + bounds.width * 0.4);
  let y = Math.max(80, bounds.top + bounds.height * 0.65);

  if (prefersReduced) {
    bubble.style.setProperty('--arte-x', `${x.toFixed(1)}px`);
    bubble.style.setProperty('--arte-y', `${y.toFixed(1)}px`);
    bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    return;
  }

  let vx = 0.28;
  let vy = -0.08;

  const updateBounds = () => {
    bounds = hero.getBoundingClientRect();
  };
  window.addEventListener('resize', updateBounds, { passive: true });

  function frame() {
    if (!document.body.contains(bubble)) return;
    const rect = bubble.getBoundingClientRect();
    const minX = padding;
    const maxX = Math.max(minX, window.innerWidth - rect.width - padding);
    const minY = 76;
    const maxY = Math.max(minY, (bounds.height > 0 ? Math.min(window.innerHeight, bounds.bottom) : window.innerHeight) - rect.height - padding);

    x += vx;
    y += vy;
    if (x <= minX || x >= maxX) {
      vx *= -1;
      x = Math.max(minX, Math.min(x, maxX));
    }
    if (y <= minY || y >= maxY) {
      vy *= -1;
      y = Math.max(minY, Math.min(y, maxY));
    }

    bubble.style.setProperty('--arte-x', `${x.toFixed(1)}px`);
    bubble.style.setProperty('--arte-y', `${y.toFixed(1)}px`);
    bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function addDesktopLink() {
  const nav = document.querySelector('nav[aria-label="Navegación principal"]');
  if (!nav || nav.querySelector('a[data-arte-link="true"]')) return;
  const link = document.createElement('a');
  link.href = ARTE_URL;
  link.dataset.arteLink = 'true';
  link.className = 'py-2 hover:text-[#FF6A1A] transition-colors duration-200 whitespace-nowrap shrink-0';
  link.textContent = 'Arte';
  const contacto = Array.from(nav.querySelectorAll('a')).find((item) => item.getAttribute('href') === '/#contacto');
  if (contacto && contacto.parentNode) {
    contacto.parentNode.insertBefore(link, contacto);
  } else {
    nav.appendChild(link);
  }
}

function addMobileLink() {
  const panel = document.getElementById('mobile-menu-panel');
  if (!panel || panel.querySelector('a[data-arte-mobile-link="true"]')) return;
  const link = document.createElement('a');
  link.href = ARTE_URL;
  link.dataset.arteMobileLink = 'true';
  link.className = 'mobile-nav-link min-h-[46px] flex items-center justify-between text-[#F4F4F0] hover:text-[#FF6A1A]';
  link.innerHTML = '<span>Arte</span><span class="font-mono text-xs text-[#FF6A1A] tabular-nums">04</span>';
  const contacto = Array.from(panel.querySelectorAll('a.mobile-nav-link')).find((item) => item.getAttribute('href') === '/#contacto');
  if (contacto && contacto.parentNode) {
    contacto.parentNode.insertBefore(link, contacto);
  } else {
    const container = panel.querySelector('.flex.flex-col') || panel;
    container.appendChild(link);
  }
}

function init() {
  addBubble();
  addDesktopLink();
  addMobileLink();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
window.addEventListener('load', init);