// @ts-check

const STYLE_ID = 'fv-arte-loader-styles';
const LOADER_ID = 'fv-arte-loader';
const HANDOFF_KEY = 'fv_loader_arte_entered';

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes fv-tide-drift-a {
      0%, 100% { transform: translate3d(0, 0, 0); }
      50% { transform: translate3d(-4%, 6px, 0); }
    }
    @keyframes fv-tide-drift-b {
      0%, 100% { transform: translate3d(-2%, 0, 0); }
      50% { transform: translate3d(3%, -8px, 0); }
    }
    .fv-arte-loader {
      position: fixed;
      inset: 0;
      z-index: 99996;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: linear-gradient(180deg, var(--fv-sea-bg-start) 0%, var(--fv-sea-bg-end) 100%);
      color: var(--fv-sea-ink);
      overflow: hidden;
      transform: translate3d(0, 0%, 0);
      transition: transform 0.38s cubic-bezier(0.76, 0, 0.24, 1);
      will-change: transform;
    }
    .fv-arte-loader.is-leaving {
      transform: translate3d(0, -100%, 0);
      pointer-events: none;
    }
    .fv-arte-loader.is-done {
      pointer-events: none !important;
      visibility: hidden !important;
      display: none !important;
    }
    .fv-arte-loader-display {
      font-size: clamp(2rem, 5.5vw, 4.5rem);
      max-width: 90vw;
      padding-inline: 5vw;
      box-sizing: border-box;
      line-height: 0.96;
    }
    .fv-arte-wave-a {
      animation: fv-tide-drift-a 11s ease-in-out infinite;
    }
    .fv-arte-wave-b {
      animation: fv-tide-drift-b 15s ease-in-out infinite;
    }
    .fv-arte-tide-track {
      position: relative;
      width: 100%;
      height: 6px;
      border-radius: 9999px;
      background: var(--fv-sea-border);
      overflow: hidden;
    }
    .fv-arte-tide-fill {
      width: 100%;
      height: 100%;
      border-radius: 9999px;
      background: var(--fv-sea-accent);
      transform-origin: left center;
      transform: scaleX(0);
      will-change: transform;
    }
    @media (prefers-reduced-motion: reduce) {
      .fv-arte-loader,
      .fv-arte-wave-a,
      .fv-arte-wave-b {
        animation: none !important;
        transition: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * @param {{ mode?: 'navigate' | 'reveal'; targetUrl?: string; onEnter?: () => void }} [options]
 */
export function openArteLoader(options = {}) {
  const mode = options.mode || 'navigate';
  const targetUrl = options.targetUrl || '/arte';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    if (mode === 'navigate') {
      try {
        sessionStorage.setItem(HANDOFF_KEY, '1');
      } catch {
        // ignore
      }
      window.location.href = targetUrl;
    }
    return;
  }

  ensureStyles();

  const existing = document.getElementById(LOADER_ID);
  if (existing) existing.remove();

  const loader = document.createElement('div');
  loader.id = LOADER_ID;
  loader.className = 'fv-arte-loader';
  loader.setAttribute('role', 'dialog');
  loader.setAttribute('aria-modal', 'true');
  loader.setAttribute('aria-label', 'Antesala Taller y Litoral — También Soy Arte');

  loader.innerHTML = `
    <div class="pointer-events-none absolute inset-0 overflow-hidden opacity-20" aria-hidden="true">
      <svg class="fv-arte-wave-a absolute -left-[8%] bottom-[8%] w-[116%] h-[42%]" viewBox="0 0 1440 320" preserveAspectRatio="none" fill="none">
        <path d="M0,192 C240,128 420,256 720,192 C1020,128 1200,240 1440,176" stroke="var(--fv-sea-accent)" stroke-width="1.5" />
        <path d="M0,240 C260,180 480,280 760,224 C1040,168 1240,264 1440,216" stroke="var(--fv-sea-ink)" stroke-width="1" stroke-opacity="0.7" />
        <path d="M0,284 C300,236 520,308 820,264 C1100,222 1280,290 1440,256" stroke="var(--fv-sea-accent)" stroke-width="1" stroke-opacity="0.55" />
      </svg>
      <svg class="fv-arte-wave-b absolute -left-[6%] top-[14%] w-[112%] h-[34%]" viewBox="0 0 1440 240" preserveAspectRatio="none" fill="none">
        <path d="M0,96 C280,156 520,44 820,108 C1100,168 1260,72 1440,124" stroke="var(--fv-sea-ink)" stroke-width="1" stroke-opacity="0.6" />
        <path d="M0,148 C300,196 560,92 860,152 C1140,208 1280,120 1440,164" stroke="var(--fv-sea-accent)" stroke-width="1.25" stroke-opacity="0.8" />
      </svg>
    </div>

    <div class="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-10 pt-5 sm:pt-7 md:pt-9 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fv-sea-ink)]/80">
      <span class="text-[var(--fv-sea-accent)]">Lado B · Taller &amp; Litoral</span>
      <span class="hidden sm:inline text-[var(--fv-sea-ink)] opacity-65">Algarrobo · Santiago</span>
    </div>

    <div class="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-10 my-auto flex flex-col gap-5 md:gap-7">
      <div class="flex flex-col gap-3">
        <h2 class="fv-arte-loader-display font-display font-extrabold uppercase tracking-[-0.04em] break-words text-[var(--fv-sea-ink)]">
          TAMBIÉN SOY ARTE
        </h2>
        <p class="max-w-[54ch] font-sans font-light text-sm sm:text-base md:text-lg leading-[1.6] text-[var(--fv-sea-ink)] opacity-80">
          Pintura en relieve, intervención de objetos, costura y experimentación visual fuera de cámara.
        </p>
      </div>

      <div class="flex flex-col gap-3 pt-2">
        <div class="flex items-baseline justify-between gap-4">
          <span class="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fv-sea-accent)]">Nivel de marea</span>
          <span class="fv-arte-loader-display font-display font-extrabold tabular-nums tracking-[-0.04em] text-[var(--fv-sea-ink)]">
            <span id="fv-arte-loader-pct">00</span><span class="text-[var(--fv-sea-accent)]">%</span>
          </span>
        </div>
        <div class="fv-arte-tide-track">
          <div id="fv-arte-loader-bar" class="fv-arte-tide-fill"></div>
        </div>
      </div>

      <div id="fv-arte-enter-wrap" class="pt-2 opacity-0 translate-y-4 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <button
          type="button"
          id="fv-arte-enter-btn"
          disabled
          aria-disabled="true"
          class="fv-arte-cta-btn pointer-events-none w-full sm:w-auto rounded-full font-mono text-xs uppercase tracking-[0.12em] px-6 sm:px-8 py-4 font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fv-sea-accent)] min-h-[48px]"
        >
          Sumergirse en el taller ↗
        </button>
      </div>
    </div>

    <div class="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-10 pb-5 sm:pb-7 md:pb-9 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fv-sea-ink)] opacity-65">
      <span>Obra plástica &amp; textil</span>
      <span>FOLLERTVISIONS®</span>
    </div>
  `;

  document.body.appendChild(loader);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const pctEl = document.getElementById('fv-arte-loader-pct');
  const barEl = document.getElementById('fv-arte-loader-bar');
  const enterWrap = document.getElementById('fv-arte-enter-wrap');
  const enterBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('fv-arte-enter-btn'));

  let readyToEnter = false;
  let entered = false;
  let hardSafetyTimer = 0;

  const enter = () => {
    if (!readyToEnter || entered) return;
    entered = true;
    window.clearTimeout(hardSafetyTimer);
    window.removeEventListener('keydown', onKeyDown);

    if (mode === 'navigate') {
      try {
        sessionStorage.setItem(HANDOFF_KEY, '1');
      } catch {
        // ignore
      }
      loader.style.pointerEvents = 'none';
      loader.classList.add('is-leaving');
      window.setTimeout(() => {
        loader.classList.add('is-done');
        loader.style.visibility = 'hidden';
        window.location.href = targetUrl;
      }, 380);
      return;
    }

    loader.style.pointerEvents = 'none';
    loader.classList.add('is-leaving');
    document.body.style.overflow = prevOverflow;
    options.onEnter?.();
    window.setTimeout(() => {
      loader.classList.add('is-done');
      loader.style.visibility = 'hidden';
      loader.remove();
    }, 380);
  };

  /** @param {KeyboardEvent} e */
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && readyToEnter) {
      e.preventDefault();
      enter();
    }
  };

  enterBtn?.addEventListener('click', enter);
  window.addEventListener('keydown', onKeyDown);

  const DURATION = 520;
  hardSafetyTimer = window.setTimeout(() => {
    readyToEnter = true;
    if (mode === 'reveal') enter();
  }, 620);
  /** @type {number | null} */
  let startTs = null;
  let lastPct = -1;

  /** @param {number} now */
  const tick = (now) => {
    if (entered) return;
    if (startTs === null) startTs = now;
    const raw = Math.min(1, (now - startTs) / DURATION);
    const eased = 1 - Math.pow(1 - raw, 3);
    const pct = Math.min(100, Math.round(eased * 100));

    if (pct !== lastPct) {
      lastPct = pct;
      if (pctEl) pctEl.textContent = String(pct).padStart(2, '0');
    }
    if (barEl) barEl.style.transform = `scaleX(${eased.toFixed(4)})`;

    if (raw < 1) {
      requestAnimationFrame(tick);
      return;
    }

    if (pctEl) pctEl.textContent = '100';
    if (barEl) barEl.style.transform = 'scaleX(1)';
    readyToEnter = true;

    if (enterWrap) {
      enterWrap.classList.remove('opacity-0', 'translate-y-4', 'pointer-events-none');
      enterWrap.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
    }
    if (enterBtn) {
      enterBtn.disabled = false;
      enterBtn.setAttribute('aria-disabled', 'false');
      enterBtn.classList.remove('pointer-events-none');
      enterBtn.classList.add('pointer-events-auto');
    }

    if (mode === 'reveal') {
      enter();
    }
  };

  requestAnimationFrame(tick);
}

/**
 * Checks whether `/archivo?tipo=arte` was entered directly and opens `#fv-arte-loader`.
 */
export function initArchivoArtePreloader() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('tipo') !== 'arte') return;

  let cameFromHomeLoader = false;
  try {
    if (sessionStorage.getItem(HANDOFF_KEY) === '1') {
      sessionStorage.removeItem(HANDOFF_KEY);
      cameFromHomeLoader = true;
    }
  } catch {
    cameFromHomeLoader = false;
  }

  if (cameFromHomeLoader) return;

  openArteLoader({ mode: 'reveal' });
}
