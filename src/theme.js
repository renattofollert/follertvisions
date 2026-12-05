// @ts-check

const THEME_STORAGE_KEY = 'fv_theme';

/**
 * @typedef {'dark'} EditorialTheme
 */

/**
 * Permanent Night Identity ("OCEAN × METROPOLIS").
 * Normalizes any legacy theme token directly to 'dark'.
 * @param {string | null | undefined} _raw
 * @returns {EditorialTheme}
 */
export function normalizeThemeValue(_raw) {
  return 'dark';
}

/** @returns {EditorialTheme} */
export function getStoredTheme() {
  return 'dark';
}

/**
 * Syncs root data-theme attributes and optional route-specific body variables.
 * @param {EditorialTheme} [_theme]
 */
export function syncBodyThemeVariables(_theme = 'dark') {
  const body = document.body;
  if (!body) return;

  body.dataset.theme = 'dark';

  if (body.classList.contains('arte-page') || body.classList.contains('arte-body')) {
    body.style.setProperty('--arte-sky-top', '#090A0D');
    body.style.setProperty('--arte-sky-mid', '#10485A');
    body.style.setProperty('--arte-sea-mid', '#071C2C');
    body.style.setProperty('--arte-sea-abyss', '#04090E');
  }
}

/**
 * Enforces Ocean × Metropolis Night (`dark`) across `/`, `/archivo`, `/arte`, and `/portafolio`.
 * @param {string} [_theme]
 * @param {{ persist?: boolean; animate?: boolean }} [options]
 */
export function applyEditorialTheme(_theme = 'dark', options = {}) {
  const { persist = true } = options;
  const root = document.documentElement;

  root.classList.add('dark');
  root.classList.remove('theme-day');
  root.dataset.theme = 'dark';
  root.style.colorScheme = 'dark';

  if (document.body) {
    syncBodyThemeVariables('dark');
  } else {
    document.addEventListener('DOMContentLoaded', () => syncBodyThemeVariables('dark'), { once: true });
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } catch {
      // Ignore storage access failures
    }
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const isArtePage = Boolean(
      document.body && (document.body.classList.contains('arte-page') || document.body.classList.contains('arte-body'))
    );
    themeMeta.setAttribute('content', isArtePage ? '#071C2C' : '#090A0D');
  }

  window.dispatchEvent(
    new CustomEvent('fv:themechange', {
      detail: { theme: 'dark', isDay: false },
    })
  );
}

/** @deprecated Alias maintained for compatibility */
export const applyBladeRunnerTheme = applyEditorialTheme;

export function initThemeToggle() {
  applyEditorialTheme('dark', { persist: true, animate: false });
}

/** @deprecated Alias maintained for compatibility */
export const initBladeRunnerTheme = initThemeToggle;
