/* ==========================================================================
   FOLLERTVISIONS® — Landing /arte Portal Bubble & Nav Integration
   Keeps the home hero reel untouched (marine universe lives strictly on /arte)
   while surfacing the /arte navigation link and floating portal trigger.
   ========================================================================== */

const BUBBLE_ID = 'arte-bubble';
const ARTE_URL = '/arte';

function isLanding() {
  const path = window.location.pathname.toLowerCase();
  return !path.includes('arte') && !path.includes('archivo');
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
      z-index: 45;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: min(20rem, calc(100vw - 3rem));
      padding: 0.82rem 1.25rem;
      color: #f4f4f0;
      background: rgba(17, 17, 17, 0.78);
      border: 1px solid rgba(244, 244, 240, 0.24);
      border-radius: 999px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35);
      font-family: 'Syne', 'Inter', sans-serif;
      font-size: clamp(0.82rem, 2.4vw, 1rem);
      font-weight: 800;
      line-height: 1.15;
      text-align: center;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      will-change: transform;
      transition: color 180ms ease, border-color 180ms ease, background-color 180ms ease, box-shadow 180ms ease;
    }

    .arte-bubble:hover,
    .arte-bubble:focus-visible {
      color: #080808;
      background: #ff6a1a;
      border-color: #ff6a1a;
      box-shadow: 0 18px 44px rgba(255, 106, 26, 0.28);
    }

    .arte-bubble:focus-visible {
      outline: 2px solid #ff6a1a;
      outline-offset: 4px;
    }

    @media (max-width: 640px) {
      .arte-bubble {
        padding: 0.68rem 1rem;
        font-size: 0.78rem;
      }
    }
  `;
  document.head.appendChild(style);
}

function addBubble() {
  if (!isLanding() || document.getElementById(BUBBLE_ID)) return;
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
    if (document.hidden) {
      requestAnimationFrame(frame);
      return;
    }
    const rect = bubble.getBoundingClientRect();
    const minX = padding;
    const maxX = Math.max(minX, window.innerWidth - rect.width - padding);
    const minY = 76;
    const maxY = Math.max(
      minY,
      (bounds.height > 0 ? Math.min(window.innerHeight, bounds.bottom) : window.innerHeight) - rect.height - padding
    );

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
  const label = document.createElement('span');
  label.textContent = 'Arte';
  const num = document.createElement('span');
  num.className = 'font-mono text-xs text-[#FF6A1A] tabular-nums';
  num.textContent = '04';
  link.append(label, num);
  const contacto = Array.from(panel.querySelectorAll('a.mobile-nav-link')).find(
    (item) => item.getAttribute('href') === '/#contacto'
  );
  if (contacto && contacto.parentNode) {
    contacto.parentNode.insertBefore(link, contacto);
  } else {
    const container = panel.querySelector('.flex.flex-col') || panel;
    container.appendChild(link);
  }
}

function init() {
  if (!isLanding()) return;
  injectStyles();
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