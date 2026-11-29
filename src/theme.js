// @ts-check

const THEME_STORAGE_KEY = 'fv_theme';

/**
 * @typedef {'dark' | 'day'} EditorialTheme
 */

const MOON_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true">
    <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
  </svg>
`;

const SUN_ICON = `
  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41 1.41" />
  </svg>
`;

/**
 * Detecta preferencia del sistema si no hay elección guardada.
 * Mantiene coherencia exacta con el script inline en <head> para evitar FOUC.
 * @returns {EditorialTheme}
 */
function getSystemTheme() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'day';
    }
  } catch {
    // ignore
  }
  return 'dark';
}

/** @returns {EditorialTheme} */
export function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access failures
  }
  return getSystemTheme();
}

let switchTimer = 0;

/**
 * Variables CSS de color aplicadas directamente sobre `document.body` al alternar
 * entre Modo Día y Modo Noche en todas las rutas.
 * @type {Record<EditorialTheme, Record<string, string>>}
 */
const BODY_COLOR_PALETTES = {
  day: {
    '--fv-page-bg': '#F2F2EE',
    '--fv-page-alt': '#080808',
    '--fv-page-stone': '#EAEAE4',
    '--fv-surface': '#F2F2EE',
    '--fv-surface-subtle': '#E6E6E0',
    '--fv-surface-card': '#E6E6E0',
    '--fv-ink': '#080808',
    '--fv-ink-muted': '#585852',
    '--fv-border': 'rgba(8, 8, 8, 0.15)',
    '--fv-border-strong': 'rgba(8, 8, 8, 0.32)',
    '--fv-accent': '#D94E14',
    '--fv-accent-solid': '#D94E14',
    '--fv-accent-hover': '#B83D0A',
    '--fv-accent-ink': '#F2F2EE',
    '--fv-header-bg': 'rgba(242, 242, 238, 0.96)',
    '--fv-dialog-bg': '#F2F2EE',
    '--fv-dialog-head': '#E8E8E2',
    '--fv-dialog-stage': '#E0E0DA',
    '--fv-backdrop': 'rgba(8, 8, 8, 0.8)',
    '--surface-canvas': '#F2F2EE',
    '--surface-elevated': '#E8E8E2',
    '--surface-dialog': '#F2F2EE',
    '--surface-contrast': '#080808',
    '--ink-primary': '#080808',
    '--ink-secondary': '#2A2A28',
    '--ink-muted': '#585852',
    '--ink-inverse': '#F2F2EE',
    '--accent-primary': '#D94E14',
    '--accent-text': '#B83D0A',
    '--accent-ink': '#F2F2EE',
    '--line-hairline': 'rgba(8, 8, 8, 0.15)',
    '--line-strong': 'rgba(8, 8, 8, 0.32)',
    '--surface-scrim': 'rgba(242, 242, 238, 0.94)',
    '--backdrop-veil': 'rgba(8, 8, 8, 0.8)',
  },
  dark: {
    '--fv-page-bg': '#080808',
    '--fv-page-alt': '#F2F2EE',
    '--fv-page-stone': '#080808',
    '--fv-surface': '#101010',
    '--fv-surface-subtle': '#0C0C0C',
    '--fv-surface-card': '#101010',
    '--fv-ink': '#F2F2EE',
    '--fv-ink-muted': '#8E8E88',
    '--fv-border': 'rgba(255, 255, 255, 0.15)',
    '--fv-border-strong': 'rgba(255, 255, 255, 0.32)',
    '--fv-accent': '#FF6A1A',
    '--fv-accent-solid': '#FF6A1A',
    '--fv-accent-hover': '#FFB347',
    '--fv-accent-ink': '#080808',
    '--fv-header-bg': 'rgba(8, 8, 8, 0.94)',
    '--fv-dialog-bg': '#080808',
    '--fv-dialog-head': '#0E0E0E',
    '--fv-dialog-stage': '#080808',
    '--fv-backdrop': 'rgba(8, 8, 8, 0.88)',
    '--surface-canvas': '#080808',
    '--surface-elevated': '#101010',
    '--surface-dialog': '#080808',
    '--surface-contrast': '#F2F2EE',
    '--ink-primary': '#F2F2EE',
    '--ink-secondary': '#C8C8C2',
    '--ink-muted': '#8E8E88',
    '--ink-inverse': '#080808',
    '--accent-primary': '#FF6A1A',
    '--accent-text': '#FF6A1A',
    '--accent-ink': '#080808',
    '--line-hairline': 'rgba(255, 255, 255, 0.15)',
    '--line-strong': 'rgba(255, 255, 255, 0.32)',
    '--surface-scrim': 'rgba(8, 8, 8, 0.94)',
    '--backdrop-veil': 'rgba(8, 8, 8, 0.88)',
  },
};

/** @type {Record<EditorialTheme, Record<string, string>>} */
const PORTFOLIO_BODY_VARS = {
  day: {
    '--pf-paper': '#F2F2EE',
    '--pf-ink': '#080808',
    '--pf-muted': 'rgba(8, 8, 8, 0.64)',
    '--pf-line': 'rgba(8, 8, 8, 0.15)',
    '--pf-frame': '#E6E6E0',
    '--pf-accent': '#D94E14',
    '--pf-topbar-bg': 'rgba(242, 242, 238, 0.96)',
  },
  dark: {
    '--pf-paper': '#080808',
    '--pf-ink': '#F2F2EE',
    '--pf-muted': 'rgba(242, 242, 238, 0.68)',
    '--pf-line': 'rgba(255, 255, 255, 0.15)',
    '--pf-frame': '#101010',
    '--pf-accent': '#FF6A1A',
    '--pf-topbar-bg': 'rgba(8, 8, 8, 0.94)',
  },
};

/** @type {Record<EditorialTheme, Record<string, string>>} */
const ARTE_BODY_VARS = {
  day: {
    '--arte-sky-top': '#48709b',
    '--arte-sky-mid': '#8eb2d0',
    '--arte-sea-mid': '#0c2135',
    '--arte-sea-abyss': '#05101b',
  },
  dark: {
    '--arte-sky-top': '#0b1b2e',
    '--arte-sky-mid': '#152f4a',
    '--arte-sea-mid': '#071422',
    '--arte-sea-abyss': '#030a12',
  },
};

/**
 * Modifica directamente las variables CSS de color en `document.body` según el tema activo.
 * @param {EditorialTheme} theme
 */
export function syncBodyThemeVariables(theme) {
  const body = document.body;
  if (!body) return;

  const resolved = theme === 'day' ? 'day' : 'dark';
  const palette = BODY_COLOR_PALETTES[resolved];
  Object.entries(palette).forEach(([prop, value]) => {
    body.style.setProperty(prop, value);
  });

  if (body.classList.contains('pf-body')) {
    Object.entries(PORTFOLIO_BODY_VARS[resolved]).forEach(([prop, value]) => {
      body.style.setProperty(prop, value);
    });
  }

  if (body.classList.contains('arte-page') || body.classList.contains('arte-body')) {
    Object.entries(ARTE_BODY_VARS[resolved]).forEach(([prop, value]) => {
      body.style.setProperty(prop, value);
    });
  }

  body.dataset.theme = resolved;
}

/**
 * Aplica el tema Día (#F4F4F0 hueso cálido) o Noche (#080808 obsidiana)
 * de forma sincronizada en todas las rutas (`/`, `/archivo`, `/arte`, `/portafolio`).
 * @param {EditorialTheme} theme
 * @param {{ persist?: boolean; animate?: boolean }} [options]
 */
export function applyEditorialTheme(theme, options = {}) {
  const { persist = true, animate = false } = options;
  const resolved = theme === 'day' ? 'day' : 'dark';
  const isDay = resolved === 'day';
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (animate && !reducedMotion) {
    window.clearTimeout(switchTimer);
    root.classList.add('fv-theme-switching');
    switchTimer = window.setTimeout(() => {
      root.classList.remove('fv-theme-switching');
    }, 520);
  }

  root.classList.toggle('dark', !isDay);
  root.classList.toggle('theme-day', isDay);
  root.dataset.theme = resolved;
  root.style.colorScheme = isDay ? 'light' : 'dark';

  if (document.body) {
    syncBodyThemeVariables(resolved);
  } else {
    document.addEventListener('DOMContentLoaded', () => syncBodyThemeVariables(resolved), { once: true });
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access failures
    }
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const isArtePage = Boolean(
      document.body && (document.body.classList.contains('arte-page') || document.body.classList.contains('arte-body'))
    );
    themeMeta.setAttribute(
      'content',
      isArtePage ? (isDay ? '#48709B' : '#05101B') : isDay ? '#F4F4F0' : '#080808'
    );
  }

  const buttons = document.querySelectorAll('[data-theme-toggle]');
  buttons.forEach((el) => {
    const btn = /** @type {HTMLButtonElement} */ (el);
    const variant = btn.dataset.themeVariant || 'compact';
    btn.setAttribute('aria-pressed', String(isDay));
    btn.setAttribute(
      'aria-label',
      isDay ? 'Modo Día activo. Cambiar a Modo Noche' : 'Modo Noche activo. Cambiar a Modo Día'
    );
    btn.setAttribute(
      'title',
      isDay ? 'Modo Día activo · Cambiar a Modo Noche' : 'Modo Noche activo · Cambiar a Modo Día'
    );

    const icon = isDay ? SUN_ICON : MOON_ICON;
    const shortLabel = isDay ? 'Día' : 'Noche';
    const fullLabel = isDay ? 'Modo Día' : 'Modo Noche';

    if (variant === 'mobile-row') {
      btn.innerHTML = `
        <span>Apariencia</span>
        <span class="inline-flex items-center gap-2 text-xs fv-muted-text">
          ${icon}
          <span>${fullLabel}</span>
        </span>
      `;
    } else if (variant === 'header') {
      btn.innerHTML = `
        ${icon}
        <span class="hidden sm:inline">${fullLabel}</span>
        <span class="sm:hidden">${shortLabel}</span>
      `;
    } else {
      btn.innerHTML = `
        ${icon}
        <span>${shortLabel}</span>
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
  applyEditorialTheme(initial, { persist: false, animate: false });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.getAttribute('data-theme-bound') === '1') return;
    btn.setAttribute('data-theme-bound', '1');
    btn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'day' ? 'day' : 'dark';
      const next = current === 'day' ? 'dark' : 'day';
      applyEditorialTheme(next, { persist: true, animate: true });
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const next = event.newValue === 'day' ? 'day' : 'dark';
    applyEditorialTheme(next, { persist: false, animate: true });
  });
}

/** @deprecated Alias maintained for compatibility */
export const initBladeRunnerTheme = initThemeToggle;
