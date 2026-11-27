const ARTE_URL = '/arte.html';
const BUBBLE_TEXT = '¡También soy arte!';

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
      right: clamp(1rem, 4vw, 2.25rem);
      bottom: clamp(1rem, 4vw, 2rem);
      z-index: 60;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: min(15rem, calc(100vw - 2rem));
      padding: 0.9rem 1.15rem;
      background: #ffffff;
      color: #1d4ed8;
      border: 3px solid #080808;
      border-radius: 1.75rem 1.75rem 1.75rem 0.35rem;
      box-shadow: 5px 6px 0 #ef4444, 8px 9px 0 rgba(8, 8, 8, 0.85);
      font-family: 'Syne', 'Inter', sans-serif;
      font-size: clamp(0.82rem, 2.6vw, 1rem);
      font-weight: 800;
      line-height: 1.15;
      text-align: center;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      transform: rotate(-3deg);
      transition: transform 220ms ease, box-shadow 220ms ease, color 220ms ease;
    }

    .arte-bubble::after {
      content: '';
      position: absolute;
      left: -0.55rem;
      bottom: 0.35rem;
      width: 0.9rem;
      height: 0.9rem;
      background: #ffffff;
      border: 3px solid #080808;
      border-right: 0;
      border-bottom: 0;
      transform: rotate(45deg);
    }

    .arte-bubble:hover,
    .arte-bubble:focus-visible {
      color: #ef4444;
      transform: rotate(-1deg) translateY(-3px);
      box-shadow: 7px 8px 0 #1d4ed8, 10px 11px 0 rgba(8, 8, 8, 0.85);
    }

    .arte-bubble:focus-visible {
      outline: 3px solid #ff6a1a;
      outline-offset: 3px;
    }

    @media (max-width: 640px) {
      .arte-bubble {
        right: 0.85rem;
        bottom: 0.85rem;
        padding: 0.75rem 0.9rem;
        border-width: 2.5px;
        box-shadow: 4px 5px 0 #ef4444, 6px 7px 0 rgba(8, 8, 8, 0.85);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .arte-bubble {
        transition: none;
      }

      .arte-bubble:hover,
      .arte-bubble:focus-visible {
        transform: none;
      }
    }
  `;

  document.head.appendChild(style);
}

function addBubble() {
  if (!isLanding() || document.getElementById('arte-bubble')) return;

  injectStyles();

  const bubble = document.createElement('a');
  bubble.id = 'arte-bubble';
  bubble.href = ARTE_URL;
  bubble.className = 'arte-bubble';
  bubble.setAttribute('aria-label', 'Ir a la página de arte: ¡También soy arte!');
  bubble.textContent = BUBBLE_TEXT;
  document.body.appendChild(bubble);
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
  if (contacto) nav.insertBefore(link, contacto);
  else nav.appendChild(link);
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
  if (contacto) panel.insertBefore(link, contacto);
  else panel.appendChild(link);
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
