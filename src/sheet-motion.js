import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

(async () => {
  const main = document.querySelector('main');
  if (!main) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (document.readyState !== 'complete') {
    await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const selector = '#statement,[id*="selected"],[id*="authority"],[class*="selected-work"],[class*="authority"]';
  const found = Array.from(document.querySelectorAll(selector))
    .map((el) => el.closest('.fv-curtain-sheet') || el)
    .filter((el) => el instanceof HTMLElement && main.contains(el) && !el.classList.contains('hero-section'));
  const sheets = Array.from(new Set(found));
  if (!sheets.length) return;

  const directionClasses = ['fv-motion-left-right', 'fv-motion-right-left', 'fv-motion-up', 'fv-motion-left-right'];
  const clipFrom = {
    'fv-motion-up': 'inset(14% 0% 0% 0%)',
    'fv-motion-right-left': 'inset(0% 14% 0% 0%)',
    'fv-motion-left-right': 'inset(0% 0% 0% 18%)',
  };

  sheets.forEach((sheet, index) => {
    const direction = directionClasses[index % directionClasses.length];
    sheet.classList.add('section-border-sweep', direction);

    sheet.querySelectorAll('h1, h2, h3').forEach((h) => {
      if (!h.hasAttribute('data-split-lines') && !h.hasAttribute('data-reveal-lines')) {
        h.setAttribute('data-split-lines', '');
      }
    });

    sheet.querySelectorAll('p, a, li, figcaption, [class*="kicker"], [class*="meta"]').forEach((el) => {
      if (el.closest('[data-split-lines]')) return;
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    });
  });

  const style = document.createElement('style');
  style.id = 'fv-sheet-motion-directions';
  style.textContent = `
    .fv-motion-up [data-reveal]:not(.is-revealed){transform:translate3d(0,18px,0)}
    .fv-motion-right-left [data-reveal]:not(.is-revealed){transform:translate3d(28px,0,0)}
    .fv-motion-left-right [data-reveal]:not(.is-revealed){transform:translate3d(-34px,0,0)}

    .fv-motion-up [data-reveal-lines]:not(.is-revealed) .reveal-line-inner{transform:translate3d(0,100%,0)}
    .fv-motion-right-left [data-reveal-lines]:not(.is-revealed) .reveal-line-inner{transform:translate3d(100%,0,0)}
    .fv-motion-left-right [data-reveal-lines]:not(.is-revealed) .reveal-line-inner{transform:translate3d(-100%,0,0)}

    .fv-motion-up [data-reveal-lines].is-revealed .reveal-line-inner,
    .fv-motion-right-left [data-reveal-lines].is-revealed .reveal-line-inner,
    .fv-motion-left-right [data-reveal-lines].is-revealed .reveal-line-inner{transform:translate3d(0,0,0)}

    @media(prefers-reduced-motion:reduce){
      .fv-motion-up [data-reveal],
      .fv-motion-right-left [data-reveal],
      .fv-motion-left-right [data-reveal],
      .fv-motion-up [data-reveal-lines] .reveal-line-inner,
      .fv-motion-right-left [data-reveal-lines] .reveal-line-inner,
      .fv-motion-left-right [data-reveal-lines] .reveal-line-inner{opacity:1!important;transform:none!important;transition:none!important}
    }
  `;
  document.head.appendChild(style);

  try {
    const motion = await import('./motion.js');
    motion.refreshScrollTriggers();
  } catch {
    sheets.forEach((sheet) => {
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
  }

  if (reduce) {
    sheets.forEach((sheet) => {
      sheet.classList.add('is-section-entered');
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
    return;
  }

  sheets.forEach((sheet, index) => {
    const direction = directionClasses[index % directionClasses.length];
    gsap.fromTo(
      sheet,
      { clipPath: clipFrom[direction] },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: {
          trigger: sheet,
          start: 'top 100%',
          end: 'top 38%',
          scrub: 0.35,
        },
        onComplete: () => {
          sheet.style.clipPath = 'none';
        },
      }
    );
  });

  ScrollTrigger.refresh();
})();
