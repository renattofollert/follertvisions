const SECTION_STYLE = `
.fv-section-indicator{position:fixed;top:50%;right:clamp(10px,1.6vw,30px);transform:translateY(-50%);z-index:90;color:#F2F2EE;pointer-events:none;opacity:0;transition:opacity .45s cubic-bezier(.22,1,.36,1),color .25s ease}
.fv-section-indicator.is-light{color:#080808}
.fv-section-indicator.is-ready{opacity:1}
body:has(dialog[open]) .fv-section-indicator,body:has(#fv-arte-loader) .fv-section-indicator,body:has(#fv-home-loader:not([hidden])) .fv-section-indicator{opacity:0 !important;pointer-events:none !important}
.fv-section-indicator-list{display:flex;flex-direction:column;align-items:flex-end;gap:14px;margin:0;padding:0;list-style:none}
.fv-section-indicator-list li{display:flex;justify-content:flex-end}
.fv-section-indicator a{position:relative;display:inline-flex;align-items:center;gap:10px;padding:6px 0;color:currentColor;text-decoration:none;pointer-events:auto}
.fv-indicator-dot{position:relative;display:block;width:7px;height:7px;border-radius:999px;background:currentColor;opacity:.28;transition:opacity .3s ease,transform .3s cubic-bezier(.22,1,.36,1),background-color .3s ease}
.fv-section-indicator.is-light .fv-indicator-dot{opacity:.38}
.fv-section-indicator a::after{content:"";position:absolute;inset:-8px -10px;border-radius:999px}
.fv-indicator-label{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:10px;line-height:1.1;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;opacity:0;pointer-events:none;transform:translateX(6px);padding:4px 10px;border-radius:9999px;background:rgba(8,8,8,.9);border:1px solid rgba(255,255,255,.16);color:#F2F2EE;transition:opacity .28s ease,transform .28s cubic-bezier(.22,1,.36,1)}
.fv-section-indicator.is-light .fv-indicator-label{background:rgba(242,242,238,.94);border-color:rgba(8,8,8,.18);color:#080808}
.fv-section-indicator a:hover .fv-indicator-label,.fv-section-indicator a:focus-visible .fv-indicator-label{opacity:.95;transform:translateX(0)}
.fv-section-indicator a.is-active .fv-indicator-dot{opacity:1;transform:scale(1.45);background:var(--fv-accent-world-a,#ff6a1a)}
.fv-section-indicator.is-world-b a.is-active .fv-indicator-dot{background:var(--fv-sea-accent,#38bdf8)}
@media (min-width:1560px){.fv-indicator-label{padding:0;background:transparent !important;border:0 !important;color:currentColor !important}.fv-section-indicator a.is-active .fv-indicator-label{opacity:.9;transform:translateX(0)}}
@media (max-width:767px){.fv-section-indicator{top:50%;bottom:auto;right:5px;transform:translateY(-50%)}.fv-section-indicator-list{gap:9px}.fv-section-indicator a{padding:3px 0}.fv-section-indicator a::after{inset:-5px -6px}.fv-indicator-dot{width:5px;height:5px}.fv-indicator-label{display:none !important}}
@media (prefers-reduced-motion:reduce){.fv-section-indicator,.fv-indicator-dot,.fv-indicator-label{transition:none}}
`;

const indicator = document.createElement('nav');
indicator.id = 'fv-section-indicator';
indicator.className = 'fv-section-indicator';
indicator.setAttribute('aria-label', 'Indicador de sección actual');

const items = [
  { id: 'hero', label: 'Inicio', href: '#' },
  { id: 'statement', label: 'Manifiesto', href: '#statement' },
  { id: 'audiovisual', label: 'Trabajo', href: '#audiovisual' },
  { id: 'perfil', label: 'Perfil', href: '#perfil' },
  { id: 'contacto', label: 'Contacto', href: '#contacto' }
];

indicator.innerHTML = `
  <ul class="fv-section-indicator-list">
    ${items.map(item => `
      <li>
        <a href="${item.href}" data-indicator-target="${item.id}" aria-label="Ir a ${item.label}">
          <span class="fv-indicator-dot"></span>
          <span class="fv-indicator-label">${item.label}</span>
        </a>
      </li>
    `).join('')}
  </ul>
`;

document.body.appendChild(indicator);

const style = document.createElement('style');
style.textContent = SECTION_STYLE;
document.head.appendChild(style);

const hero = document.querySelector('.fv-curtain-sheet');
if (hero && !hero.id) hero.id = 'hero';

const links = Array.from(indicator.querySelectorAll('[data-indicator-target]'));
const sections = links
  .map(link => document.getElementById(link.dataset.indicatorTarget))
  .filter(Boolean);

if (sections.length) {
  let activeId = '';
  let frame = null;

  const setActive = id => {
    if (id === activeId) return;
    activeId = id;

    links.forEach(link => {
      const isActive = link.dataset.indicatorTarget === activeId;
      link.classList.toggle('is-active', isActive);
      link.setAttribute('aria-current', isActive ? 'true' : 'false');
    });

    indicator.dataset.active = activeId;
  };

  const updateThemePolarity = () => {
    const probeY = window.innerHeight * 0.5;
    const themedSections = document.querySelectorAll('[data-header-theme]');
    const isDay = document.documentElement.classList.contains('theme-day');
    let visibleTheme = isDay ? 'light' : 'dark';
    let isWorldB = false;

    for (let i = themedSections.length - 1; i >= 0; i -= 1) {
      const el = themedSections[i];
      const rect = el.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        isWorldB = el.id === 'arte-banner';
        if (isDay) {
          visibleTheme =
            el.getAttribute('data-header-theme-day') ||
            (el.classList.contains('hero-section') ? 'dark' : 'light');
        } else {
          visibleTheme = el.getAttribute('data-header-theme') || 'dark';
        }
        break;
      }
    }

    indicator.classList.toggle('is-light', visibleTheme === 'light');
    indicator.classList.toggle('is-world-b', isWorldB);
  };

  const update = () => {
    frame = null;
    const focusLine = window.innerHeight * 0.42;
    let closest = sections[0];
    let closestDistance = Number.POSITIVE_INFINITY;

    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - focusLine);

      if (distance < closestDistance) {
        closest = section;
        closestDistance = distance;
      }
    });

    if (closest) setActive(closest.id);
    updateThemePolarity();
  };

  const requestUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) requestUpdate();
    });
  }, { rootMargin: '-35% 0px -35% 0px', threshold: 0 });

  sections.forEach(section => observer.observe(section));
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('fv:themechange', update);

  update();
  requestAnimationFrame(() => indicator.classList.add('is-ready'));
}
