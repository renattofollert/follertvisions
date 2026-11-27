const ARTE_URL = '/arte.html';
const BUBBLE_TEXT = '¡También soy arte!';

function isLanding() {
  const path = window.location.pathname;
  return path === '/' || path === '/index.html';
}

function addBubble() {
  if (!isLanding() || document.getElementById('arte-bubble')) return;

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
