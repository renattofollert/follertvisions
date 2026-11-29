// @ts-check

const THEME_STORAGE_KEY = 'fv_theme';

/**
 * @typedef {'dark' | 'day'} EditorialTheme
 */

const MOON_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
  </svg>
`;

const SUN_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41 1.41" />
  </svg>
`;

/**
 * Tema automático según la hora local del visitante.
 * Día: 07:00–19:00. Noche: resto.
 * @returns {EditorialTheme}
 */
function getAutoTheme() {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 19 ? 'day' : 'dark';
}

/** @returns {EditorialTheme} */
export function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access failures
  }
  return getAutoTheme();
}

/**
 * Applies warm dark (#0B0B0A) or warm bone (#EDEAE3) exhibition theme cleanly.
 * @param {EditorialTheme} theme
 * @param {{ persist?: boolean }} [options]
 */
export function applyEditorialTheme(theme, options = {}) {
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
      isDay ? (isArtePage ? '#F5F1E8' : '#EDEAE3') : isArtePage ? '#191919' : '#0B0B0A'
    );
  }

  const buttons = document.querySelectorAll('[data-theme-toggle]');
  buttons.forEach((el) => {
    const btn = /** @type {HTMLButtonElement} */ (el);
    const variant = btn.dataset.themeVariant || 'compact';
    btn.setAttribute('aria-pressed', String(isDay));
    btn.setAttribute(
      'aria-label',
      isDay ? 'Fondo hueso activo. Cambiar a fondo oscuro' : 'Fondo oscuro activo. Cambiar a fondo hueso'
    );
    btn.setAttribute(
      'title',
      isDay ? 'Cambiar a fondo oscuro' : 'Cambiar a fondo hueso'
    );

    const icon = isDay ? MOON_ICON : SUN_ICON;
    const nextLabel = isDay ? 'Fondo oscuro' : 'Fondo hueso';

    if (variant === 'mobile-row') {
      btn.innerHTML = `
        <span>Apariencia</span>
        <span class="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          ${icon}
          <span>${nextLabel}</span>
        </span>
      `;
    } else {
      btn.innerHTML = `
        ${icon}
        <span>${nextLabel}</span>
      `;
    }
  });

  window.dispatchEvent(
    new CustomEvent('fv:themechange', {
      detail: { theme: resolved, isDay },
    })
  );
}

/** @deprecated Alias maintained for compatibility */
export const applyBladeRunnerTheme = applyEditorialTheme;

export function initThemeToggle() {
  const initial = getStoredTheme();
  applyEditorialTheme(initial, { persist: false });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.getAttribute('data-theme-bound') === '1') return;
    btn.setAttribute('data-theme-bound', '1');
    btn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'day' ? 'day' : 'dark';
      const next = current === 'day' ? 'dark' : 'day';
      applyEditorialTheme(next, { persist: true });
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const next = event.newValue === 'day' ? 'day' : 'dark';
    applyEditorialTheme(next, { persist: false });
  });
}

/** @deprecated Alias maintained for compatibility */
export const initBladeRunnerTheme = initThemeToggle;
