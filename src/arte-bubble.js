console.log('[arte-bubble] módulo cargado');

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
      left: 50%;
      bottom: 90px;
      transform: translateX(-50%) rotate(-2deg);
      z-index: 9999;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: min(20rem, calc(100vw - 2rem));
      padding: 1.15rem 1.5rem;
      background: #ffffff;
      color: #1d4ed8;
      border: 4px solid #ff6a1a;
      border-radius: 2rem 2rem 2rem 0.4rem;
      box-shadow: 6px 7px 0 #ef4444, 10px 11px 0 rgba(8, 8, 8, 0.9);
      font-family: 'Syne', 'Inter', sans-serif;
      font-size: clamp(1rem, 3.2vw, 1.25rem);
      font-weight: 900;
      line-height: 1.1;
      text-align: center;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      animation: arte-bubble-pulse 1.8s ease-in-out infinite;
    }

    .arte-bubble::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -0.75rem;
      width: 1.1rem;
      height: 1.1rem;
      background: #ffffff;
      border: 4px solid #ff6a1a;
      border-top: 0;
      border-right: 0;
      transform: translateX(-50%) rotate(-45deg);
    }

    .arte-bubble:hover,
    .arte-bubble:focus-visible {
      color: #ef4444;
      transform: translateX(-50%) rotate(0deg) scale(1.04);
    }

    .arte-bubble:focus-visible {
      outline: 4px solid #1d4ed8;
      outline-offset: 4px;
    }

    @keyframes arte-bubble-pulse {
      0%, 100% { transform: translateX(-50%) rotate(-2deg) scale(1); }
      50% { transform: translateX(-50%) rotate(-2deg) scale(1.06); }
    }

    @media (max-width: 640px) {
      .arte-bubble {
        bottom: 72px;
        padding: 0.95rem 1.15rem;
        border-width: 3px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .arte-bubble {
        animation: none;
      }
    }
  `;

  document.head.appendChild(style);
}

function addBubble() {
  if (!isLanding()) return;

  if (!document.getElementById('arte-bubble')) {
    injectStyles();

    const bubble = document.createElement('a');
    bubble.id = 'arte-bubble';
    bubble.href = ARTE_URL;
    bubble.className = 'arte-bubble';
    bubble.setAttribute('aria-label', 'Ir a la página de arte: ¡También soy arte!');
    bubble.textContent = BUBBLE_TEXT;
    document.body.appendChild(bubble);

    console.log('[arte-bubble] burbuja insertada');
  }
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

window.addEventListener('load', init);

const observer = new MutationObserver(() => {
  if (isLanding() && !document.getElementById('arte-bubble')) {
    addBubble();
  }
});

observer.observe(document.documentElement, {childList: true, subtree: true});
