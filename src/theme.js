// @ts-check

const THEME_STORAGE_KEY = 'fv_theme';

/**
 * @typedef {'dark' | 'day'} BladeRunnerTheme
 */

const MOON_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
  </svg>
`;

const SUN_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
  </svg>
`;

/** @returns {BladeRunnerTheme} */
export function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access failures
  }
  const attr = document.documentElement.dataset.theme;
  return attr === 'day' ? 'day' : 'dark';
}

/**
 * @param {BladeRunnerTheme} theme
 * @param {{ persist?: boolean }} [options]
 */
export function applyBladeRunnerTheme(theme, options = {}) {
  const { persist = true } = options;
  const resolved = theme === 'day' ? 'day' : 'dark';
  const isDay = resolved === 'day';
  const root = document.documentElement;

  root.classList.toggle('dark', !isDay);
  root.classList.toggle('theme-day', isDay);
  root.dataset.theme = resolved;

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access failures
    }
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const isArtePage = document.body.classList.contains('arte-body');
    themeMeta.setAttribute(
      'content',
      isDay ? (isArtePage ? '#F5F1E8' : '#F7F3EA') : (isArtePage ? '#191919' : '#080808')
    );
  }

  const buttons = document.querySelectorAll('[data-theme-toggle]');
  buttons.forEach((el) => {
    const btn = /** @type {HTMLButtonElement} */ (el);
    const variant = btn.dataset.themeVariant || 'header';
    btn.setAttribute('aria-pressed', String(isDay));
    btn.setAttribute(
      'aria-label',
      isDay
        ? 'Tema Blade Runner: Modo Día brillante activo. Cambiar a Modo Noche oscuro'
        : 'Tema Blade Runner: Modo Noche oscuro activo. Cambiar a Modo Día brillante'
    );
    btn.setAttribute(
      'title',
      isDay
        ? 'Blade Runner · Modo Día brillante (clic para Modo Noche)'
        : 'Blade Runner · Modo Noche oscuro (clic para Modo Día)'
    );

    const icon = isDay ? SUN_ICON : MOON_ICON;
    const modeWord = isDay ? 'Día' : 'Noche';

    if (variant === 'mobile-row') {
      btn.innerHTML = `
        <span class="inline-flex items-center gap-2.5">
          ${icon}
          <span>Tema Blade Runner</span>
        </span>
        <span class="font-mono text-xs text-[var(--accent-orange)] uppercase tracking-[0.14em]">
          ${isDay ? 'Modo Día' : 'Modo Noche'}
        </span>
      `;
    } else if (variant === 'compact') {
      btn.innerHTML = `
        ${icon}
        <span class="hidden sm:inline">BR · ${modeWord}</span>
        <span class="sm:hidden">${modeWord}</span>
      `;
    } else {
      btn.innerHTML = `
        ${icon}
        <span class="hidden xl:inline">Blade Runner · ${modeWord}</span>
        <span class="hidden sm:inline xl:hidden">BR · ${modeWord}</span>
        <span class="sm:hidden">${modeWord}</span>
      `;
    }
  });

  window.dispatchEvent(
    new CustomEvent('fv:themechange', {
      detail: { theme: resolved, isDay },
    })
  );
}

export function initBladeRunnerTheme() {
  const initial = getStoredTheme();
  applyBladeRunnerTheme(initial, { persist: false });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.getAttribute('data-theme-bound') === '1') return;
    btn.setAttribute('data-theme-bound', '1');
    btn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'day' ? 'day' : 'dark';
      const next = current === 'day' ? 'dark' : 'day';
      applyBladeRunnerTheme(next, { persist: true });
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const next = event.newValue === 'day' ? 'day' : 'dark';
    applyBladeRunnerTheme(next, { persist: false });
  });
}
