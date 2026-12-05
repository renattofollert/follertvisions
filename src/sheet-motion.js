// @ts-check
(async () => {
  const main = document.querySelector('main');
  if (!main) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sheets = Array.from(main.querySelectorAll(':scope > section.fv-curtain-sheet:not(.hero-section)'))
    .filter((el) => el instanceof HTMLElement);
  if (!sheets.length) return;

  const directionClasses = ['fv-motion-up', 'fv-motion-right-left', 'fv-motion-left-right'];

  sheets.forEach((sheet, index) => {
    const direction = directionClasses[index % directionClasses.length];
    sheet.classList.add('section-border-sweep', direction);
    sheet.style.clipPath = '';

    sheet.querySelectorAll('h2, h3').forEach((h) => {
      if (
        h.hasAttribute('data-no-auto-split') ||
        h.closest('[data-no-auto-split]') ||
        h.closest('.campaign-card') ||
        h.closest('.discipline-item')
      ) {
        return;
      }
      if (!h.hasAttribute('data-split-lines') && !h.hasAttribute('data-reveal-lines')) {
        h.setAttribute('data-split-lines', '');
      }
    });

    sheet.querySelectorAll('p:not([data-no-reveal])').forEach((el) => {
      if (
        el.closest('[data-split-lines]') ||
        el.closest('[data-no-reveal]') ||
        el.closest('.campaign-card') ||
        el.closest('.discipline-item')
      ) {
        return;
      }
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    });
  });

  if (!document.getElementById('fv-sheet-motion-directions')) {
    const style = document.createElement('style');
    style.id = 'fv-sheet-motion-directions';
    style.textContent = `
      html.js-motion .fv-motion-up [data-reveal]:not(.is-revealed){transform:translate3d(0,14px,0)}
      html.js-motion .fv-motion-right-left [data-reveal]:not(.is-revealed){transform:translate3d(18px,0,0)}
      html.js-motion .fv-motion-left-right [data-reveal]:not(.is-revealed){transform:translate3d(-18px,0,0)}

      html.js-motion .fv-motion-up [data-reveal-lines]:not(.is-revealed) .reveal-line-inner,
      html.js-motion .fv-motion-up [data-split-lines]:not([data-wipe-ready="1"]):not(.is-revealed) .reveal-line-inner{transform:translate3d(0,128%,0)}
      html.js-motion .fv-motion-right-left [data-reveal-lines]:not(.is-revealed) .reveal-line-inner,
      html.js-motion .fv-motion-right-left [data-split-lines]:not([data-wipe-ready="1"]):not(.is-revealed) .reveal-line-inner{transform:translate3d(105%,0,0)}
      html.js-motion .fv-motion-left-right [data-reveal-lines]:not(.is-revealed) .reveal-line-inner,
      html.js-motion .fv-motion-left-right [data-split-lines]:not([data-wipe-ready="1"]):not(.is-revealed) .reveal-line-inner{transform:translate3d(-105%,0,0)}

      html.js-motion .fv-motion-up [data-reveal-lines].is-revealed .reveal-line-inner,
      html.js-motion .fv-motion-right-left [data-reveal-lines].is-revealed .reveal-line-inner,
      html.js-motion .fv-motion-left-right [data-reveal-lines].is-revealed .reveal-line-inner{transform:translate3d(0,0,0)}

      @media(prefers-reduced-motion:reduce){
        .fv-motion-up [data-reveal],
        .fv-motion-right-left [data-reveal],
        .fv-motion-left-right [data-reveal],
        .fv-motion-up [data-reveal-lines] .reveal-line-inner,
        .fv-motion-right-left [data-reveal-lines] .reveal-line-inner,
        .fv-motion-left-right [data-reveal-lines] .reveal-line-inner,
        .fv-motion-up [data-split-lines] .reveal-line-inner,
        .fv-motion-right-left [data-split-lines] .reveal-line-inner,
        .fv-motion-left-right [data-split-lines] .reveal-line-inner{opacity:1!important;transform:none!important;transition:none!important}
      }
    `;
    document.head.appendChild(style);
  }

  try {
    const motion = await import('./motion.js');
    motion.refreshScrollTriggers();
  } catch {
    sheets.forEach((sheet) => {
      sheet.classList.add('is-section-entered');
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
  }

  if (reduce) {
    sheets.forEach((sheet) => {
      sheet.classList.add('is-section-entered');
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
  }
})();
